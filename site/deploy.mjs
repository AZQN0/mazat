// Run via npm so both Windows and macOS use the same CLI and arguments.
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";

const git = (...args) => execFileSync("git", args, { encoding: "utf8" }).trim();
const sha = git("rev-parse", "HEAD");
if (git("branch", "--show-current") !== "main" || git("status", "--porcelain"))
  throw Error("Deploy from a clean main checkout.");
const remote = () => git("ls-remote", "https://github.com/maravillalabs/mazat.git", "refs/heads/main");
if (!remote().startsWith(sha + "\t"))
  throw Error("Deploy the published main revision so the library downloads match.");

function npm(...args) {
  execFileSync(process.execPath, [process.env.npm_execpath, ...args], {
    stdio: "inherit", env: { ...process.env, MAZAT_PAGES_SHA: sha },
  });
}
npm("test");
npm("run", "build");
if (existsSync("functions") || existsSync("site/dist/_worker.js"))
  throw Error("Expected a static-only Pages deployment.");
if (git("status", "--porcelain") || !remote().startsWith(sha + "\t"))
  throw Error("The working tree or published revision changed during the build.");
npm("exec", "--yes", "--package=wrangler@4.176.0", "--", "wrangler", "pages",
  "deploy", "site/dist", "--project-name=mazat", "--branch=main", "--commit-hash=" + sha);
