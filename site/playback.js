// Hero and tile videos share visibility rules. The theater has its own controls.
const motion = matchMedia("(prefers-reduced-motion: reduce)");
const connection = navigator.connection;
const light = () => motion.matches || connection?.saveData;
const mobile = matchMedia("(max-width: 980px)");
const landing = document.querySelector("#landing");
const popup = document.querySelector("#popup");
const art = document.querySelector(".art");
const picker = document.querySelector(".scene-picker");

export function setupPlayback(scenes) {
  const visible = new Set();
  let index = 0, timer, stopped = false, blocked = false;
  const active = () => !document.hidden && !landing.hidden && !popup.open;
  const canMove = () => !light() && !stopped;
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      const node = entry.target;
      if (entry.isIntersecting && entry.intersectionRatio >= 0.25 && node.isConnected)
        visible.add(node);
      else {
        visible.delete(node);
        if (node !== art) node.pause();
      }
    }
    sync();
  }, {threshold: 0.25});

  const dots = scenes.map(({name}, i) => {
    const dot = document.createElement("button");
    dot.title = name;
    dot.setAttribute("aria-label", name);
    dot.onclick = () => select(i);
    picker.append(dot);
    return dot;
  });
  const toggle = document.createElement("button");
  toggle.className = "motion-toggle";
  picker.append(toggle);
  toggle.onclick = () => {
    stopped = !stopped;
    if (!stopped) blocked = false;
    sync();
  };
  function select(i) {
    clearTimeout(timer);
    index = i;
    dots.forEach((button, n) => button.setAttribute("aria-pressed", n === i));
    const scene = scenes[i];
    const image = new Image();
    image.alt = "";
    image.dataset.scene = scene.name;
    image.src = mobile.matches ? scene.thumb : scene.image;
    const last = art.lastElementChild;
    const outgoing = last.matches("video:not(.ready)") ? last.previousElementSibling : last;
    last.pause?.();
    art.replaceChildren(outgoing, image);
    image.decode().then(() => {
      if (!image.isConnected) return;
      if (motion.matches) outgoing.remove();
      else image.animate([{opacity: 0}, {opacity: 1}], 480).onfinish = () => outgoing.remove();
    }).catch(() => outgoing.remove());
    sync();
  }
  function advance() {
    select((index + 1) % scenes.length);
  }
  function hero() {
    const scene = scenes[index];
    let video = art.lastElementChild;
    if (!(video instanceof HTMLVideoElement)) {
      video = document.createElement("video");
      video.dataset.scene = scene.name;
      video.muted = video.playsInline = true;
      video.preload = "none";
      video.src = mobile.matches ? scene.preview : scene.url;
      video.onplaying = () => {
        if (video !== art.lastElementChild) return;
        video.classList.add("ready");
        clearTimeout(timer);
      };
      video.onended = () => {
        if (video === art.lastElementChild && active() && visible.has(art)) advance();
      };
      video.onerror = () => {
        if (video !== art.lastElementChild) return;
        blocked = true;
        video.remove();
        sync();
      };
      art.append(video);
    }
    if (video.ended) return advance();
    if (!video.paused) return;
    // If the browser rejects muted playback, keep rotating the posters.
    video.play().catch((error) => {
      if (video === art.lastElementChild && error.name !== "AbortError") video.onerror();
    });
  }
  function sync() {
    clearTimeout(timer);
    toggle.hidden = light();
    toggle.title = stopped ? "Play animations" : "Pause animations";
    toggle.setAttribute("aria-label", toggle.title);
    toggle.classList.toggle("stopped", stopped);
    const playing = active() && canMove();
    if (!playing || !visible.has(art)) art.lastElementChild.pause?.();
    else if (blocked) timer = setTimeout(advance, 6000);
    else hero();
    for (const video of visible) {
      if (video === art) continue;
      if (!playing) video.pause();
      else if (video.paused && !video.error) {
        if (!video.src) video.src = video.dataset.preview;
        video.play().catch(() => {}); // The image remains visible on failure.
      }
    }
  }
  dots[0].setAttribute("aria-pressed", "true");
  observer.observe(art);
  document.addEventListener("visibilitychange", sync);
  motion.addEventListener("change", sync);
  connection?.addEventListener("change", sync);
  const changes = new MutationObserver(sync);
  changes.observe(popup, { attributes: true, attributeFilter: ["open"] });
  changes.observe(landing, { attributes: true, attributeFilter: ["hidden"] });

  return function updateGallery(container) {
    for (const video of container.querySelectorAll("video")) {
      video.muted = true;
      video.onplaying = () => video.classList.add("ready");
      video.onerror = () => video.classList.remove("ready");
      observer.observe(video);
    }
    return () => {
      for (const video of container.querySelectorAll("video")) {
        video.pause();
        observer.unobserve(video);
        visible.delete(video);
        video.removeAttribute("src");
        video.load();
      }
    };
  };
}
