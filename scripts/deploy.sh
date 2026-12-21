#!/usr/bin/env bash
set -euo pipefail

export AWS_PAGER=""
pushd "$(dirname "$0")" > /dev/null
cd ..
if [[ "${SKIP_BUILD:-0}" != "1" ]]; then
  npm run manifest:build
  npm run seo:apply
  npm run game-bar:apply
  npm run build:seo:prod
  npm run sitemap
fi

node scripts/s3-sync.cjs --prune

aws cloudfront create-invalidation \
  --no-cli-pager \
  --distribution-id E3GDFNEREGH448 \
  --paths "/*"
popd > /dev/null
