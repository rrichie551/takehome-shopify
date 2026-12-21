// A believable sample store used by demo mode and tests: a small coffee
// brand with 14 months of orders. Fully deterministic for a given "today".

export interface SampleVariant {
  id: string;
  title: string;
  sku: string;
  price: number;
  cost: number | null;
  productId: string;
  productTitle: string;
  image: string;
  weight: number;
}

export interface SampleOrder {
  id: string;
  name: string;
  processedAt: string;
  updatedAt: string;
  cancelledAt: string | null;
  test: boolean;
  subtotal: number;
  shipping: number;
  tax: number;
  discounts: number;
  refunded: number;
  fees: number | null;
  visit: { source: string; referrerUrl: string | null; landingPage: string; utm: { source: string; medium: string; campaign: string } | null } | null;
  lines: { variant: SampleVariant; quantity: number; currentQuantity: number; total: number }[];
}

function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const PRODUCTS: [string, string, [string, number, number | null][]][] = [
  ["Morning Ridge Blend", "beans", [["12 oz", 18, 6.2], ["2 lb", 38, 13.4]]],
  ["Ethiopia Guji Natural", "beans", [["12 oz", 22, 8.1], ["2 lb", 46, 17.2]]],
  ["Colombia Huila", "beans", [["12 oz", 20, 7.0], ["2 lb", 42, 15.1]]],
  ["Night Owl Decaf", "beans", [["12 oz", 19, 7.4]]],
  ["Espresso Forte", "beans", [["12 oz", 19, 6.6], ["2 lb", 40, 14.0]]],
  ["Cold Brew Packs", "beans", [["6 pack", 24, 8.9]]],
  ["Ceramic Pour-Over Dripper", "gear", [["Sand", 34, 11.5], ["Charcoal", 34, 11.5]]],
  ["Glass Carafe", "gear", [["600 ml", 29, 9.8]]],
  ["Burr Hand Grinder", "gear", [["Steel", 89, 36.0]]],
  ["Paper Filters", "gear", [["100 count", 9, 2.1]]],
  ["Stoneware Mug", "gear", [["Fog", 24, null], ["Moss", 24, null]]],
  ["Travel Tumbler", "gear", [["12 oz", 32, null]]],
  ["Coffee Subscription Box", "subscription", [["Monthly", 36, 14.5]]],
  ["Gift Card", "gift", [["$50", 50, null]]],
];

export const SAMPLE_SHOP = {
  name: "Fernwood Coffee Co.",
  myshopifyDomain: "fernwood-coffee.myshopify.com",
  currencyCode: "USD",
  ianaTimezone: "America/New_York",
};

export function sampleVariants(): SampleVariant[] {
  const out: SampleVariant[] = [];
  let p = 1000;
  let v = 50000;
  for (const [title, kind, variants] of PRODUCTS) {
    p++;
    for (const [vt, price, cost] of variants) {
      v++;
      const weight = kind === "beans" ? 5 : kind === "subscription" ? 2 : kind === "gift" ? 0.4 : 1.2;
      out.push({
        id: `gid://shopify/ProductVariant/${v}`,
        title: vt,
        sku: `FW-${title.split(" ").map((w) => w[0]).join("").toUpperCase()}-${vt.replace(/[^A-Za-z0-9]/g, "").toUpperCase()}`,
        price,
        cost,
        productId: `gid://shopify/Product/${p}`,
        productTitle: title,
        image: `/demo/products/${kind}.svg`,
        weight,
      });
    }
  }
  return out;
}

const VISITS: [number, SampleOrder["visit"]][] = [
  [0.34, { source: "Instagram", referrerUrl: "https://l.instagram.com/", landingPage: "https://fernwood.example/products/morning-ridge?fbclid=abc", utm: { source: "facebook", medium: "paid_social", campaign: "prospecting" } }],
  [0.18, { source: "Google", referrerUrl: "https://www.google.com/", landingPage: "https://fernwood.example/?gclid=xyz", utm: { source: "google", medium: "cpc", campaign: "brand" } }],
  [0.08, { source: "TikTok", referrerUrl: "https://www.tiktok.com/", landingPage: "https://fernwood.example/?ttclid=1", utm: { source: "tiktok", medium: "paid", campaign: "spark" } }],
  [0.03, { source: "Pinterest", referrerUrl: "https://www.pinterest.com/", landingPage: "https://fernwood.example/", utm: { source: "pinterest", medium: "cpc", campaign: "gifts" } }],
  [0.12, { source: "Klaviyo", referrerUrl: null, landingPage: "https://fernwood.example/", utm: { source: "klaviyo", medium: "email", campaign: "weekly" } }],
  [0.11, { source: "Google", referrerUrl: "https://www.google.com/", landingPage: "https://fernwood.example/blogs/brew-guide", utm: null }],
  [0.02, { source: "Reddit", referrerUrl: "https://www.reddit.com/", landingPage: "https://fernwood.example/", utm: null }],
  [0.12, null],
];

function pickVisit(r: number): SampleOrder["visit"] {
  let acc = 0;
  for (const [w, v] of VISITS) {
    acc += w;
    if (r < acc) return v;
  }
  return null;
}

/** Orders from 420 days before today up to now. "today" is an ISO date. */
export function sampleOrders(todayIso: string, variants = sampleVariants()): SampleOrder[] {
  const rand = rng(424242);
  const end = Date.parse(todayIso + "T16:00:00Z");
  const days = 420;
  const out: SampleOrder[] = [];
  let n = 1000;
  const weights = variants.map((v) => v.weight);
  const totalW = weights.reduce((a, b) => a + b, 0);
  const pickVariant = () => {
    let r = rand() * totalW;
    for (let i = 0; i < variants.length; i++) {
      r -= weights[i];
      if (r <= 0) return variants[i];
    }
    return variants[0];
  };
  for (let d = days; d >= 0; d--) {
    const dayStart = end - d * 86400000 - 16 * 3600000 + 5 * 3600000; // midnight New York, roughly
    const date = new Date(dayStart);
    const dow = date.getUTCDay();
    const month = date.getUTCMonth();
    const growth = 0.75 + 0.5 * ((days - d) / days);
    const weekly = dow === 0 || dow === 6 ? 0.82 : dow === 1 ? 1.12 : 1;
    const season = month === 10 && date.getUTCDate() >= 24 ? 2.1 : month === 11 && date.getUTCDate() <= 20 ? 1.45 : month === 0 ? 0.85 : 1;
    const mean = 26 * growth * weekly * season;
    const count = Math.max(0, Math.round(mean + (rand() - 0.5) * mean * 0.5));
    const hoursSoFar = d === 0 ? Math.max(1, (end - dayStart) / 3600000) : 24;
    for (let i = 0; i < count; i++) {
      const at = dayStart + rand() * hoursSoFar * 3600000;
      if (at > end) continue;
      n++;
      const lineCount = rand() < 0.62 ? 1 : rand() < 0.75 ? 2 : 3;
      const lines: SampleOrder["lines"] = [];
      for (let k = 0; k < lineCount; k++) {
        const v = pickVariant();
        if (lines.some((l) => l.variant.id === v.id)) continue;
        const quantity = rand() < 0.8 ? 1 : 2;
        lines.push({ variant: v, quantity, currentQuantity: quantity, total: v.price * quantity });
      }
      let subtotal = lines.reduce((a, l) => a + l.total, 0);
      let discounts = 0;
      if (rand() < 0.22) {
        discounts = Math.round(subtotal * 0.15 * 100) / 100;
        const ratio = (subtotal - discounts) / subtotal;
        for (const l of lines) l.total = Math.round(l.total * ratio * 100) / 100;
        subtotal = lines.reduce((a, l) => a + l.total, 0);
      }
      const shipping = subtotal >= 50 ? 0 : 6.95;
      let refunded = 0;
      if (rand() < 0.025) {
        const l = lines[0];
        l.currentQuantity = 0;
        refunded = l.total;
        subtotal -= l.total;
      }
      const tax = Math.round(subtotal * 0.06 * 100) / 100;
      const cancelled = rand() < 0.006;
      const total = subtotal + shipping + tax;
      const shopifyPayments = rand() < 0.84;
      const iso = new Date(at).toISOString();
      out.push({
        id: `gid://shopify/Order/${5000000 + n}`,
        name: `#${n}`,
        processedAt: iso,
        updatedAt: iso,
        cancelledAt: cancelled ? iso : null,
        test: false,
        subtotal: Math.round(subtotal * 100) / 100,
        shipping,
        tax,
        discounts,
        refunded,
        fees: shopifyPayments ? Math.round((total * 0.029 + 0.3) * 100) / 100 : null,
        visit: pickVisit(rand()),
        lines,
      });
    }
  }
  return out;
}

/** Daily ad spend that roughly matches the sample orders. */
export function sampleAdSpend(todayIso: string, days = 420): { day: string; channel: "meta" | "google" | "tiktok" | "pinterest"; amount: number }[] {
  const rand = rng(99);
  const out: { day: string; channel: "meta" | "google" | "tiktok" | "pinterest"; amount: number }[] = [];
  const base = Date.parse(todayIso + "T12:00:00Z");
  for (let d = days; d >= 0; d--) {
    const day = new Date(base - d * 86400000).toISOString().slice(0, 10);
    const growth = 0.75 + 0.5 * ((days - d) / days);
    const m = new Date(base - d * 86400000);
    const peak = m.getUTCMonth() === 10 && m.getUTCDate() >= 24 ? 1.8 : 1;
    out.push({ day, channel: "meta", amount: Math.round((118 + rand() * 40) * growth * peak * 100) / 100 });
    out.push({ day, channel: "google", amount: Math.round((52 + rand() * 18) * growth * peak * 100) / 100 });
    out.push({ day, channel: "tiktok", amount: Math.round((44 + rand() * 30) * growth * 100) / 100 });
    if (d % 2 === 0) out.push({ day, channel: "pinterest", amount: Math.round((12 + rand() * 8) * 100) / 100 });
  }
  return out;
}
