// Compare both the checkout and deploy copy to reviewed content, including
// otherwise unreferenced files. Use normalized relative paths on Windows.
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { checkLibrary } from "./check-library.mjs";

const update = process.argv[2] === "--update";
const root = resolve(update ? "public/library" : process.argv[2] || "public/library");
const lock = new URL("./library-lock.json", import.meta.url);
const groups = new Map();
for (const file of [...checkLibrary(root)].sort()) {
  const folder = file.includes("/") ? file.split("/")[0] : ".";
  if (!groups.has(folder))
    groups.set(folder, { files: 0, bytes: 0, hash: createHash("sha256") });
  const group = groups.get(folder);
  const bytes = readFileSync(resolve(root, file));
  group.hash.update(JSON.stringify([file, bytes.length])).update(bytes);
  group.bytes += bytes.length;
  group.files++;
}
const result = Object.fromEntries([...groups].map(([key, {files, bytes, hash}]) =>
  [key, { files, bytes, sha256: hash.digest("hex") }]));
if (update) {
  writeFileSync(lock, JSON.stringify(result, null, 2) + "\n");
  console.log("Updated tools/library-lock.json. Review the changed folders before sharing.");
} else {
  const expected = JSON.parse(readFileSync(lock, "utf8"));
  const diff = [...new Set([...Object.keys(expected), ...Object.keys(result)])]
    .filter(key => JSON.stringify(result[key]) !== JSON.stringify(expected[key]));
  if (diff.length) throw Error("Library content differs in " + diff.join(", ") +
    ". Restore missing or modified files. Rebuild the lock only for intentional library updates.");
  console.log("Verified library hashes in", root);
}
