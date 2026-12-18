// Render fresh marketing stills from the built game, with its real camera and shader.
const { chromium } = require("playwright");
const fs = require("node:fs");
const assert = require("node:assert/strict");
(async () => {
  const server = await (await import("vite")).preview({
    root: "site", configFile: false, preview: { host: "127.0.0.1", port: 46732, strictPort: true },
  });
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-unsafe-swiftshader"] });
  try {
    fs.mkdirSync("exports", { recursive: true });
    const page = await browser.newPage({ viewport: { width: 1240, height: 878 }, reducedMotion: "reduce" });
    page.on("pageerror", e => console.error(e.message));
    await page.goto("http://127.0.0.1:46732/#play");
    await page.waitForSelector(".stage canvas");
    await page.addStyleTag({ content: ".stage > :not(canvas), .game .close { visibility: hidden !important }" });
    for (const style of ["Chibi", "Anime", "PS2"]) {
      if (style !== "Chibi") await page.locator(".lineup").getByText(style, {exact:true}).evaluate(b => b.click());
      await page.waitForFunction(s => document.querySelector('.lineup [aria-pressed="true"]')?.textContent === s, style);
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done))));
      // Skip the initial blink before taking the poster frame.
      await page.waitForFunction(() => document.querySelector(".notice").textContent === "");
      await page.locator(".stage canvas").screenshot({ path: "exports/park-" + style + ".png" });
    }
    await page.keyboard.press("Escape");
    await page.goto("http://127.0.0.1:46732/#showcase");
    const gallery = page.locator("#showcase");
    await gallery.scrollIntoViewIfNeeded();
    await gallery.locator("img").evaluateAll(imgs => Promise.all(imgs.map(i=>i.decode())));
    await gallery.screenshot({path:"exports/gallery.png", animations:"disabled"});
    assert.equal(await gallery.locator("video").count(),0);
  } finally {
    await browser.close();
    await server.httpServer.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
