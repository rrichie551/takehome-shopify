import type { LoaderFunctionArgs, MetaFunction } from "react-router";
import { redirect, Form, useLoaderData } from "react-router";
import { Mark } from "../components/ui";

export const meta: MetaFunction = () => [
  { title: "Takehome: real profit for Shopify stores" },
  { name: "description", content: "See what your Shopify store actually keeps after product costs, shipping, fees and ads." },
];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const url = new URL(request.url);
  if (process.env.DEMO_MODE === "1") throw redirect("/app");
  if (url.searchParams.get("shop")) throw redirect(`/app?${url.searchParams.toString()}`);
  const { login } = await import("../shopify.server");
  return { showForm: Boolean(login) };
};

export default function Index() {
  const { showForm } = useLoaderData<typeof loader>();
  return (
    <main className="page" style={{ maxWidth: 620, paddingTop: 72 }}>
      <a className="brand" href="/"><Mark size={26} />Takehome</a>
      <h1 className="page-title" style={{ fontSize: 38, marginTop: 40, lineHeight: 1.1 }}>See what your store actually keeps.</h1>
      <p className="page-lede" style={{ fontSize: 17 }}>
        Takehome takes product costs, shipping, payment fees and ad spend out of every Shopify order, so the number you look at is the one you take home.
      </p>
      {showForm && (
        <Form className="panel" method="post" action="/auth/login" style={{ marginTop: 32, display: "grid", gap: 14 }}>
          <label className="field">
            <span>Your store's Shopify address</span>
            <input className="input" type="text" name="shop" placeholder="your-store.myshopify.com" autoComplete="off" />
          </label>
          <button className="btn" type="submit">Open Takehome</button>
        </Form>
      )}
    </main>
  );
}
