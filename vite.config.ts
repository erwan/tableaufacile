import path from "node:path";
import { fileURLToPath } from "node:url";

import { svelte } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";

const rootDir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: path.resolve(rootDir, "web"),
  base: "./",
  publicDir: path.resolve(rootDir, "assets"),
  plugins: [tailwindcss(), svelte()],
  server: {
    fs: {
      // Allow importing shared core from ../src and sample YAMLs from ..
      allow: [rootDir],
    },
  },
  build: {
    outDir: path.resolve(rootDir, "dist-web"),
    emptyOutDir: true,
  },
});
