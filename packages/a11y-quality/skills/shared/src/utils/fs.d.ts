/**
 * File System Utilities
 * Safe file writing with directory creation
 */
/**
 * Ensures directory exists
 */
export declare function ensureDir(dirPath: string): void;
/**
 * Writes file with automatic directory creation
 */
export declare function writeFile(filePath: string, content: string): void;
/**
 * Generates unique test file name
 */
export declare function generateTestFileName(baseName: string, suffix?: string, extension?: string): string;
/**
 * Resolves output paths from config
 */
export declare function resolveOutputPaths(config: {
    output: {
        baseDir: string;
        testsDir: string;
        snapshotsDir: string;
        journeysDir: string;
        vsrDir: string;
    };
}, projectRoot: string): {
    tests: string;
    snapshots: string;
    journeys: string;
    vsr: string;
};
//# sourceMappingURL=fs.d.ts.map