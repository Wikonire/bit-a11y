# Contributing to bit-a11y

Thank you for your interest in contributing to bit-a11y! This document provides guidelines for contributing to this project.

## Table of Contents

- [Code of Conduct](#code-of-conduct)
- [Getting Started](#getting-started)
- [Development Setup](#development-setup)
- [Making Changes](#making-changes)
- [Commit Messages](#commit-messages)
- [Pull Request Process](#pull-request-process)
- [Testing](#testing)
- [Documentation](#documentation)
- [Accessibility Requirements](#accessibility-requirements)
- [Legal References](#legal-references)
- [Release Process](#release-process)
- [Questions?](#questions)

## Code of Conduct

This project adheres to the **Contributor Covenant 3.0** with the **Mozilla Enforcement Ladder**. By participating, you are expected to uphold this code. Please report unacceptable behavior to a11y@bit.admin.ch.

## Getting Started

1. Fork the repository
2. Clone your fork locally
3. Create a new branch for your changes
4. Make your changes
5. Run tests and linting
6. Submit a pull request

## Development Setup

### Prerequisites

- Node.js >= 20 (version specified in `.nvmrc` or `package.json`)
- npm (not pnpm — this repo uses npm workspaces)
- Git

### Installation

```bash
# Clone your fork
git clone https://github.com/your-username/bit-a11y.git
cd bit-a11y

# Install dependencies (exact lockfile, native bindings)
npm ci

# Run initial build to verify setup
npm run build
```

> **Important**: Always use `npm ci` — never `npm install`. `npm ci` installs exactly from `package-lock.json`, including optional native bindings, and cleans a half-broken `node_modules`.

## Making Changes

### Branch Naming

Use descriptive branch names:

- `feature/description-of-feature`
- `fix/description-of-bug`
- `docs/description-of-doc-change`
- `refactor/description-of-refactor`
- `chore/description-of-chore`

### Code Style

- **Language**: English for code, comments, and documentation. German legal references must be cited in German.
- **Types**: Strict TypeScript, `verbatimModuleSyntax`, no `any`.
- **Exports**: Barrel files via `index.ts`, explicit re-exports.
- **Dependencies**: Workspace protocols (`file:../shared`), no floating versions.
- **Line length**: ≤ 80 characters.
- **No Unicode arrows, emoji, or symbols** in source code or generated output (→, ←, ⚠, etc.). Use text labels: `Error:`, `Warning:`, `Okay:` (Title Case, not ALL CAPS).
- **Tables in terminal output**: Avoid. Use `Label: Value` per line.
- **Spinner/Animation**: Avoid. Use static progress lines.

Run linting and type-check before committing:

```bash
npm run lint
npm run typecheck
npm run build
```

### Core Principles (Non-Negotiable)

- **No commit without asking** — always confirm before committing
- **Terminology is user-friendly and self-explanatory**
- **No skipping tests** — all tests must pass

### Accessibility First

- **Default = screenreader-accessible**. Icon-friendly only as opt-in (`--icon-friendly`).
- **WCAG 2.2 AA** (55 criteria, `wcag22-aa` profile) is baseline — extends eCH-0059 V3 (WCAG 2.1 AA, 50 criteria, `ech0059-v3` profile).
- Criterion 4.1.1 Parsing is **removed** in WCAG 2.2 — respect `removedIn: '2.2'`.
- **Output validation**: Every CLI output change must pass `accessible-cli-output` validation (Skill 10).

```bash
# Validate output
npx accessible-cli-output validate --file output.log

# Format findings (Title Case, not ALL CAPS)
npx accessible-cli-output format-finding --rule color-contrast --wcag 1.4.3 --level AA --element "#submit" --url "https://example.ch" --severity critical

# Format progress
npx accessible-cli-output format-progress --current 3 --total 12 --url "https://example.ch/kontakt"

# Format summary
npx accessible-cli-output format-summary --total 12 --critical 3 --high 4 --medium 3 --low 2 --report report.html
```

### Deterministic Only

- **No LLM hallucinations**. All checks are deterministic scripts.
- Every legal statement **must** cite source, paragraph, date.
- **EARL 1.0 JSON-LD** = Single Source of Truth for all test results.
- **Language detection** for WCAG 3.1.1/3.1.2 uses deterministic `franc-min` library with quote stripping (50% threshold) and Swiss language tolerance (de≡gsw, fr, it, rm, en).
- **WCAG Source**: Snapshot-based only. `fetching-wcag-source` reads from pre-extracted JSON snapshot (`references/wcag-snapshot-2026-12-11.json`) generated from local w3c/wcag repo. Zero network calls per request. Every MCP tool response includes provenance: source, sourceUrl, extractedAt, wcagVersion, totalCriteria, versionsScanned.

### Human Testing Required

Automation **never replaces** manual testing with paid disabled experts. Four-Test-Type Model:

1. **Automated Test Generation**: Automated (axe/Playwright) — every commit (CI)
2. **Regression AT Tests**: Automated Screenreader (Guidepup: NVDA/VoiceOver/Orca) — nightly
3. **Manual Dev Tests**: Developers — every sprint/feature (DoD + User Journey: keyboard, zoom 200%, forms, headings, links, reduce motion, complete flow)
4. **Manual AT Tests**: Paid disabled experts — per feature/release (acceptance-critical, defined in DoD)

Fair compensation, own devices, flexible scheduling — ethically binding.

### Fact-Check Enforcement

- `scripts/cli/fact-check.ts` validates **every** claim against EARL data.
- Uncheckable claims are flagged (hallucination detection).

### Smallest Change Principle

- Target is the smallest change that solves the problem completely and correctly. Correctness over minimalism.
- Before first edit: list affected files and planned change per file in one sentence. Then touch only those files.
- No changes outside the scope: no refactoring, renaming, reformatting, new abstractions, dependency updates, or side improvements.
- Reuse existing patterns, utilities, and APIs in the repo first.
- No speculative features, options, or configurations. No invented requirements.
- New files only if the task requires them.
- Tests only for changed behavior — don't restructure test suite.

## Commit Messages

We follow the [Conventional Commits](https://www.conventionalcommits.org/) specification:

```
<type>[optional scope]: <description>

[optional body]

[optional footer(s)]
```

### Types

- `feat`: A new feature
- `fix`: A bug fix
- `docs`: Documentation only changes
- `style`: Changes that do not affect the meaning of the code (white-space, formatting, etc.)
- `refactor`: A code change that neither fixes a bug nor adds a feature
- `perf`: A code change that improves performance
- `test`: Adding missing tests or correcting existing tests
- `chore`: Changes to the build process or auxiliary tools and libraries

### Examples

```
feat(button): add accessible focus indicator

fix(modal): prevent focus trap escape on tab

docs(readme): update installation instructions

chore(deps): update typescript to v5.3
```

> **Note**: Commit only when explicitly requested. Otherwise always ask first, even for small or trivial changes.

## Pull Request Process

1. Ensure your branch is up to date with the target branch (usually `main`)
2. Run all tests and linting: `npm run check` (or `npm run build && npm run test && npm run lint`)
3. Update documentation if needed
4. Fill out the pull request template completely
5. Request review from maintainers
6. Address review comments
7. Once approved, a maintainer will merge your PR

### Pull Request Requirements

- All CI checks must pass
- At least one maintainer approval required
- No merge conflicts with target branch
- Descriptive title and description
- Related issue referenced (if applicable)

## Testing

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run ACT test cases
npm run eval:act

# Run seeded error pages
npm run eval:seeded

# Fact-check explanations against EARL
npm run fact-check
```

### Writing Tests

- Write tests for all new functionality
- Maintain or improve code coverage
- Test accessibility features with appropriate tools
- Include both unit and integration tests where applicable
- All checks are deterministic — no LLM-generated test logic

## Documentation

- Update README.md for user-facing changes
- Update API documentation for public API changes
- Add JSDoc comments for new public functions and classes
- Keep CHANGELOG.md updated (if applicable)
- Legal references must cite source, paragraph, date:
  - ✅ `BehiG Art. 8 (SR 151.3)` — Reasonable accommodations
  - ✅ `W013 2.3.1.1 (2026-01-01)` — WCAG 2.1 AA for websites
  - ❌ "The law requires..." without citation

## Accessibility Requirements

All contributions must meet accessibility standards:

- **WCAG 2.2 AA compliance minimum** (55 criteria)
- Semantic HTML
- Proper ARIA attributes where needed
- Keyboard navigation support
- Sufficient color contrast
- Screen reader compatibility
- **Output validation**: Every output change must pass `accessible-cli-output` validation (Skill 10)
- **Language of Parts** (WCAG 3.1.2): Foreign language segments must be marked with `lang` attribute. Use `check-lang-mismatch.ts` to detect missing/incorrect lang attributes.

```bash
# Validate output
npx accessible-cli-output validate --file output.log

# Format findings (Title Case, not ALL CAPS)
npx accessible-cli-output format-finding --rule color-contrast --wcag 1.4.3 --level AA --element "#submit" --url "https://example.ch" --severity critical

# Format progress
npx accessible-cli-output format-progress --current 3 --total 12 --url "https://example.ch/kontakt"

# Format summary
npx accessible-cli-output format-summary --total 12 --critical 3 --high 4 --medium 3 --low 2 --report report.html

# Check language mismatches (WCAG 3.1.1/3.1.2)
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode chunk
npx tsx scripts/cli/check-lang-mismatch.ts ./dist --mode element
```

## Legal References

When adding or modifying legal content:

- Cite **source, paragraph, date** for every legal statement
- Use Fedlex (SRU/REST/SPARQL) for Swiss law verification
- Key laws: BehiG, EMBAG, DigiV (SR 172.019.1), W013 v1.0 (2026-01-01), eCH-0059 V3, cantonal laws
- **DigiV/W013 marked as "unverified"** — Fedlex links not yet confirmed
- Federal, Canton, Municipality, Public Enterprise, Private — scope must be explicit
- Legal citation format: `BehiG Art. 8 (SR 151.3)` — Reasonable accommodations

## Release Process

Releases are managed by maintainers. Version numbers follow [Semantic Versioning](https://semver.org/).

## Questions?

If you have questions about contributing, please open an issue or contact the maintainers at a11y@bit.admin.ch.