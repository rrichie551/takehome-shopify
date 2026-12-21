// The profit engine. Pure functions: no database, no network.
import { CHANNELS, type ChannelId } from "./channels";
import { addDays, daysInMonth, eachDay, monthKey, type DayRange } from "./dates";

export interface FactLine {
  variantId: string | null;
  productId: string | null;
  title: string;
  /** Units still on the order after removals and refunds. */
  quantity: number;
  /** Line revenue after discounts, before tax. */
  revenue: number;
  /** Shopify "cost per item" captured when the order was synced. */
  unitCost: number | null;
}

export interface OrderFact {
  id: string;
  day: string;
  netSales: number;
  shippingRevenue: number;
  discounts: number;
  refunds: number;
  tax: number;
  /** Payment fees reported by Shopify, or null when none were reported. */
  actualFees: number | null;
  channel: ChannelId;
  cancelled: boolean;
  lines: FactLine[];
}

export interface CostSettings {
  shippingMode: "charged" | "flat" | "percent";
  shippingValue: number;
  feePercent: number;
  feeFixed: number;
}

export interface AdSpendEntry {
  day: string;
  channel: ChannelId;
  amount: number;
}

export interface FixedCostEntry {
  name: string;
  monthly: number;
}

export interface VariantCostInfo {
  cost: number | null;
  productTitle?: string;
  imageUrl?: string | null;
}

export type CostLookup = Map<string, VariantCostInfo>;

const round = (n: number) => Math.round(n * 100) / 100;

export function orderRevenue(o: OrderFact): number {
  return o.netSales + o.shippingRevenue;
}

export function shippingCostFor(o: OrderFact, s: CostSettings): number {
  const physical = o.lines.length > 0;
  if (!physical) return 0;
  switch (s.shippingMode) {
    case "flat":
      return s.shippingValue;
    case "percent":
      return (orderRevenue(o) * s.shippingValue) / 100;
    default:
      return o.shippingRevenue;
  }
}

export function feesFor(o: OrderFact, s: CostSettings): { amount: number; estimated: boolean } {
  if (o.actualFees != null) return { amount: o.actualFees, estimated: false };
  const total = orderRevenue(o) + o.tax;
  if (total <= 0) return { amount: 0, estimated: true };
  return { amount: (total * s.feePercent) / 100 + s.feeFixed, estimated: true };
}

export function unitCostFor(line: FactLine, costs: CostLookup): number | null {
  if (line.variantId) {
    const info = costs.get(line.variantId);
    if (info && info.cost != null) return info.cost;
  }
  return line.unitCost;
}

export interface OrderProfit {
  revenue: number;
  cogs: number;
  shipping: number;
  fees: number;
  missingUnits: number;
  units: number;
  profit: number;
}

export function orderProfit(o: OrderFact, costs: CostLookup, s: CostSettings): OrderProfit {
  if (o.cancelled) {
    return { revenue: 0, cogs: 0, shipping: 0, fees: 0, missingUnits: 0, units: 0, profit: 0 };
  }
  let cogs = 0;
  let missingUnits = 0;
  let units = 0;
  for (const line of o.lines) {
    if (line.quantity <= 0) continue;
    units += line.quantity;
    const c = unitCostFor(line, costs);
    if (c == null) missingUnits += line.quantity;
    else cogs += c * line.quantity;
  }
  const revenue = orderRevenue(o);
  const shipping = shippingCostFor(o, s);
  const fees = feesFor(o, s).amount;
  return { revenue, cogs, shipping, fees, missingUnits, units, profit: revenue - cogs - shipping - fees };
}

/** Fixed monthly costs spread over the days of each month. */
export function fixedCostForDay(day: string, fixed: FixedCostEntry[]): number {
  const monthly = fixed.reduce((a, f) => a + (Number.isFinite(f.monthly) ? f.monthly : 0), 0);
  return monthly / daysInMonth(monthKey(day));
}

export interface Totals {
  orders: number;
  units: number;
  revenue: number;
  netSales: number;
  shippingRevenue: number;
  discounts: number;
  refunds: number;
  cogs: number;
  shipping: number;
  fees: number;
  adSpend: number;
  fixed: number;
  profit: number;
  margin: number;
  aov: number;
  missingCostUnits: number;
  estimatedFeeOrders: number;
}

export interface DayPoint {
  day: string;
  revenue: number;
  profit: number;
  adSpend: number;
  orders: number;
}

export interface ChannelRow {
  channel: ChannelId;
  label: string;
  paid: boolean;
  spend: number;
  sales: number;
  orders: number;
  profit: number;
  /** Profit kept for every 1 unit of ad spend; null with no spend. */
  profitPerAdDollar: number | null;
  roas: number | null;
}

export interface ProductRow {
  productId: string;
  title: string;
  imageUrl: string | null;
  units: number;
  revenue: number;
  cogs: number;
  profit: number;
  margin: number;
  missingCost: boolean;
}

export interface Summary {
  range: DayRange;
  totals: Totals;
  days: DayPoint[];
  channels: ChannelRow[];
  products: ProductRow[];
}

export interface SummaryInput {
  orders: OrderFact[];
  costs: CostLookup;
  settings: CostSettings;
  adSpend: AdSpendEntry[];
  fixedCosts: FixedCostEntry[];
  range: DayRange;
}

function emptyTotals(): Totals {
  return {
    orders: 0, units: 0, revenue: 0, netSales: 0, shippingRevenue: 0, discounts: 0, refunds: 0,
    cogs: 0, shipping: 0, fees: 0, adSpend: 0, fixed: 0, profit: 0, margin: 0, aov: 0,
    missingCostUnits: 0, estimatedFeeOrders: 0,
  };
}

export function summarize(input: SummaryInput): Summary {
  const { range, costs, settings } = input;
  const days = eachDay(range.start, range.end);
  const byDay = new Map<string, DayPoint>(days.map((d) => [d, { day: d, revenue: 0, profit: 0, adSpend: 0, orders: 0 }]));
  const t = emptyTotals();
  const channels = new Map<ChannelId, ChannelRow>();
  const products = new Map<string, ProductRow>();

  const channelRow = (c: ChannelId) => {
    let row = channels.get(c);
    if (!row) {
      row = { channel: c, label: CHANNELS[c].label, paid: CHANNELS[c].paid, spend: 0, sales: 0, orders: 0, profit: 0, profitPerAdDollar: null, roas: null };
      channels.set(c, row);
    }
    return row;
  };

  for (const o of input.orders) {
    if (o.day < range.start || o.day > range.end || o.cancelled) continue;
    const p = orderProfit(o, costs, settings);
    t.orders += 1;
    t.units += p.units;
    t.revenue += p.revenue;
    t.netSales += o.netSales;
    t.shippingRevenue += o.shippingRevenue;
    t.discounts += o.discounts;
    t.refunds += o.refunds;
    t.cogs += p.cogs;
    t.shipping += p.shipping;
    t.fees += p.fees;
    t.missingCostUnits += p.missingUnits;
    if (o.actualFees == null) t.estimatedFeeOrders += 1;

    const d = byDay.get(o.day)!;
    d.revenue += p.revenue;
    d.profit += p.profit;
    d.orders += 1;

    const ch = channelRow(o.channel);
    ch.sales += p.revenue;
    ch.orders += 1;
    ch.profit += p.profit;

    // Shipping and fees are shared out across lines by revenue.
    const lineRevenue = o.lines.reduce((a, l) => a + Math.max(0, l.revenue), 0);
    const overhead = p.shipping + p.fees;
    for (const l of o.lines) {
      if (l.quantity <= 0) continue;
      const key = l.productId || `title:${l.title}`;
      let row = products.get(key);
      const info = l.variantId ? costs.get(l.variantId) : undefined;
      if (!row) {
        row = {
          productId: key,
          title: info?.productTitle || l.title,
          imageUrl: info?.imageUrl ?? null,
          units: 0, revenue: 0, cogs: 0, profit: 0, margin: 0, missingCost: false,
        };
        products.set(key, row);
      }
      const c = unitCostFor(l, costs);
      const lineCogs = (c ?? 0) * l.quantity;
      const share = lineRevenue > 0 ? Math.max(0, l.revenue) / lineRevenue : 0;
      row.units += l.quantity;
      row.revenue += l.revenue;
      row.cogs += lineCogs;
      row.profit += l.revenue - lineCogs - overhead * share;
      if (c == null) row.missingCost = true;
    }
  }

  for (const a of input.adSpend) {
    if (a.day < range.start || a.day > range.end) continue;
    t.adSpend += a.amount;
    const d = byDay.get(a.day);
    if (d) {
      d.adSpend += a.amount;
      d.profit -= a.amount;
    }
    const ch = channelRow(a.channel);
    ch.spend += a.amount;
    ch.profit -= a.amount;
  }

  for (const day of days) {
    const f = fixedCostForDay(day, input.fixedCosts);
    t.fixed += f;
    byDay.get(day)!.profit -= f;
  }

  t.profit = t.revenue - t.cogs - t.shipping - t.fees - t.adSpend - t.fixed;
  t.margin = t.revenue > 0 ? t.profit / t.revenue : 0;
  t.aov = t.orders > 0 ? t.revenue / t.orders : 0;

  const channelRows = [...channels.values()]
    .map((r) => ({
      ...r,
      spend: round(r.spend),
      sales: round(r.sales),
      profit: round(r.profit),
      roas: r.spend > 0 ? r.sales / r.spend : null,
      profitPerAdDollar: r.spend > 0 ? r.profit / r.spend : null,
    }))
    .sort((a, b) => b.spend - a.spend || b.sales - a.sales);

  const productRows = [...products.values()]
    .map((r) => ({ ...r, margin: r.revenue > 0 ? r.profit / r.revenue : 0 }))
    .sort((a, b) => b.profit - a.profit);

  for (const k of Object.keys(t) as (keyof Totals)[]) {
    if (k !== "margin" && k !== "orders" && k !== "units" && k !== "missingCostUnits" && k !== "estimatedFeeOrders") {
      t[k] = round(t[k]);
    }
  }

  return {
    range,
    totals: t,
    days: days.map((d) => {
      const p = byDay.get(d)!;
      return { ...p, revenue: round(p.revenue), profit: round(p.profit), adSpend: round(p.adSpend) };
    }),
    channels: channelRows,
    products: productRows,
  };
}

export interface MonthRow {
  month: string;
  orders: number;
  revenue: number;
  cogs: number;
  shipping: number;
  fees: number;
  adSpend: number;
  fixed: number;
  profit: number;
  margin: number;
}

/** A month-by-month profit and loss, newest first. */
export function monthlyPL(input: Omit<SummaryInput, "range"> & { months: string[]; today: string }): MonthRow[] {
  return input.months.map((month) => {
    const start = `${month}-01`;
    let end = `${month}-${String(daysInMonth(month)).padStart(2, "0")}`;
    if (end > input.today) end = input.today;
    const s = summarize({ ...input, range: { start, end } });
    const t = s.totals;
    return {
      month, orders: t.orders, revenue: t.revenue, cogs: t.cogs, shipping: t.shipping, fees: t.fees,
      adSpend: t.adSpend, fixed: t.fixed, profit: t.profit, margin: t.margin,
    };
  });
}

export function lastMonths(today: string, count: number): string[] {
  const out: string[] = [];
  let [y, m] = today.split("-").map(Number);
  for (let i = 0; i < count; i++) {
    out.push(`${y}-${String(m).padStart(2, "0")}`);
    m -= 1;
    if (m === 0) { m = 12; y -= 1; }
  }
  return out;
}

export interface PlanInput {
  /** Change to monthly ad spend, as a fraction (0.2 = 20% more). */
  adSpendChange: number;
  /** Change to prices, as a fraction. */
  priceChange: number;
  /** Change to product costs, as a fraction. */
  costChange: number;
}

export interface PlanResult {
  base: { revenue: number; profit: number; adSpend: number; orders: number };
  projected: { revenue: number; profit: number; adSpend: number; orders: number };
  assumptions: string[];
}

/**
 * A simple, explainable projection from the last 30 days.
 * Paid orders scale with ad spend at diminishing returns (square-root curve),
 * and price changes move demand with an elasticity of -1.2.
 */
export function projectMonth(base: Summary, input: PlanInput): PlanResult {
  const t = base.totals;
  const scale = 30 / Math.max(1, base.days.length);
  const paidSales = base.channels.filter((c) => c.paid).reduce((a, c) => a + c.sales, 0);
  const paidShare = t.revenue > 0 ? Math.min(1, paidSales / t.revenue) : 0;
  const adFactor = Math.sqrt(Math.max(0, 1 + input.adSpendChange));
  const demandFromPrice = Math.max(0, 1 - 1.2 * input.priceChange);
  const volume = (paidShare * adFactor + (1 - paidShare)) * demandFromPrice;
  const unitRevenue = 1 + input.priceChange;
  const revenue = t.revenue * scale * volume * unitRevenue;
  const cogs = t.cogs * scale * volume * (1 + input.costChange);
  const variable = (t.shipping + t.fees) * scale * volume * (1 + input.priceChange * 0.35);
  const adSpend = t.adSpend * scale * (1 + input.adSpendChange);
  const fixed = t.fixed * scale;
  return {
    base: { revenue: round(t.revenue * scale), profit: round(t.profit * scale), adSpend: round(t.adSpend * scale), orders: Math.round(t.orders * scale) },
    projected: {
      revenue: round(revenue),
      profit: round(revenue - cogs - variable - adSpend - fixed),
      adSpend: round(adSpend),
      orders: Math.round(t.orders * scale * volume),
    },
    assumptions: [
      `${Math.round(paidShare * 100)}% of your sales came from paid channels in this period.`,
      "Sales from ads grow more slowly than spend: doubling spend brings about 1.4 times the paid sales.",
      "A 10% price rise loses about 12% of orders.",
    ],
  };
}

export function rangeBefore(range: DayRange, days: number): DayRange {
  return { start: addDays(range.start, -days), end: addDays(range.start, -1) };
}
