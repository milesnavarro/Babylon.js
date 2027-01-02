import { build } from "esbuild";
import { defineConfig } from "vite";

// Fold the engine and its glTF registration into one shared module before
// Rollup traverses the two entries. Keep the translator assets as Vite URLs.
const vendor = "\0babylon.js";
const entries = new Set([
  "@babylonjs/core",
  "@babylonjs/loaders/glTF",
  "@babylonjs/core/Collisions/collisionCoordinator",
  "@babylonjs/core/Lights/Shadows/shadowGeneratorSceneComponent",
  "@babylonjs/core/Engines/webgpuEngine",
  "@babylonjs/core/Materials/Textures/hdrCubeTexture",
]);

export default defineConfig({
  plugins: [{
    name: "sunhold-babylon",
    apply: "build",
    enforce: "pre",
    resolveId(id) {
      if (entries.has(id)) return vendor;
    },
    async load(id) {
      if (id !== vendor) return;
      const result = await build({
        stdin: {
          contents: 'import "@babylonjs/loaders/glTF"; export * from "@babylonjs/core";',
          resolveDir: process.cwd(),
        },
        bundle: true,
        format: "esm",
        target: "es2022",
        write: false,
        minify: true,
      });
      return result.outputFiles[0].text;
    },
  }],
  build: { rollupOptions: { input: ["index.html", "village.html"] } },
  server: {
    host: "127.0.0.1",
    port: 5173,
  },
});
