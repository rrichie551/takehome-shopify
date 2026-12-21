import { defineConfig, devices } from "@playwright/test";

// Browser tests run against the demo store (DEMO_MODE=1), which uses the
// mock Shopify API, on phones, tablets and desktops.
const sizes = [
  { name: "phone-small", viewport: { width: 360, height: 740 } },
  { name: "iphone-15", viewport: { width: 393, height: 852 } },
  { name: "phone-large", viewport: { width: 430, height: 932 } },
  { name: "tablet", viewport: { width: 768, height: 1024 } },
  { name: "tablet-landscape", viewport: { width: 1024, height: 768 } },
  { name: "laptop", viewport: { width: 1280, height: 800 } },
  { name: "desktop", viewport: { width: 1440, height: 900 } },
  { name: "wide", viewport: { width: 1920, height: 1080 } },
];

const executablePath = process.env.PW_CHROMIUM_PATH;
const chromiumArgs = executablePath ? ["--no-sandbox", "--disable-gpu"] : [];

const engines = process.env.PW_ALL_BROWSERS
  ? [
      { name: "webkit-iphone", use: { ...devices["iPhone 15"] } },
      { name: "webkit-desktop", use: { ...devices["Desktop Safari"] } },
      { name: "firefox-desktop", use: { ...devices["Desktop Firefox"] } },
    ]
  : [];

export default defineConfig({
  testDir: "e2e",
  timeout: 60_000,
  workers: 1,
  fullyParallel: false,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  use: {
    baseURL: "http://localhost:3100",
    launchOptions: { executablePath, args: chromiumArgs },
    trace: "retain-on-failure",
  },
  projects: [
    ...sizes.map((s) => ({ name: s.name, use: { browserName: "chromium" as const, viewport: s.viewport, isMobile: s.viewport.width < 500, hasTouch: s.viewport.width < 800 } })),
    ...engines,
  ],
  webServer: {
    command: "sh scripts/demo-server.sh",
    url: "http://localhost:3100/app",
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
