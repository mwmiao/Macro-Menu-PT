# Project notes (moved from CLAUDE.md on 2026-12-18)

Long-form reference for people and agents. CLAUDE.md keeps only the rules; details live here.


Calories, protein and macros for fast-food menus in Portugal, in European Portuguese and English.
Live at https://macro-meals.nuka-drifter.com/ (Docker image `eazyeight/macro-menu-pt`, served by nginx on the NAS at port 1390, updated by Watchtower).

## Commands

| Command | What it does |
| --- | --- |
| `npm test` | Node's built-in test runner over `tests/*.test.js` (no dependencies) |
| `npm run check` | The lint step: syntax of every JS file, pt/en translation parity, every `t('key')` defined, data sanity, image index integrity |
| `npm run images [chain…]` | Download new photo originals into `tools/image-originals/` (needs `ffmpeg`); then `python tools/process-images.py` rebuilds `images/` and `js/data/images.js` |
| `python -m http.server 5173` | Serve locally (there is no build step) |

Run `npm test` and `npm run check` before every commit. Pushing to `main` builds and pushes the Docker image (GitHub Actions); work on a branch and merge when verified.

## Architecture

Static site, plain ES modules, no framework, no bundler.

- `js/data/<chain>.js` — official nutrition per chain (rows: `[namePT, nameEN|null, category, kcal, protein, carbs, sugars, fat, saturates, salt, portion?]`). `js/data/index.js` builds item objects with stable keys `<chain>:<slug-of-pt-name>`. **Never rename a PT name casually**: keys are stored in users' favourites, meals and links.
- `js/core/*` — pure logic with tests: `nutrition` (tiers, totals), `availability` (breakfast), `share` (meal links), `order` (script/receipt), `merge` (user-data model, merge, validation).
- `js/store.js` — localStorage persistence (`mm.data` for synced data; `mmpt.*` keys for device-only things).
- `js/state.js` — UI state, translator, item/chain lookups, formatters.
- `js/ui/*` — `parts` (shared HTML pieces), `pad` (the meal, receipt, how to order, links), `mealbar` (meal total and Order button at the bottom, and the add animation), `collections` (saved meals, presets, custom items, editor), `more` (More menu), `report`.
- `js/app.js` — main rendering, sheets, events. Clicks dispatch on `data-*` attributes; new features use `data-act="name"` (ACTIONS) and `<form data-form="name">` (FORMS).
- `js/sync.js` — Google Drive sync. `js/pwa.js` + `sw.js` — install/offline. `js/config.js` — public config.

## Routing

- `/` is the **All restaurants** home. It must never redirect to a chain.
- `#<chainId>` (e.g. `/#kfc`) opens one restaurant; the restaurant buttons write this hash, choosing "All" removes it. The last chain is not remembered across visits.
- `?meal=<base64url>` opens a shared meal (see below); the parameter is removed from the address after reading.

## User data and sync model

All user data that syncs lives in one object (`js/core/merge.js`):

```
{ v: 2, favs: {key: {on, t}}, pad: {items:[{key,qty}], t}, saved: {id: {...,t,del?}},
  presets: {id: {...}}, custom: {id: {name,kcal,p,c,f,t,del?}}, prefs: {lang|skin|target|sort|view: {v,t}} }
```

- Every record has `t` (ms timestamp). Merge = per record, newest `t` wins. Deletions are tombstones (`del: true`), never removed, so they propagate.
- `sanitize()` validates anything read from storage, Drive or links; malformed records are dropped, never thrown.
- Migration from the pre-2.0 keys (`mmpt.favs`, `mmpt.meal`, `mmpt.target`, …) runs once with `t = 1` so already-synced data wins; old keys are left in place.
- Device-only (not synced): compare list, matcher/TDEE inputs, sync session.
- Sync: optional Google sign-in (Google Identity Services token flow, **one scope: `drive.appdata`**; the email shown comes from Drive `about.get`, best-effort). One file `macro-meals.json` in the user's hidden appDataFolder. Pull → merge → save locally → upload if different; local edits push after 2.5 s. Tokens last ~1 h; then status becomes "reconnect" and the user taps Reconnect (Google needs a click). No server.
- **To enable sync**: Google Cloud Console → create project → enable "Google Drive API" → OAuth consent screen (External; add the `drive.appdata` scope; while in "Testing", add your Google accounts as test users) → Credentials → OAuth client ID, type "Web application", Authorised JavaScript origins `https://macro-meals.nuka-drifter.com` (and `http://localhost:5173` for testing) → put the client ID in `js/config.js` (`googleClientId`). Client IDs are public by design.

### Sync errors (2.1.1)

Google's consent screen gives each requested scope its own checkbox and still returns a token if one is unticked. 2.1.0 asked for two scopes and never checked what was granted, so a first sign-in with the Drive box unticked hit Drive with a token lacking Drive access → "Google Drive 403"; "Reconnect" re-asked and then worked. Now: a single scope, `hasGrantedAllScopes` is checked before any Drive call, and Drive errors are classified from Google's error body:
- missing scope (`insufficientPermissions`/`ACCESS_TOKEN_SCOPE_INSUFFICIENT`) → state `permission`, "Allow Drive access" (re-asks with `prompt: 'consent'`);
- `accessNotConfigured`/`SERVICE_DISABLED` → "Drive API not enabled" (owner config);
- rate limits (403 `rateLimitExceeded`/`userRateLimitExceeded`, 429) → retried with backoff, as Google requires;
- 401 → "Reconnect"; anything else → error with Google's status and message.
`tests/sync.test.js` covers each case against a fake GIS/Drive using Google's real error shapes.

### Report a problem (2.1.1)

Validation errors are shown inline next to the field (the old code used the browser's validity bubble and cleared it immediately, so a too-short description did nothing visible). Typed values, type and the diagnostics choice live in `state.report` so re-renders never lose them. Success is shown only when Web3Forms answers `{ success: true }`; otherwise the form stays filled in with the reason and three ways out: Try again, Send by email instead (prefilled `mailto:`), Copy report. Delivery goes to the email the Web3Forms access key was created with.

## Features (2.0, 2.1)

- Restaurant buttons across the top; the All restaurants view shows each card's chain. The look is described in `DESIGN.md`.
- Order pad (the "Meal"): quantities, totals vs daily target, save as meal, receipt card, How to order, share link, save as preset. On screens ≥1280 px it's an always-open third column.
- How to order: script per restaurant, Portuguese by default (it's what you say at the counter) with an English toggle; custom items are left out.
- Meal links: whole meal in the URL, including custom items it uses; opening one offers Add / Save / Replace (replacing a non-empty pad asks first).
- Saved meals (snapshots you reload) vs presets (templates you add to the pad). Both editable, renameable, deletable.
- Custom items: name + kcal/protein/carbs/fat, key `custom:<id>`.
- Skins: azulejo (default since 2.2.0), dark, light, locker, nata — CSS custom properties under `[data-skin]`; applied before first paint by an inline script in `index.html`.
- Report a problem: posts to Web3Forms (`js/config.js` `web3formsKey`), delivered to the key owner's inbox (macromealspt@gmail.com). Diagnostics (page, restaurant, product, pad, settings, browser) are optional and previewed; email is optional.
- PWA: manifest + PNG icons (`icons/`), service worker (network-first for code/data, cache-first for images), install button where the browser offers it, iOS instructions.

## Releases and caching (read before touching Docker/nginx/sw.js)

The site sits behind Cloudflare, which overrides origin headers for static files (`Cache-Control: max-age=14400` on .js/.css). Version 2.0 shipped with fixed code URLs, so browsers got the new `index.html` but kept running the old `app.js` for hours — the "features missing after deploy" bug. The fix:

- At image build, `docker/stamp-release.sh` adds `?v=<short commit>` to every relative module import and to the CSS/JS links in `index.html`, stamps the service-worker cache name and `config.build`. Every release therefore has new code URLs; nothing can mix old and new modules. Source files stay unversioned (no build step locally).
- nginx: `/`, `index.html`, `sw.js` and the manifest are `no-cache`; versioned code is `immutable` for a year.
- The service worker is registered with `updateViaCache: 'none'`, is network-first for code, and deletes old caches on activate.
- More → footer and every problem report show `version (build)`, so you can tell which release a browser is running.
- CI (`.github/workflows/docker.yml`) runs tests + check, builds the image, starts it and smoke-tests it (page, versioned modules via `tools/check-build.mjs`, config, headers) **before** pushing amd64+arm64. The run summary lists the tags and the image digest.
- To test the production output locally without Docker: copy the web files to a folder, run `sh docker/stamp-release.sh <folder> <id>`, then `node tools/check-build.mjs <folder> <id>` and serve the folder.

## First-use tour

`js/ui/tour.js`: 3 steps (restaurant buttons → a grade badge → the + button) over the real UI, dark overlay with a cut-out, panel placed below or above the target (never over it), progress dots, Skip / Next / Done, Esc to skip, focus kept in the panel. Starts ~0.7 s after the first visit unless a sheet (e.g. a shared meal) is open; completion or skip is stored per device in `mmpt.tour`. Replay from More → Help or More → Settings. The tour text promises features that must keep working: grade badges in the list filter by grade (badges inside sheets open the item instead), and How to order has "Read it aloud" (Web Speech API, pt-PT/en-GB) when the browser supports it.

## McDonald's breakfast

McDonald's Portugal breakfast is served 08:00–11:00 (`js/core/availability.js`, start inclusive, end exclusive, device local time). Only items listed in `breakfastOnly` in `js/data/mcdonalds.js` are affected: Bacon & Egg McMuffin and the pancakes. Toasts and croissants are McCafé items sold all day. Outside the window those items are greyed out (still viewable and addable, with a warning), excluded from the Meal Matcher, and a note explains the hours. The clock is re-checked every 30 s.

## Product photos

Photos must already be clean product shots from the chain's own sites: only the product, on a real transparent background, with no headlines, badges, slogans, people or decoration. Photos are not edited, with ONE owner-approved exception (2026-11-22): the chain's own photo on a plain background may have that background removed with `tools/cutout.py`, only when the cut-out passed review on dark, light and checkerboard backgrounds (no halo, nothing of the product lost); such entries are recorded in the manifest as `edited: "cutout"`, the untouched original stays in `tools/image-originals/`, and nothing else (retouching, reconstruction, generating, painting out text/badges) is allowed. With owner approval (2026-11-22) a local AI model may also (a) cut the product out of the chain's own photo and (b) erase headlines/badges/logos that lie on empty background (`tools/ai_edit.py`), only when the result passed review against the original on dark, light and checkerboard backgrounds; such entries are recorded as `edited: "ai"` (`ai_inpaint: true` when text was erased); with owner approval (2026-11-22), a local generative inpainting model (`tools/gen_edit.py`) may remove everything that is not the food or drink itself (background, hands, plates, trays, boards, boxes, tables, cutlery, neighbouring items, text) and complete ONLY the missing or covered part of the product (cropped by the photo frame, covered by a hand, a badge or text): the visible original pixels of the product are kept unchanged, the result must pass review against the original, at most 55 % of the product's pixels may be generated, and no brand name, logo or label text may be invented; such entries are recorded as `edited: "gen"` with `gen_model`, `gen_seed`, `gen_prompt` and `gen_fraction` in the manifest; changing the item itself (different ingredients, size, quantity or number of pieces) is not allowed; the original always stays in `tools/image-originals/`. An unsuitable Portuguese photo is replaced by the same product from another country's official site (recorded as an `equivalent` match, which never changes the item's name, nutrition or portion); if there is none, the chain's own unsuitable photo is shown anyway with status `fallback` (items with no photo at all show the drawn placeholder), and the item is listed in `tools/image-review.md` until a clean source is found. For branded packaged goods (beer, soft drinks, water, juice, sauces/dips sold by brand) a clean transparent product shot from the brand's own site or a supermarket's product page is also acceptable when the restaurant chain has none; record it with `match: "equivalent"` and `region` set to the source (e.g. `brand-pt`, `continente-pt`, `brand-es`). Edits follow the rules above.

Pipeline: `tools/image-sources/<chain>.json` maps each item's Portuguese name to an image URL (or `{url, region, match}`). `node tools/fetch-images.mjs [chain…]` downloads new originals (needs `ffmpeg`) into `tools/image-originals/<chain>/<sha1(url)[0:12]>.webp` and records them in `tools/image-manifest.json` (source, region, match, items, status `pending`/`approved`/`fallback`/`rejected`, issue). After checking a photo by eye (`python tools/image-sheet.py <chain>` draws a contact sheet on a checkerboard), set its status. `python tools/process-images.py` (needs `pillow numpy`) then trims the transparent margin of approved photos, saves them to `images/<chain>/` named by a hash of their content (so a changed photo always gets a new URL), regenerates `js/data/images.js` and writes the review list; that file also lists (`BLEED`) the photos that are plain rectangles, which the app shows filling their card (the image itself is not touched). `python tools/cutout.py` creates cut-out candidates, `--sheet` draws review sheets. `tools/.venv-ai/Scripts/python.exe tools/ai_edit.py` (virtual environment `tools/.venv-ai`, git-ignored) does the AI cut-out and text removal, see its header. `tools/.venv-ai/Scripts/python.exe tools/gen_edit.py` (same virtual environment) completes or repairs cropped or covered photos with a local inpainting model, see its header. Originals stay in `tools/`, which is not copied into the Docker image.

mcdonalds.pt refuses scripted downloads: its originals were fetched in a browser on the site's product pages. Taco Bell (PT, ES, US), Pans (PT, ES), KFC PT and Pizza Hut PT only publish JPEG photos, so their items show them as `fallback`; for Taco Bell, Spain's clean product shots on white (storage.googleapis.com/tacobell-loyalty-resources) replace Portugal's lifestyle photos where the product matches. tacobell.com refuses scripted image requests. Chains' photos are their copyright; the owner accepted that for this personal site.

## Data sources

Official Portuguese nutrition tables only (never other countries' figures). Rows whose macros don't add up to their calories in the source are left out; note any such decision in the chain file's header comment.