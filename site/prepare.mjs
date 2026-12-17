import { build } from "vite";
import { zipSync, strToU8 } from "fflate";
import {
  readFileSync as read,
  writeFileSync as write,
  mkdirSync,
} from "node:fs";
import { sample, presets } from "./samples.mjs";
import { solRecipe } from "./guides.js";
import {
  siGithub,
  siUnity,
  siUnrealengine,
  siGodotengine,
  siThreedotjs,
} from "simple-icons";

const out = "site/generated/";
mkdirSync(out, { recursive: true });
write(out + "fawn.svg", read("src/marks/fawn.svg"));
write(out + "Harvest.webp", read("docs/media/marigold/Harvest.webp"));

write(
  out + "brands.json",
  JSON.stringify({
    GitHub: siGithub.path,
    Unity: siUnity.path,
    "Unreal Engine": siUnrealengine.path,
    Godot: siGodotengine.path,
    "Three.js": siThreedotjs.path,
  }),
);

// Build from an explicit entry point without the personal editor's media or public directory.
const editor = await build({
  configFile: false,
  base: "./",
  publicDir: false,
  logLevel: "error",
  plugins: [
    {
      name: "omit-local-reels",
      enforce: "pre",
      transform(src, id) {
        if (!id.endsWith("/src/hero.js")) return;
        const stripped = src.replace(
          /const pack = import\.meta\.glob[\s\S]*?(?=export const hasHero)/,
          "const scenes = [];\n",
        );
        if (
          stripped.includes("import.meta.glob") ||
          stripped.includes("../exports/")
        )
          throw Error(
            "Review the editor hero asset selection before packaging.",
          );
        return stripped;
      },
    },
  ],
  build: {
    outDir: out + "web/studio",
    emptyOutDir: true,
    copyPublicDir: false,
  },
});
const zip = {};
for (const file of editor.output) {
  if (/\.mp4$|\.vrm$|mazat.*\.png$|library\/|exports\//i.test(file.fileName))
    throw Error("Unexpected editor asset: " + file.fileName);
  let data = file.type === "chunk" ? file.code : file.source;
  if (file.fileName === "index.html")
    data = data.replace("<html ", "<html data-import-only ");
  zip["dist/" + file.fileName] =
    typeof data === "string" ? strToU8(data) : data;
}
for (const path of [
  "LICENSE",
  "launch.py",
  "Start Studio.cmd",
  "Start Studio.command",
  "package.json",
  "package-lock.json",
  "tools/create.mjs",
  "tools/mcp.js",
  "examples/anime.json",
  ...[
    "avatar",
    "catalog",
    "cel",
    "chibi",
    "compose",
    "dyes",
    "fit",
    "footwear",
    "geometry",
    "hair",
    "layers",
    "markings",
    "mobile",
    "ornaments",
    "pieces",
    "rig",
    "physiques",
    "ps2",
    "ps2-occlusion",
    "sculpt",
    "shading",
    "strands",
    "templates",
    "traits",
    "wardrobe",
  ].map((x) => "src/" + x + ".js"),
  "src/wardrobe.json",
  "src/hairstyles.json",
  ".agents/skills/create-avatar/SKILL.md",
  ".agents/skills/edit-avatar-item/SKILL.md",
  ".agents/skills/import-mazat/SKILL.md",
  "docs/compatibility.md",
])
  zip[path] = new Uint8Array(read(path));
const licenses = [
  "three",
  "@pixiv/three-vrm",
  "lucide",
  "fflate",
  "iobuffer",
  "fast-png",
  "meshoptimizer",
  "@fontsource-variable/inter",
  "@fontsource-variable/cormorant-garamond",
  "@fontsource/cinzel",
  "simple-icons",
];
const notices =
  "Mazat code and generated park samples • MIT. Artwork and marks are separate. Third-party notices follow.\n\n" +
  licenses
    .map(
      (id) =>
        id +
        "\n" +
        read(
          "node_modules/" +
            id +
            "/LICENSE" +
            (["meshoptimizer", "simple-icons"].includes(id) ? ".md" : ""),
          "utf8",
        ),
    )
    .join("\n\n");
write(out + "notices.txt", notices);
zip["NOTICES.txt"] = strToU8(notices);
zip["examples/sol.json"] = strToU8(JSON.stringify(solRecipe, null, 2));
zip["START HERE.txt"] = strToU8(`Mazat · desktop preview
Extract the entire archive. Install Python 3.10+ if needed.
Windows — double-click Start Studio.cmd or run python launch.py in this folder.
macOS — open Terminal here and run python3 launch.py
Use a browser with WebGL 2. The server listens only on your computer.
Choose Open VRM or project, then select Samples/Sol.vrm or your own self-contained VRM 1.0.
The optional private wardrobe and starter library are excluded.

For agents, install Node 22.12+ and run npm ci --omit=dev. Run node tools/create.mjs --list.
Try node tools/create.mjs examples/sol.json to export Sol with a teal jacket.
The agent tools use the local files under src, tools and .agents. This archive includes
the built visual editor. The website and editor build sources are separate.
Keep the original model and its rights information. Only edit and redistribute authorized files.`);
for (const preset of presets) {
  const file = preset[0] + ".vrm",
    bytes = await sample(preset);
  write(out + "web/studio/" + file, bytes);
  zip["Samples/" + file] = bytes;
}
// Only the browser edition offers the web samples and skips local workspace discovery.
const entry = out + "web/studio/index.html";
write(
  entry,
  read(entry, "utf8").replace(
    "<html ",
    '<html data-samples="' + presets.map(([name]) => name).join(" ") + '" ',
  ),
);
write(out + "Mazat.zip", zipSync(zip, { level: 6 }));
console.log("Prepared offline editor and three park samples.");
