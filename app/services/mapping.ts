// Maps Admin GraphQL order nodes to the facts the profit engine uses.
import { classifyVisit } from "../lib/channels";
import { dayKey } from "../lib/dates";
import type { OrderFact } from "../lib/profit";

type Money = { shopMoney?: { amount?: string | null } | null } | null | undefined;
const amt = (m: Money) => Number(m?.shopMoney?.amount ?? 0) || 0;

export interface RawOrder {
  id: string;
  name: string;
  processedAt: string;
  cancelledAt?: string | null;
  test?: boolean;
  currentSubtotalPriceSet?: Money;
  currentShippingPriceSet?: Money;
  currentTotalTaxSet?: Money;
  currentTotalDiscountsSet?: Money;
  totalRefundedSet?: Money;
  customerJourneySummary?: { lastVisit?: Parameters<typeof classifyVisit>[0] } | null;
  transactions?: { kind: string; status: string; fees?: { amount?: { amount?: string } }[] }[];
  lineItems?: {
    nodes: {
      title: string;
      quantity?: number;
      currentQuantity: number;
      discountedTotalSet?: Money;
      variant?: { id: string; inventoryItem?: { unitCost?: { amount?: string } | null } | null } | null;
      product?: { id: string } | null;
    }[];
  };
}

export function toFact(o: RawOrder, timeZone: string): OrderFact & { name: string; processedAt: string; test: boolean } {
  let fees: number | null = null;
  for (const t of o.transactions ?? []) {
    if (t.status !== "SUCCESS" || !(t.kind === "SALE" || t.kind === "CAPTURE")) continue;
    for (const f of t.fees ?? []) {
      fees = (fees ?? 0) + (Number(f.amount?.amount ?? 0) || 0);
    }
  }
  const lines = (o.lineItems?.nodes ?? []).map((l) => {
    const qty = l.currentQuantity ?? 0;
    const cost = l.variant?.inventoryItem?.unitCost?.amount;
    return {
      variantId: l.variant?.id ?? null,
      productId: l.product?.id ?? null,
      title: l.title,
      quantity: qty,
      // discountedTotal covers the original quantity; keep the share still on the order.
      revenue: qty > 0 ? (amt(l.discountedTotalSet) * qty) / Math.max(qty, l.quantity ?? qty) : 0,
      unitCost: cost != null && cost !== "" ? Number(cost) : null,
    };
  });
  return {
    id: o.id,
    name: o.name,
    processedAt: o.processedAt,
    test: !!o.test,
    day: dayKey(o.processedAt, timeZone),
    netSales: amt(o.currentSubtotalPriceSet),
    shippingRevenue: amt(o.currentShippingPriceSet),
    discounts: amt(o.currentTotalDiscountsSet),
    refunds: amt(o.totalRefundedSet),
    tax: amt(o.currentTotalTaxSet),
    actualFees: fees,
    channel: classifyVisit(o.customerJourneySummary?.lastVisit ?? null),
    cancelled: !!o.cancelledAt,
    lines,
  };
}
