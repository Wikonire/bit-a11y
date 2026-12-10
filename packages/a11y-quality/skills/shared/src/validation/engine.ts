/**
 * @bit-a11y/a11y-quality-shared — Validation Engine
 * Core validation engine shared by accessible-cli-output and validating-a11y-output.
 */

import { readFile, writeFile, stat } from 'fs/promises';
import { join, resolve, extname } from 'path';
import { glob } from 'glob';
import type {
  Rule,
  RuleConfig,
  Violation,
  ValidationResult,
  ValidateInput,
  ValidateOutput,
  ValidationEngine,
  ValidationSeverity,
} from './types.js';
import { SHARED_RULES } from './rules/shared.js';

const ALL_RULES = [...SHARED_RULES];
const RULE_MAP = new Map(ALL_RULES.map(rule => [rule.id, rule]));

function getDefaultRules(_cliMode: boolean): RuleConfig[] {
  return SHARED_RULES.map(rule => ({
    id: rule.id,
    severity: rule.defaultSeverity,
    description: rule.description,
    category: rule.category,
  }));
}

function mergeRules(defaults: RuleConfig[], overrides?: RuleConfig[]): RuleConfig[] {
  const map = new Map(defaults.map(rule => [rule.id, rule]));
  if (overrides) {
    for (const override of overrides) {
      map.set(override.id, { ...map.get(override.id), ...override });
    }
  }
  return Array.from(map.values());
}

function getEffectiveSeverity(rules: RuleConfig[], ruleId: string): ValidationSeverity {
  const rule = rules.find(ruleConfig => ruleConfig.id === ruleId);
  return rule?.severity ?? 'off';
}

export class ValidationEngineImpl implements ValidationEngine {
  private rules: Rule[];

  constructor(rules?: Rule[]) {
    this.rules = rules ?? ALL_RULES;
  }

  getRules(): Rule[] {
    return this.rules;
  }

  getRule(id: string): Rule | undefined {
    return this.rules.find(rule => rule.id === id);
  }

  validateString(content: string, ruleConfigs?: RuleConfig[]): Violation[] {
    const activeRules = ruleConfigs 
      ? this.rules.filter(rule => ruleConfigs.some(ruleConfig => ruleConfig.id === rule.id && ruleConfig.severity !== 'off'))
      : this.rules.filter(rule => rule.defaultSeverity !== 'off');

    const allViolations: Violation[] = [];
    for (const rule of activeRules) {
      try {
        const violations = rule.check(content);
        allViolations.push(...violations);
      } catch (error) {
        console.error(`Rule ${rule.id} failed:`, error);
      }
    }
    return allViolations;
  }

  async validateFile(filePath: string, ruleConfigs?: RuleConfig[]): Promise<Violation[]> {
    const content = await readFile(filePath, 'utf-8');
    return this.validateString(content, ruleConfigs);
  }

  fix(content: string, violations: Violation[]): string {
    let fixed = content;
    const lines = content.split('\n');
    
    // Sort violations by line/column descending to fix from bottom up
    const sorted = [...violations].sort((a, b) => {
      const lineA = a.line ?? 0;
      const lineB = b.line ?? 0;
      if (lineA !== lineB) return lineB - lineA;
      return (b.column ?? 0) - (a.column ?? 0);
    });

    for (const violation of sorted) {
      if (!violation.fixable || !violation.replacement) continue;
      const lineIdx = (violation.line ?? 1) - 1;
      if (lineIdx >= 0 && lineIdx < lines.length) {
        const line = lines[lineIdx]!;
        const col = (violation.column ?? 1) - 1;
        const rule = this.getRule(violation.ruleId);
        if (rule?.fix) {
          lines[lineIdx] = rule.fix(line, violation);
        } else if (violation.replacement) {
          // Simple replacement
          lines[lineIdx] = line.substring(0, col) + violation.replacement + line.substring(col);
        }
      }
    }
    
    fixed = lines.join('\n');
    return fixed;
  }

  async validate(input: ValidateInput): Promise<ValidateOutput> {
    const { paths = [], content, rules: ruleConfigs, fix = false, ignorePatterns = [] } = input;
    const cliMode = !paths.length && !!content;
    const effectiveRules = mergeRules(getDefaultRules(cliMode), ruleConfigs);
    
    let allViolations: Violation[] = [];
    const fixedFiles: string[] = [];
    let fileCount = 0;

    if (content) {
      // Validate direct string content (CLI mode)
      fileCount = 1;
      const violations = this.validateString(content, effectiveRules);
      allViolations.push(...violations);
      
      if (fix && violations.some(v => v.fixable)) {
        const fixed = this.fix(content, violations);
        // Note: For CLI strings, we don't write back - just return fixed content in violations
      }
    } else {
      // Validate files
      const files = await this.resolveFiles(paths, ignorePatterns);
      fileCount = files.length;
      
      for (const filePath of files) {
        const violations = await this.validateFile(filePath, effectiveRules);
        // Add file path to violations
        for (const v of violations) {
          v.file = filePath;
        }
        allViolations.push(...violations);
        
        if (fix && violations.some(v => v.fixable)) {
          const content = await readFile(filePath, 'utf-8');
          const fixed = this.fix(content, violations);
          await writeFile(filePath, fixed);
          fixedFiles.push(filePath);
        }
      }
    }

    const violationCount = allViolations.length;
    const errorCount = allViolations.filter(violation => violation.severity === 'error').length;
    const warningCount = allViolations.filter(violation => violation.severity === 'warning').length;
    const infoCount = allViolations.filter(violation => violation.severity === 'info').length;

    return {
      violations: allViolations,
      passed: errorCount === 0,
      fileCount,
      violationCount,
      errorCount,
      warningCount,
      infoCount,
      fixedFiles: fixedFiles.length > 0 ? fixedFiles : undefined,
    };
  }

  private async resolveFiles(paths: string[], ignorePatterns: string[]): Promise<string[]> {
    const files: string[] = [];
    
    for (const pattern of paths) {
      const matches = await glob(pattern, {
        ignore: ignorePatterns,
        nodir: true,
        absolute: true,
      });
      for (const file of matches) {
        if (!this.shouldIgnore(file, ignorePatterns)) {
          files.push(file);
        }
      }
    }
    
    // Deduplicate
    return [...new Set(files)];
  }

  private shouldIgnore(filePath: string, ignorePatterns: string[]): boolean {
    const ext = extname(filePath).toLowerCase();
    const textExtensions = ['.md', '.txt', '.ts', '.js', '.json', '.yaml', '.yml', '.html', '.css', '.scss', '.vue', '.svelte', '.jsx', '.tsx'];
    
    if (!textExtensions.includes(ext)) return true;
    
    for (const pattern of ignorePatterns) {
      if (filePath.includes(pattern)) return true;
    }
    
    return false;
  }
}

export function createValidationEngine(rules?: Rule[]): ValidationEngine {
  return new ValidationEngineImpl(rules);
}

export { getDefaultRules, mergeRules, getEffectiveSeverity };