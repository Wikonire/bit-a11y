#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

install_package() {
  local dir="$1"
  echo "Installing $dir"
  (cd "$dir" && npm ci --no-audit --no-fund)
}

install_package "$ROOT_DIR/packages/a11y-quality"
install_package "$ROOT_DIR/packages/fedlex-lookup"

shopt -s nullglob
for dir in "$ROOT_DIR"/packages/a11y-quality/skills/*/; do
  if [ -f "$dir/package.json" ]; then
    install_package "$dir"
  fi
done
