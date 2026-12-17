import {
  createIcons,
  ArrowDown,
  ArrowRight,
  ArrowLeft,
  ArrowUpRight,
  Download,
  Play,
  Menu,
  X,
  Copy,
  Check,
  Maximize2,
  Footprints,
  CheckCheck,
} from "lucide";
import harvest from "./generated/Harvest.webp";
import rain from "../docs/media/marigold/Monsoon.webp";
import snow from "../docs/media/marigold/First-Snow.webp";
import brands from "./generated/brands.json";
import { desktopURL as archive } from "./release.js";
import notices from "./generated/notices.txt?url";
import license from "../LICENSE?raw";
import editStill from "./media/editor.webp";
import wearStill from "./media/wardrobe.webp";
import park from "./media/canopy.webp";
import { setupPlayback } from "./playback.js";
import { guides } from "./guides.js";
import { mountExamples } from "./guide-examples.js";

const $ = (s) => document.querySelector(s),
  all = (s) => Array.from(document.querySelectorAll(s));
const icon = (n) => `<i data-lucide="${n}"></i>`;
const refresh = () =>
  createIcons({
    icons: {
      ArrowDown,
      ArrowRight,
      ArrowLeft,
      ArrowUpRight,
      Download,
      Play,
      Menu,
      X,
      Copy,
      Check,
      CheckCheck,
      Maximize2,
      Footprints,
    },
  });
const brand = (name) =>
  `<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="${brands[name]}"/></svg>`;
{
  const repo = $("#repo");
  repo.hidden = false;
  repo.href = "https://github.com/maravillalabs/mazat";
  repo.innerHTML = brand("GitHub");
}
const engines = {
  Unity: "unity",
  "Unreal Engine": "unreal",
  Godot: "godot",
  "Three.js": "web",
};
$("#logos").innerHTML = Object.entries(engines)
  .map(
    ([name, id]) =>
      `<a href="#docs/${id}" title="${name} guide">${brand(name)}${name}</a>`,
  )
  .join("");
const scenes = import.meta.glob("../docs/media/showcase/scene-*.webp", {
  eager: true, query: "?url", import: "default",
});
// Ink appears only in the editor carousel.
const media = import.meta.glob(["./media/*.{mp4,webp}", "!./media/Ink*"], {
  eager: true, query: "?url", import: "default",
});
function clip(key, name, image, subtitle) {
  const path = "./media/" + key;
  return {
    name, image, subtitle,
    thumb: media[path + "-small.webp"] || image,
    preview: media[path + "-small.mp4"],
    url: media[path + ".mp4"],
  };
}
const heroScenes = [
  clip("Harvest", "Harvest", harvest, "Marigold · Sunflowers at golden hour"),
  clip("Monsoon", "Monsoon", rain, "Marigold · Rain over a lotus pond"),
  clip("First-Snow", "First snow", snow, "Marigold · Backlight and blowing snow"),
];
const updateGallery = setupPlayback(heroScenes);
const portraits = [
  [3,"Open late","Solan"],
  [9,"Blue opening","Suki"],
  [40,"First flurry","Yuna"],
  [1,"Phone booth","Ayo"],
  [2,"Last train","Ivo"],
  [4,"Sodium sky","Kit"],
  [5,"Downpour","Kian"],
  [6,"Overpass","Noel"],
  [8,"The clearing","Alma"],
  [10,"Wild screen","Zia"],
  [11,"The tilted sky","Iris"],
  [12,"Clover","Lina"],
  [20,"Signal","Indra"],
  [30,"Steel mirror","Mei"],
  [31,"Gold chain","Amari"],
  [32,"Eclipse","Leo"],
].map(([id, title, actor]) => {
  const key = "scene-" + String(id).padStart(2, "0");
  return clip(key, title, scenes["../docs/media/showcase/" + key + ".webp"], actor + " · Mazat + Blender");
});
const clips = [
  ...portraits,
  ...heroScenes,
  clip("editor", "Lighting study", editStill, "Compare three lighting setups on one character."),
  { name: "Canopy Walk", thumb: park, url: null },
  clip("styles", "Character styling", wearStill, "Create a character and change hair and clothing."),
];
let start = 0, releaseGallery;
let expanded = false;
function gallery() {
  releaseGallery?.();
  $("#allShots").textContent = expanded ? "Show fewer" : "View all " + clips.length;
  $("#allShots").setAttribute("aria-expanded", String(expanded));
  $(".films").classList.toggle("expanded", expanded);
  $("#showcase .arrows").hidden = expanded;
  $(".films").innerHTML = Array.from({ length: expanded ? clips.length : 3 }, (_, i) => {
    const id = (i + (expanded ? 0 : start)) % clips.length,
      {name, thumb, preview, url} = clips[id];
    const movie = preview
      ? `<video data-preview="${preview}" muted loop playsinline preload="none" aria-hidden="true"></video>`
      : "";
    const action = preview ? "Play" : url === null ? "Explore" : "View";
    return `<button class="film${id >= portraits.length ? " wide" : ""}" aria-label="${action} ${name}" data-film="${id}"><img loading="lazy" src="${thumb}" alt="">${movie}<span>${name}</span><b>${icon(url === null ? "footprints" : "maximize-2")}</b></button>`;
  }).join("");
  releaseGallery = updateGallery($(".films"));
  refresh();
}
$("#allShots").onclick = () => {
  expanded = !expanded;
  gallery();
  if (!expanded) $("#showcase").scrollIntoView();
  else $(".film").focus({ preventScroll: true });
};
$("#next").onclick = () => {
  start = (start + 1) % clips.length;
  gallery();
};
$("#prev").onclick = () => {
  start = (start + clips.length - 1) % clips.length;
  gallery();
};
gallery();
const popup = $("#popup"),
  content = $("#content");
let endGame,
  session = 0;
function open(type, html) {
  if (popup.open) return;
  popup.className = type;
  content.innerHTML = html;
  linkGuides();
  refresh();
  popup.showModal();
}
function close() {
  session++;
  endGame?.();
  endGame = null;
  popup.close();
  content.replaceChildren();
  if (location.hash === "#play")
    history.replaceState(null, "", location.pathname + location.search);
}
popup.addEventListener("cancel", (e) => {
  e.preventDefault();
  close();
});
popup.onclick = (e) => {
  if (e.target === popup || e.target.closest(".close")) close();
};
function get() {
  open(
    "download",
    `<div class="kicker">Windows &amp; macOS</div><h2 id="popupTitle">Download Mazat</h2><p>Run the editor locally with Python 3.10+ and a WebGL 2 browser. Includes all 12 templates, the wardrobe, hairstyles, motions and asset library. The ZIP is about 1.34 GB. Allow 2 GB for the extracted editor.</p><a class="btn gold" href="${archive}" download="Mazat.zip">${icon("download")} Download ZIP</a><a class="text" href="#docs/start">Setup instructions ${icon("arrow-right")}</a>`,
  );
}
let currentShot;
function watch(id) {
  const {name, image, url, subtitle} = clips[id];
  if (url === null) return play();
  currentShot = id;
  const portrait = id < portraits.length;
  const media = url
    ? `<video controls autoplay muted loop playsinline poster="${image}" src="${url}"></video>`
    : `<img alt="${name}" src="${image}">`;
  const caption = `<div><h3 id="popupTitle">${name}</h3><p>${subtitle}</p></div>`;
  const buttons = portrait ? `<nav class="arrows"><button data-step="-1" aria-label="Previous portrait">${icon("arrow-left")}</button><button data-step="1" aria-label="Next portrait">${icon("arrow-right")}</button></nav>` : "";
  const html = media + `<footer>${caption}${buttons}</footer>`;
  if (popup.open && portrait) {
    const step = document.activeElement?.dataset.step;
    content.innerHTML = html;
    refresh();
    if (step) content.querySelector('[data-step="' + step + '"]').focus();
  } else open(portrait ? "theater portrait" : "theater", html);
}
function stepPortrait(delta) {
  watch((currentShot + portraits.length + delta) % portraits.length);
}
popup.addEventListener("keydown", (e) => {
  if (!popup.classList.contains("portrait") || e.target.matches("video")) return;
  if (["ArrowLeft", "ArrowRight"].includes(e.key)) {
    e.preventDefault();
    stepPortrait(e.key === "ArrowRight" ? 1 : -1);
  }
});
async function play() {
  open(
    "game",
    `<h2 class="sr" id="popupTitle">Canopy Walk</h2><div class="stage"><span class="loading">Opening the park…</span></div>`,
  );
  const token = ++session;
  try {
    const game = await import("./game.js");
    if (token === session) endGame = game.start($(".stage"));
  } catch (e) {
    if (token === session)
      $(".stage").textContent =
        "The demo needs WebGL 2. Check hardware acceleration or try another browser.";
    console.error(e);
  }
}
function menu(on) {
  $("#menu").setAttribute("aria-expanded", on);
  $("#links").classList.toggle("open", on);
}
$("#menu").onclick = () => menu(!$("#links").classList.contains("open"));
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape") menu(false);
});
document.addEventListener("click", async (e) => {
  const target = e.target.closest("button,a");
  if (!target) return;
  if (target.id !== "menu") menu(false);
  if (target.matches("[data-play]")) play();
  if (target.matches("[data-get]")) get();
  if (target.matches("[data-step]")) stepPortrait(Number(target.dataset.step));
  if (target.matches("[data-film]")) watch(+target.dataset.film);
  if (target.matches("a[href^='#']") && popup.open) close();
  if (target.matches(".copy")) {
    const code = target.previousElementSibling;
    try {
      await navigator.clipboard.writeText(code.textContent);
      target.innerHTML = icon("check");
      refresh();
      setTimeout(() => {
        target.innerHTML = icon("copy");
        refresh();
      }, 1800);
    } catch {
      window.getSelection().selectAllChildren(code);
    }
  }
});
const homeTitle = document.title;

// Published guides have crawlable paths. Local development and old bookmarks
// continue to support the hash routes.
function linkGuides() {
  if (!import.meta.env.PROD) return;
  for (const a of all('a[href^="#docs"]')) {
    const key = a.hash.split("/")[1] || "intro";
    if (Object.hasOwn(guides, key)) a.href = "./docs/" + key + "/";
  }
}
const route = () => {
  if (popup.open) close();
  const page = document.body.dataset.guide;
  const hash = page && !location.hash.startsWith("#docs")
      ? "docs/" + page
      : location.hash.slice(1) || "home",
    [section, guide] = hash.split("/");
  const docs = section === "docs";
  $("#guides").hidden = !docs;
  $("#landing").hidden = docs;
  document.body.classList.toggle("docs", docs);
  document.title = homeTitle;
  if (docs) {
    const key = Object.hasOwn(guides, guide) ? guide : "intro";
    const names = Object.keys(guides),
      i = names.indexOf(key),
      [title, body] = guides[key];
    if (key !== document.body.dataset.guide) document.title = title + " · Mazat Docs";
    const href = (k) => "#docs/" + k;
    $("aside").innerHTML =
      '<div class="kicker">Documentation</div>' +
      names
        .map(
          (k) =>
            `<a class="${k === key ? "active" : ""}" href="${href(k)}">${guides[k][0]}</a>`,
        )
        .join("");
    $("#doc").innerHTML =
      `<h1>${title}</h1>${body}` +
      (i + 1 < names.length
        ? `<a class="continue" href="${href(names[i + 1])}">Next · ${guides[names[i + 1]][0]} ${icon("arrow-right")}</a>`
        : "");
    if (key === "license") {
      $("#legal").textContent = license;
      $("#notices").href = notices;
    }
    mountExamples($("#doc"));
    for (const pre of all("pre:not(#legal)")) {
      const prompt = pre.classList.contains("agent-prompt");
      pre.insertAdjacentHTML(
        "beforeend",
        `<button class="copy" aria-label="${prompt ? "Copy prompt" : "Copy example"}">${icon("copy")}</button>`,
      );
    }
    refresh();
    window.scrollTo(0, 0);
  } else if (section !== "play")
    document.getElementById(section)?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  if (docs && innerWidth <= 750)
    $("aside .active").scrollIntoView({
      block: "nearest",
      inline: "nearest",
      behavior: "instant",
    });
  linkGuides();
  mark();
  if (section === "play") play();
};
function mark() {
  document.querySelector("header").classList.toggle("solid", scrollY > 30);
  const key = document.body.classList.contains("docs")
    ? "docs"
    : ["uses", "showcase"].find(
        (id) => $("#" + id).getBoundingClientRect().top < innerHeight * 0.39,
      ) || "home";
  for (const a of all("#links a"))
    a.classList.toggle("active", key === "docs" ? a.href.includes("/docs/") || a.hash === "#docs" : a.hash === "#" + key);
}
addEventListener("hashchange", (event) => {
  // An in-page jump must preserve the guide's content and keyboard focus.
  if (document.body.dataset.guide && !new URL(event.oldURL).hash.startsWith("#docs")
      && !location.hash.startsWith("#docs")) return;
  route();
});
addEventListener("scroll", mark, { passive: true });
route();
refresh();
