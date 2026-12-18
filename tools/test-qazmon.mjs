import { frame } from "../src/sculpt.js";
import { qazmonProportions } from "../src/qazmon.js";
import { applyMazatStyle } from "../src/integration/loader.mjs";
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { Matrix4, Vector3, Quaternion } from "three";
import { sculptStarter, validate } from "../src/catalog.js";
import { decode } from "fast-png";
import { compose, imageAt } from "../src/compose.js";
import { readAvatar } from "../src/avatar.js";
import { bounds, stream } from "../src/fit.js";
import { builds, usesSculpt } from "../src/physiques.js";
import { presets, shadingFor, surface } from "../src/shading.js";

const load = async (file) =>
  new Uint8Array(await readFile(new URL("../public/library/" + file, import.meta.url)));
const lib = JSON.parse(new TextDecoder().decode(await load("index.json")));

test("Qazmon supports sculpt controls and independent lighting overrides", () => {
  assert.ok(builds.includes("Qazmon") && usesSculpt("Qazmon"));
  assert.equal(shadingFor({ build: "Qazmon" }).preset, "Qazmon");
  assert.equal(shadingFor({ build: "Qazmon", shading: { preset: "Flat" } }).preset, "Flat");
  assert.equal(shadingFor({ base: "import" }), null);
});

test("Qazmon separates skin, hair, cloth and boot highlights", () => {
  assert.ok(presets.Qazmon);
  const s = shadingFor({ shading: { preset: "Qazmon" } });
  const samples = ["skin", "hair", "Tops _CLOTH", "Shoes _CLOTH"].map(n => surface(n, s));
  assert.equal(new Set(samples.map(x => x.shadingToonyFactor)).size, 4);
  assert.ok(samples.every(x => x.shadingToonyFactor < 0.8));
  assert.equal(surface("Tops _CLOTH", { ...s, outline: 0 }).outlineWidthFactor, 0);
});

function checkBindPose({doc, binary}, tolerance = 1e-5) {
  const transforms = [];
  function visit(index, parent) {
    const n = doc.nodes[index];
    const local = new Matrix4().compose(
      new Vector3(...(n.translation ?? [0,0,0])),
      new Quaternion(...(n.rotation ?? [0,0,0,1])),
      new Vector3(...(n.scale ?? [1,1,1])),
    );
    transforms[index] = parent.clone().multiply(local);
    for (const child of n.children ?? []) visit(child, transforms[index]);
  }
  for (const root of doc.scenes[doc.scene ?? 0].nodes) visit(root, new Matrix4());
  for (const skin of doc.skins) {
    const a = doc.accessors[skin.inverseBindMatrices], view = doc.bufferViews[a.bufferView];
    const data = new Float32Array(binary.buffer, binary.byteOffset + (view.byteOffset || 0) + (a.byteOffset || 0), a.count * 16);
    skin.joints.forEach((j,i) => {
      const product = transforms[j].clone().multiply(new Matrix4().fromArray(data, i * 16));
      assert.ok(product.elements.every((v,k) => Math.abs(v - Number(k % 5 === 0)) < tolerance));
    });
  }
  return transforms[doc.extensions.VRMC_vrm.humanoid.humanBones.hips.node].elements[13];
}

for (const base of ["Rimor", "Yvette-Proto"]) {
  test("Qazmon refits " + base + " with a lower belt, fuller face and working morphs", async () => {
    assert.ok(builds.includes("Qazmon"));
    const p = sculptStarter(base);
    const original = readAvatar(await compose(p, lib, load));
    const q = readAvatar(await compose({ ...p, build: "Qazmon", shading: {preset: "Qazmon"} }, lib, load));
    // The soft cheek tint is baked in the face map, away from the lash ink.
    const cheek = m => {
      const index = m.doc.materials.findIndex(mat => /_Face_\d+_SKIN/.test(mat.name));
      const {data, channels} = decode(imageAt(m, index));
      const i = (642 * 1024 + 345) * channels;
      return data[i] - data[i + 1];
    };
    assert.ok(cheek(q) > cheek(original));
    assert.equal(q.doc.asset.extras.mazatBuild, "Qazmon");
    assert.equal(q.doc.asset.extras.mazatStyle, "Qazmon");
    // The source head bind matrix has up to 2.1e-5 rounding error.
    assert.ok(checkBindPose(q) < checkBindPose(original, 3e-5) - 0.045);
    const width = (model, rx) => bounds(model, rx).max[0] - bounds(model, rx).min[0];
    assert.ok(width(q, /_Face_\d+_SKIN/) > width(original, /_Face_\d+_SKIN/) * 1.04);
    assert.ok(width(q, /_EyeIris_/) > width(original, /_EyeIris_/));
    assert.deepEqual(q.doc.extensions.VRMC_vrm.expressions, original.doc.extensions.VRMC_vrm.expressions);
    const blink = q.doc.extensions.VRMC_vrm.expressions.preset.blink.morphTargetBinds[0];
    const delta = m => stream(m, m.doc.meshes[m.doc.nodes[blink.node].mesh].primitives[0].targets[blink.index].POSITION);
    assert.ok(delta(q).every(Number.isFinite));
    assert.notDeepEqual(delta(q), delta(original));
    assert.equal(original.doc.asset.extras.mazatBuild, "Sculpt");
  });
}

test("Qazmon age is in years and 35 preserves the unaged project", async () => {
  const p = { ...sculptStarter("Tio"), build: "Qazmon", shading: { preset: "Qazmon" },
    wear: { InnerBottom: "InnerBottom-Default" }, tints: {} };
  const at = age => ({ ...p, values: { ...p.values, age } });
  for (const age of [20, 34, 35, 50, 65]) validate(at(age), lib);
  for (const age of [0, 19, 35.5, 66, "35", NaN])
    assert.throws(() => validate(at(age), lib), /age/);
  const build = async project => readAvatar(await compose(project, lib, load));
  const baseline = await build(p);
  const face = m => stream(m, m.doc.meshes[m.doc.nodes.find(n => n.name === "Face").mesh].primitives[0].attributes.POSITION);
  const brow = m => m.doc.materials.find(mat => /_FaceBrow_/.test(mat.name)).pbrMetallicRoughness.baseColorFactor;
  const eyes = m => bounds(m, /_EyeIris_/);
  const old = await build(at(65));
  const young = await build(at(20));
  const ref = await build(at(35));
  assert.deepEqual(eyes(baseline), eyes(ref));
  assert.deepEqual(face(ref), face(baseline));
  assert.deepEqual(brow(ref), brow(baseline));
  const skin = m => stream(m, m.doc.meshes.flatMap(x => x.primitives)
    .find(p => /_Body_00_SKIN/.test(m.doc.materials[p.material].name)).attributes.POSITION);
  assert.deepEqual(skin(ref), skin(baseline));
  const index = ref.doc.materials.findIndex(mat => /_Body_00_SKIN/.test(mat.name));
  const atlas = decode(imageAt(ref, index));
  const level = y => atlas.data[(y * atlas.width + 1024) * atlas.channels];
  assert.ok(level(842) > level(811) * .55 && level(842) < level(811));
  for (const m of [young, old]) {
    assert.deepEqual(face(m), face(ref));
    assert.deepEqual(brow(m), brow(ref));
    assert.notDeepEqual(skin(m), skin(ref));
  }
  for (const m of [young, old]) {
    checkBindPose(m);
    assert.deepEqual(m.doc.extensions.VRMC_vrm.expressions, ref.doc.extensions.VRMC_vrm.expressions);
  }
});

for (const baseName of ["Tio", "Astrid"]) test(`rounded shoulders preserve skinning on ${baseName}`, async () => {
  const p = { ...sculptStarter(baseName), build: "Qazmon" };
  const make = async value => {
    const m = readAvatar(await compose({ ...p, values: { ...p.values, shoulderRoundness: value } }, lib, load));
    const part = m.doc.meshes.flatMap(mesh => mesh.primitives)
      .find(q => /_Body_00_SKIN/.test(m.doc.materials[q.material].name));
    return { m, pos: stream(m, part.attributes.POSITION), ids: stream(m, part.indices),
      weights: stream(m, part.attributes.WEIGHTS_0) };
  };
  const base = await make(0), cap = await make(85);
  assert.ok(cap.pos.length > base.pos.length && cap.ids.length > base.ids.length);
  assert.ok(cap.ids.every(i => i < cap.pos.length / 3));
  assert.equal(cap.weights.length / 4, cap.pos.length / 3);
  assert.ok(cap.pos.every(Number.isFinite));
  for (let i=base.pos.length/3; i<cap.pos.length/3; i++) {
    assert.ok(Math.abs(cap.pos[3*i]) > .03 && cap.pos[3*i+1] > 1);
    const sum = cap.weights.subarray(i*4, i*4+4).reduce((a,b) => a+b, 0);
    assert.ok(Math.abs(sum - 1) < 1e-5);
  }
  checkBindPose(cap.m);
});

test("Qazmon ratios independently adjust a rig", async () => {
  const p = { ...sculptStarter("Tio"), build: "Qazmon" };
  const neutral = readAvatar(await compose(p, lib, load));
  const controls = { headSize: 50, legLength: 65, armLength: 50, handSize: 35, footSize: -80, bodyWidth: 42, shoulderSlope: 40, upperThigh: 60 };
  const variant = { ...p, values: { ...p.values, ...controls } };
  const m = readAvatar(await compose(variant, lib, load));
  assert.ok(checkBindPose(m) > checkBindPose(neutral) + 0.035);
  assert.ok(bounds(m, /_Face_00_SKIN/).max[0] > bounds(neutral, /_Face_00_SKIN/).max[0]);
  const source = readAvatar(await compose({ ...p, build: "Sculpt" }, lib, load));
  const raw = qazmonProportions(source);
  const adjusted = key => qazmonProportions(source, { [key]: 100 });
  for (const [key,x,y,z,k] of [
    ["midsection", .12, 1.03, .09, 2], ["armLength", .63, 1.43, 0, 0], ["handSize", .82, 1.43, 0, 0],
    ["footSize", .085, .06, .14, 2], ["bodyWidth", .1, 1.08, .08, 0],
  ]) {
    assert.ok(adjusted(key).body(x,y,z)[k] > raw.body(x,y,z)[k], key);
  }
  assert.deepEqual(adjusted("handSize").body(.48,1.43,0), raw.body(.48,1.43,0));
  assert.deepEqual(adjusted("legLength").body(.1,0,0), raw.body(.1,0,0));
});

for (const [base, gender] of [["Tio", "Male"], ["Astrid", "Female"]]) {
  test("Qazmon keeps shins, knees and arms continuous across the slider range on " + base, async () => {
    const p = sculptStarter(base);
    const source = readAvatar(await compose(p, lib, load));
    const { arm } = frame(source);
    const scale = arm.y / 1.428;
    // Profile extrema sampled at 2 cm intervals across the gluteal fold.
    const rear = gender === "Male" ? [82,82,81,80,82,87,90,92] : [91,91,90,91,98,103,107,109];
    for (const sign of [-1, 1]) {
      const field = qazmonProportions(source, {
        bodyWidth: 100, midsection: 100, upperThigh: sign*100, shoulderSlope: 100,
      }, gender, { preset: "Slim", values: {
        hips: sign*100, thighs: sign*100, seat: 100, frame: -100, arms: 100, delts: 100, waist: 100,
      } });
      const depth = rear.map((mm,i) =>
        -field.body(.08*scale,(.86+.02*i)*scale,-.001*mm*scale)[2]/scale);
      for (let i=1; i<depth.length-1; i++)
        assert.ok(Math.abs(depth[i-1] - 2*depth[i] + depth[i+1]) < .0045, "abrupt change under seat");
      const side = (x,h) => field.body(x*scale,h*scale,0)[0];
      const hip = side(gender === "Male" ? .155 : .184, .90);
      const waist = side(gender === "Male" ? .113 : .102, 1.18);
      assert.ok(hip > .90 * waist, "unsupported abdomen");

      // Sweep a point on the medial arm through 80 degrees towards the ribs.
      const pivot = field.body(...arm.toArray());
      field.upperArm(pivot);
      const [x, y] = field.body(.35 * scale, 1.392 * scale, -.03 * scale);
      const angle = 80 * Math.PI / 180;
      const inside = pivot[0] + Math.cos(angle) * (x - pivot[0]) + Math.sin(angle) * (y - pivot[1]);
      assert.ok(inside > side(gender === "Male" ? .128 : .115, 1.24), "arm inside ribs");
    }
    const mapFor = (values) => qazmonProportions(source, values, gender, { preset: "Athletic" }).body;
    const neutral = mapFor({});
    const rest = mapFor({ age: 35 });
    // The front and rear controls are local and symmetric on both meshes.
    const rounded = mapFor({ shoulderRoundness: 100 });
    const shallow = mapFor({ shoulderRoundness: -100 });
    for (const sign of [-1, 1]) {
      // The socket on Astrid is closer to the spine than on Tio.
      const crown = [sign*(arm.x - .01*scale), 1.46*scale, -.035*scale];
      assert.ok(rounded(...crown)[1] > rest(...crown)[1], "round the shoulder cap");
      assert.ok(shallow(...crown)[1] < rest(...crown)[1]);
      for (const xyz of [[sign*arm.x, arm.y, arm.z],
        [sign*.162*scale, 1.339*scale, -.006*scale],
        [sign*.084*scale, 1.36*scale, -.082*scale],
        [sign*.06*scale, 1.32*scale, .083*scale]]) {
        assert.deepEqual(rounded(...xyz), rest(...xyz), "keep socket, seam and torso fixed");
      }
    }
    const front = mapFor({ pectoralFlow: 100 });
    const reverse = mapFor({ pectoralFlow: -100 });
    for (const sign of [-1, 1]) {
      const insert = [sign*.135*scale, 1.37*scale, .04*scale];
      assert.ok(front(...insert)[2] > rest(...insert)[2], "anterior shoulder bridge");
      assert.ok(reverse(...insert)[2] < rest(...insert)[2]);
      const seam = [sign*.162*scale, 1.339*scale, -.006*scale];
      assert.ok(front(...seam)[1] > rest(...seam)[1]);
      const socket = [sign*arm.x, arm.y, arm.z];
      assert.deepEqual(front(...socket), rest(...socket), "arm socket changed");
      for (const [a,h,d] of [[.135,1.37,-.057],[.085,1.32,-.085],[.14,1.36,-.03],
        [.08,1.13,.055],[.3,1.42,.02],[.025,1.54,.02]]) {
        const xyz = [sign*a*scale,h*scale,d*scale];
        assert.deepEqual(front(...xyz), rest(...xyz), "outside the pectoral band");
      }
    }
    const shoulders = mapFor({ shoulderFlow: 100 });
    const thighs = mapFor({ thighFlow: 100 });
    for (const sign of [-1, 1]) {
      const blade = [sign*.092*scale, 1.35*scale, -.078*scale];
      const armPit = [sign*.242*scale, 1.377*scale, -.018*scale];
      const thigh = [sign*.075*scale, .925*scale, -.08*scale];
      assert.ok(shoulders(...blade)[2] < rest(...blade)[2]);
      assert.ok(shoulders(...armPit)[1] > rest(...armPit)[1]);
      assert.ok(thighs(...thigh)[2] < rest(...thigh)[2]);
      assert.deepEqual(thighs(...blade), rest(...blade));
      assert.deepEqual(shoulders(...thigh), rest(...thigh));
      for (const pt of [[.08, .3, -.05], [.06, 1.29, .1], [.12, 1.64, .02]]) {
        const xyz = pt.map(n => n * scale);
        assert.deepEqual(shoulders(...xyz), rest(...xyz));
        assert.deepEqual(thighs(...xyz), rest(...xyz));
      }
    }
    const legProfile = mapFor({ profileBalance: 100 });
    assert.ok(legProfile(.08*scale,.52*scale,-.07*scale)[2] < rest(.08*scale,.52*scale,-.07*scale)[2]);
    for (let age = 20; age <= 65; age++) {
      const current = mapFor({ age });
      const pt = current(.116*scale,1.15*scale,0);
      assert.ok(pt.every(Number.isFinite));
      assert.ok(Math.abs(pt[0] - mapFor({ age: Math.max(20,age-1) })(.116*scale,1.15*scale,0)[0]) < .003*scale);
      // A slightly wider stance can translate the ankle sideways.
      assert.deepEqual(current(.08*scale,0,.10*scale).slice(1),rest(.08*scale,0,.10*scale).slice(1));
    }
    const slope = mapFor({ shoulderSlope: 100 });
    const depth = mapFor({ thoraxDepth: 100 });
    const fill = mapFor({ lumbarFill: 100 });
    const lift = mapFor({ seatHeight: 100 });
    // Raising the shoulder cap must not drag the rotation pivot up with it.
    const socket = thoraxDepth => {
      const field = qazmonProportions(source, { thoraxDepth }, gender);
      const pivot = field.body(...arm.toArray());
      field.upperArm(pivot);
      return pivot;
    };
    assert.ok(Math.abs(socket(100)[1] - socket(0)[1]) < .004 * scale);
    const haunch = mapFor({ upperThigh: 100 });
    const at = (field, x, y, z = 0) => field(x*scale, y*scale, z*scale, true);
    // Each sagittal control should move its own landmark and leave the
    // neck, hands and feet fixed. Check both bases in the same rig frame.
    const chest = mapFor({ chestHeight: 100 });
    const hips = mapFor({ hipContour: 100 });
    assert.ok(at(chest,.07,1.26,.085)[1] > at(neutral,.07,1.26,.085)[1] + .039 * scale);
    assert.deepEqual(at(chest,.07,1.26,-.06),at(neutral,.07,1.26,-.06));
    assert.deepEqual(at(chest,.24,1.39,.05),at(neutral,.24,1.39,.05));
    assert.ok(at(hips,.13,1.07)[0] > at(neutral,.13,1.07)[0]);
    assert.ok(at(hips,.02,.87)[0] < at(neutral,.02,.87)[0]);
    assert.ok(changeAtHip(.98) < 0 && changeAtHip(.918) > 0);
    function changeAtHip(h) {
      return at(hips,.074,h,-.08)[2] - at(neutral,.074,h,-.08)[2];
    }
    for (const control of [depth, fill, lift, chest, hips]) {
      for (const [x,y,z] of [[.04,1.52,0],[.68,1.43,-.03],[.08,.06,0]])
        assert.deepEqual(at(control,x,y,z), at(neutral,x,y,z));
    }
    const change = (f,y) => at(f,.08,y,-.09)[2] - at(neutral,.08,y,-.09)[2];
    assert.ok(change(depth,1.40) < -.022 * scale);
    assert.ok(at(depth,.065,1.39,.08)[2] > at(neutral,.065,1.39,.08)[2]);
    assert.ok(change(fill,1.19) < -.01 * scale);
    assert.ok(change(lift,.90) > .01 * scale && change(lift,1.06) < 0);
    assert.ok(at(slope, .22, 1.43)[1] < at(neutral, .22, 1.43)[1] - .01);
    assert.deepEqual(at(slope, 0, 1.47), at(neutral, 0, 1.47));
    for (const level of [.80, .89, .97]) {
      assert.ok(at(haunch, .15, level)[0] > at(neutral, .15, level)[0]);
      assert.ok(at(haunch, .08, level, -.08)[2] < at(neutral, .08, level, -.08)[2]);
    }
    assert.deepEqual(at(haunch, .12, .17), at(neutral, .12, .17));
    for (const n of [-100, -50, 0, 50, 100]) {
      const map = qazmonProportions(source, {
        chestHeight: n, hipContour: n, thoraxDepth: n, lumbarFill: -n, seatHeight: n, shoulderSlope: n, upperThigh: n, footSize: n, legLength: -n, bodyWidth: n, armLength: -n, midsection: n, handSize: n,
      }, gender, { preset: "Athletic", values: { thighs: n, calves: -n, arms: n } });
      const u = scale;
      // Preserve the order of horizontal rings, especially above the ankle.
      for (let j = 8; j < 132; j++) {
        const y = j * .01 * u;
        const height = t => map.body(.1 * u, t, 0, true)[1];
        assert.ok(height(y + .01 * u) - height(y) > .005 * u, "compressed ring at " + j + " / " + n);
      }
      // Keep neighbouring vertices in order along the inner thigh.
      for (const h of [.775, .82, .88, .93]) {
        const x = t => map.body(t * u, h * u, .059 * u, true)[0];
        for (let k = 0; k < 75; k++)
          assert.ok(x((k+1)/1000) > x(k/1000), "reversed thigh at " + k + " / " + n);
      }
      // Check the back-to-front ordering at the small of the back.
      for (let j = 95; j <= 125; j += 3) {
        const depth = z => map.body(.105 * u, j * .01 * u, z * u, true)[2];
        for (let k = -10; k < 10; k++)
          assert.ok(depth((k + 1) / 100) - depth(k / 100) > .001 * u);
      }
      // A horizontal forearm cannot shear apart as the rib cage widens.
      const arm = y => map.body(.42 * u, y * u, 0)[0];
      assert.ok(Math.abs(arm(1.39) - arm(1.46)) < .003 * u, "forearm shear at " + n);
    }
  });
}

test("the Three.js preview adds soft reflections to leather and leaves eyes alone", () => {
  const mat = name => ({ isMToonMaterial: true, name, onBeforeCompile() {}, customProgramCacheKey: () => "base" });
  const boot = mat("Shoes · Boots _CLOTH"), eye = mat("EyeIris");
  applyMazatStyle({ materials: [boot, eye] }, {asset:{extras:{mazatStyle:"Qazmon"}}});
  const shader = {fragmentShader: "col += rimMix * rim;"};
  boot.onBeforeCompile(shader);
  assert.match(shader.fragmentShader, /directionalLights/);
  assert.equal(eye.customProgramCacheKey(), "base");
});
