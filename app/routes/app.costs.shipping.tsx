import { useEffect } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import prisma from "../db.server";
import { useToast } from "../components/ui";
import { parseAmount } from "../lib/csv";
import { getContext } from "../services/context.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const { row } = await getContext(request);
  return { shippingMode: row.shippingMode, shippingValue: row.shippingValue, feePercent: row.feePercent, feeFixed: row.feeFixed, currency: row.currency };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  const f = await request.formData();
  const mode = String(f.get("shippingMode"));
  if (!["charged", "flat", "percent"].includes(mode)) return { ok: false, message: "Choose how shipping is costed." };
  const value = mode === "charged" ? 0 : parseAmount(String(f.get(mode === "flat" ? "flatValue" : "percentValue") ?? ""));
  const feePercent = parseAmount(String(f.get("feePercent") ?? ""));
  const feeFixed = parseAmount(String(f.get("feeFixed") ?? ""));
  if (value == null || value < 0) return { ok: false, message: "Enter a shipping cost of 0 or more." };
  if (feePercent == null || feePercent < 0 || feePercent > 20 || feeFixed == null || feeFixed < 0 || feeFixed > 10) {
    return { ok: false, message: "Enter a fee between 0% and 20%, and a fixed fee under 10." };
  }
  await prisma.shop.update({ where: { shop: ctx.shop }, data: { shippingMode: mode, shippingValue: value, feePercent, feeFixed } });
  return { ok: true, message: "Settings saved" };
};

export default function ShippingAndFees() {
  const d = useLoaderData<typeof loader>();
  const fetcher = useFetcher<typeof action>();
  const toast = useToast();
  useEffect(() => { if (fetcher.state === "idle" && fetcher.data?.message) toast(fetcher.data.message); }, [fetcher.state, fetcher.data, toast]);
  return (
    <fetcher.Form method="post" className="stack">
      <section className="panel">
        <div className="panel-head"><h2 className="panel-title">What does shipping cost you?</h2></div>
        <p className="muted small" style={{ marginTop: 0 }}>Shopify doesn't share label costs with apps, so pick the rule that's closest to your carrier bills.</p>
        <div className="choices">
          <label className="choice">
            <input type="radio" name="shippingMode" value="charged" defaultChecked={d.shippingMode === "charged"} />
            <span><b>About what customers pay</b><span className="muted small">Shipping roughly breaks even. Free-shipping orders cost nothing extra.</span></span>
          </label>
          <label className="choice">
            <input type="radio" name="shippingMode" value="flat" defaultChecked={d.shippingMode === "flat"} />
            <span style={{ flex: 1 }}>
              <b>A set amount per order</b>
              <span className="muted small">Best if you use one box and one carrier.</span>
              <span className="input-money" style={{ marginTop: 8, display: "flex" }}>
                <span className="pre">$</span>
                <input className="input" name="flatValue" inputMode="decimal" defaultValue={d.shippingMode === "flat" ? d.shippingValue : 7.5} aria-label="Shipping cost per order" style={{ maxWidth: 140 }} />
              </span>
            </span>
          </label>
          <label className="choice">
            <input type="radio" name="shippingMode" value="percent" defaultChecked={d.shippingMode === "percent"} />
            <span style={{ flex: 1 }}>
              <b>A share of each order</b>
              <span className="muted small">Best if heavier orders cost more to send.</span>
              <span className="input-money" style={{ marginTop: 8, display: "flex", maxWidth: 140 }}>
                <input className="input" name="percentValue" inputMode="decimal" defaultValue={d.shippingMode === "percent" ? d.shippingValue : 8} aria-label="Shipping cost as percent of order" />
                <span className="faint" style={{ position: "absolute", right: 12 }}>%</span>
              </span>
            </span>
          </label>
        </div>
      </section>
      <section className="panel">
        <div className="panel-head"><h2 className="panel-title">Payment fees</h2></div>
        <p className="muted small" style={{ marginTop: 0 }}>Takehome uses the real fee for every order paid through Shopify Payments. For other ways to pay, like PayPal, it uses this rate.</p>
        <div className="row-form">
          <label className="field">
            <span>Percent of the order</span>
            <span className="input-money" style={{ maxWidth: 140 }}>
              <input className="input" name="feePercent" inputMode="decimal" defaultValue={d.feePercent} />
              <span className="faint" style={{ position: "absolute", right: 12 }}>%</span>
            </span>
          </label>
          <label className="field">
            <span>Plus per order</span>
            <span className="input-money" style={{ maxWidth: 140 }}>
              <span className="pre">$</span>
              <input className="input" name="feeFixed" inputMode="decimal" defaultValue={d.feeFixed} />
            </span>
          </label>
        </div>
      </section>
      <div><button className="btn" disabled={fetcher.state !== "idle"}>Save settings</button></div>
    </fetcher.Form>
  );
}
