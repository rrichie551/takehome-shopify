# Draft: Takehome privacy policy

> **Draft for review. Not legal advice.** Have a lawyer review this before you publish it at `https://YOURDOMAIN/privacy`. Before publishing, also check every statement against what the app's code and database actually store and do. Fill in each `[BRACKETED]` placeholder. In particular, confirm:
> - the exact order fields stored (this draft lists the ones the feature set needs);
> - the hosting, database and email providers (the "Service providers" section);
> - the deletion timing. The app deletes everything as soon as it receives the `app/uninstalled` notice, so this draft says data is deleted at uninstall;
> - whether the landing site uses analytics or cookies (the "Our website" section).

Last updated: [DATE]

This policy explains what information Takehome collects when a Shopify store installs and uses the Takehome app, how we use it, and how it is deleted.

Takehome is operated by [LEGAL NAME] LLC, a Wyoming limited liability company ("we", "us"). Contact: support@YOURDOMAIN, [POSTAL ADDRESS].

## The short version

- Takehome works out your store's profit. To do that it reads orders and products from your Shopify store.
- We do not store your customers' names, email addresses, phone numbers or postal addresses.
- We don't sell data, share it for advertising, or use it to train AI models.
- When you uninstall, all of your store's data is deleted straight away, as soon as Shopify tells the app it was uninstalled.

## Information we collect

When you install Takehome, Shopify gives the app access to your store through Shopify's API, with the permissions you approve on install. We store only what the app needs to calculate profit:

**Store information**
- Your shop's myshopify domain, shop name, currency and time zone.
- An access token issued by Shopify, which lets the app read your store's data. It is stored [encrypted].
- Your plan with Takehome and billing status, as reported by Shopify.

**Order information**
- For each order: order ID, date, totals (sales, discounts, shipping charged, taxes, refunds), payment gateway and transaction fees where Shopify reports them, and the marketing channel or source Shopify attributes the order to (for example a UTM source).
- Line items: product, variant, SKU, quantity and price.
- We do not store the customer's name, email, phone number, or billing or shipping address. [Confirm: if the app stores a customer ID, say so here and explain why.]

**Product information**
- Products and variants, SKUs, prices, and cost per item as set in Shopify.

**Information you enter in Takehome**
- Product costs you add or edit, or import from a CSV.
- Your shipping cost rule, payment fee settings and monthly fixed costs.
- Ad spend you enter by hand or import from CSV exports from Meta, Google or TikTok Ads. Takehome does not connect to your ad accounts.
- Plans you save in the What if planner.

**Support messages**
- If you email support, we keep your name, email address and the content of your messages so we can answer you.

**Technical information**
- Basic logs (for example request times, errors and which app pages were opened) to keep the app working and secure. [Describe any product analytics tool here, or remove this line if none.]

## How we use it

- To calculate and show your profit, margins, profit by ad channel and by product, and your monthly P&L.
- To produce the CSV exports you ask for.
- To provide support, fix problems and improve the app.
- To manage your subscription, which Shopify bills on your Shopify invoice. We never see or store your card details.
- To send you service messages about your account (for example trial or billing changes). [If you plan to send product news by email, add how merchants opt out.]

We do not sell your data or share it for advertising. We do not use your store's data to train AI models.

## Who we share it with

We share data only with service providers who help us run the app, under contracts that limit what they can do with it:

- [HOSTING PROVIDER], to host the app and its database ([REGION]).
- [EMAIL PROVIDER], to send and receive support email.
- Shopify, which provides the platform, the API and billing.

We may also disclose information if the law requires it, to protect our rights or users, or as part of a sale or merger of the business (in which case this policy would continue to apply to the data).

## Your customers' personal information

Takehome reads orders through Shopify's API, and orders can contain customer details. We don't keep those details. Takehome supports Shopify's privacy webhooks:

- `customers/data_request`: because we don't store customer personal information, we confirm to the store owner that we hold no personal data for that customer [or provide what we hold, if a customer ID is stored].
- `customers/redact`: we delete any data linked to that customer [describe what, if anything].
- `shop/redact`: we delete all data for the store (see below).

For data about your customers, you, the merchant, decide how it is used, and we process it on your behalf to provide the app.

## How long we keep it, and deletion

- While Takehome is installed, we keep your store's data so the app can show history (up to 12 months of orders, or more if you have it).
- When you uninstall, the app deletes all of your store's data as soon as Shopify notifies it of the uninstall: orders, products, costs, ad spend, settings and the access token. If anything were left, Shopify's `shop/redact` request, sent 48 hours later, deletes it again.
- Backups that contain your data are overwritten within [X] days.
- Support emails are kept for [X months] and then deleted.
- To have your data deleted without uninstalling, email support@YOURDOMAIN from the store owner's email address.

## Security

Data is sent over encrypted connections (HTTPS). Access tokens are stored [encrypted], and access to production systems is limited to [the owner / named staff]. No system is perfectly secure. If a breach affects your data, we will tell you without undue delay and as the law requires.

## Your rights

Depending on where you live (for example under the GDPR in the EU and UK, or the CCPA in California), you may have the right to access, correct, delete or get a copy of your personal information, and to object to some uses. Email support@YOURDOMAIN to make a request. We will reply within 30 days. You can also complain to your local data protection authority.

## International transfers

Our servers are in [COUNTRY/REGION]. If you are outside that region, your store's data is transferred there. [Lawyer: add the transfer mechanism, for example standard contractual clauses, if you serve EU or UK merchants.]

## Our website

[If `YOURDOMAIN` uses analytics or cookies, describe them here, for example: "Our website uses [Google Analytics] to count visits. You can block it with your browser settings." If not, say: "Our website does not use cookies or analytics."]

## Children

Takehome is a business tool for Shopify store owners and is not meant for anyone under 16.

## Changes

If we change this policy in a way that matters, we'll update the date above and tell installed stores in the app or by email before the change takes effect.

## Contact

[LEGAL NAME] LLC
[POSTAL ADDRESS]
support@YOURDOMAIN
