#!/usr/bin/env bash
set -euo pipefail

export AWS_PAGER=""
ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$ROOT_DIR"

RECURSE=1
DRY_RUN=0
PASS_ARGS=()

for arg in "$@"; do
  case "$arg" in
    --no-recurse) RECURSE=0 ;;
    --dry-run)
      DRY_RUN=1
      PASS_ARGS+=("$arg")
      ;;
    -h|--help)
      echo "Usage: ./deploy.sh [--no-recurse] [--dry-run]"
      exit 0
      ;;
    *) PASS_ARGS+=("$arg") ;;
  esac
done

SCRIPT_NAME="$(basename "${BASH_SOURCE[0]}")"

if [[ "$RECURSE" -eq 1 && -f ".gitmodules" ]]; then
  while IFS= read -r child; do
    [[ -n "$child" && -d "$child" ]] || continue
    if [[ -x "$child/$SCRIPT_NAME" ]]; then
      echo "==> [$child] ./$SCRIPT_NAME"
      (cd "$child" && "./$SCRIPT_NAME" "${PASS_ARGS[@]}")
    else
      echo "ERROR: Missing executable $child/$SCRIPT_NAME" >&2
      exit 1
    fi
  done < <(git config -f .gitmodules --get-regexp '^submodule\..*\.path$' | awk '{print $2}')
fi

./fixup.sh --no-recurse
npm run manifest:build
npm run seo:apply
npm run game-bar:apply
npm run build:seo:prod
npm run sitemap

if [[ "$DRY_RUN" -eq 1 ]]; then
  echo "[dry-run] Would run node scripts/s3-sync.cjs --prune and invalidate CloudFront distribution E3GDFNEREGH448."
  exit 0
fi

node scripts/s3-sync.cjs --prune

aws cloudfront create-invalidation \
  --distribution-id E3GDFNEREGH448 \
  --paths "/*"
