# Working on Takehome

- Profit maths lives in `app/lib/profit.ts` (pure, unit-tested). Screens only format its results.
- Every Admin GraphQL operation is in `app/services/queries.ts` and is validated against `mock/admin_2026-10.json.br` in `tests/schema.test.ts`. Add new operations there.
- `DEMO_MODE=1` runs the app against `mock/mock-admin.ts`; use it for screenshots and browser tests.
- Design: cool fog background, white panels, one green (`--keep`) for money kept, slate tones for costs. Schibsted Grotesk for text, Newsreader only for big figures. No emoji, no all-caps labels, no gradients.
- Paid features open an upgrade sheet only when the merchant reaches for them. Never add popups on load.
