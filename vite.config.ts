import { defineConfig } from "vite";

// GitHub Pages serves this project under a sub-path, so only the production
// build gets a base. Development stays at the root and uses the /fwd proxy.
export default defineConfig(({ command }) => ({
  base: command === "build" ? "/social-web/" : "/",
  // The Meta API only sends CORS headers for its production origin. During local
  // development the request goes through this proxy, so the browser sees a
  // same-origin call and the API is still the only backend.
  server: {
    host: "0.0.0.0",
    port: 3000,
    proxy: {
      "/fwd": {
        target: "https://meta-api.mhamra148.workers.dev",
        changeOrigin: true,
        rewrite: path => path.replace(/^\/fwd/, "/api/v1"),
      },
    },
  },
  preview: { host: "0.0.0.0", port: 3000 },
  build: { target: "es2022" },
}));
