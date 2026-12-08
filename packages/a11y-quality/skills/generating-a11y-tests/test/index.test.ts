/**
 * @bit-a11y/generating-a11y-tests — Tests
 */

import { describe, it, expect } from 'vitest';
import {
  generateTestCases,
  DEFAULT_OPTIONS,
  exportTestCases,
  matchProseRules,
  matchCodeRules,
  CONTEXT_RULES
} from '../src/index.js';

describe('generating-a11y-tests', () => {
  describe('matchProseRules', () => {
    it('matches login form patterns', () => {
      const prose = 'User must be able to login with username and password';
      const rules = matchProseRules(prose);
      
      expect(rules.length).toBeGreaterThan(0);
      const loginRule = rules.find(r => r.id === 'form-login');
      expect(loginRule).toBeDefined();
      expect(loginRule!.confidence).toBe('high');
    });

    it('matches modal dialog patterns', () => {
      const prose = 'A modal dialog opens when user clicks the button';
      const rules = matchProseRules(prose);
      
      const dialogRule = rules.find(r => r.id === 'dialog-modal');
      expect(dialogRule).toBeDefined();
    });

    it('matches autocomplete patterns', () => {
      const prose = 'Search input with autocomplete suggestions';
      const rules = matchProseRules(prose);
      
      const acRule = rules.find(r => r.id === 'control-autocomplete');
      expect(acRule).toBeDefined();
    });

    it('returns empty for unrelated text', () => {
      const prose = 'The weather is nice today';
      const rules = matchProseRules(prose);
      
      expect(rules.length).toBe(0);
    });
  });

  describe('matchCodeRules', () => {
    it('matches dialog role in code', () => {
      const artifacts = [{
        tagName: 'div',
        attributes: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'title' },
        className: 'modal-overlay'
      }];
      
      const rules = matchCodeRules(artifacts);
      const dialogRule = rules.find(r => r.id === 'dialog-modal');
      expect(dialogRule).toBeDefined();
    });

    it('matches combobox role', () => {
      const artifacts = [{
        tagName: 'input',
        attributes: { role: 'combobox', 'aria-autocomplete': 'list', 'aria-controls': 'listbox', 'aria-expanded': 'false' }
      }];
      
      const rules = matchCodeRules(artifacts);
      const comboRule = rules.find(r => r.id === 'control-autocomplete');
      expect(comboRule).toBeDefined();
    });

    it('matches native select', () => {
      const artifacts = [{
        tagName: 'select',
        attributes: {},
        className: 'form-select'
      }];
      
      const rules = matchCodeRules(artifacts);
      const selectRule = rules.find(r => r.id === 'control-select');
      expect(selectRule).toBeDefined();
    });

    it('matches alert role', () => {
      const artifacts = [{
        tagName: 'div',
        attributes: { role: 'alert', 'aria-live': 'assertive' },
        className: 'error-message'
      }];
      
      const rules = matchCodeRules(artifacts);
      const alertRule = rules.find(r => r.id === 'feedback-alert');
      expect(alertRule).toBeDefined();
    });
  });

  describe('generateTestCases', () => {
    it('generates baseline tests for login form', () => {
      const input = {
        proseRequirements: 'User must login with email and password',
        codeArtifacts: [{
          tagName: 'form',
          attributes: {},
          className: 'login-form'
        }, {
          tagName: 'input',
          attributes: { type: 'email', name: 'email' }
        }, {
          tagName: 'input',
          attributes: { type: 'password', name: 'password' }
        }, {
          tagName: 'button',
          attributes: { type: 'submit' },
          className: 'login-btn'
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, DEFAULT_OPTIONS);
      
      expect(result.testCases.length).toBeGreaterThan(0);
      expect(result.impliedComponentTypes).toContain('form');
      expect(result.impliedComponentTypes).toContain('textbox');
      expect(result.impliedComponentTypes).toContain('button');
      expect(result.summary.totalTests).toBeGreaterThan(0);
    });

    it('generates APG tests for dialog', () => {
      const input = {
        proseRequirements: 'Modal dialog with close button',
        codeArtifacts: [{
          tagName: 'div',
          attributes: { role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': 'dialog-title' }
        }, {
          tagName: 'button',
          attributes: { 'aria-label': 'Close' }
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { ...DEFAULT_OPTIONS, includeAPG: true });
      
      const apgTests = result.testCases.filter(t => t.source === 'apg');
      expect(apgTests.length).toBeGreaterThan(0);
      
      // Should have dialog APG tests
      const dialogTests = apgTests.filter(t => t.componentType === 'dialog');
      expect(dialogTests.length).toBeGreaterThan(0);
    });

    it('filters by tier', () => {
      const input = {
        proseRequirements: 'Button must be accessible',
        codeArtifacts: [{
          tagName: 'button',
          attributes: { type: 'button' }
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { ...DEFAULT_OPTIONS, tiers: [1], includeAPG: false, includeContextRules: false });
      
      for (const test of result.testCases) {
        expect(test.tier).toBe(1);
      }
    });

    it('filters by confidence', () => {
      const input = {
        proseRequirements: 'Login form',
        codeArtifacts: [{
          tagName: 'form'
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { ...DEFAULT_OPTIONS, minConfidence: 'high' });
      
      for (const test of result.testCases) {
        expect(test.confidence).toBe('high');
      }
    });

    it('includes ech0059-v3 profile', () => {
      const input = {
        proseRequirements: 'Accessible button',
        codeArtifacts: [{
          tagName: 'button'
        }],
        wcagProfile: 'ech0059-v3' as const
      };

      const result = generateTestCases(input, DEFAULT_OPTIONS);
      
      expect(result.testCases.length).toBeGreaterThan(0);
      // ech0059-v3 includes 4.1.1 (page-level) but baseline tests are per-component
      // Verify we get tests for criteria in both profiles
      const has412 = result.testCases.some(t => t.wcagCriteria.includes('4.1.2'));
      expect(has412).toBe(true);
    });
  });

  describe('exportTestCases', () => {
    it('exports to JSON', () => {
      const result = generateTestCases({
        proseRequirements: 'Test button',
        codeArtifacts: [{ tagName: 'button' }],
        wcagProfile: 'wcag22-aa'
      }, DEFAULT_OPTIONS);

      const json = exportTestCases(result, 'json');
      expect(() => JSON.parse(json)).not.toThrow();
    });

    it('exports to Markdown', () => {
      const result = generateTestCases({
        proseRequirements: 'Test button',
        codeArtifacts: [{ tagName: 'button' }],
        wcagProfile: 'wcag22-aa'
      }, DEFAULT_OPTIONS);

      const md = exportTestCases(result, 'markdown');
      expect(md).toContain('# Accessibility Test Cases');
      expect(md).toContain('## Test Cases');
    });

    it('exports to CSV', () => {
      const result = generateTestCases({
        proseRequirements: 'Test button',
        codeArtifacts: [{ tagName: 'button' }],
        wcagProfile: 'wcag22-aa'
      }, DEFAULT_OPTIONS);

      const csv = exportTestCases(result, 'csv');
      expect(csv).toContain('ID,Title,Component');
    });
  });

  describe('ESLint rules integration', () => {
    it('includes ESLint rules for Angular when enabled', () => {
      const input = {
        proseRequirements: 'User must login with email and password',
        codeArtifacts: [{
          tagName: 'form'
        }, {
          tagName: 'input',
          attributes: { type: 'email' }
        }, {
          tagName: 'input',
          attributes: { type: 'password' }
        }, {
          tagName: 'button',
          attributes: { type: 'submit' }
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { 
        ...DEFAULT_OPTIONS, 
        includeESLintRules: true,
        lintFramework: 'angular'
      });
      
      expect(result.eslintRules).toBeDefined();
      expect(result.eslintRules!.length).toBeGreaterThan(0);
      
      // Should have Angular template rules
      const angularRules = result.eslintRules!.filter(r => r.plugin === '@angular-eslint/eslint-plugin-template');
      expect(angularRules.length).toBeGreaterThan(0);
      
      // Should map to relevant WCAG criteria
      const has111 = result.eslintRules!.some(r => r.wcagCriteria.includes('1.1.1'));
      const has211 = result.eslintRules!.some(r => r.wcagCriteria.includes('2.1.1'));
      const has131 = result.eslintRules!.some(r => r.wcagCriteria.includes('1.3.1'));
      expect(has111 || has211 || has131).toBe(true);
    });

    it('includes ESLint rules for React', () => {
      const input = {
        proseRequirements: 'Accessible form with labels',
        codeArtifacts: [{
          tagName: 'form'
        }, {
          tagName: 'input'
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { 
        ...DEFAULT_OPTIONS, 
        includeESLintRules: true,
        lintFramework: 'react'
      });
      
      expect(result.eslintRules).toBeDefined();
      const reactRules = result.eslintRules!.filter(r => r.plugin === 'eslint-plugin-jsx-a11y');
      expect(reactRules.length).toBeGreaterThan(0);
    });

    it('includes ESLint rules for Vue', () => {
      const input = {
        proseRequirements: 'Accessible button',
        codeArtifacts: [{
          tagName: 'button'
        }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { 
        ...DEFAULT_OPTIONS, 
        includeESLintRules: true,
        lintFramework: 'vue'
      });
      
      expect(result.eslintRules).toBeDefined();
      const vueRules = result.eslintRules!.filter(r => r.plugin === 'eslint-plugin-vuejs-accessibility');
      expect(vueRules.length).toBeGreaterThan(0);
    });

    it('does not include ESLint rules when disabled', () => {
      const input = {
        proseRequirements: 'Test button',
        codeArtifacts: [{ tagName: 'button' }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { 
        ...DEFAULT_OPTIONS, 
        includeESLintRules: false
      });
      
      expect(result.eslintRules).toBeUndefined();
    });

    it('includes ESLint rules in Markdown export', () => {
      const input = {
        proseRequirements: 'Login form',
        codeArtifacts: [{ tagName: 'form' }, { tagName: 'input' }, { tagName: 'button' }],
        wcagProfile: 'wcag22-aa' as const
      };

      const result = generateTestCases(input, { 
        ...DEFAULT_OPTIONS, 
        includeESLintRules: true,
        lintFramework: 'angular'
      });

      const md = exportTestCases(result, 'markdown');
      expect(md).toContain('## ESLint Accessibility Rules');
      expect(md).toContain('@angular-eslint/eslint-plugin-template');
    });
  });

  describe('CONTEXT_RULES completeness', () => {
    it('has rules for all major component categories', () => {
      const categories = [
        'form-login', 'form-registration', 'form-search', 'form-contact', 'form-file-upload',
        'nav-main', 'nav-breadcrumb', 'nav-pagination', 'nav-skip-link',
        'dialog-modal', 'dialog-alert', 'dialog-tooltip',
        'table-data', 'grid-interactive', 'tree-hierarchical',
        'control-select', 'control-autocomplete', 'control-slider', 'control-tabs', 'control-switch',
        'feedback-alert', 'feedback-toast', 'feedback-progress',
        'media-image', 'media-video', 'media-audio',
        'interaction-drag-drop', 'interaction-infinite-scroll', 'interaction-carousel',
        'lang-page', 'a11y-reduced-motion', 'a11y-high-contrast', 'a11y-zoom-reflow'
      ];

      for (const cat of categories) {
        const rule = CONTEXT_RULES.find(r => r.id === cat);
        expect(rule).toBeDefined();
        expect(rule!.prosePatterns.length).toBeGreaterThan(0);
        expect(rule!.codePatterns.length).toBeGreaterThan(0);
        expect(rule!.impliedCriteria.length).toBeGreaterThan(0);
      }
    });
  });
});