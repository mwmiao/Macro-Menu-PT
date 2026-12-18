---
name: verify
description: Check a change in Macro Meals in a real browser before calling it done. Use after any UI, data or sync change.
---

1. `bash scripts/check.sh` must pass. Paste its last lines in the report.
2. Serve the repo: `python -m http.server 5173` (run in the background), then open http://localhost:5173/ in the built-in browser.
3. Open the screen the change touches at 375 px wide and at desktop width (≥1280 px shows the Meal as a third column). Check both the dark and light skins if styling changed.
4. Exercise the change itself, then one input that should fail (empty or negative quantity, a malformed `?meal=` link, an unknown `#chain`) and confirm it fails safely.
5. For data or sync changes: add, edit and delete a favourite, a saved meal and a custom item, reload, and confirm they persist. Never sign in to a real Google account; sync is covered by `tests/sync.test.js`.
6. Report what you did with screenshots (each width) and any console errors. Stop the server when done.

If a step can't run, say which one and why instead of skipping it silently.
