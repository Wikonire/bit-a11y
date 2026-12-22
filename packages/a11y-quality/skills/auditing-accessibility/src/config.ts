/**
 * @bit-a11y/auditing-accessibility
 * Configuration for audit orchestration
 */

import type { AuditConfig, AuditTier } from './types.js';
import { deepMerge } from '@bit-a11y/a11y-quality-shared';

// ============================================
// Default Configuration
// ============================================

export const DEFAULT_AUDIT_CONFIG: AuditConfig = {
  organization: {
    type: 'bund',
    name: 'Unknown',
  },
  project: {
    type: 'new',
    scope: 'website',
    wcagTarget: '2.2-aa',
    urls: [],
  },
  tiers: {
    automated: true,
    screenReader: true,
    manual: true,
  },
  output: {
    formats: ['html', 'json', 'earl'],
    executiveSummary: true,
    technicalReport: true,
    accessibilityStatement: true,
    remediationRoadmap: true,
  },
};

// ============================================
// Audit Phase Definitions
// ============================================

export const AUDIT_PHASES: {
  phase: 'scope' | 'automated' | 'screenReader' | 'manual' | 'analysis' | 'explanation' | 'validation' | 'reporting';
  name: string;
  description: string;
  requiredTiers: AuditTier[];
  skills: string[];
}[] = [
  {
    phase: 'scope',
    name: 'Scope Definition',
    description: 'Determine legal obligations, WCAG criteria, and test scope',
    requiredTiers: [],
    skills: ['advising-a11y-obligations'],
  },
  {
    phase: 'automated',
    name: 'Automated Test Generation',
    description: 'axe-core + Playwright + VSR journey tests',
    requiredTiers: ['automated'],
    skills: ['writing-a11y-tests', 'checking-screen-reader-support', 'recording-a11y-results'],
  },
  {
    phase: 'screenReader',
    name: 'Regression AT Tests',
    description: 'Real NVDA/VoiceOver/Orca via Guidepup fixtures',
    requiredTiers: ['screenReader'],
    skills: ['checking-screen-reader-support', 'recording-a11y-results'],
  },
  {
    phase: 'manual',
    name: 'Manual AT Tests',
    description: 'Paid disabled experts with own devices',
    requiredTiers: ['manual'],
    skills: ['writing-manual-sr-scripts', 'recording-a11y-results'],
  },
  {
    phase: 'analysis',
    name: 'Aggregation & Analysis',
    description: 'Merge EARL reports, coverage matrix, gap analysis, suppressions',
    requiredTiers: [],
    skills: ['recording-a11y-results', 'advising-a11y-obligations'],
  },
  {
    phase: 'explanation',
    name: 'Fact-Checked Explanations',
    description: 'Generate explanations from EARL results',
    requiredTiers: [],
    skills: ['explaining-a11y-results'],
  },
  {
    phase: 'validation',
    name: 'Output Validation',
    description: 'Validate reports for accessibility (no ALL CAPS, no brackets, etc.)',
    requiredTiers: [],
    skills: ['validating-a11y-output'],
  },
  {
    phase: 'reporting',
    name: 'Report Generation',
    description: 'Executive summary, technical report, accessibility statement, remediation roadmap',
    requiredTiers: [],
    skills: ['explaining-a11y-results', 'recording-a11y-results'],
  },
];

// ============================================
// Report Templates
// ============================================

export const REPORT_TEMPLATES = {
  executiveSummary: {
    sections: [
      'audit-metadata',
      'executive-summary',
      'legal-compliance-status',
      'coverage-overview',
      'critical-findings',
      'remediation-priorities',
      'next-steps',
    ],
  },
  technicalReport: {
    sections: [
      'audit-metadata',
      'methodology',
      'scope',
      'detailed-findings',
      'coverage-matrix',
      'gap-analysis',
      'suppressions',
      'explanations',
      'appendices',
    ],
  },
  accessibilityStatement: {
    sections: [
      'statement-header',
      'compliance-status',
      'non-accessible-content',
      'preparation-method',
      'feedback-mechanism',
      'review-date',
    ],
  },
  remediationRoadmap: {
    sections: [
      'roadmap-header',
      'critical-items',
      'high-items',
      'medium-items',
      'low-items',
      'timeline',
      'resources',
    ],
  },
};

// ============================================
// Priority & Severity Mappings
// ============================================

export const PRIORITY_ORDER: Record<string, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

export const SEVERITY_WEIGHTS: Record<string, number> = {
  critical: 10,
  high: 5,
  medium: 2,
  low: 1,
};

// ============================================
// Legal Requirement Templates (KORRIGIERT K-02)
// ============================================

export const LEGAL_REQUIREMENT_TEMPLATES = {
  'BehiG Art. 14 Abs. 2': {
    description: 'Web-Zugänglichkeitspflicht für öffentliche Stellen (BehiG Art. 14 Abs. 2, SR 151.3)',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    mandatory: true,
  },
  'BehiV Art. 10': {
    description: 'Konkrete Web-Zugänglichkeitsanforderungen (BehiV Art. 10, SR 151.31)',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    mandatory: true,
  },
  'EMBAG Art. 3 Abs. 4': {
    description: 'Barrierefreie E-Government-Dienste (EMBAG Art. 3 Abs. 4, SR 172.019)',
    wcagCriteria: ['1.1.1', '1.2.1', '1.3.1', '1.4.3', '2.1.1', '2.4.3', '2.4.6', '3.1.1', '3.2.1', '4.1.2'],
    mandatory: true,
  },
  'W013 2.3.1.1': {
    description: 'WCAG 2.1 AA für Websites und mobile Anwendungen — UNGEPRÜFT',
    wcagCriteria: [
      '1.1.1', '1.2.1', '1.2.2', '1.2.3', '1.2.4', '1.2.5',
      '1.3.1', '1.3.2', '1.3.3', '1.3.4', '1.3.5',
      '1.4.1', '1.4.2', '1.4.3', '1.4.4', '1.4.5', '1.4.10', '1.4.11', '1.4.12', '1.4.13',
      '2.1.1', '2.1.2', '2.1.4',
      '2.2.1', '2.2.2',
      '2.3.1', '2.3.2', '2.3.3',
      '2.4.1', '2.4.2', '2.4.3', '2.4.4', '2.4.5', '2.4.6', '2.4.7',
      '2.5.1', '2.5.2', '2.5.3', '2.5.4', '2.5.5', '2.5.6', '2.5.7', '2.5.8',
      '3.1.1', '3.1.2', '3.2.1', '3.2.2', '3.2.3', '3.2.4', '3.2.5', '3.2.6',
      '3.3.1', '3.3.2', '3.3.3', '3.3.4', '3.3.5', '3.3.6', '3.3.7', '3.3.8',
      '4.1.2', '4.1.3'
    ],
    mandatory: true,
    unverified: true,
    note: 'UNGEPRÜFT: W013 v1.0 (2026-01-01), Bundeskanzlei-Folien 11.12.2025.',
  },
  'W013 2.3.1.5': {
    description: 'Erklärung zur Barrierefreiheit — UNGEPRÜFT',
    wcagCriteria: ['2.4.1', '2.4.2', '2.4.4', '2.4.6', '3.1.1', '3.2.1', '3.2.2', '3.3.2'],
    mandatory: true,
    unverified: true,
  },
  'W013 2.3.1.6': {
    description: 'Feedback-Mechanismus — UNGEPRÜFT',
    wcagCriteria: ['2.4.1', '2.4.4', '3.3.2'],
    mandatory: true,
    unverified: true,
  },
};

// ============================================
// Helper Functions
// ============================================

export function mergeAuditConfig(userConfig: Partial<AuditConfig>): AuditConfig {
  return deepMerge(
    DEFAULT_AUDIT_CONFIG as unknown as Record<string, unknown>,
    userConfig as unknown as Record<string, unknown>
  ) as unknown as AuditConfig;
}

export function getPhasesForTiers(tiers: { automated: boolean; screenReader: boolean; manual: boolean }): string[] {
  return AUDIT_PHASES
    .filter(phase => phase.requiredTiers.every(tier => tiers[tier as keyof typeof tiers]))
    .map(phase => phase.phase);
}

export function getSkillsForPhase(phase: string): string[] {
  const phaseDef = AUDIT_PHASES.find(phas => phas.phase === phase);
  return phaseDef?.skills || [];
}

export const DEFAULT_ALLOWED_ORIGINS = ['http://localhost:4200'];

function normalizeAllowedOrigin(value: string): string | null {
  try {
    const parsed = new URL(value);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    return parsed.origin;
  } catch {
    return null;
  }
}

export function resolveAllowedOrigins(inputAllowedOrigins: string[] = []): string[] {
  const envOrigins = (process.env['A11Y_ALLOWED_ORIGINS'] ?? '')
    .split(',')
    .map(value => value.trim())
    .filter(value => value.length > 0);
  const origins = new Set<string>();
  for (const value of [...DEFAULT_ALLOWED_ORIGINS, ...envOrigins, ...inputAllowedOrigins]) {
    const origin = normalizeAllowedOrigin(value);
    if (origin) origins.add(origin);
  }
  return [...origins];
}

function isPrivateHost(hostname: string): boolean {
  const host = hostname.toLowerCase();
  if (
    host === 'localhost' || host.endsWith('.localhost') || host === '::1' ||
    host === '[::1]' || host === '0.0.0.0' || host === '[::]'
  ) return true;
  const ipv4 = host.match(/^(\d+)\.(\d+)\.(\d+)\.(\d+)$/);
  if (ipv4) {
    const first = Number(ipv4[1]);
    const second = Number(ipv4[2]);
    return first === 10 || first === 127 || (first === 169 && second === 254) ||
      (first === 172 && second >= 16 && second <= 31) ||
      (first === 192 && second === 168) || first === 0;
  }
  return host.startsWith('[fc') || host.startsWith('[fd') || host.startsWith('[fe80');
}

export function validateAuditUrl(rawUrl: string, allowedOrigins: string[] = DEFAULT_ALLOWED_ORIGINS): string | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    return `Invalid URL: ${rawUrl}`;
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return `Unsupported URL scheme for audit: ${rawUrl}. Only http and https are allowed.`;
  }
  if (parsed.username || parsed.password) {
    return `URL credentials are not allowed: ${rawUrl}`;
  }
  if (isPrivateHost(parsed.hostname) && !allowedOrigins.includes(parsed.origin)) {
    return `Private or local URL not allowed: ${rawUrl}. Add its origin to allowedOrigins, e.g. ${parsed.origin}`;
  }
  return null;
}

export function validateAuditConfig(config: AuditConfig, allowedOrigins?: string[]): string[] {
  const errors: string[] = [];
  const origins = resolveAllowedOrigins(allowedOrigins);
  if (!config.organization.name || config.organization.name.trim() === '') {
    errors.push('Organization name is required');
  }
  if (config.project.urls.length === 0) {
    errors.push('At least one URL is required for the audit');
  }
  for (const url of config.project.urls) {
    const urlError = validateAuditUrl(url, origins);
    if (urlError) errors.push(urlError);
  }
  if (!config.tiers.automated && !config.tiers.screenReader && !config.tiers.manual) {
    errors.push('At least one tier must be enabled');
  }
  return errors;
}