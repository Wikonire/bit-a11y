/**
 * ARIA Snapshot Generator
 * Handles ARIA snapshot creation and approval workflow
 */
import type { WritingTestsSkillConfig } from '../types.js';
/**
 * Manages ARIA snapshot creation and approval
 */
export declare class AriaSnapshotGenerator {
    private config;
    private projectRoot;
    constructor(config: WritingTestsSkillConfig, projectRoot?: string);
    /**
     * Creates a snapshot test file for a component
     */
    createSnapshotTest(componentName: string, requireApproval?: boolean): string;
    /**
     * Generates snapshot update script
     */
    generateSnapshotUpdateScript(snapshotName: string): string;
    /**
     * Gets snapshot directory path
     */
    getSnapshotDir(): string;
    /**
     * Ensures snapshot directory exists
     */
    ensureSnapshotDir(): Promise<void>;
    /**
     * Lists existing snapshots
     */
    listSnapshots(): Promise<string[]>;
    /**
     * Creates snapshot approval record
     */
    createApprovalRecord(snapshotName: string, approvedBy: string, notes?: string): Promise<void>;
    /**
     * Checks if snapshot is approved
     */
    isApproved(snapshotName: string): Promise<boolean>;
}
/**
 * Creates an ARIA snapshot generator instance
 */
export declare function createAriaSnapshotGenerator(config: WritingTestsSkillConfig, projectRoot?: string): AriaSnapshotGenerator;
//# sourceMappingURL=aria-snapshot.d.ts.map