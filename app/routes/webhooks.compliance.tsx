import type { ActionFunctionArgs } from "react-router";
import { authenticate } from "../shopify.server";
import { deleteShopData } from "../services/store.server";

// Mandatory privacy webhooks. Takehome stores no customer names, emails,
// addresses or customer IDs, so customer requests have nothing to return or erase.
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop, topic } = await authenticate.webhook(request);
  if (topic === "SHOP_REDACT") await deleteShopData(shop);
  return new Response();
};
