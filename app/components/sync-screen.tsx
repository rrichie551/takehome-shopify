import { useEffect, useRef } from "react";
import { useFetcher, useRevalidator } from "react-router";
import { count } from "../lib/format";
import { Tick } from "./ui";

interface Progress { status: string; step: number; steps: number; message: string; orders: number }

const STEPS = ["Connecting to your store", "Reading your products and costs", "Reading your orders"];

export function SyncScreen({ initial }: { initial: Progress }) {
  const fetcher = useFetcher<Progress>();
  const revalidator = useRevalidator();
  const p = fetcher.data ?? initial;
  const tries = useRef(0);

  useEffect(() => {
    if (p.status === "ready") {
      revalidator.revalidate();
      return;
    }
    if (fetcher.state !== "idle" || p.status === "error") return;
    const t = setTimeout(() => {
      tries.current += 1;
      fetcher.submit(null, { method: "post", action: "/app/sync" });
    }, tries.current === 0 ? 50 : 1500);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.status, fetcher.state]);

  const failed = p.status === "error";
  return (
    <div className="sync">
      <div className="sync-inner">
        <h1>{failed ? "The first sync stopped" : "Working out what you kept"}</h1>
        <p className="muted" style={{ margin: 0 }}>
          {failed
            ? "Shopify didn't finish sending your orders. Your data is safe; try again in a moment."
            : "Takehome is reading your orders and product costs from Shopify. Big stores take a minute or two; you can leave this page open or come back later."}
        </p>
        <ol className="steps">
          {STEPS.map((s, i) => {
            const state = i < p.step ? "done" : i === p.step && !failed ? "now" : "";
            return (
              <li key={s} className={state}>
                <span className="mark">{state === "done" ? <Tick size={12} /> : null}</span>
                {s}
                {i === 2 && p.orders > 0 ? <span className="faint">{count(p.orders)} orders</span> : null}
              </li>
            );
          })}
        </ol>
        {failed && (
          <button className="btn" onClick={() => fetcher.submit(null, { method: "post", action: "/app/sync" })}>Try again</button>
        )}
      </div>
    </div>
  );
}
