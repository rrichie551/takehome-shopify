/** The part of Shopify's admin API client that Takehome uses. */
export interface AdminLike {
  graphql(query: string, options?: { variables?: Record<string, unknown> }): Promise<Response>;
  /** Downloads a bulk operation result. Defaults to fetch(url). */
  download?: (url: string) => Promise<string>;
}

export class ShopifyApiError extends Error {
  constructor(message: string, public details?: unknown) {
    super(message);
  }
}

export async function gql<T = any>(admin: AdminLike, query: string, variables?: Record<string, unknown>): Promise<T> {
  const res = await admin.graphql(query, variables ? { variables } : undefined);
  const body = (await res.json()) as { data?: T; errors?: { message: string }[] | string };
  if (body.errors && (typeof body.errors === "string" || body.errors.length)) {
    const msg = typeof body.errors === "string" ? body.errors : body.errors.map((e) => e.message).join("; ");
    throw new ShopifyApiError(msg, body.errors);
  }
  return body.data as T;
}
