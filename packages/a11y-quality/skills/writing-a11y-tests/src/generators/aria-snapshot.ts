/**
 * ARIA Snapshot Generator
 * Handles ARIA snapshot creation and approval workflow
 */

import type { WritingTestsSkillConfig } from '../types.js';
import { computeCandidateRecord, ensureDirAsync, resolveOutputPaths } from '@bit-a11y/a11y-quality-shared';

/**
 * Manages ARIA snapshot creation and approval
 */
export class AriaSnapshotGenerator {
  private config: WritingTestsSkillConfig;
  private projectRoot: string;

  constructor(config: WritingTestsSkillConfig, projectRoot: string = process.cwd()) {
    this.config = config;
    this.projectRoot = projectRoot;
  }

  /**
   * Creates a snapshot test file for a component
   */
  createSnapshotTest(componentName: string, requireApproval: boolean = true): string {
    const snapshotName = componentName.replace(/[^a-zA-Z0-9]/g, '-').toLowerCase();
    const approvalComment = requireApproval
      ? `    // NOTE: Snapshot only saved after manual approval (requireApproval: true)`
      : '';

    return `
  test('ARIA snapshot matches baseline', async ({ page }) => {
    await page.goto(url);
    const snapshot = await page.accessibility.snapshot();
    expect(snapshot).toMatchAriaSnapshot('${snapshotName}');
${approvalComment}
  });`;
  }

  /**
   * Generates snapshot update script
   */
  generateSnapshotUpdateScript(snapshotName: string): string {
    return `// Run this to update the ARIA snapshot baseline
// npx playwright test --update-snapshots ${snapshotName}
`;
  }

  /**
   * Gets snapshot directory path
   */
  getSnapshotDir(): string {
    const paths = resolveOutputPaths(this.config, this.projectRoot);
    return paths.snapshots;
  }

  /**
   * Ensures snapshot directory exists
   */
  async ensureSnapshotDir(): Promise<void> {
    const dir = this.getSnapshotDir();
    await ensureDirAsync(dir);
  }

  /**
   * Lists existing snapshots
   */
  async listSnapshots(): Promise<string[]> {
    const fs = await import('fs/promises');
    const path = await import('path');

    const dir = this.getSnapshotDir();
    try {
      const files = await fs.readdir(dir);
      return files
        .filter(file => file.endsWith('.snap') || file.endsWith('.aria-snapshot'))
        .map(file => path.parse(file).name);
    } catch {
      return [];
    }
  }

  /**
   * Creates snapshot approval record
   */
  async createApprovalRecord(
    snapshotName: string,
    _approvedBy: string,
    notes?: string
  ): Promise<{ state: 'needs_human_review'; approved: false; candidatePath: string; sha256: string }> {
    const fs = await import('fs/promises');
    const path = await import('path');

    const dir = this.getSnapshotDir();
    await ensureDirAsync(dir);

    const targetPath = path.join(dir, `${snapshotName}.aria.yml`);
    const candidate = computeCandidateRecord('aria-snapshot', targetPath, snapshotName);
    const recordPath = path.join(dir, `${snapshotName}.approval.pending.json`);
    await fs.writeFile(recordPath, JSON.stringify({
      ...candidate,
      snapshotName,
      notes,
    }, null, 2), 'utf-8');

    return {
      state: 'needs_human_review',
      approved: false,
      candidatePath: recordPath,
      sha256: candidate.sha256,
    };
  }

  /**
   * Local tools never grant approval. Approval requires a PR review on a
   * protected branch by an authorised person other than the author.
   */
  isApproved(_snapshotName: string): Promise<boolean> {
    return Promise.resolve(false);
  }
}

/**
 * Creates an ARIA snapshot generator instance
 */
export function createAriaSnapshotGenerator(
  config: WritingTestsSkillConfig,
  projectRoot?: string
): AriaSnapshotGenerator {
  return new AriaSnapshotGenerator(config, projectRoot);
}