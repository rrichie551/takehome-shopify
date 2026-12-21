import type { HeadersFunction, LoaderFunctionArgs } from "react-router";
import { Link, Outlet, useLoaderData, useRouteError } from "react-router";
import { boundary } from "@shopify/shopify-app-react-router/server";
import { AppProvider } from "@shopify/shopify-app-react-router/react";
import { DemoBar, navLinks, ShellProvider, type ShellInfo } from "../components/shell";
import { ToastProvider } from "../components/ui";
import { getContext } from "../services/context.server";
import type { Feature } from "../lib/plans";

const ALL: Feature[] = ["period:90d", "period:12m", "channels", "export", "pl:12", "planner"];

export const loader = async ({ request }: LoaderFunctionArgs) => {
  const ctx = await getContext(request);
  const shell: ShellInfo = {
    demo: ctx.demo,
    currency: ctx.row.currency,
    upgradeUrl: ctx.upgradeUrl,
    billed: ctx.ent.billed,
    effective: ctx.ent.effective,
    inPreview: ctx.ent.inPreview,
    previewDaysLeft: ctx.ent.previewDaysLeft,
    previewEndsOn: ctx.ent.previewEndsOn,
    can: ALL.filter((f) => ctx.ent.can(f)),
  };
  // eslint-disable-next-line no-undef
  return { apiKey: process.env.SHOPIFY_API_KEY || "", shell };
};

export default function App() {
  const { apiKey, shell } = useLoaderData<typeof loader>();
  const body = (
    <ShellProvider info={shell}>
      <ToastProvider>
        {shell.demo && <DemoBar />}
        <Outlet />
      </ToastProvider>
    </ShellProvider>
  );
  if (shell.demo) return body;
  return (
    <AppProvider apiKey={apiKey}>
      <s-app-nav>
        {navLinks().map((n) => (
          <Link key={n.to} to={n.to} rel={n.end ? "home" : undefined}>{n.label}</Link>
        ))}
      </s-app-nav>
      {body}
    </AppProvider>
  );
}

// Shopify needs React Router to catch some thrown responses, so that their headers are included in the response.
export function ErrorBoundary() {
  return boundary.error(useRouteError());
}

export const headers: HeadersFunction = (headersArgs) => {
  return boundary.headers(headersArgs);
};
