#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/../.." && pwd)"

PACKAGES=(
  packages/a11y-quality/skills/shared
  packages/fedlex-lookup
  packages/a11y-quality/skills/act-lookup
  packages/a11y-quality/skills/accessible-cli-output
  packages/a11y-quality/skills/fetching-wcag-source
  packages/a11y-quality/skills/validating-a11y-output
  packages/a11y-quality/skills/accessible-story-writer
  packages/a11y-quality/skills/advising-a11y-obligations
  packages/a11y-quality/skills/guidepup
  packages/a11y-quality/skills/checking-screen-reader-support
  packages/a11y-quality/skills/recording-a11y-results
  packages/a11y-quality/skills/explaining-a11y-results
  packages/a11y-quality/skills/writing-manual-sr-scripts
  packages/a11y-quality/skills/writing-a11y-tests
  packages/a11y-quality/skills/auditing-accessibility
  packages/a11y-quality
  packages/a11y-quality/skills/mcp-aggregator
)

for pkg in "${PACKAGES[@]}"; do
  echo "Building $pkg"
  (cd "$ROOT_DIR/$pkg" && npm run build)
done
