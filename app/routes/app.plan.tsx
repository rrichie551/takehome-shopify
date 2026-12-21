import { useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "react-router";
import { redirect, useLoaderData } from "react-router";
import { PLANS, UpgradeButton, useShell } from "../components/shell";
import { Tick } from "../components/ui";
import { formatDay } from "../lib/dates";
import { getContext } from "../services/context.server";
import { refreshPlan } from "../services/store.server";

export const meta: MetaFunction = () => [{ title: "Plan - Takehome" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  // Coming back from Shopify's plan page: read the new plan straight away.
  if (!ctx.demo) await refreshPlan(ctx.shop, ctx.admin).catch(() => null);
  return { billed: ctx.demo ? ctx.ent.billed : ctx.row.plan };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  const form = await request.formData();
  if (ctx.demo && form.get("intent") === "demo-plan") {
    const plan = String(form.get("plan"));
    const value = ["free", "pro", "growth", "preview"].includes(plan) ? plan : "preview";
    const back = new URL(request.headers.get("Referer") || "/app/plan", "http://local");
    return redirect(back.pathname.startsWith("/app") ? back.pathname + back.search : "/app/plan", {
      headers: { "Set-Cookie": `th_demo_plan=${value}; Path=/; SameSite=Lax; Max-Age=86400` },
    });
  }
  return { ok: false };
};

export default function Plan() {
  const shell = useShell();
  const { billed } = useLoaderData<typeof loader>();
  const [yearly, setYearly] = useState(false);
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Plan</h1>
          <p className="page-lede">
            {shell.inPreview
              ? `Every feature is open, free, until ${formatDay(shell.previewEndsOn!, true)}. After that Takehome stays on Free unless you choose a plan. Nothing is charged without your approval in Shopify.`
              : "Plans are billed through your Shopify invoice. Change or cancel any time."}
          </p>
        </div>
        <div className="seg" role="group" aria-label="Billing cycle">
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly, 2 months free</button>
        </div>
      </div>
      <div className="plans">
        {PLANS.map((p) => {
          const current = billed === p.id;
          return (
            <section key={p.id} className={`panel plan${current ? " is-current" : ""}`} aria-labelledby={`plan-${p.id}`}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                <h2 id={`plan-${p.id}`} className="panel-title">{p.name}</h2>
                {current && <span className="badge keep">Your plan</span>}
              </div>
              <div className="price">
                ${yearly && p.yearly ? Math.round(p.yearly / 12) : p.monthly}
                <small>{p.monthly ? "a month" : "forever"}</small>
              </div>
              <p className="muted small" style={{ margin: 0 }}>
                {p.blurb}
                {yearly && p.yearly ? ` $${p.yearly} billed yearly.` : ""}
              </p>
              <ul className="ticks">
                {p.features.map((f) => <li key={f}><Tick />{f}</li>)}
              </ul>
              {current ? (
                <button className="btn btn-quiet" disabled>Current plan</button>
              ) : p.id === "free" ? (
                <UpgradeButton plan="free" label="Switch to Free" quiet />
              ) : (
                <UpgradeButton plan={p.id} label={`Choose ${p.name}`} quiet={p.id === "growth" && billed !== "pro"} />
              )}
            </section>
          );
        })}
      </div>
      <p className="faint small" style={{ marginTop: 18 }}>
        Choosing a plan opens Shopify's own approval page. Prices are in US dollars. Uninstalling Takehome cancels any plan straight away.
      </p>
    </main>
  );
}
