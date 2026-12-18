// GitHub Pages has no server-side redirect rules. Mirror only our HTML routes.
import { mkdirSync, writeFileSync } from "node:fs";
import { guides } from "./guides.js";
import { siteURL } from "./release.js";

for (const path of ["", "studio/", ...Object.keys(guides).map(id => "docs/" + id + "/")]) {
  const directory = "site/generated/redirects/" + path;
  const url = siteURL + path;
  mkdirSync(directory, { recursive: true });
  writeFileSync(directory + "index.html", `<!doctype html>
<html lang="en">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Mazat</title>
<link rel="canonical" href="${url}">
<script>location.replace("${url}" + location.search + location.hash)</script>
<meta http-equiv="refresh" content="0;url=${url}">
<a href="${url}">Continue to Mazat</a>
</html>`);
}
