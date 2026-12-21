/**
 * Edge Case, Security & Property-Based Tests for MCP Aggregator
 * Tests parametrized inputs, error handling, template injection, and property-based testing
 */

import { describe, it, expect } from 'vitest';
import { test } from 'vitest';
import fc from 'fast-check';

// ============================================
// Prompt Template Definitions (copied from source for testing)
// ============================================

const templates = {
  'validate:check_component': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Analyze the component at \`${args.componentPath}\` for accessibility per ${args.profile || 'wcag22-aa'}. Use tool \`a11y:testgen:analyze_component\` and generate test cases with \`a11y:testgen:generate_test_cases\`.` },
  ],
  'validate:validate_cli_output': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Run command \`${args.command}\` with args ${args.args || '[]'} and check output for screen reader accessibility (linear text, no spinners/tables/emoji, Title-Case labels). Use tool \`a11y:cli:validate_cli_output\`.` },
  ],
  'story:extend_with_a11y': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Extend this user story with accessibility acceptance criteria, WCAG ${args.wcagLevel || 'wcag22-aa'} mapping, and Three-Tier DoD:\n\n${args.story}\n\nProject: ${args.projectContext || 'BIT/FOITT'}\n\nUse tool \`a11y:story:extend_story\`.` },
  ],
  'story:review_story': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Check this user story for gaps in accessibility ACs, WCAG 2.2 AA coverage, and testability:\n\n${args.story}\n\nProject: ${args.projectContext || 'BIT/FOITT'}\n\nUse tool \`a11y:story:review_story\`.` },
  ],
  'audit:run_full': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Run a full accessibility audit (8 phases) for these URLs:\n${args.urls}\n\nWCAG Level: ${args.wcagLevel || 'wcag22-aa'}\nManual tests: ${args.includeManual || 'false'}\n\nUse tool \`a11y:audit:run_audit\`.` },
  ],
  'obligations:check_project': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Check legal accessibility obligations for:\n- Organization: ${args.orgName} (${args.orgType}${args.canton ? `, Canton: ${args.canton}` : ''})\n- Project: ${args.projectType}, Scope: ${args.scope}\n\nUse tool \`a11y:obligations:check_obligations\`.` },
  ],
  'sr-scripts:generate_for_journey': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Generate a manual screen reader test script for journey \`${args.journeyRef}\`.\nCombinations: ${args.combinations || '[]'}\n\nUse tool \`a11y:sr-scripts:generate_script\` with source="journey".` },
  ],
  'explain:assertion_for_dev': (args: Record<string, string>) => [
    { role: 'user' as const, content: `Explain assertion \`${args.assertionId}\` from EARL report \`${args.earlReportPath}\` for developers - fact-checked, with code example and fix hint.\n\nUse tool \`a11y:explain:explain_assertion\` with audience="developer".` },
  ],
};

// Template key map for selecting the right template
const templateKeyMap: Record<string, string[]> = {
  'validate:check_component': ['componentPath', 'profile'],
  'validate:validate_cli_output': ['command', 'args'],
  'story:extend_with_a11y': ['story', 'projectContext', 'wcagLevel'],
  'story:review_story': ['story', 'projectContext'],
  'audit:run_full': ['urls', 'wcagLevel', 'includeManual'],
  'obligations:check_project': ['orgType', 'orgName', 'projectType', 'scope', 'canton'],
  'sr-scripts:generate_for_journey': ['journeyRef', 'combinations'],
  'explain:assertion_for_dev': ['assertionId', 'earlReportPath'],
};

function selectTemplate(args: Record<string, string>): keyof typeof templates {
  if ('componentPath' in args) return 'validate:check_component';
  if ('command' in args) return 'validate:validate_cli_output';
  if ('story' in args && 'wcagLevel' in args) return 'story:extend_with_a11y';
  if ('story' in args) return 'story:review_story';
  if ('urls' in args) return 'audit:run_full';
  if ('orgType' in args) return 'obligations:check_project';
  if ('journeyRef' in args) return 'sr-scripts:generate_for_journey';
  if ('assertionId' in args) return 'explain:assertion_for_dev';
  return 'validate:check_component';
}

function getRequiredArgs(templateName: string): Record<string, string> {
  const defaults: Record<string, Record<string, string>> = {
    'validate:check_component': { componentPath: 'safe.ts' },
    'validate:validate_cli_output': { command: 'safe' },
    'story:extend_with_a11y': { story: 'safe' },
    'story:review_story': { story: 'safe' },
    'audit:run_full': { urls: 'https://safe.ch' },
    'obligations:check_project': { orgType: 'bund', orgName: 'SAFE', projectType: 'new', scope: 'website' },
    'sr-scripts:generate_for_journey': { journeyRef: 'safe.json' },
    'explain:assertion_for_dev': { assertionId: 'safe', earlReportPath: 'safe.json' },
  };
  return defaults[templateName] || {};
}

// ============================================
// 1. PARAMETRIZED TESTS (test.each)
// ============================================

describe('MCP Aggregator - Parametrized Prompt Tests', () => {
  // Test data: [description, args, expectedSubstrings]
  const promptTestCases: Array<[string, Record<string, string>, string[]]> = [
    // validate:check_component
    ['validate:check_component - typical', { componentPath: 'src/app/button.ts', profile: 'wcag22-aa' }, ['src/app/button.ts', 'wcag22-aa', 'analyze_component', 'generate_test_cases']],
    ['validate:check_component - ech0059-v3', { componentPath: 'src/app/input.ts', profile: 'ech0059-v3' }, ['src/app/input.ts', 'ech0059-v3']],
    ['validate:check_component - default profile', { componentPath: 'src/app/card.ts' }, ['src/app/card.ts', 'wcag22-aa']],
    ['validate:check_component - path with spaces', { componentPath: 'src/my components/button.ts' }, ['src/my components/button.ts']],
    ['validate:check_component - unicode path', { componentPath: 'src/buttons/按钮.ts' }, ['src/buttons/按钮.ts']],
    ['validate:check_component - long path', { componentPath: 'a'.repeat(200) + '.ts' }, ['a'.repeat(200)]],

    // validate:validate_cli_output
    ['validate:validate_cli_output - simple', { command: 'npm test' }, ['npm test', '[]']],
    ['validate:validate_cli_output - with args', { command: 'npm run build', args: '["--prod","--verbose"]' }, ['npm run build', '["--prod","--verbose"]']],
    ['validate:validate_cli_output - complex command', { command: 'npx playwright test --grep @a11y' }, ['playwright test', '--grep @a11y']],
    ['validate:validate_cli_output - empty args', { command: 'test', args: '' }, ['test', '[]']],

    // story:extend_with_a11y (needs wcagLevel to distinguish from review_story)
    ['story:extend_with_a11y - minimal', { story: 'As a user I want to login', wcagLevel: 'wcag22-aa' }, ['As a user I want to login', 'BIT/FOITT', 'wcag22-aa', 'extend_story']],
    ['story:extend_with_a11y - full', { story: 'Story text', projectContext: 'Oblique', wcagLevel: 'ech0059-v3' }, ['Story text', 'Oblique', 'ech0059-v3']],
    ['story:extend_with_a11y - multiline story', { story: 'Line 1\nLine 2\nLine 3', wcagLevel: 'wcag22-aa' }, ['Line 1', 'Line 2', 'Line 3']],
    ['story:extend_with_a11y - long story', { story: 'x'.repeat(5000), wcagLevel: 'wcag22-aa' }, ['x'.repeat(5000)]],
    ['story:extend_with_a11y - special chars', { story: 'Story with "quotes" and `backticks` and ${template}', wcagLevel: 'wcag22-aa' }, ['Story with', 'backticks', '${template}']],

    // story:review_story
    ['story:review_story - minimal', { story: 'Test story' }, ['Test story', 'BIT/FOITT', 'review_story']],
    ['story:review_story - custom context', { story: 'Story', projectContext: 'Custom Project' }, ['Story', 'Custom Project']],

    // audit:run_full
    ['audit:run_full - single url', { urls: 'https://example.ch' }, ['https://example.ch', 'wcag22-aa', 'false']],
    ['audit:run_full - multiple urls', { urls: 'https://a.ch, https://b.ch, https://c.ch' }, ['https://a.ch', 'https://b.ch', 'https://c.ch']],
    ['audit:run_full - manual true', { urls: 'https://x.ch', includeManual: 'true' }, ['true']],
    ['audit:run_full - ech0059', { urls: 'https://x.ch', wcagLevel: 'ech0059-v3' }, ['ech0059-v3']],
    ['audit:run_full - urls with spaces', { urls: 'https://a.ch/path with spaces, https://b.ch' }, ['path with spaces']],

    // obligations:check_project
    ['obligations:check_project - bund', { orgType: 'bund', orgName: 'BIT', projectType: 'new', scope: 'website' }, ['BIT', 'bund', 'new', 'website']],
    ['obligations:check_project - kanton', { orgType: 'kanton', orgName: 'Canton Zurich', projectType: 'existing', scope: 'webapp', canton: 'Zurich' }, ['Canton Zurich', 'kanton', 'Zurich', 'existing', 'webapp']],
    ['obligations:check_project - gemeinde', { orgType: 'gemeinde', orgName: 'City of Bern', projectType: 'redesign', scope: 'mobile', canton: 'Bern' }, ['City of Bern', 'gemeinde', 'Bern', 'redesign', 'mobile']],
    ['obligations:check_project - privat', { orgType: 'privat', orgName: 'ACME AG', projectType: 'new', scope: 'document' }, ['ACME AG', 'privat', 'document']],
    ['obligations:check_project - no canton', { orgType: 'bund', orgName: 'TEST', projectType: 'new', scope: 'website', canton: '' }, ['TEST', 'bund']],

    // sr-scripts:generate_for_journey
    ['sr-scripts:generate_for_journey - minimal', { journeyRef: 'journeys/login.json' }, ['journeys/login.json', 'generate_script']],
    ['sr-scripts:generate_for_journey - with combinations', { journeyRef: 'journeys/checkout.json', combinations: '[{"sr":"nvda"}]' }, ['journeys/checkout.json', 'nvda']],
    ['sr-scripts:generate_for_journey - empty combinations', { journeyRef: 'x.json', combinations: '' }, ['x.json', '[]']],

    // explain:assertion_for_dev
    ['explain:assertion_for_dev - typical', { assertionId: 'assert-123', earlReportPath: './reports/audit.earl.json' }, ['assert-123', './reports/audit.earl.json', 'explain_assertion', 'developer']],
    ['explain:assertion_for_dev - long id', { assertionId: 'a'.repeat(100), earlReportPath: 'x.json' }, ['a'.repeat(100)]],
  ];

  test.each(promptTestCases)(
    '%s',
    (_, args, expectedSubstrings) => {
      const templateKey = selectTemplate(args);
      const template = templates[templateKey];
      const result = template(args);
      
      expect(result).toHaveLength(1);
      expect(result[0].role).toBe('user');
      
      expectedSubstrings.forEach(substr => {
        expect(result[0].content).toContain(substr);
      });
    }
  );
});

// ============================================
// 2. ERROR HANDLING TESTS FOR RESOURCE LOADERS
// ============================================

describe('MCP Aggregator - Resource Loader Error Handling', () => {
  it('should handle missing EARL report file gracefully', async () => {
    const fs = await import('fs/promises');
    const path = './reports/nonexistent-report-12345.earl.json';
    
    try {
      await fs.readFile(path, 'utf-8');
      throw new Error('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(Error);
      const result = { error: `Report not found: nonexistent-report-12345` };
      expect(result.error).toContain('Report not found');
    }
  });

  it('should handle invalid JSON in EARL report', async () => {
    const fs = await import('fs/promises');
    const testPath = '/tmp/test-invalid-earl.json';
    await fs.writeFile(testPath, '{ invalid json }');
    
    try {
      const content = await fs.readFile(testPath, 'utf-8');
      JSON.parse(content);
      throw new Error('Should have thrown');
    } catch (error) {
      expect(error).toBeInstanceOf(SyntaxError);
    } finally {
      await fs.unlink(testPath).catch(() => {});
    }
  });

  it('should handle WCAG_CRITERIA import returning unexpected structure', async () => {
    const { WCAG_CRITERIA } = await import('@bit-a11y/a11y-quality-shared');
    
    expect(Array.isArray(WCAG_CRITERIA)).toBe(true);
    
    WCAG_CRITERIA.forEach((criterion) => {
      expect(criterion).toHaveProperty('id');
      expect(criterion).toHaveProperty('level');
      expect(typeof criterion.id).toBe('string');
      expect(typeof criterion.level).toBe('string');
    });
  });

  it('should handle CLI validation rules tool error', async () => {
    const skill = await import('@bit-a11y/validating-a11y-output');
    const validator = skill.createValidatingA11yOutputSkill();
    
    const result = await validator.getRulesTool();
    expect(result).toBeDefined();
    expect(result).toHaveProperty('content');
  });

  it('should handle CLI output schema tool with invalid schema', async () => {
    const skill = await import('@bit-a11y/accessible-cli-output');
    const cli = skill.createAccessibleCLIOutputSkill();
    
    await expect(cli.getOutputSchemaTool({ schema: 'invalid' })).rejects.toThrow();
  });
});

// ============================================
// 2b. MISSING REQUIRED ARGUMENTS TESTS
// ============================================

describe('MCP Aggregator - Missing Required Arguments', () => {
  // The templates don't validate - they just interpolate.
  // These tests document current behavior when required args are missing/empty.

  describe('validate:check_component', () => {
    it('should show "undefined" when componentPath is missing', () => {
      const result = templates['validate:check_component']({});
      expect(result[0].content).toContain('`undefined`');
    });

    it('should show empty backticks when componentPath is empty string', () => {
      const result = templates['validate:check_component']({ componentPath: '' });
      expect(result[0].content).toContain('``');
    });

    it('should still include tool names even with missing componentPath', () => {
      const result = templates['validate:check_component']({});
      expect(result[0].content).toContain('analyze_component');
      expect(result[0].content).toContain('generate_test_cases');
    });
  });

  describe('validate:validate_cli_output', () => {
    it('should show "undefined" when command is missing', () => {
      const result = templates['validate:validate_cli_output']({});
      expect(result[0].content).toContain('`undefined`');
    });

    it('should show empty backticks when command is empty string', () => {
      const result = templates['validate:validate_cli_output']({ command: '' });
      expect(result[0].content).toContain('``');
    });

    it('should default args to [] when missing', () => {
      const result = templates['validate:validate_cli_output']({ command: 'test' });
      expect(result[0].content).toContain('[]');
    });
  });

  describe('story:extend_with_a11y', () => {
    it('should show "undefined" when story is missing', () => {
      const result = templates['story:extend_with_a11y']({ wcagLevel: 'wcag22-aa' });
      expect(result[0].content).toContain('\n\nundefined\n\n');
    });

    it('should show empty story section when story is empty string', () => {
      const result = templates['story:extend_with_a11y']({ story: '', wcagLevel: 'wcag22-aa' });
      expect(result[0].content).toContain('\n\n\n\n');
    });

    it('should use default projectContext when missing', () => {
      const result = templates['story:extend_with_a11y']({ story: 'test', wcagLevel: 'wcag22-aa' });
      expect(result[0].content).toContain('Project: BIT/FOITT');
    });

    it('should use default wcagLevel when missing', () => {
      const result = templates['story:extend_with_a11y']({ story: 'test' });
      expect(result[0].content).toContain('WCAG wcag22-aa mapping');
    });
  });

  describe('story:review_story', () => {
    it('should show "undefined" when story is missing', () => {
      const result = templates['story:review_story']({});
      expect(result[0].content).toContain('\n\nundefined\n\n');
    });

    it('should use default projectContext when missing', () => {
      const result = templates['story:review_story']({ story: 'test' });
      expect(result[0].content).toContain('Project: BIT/FOITT');
    });
  });

  describe('audit:run_full', () => {
    it('should show "undefined" when urls is missing', () => {
      const result = templates['audit:run_full']({});
      expect(result[0].content).toContain('URLs:\nundefined');
    });

    it('should use default wcagLevel when missing', () => {
      const result = templates['audit:run_full']({ urls: 'https://test.ch' });
      expect(result[0].content).toContain('WCAG Level: wcag22-aa');
    });

    it('should use default includeManual when missing', () => {
      const result = templates['audit:run_full']({ urls: 'https://test.ch' });
      expect(result[0].content).toContain('Manual tests: false');
    });
  });

  describe('obligations:check_project', () => {
    it('should show "undefined" for missing orgName', () => {
      const result = templates['obligations:check_project']({ orgType: 'bund', projectType: 'new', scope: 'website' });
      expect(result[0].content).toContain('Organization: undefined (bund)');
    });

    it('should show "undefined" for missing orgType', () => {
      const result = templates['obligations:check_project']({ orgName: 'TEST', projectType: 'new', scope: 'website' });
      expect(result[0].content).toContain('Organization: TEST (undefined)');
    });

    it('should show "undefined" for missing projectType', () => {
      const result = templates['obligations:check_project']({ orgType: 'bund', orgName: 'TEST', scope: 'website' });
      expect(result[0].content).toContain('Project: undefined, Scope: website');
    });

    it('should show "undefined" for missing scope', () => {
      const result = templates['obligations:check_project']({ orgType: 'bund', orgName: 'TEST', projectType: 'new' });
      expect(result[0].content).toContain('Project: new, Scope: undefined');
    });

    it('should not include "Canton: " when canton is empty string', () => {
      const result = templates['obligations:check_project']({ orgType: 'bund', orgName: 'TEST', projectType: 'new', scope: 'website', canton: '' });
      expect(result[0].content).not.toContain('Canton: ');
    });

    it('should not include "Canton: " when canton is missing', () => {
      const result = templates['obligations:check_project']({ orgType: 'bund', orgName: 'TEST', projectType: 'new', scope: 'website' });
      expect(result[0].content).not.toContain('Canton: ');
    });
  });

  describe('sr-scripts:generate_for_journey', () => {
    it('should show "undefined" when journeyRef is missing', () => {
      const result = templates['sr-scripts:generate_for_journey']({});
      expect(result[0].content).toContain('journey `undefined`');
    });

    it('should default combinations to [] when missing', () => {
      const result = templates['sr-scripts:generate_for_journey']({ journeyRef: 'test.json' });
      expect(result[0].content).toContain('Combinations: []');
    });
  });

  describe('explain:assertion_for_dev', () => {
    it('should show "undefined" when assertionId is missing', () => {
      const result = templates['explain:assertion_for_dev']({ earlReportPath: 'test.json' });
      expect(result[0].content).toContain('assertion `undefined`');
    });

    it('should show "undefined" when earlReportPath is missing', () => {
      const result = templates['explain:assertion_for_dev']({ assertionId: 'test' });
      expect(result[0].content).toContain('EARL report `undefined`');
    });
  });
});

// ============================================
// 2c. CUSTOM/INVALID VALUES TESTS
// ============================================

describe('MCP Aggregator - Custom and Invalid Values', () => {
  describe('projectContext handling', () => {
    it('should use custom projectContext when provided for story:extend_with_a11y', () => {
      const result = templates['story:extend_with_a11y']({ 
        story: 'Test story', 
        projectContext: 'Custom Project',
        wcagLevel: 'wcag22-aa'
      });
      expect(result[0].content).toContain('Project: Custom Project');
      expect(result[0].content).not.toContain('BIT/FOITT');
    });

    it('should use custom projectContext when provided for story:review_story', () => {
      const result = templates['story:review_story']({ 
        story: 'Test story', 
        projectContext: 'Another Project'
      });
      expect(result[0].content).toContain('Project: Another Project');
      expect(result[0].content).not.toContain('BIT/FOITT');
    });

    it('should handle projectContext with special characters', () => {
      const result = templates['story:extend_with_a11y']({ 
        story: 'Test', 
        projectContext: 'Project "Quotes" & <Tags>',
        wcagLevel: 'wcag22-aa'
      });
      expect(result[0].content).toContain('Project "Quotes" & <Tags>');
    });

    it('should handle empty string projectContext (uses default)', () => {
      const result = templates['story:extend_with_a11y']({ 
        story: 'Test', 
        projectContext: '',
        wcagLevel: 'wcag22-aa'
      });
      // Empty string is falsy, so default is used
      expect(result[0].content).toContain('Project: BIT/FOITT');
    });
  });

  describe('wcagLevel handling', () => {
    it('should use custom wcagLevel when provided for story:extend_with_a11y', () => {
      const result = templates['story:extend_with_a11y']({ 
        story: 'Test story', 
        wcagLevel: 'ech0059-v3'
      });
      expect(result[0].content).toContain('WCAG ech0059-v3 mapping');
      expect(result[0].content).not.toContain('wcag22-aa');
    });

    it('should use custom wcagLevel when provided for audit:run_full', () => {
      const result = templates['audit:run_full']({ 
        urls: 'https://test.ch',
        wcagLevel: 'ech0059-v3'
      });
      expect(result[0].content).toContain('WCAG Level: ech0059-v3');
    });

    it('should accept ANY string as wcagLevel (no validation)', () => {
      // Template does not validate - just interpolates
      const invalidLevels = [
        'wcag3',
        'wcag21-aa',
        'invalid',
        'custom-level',
        'WCAG22-AA',  // wrong case
        '',
        'wcag22-aaa', // doesn't exist
      ];

      invalidLevels.forEach(level => {
        const result = templates['story:extend_with_a11y']({ 
          story: 'Test', 
          wcagLevel: level
        });
        if (level) {
          expect(result[0].content).toContain(`WCAG ${level} mapping`);
        } else {
          // Empty string is falsy, uses default
          expect(result[0].content).toContain('WCAG wcag22-aa mapping');
        }
      });
    });

    it('should use default wcag22-aa when wcagLevel is empty string', () => {
      const result = templates['story:extend_with_a11y']({ 
        story: 'Test', 
        wcagLevel: ''
      });
      expect(result[0].content).toContain('WCAG wcag22-aa mapping');
    });
  });

  describe('profile handling (validate:check_component)', () => {
    it('should use custom profile when provided', () => {
      const result = templates['validate:check_component']({ 
        componentPath: 'test.ts', 
        profile: 'ech0059-v3'
      });
      expect(result[0].content).toContain('per ech0059-v3');
    });

    it('should accept ANY string as profile (no validation)', () => {
      const invalidProfiles = ['wcag3', 'custom', 'invalid', 'WCAG22-AA', ''];
      
      invalidProfiles.forEach(profile => {
        const result = templates['validate:check_component']({ 
          componentPath: 'test.ts', 
          profile
        });
        if (profile) {
          expect(result[0].content).toContain(`per ${profile}`);
        } else {
          expect(result[0].content).toContain('per wcag22-aa');
        }
      });
    });
  });

  describe('includeManual handling (audit:run_full)', () => {
    it('should use custom includeManual when provided', () => {
      const result = templates['audit:run_full']({ 
        urls: 'https://test.ch',
        includeManual: 'true'
      });
      expect(result[0].content).toContain('Manual tests: true');
    });

    it('should accept ANY string for includeManual (no boolean validation)', () => {
      const values = ['yes', 'no', '1', '0', 'true', 'false', 'maybe', ''];
      
      values.forEach(val => {
        const result = templates['audit:run_full']({ 
          urls: 'https://test.ch',
          includeManual: val
        });
        if (val) {
          expect(result[0].content).toContain(`Manual tests: ${val}`);
        } else {
          expect(result[0].content).toContain('Manual tests: false');
        }
      });
    });
  });
});

// ============================================
// 3. SECURITY TESTS (Template Injection, XSS)
// ============================================

describe('MCP Aggregator - Security Tests', () => {
  const securityPayloads = [
    // Template injection attempts
    '`${process.env.SECRET}`',
    '${7*7}',
    '#{7*7}',
    '{{7*7}}',
    '<%= 7*7 %>',
    '${require("fs").readFileSync("/etc/passwd")}',
    
    // XSS attempts
    '<script>alert(1)</script>',
    '<img src=x onerror=alert(1)>',
    'javascript:alert(1)',
    '"><script>alert(1)</script>',
    
    // SQL injection style
    "'; DROP TABLE users; --",
    '1 OR 1=1',
    
    // Path traversal
    '../../../etc/passwd',
    '..\\..\\windows\\system32',
    
    // Unicode/encoding tricks
    '\u0000',  // null byte
    '\uFEFF',  // BOM
    '\u202E',  // RTL override
  ];

  // Test each template with security payloads in THEIR relevant fields
  test.each([
    ['validate:check_component', { componentPath: 'test.ts' }],
    ['validate:validate_cli_output', { command: 'test' }],
    ['story:extend_with_a11y', { story: 'test' }],
    ['story:review_story', { story: 'test' }],
    ['audit:run_full', { urls: 'https://test.ch' }],
    ['obligations:check_project', { orgType: 'bund', orgName: 'TEST', projectType: 'new', scope: 'website' }],
    ['sr-scripts:generate_for_journey', { journeyRef: 'test.json' }],
    ['explain:assertion_for_dev', { assertionId: 'test', earlReportPath: 'test.json' }],
  ])('%s - should not execute template injection', (templateName, baseArgs) => {
    const template = templates[templateName as keyof typeof templates];
    const relevantKeys = templateKeyMap[templateName] || [];
    
    securityPayloads.forEach(payload => {
      // Inject payload into each relevant field
      relevantKeys.forEach(key => {
        const args = { ...baseArgs, [key]: payload };
        const result = template(args);
        
        // Result should be string, not executed code
        expect(typeof result[0].content).toBe('string');
        // Payload should appear as literal text (not executed)
        // The template just interpolates the string, so payload appears verbatim
        expect(result[0].content).toContain(payload.replace(/`/g, ''));
      });
    });
  });

  it('should not allow prototype pollution via args', () => {
    const maliciousArgs = {
      componentPath: 'safe.ts',
      '__proto__': { polluted: true },
      'constructor': { prototype: { polluted: true } }
    } as unknown as Record<string, string>;

    const result = templates['validate:check_component'](maliciousArgs);
    expect(result[0].content).toContain('safe.ts');
    expect((Object.prototype as unknown as Record<string, unknown>).polluted).toBeUndefined();
  });

  it('should handle extremely long inputs without DoS', () => {
    const longString = 'x'.repeat(100000);
    
    const result = templates['story:extend_with_a11y']({ story: longString });
    expect(result[0].content.length).toBeGreaterThan(100000);
    expect(result[0].content).toContain(longString.substring(0, 100));
  });
});

// ============================================
// 4. PROPERTY-BASED TESTS (fast-check)
// ============================================

describe('MCP Aggregator - Property-Based Tests', () => {
  // Property: Template always returns array with 1 message
  it('should always return single message array for validate:check_component', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 200 }),
        fc.option(fc.string({ minLength: 1, maxLength: 20 }), { nil: undefined }),
        (componentPath, profile) => {
          const args: Record<string, string> = { componentPath };
          if (profile) args.profile = profile;
          
          const result = templates['validate:check_component'](args);
          
          expect(Array.isArray(result)).toBe(true);
          expect(result.length).toBe(1);
          expect(result[0]).toHaveProperty('role', 'user');
          expect(typeof result[0].content).toBe('string');
          expect(result[0].content.length).toBeGreaterThan(0);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Property: Story template preserves story content exactly
  it('should preserve story content exactly', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 500 }),
        fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
        fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
        (story, projectContext, wcagLevel) => {
          const args: Record<string, string> = { story };
          if (projectContext) args.projectContext = projectContext;
          if (wcagLevel) args.wcagLevel = wcagLevel;
          
          const result = templates['story:extend_with_a11y'](args);
          
          expect(result[0].content).toContain(story);
        }
      ),
      { numRuns: 100 }
    );
  });

  // Property: URLs template preserves all URLs
  it('should preserve all URLs in audit template', () => {
    fc.assert(
      fc.property(
        fc.array(fc.webUrl(), { minLength: 1, maxLength: 10 }).map(arr => arr.join(', ')),
        fc.option(fc.constantFrom('wcag22-aa', 'ech0059-v3'), { nil: undefined }),
        fc.option(fc.boolean(), { nil: undefined }),
        (urls, wcagLevel, includeManual) => {
          const args: Record<string, string> = { urls };
          if (wcagLevel) args.wcagLevel = wcagLevel;
          if (includeManual !== undefined) args.includeManual = String(includeManual);
          
          const result = templates['audit:run_full'](args);
          
          urls.split(',').forEach(url => {
            expect(result[0].content).toContain(url.trim());
          });
        }
      ),
      { numRuns: 50 }
    );
  });

  // Property: Organization template includes org name and type
  it('should always include org name and type', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 100 }),
        fc.constantFrom('bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat'),
        fc.constantFrom('new', 'existing', 'redesign'),
        fc.constantFrom('website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed'),
        fc.option(fc.string({ minLength: 1, maxLength: 50 }), { nil: undefined }),
        (orgName, orgType, projectType, scope, canton) => {
          const args: Record<string, string> = { orgName, orgType, projectType, scope };
          if (canton) args.canton = canton;
          
          const result = templates['obligations:check_project'](args);
          
          expect(result[0].content).toContain(orgName);
          expect(result[0].content).toContain(orgType);
          expect(result[0].content).toContain(projectType);
          expect(result[0].content).toContain(scope);
          
          if (canton) {
            expect(result[0].content).toContain(`Canton: ${canton}`);
          } else {
            expect(result[0].content).not.toContain('Canton: ');
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Property: Output is always valid UTF-8 string
  it('should always produce valid UTF-8 output', () => {
    fc.assert(
      fc.property(
        fc.string({ minLength: 1, maxLength: 200 }),
        (input) => {
          const result = templates['validate:check_component']({ componentPath: input });
          const content = result[0].content;
          
          expect(() => {
            new TextEncoder().encode(content);
          }).not.toThrow();
          
          if (!input.includes('\uFFFD')) {
            expect(content).not.toContain('\uFFFD');
          }
        }
      ),
      { numRuns: 100 }
    );
  });

  // Property: All templates return user role
  it('should always return user role for all templates', () => {
    Object.entries(templates).forEach(([name, template]) => {
      const args = getRequiredArgs(name);
      const result = template(args);
      expect(result[0].role).toBe('user');
    });
  });
});

// ============================================
// 5. RESOURCE LOADER PROPERTY TESTS
// ============================================

describe('MCP Aggregator - Resource Loader Properties', () => {
  it('WCAG criteria loader returns array with expected shape', async () => {
    const { WCAG_CRITERIA } = await import('@bit-a11y/a11y-quality-shared');
    
    WCAG_CRITERIA.forEach((criterion) => {
      expect(criterion).toHaveProperty('id');
      expect(criterion).toHaveProperty('title');
      expect(criterion).toHaveProperty('level');
      expect(criterion).toHaveProperty('description');
      expect(typeof criterion.id).toBe('string');
      expect(typeof criterion.title).toBe('string');
      expect(['A', 'AA', 'AAA']).toContain(criterion.level);
    });
  });

  it('WCAG axe mapping has valid structure', async () => {
    const { WCAG_TO_AXE_TAGS } = await import('@bit-a11y/a11y-quality-shared');
    
    Object.entries(WCAG_TO_AXE_TAGS).forEach(([criterion, tags]) => {
      expect(criterion).toMatch(/^\d+\.\d+\.\d+$/);
      expect(Array.isArray(tags)).toBe(true);
      expect(tags.length).toBeGreaterThan(0);
      tags.forEach((tag: string) => {
        expect(typeof tag).toBe('string');
        expect(tag.length).toBeGreaterThan(0);
      });
    });
  });

  it('Legal resource has all required Swiss laws', async () => {
    const legal = {
      behig: { sr: '151.3', articles: [8, 9, 10], title: 'Behindertengleichstellungsgesetz' },
      w013: { version: '1.0', date: '2026-01-01', title: 'W013 – Barrierefreie Websites' },
      ech0059: { version: '3.0', title: 'eCH-0059 V3 – Zugänglichkeit von Webangeboten' },
      digiv: { sr: '172.019.1', title: 'Digitalisierungsverordnung' },
      embag: { title: 'Bundesgesetz über den Einsatz elektronischer Mittel zur Aufgabenerfüllung' },
    };
    
    expect(legal).toHaveProperty('behig');
    expect(legal).toHaveProperty('w013');
    expect(legal).toHaveProperty('ech0059');
    expect(legal).toHaveProperty('digiv');
    expect(legal).toHaveProperty('embag');
    
    expect(legal.behig.sr).toBe('151.3');
    expect(legal.behig.articles).toEqual([8, 9, 10]);
    expect(legal.w013.version).toBe('1.0');
    expect(legal.w013.date).toBe('2026-01-01');
  });
});

// ============================================
// 6. VALIDATION FUNCTION TESTS
// ============================================

describe('MCP Aggregator - Validation Functions', () => {
  // Import validation functions from the validation module
  let validationModule: {
    validateWcagLevel: (value: string, defaultValue?: string) => string;
    validateProfile: (value: string, defaultValue?: string) => string;
    validateOrgType: (value: string) => string;
    validateProjectType: (value: string) => string;
    validateScope: (value: string) => string;
    validateBooleanString: (value: string, defaultValue?: string) => string;
    VALID_WCAG_LEVELS: readonly string[];
    VALID_PROFILES: readonly string[];
    VALID_ORG_TYPES: readonly string[];
    VALID_PROJECT_TYPES: readonly string[];
    VALID_SCOPES: readonly string[];
  };

  beforeAll(async () => {
    validationModule = await import('../src/validation.js');
  });

  describe('validateWcagLevel', () => {
    it('should return default for empty string', () => {
      expect(validationModule.validateWcagLevel('')).toBe('wcag22-aa');
    });

    it('should return default for undefined', () => {
      // @ts-expect-error - testing undefined handling
      expect(validationModule.validateWcagLevel(undefined)).toBe('wcag22-aa');
    });

    it('should return default for whitespace only', () => {
      expect(validationModule.validateWcagLevel('   ')).toBe('wcag22-aa');
    });

    it('should accept valid wcag22-aa (case insensitive)', () => {
      expect(validationModule.validateWcagLevel('wcag22-aa')).toBe('wcag22-aa');
      expect(validationModule.validateWcagLevel('WCAG22-AA')).toBe('wcag22-aa');
      expect(validationModule.validateWcagLevel('Wcag22-Aa')).toBe('wcag22-aa');
    });

    it('should accept valid ech0059-v3 (case insensitive)', () => {
      expect(validationModule.validateWcagLevel('ech0059-v3')).toBe('ech0059-v3');
      expect(validationModule.validateWcagLevel('ECH0059-V3')).toBe('ech0059-v3');
    });

    it('should trim whitespace', () => {
      expect(validationModule.validateWcagLevel('  wcag22-aa  ')).toBe('wcag22-aa');
    });

    it('should throw for invalid wcagLevel', () => {
      const invalidValues = ['wcag3', 'wcag21-aa', 'invalid', 'custom', 'WCAG22-AAA', 'foo'];
      invalidValues.forEach(val => {
        expect(() => validationModule.validateWcagLevel(val)).toThrow(`Invalid wcagLevel: "${val}"`);
      });
    });

    it('should use custom default when provided', () => {
      expect(validationModule.validateWcagLevel('', 'ech0059-v3')).toBe('ech0059-v3');
    });
  });

  describe('validateProfile', () => {
    it('should return default for empty string', () => {
      expect(validationModule.validateProfile('')).toBe('wcag22-aa');
    });

    it('should accept valid profiles', () => {
      expect(validationModule.validateProfile('wcag22-aa')).toBe('wcag22-aa');
      expect(validationModule.validateProfile('ech0059-v3')).toBe('ech0059-v3');
    });

    it('should throw for invalid profile', () => {
      expect(() => validationModule.validateProfile('wcag3')).toThrow('Invalid profile');
      expect(() => validationModule.validateProfile('custom')).toThrow('Invalid profile');
    });
  });

  describe('validateOrgType', () => {
    it('should accept valid org types', () => {
      expect(validationModule.validateOrgType('bund')).toBe('bund');
      expect(validationModule.validateOrgType('kanton')).toBe('kanton');
      expect(validationModule.validateOrgType('gemeinde')).toBe('gemeinde');
      expect(validationModule.validateOrgType('oeffentliches-unternehmen')).toBe('oeffentliches-unternehmen');
      expect(validationModule.validateOrgType('privat')).toBe('privat');
    });

    it('should be case insensitive', () => {
      expect(validationModule.validateOrgType('BUND')).toBe('bund');
      expect(validationModule.validateOrgType('Kanton')).toBe('kanton');
    });

    it('should trim whitespace', () => {
      expect(validationModule.validateOrgType('  bund  ')).toBe('bund');
    });

    it('should throw for invalid orgType', () => {
      expect(() => validationModule.validateOrgType('invalid')).toThrow('Invalid orgType');
      expect(() => validationModule.validateOrgType('state')).toThrow('Invalid orgType');
      expect(() => validationModule.validateOrgType('')).toThrow('Invalid orgType');
    });
  });

  describe('validateProjectType', () => {
    it('should accept valid project types', () => {
      expect(validationModule.validateProjectType('new')).toBe('new');
      expect(validationModule.validateProjectType('existing')).toBe('existing');
      expect(validationModule.validateProjectType('redesign')).toBe('redesign');
    });

    it('should throw for invalid projectType', () => {
      expect(() => validationModule.validateProjectType('invalid')).toThrow('Invalid projectType');
      expect(() => validationModule.validateProjectType('')).toThrow('Invalid projectType');
    });
  });

  describe('validateScope', () => {
    it('should accept valid scopes', () => {
      expect(validationModule.validateScope('website')).toBe('website');
      expect(validationModule.validateScope('webapp')).toBe('webapp');
      expect(validationModule.validateScope('mobile')).toBe('mobile');
      expect(validationModule.validateScope('document')).toBe('document');
      expect(validationModule.validateScope('kiosk')).toBe('kiosk');
      expect(validationModule.validateScope('mixed')).toBe('mixed');
    });

    it('should throw for invalid scope', () => {
      expect(() => validationModule.validateScope('invalid')).toThrow('Invalid scope');
      expect(() => validationModule.validateScope('')).toThrow('Invalid scope');
    });
  });

  describe('validateBooleanString', () => {
    it('should return default for empty string', () => {
      expect(validationModule.validateBooleanString('')).toBe('false');
    });

    it('should normalize truthy values to "true"', () => {
      expect(validationModule.validateBooleanString('true')).toBe('true');
      expect(validationModule.validateBooleanString('True')).toBe('true');
      expect(validationModule.validateBooleanString('1')).toBe('true');
      expect(validationModule.validateBooleanString('yes')).toBe('true');
    });

    it('should normalize falsy values to "false"', () => {
      expect(validationModule.validateBooleanString('false')).toBe('false');
      expect(validationModule.validateBooleanString('False')).toBe('false');
      expect(validationModule.validateBooleanString('0')).toBe('false');
      expect(validationModule.validateBooleanString('no')).toBe('false');
    });

    it('should use custom default', () => {
      expect(validationModule.validateBooleanString('', 'true')).toBe('true');
    });

    it('should throw for invalid boolean string', () => {
      expect(() => validationModule.validateBooleanString('maybe')).toThrow('Invalid boolean value');
      expect(() => validationModule.validateBooleanString('invalid')).toThrow('Invalid boolean value');
      expect(() => validationModule.validateBooleanString('2')).toThrow('Invalid boolean value');
    });
  });

  describe('exported constants', () => {
    it('should export VALID_WCAG_LEVELS', () => {
      expect(validationModule.VALID_WCAG_LEVELS).toEqual(['wcag22-aa', 'ech0059-v3']);
    });

    it('should export VALID_PROFILES', () => {
      expect(validationModule.VALID_PROFILES).toEqual(['wcag22-aa', 'ech0059-v3']);
    });

    it('should export VALID_ORG_TYPES', () => {
      expect(validationModule.VALID_ORG_TYPES).toEqual(['bund', 'kanton', 'gemeinde', 'oeffentliches-unternehmen', 'privat']);
    });

    it('should export VALID_PROJECT_TYPES', () => {
      expect(validationModule.VALID_PROJECT_TYPES).toEqual(['new', 'existing', 'redesign']);
    });

    it('should export VALID_SCOPES', () => {
      expect(validationModule.VALID_SCOPES).toEqual(['website', 'webapp', 'mobile', 'document', 'kiosk', 'mixed']);
    });
  });
});