import type { ActionFunctionArgs, HeadersFunction, LoaderFunctionArgs, MetaFunction } from "react-router";
import { useEffect } from "react";
import { Form, Link, useLoaderData, useSearchParams } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import prisma from "../db.server";
import { useShell } from "../components/shell";
import { SyncScreen } from "../components/sync-screen";
import { Close, Delta, Figure, Info, Lock, ProfitChart, Ribbon } from "../components/ui";
import { CHANNELS } from "../lib/channels";
import { formatDay, isPeriodId, PERIODS, periodRange, type PeriodId } from "../lib/dates";
import { count, money, percent } from "../lib/format";
import { periodFeature, PRO_ORDER_LIMIT } from "../lib/plans";
import { summarize } from "../lib/profit";
import { getContext } from "../services/context.server";
import { costCoverage, loadAdSpend, loadCosts, loadFacts, loadFixedCosts, settingsOf } from "../services/store.server";
import { advanceSync, syncRecent } from "../services/sync.server";

export const meta: MetaFunction = () => [{ title: "Overview · Takehome" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  if (ctx.row.syncStatus !== "ready") {
    const progress = await advanceSync(ctx.admin, ctx.row);
    if (progress.status !== "ready") return { kind: "sync" as const, progress };
  } else {
    await syncRecent(ctx.admin, ctx.row).catch((e) => console.error("Recent sync failed", e));
  }

  const url = new URL(request.url);
  const asked = url.searchParams.get("period");
  let period: PeriodId = isPeriodId(asked) ? asked : "30d";
  const feature = periodFeature(period);
  if (feature && !ctx.ent.can(feature)) period = "30d";

  const { current, previous } = periodRange(period, ctx.today);
  const [facts, costs, ads, fixed, coverage] = await Promise.all([
    loadFacts(ctx.shop, previous.start, current.end),
    loadCosts(ctx.shop),
    loadAdSpend(ctx.shop, previous.start, current.end),
    loadFixedCosts(ctx.shop),
    costCoverage(ctx.shop),
  ]);
  const settings = settingsOf(ctx.row);
  const now = summarize({ orders: facts, costs, settings, adSpend: ads, fixedCosts: fixed, range: current });
  const before = summarize({ orders: facts, costs, settings, adSpend: ads, fixedCosts: fixed, range: previous });

  const monthOrders = period === "30d" ? now.totals.orders : null;
  const showPreviewEnded = !ctx.ent.inPreview && ctx.ent.billed === "free" && !ctx.row.previewNoticeSeen;

  return {
    kind: "overview" as const,
    period,
    shopName: ctx.row.name,
    now: { ...now, products: now.products.slice(0, 6) },
    before: before.totals,
    coverage,
    hasAdSpend: ads.length > 0,
    hasFixed: fixed.length > 0,
    updatedAt: ctx.row.lastSyncAt
      ? ctx.row.lastSyncAt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone: ctx.row.timezone })
      : null,
    overLimit: ctx.ent.billed === "pro" && monthOrders != null && monthOrders > PRO_ORDER_LIMIT,
    showPreviewEnded,
    // Ask for a review only after real use: two weeks in, every product costed, money kept.
    askReview: !ctx.demo && Date.now() - ctx.row.installedAt.getTime() > 14 * 86400000 && coverage.missing === 0 && now.totals.profit > 0,
  };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  const form = await request.formData();
  if (form.get("intent") === "dismiss-preview" && !ctx.demo) {
    await prisma.shop.update({ where: { shop: ctx.shop }, data: { previewNoticeSeen: true } });
  }
  return { ok: true };
};

/** The return on ad spend where ads stop costing money (before monthly costs). */
function breakEven(t: { revenue: number; cogs: number; shipping: number; fees: number }): number | null {
  const contribution = t.revenue - t.cogs - t.shipping - t.fees;
  if (t.revenue <= 0 || contribution <= 0) return null;
  return t.revenue / contribution;
}

export default function Overview() {
  const data = useLoaderData<typeof loader>();
  if (data.kind === "sync") return <div className="page"><SyncScreen initial={data.progress} /></div>;
  return <OverviewBody data={data} />;
}

type Data = Extract<Awaited<ReturnType<typeof loader>>, { kind: "overview" }>;

function OverviewBody({ data }: { data: Data }) {
  const shell = useShell();
  const [params] = useSearchParams();
  const cur = shell.currency;
  const t = data.now.totals;
  const periodLabel = PERIODS.find((p) => p.id === data.period)!.label.toLowerCase();
  const missingShare = data.coverage.total > 0 ? data.coverage.missing / data.coverage.total : 0;
  const empty = t.orders === 0;

  useEffect(() => {
    if (!data.askReview) return;
    const t = setTimeout(() => {
      // Shopify decides whether to show its review prompt and limits how often.
      (globalThis as any).shopify?.reviews?.request?.().catch?.(() => {});
    }, 4000);
    return () => clearTimeout(t);
  }, [data.askReview]);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">{data.shopName || "Your store"}</h1>
          {shell.inPreview ? (
            <p className="page-lede small">
              Every feature is open for {shell.previewDaysLeft} more {shell.previewDaysLeft === 1 ? "day" : "days"}, free.{" "}
              <Link to="/app/plan" className="btn-link">See plans</Link>
            </p>
          ) : null}
        </div>
        <nav className="seg" aria-label="Period">
          {PERIODS.map((p) => {
            const f = periodFeature(p.id);
            const locked = f && !shell.allowed(f);
            if (locked) {
              return (
                <button key={p.id} type="button" onClick={() => shell.ask(f!)} aria-label={`${p.label}, on Pro`}>
                  {p.label}
                  <Lock />
                </button>
              );
            }
            const next = new URLSearchParams(params);
            next.set("period", p.id);
            return (
              <Link key={p.id} to={`?${next}`} aria-current={p.id === data.period ? "true" : undefined} preventScrollReset>
                {p.label}
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="stack">
        {data.showPreviewEnded && !shell.demo && (
          <div className="notice">
            <Info />
            <p>Your 14 days of everything have ended, and Takehome now runs on the Free plan. Your costs and history are all still here.</p>
            <Link to="/app/plan" className="btn btn-sm btn-quiet">Compare plans</Link>
            <Form method="post">
              <input type="hidden" name="intent" value="dismiss-preview" />
              <button className="close" aria-label="Dismiss"><Close /></button>
            </Form>
          </div>
        )}

        {missingShare > 0 && (
          <div className="notice note">
            <Info />
            <p>
              {count(data.coverage.missing)} of {count(data.coverage.total)} products have no cost yet, so profit looks higher than it is.
            </p>
            <Link to="/app/costs?show=missing" className="btn btn-sm">Add costs</Link>
          </div>
        )}

        {data.overLimit && (
          <div className="notice">
            <Info />
            <p>You had more than {count(PRO_ORDER_LIMIT)} orders in the last 30 days, which is above Pro's limit. Everything keeps working; Growth covers stores your size.</p>
            <Link to="/app/plan" className="btn btn-sm btn-quiet">See Growth</Link>
          </div>
        )}

        <section className="panel statement" aria-labelledby="kept-label">
          {empty ? (
            <div className="empty">
              <h3>No orders in the last {periodLabel}</h3>
              <p>When orders come in, Takehome shows what you kept after every cost. Try a longer period, or check back after your next sale.</p>
            </div>
          ) : (
            <>
              <div className="hero-grid">
                <div>
                  <p id="kept-label" className="kept-label">{t.profit >= 0 ? "You kept" : "You lost"}, last {periodLabel}</p>
                  <Figure amount={t.profit} currency={cur} />
                  <p className="kept-sub">
                    from <strong>{money(t.revenue, cur, { cents: false })}</strong> in sales across {count(t.orders)} orders, a{" "}
                    <strong>{percent(t.margin)}</strong> margin. <Delta now={t.profit} before={data.before.profit} />.
                  </p>
                </div>
                <dl className="facts">
                  <div><dt>Kept per order</dt><dd>{money(t.orders ? t.profit / t.orders : 0, cur)}</dd></div>
                  <div><dt>Average order</dt><dd>{money(t.aov, cur)}</dd></div>
                  <div>
                    <dt title="Sales each $1 of ads must bring in to cover product costs, shipping and fees">Ads pay off above</dt>
                    <dd>{breakEven(t) ? `${breakEven(t)!.toFixed(2)}x return` : "No margin to spend"}</dd>
                  </div>
                </dl>
              </div>
              <Ribbon totals={t} currency={cur} />
            </>
          )}
        </section>

        {!empty && (
          <section className="panel" aria-labelledby="daily">
            <div className="panel-head">
              <h2 id="daily" className="panel-title">Profit by {data.now.days.length > 100 ? "week" : "day"}</h2>
              <span className="panel-note">
                {formatDay(data.now.range.start)} to {formatDay(data.now.range.end)}
              </span>
            </div>
            <ProfitChart days={data.now.days} currency={cur} />
          </section>
        )}

        {!empty && (
          <div className="split">
            <ChannelsPanel data={data} />
            <ProductsPanel data={data} />
          </div>
        )}

        {!empty && (!data.hasAdSpend || !data.hasFixed) && (
          <div className="notice">
            <Info />
            <p>
              {!data.hasAdSpend
                ? "Ad spend isn't included yet. Add a monthly amount or import a CSV from Meta, Google or TikTok to see true profit."
                : "Rent, staff and app bills aren't included yet. Add them once and Takehome spreads them across each month."}
            </p>
            <Link to={!data.hasAdSpend ? "/app/ads" : "/app/costs/monthly"} className="btn btn-sm btn-quiet">
              {!data.hasAdSpend ? "Add ad spend" : "Add monthly costs"}
            </Link>
          </div>
        )}

        {!empty && (
          <p className="faint small" style={{ margin: 0 }}>
            {t.estimatedFeeOrders > 0
              ? `Payment fees for ${count(t.estimatedFeeOrders)} orders paid outside Shopify Payments are estimated from your fee settings. `
              : ""}
            Orders are matched to channels by their last click, the way Shopify's own reports do it.
            {data.updatedAt ? ` Updated at ${data.updatedAt}, store time.` : ""}
          </p>
        )}
      </div>
    </main>
  );
}

function ChannelsPanel({ data }: { data: Data }) {
  const shell = useShell();
  const cur = shell.currency;
  const rows = data.now.channels.filter((c) => c.sales > 0 || c.spend > 0).slice(0, 8);
  const open = shell.allowed("channels");
  return (
    <section className="panel" aria-labelledby="channels">
      <div className="panel-head">
        <h2 id="channels" className="panel-title">Profit by channel</h2>
        <span className="panel-note">After product costs, shipping, fees and ads</span>
      </div>
      <div className="scroll-x">
        <table className="rows">
          <thead>
            <tr>
              <th>Channel</th>
              <th className="num hide-sm">Ad spend</th>
              <th className="num">Sales</th>
              <th className="num">{open ? "Kept" : ""}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.channel}>
                <td>
                  <div className="cell-main">
                    <div style={{ minWidth: 0 }}>
                      <div className="t">{r.label}</div>
                      <div className="s">
                        {count(r.orders)} orders
                        {open && r.profitPerAdDollar != null ? `, ${money(r.profitPerAdDollar, cur)} kept per ${money(1, cur, { cents: false })} of ads` : ""}
                      </div>
                    </div>
                  </div>
                </td>
                <td className="num hide-sm">{r.spend > 0 ? money(r.spend, cur, { cents: false }) : <span className="faint">–</span>}</td>
                <td className="num">{money(r.sales, cur, { cents: false })}</td>
                <td className={`num ${open ? (r.profit >= 0 ? "pos" : "neg") : ""}`}>
                  {open ? money(r.profit, cur, { cents: false }) : <Lock className="lock faint" />}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {!open && (
        <div style={{ marginTop: 16, display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
          <p className="muted small" style={{ margin: 0, flex: 1, minWidth: 200 }}>
            Pro shows what each channel left you after its costs, so you know which ads to keep.
          </p>
          <button className="btn btn-sm btn-quiet" onClick={() => shell.ask("channels")}>See profit by channel</button>
        </div>
      )}
      {rows.length === 0 && <p className="muted">No channel data yet.</p>}
      {open && rows.some((r) => r.paid && r.spend > 0 && r.profit < 0) && (
        <p className="small muted" style={{ margin: "14px 0 0" }}>
          {rows.filter((r) => r.paid && r.spend > 0 && r.profit < 0).map((r) => CHANNELS[r.channel].label).join(" and ")}{" "}
          cost more than {rows.filter((r) => r.paid && r.spend > 0 && r.profit < 0).length > 1 ? "they" : "it"} brought in over this period.
        </p>
      )}
    </section>
  );
}

function ProductsPanel({ data }: { data: Data }) {
  const shell = useShell();
  const cur = shell.currency;
  return (
    <section className="panel" aria-labelledby="products">
      <div className="panel-head">
        <h2 id="products" className="panel-title">Most profitable products</h2>
        <Link to="/app/costs" className="btn-link small">Edit costs</Link>
      </div>
      <table className="rows">
        <tbody>
          {data.now.products.map((p) => (
            <tr key={p.productId}>
              <td>
                <div className="cell-main">
                  {p.imageUrl ? <img className="thumb" src={p.imageUrl} alt="" loading="lazy" /> : <span className="thumb" />}
                  <div style={{ minWidth: 0 }}>
                    <div className="t">{p.title}</div>
                    <div className="s">
                      {count(p.units)} sold{p.missingCost ? ", cost missing" : `, ${percent(p.margin, 0)} margin`}
                    </div>
                  </div>
                </div>
              </td>
              <td className={`num ${p.profit >= 0 ? "pos" : "neg"}`}>{money(p.profit, cur, { cents: false })}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="faint small" style={{ margin: "12px 0 0" }}>Before ads and monthly costs.</p>
    </section>
  );
}

export const headers: HeadersFunction = (headersArgs) => boundary.headers(headersArgs);
