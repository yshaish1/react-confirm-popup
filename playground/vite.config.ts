import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react()],
  base: "./",
  resolve: { alias: { "react-confirm-popup": `${import.meta.dirname}/../src/index.tsx` } },
});
