import { copyFileSync } from "node:fs";
import { defineConfig } from "tsdown";

export default defineConfig({
  entry: ["src/index.tsx"],
  format: ["esm", "cjs"],
  platform: "neutral",
  target: false,
  dts: true,
  minify: true,
  banner: { js: '"use client";' },
  css: { minify: true },
  onSuccess: () => copyFileSync("src/styles.css", "dist/styles.css"),
});
