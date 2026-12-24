import { fileURLToPath, URL } from "node:url";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import { localBackend } from "./scripts/local-backend.mts";

export default defineConfig({
  plugins: [react(), tailwindcss(), localBackend()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  build: {
    outDir: "www",
    emptyOutDir: true,
  },
});
