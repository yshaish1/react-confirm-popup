import { existsSync } from "node:fs";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// In the repo, use the source. On StackBlitz this folder stands alone and uses the npm package.
const source = `${import.meta.dirname}/../src/index.tsx`;

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: { alias: existsSync(source) ? { "react-confirm-popup": source } : {} },
});
