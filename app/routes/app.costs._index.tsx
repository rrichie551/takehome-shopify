import { useEffect, useRef, useState } from "react";
import type { ActionFunctionArgs, LoaderFunctionArgs } from "react-router";
import { Form, Link, useFetcher, useLoaderData, useNavigation, useSearchParams } from "react-router";
import prisma from "../db.server";
import { useShell } from "../components/shell";
import { useToast } from "../components/ui";
import { importCostCsv, parseAmount } from "../lib/csv";
import { count, money, percent } from "../lib/format";
import { getContext } from "../services/context.server";
import { costCoverage } from "../services/store.server";
import { refreshVariants } from "../services/sync.server";

const PAGE = 50;

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  const url = new URL(request.url);
  const show = url.searchParams.get("show") === "missing" ? "missing" : "all";
  const q = (url.searchParams.get("q") || "").trim();
  const page = Math.max(1, Number(url.searchParams.get("page")) || 1);
  const where = {
    shop: ctx.shop,
    ...(show === "missing" ? { customCost: null, shopifyCost: null } : {}),
    ...(q ? { OR: [{ productTitle: { contains: q } }, { sku: { contains: q } }, { variantTitle: { contains: q } }] } : {}),
  };
  const [rows, total, coverage] = await Promise.all([
    prisma.variantCost.findMany({ where, orderBy: [{ productTitle: "asc" }, { variantTitle: "asc" }], take: PAGE, skip: (page - 1) * PAGE }),
    prisma.variantCost.count({ where }),
    costCoverage(ctx.shop),
  ]);
  return { rows, total, page, pages: Math.max(1, Math.ceil(total / PAGE)), show, q, coverage };
};

export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  const form = await request.formData();
  const intent = String(form.get("intent"));
  if (intent === "set-cost") {
    const id = String(form.get("id"));
    const raw = String(form.get("cost") ?? "").trim();
    const cost = raw === "" ? null : parseAmount(raw);
    if (raw !== "" && (cost == null || cost < 0)) return { ok: false, message: "Enter a cost like 12.50." };
    await prisma.variantCost.updateMany({ where: { id, shop: ctx.shop }, data: { customCost: cost } });
    return { ok: true, message: cost == null ? "Cost cleared" : "Cost saved" };
  }
  if (intent === "fill-missing") {
    const pct = parseAmount(String(form.get("percent") ?? ""));
    if (pct == null || pct <= 0 || pct >= 100) return { ok: false, message: "Enter a percentage between 1 and 99." };
    const missing = await prisma.variantCost.findMany({ where: { shop: ctx.shop, customCost: null, shopifyCost: null } });
    await prisma.$transaction(
      missing.map((m) => prisma.variantCost.update({ where: { id: m.id }, data: { customCost: Math.round(m.price * pct) / 100 } })),
    );
    return { ok: true, message: `Filled ${count(missing.length)} costs at ${pct}% of price` };
  }
  if (intent === "import") {
    const file = form.get("file");
    if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a CSV file first." };
    if (file.size > 5_000_000) return { ok: false, message: "That file is over 5 MB. Split it and import the parts." };
    const { rows, skipped } = importCostCsv(await file.text());
    let matched = 0;
    for (const r of rows) {
      const res = await prisma.variantCost.updateMany({ where: { shop: ctx.shop, sku: r.sku }, data: { customCost: r.cost } });
      matched += res.count;
    }
    const unmatched = rows.length - Math.min(rows.length, matched);
    return {
      ok: matched > 0,
      message: matched > 0
        ? `Updated ${count(matched)} costs${unmatched > 0 ? `; ${count(unmatched)} SKUs didn't match a product` : ""}${skipped ? `; skipped ${count(skipped)} rows` : ""}`
        : "No SKUs in that file matched your products. The file needs a SKU column and a cost column.",
    };
  }
  if (intent === "refresh") {
    const n = await refreshVariants(ctx.admin, ctx.shop);
    return { ok: true, message: `Read ${count(n)} products from Shopify` };
  }
  return { ok: false, message: "Unknown action" };
};

function CostInput({ id, value, placeholder, currency }: { id: string; value: number | null; placeholder: string; currency: string }) {
  const fetcher = useFetcher<typeof action>();
  const toast = useToast();
  const [v, setV] = useState(value == null ? "" : String(value));
  const last = useRef(v);
  useEffect(() => {
    const next = value == null ? "" : String(value);
    last.current = next;
    setV(next);
  }, [value]);
  useEffect(() => {
    if (fetcher.state === "idle" && fetcher.data?.message) toast(fetcher.data.message);
  }, [fetcher.state, fetcher.data, toast]);
  const save = () => {
    if (v === last.current) return;
    last.current = v;
    fetcher.submit({ intent: "set-cost", id, cost: v }, { method: "post" });
  };
  return (
    <span className="input-money">
      <span className="pre">{currency === "USD" ? "$" : ""}</span>
      <input
        className="input tight"
        inputMode="decimal"
        aria-label="Cost per item"
        value={v}
        placeholder={placeholder}
        onChange={(e) => setV(e.target.value)}
        onBlur={save}
        onKeyDown={(e) => e.key === "Enter" && (e.currentTarget.blur())}
      />
    </span>
  );
}

export default function ProductCosts() {
  const data = useLoaderData<typeof loader>();
  const shell = useShell();
  const [params] = useSearchParams();
  const nav = useNavigation();
  const bulk = useFetcher<typeof action>();
  const imp = useFetcher<typeof action>();
  const refresh = useFetcher<typeof action>();
  const toast = useToast();
  const cur = shell.currency;
  const { coverage } = data;
  const withCost = coverage.total - coverage.missing;

  useEffect(() => { if (bulk.state === "idle" && bulk.data?.message) toast(bulk.data.message); }, [bulk.state, bulk.data, toast]);
  useEffect(() => { if (imp.state === "idle" && imp.data?.message) toast(imp.data.message); }, [imp.state, imp.data, toast]);
  useEffect(() => { if (refresh.state === "idle" && refresh.data?.message) toast(refresh.data.message); }, [refresh.state, refresh.data, toast]);

  const link = (changes: Record<string, string | null>) => {
    const n = new URLSearchParams(params);
    for (const [k, v] of Object.entries(changes)) v == null ? n.delete(k) : n.set(k, v);
    return `?${n}`;
  };

  return (
    <div className="stack">
      <section className="panel">
        <div className="panel-head">
          <h2 className="panel-title">{withCost === coverage.total ? "Every product has a cost" : `${count(withCost)} of ${count(coverage.total)} products have a cost`}</h2>
          <refresh.Form method="post">
            <input type="hidden" name="intent" value="refresh" />
            <button className="btn-link small" disabled={refresh.state !== "idle"}>{refresh.state !== "idle" ? "Reading from Shopify" : "Refresh from Shopify"}</button>
          </refresh.Form>
        </div>
        <div className="meter" aria-hidden="true"><i style={{ width: `${coverage.total ? (withCost / coverage.total) * 100 : 0}%` }} /></div>
        <p className="muted small" style={{ margin: "12px 0 0" }}>
          Costs come from each product's Cost per item in Shopify. A cost you type here only changes Takehome's numbers, never your store.
        </p>
        {coverage.missing > 0 && (
          <bulk.Form method="post" className="row-form" style={{ marginTop: 16 }}>
            <input type="hidden" name="intent" value="fill-missing" />
            <label className="field" style={{ flex: "1 1 240px" }}>
              <span>Quick start: fill the {count(coverage.missing)} missing costs as a share of price</span>
              <span className="input-money" style={{ maxWidth: 160 }}>
                <input className="input" name="percent" inputMode="decimal" defaultValue="40" aria-label="Percent of price" />
                <span className="faint" style={{ position: "absolute", right: 12 }}>%</span>
              </span>
            </label>
            <button className="btn" disabled={bulk.state !== "idle"}>Fill missing costs</button>
          </bulk.Form>
        )}
      </section>

      <section className="panel">
        <div className="row-form" style={{ justifyContent: "space-between", marginBottom: 14 }}>
          <nav className="seg" aria-label="Filter">
            <Link to={link({ show: null, page: null })} aria-current={data.show === "all" ? "true" : undefined}>All</Link>
            <Link to={link({ show: "missing", page: null })} aria-current={data.show === "missing" ? "true" : undefined}>Missing a cost</Link>
          </nav>
          <Form method="get" role="search" style={{ flex: "1 1 220px", maxWidth: 320 }}>
            {data.show === "missing" && <input type="hidden" name="show" value="missing" />}
            <input className="input" type="search" name="q" defaultValue={data.q} placeholder="Search products or SKUs" aria-label="Search products" />
          </Form>
        </div>
        {data.rows.length === 0 ? (
          <div className="empty">
            <h3>{data.show === "missing" ? "Nothing is missing a cost" : "No products match"}</h3>
            <p>{data.show === "missing" ? "Profit on the overview uses a cost for every product." : "Try another search."}</p>
          </div>
        ) : (
          <div className="scroll-x">
            <table className="rows" aria-busy={nav.state === "loading"}>
              <thead>
                <tr>
                  <th>Product</th>
                  <th className="num hide-sm">Price</th>
                  <th className="num">Cost per item</th>
                  <th className="num hide-sm">Margin</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((r) => {
                  const cost = r.customCost ?? r.shopifyCost;
                  return (
                    <tr key={r.id}>
                      <td>
                        <div className="cell-main">
                          {r.imageUrl ? <img className="thumb" src={r.imageUrl} alt="" loading="lazy" /> : <span className="thumb" />}
                          <div style={{ minWidth: 0 }}>
                            <div className="t">{r.productTitle}</div>
                            <div className="s">{[r.variantTitle, r.sku].filter(Boolean).join(", ") || "Single variant"}</div>
                          </div>
                        </div>
                      </td>
                      <td className="num hide-sm">{money(r.price, cur)}</td>
                      <td className="num">
                        <CostInput key={r.id} id={r.id} value={r.customCost ?? null} placeholder={r.shopifyCost != null ? r.shopifyCost.toFixed(2) : "Add"} currency={cur} />
                      </td>
                      <td className="num hide-sm">
                        {cost != null && r.price > 0 ? percent((r.price - cost) / r.price, 0) : <span className="badge note">No cost</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
        {data.pages > 1 && (
          <div className="row-form" style={{ justifyContent: "space-between", marginTop: 16 }}>
            <span className="faint small">Page {data.page} of {data.pages}, {count(data.total)} products</span>
            <div className="row-form">
              {data.page > 1 && <Link className="btn btn-sm btn-quiet" to={link({ page: String(data.page - 1) })}>Previous</Link>}
              {data.page < data.pages && <Link className="btn btn-sm btn-quiet" to={link({ page: String(data.page + 1) })}>Next</Link>}
            </div>
          </div>
        )}
      </section>

      <section className="panel">
        <div className="panel-head"><h2 className="panel-title">Import costs from a spreadsheet</h2></div>
        <p className="muted small" style={{ marginTop: 0 }}>A CSV with a SKU column and a cost column, like the one your supplier sends. Rows are matched by SKU.</p>
        <imp.Form method="post" encType="multipart/form-data" className="row-form">
          <input type="hidden" name="intent" value="import" />
          <input className="input" type="file" name="file" accept=".csv,text/csv" aria-label="Cost CSV file" style={{ flex: "1 1 240px", paddingTop: 8 }} />
          <button className="btn btn-quiet" disabled={imp.state !== "idle"}>{imp.state !== "idle" ? "Importing" : "Import costs"}</button>
        </imp.Form>
      </section>
    </div>
  );
}
