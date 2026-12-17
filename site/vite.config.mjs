import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  publicDir: "generated/web",
  assetsInclude: ["**/*.vrm"],
  define: { __CAST__: "[]" },
  server: {
    host: "127.0.0.1", port: 46141, strictPort: true,
    fs: { deny: ["**/.env*", "**/.git/**", "**/exports/**", "**/public/library/**"] },
  },
  preview: { host: "127.0.0.1", port: 46142 },
  build: {
    outDir: "dist",
    assetsInlineLimit: 0,
  },
});
