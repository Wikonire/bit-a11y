/**
 * Internationalization Messages
 * Supports DE, FR, IT, EN for Swiss federal context
 */
export type SupportedLanguage = 'de' | 'fr' | 'it' | 'en';
export interface I18nMessages {
    generatingTests: string;
    testsGenerated: string;
    testsGenerationFailed: string;
    invalidInput: string;
    vsrStarting: string;
    vsrStopped: string;
    vsrPhrasesCaptured: string;
    snapshotCreated: string;
    snapshotSaved: string;
    snapshotApprovalRequired: string;
    snapshotApproved: string;
    snapshotRejected: string;
    coverageGenerated: string;
    coverageSummary: string;
    criteriaTotal: string;
    criteriaAutomatic: string;
    criteriaManual: string;
    criteriaScreenreader: string;
    criteriaUntested: string;
    factCheckPassed: string;
    factCheckFailed: string;
    factCheckErrors: string;
    factCheckWarnings: string;
    legalDisclaimer: string;
    legalSourceRequired: string;
    legalDateRequired: string;
    awarenessAutoLimits: string;
    awarenessPaidExperts: string;
    awarenessDiverseDisabilities: string;
    awarenessPassedNotCompliant: string;
    selectorNotFound: string;
    selectorMultipleMatches: string;
    selectorHeuristicWarning: string;
    gatePassed: string;
    gateFailed: string;
    gateNewViolations: string;
    gateRatchetInfo: string;
}
export declare const MESSAGES: Record<SupportedLanguage, I18nMessages>;
/**
 * Gets message in specified language with fallback to English
 */
export declare function getMessage(key: keyof I18nMessages, language?: SupportedLanguage, params?: Record<string, string | number>): string;
/**
 * Gets all awareness messages for a language
 */
export declare function getAwarenessMessages(language?: SupportedLanguage): string[];
//# sourceMappingURL=messages.d.ts.map