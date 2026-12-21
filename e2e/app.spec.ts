import { expect, test, type Page } from "@playwright/test";

const PAGES = ["/app", "/app?period=7d", "/app/costs", "/app/costs/shipping", "/app/costs/monthly", "/app/ads", "/app/reports", "/app/plan"];

async function setPlan(page: Page, plan: "preview" | "free" | "pro" | "growth") {
  await page.context().addCookies([{ name: "th_demo_plan", value: plan, url: "http://localhost:3100" }]);
}

async function noOverflow(page: Page) {
  const extra = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(extra, "page scrolls sideways").toBeLessThanOrEqual(1);
}

test.describe("every screen", () => {
  for (const path of PAGES) {
    test(`${path} loads cleanly`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => m.type() === "error" && !/favicon/.test(m.text()) && errors.push(m.text()));
      const res = await page.goto(path);
      expect(res?.status()).toBe(200);
      await expect(page.locator("h1").first()).toBeVisible();
      await noOverflow(page);
      // Every button and link can be reached and has a name.
      const unnamed = await page.$$eval("button, a", (els) => els.filter((e) => !(e.textContent || "").trim() && !e.getAttribute("aria-label")).length);
      expect(unnamed).toBe(0);
      expect(errors).toEqual([]);
    });
  }
});

test("the overview shows what the store kept and where the money went", async ({ page }) => {
  await setPlan(page, "preview");
  await page.goto("/app");
  await expect(page.getByText(/You (kept|lost), last 30 days/)).toBeVisible();
  for (const label of ["Product costs", "Shipping", "Payment fees", "Ads", "Monthly costs"]) {
    await expect(page.locator(".legend").getByText(label, { exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { name: "Profit by channel" })).toBeVisible();
  await page.getByRole("link", { name: "90 days" }).click();
  await expect(page.getByText("You kept, last 90 days")).toBeVisible();
});

test("free stores see an upgrade sheet only when they ask for more", async ({ page }) => {
  await setPlan(page, "free");
  await page.goto("/app");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: /90 days, on Pro/ }).click();
  const sheet = page.getByRole("dialog");
  await expect(sheet.getByText("$29")).toBeVisible();
  await sheet.getByRole("button", { name: "Yearly, 2 months free" }).click();
  await expect(sheet.getByText("$24")).toBeVisible();
  await sheet.getByRole("button", { name: "Not now" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("button", { name: "See profit by channel" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Choose Pro" }).click();
  await expect(page.getByRole("link", { name: "90 days" })).toBeVisible();
  await expect(page.getByRole("button", { name: "See profit by channel" })).toHaveCount(0);
});

test("a product cost can be typed in and saved", async ({ page }) => {
  await page.goto("/app/costs?q=Tumbler");
  const input = page.getByLabel("Cost per item").first();
  await input.fill(String(8 + (Date.now() % 90) / 100));
  await input.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Cost saved");
});

test("monthly costs can be added and removed", async ({ page }) => {
  await page.goto("/app/costs/monthly");
  const name = `Bookkeeping ${Date.now() % 10000}`;
  await page.getByLabel("Name").fill(name);
  await page.getByLabel("Each month").fill("120");
  await page.getByRole("button", { name: "Add cost" }).click();
  await expect(page.getByRole("cell", { name, exact: true })).toBeVisible();
  await page.getByRole("button", { name: `Remove ${name}` }).click();
  await expect(page.getByRole("cell", { name, exact: true })).toHaveCount(0);
});

test("ad spend imports from a Meta export", async ({ page }) => {
  await page.goto("/app/ads");
  const csv = "Reporting starts,Reporting ends,Amount spent (USD)\n2025-01-01,2025-01-01,10.00\n2025-01-02,2025-01-02,15.50\n";
  await page.getByLabel("Ad spend CSV file").setInputFiles({ name: "meta.csv", mimeType: "text/csv", buffer: Buffer.from(csv) });
  await page.getByRole("button", { name: "Import" }).click();
  await expect(page.getByRole("status")).toContainText("Imported 2 days of Meta spend");
});

test("Pro stores can download the P&L, Growth stores get the planner", async ({ page }) => {
  await setPlan(page, "pro");
  await page.goto("/app/reports");
  const download = page.waitForEvent("download");
  await page.getByRole("link", { name: "Download CSV" }).click();
  const file = await download;
  expect(file.suggestedFilename()).toMatch(/takehome-pl-.*\.csv/);
  await expect(page.getByRole("button", { name: /Try the planner/ })).toBeVisible();
  await setPlan(page, "growth");
  await page.goto("/app/reports");
  await page.getByLabel("Ad spend").fill("50");
  await expect(page.getByText(/more profit a month|less profit a month/)).toBeVisible();
});
