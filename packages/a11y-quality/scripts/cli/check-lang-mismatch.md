# check-lang-mismatch.ts

Detects language mismatches between declared `lang` attributes and actual content language.
Supports WCAG 3.1.1 (Language of Page) and 3.1.2 (Language of Parts).

## Installation

```bash
# Dependencies are in package.json
npm install franc-min iso-639-3 jsdom
```

## Usage

```bash
npx tsx scripts/cli/check-lang-mismatch.ts <file|directory> [options]
```

### Arguments

| Argument | Description |
|----------|-------------|
| `<file|dir>` | Single HTML file or directory (recursively searches for `.html`/`.htm`) |

### Options

| Option | Default | Description |
|--------|---------|-------------|
| `--mode <mode>` | `element` | Check mode: `element` or `chunk` |
| `--min-length <n>` | `30` | Minimum text length for reliable language detection |
| `--threshold <n>` | `0.5` | Confidence threshold (0-1) |
| `--no-swiss` | `false` | Disable Swiss language tolerance (de/gsw, etc.) |
| `--json` | `false` | Output as JSON for CI integration |
| `--help, -h` | - | Show help |

## Modes

### Element Mode (default)

Checks only elements that have an explicit `lang` attribute.

```bash
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode element
```

**Use case:** Verify that existing `lang` attributes are correct.

**Example:**
```html
<p lang="en">Dies ist deutscher Text</p>  <!-- MISMATCH: declared en, detected de -->
```

### Chunk Mode

Checks all text chunks in the document. Language is inherited from the nearest ancestor with a `lang` attribute (including `<html lang="...">`).

```bash
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk
```

**Use case:** Find missing `lang` attributes on language changes (WCAG 3.1.2).

**Example:**
```html
<html lang="de">
  <p>Deutscher Text</p>                    <!-- OK: inherits de -->
  <p>English text without lang attribute</p>  <!-- MISMATCH: inherits de, detected en -->
</html>
```

## Output

### Text Output (default)

```
Error: index.html
  Element: p (body > main > p) [CHUNK] (chunk #3)
  Declared lang: de (inherited)
  Detected lang: en (English)
  Confidence: 100.0%
  Text: "English text without lang attribute is long enough..."
  Fix:
    Original: English text without lang attribute is
    Fixed:    <span lang="en">English text without lang attribute is</span>

Result: 1 language mismatch(es) found
```

### JSON Output (--json)

```json
[
  {
    "file": "index.html",
    "element": "p",
    "selector": "body > main > p",
    "declaredLang": "de",
    "detectedLang": "en",
    "detectedLangName": "English",
    "confidence": 1.0,
    "textSnippet": "English text without lang attribute is long enough...",
    "mode": "chunk",
    "chunkIndex": 3,
    "fixSuggestions": [
      {
        "originalText": "English text without lang attribute is",
        "fixedHtml": "<span lang=\"en\">English text without lang attribute is</span>",
        "wrapperTag": "span",
        "wrapperLang": "en",
        "startOffset": 0,
        "endOffset": 42
      }
    ]
  }
]
```

## Fix Suggestions

The tool automatically suggests fixes for foreign language segments:

| Quote Style | Wrapper Tag | Example |
|-------------|-------------|---------|
| `"..."` | `<q>` | `<q lang="en">Hello world</q>` |
| `'...'` | `<span>` | `<span lang="en">Hello world</span>` |
| `«...»` | `<q>` | `<q lang="fr">Bonjour</q>` |
| `„...“` | `<q>` | `<q lang="de">Hallo</q>` |
| `` `...` `` | `<span>` | `<span lang="en">code</span>` |

**Requirements for quote detection:**
- Quoted text must be at least 20 characters (configurable via `--min-length`)
- Language detection must be confident and different from declared language

## Swiss Language Tolerance

Enabled by default (`--no-swiss` to disable):

| Declared | Accepted as Match |
|----------|-------------------|
| `de` | `de`, `gsw` (Schweizerdeutsch) |
| `fr` | `fr` |
| `it` | `it` |
| `rm` | `rm` |
| `en` | `en` |

## Ignored Elements

The following tags are automatically skipped (code, markup, quotes):

```
CODE, PRE, KBD, SAMP, BLOCKQUOTE, Q, VAR,
SCRIPT, STYLE, NOSCRIPT, IFRAME, OBJECT,
EMBED, CANVAS, SVG, MATH
```

## Exit Codes

| Code | Meaning |
|------|---------|
| `0` | No mismatches found |
| `1` | Mismatches found (or error) |

## CI Integration

```yaml
# GitHub Actions example
- name: Check language mismatches
  run: |
    npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk --json > lang-report.json || true
    # Process lang-report.json
```

## Limitations

| Limitation | Workaround |
|------------|------------|
| Short texts (< 30 chars) unreliable | Manual review (Tier 3) |
| `franc` detects majority language | Quote detection isolates foreign segments |
| Technical terms (API, CSS, URL) may trigger false positives | Increase `--threshold` or add to ignore list |
| Mixed language in single chunk | Chunk mode splits by inherited language |

## WCAG Mapping

| Check | WCAG Criterion | Level |
|-------|----------------|-------|
| `<html lang="...">` exists | 3.1.1 Language of Page | A |
| `lang` attribute valid | 3.1.1 Language of Page | A |
| Foreign segments have `lang` | 3.1.2 Language of Parts | AA |
| Inherited `lang` matches content | 3.1.2 Language of Parts | AA |

## Examples

### Check single file
```bash
npx tsx scripts/cli/check-lang-mismatch.ts index.html --mode chunk
```

### Check directory with JSON output
```bash
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk --json > report.json
```

### Strict mode (higher threshold, no Swiss tolerance)
```bash
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk --threshold 0.8 --no-swiss
```

### Only check explicit lang attributes
```bash
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode element
```