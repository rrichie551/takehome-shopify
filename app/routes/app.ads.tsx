import { useEffect, useRef } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs, MetaFunction } from "react-router";
import { useFetcher, useLoaderData } from "react-router";
import prisma from "../db.server";
import { useShell } from "../components/shell";
import { Close, useToast } from "../components/ui";
import { CHANNELS, isChannelId, SPEND_CHANNELS, type ChannelId } from "../lib/channels";
import { importSpendCsv, parseAmount } from "../lib/csv";
import { daysInMonth, formatMonth } from "../lib/dates";
import { count, money } from "../lib/format";
import { lastMonths } from "../lib/profit";
import { getContext } from "../services/context.server";

export const meta: MetaFunction = () => [{ title: "Ad spend - Takehome" }];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  const months = lastMonths(ctx.today, 12);
  const shown = months.slice(0, 3);
  const rows = await prisma.adSpend.groupBy({
    by: ["channel"],
    where: { shop: ctx.shop, day: { gte: `${months[11]}-01` } },
    _sum: { amount: true },
  });
  const byMonth = await Promise.all(
    shown.map(async (m) => {
      const g = await prisma.adSpend.groupBy({
        by: ["channel"],
        where: { shop: ctx.shop, day: { gte: `${m}-01`, lte: `${m}-31` } },
        _sum: { amount: true },
      });
      return { month: m, totals: Object.fromEntries(g.map((x) => [x.channel, x._sum.amount ?? 0])) as Record<string, number> };
    }),
  );
  const channels = SPEND_CHANNELS.filter((c) => rows.some((r) => r.channel === c) || c === "meta" || c === "google");
  return { months, byMonth, channels, any: rows.length > 0 };
};

async function upsertDays(shop: string, channel: ChannelId, days: { day: string; amount: number }[], source: string) {
  for (let i = 0; i < days.length; i += 200) {
    const part = days.slice(i, i + 200);
    await prisma.$transaction(
      part.map((d) =>
        prisma.adSpend.upsert({
          where: { shop_day_channel: { shop, day: d.day, channel } },
          create: { shop, day: d.day, channel, amount: d.amount, source },
          update: { amount: d.amount, source },
        }),
      ),
    );
  }
}

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  const f = await request.formData();
  const intent = String(f.get("intent"));
  const channel = String(f.get("channel"));
  if (!isChannelId(channel) || !CHANNELS[channel].paid) return { ok: false, message: "Choose an ad channel." };
  const label = CHANNELS[channel].label;

  if (intent === "monthly") {
    const month = String(f.get("month"));
    const amount = parseAmount(String(f.get("amount") ?? ""));
    if (!/^\d{4}-\d{2}$/.test(month)) return { ok: false, message: "Choose a month." };
    if (amount == null || amount < 0) return { ok: false, message: "Enter what you spent that month." };
    const n = daysInMonth(month);
    const perDay = Math.round((amount / n) * 100) / 100;
    const days = Array.from({ length: n }, (_, i) => ({ day: `${month}-${String(i + 1).padStart(2, "0")}`, amount: i === n - 1 ? Math.round((amount - perDay * (n - 1)) * 100) / 100 : perDay }));
    await upsertDays(ctx.shop, channel, days, "manual");
    return { ok: true, message: `Saved ${money(amount, ctx.row.currency)} of ${label} spend for ${formatMonth(month)}`, reset: true };
  }

  if (intent === "import") {
    const file = f.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a CSV file first." };
    if (file.size > 5_000_000) return { ok: false, message: "That file is over 5 MB. Export a shorter date range." };
    try {
      const parsed = importSpendCsv(await file.text());
      if (parsed.rows.length === 0) return { ok: false, message: "That file had no daily rows. Export your report broken down by day." };
      await upsertDays(ctx.shop, channel, parsed.rows, "csv");
      const total = parsed.rows.reduce((a, r) => a + r.amount, 0);
      return {
        ok: true,
        reset: true,
        message: `Imported ${count(parsed.rows.length)} days of ${label} spend, ${money(total, ctx.row.currency, { cents: false })} in all`,
      };
    } catch (e) {
      return { ok: false, message: (e as Error).message };
    }
  }

  if (intent === "clear") {
    const month = String(f.get("month"));
    await prisma.adSpend.deleteMany({ where: { shop: ctx.shop, channel, day: { gte: `${month}-01`, lte: `${month}-31` } } });
    return { ok: true, message: `Removed ${label} spend for ${formatMonth(month)}` };
  }
  return { ok: false, message: "Unknown action" };
};

function useResultToast(fetcher: ReturnType<typeof useFetcher<typeof action>>, form?: React.RefObject<HTMLFormElement>) {
  const toast = useToast();
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.message) {
      toast(fetcher.data.message);
      if ((fetcher.data as { reset?: boolean }).reset) form?.current?.reset();
    }
  }, [fetcher.state, fetcher.data, toast, form]);
}

export default function AdSpend() {
  const d = useLoaderData<typeof loader>();
  const shell = useShell();
  const cur = shell.currency;
  const monthly = useFetcher<typeof action>();
  const imp = useFetcher<typeof action>();
  const clear = useFetcher<typeof action>();
  const mRef = useRef<HTMLFormElement>(null);
  const iRef = useRef<HTMLFormElement>(null);
  useResultToast(monthly, mRef);
  useResultToast(imp, iRef);
  useResultToast(clear);

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <h1 className="page-title">Ad spend</h1>
          <p className="page-lede">Your ads are a cost like any other. Add what you spend and Takehome takes it out of profit, channel by channel.</p>
        </div>
      </div>
      <div className="stack">
        <section className="panel">
          <div className="panel-head"><h2 className="panel-title">Spend by month</h2></div>
          {!d.any ? (
            <div className="empty">
              <h3>No ad spend yet</h3>
              <p>Add a monthly amount below, or import a daily report from your ad account. Either takes a minute.</p>
            </div>
          ) : (
            <div className="scroll-x">
              <table className="rows">
                <thead>
                  <tr>
                    <th>Channel</th>
                    {d.byMonth.map((m) => <th key={m.month} className="num">{formatMonth(m.month, false)}</th>)}
                  </tr>
                </thead>
                <tbody>
                  {d.channels.map((c) => (
                    <tr key={c}>
                      <td><b style={{ fontWeight: 560 }}>{CHANNELS[c].label}</b></td>
                      {d.byMonth.map((m) => (
                        <td key={m.month} className="num">
                          {m.totals[c] ? (
                            <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                              {money(m.totals[c], cur, { cents: false })}
                              <clear.Form method="post">
                                <input type="hidden" name="intent" value="clear" />
                                <input type="hidden" name="channel" value={c} />
                                <input type="hidden" name="month" value={m.month} />
                                <button className="notice close rm" style={{ border: 0, background: "none", padding: 2 }} aria-label={`Remove ${CHANNELS[c].label} spend for ${formatMonth(m.month)}`}><Close /></button>
                              </clear.Form>
                            </span>
                          ) : (
                            <span className="faint">–</span>
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>

        <div className="split">
          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Add a monthly amount</h2></div>
            <p className="muted small" style={{ marginTop: 0 }}>The quickest way in. Takehome spreads it evenly across the month.</p>
            <monthly.Form method="post" ref={mRef} className="stack" style={{ gap: 12 }}>
              <input type="hidden" name="intent" value="monthly" />
              <div className="row-form">
                <label className="field" style={{ flex: "1 1 140px" }}>
                  <span>Channel</span>
                  <select className="select" name="channel" defaultValue="meta">
                    {SPEND_CHANNELS.map((c) => <option key={c} value={c}>{CHANNELS[c].label}</option>)}
                  </select>
                </label>
                <label className="field" style={{ flex: "1 1 140px" }}>
                  <span>Month</span>
                  <select className="select" name="month" defaultValue={d.months[0]}>
                    {d.months.map((m) => <option key={m} value={m}>{formatMonth(m)}</option>)}
                  </select>
                </label>
              </div>
              <div className="row-form">
                <label className="field" style={{ flex: "1 1 140px" }}>
                  <span>Amount spent</span>
                  <span className="input-money" style={{ display: "flex" }}>
                    <span className="pre">$</span>
                    <input className="input" name="amount" inputMode="decimal" placeholder="0.00" required />
                  </span>
                </label>
                <button className="btn" disabled={monthly.state !== "idle"}>Save spend</button>
              </div>
            </monthly.Form>
          </section>

          <section className="panel">
            <div className="panel-head"><h2 className="panel-title">Import a daily report</h2></div>
            <p className="muted small" style={{ marginTop: 0 }}>
              Export a report by day from Meta Ads Manager, Google Ads or TikTok Ads Manager as CSV. Takehome finds the date and spend columns itself.
            </p>
            <imp.Form method="post" encType="multipart/form-data" ref={iRef} className="stack" style={{ gap: 12 }}>
              <input type="hidden" name="intent" value="import" />
              <label className="field">
                <span>Channel</span>
                <select className="select" name="channel" defaultValue="meta">
                  {SPEND_CHANNELS.map((c) => <option key={c} value={c}>{CHANNELS[c].label}</option>)}
                </select>
              </label>
              <div className="row-form">
                <input className="input" type="file" name="file" accept=".csv,text/csv" aria-label="Ad spend CSV file" style={{ flex: "1 1 200px", paddingTop: 8 }} required />
                <button className="btn btn-quiet" disabled={imp.state !== "idle"}>{imp.state !== "idle" ? "Importing" : "Import"}</button>
              </div>
              <p className="fine">Days already in Takehome for that channel are replaced by the file's numbers.</p>
            </imp.Form>
          </section>
        </div>
      </div>
    </main>
  );
}
