import process from "node:process";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Dev-server only. Defaults to a local backend; set VITE_API_PROXY_TARGET in
  // .env.development.local to point at another API.
  const target = env.VITE_API_PROXY_TARGET || "http://localhost:5000";

  return {
    plugins: [react()],
    server: {
      proxy: {
        "/api": {
          target,
          changeOrigin: true,
          secure: target.startsWith("https"),
          // The API only accepts its own site as an origin; present the dev server as that site.
          headers: target.includes("metaxtrader.com") ? { origin: "https://metaxtrader.com" } : {},
        },
      },
    },
  };
});
