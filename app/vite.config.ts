import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Front end only: everything runs on mock data in src/mock, so there is no API to proxy.
export default defineConfig({
  base: "./",
  plugins: [react()],
  server: { port: 3000 },
  test: {
    globals: true,
    environment: "jsdom",
    environmentOptions: { jsdom: { url: "http://localhost:3000" } },
    setupFiles: "./src/setupTests.ts",
    include: ["src/**/*.test.{ts,tsx}"],
  },
});
