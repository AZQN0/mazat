# Publishing Mazat

Run all commands from the project root with Node 24. Run `npm ci`, then `npm run dev` to preview the site. The sample editor is built during startup. Restart the dev server to pick up changes to the editor.

## Release

Run `npm test`, `npm run build` and `npm run preview`. Push to main to run the GitHub Pages workflow. It publishes only `site/dist`. The build generates the editor, three robot samples, the downloadable archive and the rendered documentation pages. Keep personal projects and asset catalogs out of the repository.

The project lives at [maravillalabs.github.io/mazat](https://maravillalabs.github.io/mazat/). Update the production base URL in `site/metadata.mjs`, `site/check.mjs`, the package homepage and README if the domain changes. Guide descriptions live in `site/metadata.mjs`. The build checks every canonical and sitemap entry. Project Pages can serve the sitemap at `/mazat/sitemap.xml`. A domain-wide crawler policy would need to be served at the host root.

## Social assets and browser checks

The 1200 × 630 card uses the same Marigold render, Fawn mark and typefaces as the homepage. To refresh it, install Chrome and Playwright, then run `node tools/social.cjs` from the repository root. Review the JPEG and three icons in `site/social` before committing.

After building, `node tools/test-site.cjs` launches Chrome against a local preview under the Pages subpath. Set `MAZAT_URL` to a deployed URL ending with a slash to check a live release. Browser tests save captures under the ignored exports directory.

The browser pass checks guide navigation, the ZIP download, all three sample imports, mobile layouts, project and VRM round trips, engine kit contents and character switching in Canopy Walk. It runs in a fresh browser context. Kit checks cover the manifest, model bytes, reference PNG and installer files. Run the target engine separately for visual verification.
