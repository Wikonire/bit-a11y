/**
 * Configuration for checking-screen-reader-support skill
 */

import { z } from 'zod';
import type { SRCheckConfig, SRCheckConfigInput, SRMatrixConfig, ScreenreaderName, OSName, BrowserName } from './types.js';

const SRMatrixConfigSchema = z.object({
  screenreaders: z.array(z.enum(['nvda', 'voiceover', 'orca'])).default(['nvda', 'voiceover']),
  os: z.array(z.enum(['macos-14', 'macos-15', 'windows-2022', 'windows-2025', 'linux'])).default(['macos-14', 'macos-15', 'windows-2022', 'windows-2025']),
  browsers: z.array(z.enum(['chrome', 'edge', 'safari', 'firefox'])).default(['chrome', 'edge', 'safari', 'firefox']),
});

const SRCheckConfigSchema = z.object({
  baselineDir: z.string().default('sr-snapshots'),
  resultsDir: z.string().default('sr-results'),
  snapshotsDir: z.string().default('sr-snapshots'),
  earlDir: z.string().default('earl-reports'),
  matrix: SRMatrixConfigSchema.default({ screenreaders: ['nvda', 'voiceover'], os: ['macos-14', 'macos-15', 'windows-2022', 'windows-2025'], browsers: ['chrome', 'edge', 'safari', 'firefox'] }),
  tccCheckEnabled: z.boolean().default(true),
  approvalRequired: z.boolean().default(true),
});

export type SRCheckConfigSchemaType = z.infer<typeof SRCheckConfigSchema>;

const DEFAULT_MATRIX: SRMatrixConfig = {
  screenreaders: ['nvda', 'voiceover'],
  os: ['macos-14', 'macos-15', 'windows-2022', 'windows-2025'],
  browsers: ['chrome', 'edge', 'safari', 'firefox'],
};

export const DEFAULT_CONFIG: SRCheckConfig = SRCheckConfigSchema.parse({});

export function mergeSRCheckConfig(userConfig: SRCheckConfigInput = {}): SRCheckConfig {
  const matrix = userConfig.matrix ? {
    screenreaders: userConfig.matrix.screenreaders ?? DEFAULT_CONFIG.matrix.screenreaders,
    os: userConfig.matrix.os ?? DEFAULT_CONFIG.matrix.os,
    browsers: userConfig.matrix.browsers ?? DEFAULT_CONFIG.matrix.browsers,
  } : DEFAULT_CONFIG.matrix;

  return {
    baselineDir: userConfig.baselineDir ?? DEFAULT_CONFIG.baselineDir,
    resultsDir: userConfig.resultsDir ?? DEFAULT_CONFIG.resultsDir,
    snapshotsDir: userConfig.snapshotsDir ?? DEFAULT_CONFIG.snapshotsDir,
    earlDir: userConfig.earlDir ?? DEFAULT_CONFIG.earlDir,
    matrix,
    tccCheckEnabled: userConfig.tccCheckEnabled ?? DEFAULT_CONFIG.tccCheckEnabled,
    approvalRequired: userConfig.approvalRequired ?? DEFAULT_CONFIG.approvalRequired,
  };
}

export function validateSRCheckConfig(config: unknown): SRCheckConfig {
  return SRCheckConfigSchema.parse(config);
}

export function generateMatrixCombinations(matrix: SRMatrixConfig): Array<{ screenreader: ScreenreaderName; os: OSName; browser: BrowserName }> {
  const combinations: Array<{ screenreader: ScreenreaderName; os: OSName; browser: BrowserName }> = [];

  for (const sr of matrix.screenreaders) {
    for (const os of matrix.os) {
      for (const browser of matrix.browsers) {
        // Validate compatibility
        if (sr === 'voiceover' && (os === 'windows-2022' || os === 'windows-2025' || os === 'linux')) continue;
        if (sr === 'nvda' && (os === 'macos-14' || os === 'macos-15' || os === 'linux')) continue;
        if (sr === 'orca' && os !== 'linux') continue;
        if (sr === 'voiceover' && browser === 'edge') continue;
        if (sr === 'voiceover' && browser === 'firefox') continue;
        if (sr === 'nvda' && browser === 'safari') continue;
        if (sr === 'orca' && (browser !== 'chrome' && browser !== 'firefox')) continue;

        combinations.push({ screenreader: sr, os, browser });
      }
    }
  }

  return combinations;
}

export function getFixtureName(screenreader: ScreenreaderName): string {
  switch (screenreader) {
    case 'voiceover':
      return 'voiceOverTest';
    case 'orca':
      return 'orcaTest';
    default:
      return 'nvdaTest';
  }
}

export function getOSDisplayName(os: OSName): string {
  const map: Record<OSName, string> = {
    'macos-14': 'macOS 14 (Sonoma)',
    'macos-15': 'macOS 15 (Sequoia)',
    'windows-2022': 'Windows Server 2022',
    'windows-2025': 'Windows Server 2025',
    'linux': 'Linux',
  };
  return map[os];
}

export function getBrowserDisplayName(browser: BrowserName): string {
  const map: Record<BrowserName, string> = {
    'chrome': 'Chrome',
    'edge': 'Edge',
    'safari': 'Safari',
    'firefox': 'Firefox',
  };
  return map[browser];
}