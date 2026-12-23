/**
 * @bit-a11y/a11y-quality – generate-rule-utils.ts
 * Shared template block for generated accessibility rules.
 */

export interface RuleTemplateInput {
  id: string;
  description: string;
  prosePatterns: string[];
  codePatterns: Array<{ type: string; pattern: string; description: string }>;
  impliedComponentTypes: string[];
  impliedCriteria: string[];
  confidence: string;
}

export function generateRuleBlock(rule: RuleTemplateInput): string {
  const prosePatterns = rule.prosePatterns.map(pattern => `      '${pattern.replace(/'/g, "\\'")}'`).join(',\n');
  const codePatterns = rule.codePatterns.map(cp =>
    `      { type: '${cp.type}', pattern: '${cp.pattern.replace(/'/g, "\\'")}', description: '${cp.description}' }`
  ).join(',\n');
  const impliedComponentTypes = rule.impliedComponentTypes.map(type => `'${type}'`).join(', ');
  const impliedCriteria = rule.impliedCriteria.map(criterion => `'${criterion}'`).join(', ');

  return `  {
    id: '${rule.id}',
    description: '${rule.description}',
    prosePatterns: [
${prosePatterns}
    ],
    codePatterns: [
${codePatterns}
    ],
    impliedComponentTypes: [${impliedComponentTypes}],
    impliedCriteria: [${impliedCriteria}],
    confidence: '${rule.confidence}'
  }`;
}
