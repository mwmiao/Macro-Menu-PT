# Review instructions

The worst failure here is a user losing saved data or seeing wrong nutrition numbers. Always mark these Important:
- A changed Portuguese item name or item key (`<chain>:<slug>`) without a migration: it breaks favourites, meals and shared links.
- Sync changes that drop tombstones, change "newest `t` wins", or let `sanitize()` throw.
- Nutrition values that differ from the official Portuguese source, or totals/rounding that change sums.
- Code URLs that stay the same across releases (Cloudflare cache), or `/` redirecting to a chain.

Every finding needs a file and line as evidence. When a bug pattern appears, list every place it occurs.
Skip `package-lock.json`, `images/`, `js/data/images.js` (generated) and anything `scripts/check.sh` already checks.
Style issues are Nits, at most 5.
