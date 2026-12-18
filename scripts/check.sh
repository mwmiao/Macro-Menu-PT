#!/usr/bin/env bash
# Every check that must pass before work is done. Runs all of them, lists failures at the end.
# Used by the Claude Stop hook and by CI. Keep it under two minutes.
cd "$(dirname "$0")/.." || exit 1
failed=()
run() { echo "== $*"; "$@" || failed+=("$*"); }

run npm test
run npm run check

if [ ${#failed[@]} -gt 0 ]; then
  printf 'FAILED: %s\n' "${failed[@]}" >&2
  exit 1
fi
echo "all checks passed"
