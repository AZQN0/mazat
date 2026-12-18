[![Mazat. Anime characters for your game.](site/social/mazat.jpg)](https://mazat.maravilla.fun/)

# Mazat

Create a rigged Chibi, Anime or PS2 character for a game or animation. Try a different palette, compare toon shading, and see how the character reads from a gameplay camera. Work in the visual editor or give an AI agent a saved project to make variations.

**[Launch the editor](https://mazat.maravilla.fun/studio/)** · [Download for Windows and macOS](https://github.com/maravillalabs/mazat/releases/latest/download/Mazat.zip) · [Play Canopy Walk](https://mazat.maravilla.fun/#play) · [Read the guides](https://mazat.maravilla.fun/docs/intro/)

## Launch trailer

https://github.com/user-attachments/assets/0e4baf39-dd09-4fde-a6f9-b5fcadf5feb3

[Download the widescreen trailer](https://github.com/maravillalabs/mazat/releases/download/showcase-2026/Mazat-Launch-Trailer.mp4?download=1) · 52 seconds · 1080p · 60 fps · 91 MB

## Try it in two minutes

1. Open the editor in a browser with WebGL 2. Start from one of 12 templates or choose **New character** and pick a style and body.
2. Try a hairstyle, change the outfit, then select a fabric color and compare lighting in the viewport.
3. Use **Save** to keep an editable `.avatar.json` project. Choose **Export VRM** to take a rigged character into your engine.
4. Open [Canopy Walk](https://mazat.maravilla.fun/#play) and choose **+ VRM** to try your export in a 3D scene.

The website, ZIP and repository share the same templates, rigs, wardrobe, hair, textures, motion previews and downloadable resources. Recent characters stay in your browser. **Open character** also accepts saved projects and self-contained VRM 1.0 files. Imported controls depend on the rig and materials. Projects can embed a copy of your model, so check the file before sharing it.

## Run the desktop download

Extract the [ZIP](https://github.com/maravillalabs/mazat/releases/latest/download/Mazat.zip) first. Install Python 3.10 or later. On Windows double-click **Start Studio.cmd**. On macOS run `python3 launch.py` from the extracted folder. Keep `public/library` with the editor. The optional command-line robot samples are in `Samples/`. The local server listens on your computer only.

## Work with an agent

Install Node.js 24 and run `npm ci` in a checkout, or `npm ci --omit=dev` in the extracted download. Configure your MCP client to run `node` with the absolute path to `tools/mcp.js` as its argument. You can also use the [command line](https://mazat.maravilla.fun/docs/agents/).

> Inspect my character's materials. Make a warm and a cool variation of the jacket, keep the face and hair unchanged, and save a separate project and VRM for each.

For new characters use the [creation skill](.agents/skills/create-avatar/SKILL.md). For existing characters use the [editing skill](.agents/skills/edit-avatar-item/SKILL.md). For engine handoff, follow the [import skill](.agents/skills/import-mazat/SKILL.md) and compare the result with the kit's reference images.

[Unity](https://mazat.maravilla.fun/docs/unity/) · [Unreal Engine](https://mazat.maravilla.fun/docs/unreal/) · [Godot](https://mazat.maravilla.fun/docs/godot/) · [Three.js](https://mazat.maravilla.fun/docs/web/) · [Blender and compatibility notes](docs/compatibility.md)

## Made with Mazat

[Download the 60 fps showcase reel](https://github.com/maravillalabs/mazat/releases/download/showcase-2026/Mazat-Showcase.mp4?download=1) · [Browse the stills](https://mazat.maravilla.fun/#showcase)

[![Mazat and Blender character study](docs/media/showcase/scene-03.webp)](https://github.com/maravillalabs/mazat/releases/tag/showcase-2026)

## Build from source

```sh
git clone https://github.com/maravillalabs/mazat.git
cd mazat
npm ci
npm run dev
```

Open the URL printed by Vite. Run `npm test` for the test suite, `npm run build` to generate and validate the site and desktop package inputs, and `npm run preview` to review the result. Run `python tools/package_studio.py` after building to create a complete desktop ZIP. Cloudflare Pages hosts the site and editor. GitHub Actions publishes the desktop release and redirects the old website. See [website maintenance](site/README.md) for the release process.

## Community and licensing

Forks are welcome. Pull requests are disabled. To report a reproducible bug, have your agent follow [the reporting instructions](CONTRIBUTING.md) and check existing issues first.

Mazat code, documentation and generated robot samples use the [MIT license](LICENSE). The asset library, motion clips, artwork, logos, third-party software and imported characters have separate terms. See [credits and notices](https://mazat.maravilla.fun/docs/license/).

Copyright © 2026 [Maravilla Labs LLC](https://maravilla.fun).
