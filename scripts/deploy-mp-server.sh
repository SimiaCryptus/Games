#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BUCKET="${MP_ARTIFACTS_BUCKET:-games-cognotik-com-mp-artifacts}"
ASG_NAME="${MP_ASG_NAME:-cognotik-mp-asg}"
REGION="${AWS_REGION:-us-east-1}"
BINARY_PATH=""

echo "==> Building cognotik-mp-server release binary..."
if rustup target list --installed | grep -qx "x86_64-unknown-linux-musl"; then
  cargo build --release --target x86_64-unknown-linux-musl --manifest-path "$ROOT_DIR/server/Cargo.toml"
  BINARY_PATH="$ROOT_DIR/server/target/x86_64-unknown-linux-musl/release/cognotik-mp-server"
elif command -v docker >/dev/null 2>&1; then
  echo "    Using Docker (rust:1.89-alpine) for static musl build..."
  docker run --rm \
    -v "$ROOT_DIR/server:/src" \
    -w /src \
    rust:1.89-alpine \
    sh -c "apk add --no-cache musl-dev && cargo build --release"
  BINARY_PATH="$ROOT_DIR/server/target/release/cognotik-mp-server"
else
  cargo build --release --manifest-path "$ROOT_DIR/server/Cargo.toml"
  BINARY_PATH="$ROOT_DIR/server/target/release/cognotik-mp-server"
fi

echo "==> Uploading binary ($BINARY_PATH) to s3://$BUCKET/cognotik-mp-server..."
aws s3 cp "$BINARY_PATH" "s3://$BUCKET/cognotik-mp-server" --region "$REGION"

echo "==> Triggering ASG instance refresh ($ASG_NAME)..."
aws autoscaling start-instance-refresh \
  --auto-scaling-group-name "$ASG_NAME" \
  --region "$REGION" \
  --preferences '{"MinHealthyPercentage":50,"InstanceWarmup":60}'

echo "==> Done! Monitor with: aws autoscaling describe-instance-refreshes --auto-scaling-group-name $ASG_NAME --region $REGION"
