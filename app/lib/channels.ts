// Turns Shopify's last-click visit data into one of a small set of channels.

export type ChannelId =
  | "meta"
  | "google"
  | "tiktok"
  | "pinterest"
  | "snapchat"
  | "email"
  | "search"
  | "social"
  | "referral"
  | "direct";

export const CHANNELS: Record<ChannelId, { label: string; paid: boolean }> = {
  meta: { label: "Meta", paid: true },
  google: { label: "Google Ads", paid: true },
  tiktok: { label: "TikTok", paid: true },
  pinterest: { label: "Pinterest", paid: true },
  snapchat: { label: "Snapchat", paid: true },
  email: { label: "Email and SMS", paid: false },
  search: { label: "Organic search", paid: false },
  social: { label: "Organic social", paid: false },
  referral: { label: "Other websites", paid: false },
  direct: { label: "Direct", paid: false },
};

/** Channels that ad spend can be entered for. */
export const SPEND_CHANNELS: ChannelId[] = [
  "meta",
  "google",
  "tiktok",
  "pinterest",
  "snapchat",
];

export function isChannelId(value: string): value is ChannelId {
  return Object.prototype.hasOwnProperty.call(CHANNELS, value);
}

export interface VisitLike {
  source?: string | null;
  referrerUrl?: string | null;
  landingPage?: string | null;
  utmParameters?: {
    source?: string | null;
    medium?: string | null;
    campaign?: string | null;
  } | null;
}

const PAID_MEDIUMS = /^(cpc|ppc|paid|paid[_-]?social|paidsocial|paid[_-]?search|cpm|display|shopping|ads?|social[_-]?paid)$/;

function host(url?: string | null): string {
  if (!url) return "";
  try {
    return new URL(url).hostname.replace(/^www\./, "").toLowerCase();
  } catch {
    return "";
  }
}

export function classifyVisit(visit: VisitLike | null | undefined): ChannelId {
  if (!visit) return "direct";
  const utmSource = (visit.utmParameters?.source || "").toLowerCase().trim();
  const medium = (visit.utmParameters?.medium || "").toLowerCase().trim();
  const source = (visit.source || "").toLowerCase().trim();
  const ref = host(visit.referrerUrl);
  const landing = (visit.landingPage || "").toLowerCase();
  const all = `${utmSource} ${source} ${ref}`;

  if (/klaviyo|omnisend|mailchimp|attentive|postscript|\bemail\b|newsletter|\bsms\b/.test(all) || medium === "email" || medium === "sms") {
    return "email";
  }
  if (/fbclid/.test(landing) || /\b(facebook|fb|instagram|ig|meta|messenger)\b/.test(utmSource)) {
    return "meta";
  }
  if (/tiktok/.test(all) || /ttclid/.test(landing)) {
    return PAID_MEDIUMS.test(medium) || /ttclid/.test(landing) || utmSource.includes("tiktok") ? "tiktok" : "social";
  }
  if (/pinterest|pin\.it/.test(all)) {
    return PAID_MEDIUMS.test(medium) || utmSource.includes("pinterest") ? "pinterest" : "social";
  }
  if (/snapchat|\bsnap\b/.test(all)) return "snapchat";
  if (/gclid|gbraid|wbraid/.test(landing) || (/google|youtube/.test(all) && PAID_MEDIUMS.test(medium)) || utmSource === "google" && medium !== "organic") {
    return "google";
  }
  if (/facebook|instagram/.test(ref + " " + source)) {
    // A visit from Facebook or Instagram with no tags is most often an ad tap
    // in Meta's in-app browser, so it is counted with Meta.
    return "meta";
  }
  if (/google|bing|duckduckgo|yahoo|ecosia|baidu|yandex|search/.test(ref + " " + source)) {
    return "search";
  }
  if (/youtube|twitter|x\.com|t\.co|linkedin|reddit|threads/.test(ref + " " + source)) {
    return "social";
  }
  if (ref) return "referral";
  if (source && source !== "direct" && source !== "unknown") return "referral";
  return "direct";
}
