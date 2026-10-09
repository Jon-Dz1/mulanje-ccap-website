import { defineConfig } from "vite";
import path from "path";
import tailwindcss from "@tailwindcss/vite";
import legacy from "@vitejs/plugin-legacy";
import react from "@vitejs/plugin-react";

export default defineConfig(() => ({
  base: process.env.VITE_BASE_PATH ?? "/",
  plugins: [
    react(),
    tailwindcss(),
    legacy({
      targets: ["Safari >= 9"],
      modernTargets: ["iOS >= 12", "Safari >= 12"],
    }),
  ],
  esbuild: {
    target: "safari12",
  },
  optimizeDeps: {
    esbuildOptions: {
      target: "safari12",
    },
  },
  server: {
    host: "0.0.0.0",
    port: 80,
    strictPort: true,
    proxy: {
      "/api": {
        target: "http://127.0.0.1:4000",
        changeOrigin: true,
      },
      "/media": {
        target: "http://127.0.0.1:4000",
        changeOrigin: true,
      },
    },
    preview: {
      host: "0.0.0.0",
      port: 80,
      strictPort: true,
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  assetsInclude: ["**/*.svg", "**/*.csv"],
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: undefined,
      },
    },
  },
}));
