// Build-time primitives for testing the public import → Anime → VRM pipeline.
// No starter assets, character files or texture packs are inputs to this module.
import * as T from "three";
import { encode } from "fast-png";
import { packAvatar } from "../src/avatar.js";
import { project } from "../src/catalog.js";
import { compose } from "../src/compose.js";

export const presets = [
  ["Sol", "#e34a37", "#fcb54c", 0],
  ["Rio", "#088d93", "#65efe0", 1],
  ["Luna", "#7553c3", "#f195bf", 2],
];

export async function sample([name, primary, trim, style]) {
  const bones = {},
    chunks = [];
  let size = 0;
  const doc = {
    asset: { version: "2.0", generator: "Mazat / Meadow" },
    extensionsUsed: ["VRMC_vrm", "VRMC_materials_mtoon", "KHR_materials_unlit"],
    extensions: {
      VRMC_vrm: {
        specVersion: "1.0",
        meta: { name },
        humanoid: { humanBones: bones },
      },
    },
    nodes: [],
    scenes: [{ nodes: [0] }],
    scene: 0,
    buffers: [],
    bufferViews: [],
    accessors: [],
    meshes: [],
    materials: [],
    images: [],
    textures: [],
  };
  function view(data) {
    const bytes = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
    chunks.push(bytes);
    const id =
      doc.bufferViews.push({
        buffer: 0,
        byteOffset: size,
        byteLength: bytes.length,
      }) - 1;
    const pad = (4 - (bytes.length % 4)) % 4;
    if (pad) chunks.push(new Uint8Array(pad));
    size += bytes.length + pad;
    return id;
  }
  function attr(a, bounds) {
    return (
      doc.accessors.push({
        bufferView: view(a.array),
        componentType: a.array instanceof Uint16Array ? 5123 : 5126,
        count: a.count,
        type: ["", "SCALAR", "VEC2", "VEC3"][a.itemSize],
        ...bounds,
      }) - 1
    );
  }
  function paint(name, hex) {
    const rgb = hex
      .slice(1)
      .match(/../g)
      .map((x) => parseInt(x, 16));
    const png = encode({
      width: 4,
      height: 4,
      channels: 4,
      data: new Uint8Array(
        Array(16)
          .fill([...rgb, 255])
          .flat(),
      ),
    });
    const source =
      doc.images.push({ bufferView: view(png), mimeType: "image/png" }) - 1;
    const index = doc.textures.push({ source }) - 1;
    return (
      doc.materials.push({
        name,
        pbrMetallicRoughness: {
          baseColorTexture: { index },
          metallicFactor: 0,
          roughnessFactor: 1,
        },
        extensions: {
          KHR_materials_unlit: {},
          VRMC_materials_mtoon: {
            specVersion: "1.0",
            shadeMultiplyTexture: { index },
            shadeColorFactor: [0.59, 0.5, 0.62],
            shadingToonyFactor: 0.95,
            outlineWidthMode: "worldCoordinates",
            outlineWidthFactor: 0.001,
            outlineColorFactor: [0.045, 0.025, 0.04],
          },
        },
      }) - 1
    );
  }
  const shell = paint("Jacket", primary),
    gold = paint("Accessory trim", trim),
    cream = paint("Helmet", "#fff4d6"),
    dark = paint("Boots", "#282133"),
    face = paint("Visor", "#182233"),
    glow = paint("Lights", "#b2fff0");
  function joint(parent, name, translation) {
    const node = doc.nodes.push({ name, translation }) - 1;
    if (parent != null) (doc.nodes[parent].children ??= []).push(node);
    bones[name] = { node };
    return node;
  }
  const shapes = new Map();
  function piece(
    parent,
    material,
    translation,
    scale,
    angle = 0,
    type = "round",
  ) {
    const key = type + material;
    if (!shapes.has(key)) {
      const g =
        type === "cone"
          ? new T.ConeGeometry(1, 2, 12)
          : type === "ring"
            ? new T.TorusGeometry(0.89, 0.11, 6, 28)
            : new T.SphereGeometry(1, 20, 14);
      g.computeBoundingBox();
      const { min, max } = g.boundingBox;
      shapes.set(
        key,
        doc.meshes.push({
          primitives: [
            {
              material,
              indices: attr(g.index),
              attributes: {
                POSITION: attr(g.attributes.position, {
                  min: min.toArray(),
                  max: max.toArray(),
                }),
                NORMAL: attr(g.attributes.normal),
                TEXCOORD_0: attr(g.attributes.uv),
              },
            },
          ],
        }) - 1,
      );
    }
    const node =
      doc.nodes.push({
        mesh: shapes.get(key),
        translation,
        scale,
        rotation: [0, 0, Math.sin(angle / 2), Math.cos(angle / 2)],
      }) - 1;
    (doc.nodes[parent].children ??= []).push(node);
  }
  const hips = joint(null, "hips", [0, 0.49, 0]),
    spine = joint(hips, "spine", [0, 0.09, 0]),
    chest = joint(spine, "chest", [0, 0.15, 0]),
    neck = joint(chest, "neck", [0, 0.13, 0]),
    head = joint(neck, "head", [0, 0.12, 0]);
  piece(hips, dark, [0, 0.01, 0], [0.17, 0.12, 0.14]);
  piece(spine, shell, [0, 0.066, 0], [0.219, 0.204, 0.167]);
  piece(spine, gold, [0, -0.022, 0], [0.222, 0.045, 0.163]);
  piece(chest, gold, [0, 0.071, 0], [0.228, 0.073, 0.18]);
  piece(chest, cream, [0, -0.016, 0.153], [0.047, 0.052, 0.022]);
  piece(chest, shell, [0, -0.04, -0.156], [0.145, 0.16, 0.075]);
  piece(chest, gold, [0, -0.024, -0.222], [0.068, 0.068, 0.025], 0, "ring");
  piece(head, cream, [0, 0.14, 0], [0.342, 0.32, 0.293]);
  piece(head, shell, [0, 0.146, 0.147], [0.319, 0.252, 0.164]);
  piece(head, face, [0, 0.134, 0.171], [0.3, 0.221, 0.159]);
  piece(head, gold, [0, 0.383, 0.13], [0.052, 0.048, 0.04]);
  for (const s of [1, -1]) {
    const side = s === 1 ? "left" : "right";
    piece(head, glow, [s * 0.107, 0.136, 0.318], [0.028, 0.061, 0.015]);
    piece(head, gold, [s * 0.172, 0.059, 0.295], [0.04, 0.012, 0.01]);
    piece(head, shell, [s * 0.311, 0.116, 0], [0.069, 0.119, 0.12]);
    piece(head, gold, [s * 0.363, 0.116, 0], [0.026, 0.075, 0.08]);
    if (style === 0) {
      piece(
        head,
        shell,
        [s * 0.221, 0.414, 0],
        [0.074, 0.164, 0.063],
        -s * 0.46,
      );
      piece(
        head,
        gold,
        [s * 0.293, 0.428, 0],
        [0.036, 0.079, 0.037],
        -s * 1.07,
      );
      piece(head, gold, [s * 0.294, 0.553, 0], [0.045, 0.045, 0.045]);
    } else if (style === 1) {
      piece(
        head,
        shell,
        [s * 0.228, 0.421, 0],
        [0.147, 0.178, 0.107],
        -s * 0.44,
        "cone",
      );
      piece(
        head,
        gold,
        [s * 0.23, 0.41, 0.059],
        [0.062, 0.092, 0.06],
        -s * 0.44,
        "cone",
      );
    } else {
      piece(
        head,
        shell,
        [s * 0.166, 0.542, 0],
        [0.085, 0.26, 0.075],
        -s * 0.19,
      );
      piece(
        head,
        gold,
        [s * 0.166, 0.566, 0.053],
        [0.049, 0.185, 0.034],
        -s * 0.19,
      );
    }
    const arm = joint(chest, side + "UpperArm", [s * 0.181, 0.012, 0]),
      elbow = joint(arm, side + "LowerArm", [s * 0.186, 0, 0]),
      hand = joint(elbow, side + "Hand", [s * 0.157, 0, 0]);
    piece(arm, shell, [s * 0.074, 0, 0], [0.138, 0.087, 0.089]);
    piece(elbow, dark, [s * 0.042, 0, 0], [0.1, 0.054, 0.054]);
    piece(elbow, gold, [s * 0.109, 0, 0], [0.035, 0.075, 0.076]);
    piece(hand, cream, [s * 0.029, 0, 0], [0.083, 0.079, 0.081]);
    const leg = joint(hips, side + "UpperLeg", [s * 0.105, -0.031, 0]),
      lower = joint(leg, side + "LowerLeg", [0, -0.198, 0]),
      foot = joint(lower, side + "Foot", [0, -0.181, 0]);
    piece(leg, dark, [0, -0.094, 0], [0.076, 0.144, 0.074]);
    piece(lower, shell, [0, -0.105, 0], [0.09, 0.143, 0.089]);
    piece(lower, gold, [0, -0.045, 0], [0.091, 0.04, 0.086]);
    piece(foot, dark, [0, -0.005, 0.038], [0.098, 0.077, 0.135]);
    piece(foot, cream, [0, 0.015, 0.092], [0.093, 0.059, 0.092]);
  }
  const source = Buffer.from(packAvatar(doc, chunks, size)).toString("base64");
  return compose(
    { ...project("import"), source, name, shading: { preset: "Anime" } },
    { importOnly: true, skins: [], hair: [] },
  );
}
