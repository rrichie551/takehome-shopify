// Reads orders and product costs from Shopify into Takehome's own tables.
// First sync: two bulk operations (variants, then orders), advanced one step
// per call so a page can poll it. After that: small incremental reads and
// webhooks keep things current.
import type { Shop } from "@prisma/client";
import prisma from "../db.server";
import { addDays } from "../lib/dates";
import { gql, ShopifyApiError, type AdminLike } from "./admin-types";
import { toFact, type RawOrder } from "./mapping";
import { BULK_RUN_MUTATION, BULK_STATUS_QUERY, BULK_VARIANTS_QUERY, ORDERS_QUERY, ORDER_QUERY, VARIANTS_QUERY, bulkOrdersQuery } from "./queries";

export const HISTORY_DAYS = 420;
const INCREMENTAL_EVERY_MS = 3 * 60 * 1000;

export type SyncStatus = "new" | "variants" | "orders" | "ready" | "error";

export interface SyncProgress {
  status: SyncStatus;
  step: number;
  steps: number;
  message: string;
  orders: number;
}

interface BulkNode {
  id: string;
  status: "CREATED" | "RUNNING" | "COMPLETED" | "CANCELED" | "CANCELING" | "EXPIRED" | "FAILED";
  errorCode: string | null;
  objectCount: string;
  url: string | null;
}

async function startBulk(admin: AdminLike, query: string): Promise<string | null> {
  const data = await gql<{ bulkOperationRunQuery: { bulkOperation: { id: string } | null; userErrors: { message: string }[] } }>(
    admin,
    BULK_RUN_MUTATION,
    { query },
  );
  const r = data.bulkOperationRunQuery;
  if (r.userErrors.length) {
    // Another bulk job is still running for this shop; try again next poll.
    if (r.userErrors.some((e) => /already in progress|in progress/i.test(e.message))) return null;
    throw new ShopifyApiError(r.userErrors.map((e) => e.message).join("; "));
  }
  return r.bulkOperation?.id ?? null;
}

async function bulkStatus(admin: AdminLike, id: string): Promise<BulkNode> {
  const data = await gql<{ node: BulkNode | null }>(admin, BULK_STATUS_QUERY, { id });
  if (!data.node) throw new ShopifyApiError("The bulk sync job could not be found.");
  return data.node;
}

async function downloadJsonl(admin: AdminLike, url: string | null): Promise<string> {
  if (!url) return ""; // Shopify returns no file when nothing matched.
  if (admin.download) return admin.download(url);
  const res = await fetch(url);
  if (!res.ok) throw new ShopifyApiError(`Downloading the sync file failed (${res.status}).`);
  return res.text();
}

/** Rebuilds nested objects from Shopify's flattened JSONL. */
export function parseBulkJsonl(text: string): Record<string, any>[] {
  const roots: Record<string, any>[] = [];
  const byId = new Map<string, Record<string, any>>();
  for (const line of text.split("\n")) {
    if (!line.trim()) continue;
    const obj = JSON.parse(line);
    if (obj.__parentId) {
      const parent = byId.get(obj.__parentId);
      delete obj.__parentId;
      if (parent) {
        parent.lineItems ??= { nodes: [] };
        parent.lineItems.nodes.push(obj);
      }
    } else {
      roots.push(obj);
      if (obj.id) byId.set(obj.id, obj);
    }
  }
  return roots;
}

interface RawVariant {
  id: string;
  title: string;
  sku: string | null;
  price: string;
  inventoryItem?: { unitCost?: { amount?: string } | null } | null;
  product: { id: string; title: string; featuredMedia?: { preview?: { image?: { url?: string } | null } | null } | null };
}

export async function saveVariants(shop: string, variants: RawVariant[]) {
  const existing = new Map((await prisma.variantCost.findMany({ where: { shop }, select: { id: true, customCost: true } })).map((r) => [r.id, r.customCost]));
  const rows = variants.map((v) => ({
    id: v.id,
    shop,
    productId: v.product.id,
    productTitle: v.product.title,
    variantTitle: v.title === "Default Title" ? "" : v.title,
    sku: v.sku ?? "",
    price: Number(v.price) || 0,
    imageUrl: v.product.featuredMedia?.preview?.image?.url ?? null,
    shopifyCost: v.inventoryItem?.unitCost?.amount != null ? Number(v.inventoryItem.unitCost.amount) : null,
    customCost: existing.get(v.id) ?? null,
  }));
  const ids = rows.map((r) => r.id);
  await prisma.$transaction([
    prisma.variantCost.deleteMany({ where: { shop, id: { in: ids } } }),
    ...chunk(rows, 500).map((c) => prisma.variantCost.createMany({ data: c })),
  ]);
}

export async function saveOrders(shop: string, orders: RawOrder[], timeZone: string): Promise<number> {
  const rows = orders.map((o) => {
    const f = toFact(o, timeZone);
    return {
      id: f.id,
      shop,
      name: f.name,
      processedAt: new Date(f.processedAt),
      day: f.day,
      netSales: f.netSales,
      shippingRevenue: f.shippingRevenue,
      discounts: f.discounts,
      refunds: f.refunds,
      tax: f.tax,
      actualFees: f.actualFees,
      channel: f.channel,
      cancelled: f.cancelled,
      linesJson: JSON.stringify(f.lines),
    };
  });
  for (const c of chunk(rows, 400)) {
    await prisma.$transaction([
      prisma.orderFact.deleteMany({ where: { shop, id: { in: c.map((r) => r.id) } } }),
      prisma.orderFact.createMany({ data: c }),
    ]);
  }
  return rows.length;
}

function chunk<T>(arr: T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

function progressOf(row: Shop, orders: number): SyncProgress {
  const map: Record<SyncStatus, [number, string]> = {
    new: [0, "Getting ready"],
    variants: [1, "Reading your products and costs"],
    orders: [2, "Reading your orders"],
    ready: [3, "Up to date"],
    error: [0, "The sync stopped"],
  };
  const status = (row.syncStatus as SyncStatus) || "new";
  return { status, step: map[status][0], steps: 3, message: map[status][1], orders };
}

/** Moves the first sync forward by at most one step. Safe to call repeatedly. */
export async function advanceSync(admin: AdminLike, row: Shop, now = new Date()): Promise<SyncProgress> {
  let current = row;
  const save = async (data: Partial<Shop>) => {
    current = await prisma.shop.update({ where: { shop: row.shop }, data });
  };
  try {
    if (current.syncStatus === "new" || current.syncStatus === "error") {
      const id = await startBulk(admin, BULK_VARIANTS_QUERY);
      if (id) await save({ syncStatus: "variants", syncCursor: id });
    }
    if (current.syncStatus === "variants" && current.syncCursor) {
      const op = await bulkStatus(admin, current.syncCursor);
      if (op.status === "COMPLETED") {
        const variants = parseBulkJsonl(await downloadJsonl(admin, op.url)) as RawVariant[];
        await saveVariants(row.shop, variants);
        const since = addDays(now.toISOString().slice(0, 10), -HISTORY_DAYS);
        const id = await startBulk(admin, bulkOrdersQuery(`${since}T00:00:00Z`));
        await save(id ? { syncStatus: "orders", syncCursor: id, syncedFromDay: since } : { syncStatus: "variants" });
      } else if (op.status !== "CREATED" && op.status !== "RUNNING") {
        await save({ syncStatus: "error", syncCursor: null });
      }
    }
    if (current.syncStatus === "orders" && current.syncCursor) {
      const op = await bulkStatus(admin, current.syncCursor);
      if (op.status === "COMPLETED") {
        const orders = parseBulkJsonl(await downloadJsonl(admin, op.url)) as RawOrder[];
        await saveOrders(row.shop, orders, current.timezone);
        await save({ syncStatus: "ready", syncCursor: null, lastSyncAt: now });
      } else if (op.status !== "CREATED" && op.status !== "RUNNING") {
        await save({ syncStatus: "error", syncCursor: null });
      }
    }
  } catch (err) {
    console.error("Sync step failed", row.shop, err);
    await save({ syncStatus: "error", syncCursor: null });
  }
  const count = await prisma.orderFact.count({ where: { shop: row.shop } });
  return progressOf(current, count);
}

/** Picks up orders created or changed since the last sync. */
export async function syncRecent(admin: AdminLike, row: Shop, now = new Date(), opts: { force?: boolean; maxPages?: number } = {}): Promise<number> {
  if (row.syncStatus !== "ready") return 0;
  if (!opts.force && row.lastSyncAt && now.getTime() - row.lastSyncAt.getTime() < INCREMENTAL_EVERY_MS) return 0;
  const since = new Date((row.lastSyncAt ?? now).getTime() - 2 * 60 * 1000).toISOString();
  let after: string | null = null;
  let saved = 0;
  for (let page = 0; page < (opts.maxPages ?? 10); page++) {
    const data: { orders: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: RawOrder[] } } = await gql(admin, ORDERS_QUERY, {
      first: 10,
      after,
      query: `updated_at:>='${since}'`,
    });
    saved += await saveOrders(row.shop, data.orders.nodes, row.timezone);
    if (!data.orders.pageInfo.hasNextPage) break;
    after = data.orders.pageInfo.endCursor;
  }
  await prisma.shop.update({ where: { shop: row.shop }, data: { lastSyncAt: now } });
  return saved;
}

export async function syncOneOrder(admin: AdminLike, shop: string, orderId: string): Promise<boolean> {
  const row = await prisma.shop.findUnique({ where: { shop } });
  if (!row) return false;
  const data = await gql<{ order: RawOrder | null }>(admin, ORDER_QUERY, { id: orderId });
  if (!data.order) return false;
  await saveOrders(shop, [data.order], row.timezone);
  return true;
}

/** Re-reads products and Shopify costs (paged; used by "Refresh from Shopify"). */
export async function refreshVariants(admin: AdminLike, shop: string, maxPages = 50): Promise<number> {
  let after: string | null = null;
  const all: RawVariant[] = [];
  for (let page = 0; page < maxPages; page++) {
    const data: { productVariants: { pageInfo: { hasNextPage: boolean; endCursor: string | null }; nodes: RawVariant[] } } = await gql(admin, VARIANTS_QUERY, {
      first: 100,
      after,
    });
    all.push(...data.productVariants.nodes);
    if (!data.productVariants.pageInfo.hasNextPage) break;
    after = data.productVariants.pageInfo.endCursor;
  }
  await saveVariants(shop, all);
  return all.length;
}
