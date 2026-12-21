const cache = new Map<string, Intl.NumberFormat>();

function nf(key: string, make: () => Intl.NumberFormat) {
  let f = cache.get(key);
  if (!f) { f = make(); cache.set(key, f); }
  return f;
}

export function money(amount: number, currency = "USD", opts: { cents?: boolean; compact?: boolean } = {}): string {
  const cents = opts.cents ?? Math.abs(amount) < 1000;
  if (opts.compact && Math.abs(amount) >= 10000) {
    return nf(`c:${currency}`, () => new Intl.NumberFormat("en-US", { style: "currency", currency, notation: "compact", maximumFractionDigits: 1 })).format(amount);
  }
  return nf(`${currency}:${cents}`, () =>
    new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: cents ? 2 : 0, maximumFractionDigits: cents ? 2 : 0 }),
  ).format(amount);
}

export function moneyParts(amount: number, currency = "USD"): { sign: string; symbol: string; whole: string; cents: string } {
  const parts = nf(`p:${currency}`, () => new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 })).formatToParts(Math.abs(amount));
  const symbol = parts.filter((p) => p.type === "currency").map((p) => p.value).join("");
  const whole = parts.filter((p) => p.type === "integer" || p.type === "group").map((p) => p.value).join("");
  const cents = parts.find((p) => p.type === "fraction")?.value ?? "00";
  return { sign: amount < 0 ? "−" : "", symbol, whole, cents };
}

export function percent(fraction: number, digits = 1): string {
  if (!Number.isFinite(fraction)) return "–";
  return `${(fraction * 100).toFixed(digits).replace(/\.0$/, "")}%`;
}

export function signedPercent(fraction: number): string {
  if (!Number.isFinite(fraction)) return "";
  const v = Math.round(fraction * 100);
  return `${v > 0 ? "+" : v < 0 ? "−" : ""}${Math.abs(v)}%`;
}

export function count(n: number): string {
  return nf("n", () => new Intl.NumberFormat("en-US")).format(n);
}

export function change(current: number, previous: number): number | null {
  if (!previous || !Number.isFinite(previous)) return null;
  return (current - previous) / Math.abs(previous);
}
