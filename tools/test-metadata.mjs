import assert from "node:assert/strict";
import test from "node:test";
import { packAvatar, projectSource, readAvatar } from "../src/avatar.js";

const licenseUrl = "https://vrm.dev/licenses/1.0/";
const expected = {
  name: "Orange",
  authors: [" "],
  licenseUrl,
  thumbnailImage: 0,
};
const original = {
  ...expected,
  authors: ["Old Studio", "Previous artist"],
  contactInformation: "old@example.invalid",
  copyrightInformation: "Prior export",
  references: ["source"],
  allowRedistribution: false,
  avatarPermission: "onlyAuthor",
  creditNotation: "required",
  commercialUsage: "personalNonProfit",
  modification: "prohibited",
};
const doc = {
  asset: { version: "2.0" },
  buffers: [{ byteLength: 4 }],
  extensions: {
    VRMC_vrm: {
      specVersion: "1.0",
      meta: original,
      humanoid: { humanBones: {} },
    },
    VRMC_springBone: { specVersion: "1.0" },
  },
};
const payload = Uint8Array.of(0, 14, 255, 2);

test("VRM output keeps the name, thumbnail zero, rig and binary without inheriting the donor", () => {
  const copy = structuredClone(doc);
  const bytes = packAvatar(copy, [payload], payload.length);
  const result = readAvatar(bytes);
  assert.deepEqual(copy, doc);
  assert.deepEqual(result.doc.extensions.VRMC_vrm.meta, expected);
  result.doc.extensions.VRMC_vrm.meta = original;
  assert.deepEqual(result.doc, doc);
  assert.deepEqual(result.binary, payload);
  assert.equal(projectSource(bytes), bytes);
});

function rawAvatar(input) {
  const json = Buffer.from(JSON.stringify(input));
  const length = Math.ceil(json.length / 4) * 4;
  const bytes = Buffer.alloc(length + 28 + payload.length, 32);
  [0x46546c67, 2, bytes.length, length, 0x4e4f534a].forEach((n, i) =>
    bytes.writeUInt32LE(n, i * 4),
  );
  json.copy(bytes, 20);
  bytes.writeUInt32LE(payload.length, 20 + length);
  bytes.writeUInt32LE(0x004e4942, 24 + length);
  bytes.set(payload, 28 + length);
  return bytes;
}

test("old embedded project sources are cleaned independently of rendered output", () => {
  const bytes = rawAvatar(doc);
  const cleaned = projectSource(bytes);
  assert.deepEqual(readAvatar(bytes).doc.extensions.VRMC_vrm.meta, original);
  assert.deepEqual(readAvatar(cleaned).doc.extensions.VRMC_vrm.meta, expected);
  assert.deepEqual(readAvatar(cleaned).binary, payload);
  assert.equal(projectSource(cleaned), cleaned);
});

test("glTF credits are removed even if the VRM metadata is already minimal", () => {
  const input = structuredClone(doc);
  input.extensions.VRMC_vrm.meta = expected;
  input.extras = { authors: ["Previous artist"], scale: 1 };
  const asset = {
    version: "2.0",
    generator: "Test exporter",
    extras: { mazatBuild: "Chibi" },
  };
  input.asset = {
    ...asset,
    copyright: "Previous studio",
    extras: { ...asset.extras, author: "Artist", copyrightInformation: "Old" },
  };
  const bytes = rawAvatar(input);
  const originalInput = structuredClone(input);
  for (const output of [
    packAvatar(input, [payload], payload.length),
    projectSource(bytes),
  ]) {
    const result = readAvatar(output);
    assert.deepEqual(result.doc.asset, asset);
    assert.deepEqual(result.doc.extras, { scale: 1 });
    assert.deepEqual(result.doc.extensions.VRMC_vrm.meta, expected);
    assert.deepEqual([...result.binary], [...payload]);
    assert.equal(projectSource(output), output);
  }
  assert.deepEqual(input, originalInput);
  assert.deepEqual(readAvatar(bytes).doc, originalInput);
});

test("avatars without a preview retain no optional fields", () => {
  const copy = structuredClone(doc);
  delete copy.extensions.VRMC_vrm.meta.thumbnailImage;
  const { doc: result } = readAvatar(
    packAvatar(copy, [payload], payload.length),
  );
  assert.deepEqual(result.extensions.VRMC_vrm.meta, {
    name: "Orange",
    authors: [" "],
    licenseUrl,
  });
});
