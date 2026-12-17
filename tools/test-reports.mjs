import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assess, payload, accepts, run } from "./report-bug.mjs";

const draft = {
  title: "Shading resets on export",
  agent: "QA bot",
  version: "abc1234",
  environment: "Windows Chrome 145",
  steps: ["Open test VRM", "Set Anime then export"],
  expected: "Preserve outline",
  actual: "Missing outline",
  evidence: "Reproduced twice with ```local``` fixture",
  searchTerms: ["outline", "shading"],
  reviewed: {},
};
const user = { type: "Bot", login: "test[bot]" };
const issue = (d, history = []) => ({
  ...payload(d, assess(d, history).receipt),
  number: 101,
  user,
});
const old = {
  number: 4,
  title: "Missing outline after import",
  state: "closed",
  updated_at: "2026-01-01",
};

test("only app bot reports with intact draft and search receipt pass", async () => {
  const valid = issue(draft);
  const history = async () => [];
  assert.equal(await accepts(valid, history), true);
  for (const changes of [
    { user: { ...user, type: "User" } },
    { title: "Something else" },
    { body: "wrong format" },
    { body: valid.body.replace("twice", "once") },
  ]) {
    assert.equal(await accepts({ ...valid, ...changes }, history), false);
  }
  assert.throws(() => assess({ ...draft, steps: ["", "", ""] }, []));
  assert.throws(() =>
    assess({ ...draft, searchTerms: ["Outline", "outline"] }, []),
  );
});
test("open and closed duplicates stop filing, PRs are excluded", () => {
  for (const state of ["open", "closed"]) {
    const prior = { ...old, title: "[Bug] SHADING resets on export!", state };
    assert.match(assess(draft, [prior]).error, /Existing title/);
    assert.equal(assess(draft, [{ ...prior, pull_request: {} }]).error, "");
  }
});
test("a related issue requires review and an updated resolution invalidates a receipt", async () => {
  const reviewed = {
    ...draft,
    reviewed: { 4: "This occurs on export even without importing." },
  };
  assert.match(assess(draft, [old]).error, /Review/);
  assert.equal(await accepts(issue(reviewed, [old]), async () => [old]), true);
  assert.equal(
    await accepts(issue(reviewed, [old]), async () => [
      { ...old, state: "open" },
    ]),
    false,
  );
});
test("submission scans all pages and does not post on duplicate or denied credentials", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "mazat-test-"));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const file = join(dir, "draft.json");
  await writeFile(file, JSON.stringify(draft));
  const args = ["submit", file, assess(draft, []).receipt];
  const first = Array.from({ length: 100 }, (_, i) => ({
    number: i + 1,
    title: "Unrelated issue",
  }));
  await assert.rejects(
    run(args, async (url, method) => {
      assert.equal(method, undefined);
      assert.match(url, /state=all/);
      return url.endsWith("page=1") ? first : [issue(draft)];
    }),
    /Existing title/,
  );
  await assert.rejects(
    run(args, async (url) => {
      if (url.startsWith("/installation/")) throw Error("Denied");
      return [];
    }),
    /Denied/,
  );
  let count = 0;
  await run(args, async (url, method, data) => {
    if (method === "POST") {
      count++;
      assert.deepEqual(data, payload(draft, args[2]));
      return { html_url: "mock issue" };
    }
    return [];
  });
  assert.equal(count, 1);
});
test("moderation closes a direct human post and dispatch enforces check before opening", async (t) => {
  const dir = await mkdtemp(join(tmpdir(), "mazat-events-"));
  const file = join(dir, "event.json");
  const env = {
    GITHUB_EVENT_PATH: file,
    GITHUB_EVENT_NAME: "workflow_dispatch",
    GITHUB_REF: "refs/heads/main",
  };
  const prev = { ...process.env };
  Object.assign(process.env, env);
  t.after(async () => {
    for (const k of Object.keys(env))
      if (prev[k] === undefined) delete process.env[k];
      else process.env[k] = prev[k];
    await rm(dir, { recursive: true, force: true });
  });
  const event = {
    repository: { full_name: "maravillalabs/mazat" },
    issue: { number: 101 },
    inputs: {
      report: JSON.stringify(draft),
      receipt: assess(draft, []).receipt,
    },
  };
  await writeFile(file, JSON.stringify(event));
  const writes = [];
  const api = async (url, method, data) => {
    if (method) {
      writes.push({ method, data });
      return { html_url: "mock issue" };
    }
    if (url.includes("?")) return [];
    return {
      ...issue(draft),
      user: { type: "User" },
      state: "open",
      labels: [],
    };
  };
  await run(["moderate"], api);
  assert.equal(writes[0].data.state, "closed");
  await run(["dispatch"], api);
  assert.equal(writes[1].method, "POST");
  event.inputs.receipt = "stale";
  await writeFile(file, JSON.stringify(event));
  await assert.rejects(run(["dispatch"], api), /check again/);
  assert.equal(writes.length, 2);
});
