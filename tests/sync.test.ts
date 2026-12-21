import { beforeEach, describe, expect, it } from "vitest";
import prisma from "../app/db.server";
import { ensureShop, loadCosts, loadFacts, settingsOf, todayFor } from "../app/services/store.server";
import { advanceSync, parseBulkJsonl, syncOneOrder, syncRecent } from "../app/services/sync.server";
import { summarize } from "../app/lib/profit";
import { addDays } from "../app/lib/dates";
import { createMockAdmin } from "../mock/mock-admin";

const SHOP = "fernwood-coffee.myshopify.com";
const TODAY = "2026-12-20";

async function fullSync(admin: ReturnType<typeof createMockAdmin>) {
  let row = await ensureShop(SHOP, admin, { now: new Date(TODAY + "T15:00:00Z") });
  for (let i = 0; i < 6; i++) {
    const p = await advanceSync(admin, row, new Date(TODAY + "T15:00:00Z"));
    row = (await prisma.shop.findUnique({ where: { shop: SHOP } }))!;
    if (p.status === "ready" || p.status === "error") return p;
  }
  throw new Error("sync did not finish");
}

describe("sync against the mock Shopify API", () => {
  beforeEach(async () => {
    await prisma.orderFact.deleteMany();
    await prisma.variantCost.deleteMany();
    await prisma.shop.deleteMany();
  });

  it("runs the first sync with bulk operations and stores every order", async () => {
    const admin = createMockAdmin({ today: TODAY });
    const p = await fullSync(admin);
    expect(p.status).toBe("ready");
    const expected = admin.store.orders.filter((o) => o.processedAt >= addDays(TODAY, -420)).length;
    expect(p.orders).toBe(expected);
    expect(await prisma.variantCost.count()).toBe(admin.store.variants.length);
    expect(admin.calls.map((c) => c.operation)).toContain("TakehomeBulkRun");
    const shop = (await prisma.shop.findUnique({ where: { shop: SHOP } }))!;
    expect(shop.timezone).toBe("America/New_York");
    expect(shop.previewEndsAt.getTime()).toBeGreaterThan(Date.parse(TODAY));
  });

  it("computes profit from the synced data that matches the raw orders", async () => {
    const admin = createMockAdmin({ today: TODAY });
    await fullSync(admin);
    const shop = (await prisma.shop.findUnique({ where: { shop: SHOP } }))!;
    const start = addDays(todayFor(shop, new Date(TODAY + "T15:00:00Z")), -29);
    const facts = await loadFacts(SHOP, start, TODAY);
    const s = summarize({ orders: facts, costs: await loadCosts(SHOP), settings: settingsOf(shop), adSpend: [], fixedCosts: [], range: { start, end: TODAY } });
    const raw = facts.filter((f) => !f.cancelled).reduce((a, f) => a + f.netSales + f.shippingRevenue, 0);
    expect(s.totals.revenue).toBeCloseTo(raw, 1);
    expect(s.totals.orders).toBeGreaterThan(500);
    expect(s.totals.cogs).toBeGreaterThan(0);
    expect(s.totals.missingCostUnits).toBeGreaterThan(0); // mugs and tumblers have no cost in the sample store
    expect(s.channels.find((c) => c.channel === "meta")!.sales).toBeGreaterThan(0);
    expect(s.totals.profit).toBeLessThan(s.totals.revenue);
  });

  it("picks up new and changed orders with paged reads", async () => {
    const admin = createMockAdmin({ today: TODAY });
    await fullSync(admin);
    const order = admin.store.orders.at(-1)!;
    order.cancelledAt = new Date().toISOString();
    order.updatedAt = new Date(Date.parse(TODAY + "T15:00:00Z") + 60000).toISOString();
    const shop = (await prisma.shop.findUnique({ where: { shop: SHOP } }))!;
    const n = await syncRecent(admin, shop, new Date(TODAY + "T16:00:00Z"), { force: true });
    expect(n).toBeGreaterThanOrEqual(1);
    expect((await prisma.orderFact.findUnique({ where: { id: order.id } }))!.cancelled).toBe(true);
    expect(await syncOneOrder(admin, SHOP, order.id)).toBe(true);
  });

  it("copes with stores where Shopify only returns the last 60 days", async () => {
    const admin = createMockAdmin({ today: TODAY, orderWindowDays: 60 });
    const p = await fullSync(admin);
    expect(p.status).toBe("ready");
    const oldest = await prisma.orderFact.findFirst({ orderBy: { day: "asc" } });
    expect(oldest!.day >= addDays(TODAY, -61)).toBe(true);
  });

  it("reads Shopify's plan from the active subscription", async () => {
    const admin = createMockAdmin({ today: TODAY, subscriptions: [{ name: "Pro", status: "ACTIVE", test: true }] });
    const shop = await ensureShop(SHOP, admin);
    expect(shop.plan).toBe("pro");
  });

  it("rebuilds nested line items from bulk JSONL", () => {
    const rows = parseBulkJsonl('{"id":"o1","name":"#1"}\n{"id":"l1","title":"A","__parentId":"o1"}\n{"id":"l2","title":"B","__parentId":"o1"}\n');
    expect(rows).toHaveLength(1);
    expect(rows[0].lineItems.nodes.map((n: any) => n.title)).toEqual(["A", "B"]);
  });
});
