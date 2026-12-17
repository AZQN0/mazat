import { readFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { pathToFileURL } from "node:url";

const repo = "maravillalabs/mazat";
const endpoint = "/repos/" + repo + "/issues";
const json = async (path) =>
  JSON.parse((await readFile(path, "utf8")).replace(/^\uFEFF/, ""));
const template = await json(
  new URL("../.github/agent-bug.json", import.meta.url),
);
const normalize = (text) =>
  text
    .toLowerCase()
    .replace(/^\[bug\]\s*/, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();
const meaningful = (v, n) =>
  typeof v === "string" &&
  normalize(v).length >= n &&
  !/^(todo|unknown|placeholder|replace me)$/i.test(v.trim());
const object = (v) => v && typeof v === "object" && !Array.isArray(v);

function validate(d) {
  if (
    !object(d) ||
    Object.keys(d).sort().join() !== Object.keys(template).sort().join()
  )
    throw Error("Use exactly the fields in .github/agent-bug.json.");
  for (const [key, n] of Object.entries({
    title: 12,
    agent: 2,
    version: 3,
    environment: 6,
    expected: 8,
    actual: 8,
    evidence: 8,
  }))
    if (!meaningful(d[key], n)) throw Error("Complete " + key + ".");
  if (
    d.title.length > 150 ||
    /[\r\n]/.test(d.title) ||
    /^\[bug\]/i.test(d.title) ||
    JSON.stringify(d).length > 24000
  )
    throw Error("Use a short plain title and trim the report.");
  for (const key of ["steps", "searchTerms"]) {
    const list = d[key];
    if (
      !Array.isArray(list) ||
      !list.every((v) => meaningful(v, key === "steps" ? 5 : 3)) ||
      new Set(list.map(normalize)).size < 2
    )
      throw Error("Provide at least two distinct " + key + ".");
  }
  if (
    !object(d.reviewed) ||
    Object.entries(d.reviewed).some(
      ([k, v]) => !/^\d+$/.test(k) || !meaningful(v, 15),
    )
  )
    throw Error("Explain each reviewed issue by number.");
}

export function assess(d, issues) {
  validate(d);
  const title = normalize(d.title);
  const terms = d.searchTerms.map(normalize);
  const prior = issues.filter(
    (i) =>
      !i.pull_request &&
      !(
        i.state === "closed" &&
        i.state_reason === "not_planned" &&
        i.labels?.some((label) => label.name === "invalid")
      ),
  );
  const matches = prior.filter((i) => {
    const text = normalize(i.title + " " + (i.body || ""));
    return (
      normalize(i.title) === title || terms.some((term) => text.includes(term))
    );
  });
  const duplicate = matches.find((i) => normalize(i.title) === title);
  const missing = matches.filter((i) => !Object.hasOwn(d.reviewed, i.number));
  const error = duplicate
    ? "Existing title on #" +
      duplicate.number +
      ". Stop and inspect its resolution."
    : missing.length
      ? "Review matches and explain any differences in reviewed."
      : "";
  // A freshness check for this draft and search result, not an authentication credential.
  const receipt = createHash("sha256")
    .update(
      JSON.stringify([
        d,
        matches.map((i) => [i.number, i.state, i.updated_at]),
      ]),
    )
    .digest("hex");
  return { matches, error, receipt };
}
export function payload(d, receipt) {
  return {
    title: "[Bug] " + d.title,
    body:
      "```json\n" +
      JSON.stringify({ report: d, receipt }, null, 2).replaceAll(
        "`",
        "\\u0060",
      ) +
      "\n```",
  };
}

export async function accepts(issue, history) {
  if (issue.user?.type !== "Bot" || !issue.user.login.endsWith("[bot]"))
    return false;
  let data;
  try {
    data = JSON.parse(issue.body.match(/^```json\n([\s\S]+)\n```$/)[1]);
    validate(data.report);
    const expected = payload(data.report, data.receipt);
    if (expected.title !== issue.title || expected.body !== issue.body)
      return false;
  } catch {
    return false;
  }
  const check = assess(
    data.report,
    (await history()).filter((i) => i.number < issue.number),
  );
  return !check.error && check.receipt === data.receipt;
}

export async function run(args, api) {
  const [mode, file, receipt] = args;
  async function history() {
    const items = [];
    for (let page = 1; ; page++) {
      const batch = await api(
        endpoint +
          "?state=all&per_page=100&sort=created&direction=asc&page=" +
          page,
      );
      items.push(...batch);
      if (batch.length < 100) return items;
    }
  }
  if (mode === "moderate") {
    const event = await json(process.env.GITHUB_EVENT_PATH);
    if (
      event.repository.full_name !== repo ||
      !Number.isSafeInteger(event.issue.number)
    )
      throw Error("Unexpected repository or event.");
    const path = endpoint + "/" + event.issue.number;
    const issue = await api(path);
    if (issue.state === "open" && !(await accepts(issue, history)))
      await api(path, "PATCH", {
        state: "closed",
        state_reason: "not_planned",
        labels: [
          ...new Set([...issue.labels.map((label) => label.name), "invalid"]),
        ],
      });
    return;
  }
  if (mode === "dispatch") {
    const event = await json(process.env.GITHUB_EVENT_PATH);
    if (
      event.repository.full_name !== repo ||
      process.env.GITHUB_EVENT_NAME !== "workflow_dispatch" ||
      process.env.GITHUB_REF !== "refs/heads/main"
    )
      throw Error("Run the intake workflow on main.");
    const draft = JSON.parse(event.inputs.report);
    const check = assess(draft, await history());
    if (check.error || check.receipt !== event.inputs.receipt)
      throw Error(check.error || "Run check again before filing.");
    // GITHUB_TOKEN events do not start another workflow. Enforce checks before creation.
    return console.log(
      (await api(endpoint, "POST", payload(draft, check.receipt))).html_url,
    );
  }
  if (!file || !["check", "submit"].includes(mode))
    throw Error(
      "Usage: node tools/report-bug.mjs check draft.json | submit draft.json <receipt>",
    );
  const draft = await json(file);
  validate(draft);
  const result = assess(draft, await history());
  for (const i of result.matches)
    console.error(
      JSON.stringify({
        number: i.number,
        title: i.title,
        state: i.state,
        url: i.html_url,
      }),
    );
  if (result.error) throw Error(result.error);
  if (mode === "check")
    return console.log(
      JSON.stringify({
        report: JSON.stringify(draft),
        receipt: result.receipt,
      }),
    );
  if (result.receipt !== receipt)
    throw Error("Missing or stale receipt. Run check again.");
  // Only installation credentials can use this endpoint. Never fall back to a personal token.
  await api("/installation/repositories?per_page=1");
  console.log((await api(endpoint, "POST", payload(draft, receipt))).html_url);
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const token = ["dispatch", "moderate"].includes(process.argv[2])
    ? process.env.GH_TOKEN
    : process.env.MAZAT_AGENT_TOKEN ||
      (process.argv[2] === "check" ? process.env.GH_TOKEN : undefined);
  async function api(path, method = "GET", data) {
    const response = await fetch("https://api.github.com" + path, {
      method,
      redirect: "error",
      headers: {
        Accept: "application/vnd.github+json",
        "Content-Type": "application/json",
        ...(token ? { Authorization: "Bearer " + token } : {}),
      },
      body: JSON.stringify(data),
    });
    if (!response.ok)
      throw Error(
        "GitHub HTTP " +
          response.status +
          ". Check repository access and GitHub App installation permissions.",
      );
    return response.json();
  }
  run(process.argv.slice(2), api).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
