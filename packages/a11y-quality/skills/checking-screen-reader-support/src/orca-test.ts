/**
 * orcaTest fixture for @guidepup/playwright
 *
 * Earlier card text claimed guidepup has no Orca support and that an own
 * fixture had to be built. That was wrong: Guidepup explicitly supports
 * Orca on Linux, and @guidepup/playwright 0.21.0 exports `orcaTest`.
 * Source: https://www.guidepup.dev/docs/api/class-guidepup
 *   (orca instance, orcaKeyCodeCommands, "Orca for Linux" support list)
 *   and the bundled README ("Orca on Linux") plus the installed package,
 *   which exports orcaTest (verified via `require('@guidepup/playwright')`).
 *
 * We still mark Orca results as experimental: true and opt-in.
 */
export { orcaTest } from '@guidepup/playwright';
