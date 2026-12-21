import { describe, expect, it } from "vitest";
import { classifyVisit } from "../app/lib/channels";
import { importCostCsv, importSpendCsv, parseAmount, parseCsv, parseDate, toCsv } from "../app/lib/csv";
import { addDays, dayKey, periodRange } from "../app/lib/dates";
import { entitlements, planFromSubscriptionNames } from "../app/lib/plans";
import { monthlyPL, orderProfit, projectMonth, summarize, type CostSettings, type OrderFact } from "../app/lib/profit";
import { toFact } from "../app/services/mapping";

const settings: CostSettings = { shippingMode: "charged", shippingValue: 0, feePercent: 2.9, feeFixed: 0.3 };
const fact = (o: Partial<OrderFact> = {}): OrderFact => ({
  id: "o1", day: "2026-12-01", netSales: 100, shippingRevenue: 10, discounts: 0, refunds: 0, tax: 0,
  actualFees: 3, channel: "meta", cancelled: false,
  lines: [{ variantId: "v1", productId: "p1", title: "Mug", quantity: 2, revenue: 100, unitCost: 15 }],
  ...o,
});

describe("profit engine", () => {
  it("takes every cost out of an order", () => {
    const p = orderProfit(fact(), new Map(), settings);
    expect(p).toMatchObject({ revenue: 110, cogs: 30, shipping: 10, fees: 3, profit: 67 });
  });
  it("prefers a cost typed in Takehome over Shopify's", () => {
    const p = orderProfit(fact(), new Map([["v1", { cost: 20 }]]), settings);
    expect(p.cogs).toBe(40);
  });
  it("estimates fees when Shopify reports none", () => {
    const p = orderProfit(fact({ actualFees: null }), new Map(), settings);
    expect(p.fees).toBeCloseTo(110 * 0.029 + 0.3);
  });
  it("supports flat and percent shipping rules", () => {
    expect(orderProfit(fact(), new Map(), { ...settings, shippingMode: "flat", shippingValue: 7 }).shipping).toBe(7);
    expect(orderProfit(fact(), new Map(), { ...settings, shippingMode: "percent", shippingValue: 10 }).shipping).toBe(11);
  });
  it("counts units with no cost, and ignores cancelled orders", () => {
    const p = orderProfit(fact({ lines: [{ variantId: null, productId: null, title: "x", quantity: 3, revenue: 100, unitCost: null }] }), new Map(), settings);
    expect(p.missingUnits).toBe(3);
    expect(orderProfit(fact({ cancelled: true }), new Map(), settings).revenue).toBe(0);
  });
  it("summarises a period with ads, monthly costs and channels", () => {
    const s = summarize({
      orders: [fact(), fact({ id: "o2", channel: "email" }), fact({ id: "o3", day: "2026-11-01" })],
      costs: new Map(),
      settings,
      adSpend: [{ day: "2026-12-01", channel: "meta", amount: 50 }],
      fixedCosts: [{ name: "Rent", monthly: 310 }],
      range: { start: "2026-12-01", end: "2026-12-02" },
    });
    expect(s.totals.orders).toBe(2);
    expect(s.totals.fixed).toBe(20);
    expect(s.totals.profit).toBe(67 * 2 - 50 - 20);
    const meta = s.channels.find((c) => c.channel === "meta")!;
    expect(meta.profit).toBe(17);
    expect(meta.roas).toBeCloseTo(110 / 50);
    expect(s.days).toHaveLength(2);
    expect(s.days[0].profit).toBeCloseTo(67 * 2 - 50 - 10);
  });
  it("builds a monthly P&L", () => {
    const rows = monthlyPL({ orders: [fact()], costs: new Map(), settings, adSpend: [], fixedCosts: [], months: ["2026-12", "2026-11"], today: "2026-12-05" });
    expect(rows[0].profit).toBe(67);
    expect(rows[1].orders).toBe(0);
  });
  it("projects more ad spend with diminishing returns", () => {
    const base = summarize({ orders: [fact()], costs: new Map(), settings, adSpend: [{ day: "2026-12-01", channel: "meta", amount: 20 }], fixedCosts: [], range: { start: "2026-12-01", end: "2026-12-30" } });
    const same = projectMonth(base, { adSpendChange: 0, priceChange: 0, costChange: 0 });
    expect(same.projected.profit).toBeCloseTo(same.base.profit, 0);
    const doubled = projectMonth(base, { adSpendChange: 1, priceChange: 0, costChange: 0 });
    expect(doubled.projected.revenue / doubled.base.revenue).toBeCloseTo(Math.SQRT2, 1);
  });
});

describe("channels", () => {
  it("classifies common visits", () => {
    expect(classifyVisit({ utmParameters: { source: "facebook", medium: "paid_social" } })).toBe("meta");
    expect(classifyVisit({ landingPage: "https://x.com/?gclid=1", referrerUrl: "https://www.google.com" })).toBe("google");
    expect(classifyVisit({ referrerUrl: "https://www.google.com/" })).toBe("search");
    expect(classifyVisit({ utmParameters: { source: "klaviyo", medium: "email" } })).toBe("email");
    expect(classifyVisit({ utmParameters: { source: "tiktok", medium: "paid" } })).toBe("tiktok");
    expect(classifyVisit({ referrerUrl: "https://www.reddit.com/" })).toBe("social");
    expect(classifyVisit({ referrerUrl: "https://blog.example.org/post" })).toBe("referral");
    expect(classifyVisit(null)).toBe("direct");
  });
});

describe("csv", () => {
  it("parses quotes, semicolons and BOMs", () => {
    expect(parseCsv('\uFEFFa,"b, c",d\n1,"say ""hi""",3')).toEqual([["a", "b, c", "d"], ["1", 'say "hi"', "3"]]);
    expect(parseCsv("a;b\n1;2")).toEqual([["a", "b"], ["1", "2"]]);
  });
  it("reads amounts and dates in common formats", () => {
    expect(parseAmount("$1,234.50")).toBe(1234.5);
    expect(parseAmount("1.234,50 €")).toBe(1234.5);
    expect(parseAmount("(12.00)")).toBe(-12);
    expect(parseDate("2026-12-03")).toBe("2026-12-03");
    expect(parseDate("12/03/2026")).toBe("2026-12-03");
    expect(parseDate("25/03/2026")).toBe("2026-03-25");
    expect(parseDate("Dec 3, 2026")).toBe("2026-12-03");
  });
  it("imports a Meta Ads Manager export", () => {
    const csv = 'Reporting starts,Reporting ends,Campaign name,Amount spent (USD)\n2026-12-01,2026-12-01,A,12.50\n2026-12-01,2026-12-01,B,7.50\n2026-12-02,2026-12-02,A,"1,000.00"\n';
    const r = importSpendCsv(csv);
    expect(r.rows).toEqual([{ day: "2026-12-01", amount: 20 }, { day: "2026-12-02", amount: 1000 }]);
    expect(r.guessedChannel).toBe("meta");
  });
  it("imports a Google Ads export with a title row", () => {
    const csv = "Campaign report\n\"December 1, 2026 - December 2, 2026\"\nDay,Campaign,Cost\n2026-12-01,Brand,4.10\n2026-12-02,Brand,5.90\nTotal,,10.00\n";
    const r = importSpendCsv(csv);
    expect(r.rows).toHaveLength(2);
    expect(r.skipped).toBe(1);
  });
  it("rejects files without date and spend columns", () => {
    expect(() => importSpendCsv("a,b\n1,2")).toThrow(/date column/);
  });
  it("imports costs by SKU, with or without a header", () => {
    expect(importCostCsv("SKU,Cost\nA-1,4.20\nB-2,x\n")).toEqual({ rows: [{ sku: "A-1", cost: 4.2 }], skipped: 1 });
    expect(importCostCsv("A-1,4.20\n").rows).toHaveLength(1);
  });
  it("escapes formulas on export", () => {
    expect(toCsv([["=SUM(A1)", "-5", "a,b"]])).toBe("'=SUM(A1),-5,\"a,b\"");
  });
});

describe("dates and plans", () => {
  it("uses the shop's time zone for days", () => {
    expect(dayKey("2026-12-01T03:00:00Z", "America/New_York")).toBe("2026-11-30");
    expect(addDays("2026-12-31", 1)).toBe("2027-01-01");
    expect(periodRange("7d", "2026-12-20")).toEqual({ current: { start: "2026-12-14", end: "2026-12-20" }, previous: { start: "2026-12-07", end: "2026-12-13" } });
  });
  it("opens everything during the preview, then falls back to Free", () => {
    const now = new Date("2026-12-10T00:00:00Z");
    const inPreview = entitlements("free", new Date("2026-12-15T00:00:00Z"), now);
    expect(inPreview.can("planner")).toBe(true);
    expect(inPreview.previewDaysLeft).toBe(5);
    const after = entitlements("free", new Date("2026-12-01T00:00:00Z"), now);
    expect(after.can("channels")).toBe(false);
    expect(entitlements("pro", null, now).can("channels")).toBe(true);
    expect(entitlements("pro", null, now).can("planner")).toBe(false);
    expect(planFromSubscriptionNames(["Takehome Growth (yearly)"])).toBe("growth");
  });
});

describe("order mapping", () => {
  it("keeps only the share of a line still on the order", () => {
    const f = toFact({
      id: "gid://shopify/Order/1", name: "#1", processedAt: "2026-12-01T12:00:00Z",
      currentSubtotalPriceSet: { shopMoney: { amount: "20.00" } },
      transactions: [{ kind: "SALE", status: "SUCCESS", fees: [{ amount: { amount: "0.88" } }] }, { kind: "REFUND", status: "SUCCESS", fees: [{ amount: { amount: "1" } }] }],
      lineItems: { nodes: [{ title: "A", quantity: 2, currentQuantity: 1, discountedTotalSet: { shopMoney: { amount: "40.00" } }, variant: { id: "v", inventoryItem: { unitCost: { amount: "5" } } }, product: { id: "p" } }] },
    }, "UTC");
    expect(f.lines[0]).toMatchObject({ quantity: 1, revenue: 20, unitCost: 5 });
    expect(f.actualFees).toBeCloseTo(0.88);
    expect(f.channel).toBe("direct");
  });
});
