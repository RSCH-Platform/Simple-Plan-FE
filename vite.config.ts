import path from "node:path";
import { fileURLToPath } from "node:url";

import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import tailwindcss from "@tailwindcss/vite";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, __dirname, "");

  const BACKEND_BASE_URL = env.BACKEND_BASE_URL.replace(/\/+$/, "");

  return {
    plugins: [react(), tailwindcss()],

    resolve: {
      alias: {
        "@": path.resolve(__dirname, "./src"),
      },
    },

    server: {
      allowedHosts: ["continuous-chicago-checklist-inns.trycloudflare.com"],
      proxy: {
        "/api": {
          target: BACKEND_BASE_URL,
          changeOrigin: true,
        },

        "/storage": {
          target: BACKEND_BASE_URL,
          changeOrigin: true,
        },
      },
    },
  };
});
