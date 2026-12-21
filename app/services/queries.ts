// Admin GraphQL operations (API 2026-10). Every one is checked against the
// real schema in tests/schema.test.ts.

export const SHOP_QUERY = `#graphql
  query TakehomeShop {
    shop {
      name
      myshopifyDomain
      currencyCode
      ianaTimezone
    }
    currentAppInstallation {
      activeSubscriptions {
        name
        status
        test
      }
    }
  }`;

export const SUBSCRIPTIONS_QUERY = `#graphql
  query TakehomeSubscriptions {
    currentAppInstallation {
      activeSubscriptions {
        name
        status
        test
      }
    }
  }`;

const ORDER_FIELDS = `
  id
  name
  processedAt
  cancelledAt
  test
  currentSubtotalPriceSet { shopMoney { amount } }
  currentShippingPriceSet { shopMoney { amount } }
  currentTotalTaxSet { shopMoney { amount } }
  currentTotalDiscountsSet { shopMoney { amount } }
  totalRefundedSet { shopMoney { amount } }
  customerJourneySummary {
    lastVisit {
      source
      referrerUrl
      landingPage
      utmParameters { source medium campaign }
    }
  }
  transactions(first: 10) {
    kind
    status
    fees { amount { amount } }
  }
  lineItems(first: 100) {
    nodes {
      title
      quantity
      currentQuantity
      discountedTotalSet { shopMoney { amount } }
      variant {
        id
        inventoryItem { unitCost { amount } }
      }
      product { id }
    }
  }
`;

export const ORDERS_QUERY = `#graphql
  query TakehomeOrders($first: Int!, $after: String, $query: String) {
    orders(first: $first, after: $after, query: $query, sortKey: UPDATED_AT) {
      pageInfo { hasNextPage endCursor }
      nodes { ${ORDER_FIELDS} }
    }
  }`;

export const ORDER_QUERY = `#graphql
  query TakehomeOrder($id: ID!) {
    order(id: $id) { ${ORDER_FIELDS} }
  }`;

export const VARIANTS_QUERY = `#graphql
  query TakehomeVariants($first: Int!, $after: String) {
    productVariants(first: $first, after: $after) {
      pageInfo { hasNextPage endCursor }
      nodes {
        id
        title
        sku
        price
        inventoryItem { unitCost { amount } }
        product {
          id
          title
          featuredMedia { preview { image { url(transform: { maxWidth: 96, maxHeight: 96 }) } } }
        }
      }
    }
  }`;

export const ALL_OPERATIONS = { SHOP_QUERY, SUBSCRIPTIONS_QUERY, ORDERS_QUERY, ORDER_QUERY, VARIANTS_QUERY };

// Bulk operations read a store's whole history in one job instead of
// thousands of paged requests. The inner queries use edges/node, as Shopify's
// bulk API requires, and are validated in tests like the rest.

export const BULK_ORDER_FIELDS = `
  id
  name
  processedAt
  cancelledAt
  test
  currentSubtotalPriceSet { shopMoney { amount } }
  currentShippingPriceSet { shopMoney { amount } }
  currentTotalTaxSet { shopMoney { amount } }
  currentTotalDiscountsSet { shopMoney { amount } }
  totalRefundedSet { shopMoney { amount } }
  customerJourneySummary {
    lastVisit {
      source
      referrerUrl
      landingPage
      utmParameters { source medium campaign }
    }
  }
  transactions {
    kind
    status
    fees { amount { amount } }
  }
  lineItems {
    edges {
      node {
        id
        title
        quantity
        currentQuantity
        discountedTotalSet { shopMoney { amount } }
        variant {
          id
          inventoryItem { unitCost { amount } }
        }
        product { id }
      }
    }
  }
`;

export function bulkOrdersQuery(sinceIso: string): string {
  return `{
  orders(query: "processed_at:>='${sinceIso}'") {
    edges {
      node { ${BULK_ORDER_FIELDS} }
    }
  }
}`;
}

export const BULK_VARIANTS_QUERY = `{
  productVariants {
    edges {
      node {
        id
        title
        sku
        price
        inventoryItem { unitCost { amount } }
        product {
          id
          title
          featuredMedia { preview { image { url(transform: { maxWidth: 96, maxHeight: 96 }) } } }
        }
      }
    }
  }
}`;

export const BULK_RUN_MUTATION = `#graphql
  mutation TakehomeBulkRun($query: String!) {
    bulkOperationRunQuery(query: $query) {
      bulkOperation { id status }
      userErrors { field message }
    }
  }`;

export const BULK_STATUS_QUERY = `#graphql
  query TakehomeBulkStatus($id: ID!) {
    node(id: $id) {
      ... on BulkOperation {
        id
        status
        errorCode
        objectCount
        url
      }
    }
  }`;
