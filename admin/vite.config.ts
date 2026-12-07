import { fileURLToPath, URL } from "node:url";
import tailwind from "@tailwindcss/postcss";
import react from "@vitejs/plugin-react";
import { defineConfig, searchForWorkspaceRoot } from "vite";

const mobileAssets = fileURLToPath(
  new URL("../mobile/src/assets", import.meta.url),
);

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: [
      {
        find: "@/public",
        replacement: fileURLToPath(new URL("./public", import.meta.url)),
      },
      {
        find: "@",
        replacement: fileURLToPath(new URL("./src", import.meta.url)),
      },
      { find: "@market-assets", replacement: mobileAssets },
    ],
  },
  css: { postcss: { plugins: [tailwind()] } },
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    fs: { allow: [searchForWorkspaceRoot(process.cwd()), mobileAssets] },
  },
});
