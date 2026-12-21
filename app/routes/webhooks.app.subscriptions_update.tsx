import type { ActionFunctionArgs } from "react-router";
import prisma from "../db.server";
import { authenticate } from "../shopify.server";

// A plan was approved, changed or cancelled: read it again on the next page load.
export const action = async ({ request }: ActionFunctionArgs) => {
  const { shop } = await authenticate.webhook(request);
  await prisma.shop.updateMany({ where: { shop }, data: { planCheckedAt: null } });
  return new Response();
};
