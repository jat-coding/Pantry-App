#!/usr/bin/env bash
# tabbar-gate.sh -- every Pantry push runs the tab-bar-at-the-bottom check first
# (nightly-lessons slug 2026-12-13-pantry-tabbar-gate, applied 2026-12-14 on Mr. Roni's "Apply it").
# 12/13 the bar was sent back twice (v1.44.0-1.44.2). scripts/check-tabbar.mjs existed but nothing ran it.
# Called by .git/hooks/pre-push (installed by scripts/install-hooks.sh) and by `npm run check:tabbar:gate`.
# Builds, serves the build on a free port, runs the WebKit iPhone check, stops the server.
# Exit 0 = bar stays at the bottom on every profile, anything else blocks the push.
# TABBAR_CHECK_CMD overrides the check (tests only).
set -uo pipefail
cd "$(dirname "$0")/.."
PORT="${TABBAR_PORT:-5299}"
SRV=""
LOG="$(mktemp -t pantry-tabbar-gate.XXXXXX)"
cleanup() { if [ -n "$SRV" ]; then kill "$SRV" 2>/dev/null; wait "$SRV" 2>/dev/null; fi; rm -f "$LOG"; }
trap cleanup EXIT
if [ -n "${TABBAR_CHECK_CMD:-}" ]; then
  bash -c "$TABBAR_CHECK_CMD"; rc=$?
else
  npx vite build >"$LOG" 2>&1 || { echo "tabbar-gate: build failed"; tail -20 "$LOG"; exit 1; }
  npx vite preview --host 127.0.0.1 --port "$PORT" --strictPort >>"$LOG" 2>&1 &
  SRV=$!
  for _ in $(seq 1 40); do curl -sf "http://127.0.0.1:$PORT/" >/dev/null && break; sleep 0.5; done
  node scripts/check-tabbar.mjs "http://127.0.0.1:$PORT"; rc=$?
fi
if [ "$rc" -ne 0 ]; then
  echo "tabbar-gate: FAIL -- tab bar check did not pass, push blocked. Fix it, then push again."
  exit 1
fi
echo "tabbar-gate: PASS"
