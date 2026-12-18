# Publishing Mazat

Run all commands from the project root with Node 24. Run `npm ci`, then `npm run dev` to preview the site. The complete editor and shared library are built during startup. Restart the dev server to pick up changes to the editor.

## Release

Run `npm test`, `npm run build` and `npm run preview`. For production use the Cloudflare procedure below. Push to main to publish the complete desktop ZIP to GitHub Releases and the small legacy redirects to GitHub Pages. To finish the ZIP locally after building, run `python tools/package_studio.py` with Python 3.10 or newer. The output is `site/generated/Mazat.zip`.

The source of truth is `public/library`. Run `npm run library:check` to verify catalog references and byte hashes. Review intentional changes before running `node tools/library-lock.mjs --update`. Keep personal projects, recent characters and exports out of the library. Local builds include every file. On Cloudflare, `MAZAT_PAGES_SHA` pins the separate factory downloads under `stock/data/` to raw GitHub URLs. The editor loads all templates, models, clothes, hair, textures and motions from the same origin.

## Cloudflare Pages

The public URL is [mazat.maravilla.fun](https://mazat.maravilla.fun/). The project is `mazat` on Cloudflare Pages with production branch `main`. Keep the deployment static, with no Functions, Worker scripts or paid storage. GitHub Pages now serves only the fallback HTML redirects produced by `site/redirects.mjs`. The canonical domain, sitemap and redirects share `site/release.js`. Also update package.json and README links if the domain changes.

This is a Direct Upload project. Sign in with `npx wrangler login --scopes account:read user:read pages:write` and use a clean checkout of the pushed main revision. The production deploy is a separate step from GitHub Actions. Verify the GitHub release, production URL, gallery, editor and demo afterwards.

```sh
npm ci
npm test
npm run deploy
```

The deploy script runs the full build with the Git commit selected for source downloads. Only `site/dist` is sent to Cloudflare. The desktop ZIP and master reel stay on GitHub Releases. The build checks file count and individual file sizes. Do not put personal projects, keys or tokens in the site or the repository.

## Social assets and browser checks

The 1200 × 630 card uses the same Marigold render, Fawn mark and typefaces as the homepage. To refresh it, install Chrome and Playwright, then run `node tools/social.cjs` from the repository root. Review the JPEG and three icons in `site/social` before committing.

After building, `node tools/capture-park.cjs` records the three playable styles and the gallery in exports. `node tools/test-site.cjs` launches Chrome against a local preview under the Pages subpath. Set `MAZAT_URL` to a deployed URL ending with a slash to check a live release. Browser tests save captures under the ignored exports directory.

The browser pass checks guide navigation, the ZIP download, all three sample imports, mobile layouts, project and VRM round trips, engine kit contents and character switching in Canopy Walk. It runs in a fresh browser context. Kit checks cover the manifest, model bytes, reference PNG and installer files. Run the target engine separately for visual verification.
