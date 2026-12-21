import type { ActionFunctionArgs } from "react-router";
import { getContext } from "../services/context.server";
import { advanceSync, syncRecent } from "../services/sync.server";

// POST: move the first sync along one step (the sync screen polls this),
// or pull in recent orders when the shop is already synced.
export const action = async ({ request }: ActionFunctionArgs) => {
  const ctx = await getContext(request);
  if (ctx.row.syncStatus === "ready") {
    const updated = await syncRecent(ctx.admin, ctx.row, new Date(), { force: true }).catch(() => 0);
    return { status: "ready" as const, step: 3, steps: 3, message: "Up to date", orders: updated };
  }
  return advanceSync(ctx.admin, ctx.row);
};
