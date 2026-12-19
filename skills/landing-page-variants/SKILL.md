---
name: landing-page-variants
description: "Build per-ad landing-page variants without touching the origin site: a Cloudflare Worker reads utm_content from the ad link and rewrites the hero in place (background video, hook copy, CTA text) so each creative lands on a matching first screen. Use when the user wants ad-matched first screens, per-UTM hero swaps, or a Worker-based A/B hero without an A/B tool or origin deploy. Includes worker templates and R2/deploy scripts."
---

# Landing page variants (Cloudflare Worker A/B 首屏)

Build per-ad landing-page variants without touching the origin site: a
Cloudflare Worker sits in front of the landing page, reads `utm_content`
from the ad link, and rewrites the hero in place — background video, hook
copy, CTA text — so each ad creative lands on a matching first screen.
No AB-test tool, no origin deploy, rollback is deleting the route.
Reference build: `<WORKER_NAME>` on `<LANDING_HOST>/paie*`
(2026-12-01, g1 悬念 / g2 情感 / g3 直给). Working templates live in
`templates/` next to this file; the live instance and its docs are in
`<LOCAL_DIR>/` (DEPLOY.md, FAST-BG.md).

## Inputs to get from the user first

- Landing-page domain + path (e.g. `<LANDING_HOST>/paie/`), and which
  Cloudflare account holds that zone. The main `custom.cloudflare`
  connector only sees hong-tu.app / plated1.com / tian-gong.cc; other
  zones (<ZONE_DOMAIN>) live in their own account and need that account's
  token, entered through secure entry, never pasted in chat. The ruyera
  account already has a connector: `<CF_CONNECTOR>`.
- One variant per ad: key (`g1`/`g2`/`g3`…), background video, hook lines,
  CTA text. The ad link carries `?c=<campaign>&utm_content=<key>`; both
  params are required — no `utm_content` means the origin page, untouched.
- The pixel the ads optimize on, confirmed from the live ad account or an
  Events Manager screenshot, if a pixel swap is part of the job (see
  below). Never take it from an import sheet or an earlier pixel.

## Architecture

- Worker route covers only the landing path (`<LANDING_HOST>/paie*`);
  the rest of the site never hits the Worker.
- On a variant GET, the Worker fetches the origin HTML and rewrites it
  with HTMLRewriter: swap the `<video>` src (and `<source>` children),
  inject the hook above the CTA, replace the CTA text, inject the
  desktop CSS fix. Everything else — Pixel, legal links, the CTA href
  with its `c`/`utm_content` pass-through — is preserved byte-for-byte.
- No or unknown `utm_content` → pass the origin through untouched. The
  control page must stay identical; verify it every deploy.
- Variant videos live on public R2 in the same CF account
  (bucket `<R2_BUCKET>`, `pub-*.r2.dev` base URL in the Worker's
  `ASSETS` constant). Any public host works if filenames stay stable.
- Response carries `X-AB-Variant: <key>` and `Cache-Control: no-store`
  so verification reads headers, not guesses.

## Build steps

1. Prepare variant media. Ad creatives are too heavy for a hero
   (1080x1920, 3.3–4.8 MB → black screen on phones). Transcode a
   lightweight background per variant: 720x1280, CRF 28, no audio,
   faststart (~0.6–1.0 MB), plus a ~100 KB poster frame grabbed at ~2s
   and eyeballed to be a representative face frame. `worker-fast-bg.js`
   is the variant that sets the poster and `preload="auto"`; the plain
   `worker.js` deletes the poster and black-screens until the video
   loads — prefer fast-bg for new builds.
2. Upload media to R2 with `templates/r2_upload.py <file> <key>
   <content_type>` (PUT via API v4 through the connector surrogate).
   Change `PROVIDER`/`ACCOUNT_ID`/`BUCKET` at the top per account.
3. Configure the Worker template: `ASSETS` base URL, `VARIANTS` map
   (video URL, two hook lines, CTA per key), landing path check in the
   fetch handler, and the pixel-swap constants if used. Run
   `node --check` before deploying.
4. Deploy the script with `templates/worker_deploy.py <script_name>
   <worker.js>` (multipart PUT, ES module, compatibility_date set).
   Script name convention: `<brand>-variants` (live: `<WORKER_NAME>`).
5. Add routes via API (`POST /zones/{zone_id}/workers/routes`):
   the landing path pattern, plus the app config route if pixel swap
   is on. A route pattern must end in `*` to trigger —
   `<APP_HOST>/config.js` exact never fired; `<APP_HOST>/config.js*`
   did (verified 2026-12-04).
6. Hand the user the links, one per variant, full URL with both params,
   and say plainly that dropping either param shows the original page.

## Pixel swap (when the page fires the wrong pixel)

- Read the pixel ID the live pages actually carry first: fetch the
  landing page's runtime `config.js` and the app's `/config.js`. The ID
  often lives only in config.js, loaded at runtime — static HTML showing
  no pixel proves nothing.
- Confirm the target pixel from the running dataset (Events Manager
  screenshot naming account + pixel + recent events) before deploying.
  On 2026-12-04 the swap was first deployed to the <BRAND_B> pixel from
  the import sheet; the running dataset was actually <PIXEL_ID_NEW>
  and the deploy had to be corrected the same day. Never deploy a swap
  on an assumed dataset.
- The Worker intercepts both config.js files and string-replaces old ID
  → new ID, everything else untouched, `Cache-Control: no-store`,
  `X-Pixel-Swap` header as proof. Cover BOTH hosts: Purchase fires in
  the app/H5, so swapping only the landing page leaves buying signal in
  the wrong pixel.
- Verify against the live config.js files: exactly the expected number
  of replacements (usually 1 each), file otherwise identical. Then watch
  Events Manager for PageView, and Purchase after the next real recharge.
  Allow reporting lag — a short empty watch window proves nothing.

## Cache and display pitfalls (all hit live)

- A variant URL opened before the Worker existed can keep serving the
  pre-Worker page from browser/edge cache and look broken while the
  Worker is fine (g1, 2026-12-01). The Worker strips
  `if-none-match`/`if-modified-since`/`if-range` before fetching origin
  (a 304 has no body to rewrite) and answers `no-store`. Verify with a
  fresh, cache-busting request and the `X-AB-Variant` header before
  concluding a variant is broken; purge the variant URLs at the edge
  after first deploy.
- Desktop half-face: a 9:16 background with `object-fit: cover` shows
  only the top slice on wide screens. Inject
  `@media (min-aspect-ratio: 1/1){.bg-video{object-fit:contain}}` —
  portrait phones keep cover. Adjust the selector to the origin's
  actual background class.
- If the background does not swap, the origin background may be CSS,
  not `<video>` — check the live DOM before rewriting the handler.
- Keep the brand name and legal links alone; change only background,
  hook, CTA text (and the pixel ID when swapping).

## Verification checklist

- Each variant link: correct background video, hook, CTA; `X-AB-Variant`
  header present. Eyeball at least one screenshot per variant.
- Control link (no `utm_content`): original page, no variant header.
- config.js on both hosts (if swap): new pixel ID, `X-Pixel-Swap`
  header, no residual old ID.
- CTA click-through still carries `c`/`utm_content` into the app.
- Events Manager: PageView arriving on the target pixel from the
  landing domain; Purchase after a real order.

## Rollback and boundaries

- Rollback: delete the Worker routes (variant + config) or swap the
  script back to the previous version; R2 media can stay. Keep one
  backup copy of the previous script before each deploy.
- Ads built against these links are paused drafts only; the user
  reviews before anything goes live or spends.
- Tokens: secure entry or existing connector only; a one-off deploy
  token is deleted/revoked after use and never stored in files or chat.
- Report which account/zone was deployed to and what was verified live
  vs. still unconfirmed (e.g. Purchase loop closes only on a real order).
