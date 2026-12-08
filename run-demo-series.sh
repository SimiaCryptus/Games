#!/usr/bin/env bash
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
DRY_RUN=0

for arg in "$@"; do
  case "$arg" in
    --dry-run|-n)
      DRY_RUN=1
      ;;
    -h|--help)
      echo "Usage: $(basename "$0") [--dry-run]"
      echo "Finds all e2e/package.json files under the repo root and runs 'npm run demo:series' in each."
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      exit 2
      ;;
  esac
done

mapfile -d '' PACKAGES < <(
  find "$ROOT" \
    \( -name node_modules -o -name .git \) -prune \
    -o -type f -path '*/e2e/package.json' -print0 \
  | sort -z
)

if (( ${#PACKAGES[@]} == 0 )); then
  echo "No e2e/package.json files found under $ROOT"
  exit 0
fi

echo "Found ${#PACKAGES[@]} e2e package(s):"
for pkg in "${PACKAGES[@]}"; do
  echo "  - ${pkg#"$ROOT"/}"
done

if (( DRY_RUN )); then
  exit 0
fi

if [[ -f "$ROOT/packages/e2e-demo-kit/tsconfig.json" ]]; then
  echo "Building shared @cognotik/e2e-demo-kit..."
  (cd "$ROOT" && npm run demo-kit:build)
fi

PASSED=()
FAILED=()

for pkg in "${PACKAGES[@]}"; do
  dir="$(dirname "$pkg")"
  rel="${dir#"$ROOT"/}"
  echo ""
  echo "========================================"
  echo "Running 'npm run demo:series' in $rel"
  echo "========================================"
  if (cd "$dir" && npm install && npm run demo:series); then
    PASSED+=("$rel")
  else
    echo "FAILED: $rel" >&2
    FAILED+=("$rel")
  fi
done

echo ""
echo "========================================"
echo "Summary: ${#PASSED[@]} passed, ${#FAILED[@]} failed (of ${#PACKAGES[@]})"
if (( ${#FAILED[@]} > 0 )); then
  echo "Failed:"
  for rel in "${FAILED[@]}"; do
    echo "  - $rel"
  done
  exit 1
fi
