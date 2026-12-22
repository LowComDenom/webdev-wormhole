// Vite 6 configuration for Relay's React 19 + Tailwind CSS v4 frontend
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  // Enable React Fast Refresh (HMR) and Tailwind CSS v4 native Vite integration
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // Proxy /api and /auth straight to Wrangler (:8787) so HttpOnly session cookies stay same-origin locally
    proxy: {
      "/api": {
        target: "http://localhost:8787",
        changeOrigin: true, // Rewrites Host header to match backend origin
        ws: true,           // Forward WebSocket upgrades (/api/ws/:roomId) to ChatRoom Durable Objects
      },
      "/auth": {
        target: "http://localhost:8787",
        changeOrigin: true,
      },
    },
  },
});
