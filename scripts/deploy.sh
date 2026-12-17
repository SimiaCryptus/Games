#!/bin/bash

pushd `dirname $0`
cd ..
#npm run build
#npm run validate
npm run manifest:build
npm run seo:apply
npm run game-bar:apply
npm run build:seo:prod
npm run sitemap

node scripts/s3-sync.cjs --prune

aws cloudfront create-invalidation \
  --distribution-id E3GDFNEREGH448 \
  --paths "/*"
popd
