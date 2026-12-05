#!/usr/bin/env bash
# Template Validator — Ensures no emoji/Unicode symbols in generated templates
# Rule: Default = screenreader-accessible. No emoji/Unicode in templates.
# Exception: --icon-friendly opt-in only at runtime in accessible-cli-output.

set -euo pipefail

TEMPLATE_DIR="$(dirname "$0")/../templates"

# Emoji/Unicode ranges (same as JS regex)
# \xF0\x9F\x8C\x80-\xF0\x9F\xAA\xBF  = U+1F300-U+1FAFF (Misc Symbols, Emoticons, Transport, etc.)
# \xE2\x98\x80-\xE2\x9A\xBF           = U+2600-U+26FF (Misc Symbols)
# \xE2\x9C\x80-\xE2\x9E\xBF           = U+2700-U+27BF (Dingbats)
# \xF0\x9F\xA4\x80-\xF0\x9F\xA7\xBF   = U+1F900-U+1F9FF (Supplemental Symbols)
# \xF0\x9F\x98\x80-\xF0\x9F\x99\x8F   = U+1F600-U+1F64F (Emoticons)
# \xF0\x9F\x9A\x80-\xF0\x9F\x9B\xBF   = U+1F680-U+1F6FF (Transport/Map)

echo "Validating templates for emoji/Unicode symbols..."
echo "Rule: Default = screenreader-accessible. No emoji in generated files."
echo "Exception: --icon-friendly opt-in only at runtime (accessible-cli-output)."
echo ""

# Find all .template files
mapfile -t template_files < <(find "$TEMPLATE_DIR" -type f -name "*.template")

total_violations=0
declare -A results

for file in "${template_files[@]}"; do
  # Use grep with Perl regex for Unicode ranges
  # -P for Perl regex, -n for line numbers, -o for only matching part
  violations=$(grep -Pn "[\x{F0}\x{9F}\x{8C}\x{80}-\x{F0}\x{9F}\x{AA}\x{BF}\x{E2}\x{98}\x{80}-\x{E2}\x{9A}\x{BF}\x{E2}\x{9C}\x{80}-\x{E2}\x{9E}\x{BF}\x{F0}\x{9F}\x{A4}\x{80}-\x{F0}\x{9F}\x{A7}\x{BF}\x{F0}\x{9F}\x{98}\x{80}-\x{F0}\x{9F}\x{99}\x{8F}\x{F0}\x{9F}\x{9A}\x{80}-\x{F0}\x{9F}\x{9B}\x{BF}]" "$file" 2>/dev/null || true)

  if [ -n "$violations" ]; then
    count=$(echo "$violations" | wc -l)
    total_violations=$((total_violations + count))
    results["$file"]="$violations"
  fi
done

if [ $total_violations -gt 0 ]; then
  echo "FAIL: $total_violations emoji/Unicode violation(s) in ${#results[@]} file(s):"
  echo ""

  for file in "${!results[@]}"; do
    rel_path="${file#$TEMPLATE_DIR/}"
    echo "  $rel_path:"
    echo "${results[$file]}" | while IFS= read -r line; do
      line_num=$(echo "$line" | cut -d: -f1)
      match=$(echo "$line" | cut -d: -f2- | grep -oP "[\x{F0}\x{9F}\x{8C}\x{80}-\x{F0}\x{9F}\x{AA}\x{BF}\x{E2}\x{98}\x{80}-\x{E2}\x{9A}\x{BF}\x{E2}\x{9C}\x{80}-\x{E2}\x{9E}\x{BF}\x{F0}\x{9F}\x{A4}\x{80}-\x{F0}\x{9F}\x{A7}\x{BF}\x{F0}\x{9F}\x{98}\x{80}-\x{F0}\x{9F}\x{99}\x{8F}\x{F0}\x{9F}\x{9A}\x{80}-\x{F0}\x{9F}\x{9B}\x{BF}]" | head -1)
      context=$(echo "$line" | cut -d: -f2- | sed 's/^/      .../; s/$/.../')
      char_code=$(printf '%s' "$match" | xxd -p | tr -d '\n' | sed 's/../U+&/g; s/U+/ U+/g')
      echo "    Line $line_num: '$match' ($char_code)"
      echo "$context"
    done
    echo ""
  done

  echo "Fix: Replace with Title Case text labels (Pass:, Fail:, Warning:, Ok:, Info:, Step:)"
  exit 1
else
  echo "PASS: All ${#template_files[@]} template files are clean (no emoji/Unicode)."
  exit 0
fi