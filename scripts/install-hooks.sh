#!/usr/bin/env bash
# Installs the local pre-push hook that runs scripts/tabbar-gate.sh before every Pantry push.
# Idempotent. Hooks live in the git common dir, so worktrees share it.
set -euo pipefail
cd "$(dirname "$0")/.."
HOOK="$(git rev-parse --git-common-dir)/hooks/pre-push"
mkdir -p "$(dirname "$HOOK")"
cat > "$HOOK" <<'H'
#!/usr/bin/env bash
# Pantry pre-push: tab bar must stay at the bottom (slug 2026-12-13-pantry-tabbar-gate).
exec "$(git rev-parse --show-toplevel)/scripts/tabbar-gate.sh"
H
chmod +x "$HOOK"
echo "installed $HOOK"
