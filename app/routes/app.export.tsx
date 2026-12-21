import type { LoaderFunctionArgs } from "react-router";
import { toCsv } from "../lib/csv";
import { formatMonth } from "../lib/dates";
import { getContext } from "../services/context.server";
import { plRows } from "../services/reports.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  if (!ctx.ent.can("export")) {
    return new Response("CSV export is part of the Pro plan.", { status: 402 });
  }
  const rows = await plRows(ctx, 12);
  const csv = toCsv([
    ["Month", "Orders", "Sales", "Product costs", "Shipping", "Payment fees", "Ad spend", "Monthly costs", "Profit", "Margin %"],
    ...rows.map((r) => [formatMonth(r.month), r.orders, r.revenue.toFixed(2), r.cogs.toFixed(2), r.shipping.toFixed(2), r.fees.toFixed(2), r.adSpend.toFixed(2), r.fixed.toFixed(2), r.profit.toFixed(2), (r.margin * 100).toFixed(1)]),
  ]);
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="takehome-pl-${ctx.today}.csv"`,
    },
  });
};
