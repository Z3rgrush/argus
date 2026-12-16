import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// The browser talks to our own small server (npm run server), which holds the Meta token.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { port: 3000, proxy: { "/api": "http://127.0.0.1:8787" } },
  test: {
    globals: true,
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "http://localhost:3000" } },
    setupFiles: "./src/setupTests.ts",
    include: ["src/**/*.test.{ts,tsx}", "server/**/*.test.ts"],
  },
});
