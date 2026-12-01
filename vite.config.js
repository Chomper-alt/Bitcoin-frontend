import { fileURLToPath } from "node:url";
import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => {
  // Read .env files next to this config, whatever folder the dev server was started from.
  const env = loadEnv(mode, fileURLToPath(new URL(".", import.meta.url)), "");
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
          // The API only accepts its own site as a browser origin. The proxy is a server-to-server
          // call, so drop the browser's Origin header; the API accepts requests without one.
          configure: (proxy) => {
            proxy.on("proxyReq", (proxyReq) => proxyReq.removeHeader("origin"));
          },
        },
      },
    },
  };
});
