import { accessories } from "./ornaments.js";
import { enabled } from "./traits.js";
import { polish } from "./footwear.js";
import {
  wardrobeCatalog,
  defaultTints,
  cutName,
  materialKeys,
  surfaces,
} from "./wardrobe.js";
import { starterWear } from "./catalog.js";
import { buildLocks } from "./strands.js";
import { packAvatar } from "./avatar.js";
import { bounds, syncBounds, stream } from "./fit.js";
import { decode, convertIndexedToRgb, encode } from "fast-png";

export const clothes = {
  Tops: "Tops",
  Bottoms: "Bottoms",
  Shoes: "Shoes",
  Outerwear: "Outerwear",
  Socks: "Socks",
  AccessoryNeck: "Neck",
  AccessoryArm: "Arms",
  AccessoryWaist: "Belts",
  AccessoryLeg: "Legs",
  InnerTop: "Undershirts",
  InnerBottom: "Base shorts",
  Onepiece: "Outfits",
};
export const styles = {
  AllHair: "Styles",
  Front: "Front",
  Back: "Back",
  Tied: "Ties",
  Sideburns: "Sides",
  Ahoge: "Cowlicks",
  Hanege: "Flyaways",
  Base: "Scalp",
};
export function selectPiece(p, slot, id, catalog = []) {
  const hair = Object.hasOwn(styles, slot),
    group = hair ? "locks" : "wear";
  const set = (p[group] ??= {});
  const previous = { ...set };
  if (slot === "AllHair") {
    p.locks = { AllHair: id };
    return;
  }
  if (hair && ["Front", "Back"].includes(slot)) {
    delete set.AllHair;
    if (slot === "Front") set.Back ??= "Back-101";
    else set.Front ??= "Front-001";
  }
  if (!hair && id) {
    const bundled = !Object.keys(previous).length && p.outfit !== "none";
    const splitting =
      !!previous.Onepiece && (slot === "Tops" || slot === "Bottoms");
    if (slot === "Onepiece") {
      delete set.Tops;
      delete set.Bottoms;
      delete set.AccessoryWaist;
    } else if (slot === "Tops" || slot === "Bottoms") delete set.Onepiece;
    if ((bundled || splitting) && slot !== "Onepiece") {
      set.Tops ??= starterWear.Tops;
      set.Bottoms ??= starterWear.Bottoms;
    }
    if (bundled && slot !== "Shoes") set.Shoes = starterWear.Shoes;
  }
  if (id) set[slot] = id;
  else delete set[slot];
  if (!hair) {
    if (!Object.keys(set).length) p.outfit = "none";
    const retained = new Set(
      catalog
        .filter(
          (r) =>
            set[r.slot] === r.id ||
            (r.legacySlot && set[r.legacySlot] === r.id),
        )
        .flatMap(materialKeys),
    );
    // Keep edits on a retained part even if preceding slots change their material count.
    const ids = (slots) =>
      Object.values(slots).flatMap(
        (key) =>
          catalog
            .find((x) => x.id === key)
            ?.parts.map((_, i) => key + "-" + i) || [],
      );
    const old = ids(previous),
      updated = ids(set);
    const first = ["Tio", "Rimor"].includes(p.base) ? 16 : 23;
    for (const field of ["tints", "textures"]) {
      const next = Object.fromEntries(
        Object.entries(p[field]).filter(([key]) => retained.has(key)),
      );
      old.forEach((key, k) => {
        const index = updated.indexOf(key);
        if (index >= 0 && p[field][first + k])
          next[first + index] = p[field][first + k];
      });
      p[field] = next;
    }
    if (id && id !== previous[slot])
      Object.assign(p.tints, defaultTints(catalog.find((r) => r.id === id)));
  }
}
export async function pieces(model, p, rig, load, fabricMap, color) {
  const names = [
    ...Object.entries(p.wear || {}),
    ...Object.entries(p.locks || {}),
  ];
  const separates = p.outfit === "none" || Object.keys(p.wear || {}).length > 0;
  const adorn = [p.ears, p.facialHair, p.earrings].some(enabled);
  if (!names.length && !separates && !adorn) return {};
  if (p.base === "import")
    throw Error("Studio parts require a fitted starter.");
  const get = (name) => load("pieces/" + name);
  const catalog = wardrobeCatalog(
    JSON.parse(new TextDecoder().decode(await get("index.json"))),
  );
  const rows = names.map(([slot, id]) => {
    const x = catalog.find(
      (x) => (x.slot === slot || x.legacySlot === slot) && x.id === id,
    );
    if (
      !x ||
      !Object.hasOwn(x.parts ? clothes : styles, slot) ||
      !Object.hasOwn(x.parts ? p.wear : p.locks, slot)
    )
      throw Error("Unknown part: " + slot);
    return x.slot === slot ? x : { ...x, slot };
  });
  if (p.locks?.AllHair && (p.locks.Front || p.locks.Back))
    throw Error("Choose a complete style or separate front and back hair.");
  if (p.wear?.Onepiece && (p.wear.Tops || p.wear.Bottoms))
    throw Error("Choose an outfit or separates.");
  const { doc, binary } = model;
  let size = binary.length;
  const chunks = [binary],
    maps = new Map();
  function accessor(buf, type, componentType = 5126) {
    const offset = Math.ceil(size / 4) * 4;
    chunks.push(
      new Uint8Array(offset - size),
      new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength),
    );
    size = offset + buf.byteLength;
    const index =
      doc.bufferViews.push({
        buffer: 0,
        byteOffset: offset,
        byteLength: buf.byteLength,
      }) - 1;
    const a = {
      bufferView: index,
      componentType,
      type,
      count: buf.length / { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 }[type],
    };
    if (type === "VEC3") syncBounds(a, buf);
    return doc.accessors.push(a) - 1;
  }
  const node = (kind) =>
    doc.nodes.find((n) => n.name === kind && n.mesh != null);
  const scalp = bounds(model, /_HairBack_/);
  const scale = scalp.max[0] / 0.0961;
  const shift = [0, scalp.max[1] - 1.658 * scale, scalp.min[2] + 0.139 * scale];
  async function append(mesh, material, { file, n, count }, hair = false, row) {
    const data = await get(file);
    const f = (offset, size) =>
      new Float32Array(data.buffer, data.byteOffset + offset, size);
    const u = (offset, size) =>
      new Uint16Array(data.buffer, data.byteOffset + offset, size);
    let pos = f(0, n * 3),
      normal = f(n * 12, n * 3),
      uv = f(n * 24, n * 2),
      index;
    let j, w;
    if (hair) {
      ({ pos, normal, uv, index } = buildLocks(
        pos,
        uv,
        p.build === "Chibi",
        p.build === "PS2",
      ));
      n = pos.length / 3;
      const head = doc.skins[node("Hair").skin].joints.findIndex(
        (i) => doc.nodes[i].name === "J_Bip_C_Head",
      );
      if (head < 0) throw Error("Missing scalp joint");
      j = new Uint16Array(n * 4);
      w = new Float32Array(n * 4);
      for (let i = 0; i < n; i++) {
        j[4 * i] = head;
        w[4 * i] = 1;
        for (let k = 0; k < 3; k++)
          pos[3 * i + k] = pos[3 * i + k] * scale + shift[k];
      }
    } else {
      index = u(n * 56, count);
      const unit = rig === "Rimor" ? 1.17 : 1;
      if (row.id.endsWith("-Pleated") && row.slot !== "Bottoms") {
        const visible = [];
        for (let k = 0; k < count; k += 3) {
          const i = 3 * index[k];
          const wrist = Math.abs(pos[i]) > 0.36 * unit;
          if (
            row.slot === "AccessoryLeg"
              ? pos[i + 1] < 0.9 * unit
              : row.slot === "AccessoryArm"
                ? wrist
                : !wrist
          )
            visible.push(index[k], index[k + 1], index[k + 2]);
        }
        index = new Uint16Array(visible);
      }
      pos = fitCut(
        pos,
        row,
        unit,
        p.wear.Outerwear === "Outerwear-Initial_010",
      );
      j = u(n * 32, 4 * n);
      w = f(40 * n, 4 * n);
    }
    mesh.primitives.push({
      ...(hair && p.build === "PS2" ? { extras: { mazatLock: true } } : {}),
      material,
      indices: accessor(
        index,
        "SCALAR",
        index.BYTES_PER_ELEMENT === 4 ? 5125 : 5123,
      ),
      attributes: {
        POSITION: accessor(pos, "VEC3"),
        NORMAL: accessor(normal, "VEC3"),
        TEXCOORD_0: accessor(uv, "VEC2"),
        JOINTS_0: accessor(j, "VEC4", 5123),
        WEIGHTS_0: accessor(w, "VEC4"),
      },
    });
  }
  const wig = doc.meshes[node("Hair").mesh],
    mat = wig.primitives[0].material;
  if (p.locks?.AllHair || p.locks?.Front || p.locks?.Back) wig.primitives = [];
  for (const row of rows)
    if (row.shape) await append(wig, mat, row.shape, true);
  const garments = rows.filter((row) => row.parts);
  const tank = rig === "Rimor" && garments.find((r) => r.id === "InnerTop-003");
  if (tank) {
    tank.ribbed = await get("ribbed-tank.png").catch(() => null);
    // Keep the flat layer under jackets, but cut a loose shell for a standalone top.
    if (tank.ribbed && !p.wear.Tops && !p.wear.Onepiece && !p.wear.Outerwear)
      tank.shell = true;
  }
  const waist = [];
  if (separates) {
    const body = doc.meshes[node("Body").mesh];
    body.primitives = body.primitives.filter(
      (q) => !/_CLOTH/.test(doc.materials[q.material].name),
    );
    const fabric = doc.materials.find((m) => m.name.includes("_CLOTH"));
    for (const row of garments)
      for (const [index, part] of row.parts.entries()) {
        const m = structuredClone(fabric);
        const fabricInfo = surfaces(row)[index];
        // A few pieces sold as skirts have independently meshed legs.
        // Treat the utility skirt's calf boots and thigh straps separately.
        if (skirtPanel(row) && (row.id !== "Bottoms-141" || index === 0)) {
          fabricInfo.skirt = true;
          if (row.id === "Bottoms-008") fabricInfo.longPleats = true;
          if (/pleated/i.test(cutName(row)) || part[rig].n === 723)
            fabricInfo.flared = true;
        }
        if (
          (row.family ?? row.id) === "Bottoms-Preset_F" ||
          row.id === "Bottoms-131"
        )
          fabricInfo.cuffs = true;
        m.name = clothes[row.slot] + " · " + fabricInfo.label + " _CLOTH";
        m.extras = { ...m.extras, mazatFabric: fabricInfo };
        m.doubleSided = true;
        m.alphaMode = "MASK";
        m.alphaCutoff = 0.45;
        m.pbrMetallicRoughness.baseColorFactor = [1, 1, 1, 1];
        m.extensions.VRMC_materials_mtoon.shadeMultiplyTexture.index =
          m.pbrMetallicRoughness.baseColorTexture.index;
        const i = doc.materials.push(m) - 1;
        maps.set(i, await fabricMap(part.map));
        await append(body, i, part[rig], false, row);
        if (["Tops", "Bottoms", "AccessoryWaist"].includes(row.slot))
          waist.push({
            primitive: body.primitives.at(-1),
            outer: row.slot === "Tops",
            belt: row.slot === "AccessoryWaist",
            file:
              part[rig].file +
              (p.wear.Outerwear === "Outerwear-Initial_010" ? "/cape" : ""),
          });
      }
    if (tank?.shell) {
      const skin = body.primitives.find((q) =>
        /_Body_\d+_SKIN/.test(doc.materials[q.material].name),
      );
      const m = structuredClone(fabric);
      m.name = "Ribbed tank _CLOTH";
      m.extras = {
        mazatFabric: {
          key: "InnerTop-003.layer",
          slot: "InnerTop",
          label: "Ribbed tank",
        },
      };
      m.alphaMode = "MASK";
      m.alphaCutoff = 0.45;
      m.doubleSided = true;
      m.pbrMetallicRoughness.baseColorFactor = [1, 1, 1, 1];
      m.extensions.VRMC_materials_mtoon.shadeMultiplyTexture.index =
        m.pbrMetallicRoughness.baseColorTexture.index;
      const material = doc.materials.push(m) - 1;
      maps.set(material, tank.ribbed);
      const uv = stream(model, skin.attributes.TEXCOORD_0),
        tri = stream(model, skin.indices),
        ids = [],
        vertices = new Map();
      for (let i = 0; i < tri.length; i += 3) {
        const t = tri.subarray(i, i + 3);
        if (
          !t.some(
            (j) =>
              uv[2 * j] > 0.226 &&
              uv[2 * j] < 0.774 &&
              uv[2 * j + 1] > 0.07 &&
              uv[2 * j + 1] < 0.535,
          )
        )
          continue;
        for (const j of t) {
          if (!vertices.has(j)) vertices.set(j, vertices.size);
          ids.push(vertices.get(j));
        }
      }
      const attributes = {};
      for (const [name, id] of Object.entries(skin.attributes)) {
        const src = stream(model, id),
          a = doc.accessors[id],
          step = src.length / a.count;
        const out = new src.constructor(vertices.size * step);
        for (const [i, j] of vertices)
          out.set(src.subarray(step * i, step * i + step), step * j);
        if (name === "POSITION") {
          // Offset duplicate UV seam vertices identically, including the underarm.
          for (const [i, j] of vertices) {
            const ease =
              0.0045 +
              0.017 * Math.max(0, Math.min(1, (uv[2 * i + 1] - 0.26) / 0.15));
            const x = out[3 * j],
              y = out[3 * j + 1],
              z = out[3 * j + 2];
            const d = Math.max(0.07, Math.hypot(x, z));
            out[3 * j] += (x * ease) / d;
            out[3 * j + 2] += (z * ease) / d;
            if (z > 0.04 && y > 1.05 && y < 1.39)
              out[3 * j + 2] += 0.012 * Math.exp(-(((y - 1.245) / 0.091) ** 2));
          }
        }
        if (name === "NORMAL") {
          const pos = stream(model, skin.attributes.POSITION);
          for (const [i, j] of vertices) {
            let y = pos[3 * i + 1];
            if (y > 1.06 && y < 1.39 && out[3 * j + 2] > 0.2) {
              out[3 * j + 1] *= 0.18;
              out[3 * j + 2] = Math.sqrt(
                Math.max(0, 1 - out[3 * j] ** 2 - out[3 * j + 1] ** 2),
              );
            }
          }
        }
        attributes[name] = accessor(out, a.type, a.componentType);
      }
      body.primitives.push({
        material,
        attributes,
        indices: accessor(new Uint16Array(ids), "SCALAR", 5123),
      });
      waist.push({
        primitive: body.primitives.at(-1),
        outer: true,
        file: "male-ribbed-tank",
      });
    }
  }
  if (adorn)
    accessories({
      doc,
      wig: wig.primitives,
      accessor,
      textures: maps,
      p,
      rig,
      color,
    });
  const cap = rows.find((x) => x.cap);
  return {
    packed: packAvatar(doc, chunks, size),
    maps,
    cap: cap && (await get(cap.cap)),
    garments,
    separates,
    waist,
  };
}
function pixels(png) {
  const im = decode(png);
  const data = im.palette ? convertIndexedToRgb(im) : im.data;
  return { ...im, data, channels: data.length / (im.width * im.height) };
}
export async function dress(
  png,
  rows,
  load,
  fabricMap,
  layerMap = (_, png) => png,
  customHarness = false,
  detail = false,
  toenails,
) {
  const src = pixels(png),
    { width, height } = src,
    data = new Uint8Array(width * height * 4);
  const apply = (a, mask = false) => {
    const c = a.channels;
    for (let y = 0, i = 0; y < height; y++) {
      const row = Math.floor((y * a.height) / height) * a.width;
      for (let x = 0; x < width; x++, i += 4) {
        const j = (row + Math.floor((x * a.width) / width)) * c;
        if (mask) {
          if (a.data[j] < 128) data[i + 3] = 0;
          continue;
        }
        const alpha = c === 4 ? a.data[j + 3] / 255 : 1;
        for (let k = 0; k < 3; k++)
          data[i + k] =
            data[i + k] * (1 - alpha) + a.data[j + (c < 3 ? 0 : k)] * alpha;
        data[i + 3] = 255;
      }
    }
  };
  apply(src);
  polish(data, width, height, toenails);
  // Both fitted rigs share the same chest UV islands. Shade the skin before
  // underwear and coverage masks so fabric always covers this optional layer.
  if (detail)
    for (const u of [0.45, 0.55]) {
      for (let y = Math.floor(0.252 * height); y < 0.272 * height; y++)
        for (
          let x = Math.floor((u - 0.01) * width);
          x < (u + 0.01) * width;
          x++
        ) {
          const r = Math.hypot(
            (x + 0.5) / width - u,
            (y + 0.5) / height - 0.262,
          );
          const coverage = Math.min(1, Math.max(0, (0.0075 - r) * width + 0.5));
          const amount = coverage * (r < 0.0025 ? 1 : 0.63);
          const i = (y * width + x) * 4;
          for (let k = 0; k < 3; k++)
            data[i + k] = Math.round(
              data[i + k] * (1 - amount * [0.16, 0.38, 0.31][k]),
            );
        }
    }
  for (const row of rows)
    for (const file of row.shell ? [] : row.layers)
      apply(
        pixels(
          layerMap(row.id + ".layer", row.ribbed ?? (await fabricMap(file))),
        ),
      );
  for (const file of new Set(rows.flatMap((row) => row.mask)))
    apply(pixels(await load("pieces/" + file)), true);
  // The three harness variants ship with a completely white body mask.
  // Their leggings share the body UVs. Hide only the covered pelvis and leg
  // islands, leaving an inset at the waistband and ankle hems for movement.
  if (rows.some((row) => /^Bottoms-14[023]$/.test(row.id)) && !customHarness) {
    for (let y = Math.ceil(0.424 * height); y < 0.973 * height; y++) {
      for (let x = 0; x < width; x++) {
        const leg = x < 0.24 * width || x >= 0.76 * width;
        // The narrow gusset sits between two foot islands.
        const pelvis =
          y < 0.569 * height ||
          (Math.abs(x / width - 0.5) < 0.011 && y < 0.632 * height);
        if (leg ? y >= 0.511 * height : pelvis)
          data[(y * width + x) * 4 + 3] = 0;
      }
    }
  }
  return encode({ width, height, data, channels: 4 }, { zlib: { level: 1 } });
}

function skirtPanel(row) {
  return (
    row.slot === "Bottoms" &&
    /skirt/i.test(cutName(row)) &&
    row.id !== "Bottoms-131"
  );
}
// Fit in the common T-pose, before measuring the shirt's clearance. Source
// arrays point into the reusable library cache. Only change private copies.
function fitCut(source, row, unit, underCape) {
  const sleeve = underCape && (row.slot === "Tops" || row.slot === "Onepiece");
  const skirt = skirtPanel(row);
  const draped = (row.family ?? row.id) === "Bottoms-8390ec170bdb1a5f";
  const shorts =
    row.slot === "Bottoms" &&
    (/short|cutoff/i.test(cutName(row)) || row.id === "Bottoms-131");
  const belt = row.slot === "AccessoryWaist",
    poncho = row.id === "Outerwear-Initial_010";
  if (!skirt && !shorts && !poncho && !belt && !sleeve) return source;
  const pos = source.slice();
  const fall = (y, c, w) => Math.exp(-(((y - c) / w) ** 2));
  for (let i = 0; i < pos.length; i += 3) {
    let [x, y, z] = [pos[i] / unit, pos[i + 1] / unit, pos[i + 2] / unit];
    if (sleeve) {
      const arm =
        Math.min(1, Math.max(0, (Math.abs(x) - 0.114) / 0.075)) *
        Math.min(1, Math.max(0, (0.508 - Math.abs(x)) / 0.09)) *
        fall(y, 1.226, 0.177);
      z -= (z + 0.022) * arm * 0.46;
      y -= (y - 1.22) * arm * 0.46;
      x *= 1 - 0.047 * arm;
    } else if (poncho) {
      const torso = fall(y, 1.1, 0.226);
      z *= 1 + 0.135 * torso;
      y +=
        0.012 * fall(y, 1.256, 0.08) +
        0.012 * fall(y, 1.266, 0.055) * fall(Math.abs(x), 0.237, 0.121);
      x *= 1 + 0.034 * torso;
    } else if (belt) {
      x *= 1.075;
      z *= 1.18;
      y += 0.037;
    } else {
      if (draped) {
        const rise = Math.max(0, Math.min(1, (y - 0.36) / 0.39));
        y += 0.202 * rise * rise;
        z += 0.023 * rise;
        x *= 1 - 0.145 * rise ** 4;
      }
      const volume = fall(y, 0.804, 0.103);
      const front = Math.tanh(z / 0.045);
      if (row.id === "Bottoms-141" && y < 0.53) continue;
      if (skirt) {
        z +=
          front *
          (volume * (0.013 + 0.018 * fall(x, 0, 0.077)) +
            0.014 * fall(y, 0.63, 0.12));
        x *= 1 + 0.044 * volume;
      } else {
        const center = Math.sign(x) * 0.08;
        x +=
          (x - center) *
          (0.077 * volume +
            (row.id === "Bottoms-131" ? 0.13 * fall(y, 0.62, 0.1) : 0)) *
          Math.min(1, Math.abs(x) / 0.028);
        z +=
          front *
          (volume * 0.012 +
            (row.id === "Bottoms-131" ? 0.014 * fall(y, 0.62, 0.13) : 0));
      }
    }
    pos[i] = x * unit;
    pos[i + 1] = y * unit;
    pos[i + 2] = z * unit;
  }
  return pos;
}
