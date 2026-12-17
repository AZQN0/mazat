// Optional asset generation. Install Playwright and Chrome to update the card.
const { chromium } = require("playwright");
const { pathToFileURL } = require("node:url");
const path = require("node:path");
(async () => {
  const browser = await chromium.launch({channel:"chrome"});
  try {
    const page = await browser.newPage({ viewport: { width:1200, height:1200 } });
    await page.goto(pathToFileURL(path.resolve("site/social/card.html")).href);
    await page.evaluate(() => document.fonts.ready);
    await page.locator("main").screenshot({path:"site/social/mazat.jpg",quality:94});
    for (const n of [512,180,32]) {
      await page.locator("#app-icon").evaluate((el,s) => el.style.width = el.style.height = s+"px",n);
      await page.locator("#app-icon").screenshot({path:"site/social/icon-"+n+".png"});
    }
  } finally {await browser.close()}
})();
