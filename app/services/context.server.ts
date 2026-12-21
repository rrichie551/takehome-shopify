// One place that decides who the request is for: a real Shopify shop, or the
// demo store (DEMO_MODE=1), which runs every screen against the mock API.
import type { Shop } from "@prisma/client";
import prisma from "../db.server";
import { entitlements, previewEnd, type Entitlements, type PlanId } from "../lib/plans";
import type { AdminLike } from "./admin-types";
import { ensureShop, shopEntitlements, todayFor } from "./store.server";

export const isDemo = () => process.env.DEMO_MODE === "1";

export const DEMO_SHOP = "fernwood-coffee.myshopify.com";
export type DemoPlan = "preview" | "free" | "pro" | "growth";

export interface AppContext {
  shop: string;
  admin: AdminLike;
  row: Shop;
  ent: Entitlements;
  today: string;
  demo: boolean;
  demoPlan?: DemoPlan;
  /** Returns the user to Shopify's plan page, or null in demo mode. */
  upgradeUrl: string | null;
}

let demoAdmin: AdminLike | null = null;
async function getDemoAdmin(): Promise<AdminLike> {
  if (!demoAdmin) {
    const { createMockAdmin } = await import("../../mock/mock-admin");
    demoAdmin = createMockAdmin();
  }
  return demoAdmin;
}

export function demoPlanFrom(request: Request): DemoPlan {
  const m = (request.headers.get("Cookie") || "").match(/(?:^|;\s*)th_demo_plan=(\w+)/);
  const v = m?.[1];
  return v === "free" || v === "pro" || v === "growth" ? v : "preview";
}

let seeding: Promise<void> | null = null;
function seedDemo(shop: string, today: string) {
  seeding ??= seedDemoOnce(shop, today).catch((e) => {
    seeding = null;
    throw e;
  });
  return seeding;
}

async function seedDemoOnce(shop: string, today: string) {
  if ((await prisma.adSpend.count({ where: { shop } })) > 0) return;
  const { sampleAdSpend } = await import("../../mock/sample-store");
  const rows = sampleAdSpend(today).map((r) => ({ ...r, shop, source: "csv" }));
  for (let i = 0; i < rows.length; i += 500) await prisma.adSpend.createMany({ data: rows.slice(i, i + 500) });
  await prisma.fixedCost.createMany({
    data: [
      { shop, name: "Shopify plan and apps", monthly: 189 },
      { shop, name: "Roastery rent", monthly: 1450 },
      { shop, name: "Part-time packer", monthly: 1200 },
    ],
  });
}

export function managedPricingUrl(shop: string): string {
  const handle = process.env.SHOPIFY_APP_HANDLE || "takehome";
  const store = shop.replace(/\.myshopify\.com$/, "");
  return `https://admin.shopify.com/store/${store}/charges/${handle}/pricing_plans`;
}

export async function getContext(request: Request): Promise<AppContext> {
  if (isDemo()) {
    const admin = await getDemoAdmin();
    let row = await ensureShop(DEMO_SHOP, admin);
    const today = todayFor(row);
    await seedDemo(DEMO_SHOP, today);
    const demoPlan = demoPlanFrom(request);
    const billed: PlanId = demoPlan === "pro" || demoPlan === "growth" ? demoPlan : "free";
    // Keep the demo's preview window anchored to now.
    const ends = demoPlan === "preview" ? previewEnd(new Date(Date.now() - 3 * 86400000)) : new Date(Date.now() - 86400000);
    row = { ...row, plan: billed, previewEndsAt: ends };
    return { shop: DEMO_SHOP, admin, row, ent: entitlements(billed, ends), today, demo: true, demoPlan, upgradeUrl: null };
  }
  const { authenticate } = await import("../shopify.server");
  const { admin, session } = await authenticate.admin(request);
  const row = await ensureShop(session.shop, admin as unknown as AdminLike);
  return {
    shop: session.shop,
    admin: admin as unknown as AdminLike,
    row,
    ent: shopEntitlements(row),
    today: todayFor(row),
    demo: false,
    upgradeUrl: managedPricingUrl(session.shop),
  };
}
