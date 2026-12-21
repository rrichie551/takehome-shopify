# Shopify setup and App Store submission

These steps are the account owner's to do. Nothing here has been done yet.

## 1. Partner account and app

1. Create a Shopify Partner account at partners.shopify.com (free) with the LLC's details.
2. Create a development store (Stores > Add store > Development store) and add a few test orders.
3. Apps > Create app > Create app manually. Name: **Takehome: Real Profit Tracker**. Copy the Client ID and secret.
4. In this repo: `npm install`, then `npx shopify app config link` and pick the app. Run `npm run dev` to try it on the dev store.

## 2. Data access (do this early; approval takes days)

In the Partner Dashboard > the app > API access:

1. **Protected customer data access:** request Level 1 for orders. Takehome reads order totals, line items and the visit source; tick no name, email, phone or address fields. Reason: "Calculates store profit from order totals and line items. Stores no customer personal data."
2. **read_all_orders:** request it, so the 90-day and 12-month views cover older orders. Reason: "Shows merchants profit for periods longer than 60 days." Without it the app still works with the last 60 days.

## 3. Pricing (Shopify managed pricing)

Partner Dashboard > the app > Distribution > Manage listing > Pricing, choose **Managed pricing** and add:

| Plan | Monthly | Yearly | Trial |
|---|---|---|---|
| Free | $0 | | |
| Pro | $29 | $290 | 0 days (every install already gets 14 days of everything) |
| Growth | $79 | $790 | 0 days |

Plan names must contain "Pro" and "Growth": the app reads the active plan by name. Use the plan descriptions in `docs/marketing/APP_STORE_LISTING.md`. Set the app handle as `SHOPIFY_APP_HANDLE` so the in-app buttons open Shopify's plan page.

## 4. Host it

Follow `docs/DEPLOY.md`, then put the URL in `shopify.app.toml` and run `npm run deploy`.

## 5. Listing

Copy every field from `docs/marketing/APP_STORE_LISTING.md`. Upload `store-assets/icon-1200.png`, `store-assets/feature-1600x900.png` and the six screenshots. Publish the privacy policy (`docs/marketing/PRIVACY_POLICY.md`, after a lawyer's review) and the support page, and fill in the support email.

## 6. Before you submit

- Install on a fresh dev store; the first sync must finish and the overview must show profit.
- Uninstall and reinstall once (data is deleted on uninstall).
- Approve a test Pro plan and check that 90 days and Profit by channel open.
- Run Shopify's own pre-submission checks in the Partner Dashboard.

## 7. Submit for review

Partner Dashboard > Distribution > Shopify App Store > Submit. Paste the reviewer notes from the listing doc. Reviews take a few days to a few weeks.
