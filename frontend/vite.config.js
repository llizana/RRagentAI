import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    // Allow access through a Cloudflare quick tunnel (*.trycloudflare.com).
    allowedHosts: [".trycloudflare.com"],
    proxy: {
      "/api": "http://localhost:3001",
    },
    watch: {
      ignored: ["**/node_modules/**", "**/.git/**", "**/data/**"],
      usePolling: false,
    },
  },
});
