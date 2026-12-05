/**
 * ARIA Snapshot Generator
 * Handles ARIA snapshot creation and approval workflow
 */

import type { WritingTestsSkillConfig, GeneratedTestFile } from '../types.js';
import { writeFile, ensureDir, generateTestFileName, resolveOutputPaths } from '@bit-a11y/a11y-quality-shared';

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
    await ensureDir(dir);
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
        .filter(f => f.endsWith('.snap') || f.endsWith('.aria-snapshot'))
        .map(f => path.parse(f).name);
    } catch {
      return [];
    }
  }

  /**
   * Creates snapshot approval record
   */
  async createApprovalRecord(
    snapshotName: string,
    approvedBy: string,
    notes?: string
  ): Promise<void> {
    const fs = await import('fs/promises');
    const path = await import('path');

    const dir = this.getSnapshotDir();
    await ensureDir(dir);

    const record = {
      snapshotName,
      approvedAt: new Date().toISOString(),
      approvedBy,
      notes,
      version: '1.0',
    };

    const recordPath = path.join(dir, `${snapshotName}.approval.json`);
    await fs.writeFile(recordPath, JSON.stringify(record, null, 2), 'utf-8');
  }

  /**
   * Checks if snapshot is approved
   */
  async isApproved(snapshotName: string): Promise<boolean> {
    const fs = await import('fs/promises');
    const path = await import('path');

    const dir = this.getSnapshotDir();
    const recordPath = path.join(dir, `${snapshotName}.approval.json`);

    try {
      const content = await fs.readFile(recordPath, 'utf-8');
      const record = JSON.parse(content);
      return !!record.approvedAt;
    } catch {
      return false;
    }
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