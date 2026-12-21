import { addDays, type PeriodId } from "./dates";

export type PlanId = "free" | "pro" | "growth";

export const PREVIEW_DAYS = 14;
export const PRO_ORDER_LIMIT = 1500;

export interface PlanInfo {
  id: PlanId;
  name: string;
  monthly: number;
  yearly: number;
  blurb: string;
  features: string[];
}

export const PLANS: PlanInfo[] = [
  {
    id: "free",
    name: "Free",
    monthly: 0,
    yearly: 0,
    blurb: "Your real profit for the last month.",
    features: [
      "Profit for the last 7 and 30 days",
      "Product costs, shipping, fees and monthly costs",
      "Ad spend entry and CSV import",
      "This month and last month as a P&L",
    ],
  },
  {
    id: "pro",
    name: "Pro",
    monthly: 29,
    yearly: 290,
    blurb: "See which ads pay for themselves.",
    features: [
      "Everything in Free",
      "90-day and 12-month views",
      "Profit by ad channel",
      "12-month P&L and CSV export",
      "Up to 1,500 orders a month",
    ],
  },
  {
    id: "growth",
    name: "Growth",
    monthly: 79,
    yearly: 790,
    blurb: "Plan the next month before you spend it.",
    features: [
      "Everything in Pro",
      "Unlimited orders",
      "What if planner for ad spend, prices and costs",
    ],
  },
];

export type Feature = "period:90d" | "period:12m" | "channels" | "export" | "pl:12" | "planner";

const ACCESS: Record<PlanId, Feature[]> = {
  free: [],
  pro: ["period:90d", "period:12m", "channels", "export", "pl:12"],
  growth: ["period:90d", "period:12m", "channels", "export", "pl:12", "planner"],
};

export interface Entitlements {
  /** The plan paid for through Shopify. */
  billed: PlanId;
  /** The plan whose features are open right now. */
  effective: PlanId;
  inPreview: boolean;
  previewEndsOn: string | null;
  previewDaysLeft: number;
  can: (f: Feature) => boolean;
}

export function entitlements(billed: PlanId, previewEndsAt: Date | null, now = new Date()): Entitlements {
  const inPreview = billed === "free" && !!previewEndsAt && previewEndsAt.getTime() > now.getTime();
  const effective: PlanId = inPreview ? "growth" : billed;
  const daysLeft = inPreview ? Math.max(1, Math.ceil((previewEndsAt!.getTime() - now.getTime()) / 86400000)) : 0;
  return {
    billed,
    effective,
    inPreview,
    previewEndsOn: previewEndsAt ? previewEndsAt.toISOString().slice(0, 10) : null,
    previewDaysLeft: daysLeft,
    can: (f) => ACCESS[effective].includes(f),
  };
}

export function periodFeature(p: PeriodId): Feature | null {
  if (p === "90d") return "period:90d";
  if (p === "12m") return "period:12m";
  return null;
}

/** Which plan unlocks a feature, for upgrade copy. */
export function planFor(f: Feature): PlanInfo {
  return f === "planner" ? PLANS[2] : PLANS[1];
}

/** Map a Shopify subscription name to a plan. */
export function planFromSubscriptionNames(names: string[]): PlanId {
  const lower = names.map((n) => n.toLowerCase());
  if (lower.some((n) => n.includes("growth"))) return "growth";
  if (lower.some((n) => n.includes("pro"))) return "pro";
  return "free";
}

export function previewEnd(from: Date): Date {
  return new Date(from.getTime() + PREVIEW_DAYS * 86400000);
}

export function previewEndDay(fromDay: string): string {
  return addDays(fromDay, PREVIEW_DAYS);
}
