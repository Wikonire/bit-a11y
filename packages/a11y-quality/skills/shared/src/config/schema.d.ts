/**
 * Configuration Schema for a11y-quality Skills
 * Uses Zod for validation
 */
import { z } from 'zod';
/**
 * Selector heuristic configuration
 */
export declare const SelectorHeuristicSchema: z.ZodObject<{
    pattern: z.ZodString;
    priority: z.ZodNumber;
    description: z.ZodString;
}, "strip", z.ZodTypeAny, {
    pattern: string;
    priority: number;
    description: string;
}, {
    pattern: string;
    priority: number;
    description: string;
}>;
export type SelectorHeuristic = z.infer<typeof SelectorHeuristicSchema>;
/**
 * VSR (Virtual Screen Reader) configuration
 */
export declare const VSRConfigSchema: z.ZodObject<{
    enabled: z.ZodDefault<z.ZodBoolean>;
    separateFile: z.ZodDefault<z.ZodBoolean>;
    inlineSteps: z.ZodDefault<z.ZodBoolean>;
    screenreader: z.ZodDefault<z.ZodEnum<["vsr", "nvda", "voiceover"]>>;
}, "strip", z.ZodTypeAny, {
    screenreader: "nvda" | "voiceover" | "vsr";
    enabled: boolean;
    separateFile: boolean;
    inlineSteps: boolean;
}, {
    screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
    enabled?: boolean | undefined;
    separateFile?: boolean | undefined;
    inlineSteps?: boolean | undefined;
}>;
export type VSRConfig = z.infer<typeof VSRConfigSchema>;
/**
 * ARIA Snapshot configuration
 */
export declare const SnapshotConfigSchema: z.ZodObject<{
    enabled: z.ZodDefault<z.ZodBoolean>;
    requireApproval: z.ZodDefault<z.ZodBoolean>;
    directory: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    enabled: boolean;
    requireApproval: boolean;
    directory: string;
}, {
    enabled?: boolean | undefined;
    requireApproval?: boolean | undefined;
    directory?: string | undefined;
}>;
export type SnapshotConfig = z.infer<typeof SnapshotConfigSchema>;
/**
 * Axe-core configuration
 */
export declare const AxeConfigSchema: z.ZodObject<{
    tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
    rules: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<["enabled", "disabled"]>>>;
    runOnly: z.ZodOptional<z.ZodObject<{
        type: z.ZodEnum<["tag", "rule"]>;
        values: z.ZodArray<z.ZodString, "many">;
    }, "strip", z.ZodTypeAny, {
        values: string[];
        type: "tag" | "rule";
    }, {
        values: string[];
        type: "tag" | "rule";
    }>>;
}, "strip", z.ZodTypeAny, {
    tags: string[];
    rules?: Record<string, "enabled" | "disabled"> | undefined;
    runOnly?: {
        values: string[];
        type: "tag" | "rule";
    } | undefined;
}, {
    tags?: string[] | undefined;
    rules?: Record<string, "enabled" | "disabled"> | undefined;
    runOnly?: {
        values: string[];
        type: "tag" | "rule";
    } | undefined;
}>;
export type AxeConfig = z.infer<typeof AxeConfigSchema>;
/**
 * Project-specific customizations
 */
export declare const ProjectConfigSchema: z.ZodObject<{
    customHeuristics: z.ZodOptional<z.ZodArray<z.ZodObject<{
        pattern: z.ZodString;
        priority: z.ZodNumber;
        description: z.ZodString;
    }, "strip", z.ZodTypeAny, {
        pattern: string;
        priority: number;
        description: string;
    }, {
        pattern: string;
        priority: number;
        description: string;
    }>, "many">>;
    customAxeRules: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    customWcagMapping: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString, "many">>>;
    selectorOverrides: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
    componentLibrary: z.ZodOptional<z.ZodString>;
    verifiedComponents: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
}, "strip", z.ZodTypeAny, {
    customHeuristics?: {
        pattern: string;
        priority: number;
        description: string;
    }[] | undefined;
    customAxeRules?: string[] | undefined;
    customWcagMapping?: Record<string, string[]> | undefined;
    selectorOverrides?: Record<string, string> | undefined;
    componentLibrary?: string | undefined;
    verifiedComponents?: string[] | undefined;
}, {
    customHeuristics?: {
        pattern: string;
        priority: number;
        description: string;
    }[] | undefined;
    customAxeRules?: string[] | undefined;
    customWcagMapping?: Record<string, string[]> | undefined;
    selectorOverrides?: Record<string, string> | undefined;
    componentLibrary?: string | undefined;
    verifiedComponents?: string[] | undefined;
}>;
export type ProjectConfig = z.infer<typeof ProjectConfigSchema>;
/**
 * Output configuration
 */
export declare const OutputConfigSchema: z.ZodObject<{
    baseDir: z.ZodDefault<z.ZodString>;
    testsDir: z.ZodDefault<z.ZodString>;
    snapshotsDir: z.ZodDefault<z.ZodString>;
    journeysDir: z.ZodDefault<z.ZodString>;
    vsrDir: z.ZodDefault<z.ZodString>;
    earlDir: z.ZodDefault<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    baseDir: string;
    testsDir: string;
    snapshotsDir: string;
    journeysDir: string;
    vsrDir: string;
    earlDir: string;
}, {
    baseDir?: string | undefined;
    testsDir?: string | undefined;
    snapshotsDir?: string | undefined;
    journeysDir?: string | undefined;
    vsrDir?: string | undefined;
    earlDir?: string | undefined;
}>;
export type OutputConfig = z.infer<typeof OutputConfigSchema>;
/**
 * Main Skill Configuration
 */
export declare const SkillConfigSchema: z.ZodObject<{
    output: z.ZodDefault<z.ZodObject<{
        baseDir: z.ZodDefault<z.ZodString>;
        testsDir: z.ZodDefault<z.ZodString>;
        snapshotsDir: z.ZodDefault<z.ZodString>;
        journeysDir: z.ZodDefault<z.ZodString>;
        vsrDir: z.ZodDefault<z.ZodString>;
        earlDir: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        baseDir: string;
        testsDir: string;
        snapshotsDir: string;
        journeysDir: string;
        vsrDir: string;
        earlDir: string;
    }, {
        baseDir?: string | undefined;
        testsDir?: string | undefined;
        snapshotsDir?: string | undefined;
        journeysDir?: string | undefined;
        vsrDir?: string | undefined;
        earlDir?: string | undefined;
    }>>;
    vsr: z.ZodDefault<z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        separateFile: z.ZodDefault<z.ZodBoolean>;
        inlineSteps: z.ZodDefault<z.ZodBoolean>;
        screenreader: z.ZodDefault<z.ZodEnum<["vsr", "nvda", "voiceover"]>>;
    }, "strip", z.ZodTypeAny, {
        screenreader: "nvda" | "voiceover" | "vsr";
        enabled: boolean;
        separateFile: boolean;
        inlineSteps: boolean;
    }, {
        screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
        enabled?: boolean | undefined;
        separateFile?: boolean | undefined;
        inlineSteps?: boolean | undefined;
    }>>;
    snapshot: z.ZodDefault<z.ZodObject<{
        enabled: z.ZodDefault<z.ZodBoolean>;
        requireApproval: z.ZodDefault<z.ZodBoolean>;
        directory: z.ZodDefault<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        enabled: boolean;
        requireApproval: boolean;
        directory: string;
    }, {
        enabled?: boolean | undefined;
        requireApproval?: boolean | undefined;
        directory?: string | undefined;
    }>>;
    axe: z.ZodDefault<z.ZodObject<{
        tags: z.ZodDefault<z.ZodArray<z.ZodString, "many">>;
        rules: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodEnum<["enabled", "disabled"]>>>;
        runOnly: z.ZodOptional<z.ZodObject<{
            type: z.ZodEnum<["tag", "rule"]>;
            values: z.ZodArray<z.ZodString, "many">;
        }, "strip", z.ZodTypeAny, {
            values: string[];
            type: "tag" | "rule";
        }, {
            values: string[];
            type: "tag" | "rule";
        }>>;
    }, "strip", z.ZodTypeAny, {
        tags: string[];
        rules?: Record<string, "enabled" | "disabled"> | undefined;
        runOnly?: {
            values: string[];
            type: "tag" | "rule";
        } | undefined;
    }, {
        tags?: string[] | undefined;
        rules?: Record<string, "enabled" | "disabled"> | undefined;
        runOnly?: {
            values: string[];
            type: "tag" | "rule";
        } | undefined;
    }>>;
    project: z.ZodDefault<z.ZodObject<{
        customHeuristics: z.ZodOptional<z.ZodArray<z.ZodObject<{
            pattern: z.ZodString;
            priority: z.ZodNumber;
            description: z.ZodString;
        }, "strip", z.ZodTypeAny, {
            pattern: string;
            priority: number;
            description: string;
        }, {
            pattern: string;
            priority: number;
            description: string;
        }>, "many">>;
        customAxeRules: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
        customWcagMapping: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodArray<z.ZodString, "many">>>;
        selectorOverrides: z.ZodOptional<z.ZodRecord<z.ZodString, z.ZodString>>;
        componentLibrary: z.ZodOptional<z.ZodString>;
        verifiedComponents: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    }, "strip", z.ZodTypeAny, {
        customHeuristics?: {
            pattern: string;
            priority: number;
            description: string;
        }[] | undefined;
        customAxeRules?: string[] | undefined;
        customWcagMapping?: Record<string, string[]> | undefined;
        selectorOverrides?: Record<string, string> | undefined;
        componentLibrary?: string | undefined;
        verifiedComponents?: string[] | undefined;
    }, {
        customHeuristics?: {
            pattern: string;
            priority: number;
            description: string;
        }[] | undefined;
        customAxeRules?: string[] | undefined;
        customWcagMapping?: Record<string, string[]> | undefined;
        selectorOverrides?: Record<string, string> | undefined;
        componentLibrary?: string | undefined;
        verifiedComponents?: string[] | undefined;
    }>>;
    viewports: z.ZodDefault<z.ZodArray<z.ZodObject<{
        name: z.ZodString;
        width: z.ZodNumber;
        height: z.ZodNumber;
    }, "strip", z.ZodTypeAny, {
        name: string;
        width: number;
        height: number;
    }, {
        name: string;
        width: number;
        height: number;
    }>, "many">>;
    wcag: z.ZodDefault<z.ZodObject<{
        version: z.ZodDefault<z.ZodEnum<["2.1", "2.2"]>>;
        level: z.ZodDefault<z.ZodEnum<["A", "AA", "AAA"]>>;
    }, "strip", z.ZodTypeAny, {
        version: "2.1" | "2.2";
        level: "A" | "AA" | "AAA";
    }, {
        version?: "2.1" | "2.2" | undefined;
        level?: "A" | "AA" | "AAA" | undefined;
    }>>;
    ci: z.ZodDefault<z.ZodObject<{
        failOnViolations: z.ZodDefault<z.ZodBoolean>;
        failOnNewViolations: z.ZodDefault<z.ZodBoolean>;
        baselineFile: z.ZodOptional<z.ZodString>;
    }, "strip", z.ZodTypeAny, {
        failOnViolations: boolean;
        failOnNewViolations: boolean;
        baselineFile?: string | undefined;
    }, {
        failOnViolations?: boolean | undefined;
        failOnNewViolations?: boolean | undefined;
        baselineFile?: string | undefined;
    }>>;
}, "strip", z.ZodTypeAny, {
    axe: {
        tags: string[];
        rules?: Record<string, "enabled" | "disabled"> | undefined;
        runOnly?: {
            values: string[];
            type: "tag" | "rule";
        } | undefined;
    };
    vsr: {
        screenreader: "nvda" | "voiceover" | "vsr";
        enabled: boolean;
        separateFile: boolean;
        inlineSteps: boolean;
    };
    output: {
        baseDir: string;
        testsDir: string;
        snapshotsDir: string;
        journeysDir: string;
        vsrDir: string;
        earlDir: string;
    };
    snapshot: {
        enabled: boolean;
        requireApproval: boolean;
        directory: string;
    };
    project: {
        customHeuristics?: {
            pattern: string;
            priority: number;
            description: string;
        }[] | undefined;
        customAxeRules?: string[] | undefined;
        customWcagMapping?: Record<string, string[]> | undefined;
        selectorOverrides?: Record<string, string> | undefined;
        componentLibrary?: string | undefined;
        verifiedComponents?: string[] | undefined;
    };
    viewports: {
        name: string;
        width: number;
        height: number;
    }[];
    wcag: {
        version: "2.1" | "2.2";
        level: "A" | "AA" | "AAA";
    };
    ci: {
        failOnViolations: boolean;
        failOnNewViolations: boolean;
        baselineFile?: string | undefined;
    };
}, {
    axe?: {
        tags?: string[] | undefined;
        rules?: Record<string, "enabled" | "disabled"> | undefined;
        runOnly?: {
            values: string[];
            type: "tag" | "rule";
        } | undefined;
    } | undefined;
    vsr?: {
        screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
        enabled?: boolean | undefined;
        separateFile?: boolean | undefined;
        inlineSteps?: boolean | undefined;
    } | undefined;
    output?: {
        baseDir?: string | undefined;
        testsDir?: string | undefined;
        snapshotsDir?: string | undefined;
        journeysDir?: string | undefined;
        vsrDir?: string | undefined;
        earlDir?: string | undefined;
    } | undefined;
    snapshot?: {
        enabled?: boolean | undefined;
        requireApproval?: boolean | undefined;
        directory?: string | undefined;
    } | undefined;
    project?: {
        customHeuristics?: {
            pattern: string;
            priority: number;
            description: string;
        }[] | undefined;
        customAxeRules?: string[] | undefined;
        customWcagMapping?: Record<string, string[]> | undefined;
        selectorOverrides?: Record<string, string> | undefined;
        componentLibrary?: string | undefined;
        verifiedComponents?: string[] | undefined;
    } | undefined;
    viewports?: {
        name: string;
        width: number;
        height: number;
    }[] | undefined;
    wcag?: {
        version?: "2.1" | "2.2" | undefined;
        level?: "A" | "AA" | "AAA" | undefined;
    } | undefined;
    ci?: {
        failOnViolations?: boolean | undefined;
        failOnNewViolations?: boolean | undefined;
        baselineFile?: string | undefined;
    } | undefined;
}>;
export type SkillConfig = z.infer<typeof SkillConfigSchema>;
/**
 * Default configuration
 */
export declare const DEFAULT_SKILL_CONFIG: SkillConfig;
/**
 * Code input for test generation
 */
export declare const CodeInputSchema: z.ZodObject<{
    type: z.ZodLiteral<"code">;
    component: z.ZodString;
    selectors: z.ZodArray<z.ZodString, "many">;
    wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    customChecks: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    url: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "code";
    component: string;
    selectors: string[];
    wcagCriteria?: string[] | undefined;
    customChecks?: string[] | undefined;
    url?: string | undefined;
}, {
    type: "code";
    component: string;
    selectors: string[];
    wcagCriteria?: string[] | undefined;
    customChecks?: string[] | undefined;
    url?: string | undefined;
}>;
export type CodeInput = z.infer<typeof CodeInputSchema>;
/**
 * Journey input for test generation
 */
export declare const JourneyInputSchema: z.ZodObject<{
    type: z.ZodLiteral<"journey">;
    name: z.ZodString;
    description: z.ZodString;
    wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    screenreader: z.ZodOptional<z.ZodEnum<["vsr", "nvda", "voiceover"]>>;
    url: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    description: string;
    type: "journey";
    name: string;
    screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
    wcagCriteria?: string[] | undefined;
    url?: string | undefined;
}, {
    description: string;
    type: "journey";
    name: string;
    screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
    wcagCriteria?: string[] | undefined;
    url?: string | undefined;
}>;
export type JourneyInput = z.infer<typeof JourneyInputSchema>;
/**
 * Union of all input types
 */
export declare const GenerationInputSchema: z.ZodDiscriminatedUnion<"type", [z.ZodObject<{
    type: z.ZodLiteral<"code">;
    component: z.ZodString;
    selectors: z.ZodArray<z.ZodString, "many">;
    wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    customChecks: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    url: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    type: "code";
    component: string;
    selectors: string[];
    wcagCriteria?: string[] | undefined;
    customChecks?: string[] | undefined;
    url?: string | undefined;
}, {
    type: "code";
    component: string;
    selectors: string[];
    wcagCriteria?: string[] | undefined;
    customChecks?: string[] | undefined;
    url?: string | undefined;
}>, z.ZodObject<{
    type: z.ZodLiteral<"journey">;
    name: z.ZodString;
    description: z.ZodString;
    wcagCriteria: z.ZodOptional<z.ZodArray<z.ZodString, "many">>;
    screenreader: z.ZodOptional<z.ZodEnum<["vsr", "nvda", "voiceover"]>>;
    url: z.ZodOptional<z.ZodString>;
}, "strip", z.ZodTypeAny, {
    description: string;
    type: "journey";
    name: string;
    screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
    wcagCriteria?: string[] | undefined;
    url?: string | undefined;
}, {
    description: string;
    type: "journey";
    name: string;
    screenreader?: "nvda" | "voiceover" | "vsr" | undefined;
    wcagCriteria?: string[] | undefined;
    url?: string | undefined;
}>]>;
export type GenerationInput = z.infer<typeof GenerationInputSchema>;
//# sourceMappingURL=schema.d.ts.map