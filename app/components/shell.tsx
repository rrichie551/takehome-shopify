import { createContext, useCallback, useContext, useState, type ReactNode } from "react";
import { Form, NavLink } from "react-router";
import { PLANS, planFor, type Feature, type PlanId } from "../lib/plans";
import { Close, Mark, Tick, useEscape } from "./ui";

export interface ShellInfo {
  demo: boolean;
  currency: string;
  upgradeUrl: string | null;
  billed: PlanId;
  effective: PlanId;
  inPreview: boolean;
  previewDaysLeft: number;
  previewEndsOn: string | null;
  can: Feature[];
}

interface ShellApi extends ShellInfo {
  allowed: (f: Feature) => boolean;
  ask: (f: Feature) => void;
}

const Ctx = createContext<ShellApi | null>(null);
export function useShell(): ShellApi {
  const v = useContext(Ctx);
  if (!v) throw new Error("useShell outside the app shell");
  return v;
}

const WHY: Record<Feature, { title: string; body: string }> = {
  "period:90d": { title: "See the last 90 days", body: "Longer views show whether a good week was a trend or a blip." },
  "period:12m": { title: "See the whole year", body: "Twelve months of profit, so you can compare seasons and plan the next one." },
  channels: { title: "See which ads pay for themselves", body: "Profit by channel subtracts product costs, shipping, fees and spend from the sales each channel brought in." },
  export: { title: "Download your P&L", body: "A tidy CSV for your accountant or your own spreadsheet." },
  "pl:12": { title: "See 12 months of P&L", body: "Every month side by side, so you can spot the month costs crept up." },
  planner: { title: "Plan next month before you spend it", body: "Try a bigger ad budget, a price change or a new supplier price, and see what you'd keep." },
};

export function openTop(url: string) {
  // Shopify's plan page lives in the admin itself, outside the app frame.
  window.open(url, "_top");
}

export function ShellProvider({ info, children }: { info: ShellInfo; children: ReactNode }) {
  const [asking, setAsking] = useState<Feature | null>(null);
  const allowed = useCallback((f: Feature) => info.can.includes(f), [info.can]);
  const ask = useCallback((f: Feature) => setAsking(f), []);
  return (
    <Ctx.Provider value={{ ...info, allowed, ask }}>
      {children}
      {asking && <UpgradeSheet feature={asking} onClose={() => setAsking(null)} />}
    </Ctx.Provider>
  );
}

export function UpgradeSheet({ feature, onClose }: { feature: Feature; onClose: () => void }) {
  const shell = useShell();
  const plan = planFor(feature);
  const why = WHY[feature];
  const [yearly, setYearly] = useState(false);
  useEscape(onClose, true);
  return (
    <div className="sheet-backdrop" onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="upgrade-title">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
          <h2 id="upgrade-title">{why.title}</h2>
          <button className="notice close" style={{ border: 0, background: "none" }} onClick={onClose} aria-label="Close">
            <Close />
          </button>
        </div>
        <p className="muted" style={{ margin: 0 }}>{why.body}</p>
        <div>
          <div className="price">
            ${yearly ? Math.round(plan.yearly / 12) : plan.monthly}
            <small>a month, {plan.name}</small>
          </div>
          <p className="fine" style={{ marginTop: 8 }}>
            {yearly ? `$${plan.yearly} billed once a year. ` : ""}
            Billed through your Shopify invoice. Change or cancel any time from Shopify.
          </p>
        </div>
        <div className="seg" role="group" aria-label="Billing cycle">
          <button type="button" aria-pressed={!yearly} onClick={() => setYearly(false)}>Monthly</button>
          <button type="button" aria-pressed={yearly} onClick={() => setYearly(true)}>Yearly, 2 months free</button>
        </div>
        <ul className="ticks">
          {plan.features.map((f) => (
            <li key={f}><Tick />{f}</li>
          ))}
        </ul>
        <div className="sheet-foot">
          <UpgradeButton plan={plan.id} label={`Choose ${plan.name}`} />
          <button className="btn btn-quiet" onClick={onClose}>Not now</button>
        </div>
      </div>
    </div>
  );
}

export function UpgradeButton({ plan, label, quiet = false }: { plan: PlanId; label: string; quiet?: boolean }) {
  const shell = useShell();
  const cls = `btn ${quiet ? "btn-quiet" : "btn-keep"}`;
  if (shell.demo) {
    return (
      <Form method="post" action="/app/plan" reloadDocument={false} style={{ display: "contents" }}>
        <input type="hidden" name="intent" value="demo-plan" />
        <input type="hidden" name="plan" value={plan} />
        <button className={cls} type="submit">{label}</button>
      </Form>
    );
  }
  return (
    <button className={cls} type="button" onClick={() => shell.upgradeUrl && openTop(shell.upgradeUrl)}>
      {label}
    </button>
  );
}

const NAV = [
  { to: "/app", label: "Overview", end: true },
  { to: "/app/costs", label: "Costs" },
  { to: "/app/ads", label: "Ad spend" },
  { to: "/app/reports", label: "Reports" },
  { to: "/app/plan", label: "Plan" },
];

export function navLinks() {
  return NAV;
}

/** Only shown outside Shopify (the demo). Inside the admin, Shopify draws the menu. */
export function DemoBar() {
  return (
    <header className="demo-bar">
      <div className="demo-bar-inner">
        <a className="brand" href="/app"><Mark />Takehome</a>
        <nav className="demo-nav" aria-label="Main">
          {NAV.map((n) => (
            <NavLink key={n.to} to={n.to} end={n.end}>{n.label}</NavLink>
          ))}
        </nav>
        <span className="demo-tag">Demo store: Fernwood Coffee Co.</span>
      </div>
    </header>
  );
}

export { PLANS };
