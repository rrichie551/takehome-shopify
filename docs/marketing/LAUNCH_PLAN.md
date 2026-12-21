# Takehome: zero-budget 90-day launch plan

Goal for day 90: about 150 installs, 50 or more stores that finished setup, 20 to 30 paying stores, and at least 5 genuine App Store reviews. Those are planning guesses, not forecasts. They also happen to match what Shopify asks before it reviews an app for "Built for Shopify" (50 net installs from active paid-plan shops and at least 5 reviews), so they're worth aiming at.

Every tactic below costs nothing but time. Where a step reaches other people (an email, a post, a DM), the owner sends it personally after reading it. Nothing here should be automated or sent in bulk.

The model is Profit AI from Starter Story video 049. Jack launched it with a free plan that includes a 30-day trial of the paid plan, gave free access to a handful of brands he already knew as beta testers, grew mostly by word of mouth, and only later started cold email. One warning from that video: in its early months Profit AI had about as many uninstalls (43) as installs (47). Setup and the first week of use matter as much as getting installs.

---

## 0. Before day 1 (finish these first)

- [ ] App approved and listed, using APP_STORE_LISTING.md. The `read_all_orders` scope and protected customer data access must be approved first, or the 90-day and 12-month views won't work for existing orders.
- [ ] Privacy policy at `/privacy` and support page at `/help` (drafts: PRIVACY_POLICY.md, SUPPORT.md). Landing page live (LANDING_COPY.md).
- [ ] A private `Founding` plan in managed pricing (Partner Dashboard > app > Pricing > private plans). It's free, has Pro features, and is shown only to the store domains you add. You can make up to eight private plans visible per store.
- [ ] GA4 measurement ID added under the listing's tracking information, so each install shows its `surface_type` and `surface_detail` (search, category, direct link and so on).
- [ ] UTM links for every channel in this plan, all pointing to the App Store listing: `?utm_source=reddit`, `?utm_source=x`, `?utm_source=tiktok`, `?utm_source=email`, `?utm_source=calculator` and so on.
- [ ] Reviews API prompt built (section 3), plus the in-app trial and upgrade moments (section 4).
- [ ] A one-page metrics sheet (section 11), started on day 1.
- [ ] A demo store with made-up data, for screenshots, videos and posts. Never show a real merchant's numbers without written permission.

---

## 1. Founding stores (weeks 1 to 4)

Find 10 to 20 small Shopify brands that run ads and don't already know their profit. Their job is to use the app and tell you where it's wrong or confusing. Yours is to fix it within days.

### The offer

- Takehome Pro (or Growth, if they spend a lot on ads) free for 3 months through the private Founding plan. After that they pick any plan, including Free. Nothing renews by itself.
- In return: a 20-minute setup call (screen share, entering costs together) and a 15-minute feedback call in week 3. Plus permission to email them a short question now and then.

**What not to offer.** Don't tie the free months, or anything else, to a review, even an honest one. Since July 2026 Shopify's review policy has banned "offering, unlocking, or withholding app features in exchange for a merchant leaving a review". Apps caught doing it have a large share of their reviews removed. Founding stores get the same neutral in-app review prompt as everyone else (section 3), and nothing depends on whether they answer it.

**Quotes on your own site.** You can ask a founding store whether you may quote them on the landing page. Get their permission in writing. Because they got free access, the US FTC Endorsement Guides require you to say so next to the quote ("Takehome gave this store free access during its beta"). Never put quotes in the App Store listing itself, which Shopify doesn't allow.

### Where to find them (free)

1. **People you already know.** Friends or past clients with Shopify stores, and anyone in your contacts who runs ads for one. Jack's first users were brands he already consulted for. This is your fastest source.
2. **People asking for this out loud.** Search Reddit (r/shopify, r/ecommerce, r/FacebookAds, r/PPC) and the Shopify Community for "profit", "COGS", "ROAS", "break even" and "P&L". Answer the question properly in the thread first (section 6). Mention Takehome only if they ask what you use, or if the forum allows it. Shopify Community bans unsolicited private messages, so don't DM people there.
3. **Founders who post in public.** Look on X and LinkedIn for small DTC founders who share revenue or ad screenshots. Reply usefully for a week before you offer anything.
4. **Small Shopify agencies and freelance media buyers.** One agency can bring 3 to 5 client stores (section 10).
5. **Cold email (section 9)**, once the owner has approved the drafts and the list.

### Running the program

- Keep a simple sheet with each store's domain, contact, monthly orders, ad channels, setup date, call dates and the problems they hit.
- Do setup on a call. Watch where they get stuck, and fix the top problem the same week.
- Send each founding store one short update per week while they're in the program: "Fixed the thing you hit: X. Next: Y."
- At day 30 and day 75 ask one question by email: "Would you be disappointed if Takehome went away? Why?" Answers of "very disappointed" from at least 4 in 10 stores are a good sign you're ready to push harder on getting installs.
- In week 12, about two weeks before their free months end, tell them plainly what happens next: "Your free Pro months end on [date]. You'll move to Free unless you pick a plan, and nothing is charged automatically."

---

## 2. App Store SEO (ongoing)

The listing copy, the five search terms and the category are in APP_STORE_LISTING.md. After launch:

- **Search terms.** In week 4 and week 8, look at GA4's install events by `surface_detail` to see which search terms brought installs. Swap a term that brought none for one of the spares (`profit analytics`, `net profit`, `COGS`, `ad spend`).
- **Outside traffic.** Shopify says traffic from outside the App Store helps an app's ranking, and steady outside traffic can put it in "Trending apps". Every link in this plan should point at the listing (with UTMs) or at a landing page that links to it.
- **Reviews.** The number of reviews, how recent they are and their rating all count for ranking. Reply to every review within two days, in a calm voice. For a bad one, say what you've fixed or offer a call. Never argue.
- **Listing conversion.** Check listing views against installs in the Partner Dashboard every week. If fewer than about 1 in 10 viewers install, test a new first screenshot or feature image before you change the copy.
- **Changelog.** Ship something visible every week or two and log it at `/changelog`. Recent updates help with trust, and each one gives you something to post about.

---

## 3. In-app review requests

Use only the App Bridge Reviews API (`shopify.reviews.request()`). It shows Shopify's own review modal and handles timing limits itself. Ask only after real use, in neutral words, and with nothing given or held back.

Ask at one of these moments, whichever happens first, and only once:

1. The store has costs set (the activation measure in section 11) and has opened the Overview on at least 3 different days in its first 3 weeks.
2. Just after a P&L CSV export finishes.
3. When a full month closes and the P&L for that month is first viewed.
4. Right after you resolve a support question and the merchant thanks you (send the request from the app on their next visit, not by email).

Never ask during setup, during the first sync, on the pricing or plan screen, in the last days of the trial, or straight after an error. If the API reports the modal was not shown (cooldown or already reviewed), don't try again for 60 days.

Optional neutral line on the Overview after one of the moments above: "Is Takehome useful to you? A review on the Shopify App Store helps other store owners find it." with a button that calls the API. Keep it dismissible and show it once.

---

## 4. Getting paid without interrupting anyone

The trial is the main sales tool. Every install has everything for 14 days with no approval screen, so the merchant sees their own profit, by channel and over 12 months, before any paywall.

- **Day 1 to 3.** No upgrade messages at all. The only goal is getting costs set (the activation metric).
- **Day 10.** One calm line at the top of the Overview: "Your full access lasts until [date]. After that you keep 7 and 30 days, costs and this month's P&L for free." Link: "Compare plans".
- **Day 14.** The trial ends. Show one summary card once: what they saw ("Your best channel this month was Google, at $1.84 profit per $1 of ads") and what Pro keeps (90 days, 12 months, profit by channel, export). Buttons: "Keep Pro" and "Stay on Free". Make "Stay on Free" as easy to press as the upgrade button.
- **Locked views.** On Free, the 90-day, 12-month and channel views show a blurred outline of the store's own data with one line: "Profit by channel is part of Pro." No pop-ups, countdowns or repeated reminders.
- **Yearly plans.** At the upgrade step, show monthly and yearly side by side: $290 a year costs the same as about 10 months of Pro.
- **Growth.** Offer Growth only where it fits: a store that passes 1,500 orders a month on Pro, or one that opens the What if planner preview. Say when a store is about to pass the limit before it does ("You've had 1,310 orders this month. Pro covers 1,500.").
- **Cancelling.** Downgrading is one click from the Plan page. Ask one optional question on the way out ("What made you switch?", with 4 choices and a text box). A free plan that stays installed brings people back later.

---

## 5. SEO with free calculators and articles

Pattern from PepIQ (video 11): free calculators and plain answers to questions people ask on Reddit, each leading to the app. It took that founder 6 to 7 months to pay off, so start in week 2 and keep publishing.

Build each calculator as one static page on the landing site (plain HTML and JavaScript, no sign-up, no email gate). Each page has the calculator at the top, a short explanation with one worked example, an FAQ, and one line at the bottom: "Takehome does this for every order in your store, using your real costs." with a link to the listing.

Keyword research tools that cost nothing: Google Search Console (after the site is live), Google Keyword Planner (free with a Google Ads account, no ad spend needed), Google autocomplete and "People also ask", and Reddit search. Check search volume for each idea before you build it. The keywords below are starting points, not measured volumes.

| # | Page | Target keyword | Notes |
|---|---|---|---|
| 1 | Shopify profit margin calculator | `shopify profit margin calculator` | Price, product cost, shipping, payment fee, ad cost per order. Shows margin and profit per order. |
| 2 | Break-even ROAS calculator | `break even roas calculator` | From margin, find the ROAS where ads stop losing money. The Profit AI spreadsheet had a calculator just for this. |
| 3 | Shopify Payments fee calculator | `shopify payment fees calculator` | Order value, percent and fixed fee by Shopify plan. Keep the fee table dated and sourced, and update it when Shopify changes prices. |
| 4 | POAS calculator (profit on ad spend) | `poas calculator`, `profit on ad spend` | Matches the app's "profit per $1 of ads". |
| 5 | Contribution margin calculator | `contribution margin calculator ecommerce` | Explains the difference between gross margin and what's left after shipping, fees and ads. |
| 6 | Maximum CPA calculator | `max cpa calculator`, `how much can i pay to acquire a customer` | From profit per order and target margin. |
| 7 | Free Shopify P&L template (Google Sheets) | `shopify profit and loss template`, `ecommerce p&l template` | A clean sheet that anyone can copy, with no email needed. This mirrors the spreadsheet Profit AI grew out of. Link to the app as "the version that fills itself in". |
| 8 | Markup vs margin calculator | `markup vs margin calculator` | Lots of searches. Short, clear and evergreen. |
| 9 | Article: how to find cost per item for every product in Shopify | `shopify cost per item`, `how to add cogs in shopify` | Step-by-step guide with screenshots of Shopify's own admin. Good for people who've just installed, too. |
| 10 | Article: why your ROAS looks good and you still lose money | `good roas but no profit`, `roas vs profit` | Worked example with made-up numbers. This is the main idea behind the product. |

Later: one page per ad channel ("Is my TikTok ad spend profitable?") and per expense ("How to account for Shopify app costs in your P&L"). Write only pages a person would actually want to read, with nothing duplicated.

Publish 1 page a week from week 2. Submit the sitemap in Google Search Console. Link each new page from the page before it. Share each calculator once wherever it fits (sections 6 and 7).

---

## 6. Reddit and Shopify Community

Rule of thumb: about 9 in 10 of your posts and replies should be plain help with no mention of Takehome. Before posting in any subreddit, read its current rules in the sidebar. I couldn't open Reddit's rule pages from here, so check each one yourself; the notes below come from a third-party guide and Shopify's own pages.

| Place | What to do there | Watch out for |
|---|---|---|
| r/shopify | Answer questions about COGS, fees, ROAS and profit with full worked answers. | Reported to ban direct self-promotion, affiliate links and "review my store" posts. Posting links unprompted gets posts removed and repeat offenders banned. |
| r/ecommerce | Longer answers about margin, P&L and pricing. | Reported to have strict rules on blog links and promotional posts. |
| r/FacebookAds, r/PPC, r/TikTokAds | Break-even ROAS and POAS answers. Share calculator results as screenshots in the reply. | Link the calculator only if someone asks, or the subreddit allows tool links. |
| r/smallbusiness, r/Entrepreneur | Occasional founder posts about building the app. | Strict on self-promotion. Some need an older account with karma. |
| r/SaaS, r/SideProject, r/indiehackers | Build-in-public posts with real numbers and lessons. | These are usually more open to "I built this" posts. Still check each subreddit's rules. |
| Shopify Community (community.shopify.com) | Answer threads about reports, profit, costs and analytics. | Guidelines ban spam, gaming the system, multiple accounts and unsolicited private messages. Don't revive old threads with a pitch: Shopify says posts that bring back old topics must explain why they answer the question, and they're often removed. |
| Shopify developer community (community.shopify.dev) | Ask and answer technical questions. Good for meeting other app developers (section 10). | It's for developers, not merchants. Don't market there. |

How to post without spamming:

- Use one account under your own name, with a profile that says "I build Takehome, a Shopify profit app". That's your disclosure, and say it in a post whenever the app comes up.
- Answer the whole question in the post itself. The reader should never need your link.
- Mention the app only when someone asks for a tool, and name one or two other options too.
- Never write "I found this great app" about your own product, and never ask friends to upvote.
- Spend 15 minutes a day: 2 or 3 useful replies.
- Once a month in places that allow it, post something useful you made: a calculator, the P&L template, or a write-up such as "What 15 small stores taught me about break-even ROAS" (using anonymous, aggregated numbers you have permission to share).

---

## 7. Build in public on X and LinkedIn

Post 4 or 5 times a week on X and 2 or 3 times a week on LinkedIn. Use the owner's own account, not a brand account. People follow a person.

What to post:

1. **Weekly numbers every Monday.** Installs, active stores, paying stores, MRR and churn, with one lesson. Plain numbers, good weeks and bad.
2. **What you built and why.** A short screen recording of one feature, from the demo store.
3. **Profit lessons with example numbers.** A store-sized example of break-even ROAS, fees or shipping eating margin. Link a calculator once in a while.
4. **Questions.** "Shopify owners: how do you count app subscriptions in your profit?" Replies become future features and articles.
5. **Honest mistakes.** A bug, an onboarding change that didn't work, a feature you dropped.

Example posts:

> Week 3 of Takehome. 41 installs, 22 stores set up their costs, 4 paying. The biggest drop-off is the product cost screen, so this week it fills missing costs as a % of price in one step. Will report whether it helps.

> A store does $40,000 in sales and its ads show a 3x ROAS. After product costs, shipping, payment fees and $6,000 of monthly costs, it kept $1,900. ROAS isn't profit. Here's the break-even math: [calculator link]

> I'm building a Shopify profit app with no marketing budget. Rule I set myself: no feature ships unless a store owner asked for it on a call. 9 of the 12 things on the roadmap came from 6 calls.

(Replace these numbers with real ones before posting. Never make up traction.)

Reply thoughtfully to 10 posts a day by DTC founders, media buyers and other app builders. Replies bring more followers early on than your own posts do.

---

## 8. TikTok and Instagram Reels slideshows

The format comes from Stacker (video 7): photo slideshows posted 2 to 3 times a day. Start with one post a day on one TikTok account and the same slides on Instagram Reels. Make them with Canva's free plan or CapCut, in the app's colours (deep viridian #0F6E59, fog grey #EEF1F2, white). Use a large serif number on each slide, and keep text to 15 words or fewer per slide.

Each slideshow uses made-up example numbers and says so on the first or last slide ("Example store"). The last slide always gives the same soft call to action. Don't use trending audio that you're not allowed to use for business; TikTok's Commercial Music Library is free for this.

**Script 1: "What a $50,000 month really keeps"**
1. My store made $50,000 last month. Here's what I took home. (example store)
2. Product costs: −$17,500
3. Shipping: −$4,800
4. Payment fees: −$1,600
5. Ads: −$14,000
6. Apps, staff, rent: −$6,200
7. What I kept: $5,900. That's 11.8 cents of every dollar.
8. I track this every day with Takehome on Shopify. (link in bio)

Caption: Revenue is what you sell. Profit is what you keep. Example numbers.

**Script 2: "Your ROAS is lying to you"**
1. 3x ROAS and still losing money? Here's how.
2. Sell a $60 product. Ads cost $20 per sale. ROAS is 3x.
3. Product cost: $24
4. Shipping: $8
5. Payment fees: $2
6. $60 − $24 − $8 − $2 − $20 = $6 a sale, before rent, staff and apps.
7. With monthly costs, that sale may lose money.
8. Your break-even ROAS here is 2.3x. Free calculator in bio.

**Script 3: "The 5 costs most Shopify owners forget"**
1. 5 costs that quietly eat your Shopify profit
2. 1. Payment fees on every order, refunds included
3. 2. Shipping you pay when it shows as free to the buyer
4. 3. App subscriptions (add them up, it's often hundreds)
5. 4. Products with no cost per item set in Shopify
6. 5. Ad spend on channels that only look profitable
7. Add them all up once a month, or let an app do it daily.
8. Takehome adds all five for you. (link in bio)

**Script 4: "Which ad channel actually pays?"**
1. I spent on 4 ad channels last month. Only 2 made money. (example store)
2. Meta: $6,000 spent → $1.40 profit per $1
3. Google: $3,000 spent → $2.10 profit per $1
4. TikTok: $2,500 spent → −$0.30 per $1 (lost money)
5. Pinterest: $800 spent → −$0.15 per $1 (lost money)
6. That's profit after product costs, shipping, fees and the ads themselves.
7. So I'm moving TikTok and Pinterest money to Google.
8. See this for your own store with Takehome. (link in bio)

Check the arithmetic on every slide before posting. In script 4, "profit per $1" must mean exactly what the app's Profit by channel column means; if the app's profit figure doesn't subtract the ad spend, reword slide 6 to match.

**Script 5: "I turned my profit spreadsheet into a Shopify app"** (build in public)
1. I got tired of updating my profit spreadsheet every Sunday.
2. So I built the spreadsheet into a Shopify app.
3. It reads cost per item straight from Shopify.
4. It adds shipping, fees, ads and monthly costs.
5. It shows where every dollar of sales went.
6. And one number: what you kept.
7. It's called Takehome. 14 days of everything, then a free plan.
8. Tell me what it gets wrong. I read every comment.

Pricing words like "free" are fine on TikTok and your own site. They're banned only in the App Store listing's images.

Reply to comments with short video or slide replies, the way Go Tall did (video 43): someone asks "what about returns?", and the next slideshow answers it.

---

## 9. Cold email to small Shopify brands

**Nothing goes out until the owner has read and approved the list and each message.** Send by hand from the owner's own mailbox, 10 to 20 a day at most, each one personalized. No bought lists, no scraping, no tracking pixels, no automated sequences at first.

### CAN-SPAM checklist (US law; FTC guidance)

Each separate email that breaks the law can cost more than $50,000 in penalties, so follow all of these:

- True "From", "To" and "Reply-To" details, naming you and the company.
- A subject line that matches what the email says.
- Say clearly that it's an advertisement. A plain line works, such as "This is a one-off note about my app."
- A valid postal address: a street address, a registered USPS PO box or a registered private mailbox. Check whether your Wyoming registered agent's address may be used for this and will forward mail. If not, a PO box is the one small cost in this plan.
- A clear way to opt out (for example "Reply 'no thanks' and I won't email again"). Honour it within 10 business days, keep it working for at least 30 days, and never ask for more than a reply.
- Keep a do-not-contact list and check every address against it before sending.

Other rules to know: Shopify Community bans unsolicited private messages, so never take addresses from there. If you email anyone in the EU, UK or Canada, stricter consent laws apply (GDPR and PECR, CASL). The simplest approach is to email US stores only.

### Who to email

Small US Shopify brands (roughly 100 to 1,500 orders a month) that clearly run ads, use a business address published on their own website's contact page, and haven't heard from you before. Look for brands you've seen advertising on Meta or TikTok (the Meta Ad Library is free to search) and small brands that founders post about on X.

### Drafts (plain text, under 100 words)

**Draft 1: founder to founder**

Subject: Profit at [Store name]

Hi [first name],

I saw [specific detail: your TikTok ad for the linen apron / your restock post]. Quick question: do you know what you kept last month after product costs, shipping, fees and ads?

I built Takehome, a Shopify app that works that out from your orders and shows it per ad channel. Every store gets 14 days of everything, then a free plan.

If it's useful: [listing link]. If not, no worries.

[Your name], Takehome
This is a one-off note about my app. Reply "no thanks" and I won't email again.
[Postal address]

**Draft 2: for stores spending on several ad channels**

Subject: Which of your ad channels makes money?

Hi [first name],

You're running ads on [Meta and TikTok], so here's one thing worth checking: profit per $1 of ads on each channel, after product costs, shipping and fees, not just ROAS.

Takehome, my Shopify app, works this out from Shopify's own order attribution. Setup takes about 10 minutes if your cost per item is already in Shopify.

Want me to walk you through it on your store? 15 minutes, no charge.

[Your name], Takehome
This is a one-off note about my app. Reply "no thanks" and I won't email again.
[Postal address]

**Draft 3: a free tool first (no product ask)**

Subject: Break-even ROAS for [Store name]

Hi [first name],

I made a free break-even ROAS calculator for Shopify stores: [calculator link]. Enter a product's price, cost and shipping, and it tells you the ROAS where ads stop losing money.

If you'd like the same for every order automatically, that's what my app Takehome does. Either way, I hope the calculator helps.

[Your name], Takehome
This is a one-off note about my app. Reply "no thanks" and I won't email again.
[Postal address]

Send at most one follow-up, 5 to 7 days later, two lines long, and only if they didn't opt out. Track replies, calls and installs from each draft in the metrics sheet.

---

## 10. Partnerships with Shopify agencies and experts

Agencies, freelance media buyers and ecommerce bookkeepers each look after many stores, and profit is the number their clients ask about. Find them in the Shopify Partner Directory (filter by services such as marketing or store management, and by smaller agencies), on LinkedIn, and among people who answer profit and ROAS questions on Reddit or X.

What to offer (all free to you):

- **Free use on their own stores.** Paid plans are set as free for partner development stores, so agencies can try Takehome without paying.
- **A private plan for their clients**, for example 3 months of Pro free or Growth at the Pro price for the first year, made visible only to the store domains they send you.
- **A shared report template.** The monthly P&L CSV, formatted to drop into their client report.
- **Co-written content.** One article or calculator with their name on it ("Break-even ROAS for apparel brands, with [Agency]"), linked from both sites.
- **Revenue share (only once there's revenue).** For example 20% of what referred stores pay in their first 12 months, paid manually each month. Write the terms down in a one-page agreement, and have the agency disclose the arrangement when they recommend you (FTC Endorsement Guides). There's nothing to pay until a referred store pays.

Other app developers: apps for inventory, shipping, reviews or email marketing serve the same stores. Offer to swap a mention in each other's help docs or newsletters, or write a joint guide. Only say "works with" an app once there's a real integration.

Short first message to an agency (owner sends, after approval):

> Hi [name], I build Takehome, a Shopify app that shows a store's profit after product costs, shipping, fees, ads and monthly costs, with profit per ad channel. Several of your clients look like a fit. Could I set it up free on one of your client stores this month and get your honest take? If your clients find it useful, I'd like to offer them a private plan.

Aim for 2 or 3 agencies by day 90, not 20. One active agency is worth more than a long list.

---

## 11. Weekly metrics

Keep one row per week in a sheet. Most of this comes from the Partner Dashboard and your own database.

| Metric | Definition | Where it comes from | Rough early target |
|---|---|---|---|
| Listing views | App Store listing page views | Partner Dashboard, GA4 | Rising week to week |
| Listing conversion | Installs ÷ listing views | Partner Dashboard | 10% or more |
| Installs, by source | New installs, split by `surface_type` / UTM | Partner Dashboard, GA4 | 10 to 20 a week by month 2 |
| Uninstalls | Uninstalls this week | Partner Dashboard | Fewer than half of installs |
| Activation (costs set) | Share of new installs where 80% or more of the variants sold in the last 30 days have a product cost, within 3 days of install | App database | 60% or more |
| Time to first profit | Minutes from install to first Overview with costs set | App database | Under 15 minutes |
| Weekly active stores | Stores that opened the app on at least 1 day this week | App database | Track |
| Preview-to-paid | Share of stores reaching day 14 of the trial that are on Pro or Growth by day 30 | App database, billing | 10 to 20% |
| Paying stores and MRR | Active paid subscriptions; yearly plans counted as price ÷ 12 | Partner Dashboard (earnings), billing | Track |
| Paid churn | Paid stores that downgraded or uninstalled this month ÷ paid stores at the start of the month | Billing | Under 8% a month |
| Reviews | New reviews and average rating | Partner Dashboard | 5 or more by day 90 |
| Support | Questions received, median first reply time | Support inbox | Reply within 1 business day |

The targets are guesses to compare against, not benchmarks from data. Change them after the first month.

Each Monday, write one sentence: "This week the biggest problem was ___, so this week I'll ___." Post the numbers on X (section 7).

---

## 12. Week-by-week checklist

**Week 1 (launch)**
- [ ] Finish section 0.
- [ ] Write the list of 30 people you know with Shopify stores or clients. Message the first 10 personally.
- [ ] First X and LinkedIn post: what Takehome is and why you built it.
- [ ] Set up the TikTok account. Post script 5.
- [ ] Start the metrics sheet.

**Week 2**
- [ ] 5 or more founding stores set up on calls. Fix the top problem by Friday.
- [ ] Publish calculator 1 (profit margin) and submit the sitemap.
- [ ] Daily: 2 or 3 helpful Reddit or Shopify Community replies, 10 replies on X, 1 slideshow.
- [ ] Owner reviews and approves the cold email drafts and postal address.

**Week 3**
- [ ] 10 or more founding stores. First feedback calls.
- [ ] Publish calculator 2 (break-even ROAS).
- [ ] Test the in-app review prompt and the day 10 and day 14 trial messages on the demo store.
- [ ] First weekly-numbers post.

**Week 4**
- [ ] 15 to 20 founding stores.
- [ ] Day 30 question to the earliest founding stores ("Would you be disappointed...").
- [ ] Look at GA4 search terms. Swap one if it brought nothing.
- [ ] Send the first 10 approved cold emails (draft 3 first). Log replies.
- [ ] Publish article 9 (cost per item in Shopify).

**Week 5**
- [ ] Ship the top request from founding stores. Post about it.
- [ ] Publish calculator 3 (Shopify Payments fees).
- [ ] Find 10 candidate agencies or freelancers. Send the first 3 messages (after approval).
- [ ] 10 to 20 approved cold emails a day, on weekdays.

**Week 6**
- [ ] Publish the P&L Google Sheets template (page 7) and share it once in each place that allows it.
- [ ] Reply to every App Store review so far.
- [ ] Review the slideshows: which hooks got the most views? Make 3 more like the best one.

**Week 7**
- [ ] Publish calculator 4 (POAS).
- [ ] First agency client store set up.
- [ ] One build-in-public post on r/SaaS or r/SideProject with honest numbers (check the rules first).

**Week 8**
- [ ] Look at search terms again and at listing conversion. Test a new first screenshot if conversion is under 10%.
- [ ] Publish article 10 (good ROAS but no profit).
- [ ] Look at the paid churn reasons from the downgrade question and fix the top one.

**Week 9**
- [ ] Publish calculator 5 (contribution margin).
- [ ] Ask founding stores for permission to quote them on the landing page, with the free-access disclosure.
- [ ] Second agency, or a content swap with another app developer.

**Week 10**
- [ ] Publish calculator 6 (max CPA).
- [ ] Write up "What 15 stores taught me about profit" (anonymous, aggregated, with permission) and share it.
- [ ] Check activation. If it's under 60%, spend the week on setup instead of new features.

**Week 11**
- [ ] Day 75 question to founding stores.
- [ ] Publish calculator 8 (markup vs margin).
- [ ] Look back at cold email: which draft got replies? Rewrite the weakest one.

**Week 12**
- [ ] Tell founding stores, two weeks ahead, when their free months end and what happens next.
- [ ] Count net installs from paid-plan shops and reviews against the Built for Shopify thresholds (50 and 5). If close, read the Built for Shopify requirements in full, including the performance and design rules and the analytics category rule about web pixels.

**Week 13 (day 90)**
- [ ] Write a 90-day review: what brought installs, what brought paying stores, what to stop.
- [ ] Plan the next 90 days around the one or two channels that worked. Drop the rest.

---

## Sources

- Starter Story video 049 (Profit AI) transcript, and the Starter Story apps analysis (Stacker, PepIQ, Go Tall tactics), in the project files.
- Shopify, About marketing your app (outside traffic, Trending apps, warnings on reviews and forum promotion): https://shopify.dev/docs/apps/launch/marketing/index
- Shopify, Strengthening trust in App Store reviews (incentive ban): https://shopify.dev/changelog/strengthening-trust-in-app-store-reviews
- Shopify, Managing app reviews: https://shopify.dev/docs/apps/launch/marketing/manage-app-reviews
- Shopify, Built for Shopify achievement criteria: https://shopify.dev/docs/apps/launch/built-for-shopify/achievement-criteria and category criteria: https://shopify.dev/docs/apps/launch/built-for-shopify/category-achievement-criteria
- Shopify Community Guidelines: https://community.shopify.com/t/community-guidelines/45626 and the thread on app promotion in old threads: https://community.shopify.com/t/ongoing-issue-with-app-promotion-on-old-threads/408136
- Reddit rules summary (third-party, check each subreddit yourself): https://www.letstalkshop.com/blog/reddit-communities-for-shopify-store-owners-guide
- FTC, CAN-SPAM Act: A Compliance Guide for Business: https://www.ftc.gov/business-guidance/resources/CAN-SPAM-act-compliance-guide-business
- Shopify Partner Directory: https://help.shopify.com/en/manual/partner-directory
