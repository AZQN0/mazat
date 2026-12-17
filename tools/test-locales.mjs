import { readFile } from "node:fs/promises";
import { test } from "node:test";
import assert from "node:assert/strict";

test("every supported translation has matching keys and placeholders", async () => {
  const names = ["ja", "zh-Hans", "es", "pt-BR", "ko", "tr"];
  const tokens = (s) => (s.match(/\{\w+\}/g) || []).sort();
  let keys;
  for (const locale of names) {
    const file = new URL("../src/locales/" + locale + ".json", import.meta.url);
    const table = JSON.parse(await readFile(file, "utf8"));
    keys ??= Object.keys(table).sort();
    assert.deepEqual(Object.keys(table).sort(), keys, locale);
    for (const key of keys) {
      assert.ok(table[key].trim(), locale + " missing " + key);
      assert.deepEqual(tokens(table[key]), tokens(key), locale + " " + key);
    }
    for (const key of [
      "Settings",
      "Primary",
      "Secondary",
      "Tertiary",
      "All",
      "Surface",
      "Skin palette",
      "Human",
      "Fantasy",
      "Coming soon",
      "Home carousel",
      "New character",
      "Export VRM",
      "Integrate with agent",
      "Get integration kit",
    ])
      assert.ok(Object.hasOwn(table, key), key);
  }
});
