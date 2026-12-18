const assert = require("node:assert/strict");
const fs = require("node:fs");

module.exports = async function testLibrary(page) {
  const { templates, fromTemplate } = await import("../src/templates.js");
  const { readAvatar } = await import("../src/avatar.js");
  const ready = async () => {
    await page.waitForSelector("#export:enabled", {timeout: 90000});
    assert.equal(await page.locator("#categories button:visible").count(), 6);
  };
  const exportModel = async (style) => {
    const [file] = await Promise.all([page.waitForEvent("download"), page.click("#export")]);
    const {doc} = readAvatar(fs.readFileSync(await file.path()));
    assert(doc.extensions.VRMC_vrm.humanoid.humanBones.head);
    assert(doc.materials.some(m => m.extensions?.VRMC_materials_mtoon));
    if (["PS2","Chibi","Qazmon"].includes(style)) assert.equal(doc.asset.extras.mazatBuild, style);
    return file.suggestedFilename();
  };

  await page.waitForSelector("#gallery .card");
  assert.equal(await page.locator("#gallery .card").count(), templates.length);
  assert.equal(await page.innerText("#app-version"), "v " + require("../package.json").version);
  await page.locator("#gallery img").evaluateAll(images => Promise.all(images.map(img => img.decode())));
  await page.screenshot({path:"exports/character-home.png",fullPage:true,animations:"disabled"});

  for (const [index, t] of templates.entries()) {
    await page.locator("#gallery .card").nth(index).click();
    await ready();
    const recipe = fromTemplate(t.id);
    assert.equal(await page.inputValue("#name"), recipe.name);
    assert.equal(await exportModel(recipe.build), recipe.name + ".vrm");
    console.log("Exported", t.name, recipe.build);
    await page.click("#home");
  }
  for (const style of ["chibi","sculpt","ps2","qazmon"]) {
    for (let body = 0; body < 2; body++) {
      await page.click("#create");
      await page.click("#" + style);
      await page.locator("#starters .card").nth(body).click();
      await ready();
      if (style === "qazmon") await exportModel("Qazmon");
      if (style !== "chibi")
        assert.equal(await page.locator(".physique[aria-pressed=true]").innerText(),"Athletic");
      await page.click("#home");
    }
  }
  console.log("All eight starters loaded");

  await page.locator("#gallery .card").first().click();
  await ready();
  for (const [tab,index] of [["Hair",2],["Clothes",1]]) {
    await page.click('[data-tab="'+tab+'"]');
    const btn = page.locator('.rack button[aria-pressed=false]:has(img)').nth(index);
    await btn.click();
    await ready();
  }
  const [save] = await Promise.all([page.waitForEvent("download"),page.click("#save")]);
  const buffer = fs.readFileSync(await save.path());
  const project = JSON.parse(buffer);
  assert.notDeepEqual(project.locks,fromTemplate("mika").locks);
  assert.notDeepEqual(project.wear,fromTemplate("mika").wear);
  await page.click("#home");
  await page.setInputFiles("#file", { name:save.suggestedFilename(),buffer,mimeType:"application/json" });
  await ready();
  await exportModel("Sculpt");
  await page.click("#home");
  await page.click("#saved .remove-recent");
  await page.click("#confirm-remove");
  await page.waitForSelector("#recent", {state:"hidden"});
  console.log("Hair and wardrobe edits, project reopen and export passed");
};
