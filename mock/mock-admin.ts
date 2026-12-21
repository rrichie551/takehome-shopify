// A stand-in for Shopify's Admin GraphQL API. Queries run against the real
// 2026-10 schema (bundled from Shopify's AI toolkit), so a field that doesn't
// exist, or a missing required value, fails here just as it would on Shopify.
import fs from "node:fs";
import path from "node:path";
import zlib from "node:zlib";
import { fileURLToPath } from "node:url";
import { buildClientSchema, execute, parse, validate, type GraphQLSchema } from "graphql";
import { SAMPLE_SHOP, sampleOrders, sampleVariants, type SampleOrder, type SampleVariant } from "./sample-store";
import type { AdminLike } from "../app/services/admin-types";

let schemaCache: GraphQLSchema | null = null;
export function adminSchema(): GraphQLSchema {
  if (schemaCache) return schemaCache;
  const here = path.dirname(fileURLToPath(import.meta.url));
  const candidates = [path.join(here, "admin_2026-10.json.br"), path.join(process.cwd(), "mock", "admin_2026-10.json.br")];
  const file = candidates.find((f) => fs.existsSync(f));
  if (!file) throw new Error("Admin schema file is missing (mock/admin_2026-10.json.br).");
  const json = JSON.parse(zlib.brotliDecompressSync(fs.readFileSync(file)).toString("utf8"));
  schemaCache = buildClientSchema(json.data);
  return schemaCache;
}

const money = (n: number) => ({ shopMoney: { amount: n.toFixed(2), currencyCode: "USD" } });

function connection<T>(items: T[], args: { first?: number; after?: string | null } = {}) {
  const start = args.after ? Number(Buffer.from(args.after, "base64").toString("utf8")) + 1 : 0;
  const first = args.first ?? items.length;
  const slice = items.slice(start, start + first);
  const last = start + slice.length - 1;
  return {
    nodes: slice,
    edges: slice.map((node, i) => ({ node, cursor: Buffer.from(String(start + i)).toString("base64") })),
    pageInfo: {
      hasNextPage: start + first < items.length,
      hasPreviousPage: start > 0,
      endCursor: slice.length ? Buffer.from(String(last)).toString("base64") : null,
      startCursor: slice.length ? Buffer.from(String(start)).toString("base64") : null,
    },
  };
}

function variantNode(v: SampleVariant, costOverride?: Map<string, number | null>) {
  const cost = costOverride?.has(v.id) ? costOverride.get(v.id)! : v.cost;
  return {
    __typename: "ProductVariant",
    id: v.id,
    title: v.title,
    sku: v.sku,
    price: v.price.toFixed(2),
    inventoryItem: { __typename: "InventoryItem", id: v.id.replace("ProductVariant", "InventoryItem"), unitCost: cost == null ? null : { amount: cost.toFixed(2), currencyCode: "USD" } },
    product: {
      __typename: "Product",
      id: v.productId,
      title: v.productTitle,
      featuredMedia: { __typename: "MediaImage", preview: { image: { url: v.image } } },
    },
  };
}

function orderNode(o: SampleOrder) {
  const lineNodes = o.lines.map((l, i) => ({
    __typename: "LineItem",
    id: `${o.id.replace("Order", "LineItem")}${i}`,
    title: l.variant.productTitle,
    quantity: l.quantity,
    currentQuantity: l.currentQuantity,
    discountedTotalSet: money(l.total),
    variant: variantNode(l.variant),
    product: { __typename: "Product", id: l.variant.productId, title: l.variant.productTitle },
  }));
  return {
    __typename: "Order",
    id: o.id,
    name: o.name,
    processedAt: o.processedAt,
    updatedAt: o.updatedAt,
    cancelledAt: o.cancelledAt,
    test: o.test,
    currentSubtotalPriceSet: money(o.subtotal),
    currentShippingPriceSet: money(o.shipping),
    currentTotalTaxSet: money(o.tax),
    currentTotalDiscountsSet: money(o.discounts),
    totalRefundedSet: money(o.refunded),
    customerJourneySummary: o.visit
      ? {
          lastVisit: {
            source: o.visit.source,
            referrerUrl: o.visit.referrerUrl,
            landingPage: o.visit.landingPage,
            utmParameters: o.visit.utm,
          },
        }
      : { lastVisit: null },
    transactions: () => [
      {
        __typename: "OrderTransaction",
        kind: "SALE",
        status: "SUCCESS",
        fees: o.fees == null ? [] : [{ amount: { amount: o.fees.toFixed(2), currencyCode: "USD" } }],
      },
    ],
    lineItems: (args: { first?: number; after?: string }) => connection(lineNodes, args),
  };
}

/** Supports the order search syntax Takehome uses: updated_at:>=X and processed_at:>=X. */
function filterOrders(orders: SampleOrder[], query?: string | null): SampleOrder[] {
  if (!query) return orders;
  let out = orders;
  for (const m of query.matchAll(/(updated_at|processed_at):(>=|>|<=|<)'?([^'\s]+)'?/g)) {
    const field = m[1] === "updated_at" ? "updatedAt" : "processedAt";
    const t = Date.parse(m[3]);
    out = out.filter((o) => {
      const v = Date.parse(o[field]);
      return m[2] === ">=" ? v >= t : m[2] === ">" ? v > t : m[2] === "<=" ? v <= t : v < t;
    });
  }
  return out;
}

export interface MockStoreOptions {
  today?: string;
  subscriptions?: { name: string; status: string; test: boolean }[];
  /** Drop orders older than this many days, like Shopify does without read_all_orders. */
  orderWindowDays?: number;
}

export interface MockAdmin extends AdminLike {
  calls: { operation: string; variables: unknown }[];
  store: { orders: SampleOrder[]; variants: SampleVariant[]; subscriptions: { name: string; status: string; test: boolean }[] };
}

/** Flattens a bulk query result into JSONL, the way Shopify's bulk operations do. */
function toJsonl(data: Record<string, unknown>): string {
  const lines: string[] = [];
  const walk = (obj: Record<string, unknown>, parentId: string | null) => {
    const copy: Record<string, unknown> = {};
    const children: [Record<string, unknown>[], string][] = [];
    for (const [k, v] of Object.entries(obj)) {
      if (v && typeof v === "object" && !Array.isArray(v) && "edges" in (v as object)) {
        const edges = (v as { edges: { node: Record<string, unknown> }[] }).edges;
        children.push([edges.map((e) => e.node), k]);
      } else copy[k] = v;
    }
    if (parentId) copy.__parentId = parentId;
    lines.push(JSON.stringify(copy));
    const id = String(copy.id ?? "");
    for (const [nodes] of children) for (const n of nodes) walk(n, id);
  };
  const root = Object.values(data)[0] as { edges: { node: Record<string, unknown> }[] };
  for (const e of root.edges) walk(e.node, null);
  return lines.join("\n") + (lines.length ? "\n" : "");
}

export function createMockAdmin(opts: MockStoreOptions = {}): MockAdmin {
  const today = opts.today ?? new Date().toISOString().slice(0, 10);
  const variants = sampleVariants();
  let orders = sampleOrders(today, variants);
  if (opts.orderWindowDays) {
    const cutoff = Date.parse(today) - opts.orderWindowDays * 86400000;
    orders = orders.filter((o) => Date.parse(o.processedAt) >= cutoff);
  }
  const store = { orders, variants, subscriptions: opts.subscriptions ?? [] };
  const bulk = new Map<string, { status: string; jsonl: string; count: number }>();
  const calls: MockAdmin["calls"] = [];
  const schema = adminSchema();

  const run = (query: string, variables: Record<string, unknown> = {}) => {
    const doc = parse(query);
    const errors = validate(schema, doc);
    if (errors.length) return { errors: errors.map((e) => ({ message: e.message })) };
    const root = {
      shop: { __typename: "Shop", ...SAMPLE_SHOP },
      currentAppInstallation: { __typename: "AppInstallation", activeSubscriptions: store.subscriptions },
      orders: (args: { first?: number; after?: string; query?: string }) => {
        const sorted = [...filterOrders(store.orders, args.query)].sort((a, b) => a.updatedAt.localeCompare(b.updatedAt));
        return connection(sorted.map(orderNode), args);
      },
      order: ({ id }: { id: string }) => {
        const o = store.orders.find((x) => x.id === id);
        return o ? orderNode(o) : null;
      },
      productVariants: (args: { first?: number; after?: string }) => connection(store.variants.map((v) => variantNode(v)), args),
      node: ({ id }: { id: string }) => {
        const b = bulk.get(id);
        if (!b) return null;
        return { __typename: "BulkOperation", id, status: b.status, errorCode: null, objectCount: String(b.count), url: `mock://bulk/${encodeURIComponent(id)}`, partialDataUrl: null };
      },
      bulkOperationRunQuery: ({ query: inner }: { query: string }) => {
        const innerDoc = parse(inner);
        const innerErrors = validate(schema, innerDoc);
        if (innerErrors.length) {
          return { bulkOperation: null, userErrors: innerErrors.map((e) => ({ field: ["query"], message: e.message })) };
        }
        const result = execute({ schema, document: innerDoc, rootValue: root, typeResolver: (v: { __typename?: string }) => v.__typename });
        if ("then" in result) throw new Error("unexpected async");
        if (result.errors?.length) {
          return { bulkOperation: null, userErrors: result.errors.map((e) => ({ field: ["query"], message: e.message })) };
        }
        const id = `gid://shopify/BulkOperation/${bulk.size + 1}`;
        const jsonl = toJsonl(result.data as Record<string, unknown>);
        bulk.set(id, { status: "COMPLETED", jsonl, count: jsonl.split("\n").filter(Boolean).length });
        return { bulkOperation: { __typename: "BulkOperation", id, status: "CREATED" }, userErrors: [] };
      },
    };
    const result = execute({
      schema,
      document: doc,
      rootValue: root,
      variableValues: variables,
      typeResolver: (v: { __typename?: string }) => v.__typename,
    });
    if ("then" in result) throw new Error("unexpected async");
    return JSON.parse(JSON.stringify(result));
  };

  return {
    calls,
    store,
    async graphql(query: string, options?: { variables?: Record<string, unknown> }) {
      const name = query.match(/(?:query|mutation)\s+(\w+)/)?.[1] ?? "anonymous";
      calls.push({ operation: name, variables: options?.variables });
      const body = run(query, options?.variables ?? {});
      return new Response(JSON.stringify(body), { headers: { "Content-Type": "application/json" } });
    },
    async download(url: string) {
      const id = decodeURIComponent(url.replace("mock://bulk/", ""));
      const b = bulk.get(id);
      if (!b) throw new Error(`No bulk result at ${url}`);
      return b.jsonl;
    },
  };
}
