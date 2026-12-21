# Deploying Takehome

Takehome is one Node server and one SQLite file. Any host that runs a Docker container with a persistent disk works: your own server, Fly.io, Render or Railway. Shopify only needs a public HTTPS address.

## Environment

| Variable | Value |
|---|---|
| `SHOPIFY_API_KEY` | Client ID from the Partner Dashboard |
| `SHOPIFY_API_SECRET` | Client secret |
| `SHOPIFY_APP_URL` | Your public URL, for example `https://app.takehome.example` |
| `SCOPES` | `read_orders,read_all_orders,read_products,read_inventory` |
| `SHOPIFY_APP_HANDLE` | The app's handle in the Partner Dashboard (used to open Shopify's plan page). Default `takehome` |
| `DATABASE_URL` | `file:/data/takehome.sqlite` (set in the Dockerfile) |

Never set `DEMO_MODE` on the real app.

## Your own server (Docker)

```sh
git clone https://github.com/rrichie551/takehome-shopify.git takehome && cd takehome
docker build -t takehome .
docker run -d --name takehome --restart unless-stopped -p 3000:3000 -v takehome-data:/data \
  -e SHOPIFY_API_KEY=... -e SHOPIFY_API_SECRET=... -e SHOPIFY_APP_URL=https://app.takehome.example \
  -e SCOPES=read_orders,read_all_orders,read_products,read_inventory takehome
```

Put Caddy or nginx in front for HTTPS (Caddy: `app.takehome.example { reverse_proxy localhost:3000 }`). Migrations run when the container starts.

Back up the database daily:

```sh
docker run --rm -v takehome-data:/data -v $PWD:/backup alpine sh -c 'cp /data/takehome.sqlite /backup/takehome-$(date +%F).sqlite'
```

## Fly.io

`fly launch --no-deploy`, then `fly volumes create data --size 1`, mount it at `/data` in `fly.toml`, `fly secrets set` the variables above, and `fly deploy`. Keep one machine running (SQLite is a single file).

## After the first deploy

1. Put the URL in `shopify.app.toml` (`application_url` and `redirect_urls`), then run `npm run deploy` (Shopify CLI) to push the app config and webhooks.
2. Install on a development store and check that the first sync finishes.

## Moving to Postgres later

Change `provider = "sqlite"` to `"postgresql"` in `prisma/schema.prisma`, point `DATABASE_URL` at Postgres, delete `prisma/migrations`, and run `npx prisma migrate dev --name init` once.

## Optional: a public demo

`npm run demo` serves the demo store. To host it for the App Store's "demo store" field, run a second container with `DEMO_MODE=1` and its own database. Anyone visiting shares the same sample data.
