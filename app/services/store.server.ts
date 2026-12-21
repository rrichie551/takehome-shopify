import type { Shop } from "@prisma/client";
import prisma from "../db.server";
import { isChannelId, type ChannelId } from "../lib/channels";
import { dayKey } from "../lib/dates";
import { entitlements, planFromSubscriptionNames, previewEnd, type Entitlements, type PlanId } from "../lib/plans";
import type { AdSpendEntry, CostLookup, CostSettings, FixedCostEntry, OrderFact } from "../lib/profit";
import { gql, type AdminLike } from "./admin-types";
import { SHOP_QUERY, SUBSCRIPTIONS_QUERY } from "./queries";

const PLAN_TTL_MS = 10 * 60 * 1000;

interface ShopQuery {
  shop: { name: string; myshopifyDomain: string; currencyCode: string; ianaTimezone: string };
  currentAppInstallation: { activeSubscriptions: { name: string; status: string; test: boolean }[] };
}

/** Loads the shop's row, creating it on first open and refreshing the plan now and then. */
export async function ensureShop(shop: string, admin: AdminLike, opts: { forcePlan?: boolean; now?: Date } = {}): Promise<Shop> {
  const now = opts.now ?? new Date();
  const existing = await prisma.shop.findUnique({ where: { shop } });
  const stale = !existing?.planCheckedAt || now.getTime() - existing.planCheckedAt.getTime() > PLAN_TTL_MS;
  if (existing && !stale && !opts.forcePlan) return existing;

  const data = await gql<ShopQuery>(admin, SHOP_QUERY);
  const active = data.currentAppInstallation.activeSubscriptions.filter((s) => s.status === "ACTIVE");
  const plan = planFromSubscriptionNames(active.map((s) => s.name));
  const fields = {
    name: data.shop.name,
    currency: data.shop.currencyCode,
    timezone: data.shop.ianaTimezone || "UTC",
    plan,
    planCheckedAt: now,
  };
  // Upsert: the layout and the page load in parallel on first open.
  return prisma.shop.upsert({
    where: { shop },
    update: fields,
    create: { shop, ...fields, installedAt: now, previewEndsAt: previewEnd(now) },
  });
}

export async function refreshPlan(shop: string, admin: AdminLike): Promise<PlanId> {
  const data = await gql<{ currentAppInstallation: ShopQuery["currentAppInstallation"] }>(admin, SUBSCRIPTIONS_QUERY);
  const plan = planFromSubscriptionNames(
    data.currentAppInstallation.activeSubscriptions.filter((s) => s.status === "ACTIVE").map((s) => s.name),
  );
  await prisma.shop.update({ where: { shop }, data: { plan, planCheckedAt: new Date() } });
  return plan;
}

export function shopEntitlements(row: Shop, now = new Date()): Entitlements {
  return entitlements((row.plan as PlanId) || "free", row.previewEndsAt, now);
}

export function todayFor(row: Pick<Shop, "timezone">, now = new Date()): string {
  return dayKey(now, row.timezone || "UTC");
}

export function settingsOf(row: Shop): CostSettings {
  const mode = row.shippingMode === "flat" || row.shippingMode === "percent" ? row.shippingMode : "charged";
  return { shippingMode: mode, shippingValue: row.shippingValue, feePercent: row.feePercent, feeFixed: row.feeFixed };
}

export async function loadFacts(shop: string, start: string, end: string): Promise<OrderFact[]> {
  const rows = await prisma.orderFact.findMany({ where: { shop, day: { gte: start, lte: end } } });
  return rows.map((r) => ({
    id: r.id,
    day: r.day,
    netSales: r.netSales,
    shippingRevenue: r.shippingRevenue,
    discounts: r.discounts,
    refunds: r.refunds,
    tax: r.tax,
    actualFees: r.actualFees,
    channel: (isChannelId(r.channel) ? r.channel : "direct") as ChannelId,
    cancelled: r.cancelled,
    lines: JSON.parse(r.linesJson),
  }));
}

export async function loadCosts(shop: string): Promise<CostLookup> {
  const rows = await prisma.variantCost.findMany({ where: { shop } });
  return new Map(
    rows.map((r) => [r.id, { cost: r.customCost ?? r.shopifyCost, productTitle: r.productTitle, imageUrl: r.imageUrl }]),
  );
}

export async function loadAdSpend(shop: string, start: string, end: string): Promise<AdSpendEntry[]> {
  const rows = await prisma.adSpend.findMany({ where: { shop, day: { gte: start, lte: end } } });
  return rows.filter((r) => isChannelId(r.channel)).map((r) => ({ day: r.day, channel: r.channel as ChannelId, amount: r.amount }));
}

export async function loadFixedCosts(shop: string): Promise<FixedCostEntry[]> {
  const rows = await prisma.fixedCost.findMany({ where: { shop }, orderBy: { createdAt: "asc" } });
  return rows.map((r) => ({ name: r.name, monthly: r.monthly }));
}

export async function costCoverage(shop: string): Promise<{ total: number; missing: number }> {
  const [total, missing] = await Promise.all([
    prisma.variantCost.count({ where: { shop } }),
    prisma.variantCost.count({ where: { shop, customCost: null, shopifyCost: null } }),
  ]);
  return { total, missing };
}

/** Removes everything stored for a shop (uninstall and shop/redact). */
export async function deleteShopData(shop: string) {
  await prisma.$transaction([
    prisma.orderFact.deleteMany({ where: { shop } }),
    prisma.variantCost.deleteMany({ where: { shop } }),
    prisma.adSpend.deleteMany({ where: { shop } }),
    prisma.fixedCost.deleteMany({ where: { shop } }),
    prisma.shop.deleteMany({ where: { shop } }),
    prisma.session.deleteMany({ where: { shop } }),
  ]);
}
