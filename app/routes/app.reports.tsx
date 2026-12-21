import { useMemo, useState } from "react";
import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { useLoaderData } from "react-router";
import { useShell } from "../components/shell";
import { Lock } from "../components/ui";
import { formatMonth } from "../lib/dates";
import { money, percent, signedPercent } from "../lib/format";
import { projectMonth } from "../lib/profit";
import { getContext } from "../services/context.server";
import { last30, plRows } from "../services/reports.server";

export const meta: MetaFunction = () => [{ title: "Reports - Takehome" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  const full = ctx.ent.can("pl:12");
  const rows = await plRows(ctx, full ? 12 : 2);
  const base = ctx.ent.can("planner") ? await last30(ctx) : null;
  return { rows, full, base };
};

const LINES: [keyof ReturnType<typeof useLoaderData<typeof loader>>["rows"][number], string, boolean][] = [
  ["revenue", "Sales", false],
  ["cogs", "Product costs", true],
  ["shipping", "Shipping", true],
  ["fees", "Payment fees", true],
  ["adSpend", "Ads", true],
  ["fixed", "Monthly costs", true],
];

export default function Reports() {
  const { rows, full, base } = useLoaderData<typeof loader>();
  const shell = useShell();
  const cur = shell.currency;
  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Reports</h1>
          <p className="page-lede">Your profit and loss by month, written the way an accountant would want it.</p>
        </div>
        {shell.allowed("export") ? (
          <a className="btn btn-quiet" href="/app/export" download>Download CSV</a>
        ) : (
          <button className="btn btn-quiet" onClick={() => shell.ask("export")}>Download CSV <Lock /></button>
        )}
      </div>
      <div className="stack">
        <section className="panel">
          <div className="panel-head">
            <h2 className="panel-title">Profit and loss</h2>
            <span className="panel-note">This month runs to today</span>
          </div>
          <div className="scroll-x">
            <table className="rows pl">
              <thead>
                <tr>
                  <th />
                  {rows.map((r) => <th key={r.month} className="num">{formatMonth(r.month, false)}</th>)}
                </tr>
              </thead>
              <tbody>
                {LINES.map(([k, label, cost]) => (
                  <tr key={k} className={cost ? "sub" : undefined}>
                    <td style={{ whiteSpace: "nowrap" }}>{cost ? `Less ${label.toLowerCase()}` : label}</td>
                    {rows.map((r) => <td key={r.month} className="num">{money(r[k] as number, cur, { cents: false })}</td>)}
                  </tr>
                ))}
                <tr>
                  <td><b>Profit</b></td>
                  {rows.map((r) => <td key={r.month} className={`num ${r.profit >= 0 ? "pos" : "neg"}`}>{money(r.profit, cur, { cents: false })}</td>)}
                </tr>
                <tr className="sub">
                  <td>Margin</td>
                  {rows.map((r) => <td key={r.month} className="num">{percent(r.margin)}</td>)}
                </tr>
              </tbody>
            </table>
          </div>
          {!full && (
            <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              <p className="muted small" style={{ margin: 0, flex: 1, minWidth: 200 }}>Free shows this month and last. Pro lays out the last 12, side by side.</p>
              <button className="btn btn-sm btn-quiet" onClick={() => shell.ask("pl:12")}>See 12 months</button>
            </div>
          )}
        </section>

        {base ? <Planner base={base} /> : (
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">What if</h2></div>
            <p className="muted" style={{ marginTop: 0 }}>Try a bigger ad budget, a price change or a cheaper supplier, and see what next month would leave you with, based on your own last 30 days.</p>
            <button className="btn btn-quiet" onClick={() => shell.ask("planner")}>Try the planner <Lock /></button>
          </section>
        )}
      </div>
    </main>
  );
}

function Slider({ label, value, onChange, min, max, step = 5 }: { label: string; value: number; onChange: (v: number) => void; min: number; max: number; step?: number }) {
  const id = label.replace(/\s+/g, "-").toLowerCase();
  return (
    <div className="slider">
      <div className="slider-top">
        <label htmlFor={id}>{label}</label>
        <b>{value === 0 ? "No change" : signedPercent(value / 100)}</b>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(Number(e.target.value))} />
    </div>
  );
}

function Planner({ base }: { base: NonNullable<ReturnType<typeof useLoaderData<typeof loader>>["base"]> }) {
  const shell = useShell();
  const cur = shell.currency;
  const [ads, setAds] = useState(0);
  const [price, setPrice] = useState(0);
  const [cost, setCost] = useState(0);
  const r = useMemo(() => projectMonth(base as never, { adSpendChange: ads / 100, priceChange: price / 100, costChange: cost / 100 }), [base, ads, price, cost]);
  const diff = r.projected.profit - r.base.profit;
  return (
    <section className="panel">
      <div className="panel-head">
        <h2 className="panel-title">What if</h2>
        <button className="btn-link small" onClick={() => { setAds(0); setPrice(0); setCost(0); }}>Reset</button>
      </div>
      <div className="split">
        <div className="stack" style={{ gap: 22 }}>
          <Slider label="Ad spend" value={ads} onChange={setAds} min={-80} max={200} step={10} />
          <Slider label="Prices" value={price} onChange={setPrice} min={-30} max={30} />
          <Slider label="Product costs" value={cost} onChange={setCost} min={-30} max={30} />
        </div>
        <div className="stack" style={{ gap: 12 }}>
          <div className="compare">
            <div className="box">
              <div className="small muted">A month like the last 30 days</div>
              <div className="v">{money(r.base.profit, cur, { cents: false })}</div>
              <div className="small faint">{money(r.base.revenue, cur, { cents: false })} in sales</div>
            </div>
            <div className="box next">
              <div className="small muted">With these changes</div>
              <div className="v" style={{ color: r.projected.profit >= 0 ? "var(--keep-deep)" : "var(--loss)" }}>{money(r.projected.profit, cur, { cents: false })}</div>
              <div className="small faint">{money(r.projected.revenue, cur, { cents: false })} in sales</div>
            </div>
          </div>
          <p className="small" style={{ margin: 0 }}>
            {Math.abs(diff) < 1 ? "Move a slider to compare." : `About ${money(Math.abs(diff), cur, { cents: false })} ${diff > 0 ? "more" : "less"} profit a month.`}
          </p>
          <ul className="fine" style={{ paddingLeft: 18, margin: 0 }}>
            {r.assumptions.map((a) => <li key={a}>{a}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}
