# shaujidotcom: public (frontend)

SvelteKit 3 + Svelte 5, TypeScript. Zero UI libraries: the only dependencies are the SvelteKit toolchain plus the Poppins font (`@fontsource/poppins`) and the Remix Icon font (`remixicon`), both bundled at build time so they work offline.

One project, two kinds of pages:

| Pages | How they are built | Why |
|---|---|---|
| **Public site** (`/`, `/pricing`, `/features/*`, and the same under `/ne/`) | Prerendered to plain HTML at build time, **no JavaScript sent** (except the pricing page) | Fast on slow data, fully readable by Google |
| **The app** (`/app/*`, `/login`, `/register`, `/verify-email`, `/accept-invite`) | Client-side app + service worker + IndexedDB | Works offline, never indexed |

## Run

```bash
cd public
cp .env.example .env        # VITE_API_URL=http://localhost:5100 by default
pnpm install
pnpm dev                    # http://localhost:5173  (the API must allow this origin: CLIENT_ORIGIN)
pnpm check                  # type-check everything
pnpm test                   # unit tests for money, VAT, Nepal time, offline overlays
pnpm build                  # static site in build/
```

If `public/` is inside the monorepo, add `"public"` to `pnpm-workspace.yaml`, or just run pnpm inside the folder.

## What is where

```
src/
  routes/(site)/...        public pages (English at /, Nepali at /ne), sitemap.xml, robots.txt
  routes/(auth)/...        login, register, email verification, accept staff invite
  routes/(app)/app/...     home, sale, invoices (+print), customers (+ledger), items, reports, settings, support
  lib/data.svelte.ts       local-first data + outbox + sync engine (the heart of offline mode)
  lib/api.ts, auth.svelte.ts   API client, session (access token in memory, refresh cookie httpOnly)
  lib/money.ts, time.ts    integer-paisa maths (same rules as the server), Nepal time (UTC+5:45)
  lib/i18n/ne.ts           Nepali translations (English text is the key)
  lib/site/content.ts      all public-page copy, English and Nepali
  service-worker/          keeps the app shell on the device
```

## How offline works

* Selling, adding a customer and collecting credit are saved **on the device first** and put in an outbox, then sent to `/sync/push` whenever there is a connection (on start, when the browser goes online, every minute, and right after each action).
* Every record gets its id on the device, so retrying is always safe. The server ignores duplicates.
* Offline bills show a temporary number (`T-AB12`). The real `INV-0001` number is assigned by the server when it syncs.
* Stock and customer balances on screen = last server value ± work still waiting to sync.
* A bill the server refuses is marked "Not saved" and listed in Settings > App, where it can be retried or discarded.
* Changing items, store settings, staff and QR codes needs a connection (these are owner/manager actions).
* Payment QR images are cached on the device, so QR checkout works offline.

## Deploying

Any static host works (Cloudflare Pages, Netlify, Nginx, S3 + CloudFront). Set `VITE_SITE_URL`, `VITE_API_URL` and `VITE_SUPPORT_WHATSAPP` **before** `pnpm build`.

The app routes are not prerendered, so the host must serve `200.html` for any URL that has no file. Nginx example:

```nginx
server {
  server_name shauji.com;
  root /var/www/shauji/build;

  location / { try_files $uri $uri.html $uri/ /200.html; }

  # the signed-in app must never be indexed (robots.txt also disallows it)
  location ~ ^/(app|login|register|verify-email|accept-invite) {
    add_header X-Robots-Tag "noindex, nofollow" always;
    try_files $uri /200.html;
  }

  # hashed build files can be cached forever; the service worker must not be
  location /_app/immutable/ { add_header Cache-Control "public, max-age=31536000, immutable"; }
  location = /service-worker.js { add_header Cache-Control "no-cache"; }
}
```

Put the website and the API on the **same site** (for example `shauji.com` and `api.shauji.com`), because the refresh-token cookie is `SameSite=Strict`. Use HTTPS in production.

## SEO checklist

* Prerendered HTML with unique `<title>`, description, canonical, `hreflang` (en, ne, x-default), Open Graph, JSON-LD (Organization, SoftwareApplication, Product, FAQPage, BreadcrumbList).
* `sitemap.xml` and `robots.txt` are generated at build time from the site URL.
* After deploying: add the site in **Google Search Console**, submit `https://shauji.com/sitemap.xml`, and create a Google Business Profile for local visibility.
* To add a business type page: add the slug in `lib/site/pages.ts` and its copy in `lib/site/content.ts` (English and Nepali). It appears in the nav, footer, sitemap and structured data automatically.
* Add real screenshots/OG images later (`og:image`); the pages use a CSS mock-up for now so they stay light.

## Known gaps (next)

* Nepali translations are drafted: have a native speaker review `lib/i18n/ne.ts` and `lib/site/content.ts`.
* Bikram Sambat (BS) dates are not shown yet; they need a verified calendar table.
* Reminder emails, expenses, barcode camera scanning, native thermal-printer (ESC/POS) and the React Native app.
* SvelteKit 3 deprecates the `$lib` alias in favour of `#lib`; it is kept through `alias` in `vite.config.ts` for now.
