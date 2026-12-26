#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
MODE="bench"
ONLY=""

for arg in "$@"; do
  case "$arg" in
    --bench)
      MODE="bench"
      ;;
    --report)
      MODE="report"
      ;;
    --smoke)
      MODE="smoke"
      ;;
    --only=*)
      ONLY="${arg#*=}"
      ;;
    -h|--help)
      echo "Usage: $(basename "$0") [--bench|--report|--smoke] [--only=<game-slug>]"
      echo "Runs Playwright fair-playtest suites across Games/games/*/e2e/ and rebuilds demo/playtest-dashboard.html."
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 2
      ;;
  esac
done

if [[ -f "$ROOT/packages/e2e-demo-kit/tsconfig.json" ]]; then
  echo "Building shared @cognotik/e2e-demo-kit..."
  (cd "$ROOT" && npm run demo-kit:build)
fi

PASSED=()
FAILED=()

for game_dir in "$ROOT"/games/*; do
  [[ -d "$game_dir" ]] || continue
  slug="$(basename "$game_dir")"
  if [[ -n "$ONLY" && "$slug" != "$ONLY" ]]; then
    continue
  fi
  e2e_dir="$game_dir/e2e"
  if [[ ! -f "$e2e_dir/playtest/playtest.spec.ts" ]]; then
    continue
  fi

  echo ""
  echo "========================================"
  echo "Playtest ($MODE): $slug"
  echo "========================================"

  if [[ "$MODE" == "smoke" ]]; then
    if (cd "$e2e_dir" && PLAYTEST_TRIALS=1 PLAYTEST_TIERS="grade-3,grade-10,insane" PLAYTEST_MAX_TRIAL_MS=5000 npm run playtest:bench); then
      PASSED+=("$slug")
    else
      FAILED+=("$slug")
    fi
  elif [[ "$MODE" == "report" ]]; then
    if (cd "$e2e_dir" && npm run playtest:report); then
      PASSED+=("$slug")
    else
      FAILED+=("$slug")
    fi
  else
    if (cd "$e2e_dir" && npm run playtest:bench); then
      PASSED+=("$slug")
    else
      FAILED+=("$slug")
    fi
  fi
done

echo ""
echo "Rebuilding site-wide playtest dashboard..."
(cd "$ROOT" && npm run playtest:dashboard)

echo ""
echo "Playtest Suite Summary: ${#PASSED[@]} passed, ${#FAILED[@]} failed"
if (( ${#FAILED[@]} > 0 )); then
  echo "Failed games: ${FAILED[*]}" >&2
  exit 1
fi
