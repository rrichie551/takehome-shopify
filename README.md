# Takehome: Real Profit Tracker

A Shopify app that shows what a store actually keeps after product costs, shipping, payment fees, ad spend and monthly bills. Built after the Profit AI interview (Starter Story, video 49), for small stores that want the answer without a spreadsheet.

![Takehome overview](store-assets/1-overview.png)

## What it does

- **Overview:** "You kept $X" for 7, 30 or 90 days or 12 months, the margin, the change on the period before, a ribbon showing where each dollar of sales went, profit by day, profit by ad channel (last click, from Shopify's own order attribution) and the most profitable products.
- **Costs:** product costs read from Shopify's Cost per item, edited inline, filled as a share of price in one step, or imported from a CSV by SKU. Shipping rules, payment fees (real Shopify Payments fees when Shopify reports them), and monthly bills.
- **Ad spend:** a monthly figure per channel, or a daily CSV export from Meta, Google Ads or TikTok (date and spend columns are found automatically).
- **Reports:** a monthly P&L with CSV export, and a What if planner for ad spend, prices and product costs.
- **Plans:** 14 days of everything on install with no approval screen, then Free, Pro ($29/mo or $290/yr) or Growth ($79/mo or $790/yr) through Shopify's managed pricing. Upgrade prompts appear only when someone reaches for a paid feature.
- **Privacy:** read-only scopes; no customer names, emails or addresses are stored; all data is deleted on uninstall.

## Stack

Shopify React Router app template, Admin GraphQL API 2026-10, Prisma on SQLite, App Bridge. First sync uses two bulk operations (products, then 14 months of orders); after that, small incremental reads and order webhooks keep it current.

## Run it

```sh
npm install
npm run demo        # builds and opens a demo store at http://localhost:3100/app
```

The demo store (`DEMO_MODE=1`) runs every screen against a mock Shopify Admin API: a sample coffee brand with 14 months of orders. Switch plans in the demo from the Plan page.

To run inside a real Shopify dev store: `npm run dev` (Shopify CLI), after the setup in `docs/SHOPIFY_SETUP.md`.

## Tests

```sh
npm run typecheck
npm test            # profit engine, CSV import, plans, and the full sync against the mock API
npm run test:e2e    # every screen and the main flows on 8 screen sizes (run `npx playwright install` once)
PW_ALL_BROWSERS=1 npx playwright test --project=webkit-iphone --project=webkit-desktop --project=firefox-desktop
```

The mock API executes Takehome's GraphQL against Shopify's real 2026-10 Admin schema (`mock/admin_2026-10.json.br`, from Shopify's AI toolkit), so a wrong field or a missing required value fails the tests the same way it would fail on Shopify. GitHub Actions runs all of it, including Safari (WebKit) and Firefox, plus a Docker build, on every push.

## Docs

- `docs/SHOPIFY_SETUP.md`: Partner account, app, pricing plans, data access requests and App Store submission, step by step.
- `docs/DEPLOY.md`: hosting with Docker.
- `docs/marketing/`: App Store listing copy, launch plan, landing page copy, privacy policy and support page drafts.
- `store-assets/`: app icon (1200×1200), feature image and six 1600×900 screenshots.
