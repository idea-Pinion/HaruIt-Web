import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "https://api.haruit.kr",
        changeOrigin: true,
        secure: false,
        headers: {
          Origin: "https://api.haruit.kr",
        },
      },
    },
  },
});
