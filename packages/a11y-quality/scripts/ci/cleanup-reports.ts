#!/usr/bin/env node
/**
 * @bit-a11y/a11y-quality – cleanup-reports.ts
 * Prunes old report files based on reports-config.json
 * Runs automatically via postinstall, can be disabled via A11Y_SKIP_CLEANUP=1
 */

import { readFileSync, unlinkSync, statSync, existsSync } from 'fs';
import { join, dirname, basename } from 'path';
import { fileURLToPath } from 'url';
import { sync as globSync } from 'glob';

const __dirname = dirname(fileURLToPath(import.meta.url));
const PACKAGE_ROOT = join(__dirname, '..', '..');
const REPORTS_DIR = join(PACKAGE_ROOT, 'reports');
const CONFIG_PATH = join(PACKAGE_ROOT, 'reports-config.json');

interface RetentionConfig {
  enabled: boolean;
  maxLogs: number;
  maxRunFiles: number;
  maxCodingReports: number;
  maxVitestReports: number;
  dryRun: boolean;
}

interface PatternsConfig {
  logs: string;
  runFiles: string;
  codingReports: string;
  vitestReports: string;
  reviewOutputs: string[];
}

interface ReportsConfig {
  retention: RetentionConfig;
  patterns: PatternsConfig;
  protected: string[];
}

function loadConfig(): ReportsConfig {
  if (!existsSync(CONFIG_PATH)) {
    console.log('[cleanup-reports] No config found, skipping');
    process.exit(0);
  }
  const raw = readFileSync(CONFIG_PATH, 'utf-8');
  return JSON.parse(raw) as ReportsConfig;
}

function shouldSkip(): boolean {
  return process.env['A11Y_SKIP_CLEANUP'] === '1' || process.env['A11Y_SKIP_CLEANUP'] === 'true';
}

function getFilesByPattern(pattern: string, baseDir: string): string[] {
  try {
    return globSync(pattern, { cwd: baseDir, absolute: true, nodir: true });
  } catch {
    return [];
  }
}

function getFilesByExactNames(names: string[], baseDir: string): string[] {
  return names
    .map(name => join(baseDir, name))
    .filter(path => existsSync(path));
}

function pruneFiles(
  files: string[],
  maxKeep: number,
  label: string,
  dryRun: boolean,
  protectedSet: Set<string>
): number {
  if (maxKeep <= 0) return 0;

  const withMtime = files
    .map(file => {
      try {
        return { path: file, mtime: statSync(file).mtimeMs };
      } catch {
        return { path: file, mtime: 0 };
      }
    })
    .filter(file => file.mtime > 0)
    .sort((first, second) => second.mtime - first.mtime);

  const toDelete = withMtime.slice(maxKeep);
  let deleted = 0;

  for (const file of toDelete) {
    const name = basename(file.path);
    if (protectedSet.has(name)) {
      console.log(`[cleanup-reports] Protected, skipping: ${name}`);
      continue;
    }
    if (dryRun) {
      console.log(`[cleanup-reports] [DRY RUN] Would delete ${label}: ${name}`);
    } else {
      try {
        unlinkSync(file.path);
        console.log(`[cleanup-reports] Deleted ${label}: ${name}`);
        deleted++;
      } catch (error) {
        console.error(`[cleanup-reports] Failed to delete ${label} ${name}:`, error);
      }
    }
  }

  if (toDelete.length > 0 && deleted === 0 && !dryRun) {
    console.log(`[cleanup-reports] No ${label} files deleted (all protected or errors)`);
  }

  return deleted;
}

function main(): void {
  console.log('[cleanup-reports] Starting reports cleanup...');

  if (shouldSkip()) {
    console.log('[cleanup-reports] Skipped (A11Y_SKIP_CLEANUP=1)');
    process.exit(0);
  }

  const config = loadConfig();

  if (!config.retention.enabled) {
    console.log('[cleanup-reports] Disabled in config (retention.enabled=false)');
    process.exit(0);
  }

  if (!existsSync(REPORTS_DIR)) {
    console.log('[cleanup-reports] Reports directory does not exist, nothing to do');
    process.exit(0);
  }

  const protectedSet = new Set(config.protected);
  const { retention, patterns } = config;
  let totalDeleted = 0;

  // Prune review-output-*.log
  const logFiles = getFilesByPattern(patterns.logs, REPORTS_DIR);
  totalDeleted += pruneFiles(logFiles, retention.maxLogs, 'log', retention.dryRun, protectedSet);

  // Prune runs/*.json
  const runsDir = join(REPORTS_DIR, 'runs');
  const runFiles = existsSync(runsDir) ? getFilesByPattern(patterns.runFiles, REPORTS_DIR) : [];
  totalDeleted += pruneFiles(runFiles, retention.maxRunFiles, 'run file', retention.dryRun, protectedSet);

  // Prune coding-report-*.md in reports/
  const codingReportFiles = getFilesByPattern(patterns.codingReports, REPORTS_DIR);
  totalDeleted += pruneFiles(codingReportFiles, retention.maxCodingReports, 'coding report', retention.dryRun, protectedSet);

  // Prune vitest*.json
  const vitestFiles = getFilesByPattern(patterns.vitestReports, REPORTS_DIR);
  totalDeleted += pruneFiles(vitestFiles, retention.maxVitestReports, 'vitest report', retention.dryRun, protectedSet);

  // Prune review outputs (review.json, REVIEW.md, reviewer-eval.md) - keep latest 1 each
  const reviewOutputFiles = getFilesByExactNames(patterns.reviewOutputs, REPORTS_DIR);
  // For review outputs, we keep only the most recent one (maxVitestReports doesn't apply, use 1)
  totalDeleted += pruneFiles(reviewOutputFiles, 1, 'review output', retention.dryRun, protectedSet);

  if (retention.dryRun) {
    console.log(`[cleanup-reports] DRY RUN complete. Would delete ${totalDeleted} files.`);
  } else {
    console.log(`[cleanup-reports] Complete. Deleted ${totalDeleted} files.`);
  }
}

main();