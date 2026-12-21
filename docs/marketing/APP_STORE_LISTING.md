# Takehome: Shopify App Store listing

Copy for each field of the Partner Dashboard listing form (Distribution > Manage listing) and the managed pricing setup. Character counts were checked with a script and include spaces. Limits come from Shopify's own docs unless marked otherwise; sources are at the bottom.

Rules that shape this copy (from Shopify's requirements):

- Pricing appears only in the Pricing section. No prices, "free", "$0" or plan names in screenshots, the icon or the feature image.
- No statistics, data claims, guarantees or superlatives ("the best", "the only", "the first") anywhere in the listing.
- No reviews or testimonials in the listing or images.
- Screenshots show the real app UI, with no browser window or desktop background, and each shows a different view.
- The subtitle and introduction must not be keyword lists.
- English only. List no other language unless the app UI is fully translated. Shopify machine-translates the listing into 8 languages on its own.

---

## 1. App name

Limit: 30 characters. Must match (or share words with) the app name in the Dev Dashboard and `shopify.app.toml`, and lead with the brand.

```
Takehome: Real Profit Tracker
```
29 / 30

## 2. App icon

1200 x 1200 px, PNG or JPEG, square (Shopify rounds the corners). No text, no screenshot, no Shopify marks.

Suggested: a solid deep viridian (#0F6E59) square with a simple white mark (for example a single upward stroke over a horizontal line, like a ribbon ending in a step up). No words.

## 3. App card subtitle

No limit is stated; keep it short, a benefit and not a feature list. Don't repeat it inside the feature image.

```
Know what you keep after costs, fees and ads
```
44 characters

## 4. App introduction

Limit: 100 characters. A full sentence that ties the app to a business outcome; no keyword stuffing, no numbers.

```
See the profit you take home after product costs, shipping, fees, ads and monthly costs.
```
88 / 100

## 5. App details

Limit: 500 characters. Explain how it works and what is different; not just a feature list, no guarantees.

```
Takehome turns your Shopify orders into one honest number: the money you kept. It reads cost per item from Shopify, applies your shipping rule, payment fees, monthly costs and ad spend, then shows where each dollar of sales went. See profit by ad channel and by product, get a monthly P&L, and test changes to prices or ad spend before you make them. Ad spend comes from a monthly amount or a CSV from Meta, Google or TikTok Ads. No customer names, emails or addresses are stored.
```
486 / 500

## 6. Feature list

Limit: 80 characters per feature. Shopify's docs give no maximum count; a recent developer write-up reports 3 to 5 items in the form. Enter the first five; keep 6 to 8 as swaps if the form allows more.

| # | Feature | Chars |
|---|---|---|
| 1 | `Profit for 7, 30 or 90 days or 12 months, with margin and change vs before` | 74 |
| 2 | `See where each dollar of sales went: costs, shipping, fees, ads and profit` | 74 |
| 3 | `Profit per ad channel, using Shopify's last-click order attribution` | 67 |
| 4 | `Reads cost per item from Shopify; fill gaps in one step or import a CSV` | 71 |
| 5 | `Monthly P&L report you can export to CSV` | 40 |
| 6 | `Import ad spend from Meta, Google or TikTok Ads CSV exports` | 59 |
| 7 | `Try new prices, product costs or ad spend and see projected profit` | 66 |
| 8 | `Stores no customer names, emails or addresses` | 45 |

## 7. Feature media (the large image or video at the top of the listing)

- Static image: 1600 x 900 px (16:9), one focal point, solid background, text contrast 4.5:1 or better, with alt text. Don't put the subtitle, prices or Shopify logos in it.
- Video (optional, later): 2 to 3 minutes, promotional, with no more than 25% screen recording.

Suggested image: fog-grey (#EEF1F2 or similar) background, one white panel with the Overview's headline figure "You kept $4,812" in Newsreader and the money ribbon beneath it. Short line above it in Schibsted Grotesk: "Your real profit, in one place." Use a sample store's numbers, not a real merchant's.

Alt text:
```
Takehome overview showing the profit a store kept this month and a ribbon splitting sales into costs, fees, ads and profit
```

## 8. Screenshots

Exactly 1600 x 900 px (16:9), 3 to 6 desktop images, at least one showing the app UI (all six below do). Crop out the browser and Shopify admin chrome or keep only the app frame. Use a demo store with made-up data: no real shop names, customer data or merchant figures. No prices, plan names, "free" badges, reviews or claims like "save 10 hours".

Shopify asks for alt text but states no length; keep each under about 125 characters so screen readers read it in full.

| # | Screen | Caption (text on the image, optional) | Alt text |
|---|---|---|---|
| 1 | Overview | `See what you kept, after every cost` | `Overview with profit kept over the last 30 days, margin, change from the previous period and a daily profit chart` |
| 2 | Profit by channel | `Know which ad channels make you money` | `Table of ad channels with spend, attributed sales, profit after costs and profit per dollar of ads` |
| 3 | Product costs | `Your costs, filled in from Shopify` | `Product cost list with costs read from Shopify, inline editing and an option to set missing costs as a percent of price` |
| 4 | Ad spend import | `Bring in ad spend with a CSV` | `Ad spend import screen with a Meta Ads CSV loaded and the date and spend columns detected` |
| 5 | Monthly P&L | `A monthly P&L, ready to export` | `Monthly profit and loss report showing sales, each cost line and profit by month, with a CSV export button` |
| 6 | What if planner | `Try a change before you make it` | `Planner with sliders for ad spend, prices and product costs and the projected monthly profit they would give` |

Notes:
- Screenshot 6 shows a Growth-plan feature. Don't label it with the plan name or a price in the image; the Pricing section says which plan includes it.
- Screenshot 1 must differ from the feature image (a reported rejection reason).
- If you add captions, keep them as a short line above the UI in Schibsted Grotesk on the fog-grey canvas, sentence case, no emoji.

## 9. Search terms

Limit: up to 5 terms; complete words, one idea per term (no limit on length stated).

```
profit tracker
profit calculator
cost of goods sold
profit and loss
ROAS
```

Swap candidates to test after a month (check which terms bring installs with GA4 and the `surface_detail` parameter): `profit analytics`, `net profit`, `COGS`, `ad spend`.

## 10. SEO title tag and meta description (listing's search-engine fields)

Limits reported by developers: title 60 characters, description 160 characters.

Title:
```
Takehome: Real Profit Tracker for Shopify stores
```
48 / 60

Meta description:
```
See the profit your store keeps after product costs, shipping, payment fees, ad spend and monthly costs. Profit by channel, by product and a monthly P&L.
```
153 / 160

## 11. Categories and tags

- Primary: Store management > Operations > **Analytics** ("apps that analyze and generate insights or recommendations for a store").
- Secondary (optional, only if the reviewer accepts it): Store management > Finances > **Accounting**. The app keeps a P&L, but it is not bookkeeping software, so leave this off if a reviewer questions it.
- Don't pick Marketing and conversion > Advertising: that tag is for apps that run ad campaigns.
- After choosing the category, fill in the structured features it shows (up to 25). Tick only what the app does.
- Integrations field: leave it empty for now. Shopify says to list only direct integrations, and Takehome imports CSV files rather than connecting to Meta, Google or TikTok accounts.
- Sales channel requirements: none. The app has no theme or storefront extension, so don't tick "Merchant must have online store".

## 12. Pricing (managed pricing in the Partner Dashboard)

Billing method: **Recurring charge**, with the Free plan marked as free. Shopify lists the plans from lowest to highest by monthly price, in this order: Free, Pro, Growth. You can have up to eight public plans.

How the trial is shown: the first 14 days of every feature are handled inside the app (no Shopify approval screen, no charge), so Shopify won't show a trial on the Free card. Pricing must still disclose it accurately, so it goes in the Free plan's feature list below. Decision for the developer: leave "Free trial duration" at 0 days on Pro and Growth, so a merchant who upgrades on day 10 is not given a second trial and the listing stays consistent. If you'd rather give paid-plan trials, the Free plan line about 14 days has to match that.

"Plan name for merchant invoices" shows in full only up to 18 characters.

### Free
- Display name: `Free`
- Invoice name: `Takehome Free` (13)
- Price: free
- Features:
  - `All features free for your first 14 days, no approval needed`
  - `Profit for the last 7 and 30 days`
  - `Product costs, shipping rule, payment fees and monthly costs`
  - `Ad spend entry and CSV import`
  - `P&L for the current and last month`

### Pro
- Display name: `Pro`
- Invoice name: `Takehome Pro` (12)
- Price: $29 per month, with a yearly option of $290 per year (monthly with a yearly option)
- Free trial duration: 0 days (see the note above)
- Features:
  - `Everything in Free`
  - `90-day and 12-month profit views`
  - `Profit by ad channel`
  - `12-month P&L with CSV export`
  - `Up to 1,500 orders a month`

### Growth
- Display name: `Growth`
- Invoice name: `Takehome Growth` (15)
- Price: $79 per month, with a yearly option of $790 per year
- Free trial duration: 0 days
- Features:
  - `Everything in Pro`
  - `Unlimited orders`
  - `What if planner for prices, product costs and ad spend`

Pricing details / additional charges text (if the form asks):
```
Every new install gets all features for 14 days at no charge and with no approval screen. After that, stay on Free or choose Pro or Growth. Paid plans are billed through your Shopify invoice. Change plans or cancel anytime from the app, or by uninstalling.
```

Things to check in the app before submitting (Shopify requirement 1.2):
- Merchants can upgrade and downgrade inside the app without contacting support or reinstalling.
- Charges show on the merchant's app charge history page.
- On reinstall, the app correctly asks for plan approval again.
- Tick "Free for partners and developers" on paid plans so reviewers and other partners can test on development stores.
- Order counting for the Pro limit (1,500 a month) needs a clear message in the app when a store passes it, and the listing must not hide that limit (it's in the Pro bullets above).

For founding stores and agency clients: managed pricing allows unlimited private plans (each store can see up to eight), shown only to the store domains you authorize. A private `Founding` plan is a clean way to give beta stores Pro at no cost (see LAUNCH_PLAN.md).

## 13. Demo store

Field: Demo store URL (optional but recommended). Link to a development store page that shows the app in use, with short instructions.

- Set up a development store with the app installed and 60 to 90 days of test orders across several products, with cost per item filled in for most variants and a few left blank.
- Add sample ad spend for Meta, Google and TikTok (one month entered by hand, one imported from a CSV), a shipping rule and three monthly costs (for example apps $120, staff $1,500, rent $400).
- Make some test orders with UTM links (`utm_source=facebook`, `utm_source=google`, `utm_source=tiktok`) so Profit by channel has data.
- Instruction text: `Open Takehome from Apps in the admin. Start on Overview, then open Profit by channel and the Monthly P&L.`

## 14. Screencast for app review

Required. In English (or with English subtitles), on YouTube, Vimeo or Loom (unlisted), showing onboarding and every core feature step by step. A developer reports 60 to 90 seconds was enough; Shopify states no length. Suggested order:

1. Install from the Partner Dashboard test link on a fresh dev store; OAuth runs straight away and the app opens inside the admin.
2. First run: the app syncs orders and reads cost per item; show the screen while it syncs, then the Overview with profit.
3. Product costs: edit one cost inline, set missing costs to 40% of price, import a small CSV by SKU.
4. Settings: shipping rule, payment fees (note it uses Shopify Payments fees when Shopify reports them), add a monthly cost.
5. Ad spend: enter a monthly amount for Google, import a Meta Ads CSV, show the detected columns.
6. Profit by channel, Top products, Monthly P&L and CSV export.
7. What if planner: change ad spend and a price and show the projected monthly profit.
8. Billing: open the plan page, pick Pro (test charge), then downgrade to Free.
9. Uninstall, to show the app removes itself cleanly.

## 15. Testing instructions for Shopify reviewers

Shopify requires clear steps, the expected result for each, and working credentials if any are needed. Takehome uses Shopify login only, so no separate account is needed.

```
Takehome needs no separate account or login. It runs inside the Shopify admin and uses Shopify OAuth.

Setup
1. Install Takehome on a development store. If the store has no orders, create 5 to 10 test orders (Bogus Gateway or test mode is fine) for 2 or 3 products. Optional: set Cost per item on some of those variants in Products.
2. Open the app. OAuth runs first, then the app starts reading orders and product costs. A progress message shows while this first sync runs; profit appears when it finishes, usually within a minute or two for a small store.

What to test
3. Overview: a "You kept" figure for the last 30 days, margin, change vs the previous period, the ribbon of where sales went, and a daily chart. Use the period switch to try 7 days, 90 days and 12 months.
4. Product costs: costs from Shopify appear automatically. Edit a cost inline, or use "Set missing costs" with a percent of price. Profit on Overview updates.
5. Settings: change the shipping rule, payment fee estimate, or add a monthly cost such as "Apps, $50". Profit updates.
6. Ad spend: enter a monthly amount for one channel, or import a CSV exported from Meta Ads Manager, Google Ads or TikTok Ads. The date and spend columns are detected. A sample CSV is linked on the import screen.
7. Profit by channel: orders placed with UTM parameters (for example a storefront URL with ?utm_source=facebook) are grouped by channel using Shopify's order attribution. Orders without a source appear as Direct.
8. Monthly P&L: shows each month; Export CSV downloads the report.
9. What if planner: change ad spend, prices or product costs and see projected monthly profit.

Billing
10. Every new install has all features for 14 days with no charge and no approval screen. To test billing, open Plan in the app and choose Pro or Growth; a test charge approval appears. You can downgrade to Free from the same page. Paid plans are set as free for partner development stores.

Data and privacy
11. The app stores order totals, line items, product costs, ad spend entries and the shop domain. It does not store customer names, emails or addresses. It subscribes to customers/data_request, customers/redact and shop/redact, and deletes all shop data as soon as the app is uninstalled (and again on shop/redact).

Emergency contact: [developer name], support@YOURDOMAIN
```

Also fill in the emergency developer contact in the Partner Dashboard (requirement 4.5.6).

## 16. Support and links

- Support email: `support@YOURDOMAIN` (required).
- Help links (optional, link to dedicated pages, not the landing page): FAQ (`https://YOURDOMAIN/help`), changelog (`https://YOURDOMAIN/changelog`).
- Privacy policy URL: required. Publish PRIVACY_POLICY.md at `https://YOURDOMAIN/privacy`.
- Terms of service: optional for managed installation, but you're still responsible for merchant acceptance. A short terms page is worth adding with the privacy policy.
- Tracking: add a GA4 measurement ID (and optionally a Measurement Protocol secret) under Tracking information to get `shopify_app_install` events with the `surface_type` and `surface_detail` of each install.

## 17. Before you submit: technical checks the listing depends on

These came up in research and affect what the listing can promise:

- **Orders older than 60 days.** By default an app can read only the last 60 days of orders. The 90-day and 12-month views and the 12-month P&L need the `read_all_orders` scope, which Shopify must approve. Request it in the Partner Dashboard before submitting, or the Pro plan's 90-day and 12-month features won't work on existing orders.
- **Protected customer data.** Orders count as protected customer data, so the app needs approved access (Partner Dashboard > API access > Protected customer data access) even though it keeps no names, emails or addresses. Request only the order fields you use and leave the name, email, phone and address fields unchecked.
- **Scopes.** Done: `shopify.app.toml` asks only for `read_orders`, `read_all_orders`, `read_products` and `read_inventory`. Costs typed in Takehome stay in Takehome, so no write scope is needed.
- **Compliance webhooks.** Done: `customers/data_request`, `customers/redact` and `shop/redact` are subscribed in `shopify.app.toml` and handled in `app/routes/webhooks.compliance.tsx`.
- **Reviews.** Ask for reviews only with the App Bridge Reviews API, after real use, in neutral words, never during onboarding, and never in exchange for anything (no feature unlocks, discounts or free months). Shopify removes reviews from apps that break this rule (policy effective July 7, 2026).

---

## Sources

- Shopify App Store requirements: https://shopify.dev/docs/apps/launch/shopify-app-store/app-store-requirements
- Best practices for apps in the Shopify App Store (field limits, screenshots, pricing display, trial recommendation): https://shopify.dev/docs/apps/launch/shopify-app-store/best-practices
- App listing categories: https://shopify.dev/docs/apps/launch/app-store-review/app-listing-categories
- Managed pricing plans (eight public plans, private plans, invoice name length, card order): https://shopify.dev/docs/apps/launch/billing/shopify-app-pricing/plans
- Privacy requirements: https://shopify.dev/docs/apps/launch/privacy-requirements
- Privacy law compliance webhooks: https://shopify.dev/docs/apps/build/compliance/privacy-law-compliance
- Orders older than 60 days need approval: https://shopify.dev/changelog/apps-now-need-shopify-approval-to-read-orders-older-than-60-days
- Managing app reviews: https://shopify.dev/docs/apps/launch/marketing/manage-app-reviews
- Strengthening trust in App Store reviews (incentive ban): https://shopify.dev/changelog/strengthening-trust-in-app-store-reviews
- Tracking listing traffic: https://shopify.dev/docs/apps/launch/marketing/track-listing-traffic
- Developer report on feature count, exact screenshot size, SEO field limits and screencast length (not an official source): https://dev.to/amrita-labs/shopify-app-store-submission-14-things-i-wish-i-knew-before-my-first-submit-2oj6
