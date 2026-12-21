import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import type { AdminLike } from "../services/admin-types";
import { syncOneOrder } from "../services/sync.server";

// orders/create, orders/updated, orders/cancelled, refunds/create
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, payload, admin, topic } = await authenticate.webhook(request);
  if (!admin) return new Response();
  const p = payload as { admin_graphql_api_id?: string; order_id?: number };
  const id = p.admin_graphql_api_id?.includes("/Order/") ? p.admin_graphql_api_id : p.order_id ? `gid://shopify/Order/${p.order_id}` : null;
  if (id) {
    try {
      await syncOneOrder(admin as unknown as AdminLike, shop, id);
    } catch (e) {
      console.error(`Webhook ${topic} for ${shop} failed`, e);
    }
  }
  return new Response();
};
