import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/**/*.test.ts"],
    globalSetup: ["tests/global-setup.ts"],
    env: { DATABASE_URL: "file:./test.sqlite", NODE_ENV: "test" },
    fileParallelism: false,
    testTimeout: 60000,
    hookTimeout: 60000,
  },
});
