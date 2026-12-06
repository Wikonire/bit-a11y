/**
 * @bit-a11y/accessible-cli-output
 * Types for accessible CLI output formatting and validation
 */
// ============================================
// Default Configuration
// ============================================
export const DEFAULT_CONFIG = {
    screenReaderMode: false,
    forceTextOnly: false,
    labels: {
        error: 'Error:',
        warning: 'Warning:',
        ok: 'Okay:',
        info: 'Info:',
    },
    progressTemplate: 'Check page {current} of {total}: {url}',
    summaryTemplate: 'Result: {total} violations, {critical} critical. Report: {reportPath}',
    useColor: true,
};
export const SEVERITY_LABELS = {
    critical: 'Critical',
    high: 'High',
    medium: 'Medium',
    low: 'Low',
    info: 'Info',
};
// ============================================
// Helper Functions
// ============================================
export function getColorPreferences() {
    const noColor = process.env.NO_COLOR !== undefined && process.env.NO_COLOR !== '';
    const cliColor = process.env.CLICOLOR === '0';
    const termDumb = process.env.TERM === 'dumb';
    const srMode = process.env.BIT_A11Y_SR_MODE === '1';
    return {
        noColor,
        cliColor,
        termDumb,
        srMode,
        useColor: !(noColor || cliColor || termDumb),
    };
}
export function isTTY() {
    return process.stdout.isTTY === true;
}
export function shouldUseColor(config) {
    const prefs = getColorPreferences();
    return config.useColor && prefs.useColor && !config.forceTextOnly;
}
export function shouldForceTextOnly(config) {
    const prefs = getColorPreferences();
    return config.forceTextOnly || prefs.srMode || !isTTY();
}
export function resolveConfig(overrides = {}) {
    const prefs = getColorPreferences();
    const base = { ...DEFAULT_CONFIG, ...overrides };
    // Env vars override config
    if (prefs.srMode)
        base.screenReaderMode = true;
    if (prefs.noColor || prefs.cliColor || prefs.termDumb)
        base.useColor = false;
    return base;
}
//# sourceMappingURL=types.js.map