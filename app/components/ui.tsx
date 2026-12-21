import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { change, money, moneyParts, percent, signedPercent } from "../lib/format";
import { formatDay } from "../lib/dates";
import type { DayPoint, Totals } from "../lib/profit";

/* Icons: drawn for Takehome, 1.6px strokes. */
export function Lock({ className = "lock" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <rect x="3.2" y="7" width="9.6" height="6.6" rx="1.8" stroke="currentColor" strokeWidth="1.6" />
      <path d="M5.4 7V5.3a2.6 2.6 0 0 1 5.2 0V7" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
export function Tick({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="M3 8.4 6.4 11.6 13 4.6" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
export function Close() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
      <path d="m4 4 8 8M12 4l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}
export function Info() {
  return (
    <svg className="glyph" viewBox="0 0 20 20" fill="none" aria-hidden="true">
      <circle cx="10" cy="10" r="7.4" stroke="currentColor" strokeWidth="1.6" />
      <path d="M10 9v4.4" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <circle cx="10" cy="6.4" r="1" fill="currentColor" />
    </svg>
  );
}
export function Mark({ size = 22 }: { size?: number }) {
  // The Takehome mark: a coin with the kept share cut out of it.
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="10" fill="#17201d" />
      <path d="M12 2a10 10 0 0 1 9.5 13.1L12 12Z" fill="#0f6e59" />
      <circle cx="12" cy="12" r="3.1" fill="#edf1ef" />
    </svg>
  );
}

export function Figure({ amount, currency }: { amount: number; currency: string }) {
  const p = moneyParts(amount, currency);
  return (
    <p className={`kept${amount < 0 ? " is-loss" : ""}`} aria-label={money(amount, currency, { cents: true })}>
      {p.sign}
      <span className="cur">{p.symbol}</span>
      {p.whole}
      <span className="cents">.{p.cents}</span>
    </p>
  );
}

export function Delta({ now, before, invert = false }: { now: number; before: number; invert?: boolean }) {
  const c = change(now, before);
  if (c == null || Math.abs(c) < 0.005) return <span className="faint">about the same as the period before</span>;
  const good = invert ? c < 0 : c > 0;
  return (
    <span>
      <span className={`delta ${good ? "up" : "down"}`}>{signedPercent(c)}</span> on the period before
    </span>
  );
}

const PARTS: { key: keyof Totals; cls: string; label: string; color: string }[] = [
  { key: "cogs", cls: "seg-goods", label: "Product costs", color: "var(--c-goods)" },
  { key: "shipping", cls: "seg-ship", label: "Shipping", color: "var(--c-ship)" },
  { key: "fees", cls: "seg-fees", label: "Payment fees", color: "var(--c-fees)" },
  { key: "adSpend", cls: "seg-ads", label: "Ads", color: "var(--c-ads)" },
  { key: "fixed", cls: "seg-fixed", label: "Monthly costs", color: "var(--c-fixed)" },
];

/** Where each dollar of sales went: the costs, then what's left. */
export function Ribbon({ totals, currency, animate = true }: { totals: Totals; currency: string; animate?: boolean }) {
  const revenue = Math.max(0, totals.revenue);
  const costs = PARTS.map((p) => ({ ...p, value: Math.max(0, totals[p.key] as number) }));
  const spent = costs.reduce((a, c) => a + c.value, 0);
  const base = Math.max(revenue, spent, 1);
  const profit = totals.profit;
  const segments = [
    ...costs.filter((c) => c.value > 0).map((c) => ({ cls: c.cls, w: c.value / base, title: `${c.label}: ${money(c.value, currency)}` })),
    ...(profit > 0 ? [{ cls: "seg-profit", w: profit / base, title: `Kept: ${money(profit, currency)}` }] : []),
  ];
  const share = (v: number) => (revenue > 0 ? percent(v / revenue, 0) : "–");
  return (
    <div className="ribbon-wrap">
      <div className={`ribbon${animate ? " animate" : ""}`} role="img" aria-label={`Of ${money(revenue, currency)} in sales: ${segments.map((s) => s.title).join(", ")}`}>
        {segments.map((s) => (
          <span key={s.cls} className={s.cls} style={{ flexGrow: s.w, flexBasis: 0 }} title={s.title} />
        ))}
      </div>
      <ul className="legend">
        {costs.map((c) => (
          <li key={c.key}>
            <span className="name"><i className="dot" style={{ background: c.color }} />{c.label}</span>
            <span className="amt">{money(c.value, currency, { cents: false })}</span>
            <span className="pct">{share(c.value)} of sales</span>
          </li>
        ))}
        <li className="is-profit">
          <span className="name"><i className="dot" style={{ background: profit >= 0 ? "var(--keep)" : "var(--loss)" }} />{profit >= 0 ? "Kept" : "Lost"}</span>
          <span className="amt" style={profit < 0 ? { color: "var(--loss)" } : undefined}>{money(Math.abs(profit), currency, { cents: false })}</span>
          <span className="pct">{share(Math.abs(profit))} of sales</span>
        </li>
      </ul>
    </div>
  );
}

function niceStep(max: number) {
  const raw = max / 3;
  const pow = Math.pow(10, Math.floor(Math.log10(Math.max(raw, 1))));
  const n = raw / pow;
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * pow;
}

/** Daily (or weekly, for long periods) profit as quiet bars. */
export function ProfitChart({ days, currency }: { days: DayPoint[]; currency: string }) {
  const points = useMemo(() => {
    if (days.length <= 100) return days.map((d) => ({ ...d, label: formatDay(d.day), end: d.day }));
    const weeks: (DayPoint & { label: string; end: string })[] = [];
    for (let i = 0; i < days.length; i += 7) {
      const chunk = days.slice(i, i + 7);
      weeks.push({
        day: chunk[0].day,
        end: chunk[chunk.length - 1].day,
        label: `Week of ${formatDay(chunk[0].day)}`,
        revenue: chunk.reduce((a, d) => a + d.revenue, 0),
        profit: chunk.reduce((a, d) => a + d.profit, 0),
        adSpend: chunk.reduce((a, d) => a + d.adSpend, 0),
        orders: chunk.reduce((a, d) => a + d.orders, 0),
      });
    }
    return weeks;
  }, [days]);
  const [on, setOn] = useState<number | null>(null);
  const box = useRef<HTMLDivElement>(null);
  const [W, setW] = useState(1000);
  useEffect(() => {
    const el = box.current;
    if (!el || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(260, Math.round(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const H = W < 560 ? 180 : 220, padL = 46, padB = 26, padT = 10;
  const max = Math.max(1, ...points.map((p) => p.profit));
  const min = Math.min(0, ...points.map((p) => p.profit));
  const step = niceStep(max - min);
  const top = Math.ceil(max / step) * step;
  const bottom = Math.floor(min / step) * step;
  const y = (v: number) => padT + ((top - v) / (top - bottom || 1)) * (H - padT - padB);
  const bw = (W - padL) / points.length;
  const ticks: number[] = [];
  for (let v = bottom; v <= top + 0.001; v += step) ticks.push(v);
  const labelEvery = Math.ceil(points.length / (W < 560 ? 3 : 6));
  const hovered = on != null ? points[on] : null;
  return (
    <div className="chart" ref={box} onMouseLeave={() => setOn(null)}>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Profit by day">
        {ticks.map((t) => (
          <g key={t}>
            <line className={t === 0 ? "zero" : "grid"} x1={padL} x2={W} y1={y(t)} y2={y(t)} />
            <text className="tick" x={padL - 8} y={y(t) + 4} textAnchor="end">{money(t, currency, { compact: true, cents: false })}</text>
          </g>
        ))}
        {points.map((p, i) => {
          const h = Math.abs(y(p.profit) - y(0));
          const x = padL + i * bw + bw * 0.18;
          return (
            <g key={p.day}>
              <rect
                className={`bar${p.profit < 0 ? " neg" : ""}${on === i ? " on" : ""}`}
                x={x}
                y={p.profit >= 0 ? y(p.profit) : y(0)}
                width={Math.max(1, bw * 0.64)}
                height={Math.max(h, p.profit === 0 ? 0 : 1)}
                rx={Math.min(3, bw * 0.2)}
              />
              <rect x={padL + i * bw} y={0} width={bw} height={H - padB} fill="transparent" onMouseEnter={() => setOn(i)} onFocus={() => setOn(i)} tabIndex={-1} />
              {i % labelEvery === 0 && (
                <text className="tick" x={padL + i * bw + bw / 2} y={H - 6} textAnchor="middle">{formatDay(p.day)}</text>
              )}
            </g>
          );
        })}
      </svg>
      {hovered && (
        <div className="tip" style={{ left: `${((padL + (on! + 0.5) * bw) / W) * 100}%`, top: `${(Math.min(y(hovered.profit), y(0)) / H) * 100}%` }}>
          <b>{hovered.label}</b>
          <br />
          {hovered.profit >= 0 ? "Kept" : "Lost"} {money(Math.abs(hovered.profit), currency)} <span>of {money(hovered.revenue, currency)}</span>
        </div>
      )}
    </div>
  );
}

/* A quiet in-app toast for demo mode; inside Shopify the admin's toast is used. */
const ToastCtx = createContext<(msg: string) => void>(() => {});
export function ToastProvider({ children }: { children: ReactNode }) {
  const [msg, setMsg] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>();
  const show = useCallback((m: string) => {
    const shopify = (globalThis as any).shopify;
    if (shopify?.toast?.show) {
      shopify.toast.show(m);
      return;
    }
    setMsg(m);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setMsg(null), 2600);
  }, []);
  return (
    <ToastCtx.Provider value={show}>
      {children}
      {msg && <div className="toast" role="status">{msg}</div>}
    </ToastCtx.Provider>
  );
}
export const useToast = () => useContext(ToastCtx);

export function useEscape(onClose: () => void, active: boolean) {
  useEffect(() => {
    if (!active) return;
    const h = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [active, onClose]);
}
