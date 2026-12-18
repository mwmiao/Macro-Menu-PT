# Macro Meals

Calories, protein and macros for fast-food menus in Portugal, in European Portuguese and English.
A static site: plain ES modules, no framework, no build step. Serve locally with `python -m http.server 5173`.

Live at https://macro-meals.nuka-drifter.com/. A push to `main` runs CI, which builds and pushes
`eazyeight/macro-menu-pt`; Watchtower then deploys it to the NAS. So work on a branch and open a PR.

## Done
`bash scripts/check.sh` passes (it runs `npm test` and `npm run check`; the Stop hook runs it too).
For UI changes, follow `.claude/skills/verify/SKILL.md`.

## Rules that the code doesn't show
- Item keys are `<chain>:<slug-of-pt-name>` and are stored in users' favourites, meals and shared links.
  Renaming a Portuguese item name breaks them, so only rename with a migration.
- Synced user data (`js/core/merge.js`): newest `t` wins per record, deletions are tombstones (`del: true`)
  that are never removed, and `sanitize()` drops malformed records instead of throwing. Keep all three,
  because sync merges data from several devices.
- Google sign-in asks for one scope, `drive.appdata`. A second scope brought back the 2.1.0 "Drive 403" bug.
- `/` is the All restaurants home and must never redirect to a chain.
- Nutrition data comes only from official Portuguese tables. Keep source, portion and units as published;
  rows whose macros don't add up to their calories are left out and noted in the chain file's header.
- Cloudflare caches .js/.css for hours, so every release must change code URLs. Read
  "Releases and caching" in `docs/project-notes.md` before touching Docker, nginx or `sw.js`.
- Product photos follow `docs/product-photos.md` (owner-approved edit rules, dated 2026-11-22).
- No analytics or tracking.

Architecture, sync errors, features, the tour, breakfast hours and the photo pipeline are described in
`docs/project-notes.md`.
