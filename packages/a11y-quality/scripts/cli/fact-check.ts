/**
 * @bit-a11y/a11y-quality – fact-check.ts
 * Validates that explanation texts only contain facts present in EARL data
 * Prevents hallucinated rule IDs, criterion numbers, statistics
 */

import { readFileSync, writeFileSync } from 'node:fs';
import type { EARLReport, FactCheckResult, FactCheckIssue } from '../../src/types.js';
import { printError, printOkay, printWarning } from './accessible-output.js';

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
  numbers: Map<string, number[]>;
  toolVersions: Record<string, string>;
  otherClaims: string[];
} {
  const ruleIds = new Set<string>();
  const wcagCriteria = new Set<string>();
  const numbers = new Map<string, number[]>();
  const toolVersions: Record<string, string> = {};
  const otherClaims: string[] = [];

  // Pattern: axe-core:rule-id or tool:rule
  const ruleIdPattern = /\b([a-z-]+):([a-z0-9-]+)\b/gi;
  let match;
  while ((match = ruleIdPattern.exec(text)) !== null) {
    if (match[1] && match[2]) ruleIds.add(`${match[1]}:${match[2]}`);
  }

  // Tool versions: "axe-core 4.8.0" or "Playwright 1.40.0"
  const versionPattern = /\b(axe-core|playwright|guidepup|@guidepup\/(?:playwright|virtual-screen-reader)|earl\.js)\s+(\d+(?:\.\d+)+)\b/gi;
  while ((match = versionPattern.exec(text)) !== null) {
    if (match[1] && match[2]) toolVersions[match[1]] = match[2];
  }
  const textWithoutVersions = text.replace(versionPattern, ' ');

  // Pattern: WCAG 1.4.3, 1.4.10 or 2.4.11
  const wcagPattern = /\b(?:WCAG\s*)?(\d\.\d\.\d{1,2})\b/gi;
  while ((match = wcagPattern.exec(textWithoutVersions)) !== null) {
    if (match[1]) wcagCriteria.add(match[1]);
  }

  // Pattern: X violations, Y passed, Z failed, N assertions
  // Keys match the EARL fact keys from extractFactsFromEARL.
  const numberPatterns = [
    { pattern: /(\d+)\s*(?:violations?|failed?)\b/gi, key: 'failed' },
    { pattern: /(\d+)\s*(?:passed?|passes?)\b/gi, key: 'passed' },
    { pattern: /(\d+)\s*(?:cannot tell|cantTell|cant tell)\b/gi, key: 'cantTell' },
    { pattern: /(\d+)\s*(?:inapplicable|not applicable)\b/gi, key: 'inapplicable' },
    { pattern: /(\d+)\s*(?:assertions?|checks?|tests?|results?)\b(?!\s+by\s+hand\b)/gi, key: 'total_assertions' },
    { pattern: /(\d+(?:\.\d+)?)\s*%\s*(?:pass rate|failure rate|detection rate)\b/gi, key: 'rate' }
  ];

  for (const { pattern, key } of numberPatterns) {
    while ((match = pattern.exec(text)) !== null) {
      if (!match[1]) continue;
      const value = parseFloat(match[1]);
      const values = numbers.get(key) ?? [];
      if (!values.includes(value)) values.push(value);
      numbers.set(key, values);
    }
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
function compareFacts(claims: ReturnType<typeof extractClaimsFromText>, facts: ExtractedFacts, text: string): FactCheckIssue[] {
  const issues: FactCheckIssue[] = [];

  const totalClaims = claims.ruleIds.size
    + claims.wcagCriteria.size
    + claims.numbers.size
    + Object.keys(claims.toolVersions).length
    + claims.otherClaims.length;
  if (totalClaims === 0) {
    issues.push({
      type: 'unverified-claim',
      message: 'No verifiable claims found in the explanation text; nothing could be checked against EARL data',
      location: 'text',
      expectedInEARL: 'At least one verifiable claim',
      severity: 'warning'
    });
  }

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
  for (const [key, claimedValues] of claims.numbers) {
    const factValue = facts.numbers.get(key);
    for (const claimedValue of claimedValues) {
      if (factValue === undefined) {
        issues.push({
          type: 'unverified-claim',
          message: `Numeric claim "${key}" (${claimedValue}) cannot be verified against EARL data`,
          location: 'text',
          expectedInEARL: 'No matching EARL fact',
          severity: 'warning'
        });
      } else if (factValue !== claimedValue) {
        issues.push({
          type: 'missing-number',
          message: `Number mismatch for "${key}": claimed ${claimedValue}, EARL shows ${factValue}`,
          location: 'text',
          expectedInEARL: String(factValue),
          severity: 'error'
        });
      }
    }
  }

  // Contradictions when EARL data contains failures
  if (facts.failedCount > 0) {
    const contradictionPatterns = [
      /\bno\s+(?:accessibility\s+)?(?:violations?|issues?|problems?|errors?)\b/gi,
      /\b(?:fully\s+)?(?:wcag\s+)?conformant\b/gi
    ];
    const seenPhrases = new Set<string>();
    for (const pattern of contradictionPatterns) {
      let contradictionMatch: RegExpExecArray | null;
      while ((contradictionMatch = pattern.exec(text)) !== null) {
        const phrase = contradictionMatch[0].toLowerCase();
        if (seenPhrases.has(phrase)) continue;
        seenPhrases.add(phrase);
        issues.push({
          type: 'contradiction',
          message: `Contradiction: "${contradictionMatch[0]}" claimed but EARL shows ${facts.failedCount} failed assertions`,
          location: 'text',
          expectedInEARL: `${facts.failedCount} failed assertion(s)`,
          severity: 'error'
        });
      }
    }
  }

  // Check tool versions
  for (const [tool, claimedVersion] of Object.entries(claims.toolVersions)) {
    const toolName = tool.toLowerCase();
    const factEntry = Object.entries(facts.toolVersions).find(([name]) => name.toLowerCase() === toolName);
    if (!factEntry) {
      issues.push({
        type: 'unverified-claim',
        message: `Tool version for "${tool}" cannot be verified: tool not present in EARL data`,
        location: 'text',
        expectedInEARL: `Tool versions: ${Object.keys(facts.toolVersions).join(', ') || 'none'}`,
        severity: 'warning'
      });
    } else if (factEntry[1] !== claimedVersion) {
      issues.push({
        type: 'missing-number',
        message: `Tool version mismatch for "${tool}": claimed ${claimedVersion}, EARL shows ${factEntry[1]}`,
        location: 'text',
        expectedInEARL: factEntry[1],
        severity: 'warning'
      });
    }
  }

  // Check other claims that cannot be verified against EARL data
  for (const claim of claims.otherClaims) {
    issues.push({
      type: 'unverified-claim',
      message: `Claim "${claim}" cannot be verified against EARL data`,
      location: 'text',
      expectedInEARL: 'No matching EARL fact',
      severity: 'warning'
    });
  }

  return issues;
}

/**
 * Main fact-check function
 */
export function factCheck(options: FactCheckOptions): Promise<FactCheckResult> {
  const { explanationFile, earlFile, outputFile, strict = true } = options;

  // Load files
  const explanationText = readFileSync(explanationFile, 'utf-8');
  const earlContent = readFileSync(earlFile, 'utf-8');
  const earlReport = JSON.parse(earlContent) as EARLReport;

  // Extract facts
  const facts = extractFactsFromEARL(earlReport);
  const claims = extractClaimsFromText(explanationText);

  // Compare
  const issues = compareFacts(claims, facts, explanationText);

  const result: FactCheckResult = {
    checkedAt: new Date().toISOString(),
    explanationText,
    earlReport,
    issues,
    passed: issues.filter(issue => issue.severity === 'error').length === 0
  };

  // Output
  if (outputFile) {
    writeFileSync(outputFile, JSON.stringify(result, null, 2), 'utf-8');
    printOkay(`Fact-check result written to ${outputFile}`);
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
  console.log(`   - Numbers: ${Array.from(claims.numbers.values()).reduce((sum, values) => sum + values.length, 0)}`);
  console.log(`   - Tool versions: ${Object.keys(claims.toolVersions).length}`);
  console.log(`   - Other claims: ${claims.otherClaims.length}`);

  if (issues.length === 0) {
    printOkay('All claims verified against EARL data');
  } else {
    const errors = issues.filter(issue => issue.severity === 'error');
    const warnings = issues.filter(issue => issue.severity === 'warning');

    if (errors.length > 0) {
      printError(`${errors.length} ERROR(S):`);
      errors.forEach(issue => console.log(`   - ${issue.message}`));
    }
    if (warnings.length > 0) {
      printWarning(`${warnings.length} WARNING(S):`);
      warnings.forEach(issue => console.log(`   - ${issue.message}`));
    }
  }

  if (strict && issues.some(issue => issue.severity === 'error')) {
    process.exit(1);
  }

  return Promise.resolve(result);
}

// ============================================
// CLI
// ============================================

async function main() {
  const args = process.argv.slice(2);

  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage:');
    console.log('  tsx scripts/cli/fact-check.ts --explanation <file> --earl <file> [options]');
    console.log('');
    console.log('Options:');
    console.log('  --explanation <file>    Explanation file to validate (required)');
    console.log('  --earl <file>           EARL report JSON file (required)');
    console.log('  --output <file>         Output fact-check result as JSON');
    console.log('  --strict                Exit code 1 on errors (default: true)');
    console.log('  --help, -h              Show this help');
    return;
  }

  const options: Partial<FactCheckOptions> = {};
  for (let argIndex = 0; argIndex < args.length; argIndex++) {
    switch (args[argIndex]) {
      case '--explanation':
        options.explanationFile = args[++argIndex];
        break;
      case '--earl':
        options.earlFile = args[++argIndex];
        break;
      case '--output':
        options.outputFile = args[++argIndex];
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
    printError('--explanation and --earl are required');
    process.exit(1);
  }

  await factCheck({
    explanationFile: options.explanationFile,
    earlFile: options.earlFile,
    outputFile: options.outputFile,
    strict: options.strict,
  });
}

// Only run main when executed directly (not imported)
if (process.argv[1]?.endsWith('/fact-check.ts') === true) {
  main().catch(console.error);
}