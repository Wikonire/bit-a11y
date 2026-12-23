import { describe, it, expect } from 'vitest';
import { validateAuditUrl, validateAuditConfig, resolveAllowedOrigins } from '../src/config.js';
import type { AuditConfig } from '../src/types.js';

function baseConfig(urls: string[]): AuditConfig {
  return {
    organization: { type: 'bund', name: 'BIT' },
    project: { type: 'existing', scope: 'website', wcagTarget: '2.2-aa', urls },
    tiers: { automated: true, screenReader: false, manual: false },
    output: { formats: ['json'], executiveSummary: false, technicalReport: false, accessibilityStatement: false, remediationRoadmap: false },
  };
}

describe('audit URL allowlist', () => {
  it('rejects file and ftp schemes', () => {
    const origins = resolveAllowedOrigins();
    expect(validateAuditUrl('file:///etc/passwd', origins)).toContain('Only http and https');
    expect(validateAuditUrl('ftp://example.ch/file', origins)).toContain('Only http and https');
  });
  it('allows public https URLs and rejects credentials in URLs', () => {
    const origins = resolveAllowedOrigins();
    expect(validateAuditUrl('https://example.ch', origins)).toBeNull();
    expect(validateAuditUrl('https://user:pass@example.ch', origins)).toContain('credentials are not allowed');
  });
  it('requires localhost and private addresses to be explicitly allowlisted with port', () => {
    const origins = resolveAllowedOrigins();
    expect(validateAuditUrl('http://localhost:4200', origins)).toBeNull();
    expect(validateAuditUrl('http://localhost:3000', origins)).toContain('not allowed');
    expect(validateAuditUrl('http://127.0.0.1:8080', origins)).toContain('not allowed');
    expect(validateAuditUrl('http://169.254.169.254/latest/meta-data', origins)).toContain('not allowed');
    expect(validateAuditUrl('http://localhost:3000', resolveAllowedOrigins(['http://localhost:3000']))).toBeNull();
  });
  it('validateAuditConfig reports disallowed URLs', () => {
    const errors = validateAuditConfig(baseConfig(['file:///etc/passwd', 'http://localhost:3000']));
    expect(errors).toHaveLength(2);
    expect(validateAuditConfig(baseConfig(['https://example.ch']))).toHaveLength(0);
  });
});
