/**
 * @bit-a11y/a11y-quality – fact-check.ts
 * Validates that explanation texts only contain facts present in EARL data
 * Prevents hallucinated rule IDs, criterion numbers, statistics
 */

import { readFileSync, writeFileSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';
import { EARLReport, EARLAssertion, FactCheckResult, FactCheckIssue } from '../../src/types.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PROJECT_ROOT = join(__dirname, '..', '..', '..', '..');

interface FactCheckOptions {
  explanationFile: string;
  earlFile: string;
  outputFile?: string;
  strict?: boolean; // Exit with error code on issues
}

interface ExtractedFacts {
  ruleIds: Set<string>;
  wcagCriteria: Set<string>;
  numbers: Map<string, number>; // context -> value
  toolVersions: Record<string, string>;
  commit?: string;
  branch?: string;
  generatedAt?: string;
  assertionCount: number;
  passedCount: number;
  failedCount: number;
  cantTellCount: number;
  inapplicableCount: number;
}

/**
 * Extract all verifiable facts from EARL report
 */
function extractFactsFromEARL(report: EARLReport): ExtractedFacts {
  const ruleIds = new Set<string>();
  const wcagCriteria = new Set<string>();
  const numbers = new Map<string, number>();
  let passedCount = 0;
  let failedCount = 0;
  let cantTellCount = 0;
  let inapplicableCount = 0;

  for (const assertion of report.assertions) {
    // Rule IDs from test criterion
    if (assertion.test.actRule) {
      ruleIds.add(assertion.test.actRule);
    }
    if (assertion.test.wcagCriterion) {
      wcagCriteria.add(assertion.test.wcagCriterion);
    }

    // Outcome counts
    switch (assertion.result.outcome) {
      case 'passed': passedCount++; break;
      case 'failed': failedCount++; break;
      case 'cantTell': cantTellCount++; break;
      case 'inapplicable': inapplicableCount++; break;
    }
  }

  // Tool versions
  const toolVersions = { ...report.toolVersions };

  return {
    ruleIds,
    wcagCriteria,
    numbers: new Map([
      ['total_assertions', report.assertions.length],
      ['passed', passedCount],
      ['failed', failedCount],
      ['cantTell', cantTellCount],
      ['inapplicable', inapplicableCount]
    ]),
    toolVersions,
    commit: report.commit,
    branch: report.branch,
    generatedAt: report.generatedAt,
    assertionCount: report.assertions.length,
    passedCount,
    failedCount,
    cantTellCount,
    inapplicableCount
  };
}

/**
 * Extract claimed facts from explanation text
 */
function extractClaimsFromText(text: string): {
  ruleIds: Set<string>;
  wcagCriteria: Set<string>;
  numbers: Map<string, number>;
  toolVersions: Record<string, string>;
  otherClaims: string[];
} {
  const ruleIds = new Set<string>();
  const wcagCriteria = new Set<string>();
  const numbers = new Map<string, number>();
  const toolVersions: Record<string, string> = {};
  const otherClaims: string[] = [];

  // Pattern: axe-core:rule-id or tool:rule
  const ruleIdPattern = /\b([a-z-]+):([a-z0-9-]+)\b/gi;
  let match;
  while ((match = ruleIdPattern.exec(text)) !== null) {
    ruleIds.add(`${match[1]}:${match[2]}`);
  }

  // Pattern: WCAG 1.4.3 or 1.4.3
  const wcagPattern = /\b(?:WCAG\s*)?(\d\.\d\.\d)\b/gi;
  while ((match = wcagPattern.exec(text)) !== null) {
    wcagCriteria.add(match[1]);
  }

  // Pattern: X violations, Y passed, Z failed, N assertions
  const numberPatterns = [
    { pattern: /(\d+)\s*(?:violations?|failed?)\b/gi, key: 'violations' },
    { pattern: /(\d+)\s*(?:passed?|passes?)\b/gi, key: 'passed' },
    { pattern: /(\d+)\s*(?:cannot tell|cantTell|cant tell)\b/gi, key: 'cantTell' },
    { pattern: /(\d+)\s*(?:inapplicable|not applicable)\b/gi, key: 'inapplicable' },
    { pattern: /(\d+)\s*(?:assertions?|checks?|tests?|results?)\b/gi, key: 'assertions' },
    { pattern: /(\d+(?:\.\d+)?)\s*%\s*(?:pass rate|failure rate|detection rate)\b/gi, key: 'rate' }
  ];

  for (const { pattern, key } of numberPatterns) {
    while ((match = pattern.exec(text)) !== null) {
      numbers.set(key, parseFloat(match[1]));
    }
  }

  // Tool versions: "axe-core 4.8.0" or "Playwright 1.40.0"
  const versionPattern = /\b(axe-core|playwright|guidepup|@guidepup\/(?:playwright|virtual-screen-reader)|earl\.js)\s+(\d+(?:\.\d+)+)\b/gi;
  while ((match = versionPattern.exec(text)) !== null) {
    toolVersions[match[1]] = match[2];
  }

  // Other specific claims we might want to flag
  const claimPatterns = [
    /detects?\s+(\d+(?:\.\d+)?)\s*%\s*of\s+(?:all\s+)?(?:errors|violations|issues)/gi,
    /covers?\s+(\d+)\s*(?:of\s+)?(\d+)\s*(?:WCAG|criteria|AA)\b/gi,
    /(?:WCAG|eCH-0059)\s+(2\.\d)\s*(?:AA|A|AAA)?/gi
  ];

  for (const pattern of claimPatterns) {
    while ((match = pattern.exec(text)) !== null) {
      otherClaims.push(match[0]);
    }
  }

  return { ruleIds, wcagCriteria, numbers, toolVersions, otherClaims };
}

/**
 * Compare claims against EARL facts
 */
function compareFacts(claims: ReturnType<typeof extractClaimsFromText>, facts: ExtractedFacts): FactCheckIssue[] {
  const issues: FactCheckIssue[] = [];

  // Check rule IDs
  for (const ruleId of claims.ruleIds) {
    if (!facts.ruleIds.has(ruleId)) {
      issues.push({
        type: 'missing-rule-id',
        message: `Rule ID "${ruleId}" claimed in text but not found in EARL data`,
        location: 'text',
        expectedInEARL: `One of: ${Array.from(facts.ruleIds).join(', ') || 'none'}`,
        severity: 'error'
      });
    }
  }

  // Check WCAG criteria
  for (const criterion of claims.wcagCriteria) {
    if (!facts.wcagCriteria.has(criterion)) {
      issues.push({
        type: 'missing-criterion',
        message: `WCAG criterion "${criterion}" claimed but not tested in this run`,
        location: 'text',
        expectedInEARL: `Tested criteria: ${Array.from(facts.wcagCriteria).sort().join(', ') || 'none'}`,
        severity: 'error'
      });
    }
  }

  // Check numbers
  for (const [key, claimedValue] of claims.numbers) {
    const factValue = facts.numbers.get(key);
    if (factValue !== undefined && factValue !== claimedValue) {
      issues.push({
        type: 'missing-number',
        message: `Number mismatch for "${key}": claimed ${claimedValue}, EARL shows ${factValue}`,
        location: 'text',
        expectedInEARL: String(factValue),
        severity: 'error'
      });
    }
  }

  // Check tool versions
  for (const [tool, claimedVersion] of Object.entries(claims.toolVersions)) {
    const factVersion = facts.toolVersions[tool];
    if (factVersion && factVersion !== claimedVersion) {
      issues.push({
        type: 'missing-number',
        message: `Tool version mismatch for "${tool}": claimed ${claimedVersion}, EARL shows ${factVersion}`,
        location: 'text',
        expectedInEARL: factVersion,
        severity: 'warning'
      });
    }
  }

  return issues;
}

/**
 * Main fact-check function
 */
export async function factCheck(options: FactCheckOptions): Promise<FactCheckResult> {
  const { explanationFile, earlFile, outputFile, strict = true } = options;

  // Load files
  const explanationText = readFileSync(explanationFile, 'utf-8');
  const earlContent = readFileSync(earlFile, 'utf-8');
  const earlReport = JSON.parse(earlContent) as EARLReport;

  // Extract facts
  const facts = extractFactsFromEARL(earlReport);
  const claims = extractClaimsFromText(explanationText);

  // Compare
  const issues = compareFacts(claims, facts);

  const result: FactCheckResult = {
    checkedAt: new Date().toISOString(),
    explanationText,
    earlReport,
    issues,
    passed: issues.filter(i => i.severity === 'error').length === 0
  };

  // Output
  if (outputFile) {
    writeFileSync(outputFile, JSON.stringify(result, null, 2), 'utf-8');
    console.log(`Fact-check result written to ${outputFile}`);
  }

  // Console output - use accessible-cli-output formatting
  console.log('\nFact-check results:');
  console.log(`   EARL: ${earlFile}`);
  console.log(`   Explanation: ${explanationFile}`);
  console.log(`   Assertions in EARL: ${facts.assertionCount}`);
  console.log(`   Passed: ${facts.passedCount} | Failed: ${facts.failedCount} | Cannot tell: ${facts.cantTellCount}`);
  console.log(`\n   Claims found:`);
  console.log(`   - Rule IDs: ${claims.ruleIds.size}`);
  console.log(`   - WCAG criteria: ${claims.wcagCriteria.size}`);
  console.log(`   - Numbers: ${claims.numbers.size}`);
  console.log(`   - Tool versions: ${Object.keys(claims.toolVersions).length}`);

  if (issues.length === 0) {
    console.log('\nOkay: All claims verified against EARL data');
  } else {
    const errors = issues.filter(i => i.severity === 'error');
    const warnings = issues.filter(i => i.severity === 'warning');

    if (errors.length > 0) {
      console.log(`\nError: ${errors.length} ERROR(S):`);
      errors.forEach(e => console.log(`   - ${e.message}`));
    }
    if (warnings.length > 0) {
      console.log(`\nWarning: ${warnings.length} WARNING(S):`);
      warnings.forEach(w => console.log(`   - ${w.message}`));
    }
  }

  if (strict && issues.some(i => i.severity === 'error')) {
    process.exit(1);
  }

  return result;
}

// ============================================
// CLI
// ============================================

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log(`
Usage:
  tsx scripts/cli/fact-check.ts --explanation <file> --earl <file> [options]

Options:
  --explanation <file>    Explanation file to validate (required)
  --earl <file>           EARL report JSON file (required)
  --output <file>         Output fact-check result as JSON
  --strict                Exit code 1 on errors (default: true)
  --help, -h              Show this help
`);
    return;
  }

  const options: FactCheckOptions = {};
  for (let i = 0; i < args.length; i++) {
    switch (args[i]) {
      case '--explanation':
        options.explanationFile = args[++i];
        break;
      case '--earl':
        options.earlFile = args[++i];
        break;
      case '--output':
        options.outputFile = args[++i];
        break;
      case '--strict':
        options.strict = true;
        break;
      case '--no-strict':
        options.strict = false;
        break;
    }
  }

  if (!options.explanationFile || !options.earlFile) {
    console.error('Error: --explanation and --earl are required');
    process.exit(1);
  }

  await factCheck(options);
}

// Only run main when executed directly (not imported)
if (import.meta.url === `file://${process.argv[1]}`) {
  main().catch(console.error);
}