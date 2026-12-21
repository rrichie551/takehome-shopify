import { parse, validate } from "graphql";
import { describe, expect, it } from "vitest";
import { adminSchema } from "../mock/mock-admin";
import * as Q from "../app/services/queries";

// Every operation Takehome sends is checked against Shopify's 2026-10 Admin schema.
describe("Admin API operations", () => {
  const schema = adminSchema();
  const ops: [string, string][] = [
    ...Object.entries(Q.ALL_OPERATIONS),
    ["BULK_RUN_MUTATION", Q.BULK_RUN_MUTATION],
    ["BULK_STATUS_QUERY", Q.BULK_STATUS_QUERY],
    ["BULK_VARIANTS_QUERY", Q.BULK_VARIANTS_QUERY],
    ["bulkOrdersQuery", Q.bulkOrdersQuery("2026-01-01T00:00:00Z")],
  ];
  for (const [name, op] of ops) {
    it(`${name} is valid`, () => {
      expect(validate(schema, parse(op)).map((e) => e.message)).toEqual([]);
    });
  }
});
