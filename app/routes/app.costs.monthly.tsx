import { useEffect, useRef } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import prisma from "../db.server";
import { useShell } from "../components/shell";
import { Close, useToast } from "../components/ui";
import { parseAmount } from "../lib/csv";
import { money } from "../lib/format";
import { getContext } from "../services/context.server";

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  const items = await prisma.fixedCost.findMany({ where: { shop: ctx.shop }, orderBy: { createdAt: "asc" } });
  return { items: items.map((i) => ({ id: i.id, name: i.name, monthly: i.monthly })) };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  const f = await request.formData();
  if (f.get("intent") === "delete") {
    await prisma.fixedCost.deleteMany({ where: { id: Number(f.get("id")), shop: ctx.shop } });
    return { ok: true, message: "Cost removed" };
  }
  const name = String(f.get("name") ?? "").trim().slice(0, 80);
  const monthly = parseAmount(String(f.get("monthly") ?? ""));
  if (!name) return { ok: false, message: "Give the cost a name, like Rent." };
  if (monthly == null || monthly <= 0) return { ok: false, message: "Enter what it costs each month." };
  if ((await prisma.fixedCost.count({ where: { shop: ctx.shop } })) >= 50) return { ok: false, message: "You can add up to 50 monthly costs." };
  await prisma.fixedCost.create({ data: { shop: ctx.shop, name, monthly } });
  return { ok: true, message: "Cost added", reset: true };
};

export default function MonthlyCosts() {
  const { items } = useLoaderData<typeof loader>();
  const shell = useShell();
  const add = useFetcher<typeof action>();
  const del = useFetcher<typeof action>();
  const toast = useToast();
  const formRef = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (add.state === "idle" && add.data?.message) {
      toast(add.data.message);
      if ((add.data as { reset?: boolean }).reset) formRef.current?.reset();
    }
  }, [add.state, add.data, toast]);
  useEffect(() => { if (del.state === "idle" && del.data?.message) toast(del.data.message); }, [del.state, del.data, toast]);
  const total = items.reduce((a, i) => a + i.monthly, 0);
  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">Bills you pay every month</h2>
          {items.length > 0 && <span className="panel-note">{money(total, shell.currency)} a month</span>}
        </div>
        <p className="muted small" style={{ marginTop: 0 }}>Rent, staff, software, your accountant. Takehome spreads each one evenly across the days of the month.</p>
        {items.length > 0 && (
          <table className="rows" style={{ marginBottom: 18 }}>
            <tbody>
              {items.map((i) => (
                <tr key={i.id}>
                  <td>{i.name}</td>
                  <td className="num">{money(i.monthly, shell.currency)}</td>
                  <td className="num" style={{ width: 40 }}>
                    <del.Form method="post">
                      <input type="hidden" name="intent" value="delete" />
                      <input type="hidden" name="id" value={i.id} />
                      <button className="notice close" style={{ border: 0, background: "none" }} aria-label={`Remove ${i.name}`}><Close /></button>
                    </del.Form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
        <add.Form method="post" className="row-form" ref={formRef}>
          <label className="field" style={{ flex: "2 1 200px" }}>
            <span>Name</span>
            <input className="input" name="name" placeholder="Warehouse rent" maxLength={80} />
          </label>
          <label className="field" style={{ flex: "1 1 120px" }}>
            <span>Each month</span>
            <span className="input-money" style={{ display: "flex" }}>
              <span className="pre">$</span>
              <input className="input" name="monthly" inputMode="decimal" placeholder="0.00" />
            </span>
          </label>
          <button className="btn" disabled={add.state !== "idle"}>Add cost</button>
        </add.Form>
      </section>
    </div>
  );
}
