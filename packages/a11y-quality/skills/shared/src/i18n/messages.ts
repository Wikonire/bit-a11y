/**
 * Internationalization Messages
 * Supports DE, FR, IT, EN for Swiss federal context
 */

export type SupportedLanguage = 'de' | 'fr' | 'it' | 'en';

export interface I18nMessages {
  // Test generation
  generatingTests: string;
  testsGenerated: string;
  testsGenerationFailed: string;
  invalidInput: string;

  // VSR
  vsrStarting: string;
  vsrStopped: string;
  vsrPhrasesCaptured: string;

  // ARIA Snapshots
  snapshotCreated: string;
  snapshotSaved: string;
  snapshotApprovalRequired: string;
  snapshotApproved: string;
  snapshotRejected: string;

  // Coverage
  coverageGenerated: string;
  coverageSummary: string;
  criteriaTotal: string;
  criteriaAutomatic: string;
  criteriaManual: string;
  criteriaScreenreader: string;
  criteriaUntested: string;

  // Fact check
  factCheckPassed: string;
  factCheckFailed: string;
  factCheckErrors: string;
  factCheckWarnings: string;

  // Legal/Advisory
  legalDisclaimer: string;
  legalSourceRequired: string;
  legalDateRequired: string;

  // Awareness messages
  awarenessAutoLimits: string;
  awarenessPaidExperts: string;
  awarenessDiverseDisabilities: string;
  awarenessPassedNotCompliant: string;

  // Selector validation
  selectorNotFound: string;
  selectorMultipleMatches: string;
  selectorHeuristicWarning: string;

  // CI/Gate
  gatePassed: string;
  gateFailed: string;
  gateNewViolations: string;
  gateRatchetInfo: string;
}

export const MESSAGES: Record<SupportedLanguage, I18nMessages> = {
  de: {
    generatingTests: 'Generiere Barrierefreiheits-Tests…',
    testsGenerated: 'Tests erfolgreich generiert',
    testsGenerationFailed: 'Testgenerierung fehlgeschlagen',
    invalidInput: 'Ungültige Eingabe',

    vsrStarting: 'Starte Virtual Screen Reader…',
    vsrStopped: 'Virtual Screen Reader gestoppt',
    vsrPhrasesCaptured: 'Angesprochene Phrasen erfasst',

    snapshotCreated: 'ARIA-Snapshot erstellt',
    snapshotSaved: 'ARIA-Snapshot gespeichert',
    snapshotApprovalRequired: 'Snapshot erfordert manuelle Freigabe vor Speicherung',
    snapshotApproved: 'Snapshot freigegeben und als Baseline gespeichert',
    snapshotRejected: 'Snapshot abgelehnt',

    coverageGenerated: 'Abdeckungsmatrix generiert',
    coverageSummary: 'Zusammenfassung der Abdeckung',
    criteriaTotal: 'Kriterien gesamt',
    criteriaAutomatic: 'Automatisch geprüft',
    criteriaManual: 'Manuell geprüft',
    criteriaScreenreader: 'Mit Screenreader geprüft',
    criteriaUntested: 'Nicht geprüft',

    factCheckPassed: 'Faktenprüfung bestanden – alle Angaben durch EARL belegt',
    factCheckFailed: 'Faktenprüfung fehlgeschlagen',
    factCheckErrors: 'Fehler gefunden',
    factCheckWarnings: 'Warnungen',

    legalDisclaimer: 'Dies ist keine Rechtsberatung. Verbindlich sind die geltenden Gesetzestexte.',
    legalSourceRequired: 'Jede Rechtsaussage muss Quelle, Paragraf und Stand-Datum nennen.',
    legalDateRequired: 'Stand-Datum ist erforderlich.',

    awarenessAutoLimits: 'Grüne Tests bedeuten nicht barrierefrei. Automatische Tools finden je nach Studie 40–71 % der Fehler, aber nur in etwa einem Drittel der AA-Kriterien.',
    awarenessPaidExperts: 'Bezahlen Sie mindestens eine Person, die selbst auf einen Screenreader angewiesen ist, und bezahlen Sie sie fair.',
    awarenessDiverseDisabilities: 'Eine Person spricht nicht für alle. Beteiligen Sie Menschen mit verschiedenen Behinderungen.',
    awarenessPassedNotCompliant: 'Bestanden heißt nicht konform. Ein bestandener ACT-Test bedeutet nur, dass keine Verstöße gefunden wurden. Das Kriterium kann trotzdem verletzt sein.',

    selectorNotFound: 'Selektor "{selector}" wurde auf der Seite nicht gefunden',
    selectorMultipleMatches: 'Selektor "{selector}" trifft {count} Elemente (erwartet: 1)',
    selectorHeuristicWarning: 'Empfehlung: Verwenden Sie robustere Selektoren (data-testid, role, aria-label) statt "{selector}"',

    gatePassed: 'Qualitätstor bestanden – keine neuen automatischen Verstöße',
    gateFailed: 'Qualitätstor nicht bestanden',
    gateNewViolations: 'Neue automatische Verstöße gefunden: {count}',
    gateRatchetInfo: 'Ratchet-Modus: Nur neue Verstöße blockieren, bestehende nicht',
  },

  fr: {
    generatingTests: 'Génération des tests d\'accessibilité…',
    testsGenerated: 'Tests générés avec succès',
    testsGenerationFailed: 'Échec de la génération des tests',
    invalidInput: 'Entrée invalide',

    vsrStarting: 'Démarrage du Virtual Screen Reader…',
    vsrStopped: 'Virtual Screen Reader arrêté',
    vsrPhrasesCaptured: 'Phrases annoncées capturées',

    snapshotCreated: 'Snapshot ARIA créé',
    snapshotSaved: 'Snapshot ARIA sauvegardé',
    snapshotApprovalRequired: 'Le snapshot nécessite une approbation manuelle avant sauvegarde',
    snapshotApproved: 'Snapshot approuvé et sauvegardé comme référence',
    snapshotRejected: 'Snapshot rejeté',

    coverageGenerated: 'Matrice de couverture générée',
    coverageSummary: 'Résumé de la couverture',
    criteriaTotal: 'Critères au total',
    criteriaAutomatic: 'Vérifiés automatiquement',
    criteriaManual: 'Vérifiés manuellement',
    criteriaScreenreader: 'Vérifiés avec lecteur d\'écran',
    criteriaUntested: 'Non vérifiés',

    factCheckPassed: 'Vérification des faits réussie – toutes les affirmations étayées par l\'EARL',
    factCheckFailed: 'Vérification des faits échouée',
    factCheckErrors: 'Erreurs trouvées',
    factCheckWarnings: 'Avertissements',

    legalDisclaimer: 'Ceci n\'est pas un avis juridique. Seuls les textes légaux en vigueur font foi.',
    legalSourceRequired: 'Toute affirmation juridique doit citer la source, l\'article et la date.',
    legalDateRequired: 'La date de validité est requise.',

    awarenessAutoLimits: 'Des tests verts ne signifient pas accessible. Selon les études, les outils automatiques trouvent 40 à 71 % des erreurs, mais seulement dans environ un tiers des critères AA.',
    awarenessPaidExperts: 'Rémunérez au moins une personne qui utilise elle-même un lecteur d\'écran, et rémunérez-la équitablement.',
    awarenessDiverseDisabilities: 'Une personne ne parle pas pour tous. Impliquez des personnes avec différents handicaps.',
    awarenessPassedNotCompliant: 'Réussi ne signifie pas conforme. Un test ACT réussi signifie seulement qu\'aucune violation n\'a été trouvée. Le critère peut néanmoins être violé.',

    selectorNotFound: 'Le sélecteur "{selector}" n\'a pas été trouvé sur la page',
    selectorMultipleMatches: 'Le sélecteur "{selector}" correspond à {count} éléments (attendu: 1)',
    selectorHeuristicWarning: 'Recommandation : Utilisez des sélecteurs plus robustes (data-testid, role, aria-label) au lieu de "{selector}"',

    gatePassed: 'Porte de qualité passée – aucune nouvelle violation automatique',
    gateFailed: 'Porte de qualité échouée',
    gateNewViolations: 'Nouvelles violations automatiques trouvées : {count}',
    gateRatchetInfo: 'Mode cliquet : seules les nouvelles violations bloquent, les existantes non',
  },

  it: {
    generatingTests: 'Generazione test di accessibilità…',
    testsGenerated: 'Test generati con successo',
    testsGenerationFailed: 'Generazione test fallita',
    invalidInput: 'Input non valido',

    vsrStarting: 'Avvio Virtual Screen Reader…',
    vsrStopped: 'Virtual Screen Reader arrestato',
    vsrPhrasesCaptured: 'Frasi annunciate catturate',

    snapshotCreated: 'Snapshot ARIA creato',
    snapshotSaved: 'Snapshot ARIA salvato',
    snapshotApprovalRequired: 'Lo snapshot richiede approvazione manuale prima del salvataggio',
    snapshotApproved: 'Snapshot approvato e salvato come baseline',
    snapshotRejected: 'Snapshot rifiutato',

    coverageGenerated: 'Matrice di copertura generata',
    coverageSummary: 'Riepilogo copertura',
    criteriaTotal: 'Criteri totali',
    criteriaAutomatic: 'Verificati automaticamente',
    criteriaManual: 'Verificati manualmente',
    criteriaScreenreader: 'Verificati con screen reader',
    criteriaUntested: 'Non verificati',

    factCheckPassed: 'Controllo fatti superato – tutte le affermazioni supportate da EARL',
    factCheckFailed: 'Controllo fatti fallito',
    factCheckErrors: 'Errori trovati',
    factCheckWarnings: 'Avvertimenti',

    legalDisclaimer: 'Questa non è consulenza legale. Fanno fede solo i testi legali vigenti.',
    legalSourceRequired: 'Ogni affermazione legale deve citare fonte, articolo e data.',
    legalDateRequired: 'La data di validità è richiesta.',

    awarenessAutoLimits: 'Test verdi non significano accessibile. Secondo gli studi, gli strumenti automatici trovano il 40-71% degli errori, ma solo in circa un terzo dei criteri AA.',
    awarenessPaidExperts: 'Pagate almeno una persona che usa personalmente uno screen reader, e pagatela equamente.',
    awarenessDiverseDisabilities: 'Una persona non parla per tutti. Coinvolgete persone con diverse disabilità.',
    awarenessPassedNotCompliant: 'Superato non significa conforme. Un test ACT superato significa solo che non sono state trovate violazioni. Il criterio può comunque essere violato.',

    selectorNotFound: 'Selettore "{selector}" non trovato nella pagina',
    selectorMultipleMatches: 'Selettore "{selector}" corrisponde a {count} elementi (atteso: 1)',
    selectorHeuristicWarning: 'Raccomandazione: Usare selettori più robusti (data-testid, role, aria-label) invece di "{selector}"',

    gatePassed: 'Quality gate superato – nessuna nuova violazione automatica',
    gateFailed: 'Quality gate fallito',
    gateNewViolations: 'Nuove violazioni automatiche trovate: {count}',
    gateRatchetInfo: 'Modalità ratchet: bloccano solo nuove violazioni, non quelle esistenti',
  },

  en: {
    generatingTests: 'Generating accessibility tests…',
    testsGenerated: 'Tests generated successfully',
    testsGenerationFailed: 'Test generation failed',
    invalidInput: 'Invalid input',

    vsrStarting: 'Starting Virtual Screen Reader…',
    vsrStopped: 'Virtual Screen Reader stopped',
    vsrPhrasesCaptured: 'Spoken phrases captured',

    snapshotCreated: 'ARIA snapshot created',
    snapshotSaved: 'ARIA snapshot saved',
    snapshotApprovalRequired: 'Snapshot requires manual approval before saving',
    snapshotApproved: 'Snapshot approved and saved as baseline',
    snapshotRejected: 'Snapshot rejected',

    coverageGenerated: 'Coverage matrix generated',
    coverageSummary: 'Coverage summary',
    criteriaTotal: 'Total criteria',
    criteriaAutomatic: 'Automatically tested',
    criteriaManual: 'Manually tested',
    criteriaScreenreader: 'Screenreader tested',
    criteriaUntested: 'Untested',

    factCheckPassed: 'Fact-check passed – all claims backed by EARL data',
    factCheckFailed: 'Fact-check failed',
    factCheckErrors: 'Errors found',
    factCheckWarnings: 'Warnings',

    legalDisclaimer: 'This is not legal advice. Only current legal texts are binding.',
    legalSourceRequired: 'Every legal statement must cite source, paragraph, and date.',
    legalDateRequired: 'Date is required.',

    awarenessAutoLimits: 'Green tests do not mean accessible. Automated tools find 40-71% of errors depending on study, but only in about one third of AA criteria.',
    awarenessPaidExperts: 'Pay at least one person who personally relies on a screen reader, and pay them fairly.',
    awarenessDiverseDisabilities: 'One person does not speak for all. Involve people with diverse disabilities.',
    awarenessPassedNotCompliant: 'Passed does not mean compliant. A passed ACT test only means no violations were found. The criterion may still be violated.',

    selectorNotFound: 'Selector "{selector}" not found on page',
    selectorMultipleMatches: 'Selector "{selector}" matches {count} elements (expected: 1)',
    selectorHeuristicWarning: 'Recommendation: Use more robust selectors (data-testid, role, aria-label) instead of "{selector}"',

    gatePassed: 'Quality gate passed – no new automatic violations',
    gateFailed: 'Quality gate failed',
    gateNewViolations: 'New automatic violations found: {count}',
    gateRatchetInfo: 'Ratchet mode: only new violations block, existing ones do not',
  },
};

/**
 * Gets message in specified language with fallback to English
 */
export function getMessage(
  key: keyof I18nMessages,
  language: SupportedLanguage = 'en',
  params?: Record<string, string | number>
): string {
  const messages = MESSAGES[language] || MESSAGES.en;
  let message = messages[key] || MESSAGES.en[key] || key;

  if (params) {
    for (const [param, value] of Object.entries(params)) {
      message = message.replace(new RegExp(`\\{${param}\\}`, 'g'), String(value));
    }
  }

  return message;
}

/**
 * Gets all awareness messages for a language
 */
export function getAwarenessMessages(language: SupportedLanguage = 'en'): string[] {
  const messages = MESSAGES[language] || MESSAGES.en;
  return [
    messages.awarenessAutoLimits,
    messages.awarenessPaidExperts,
    messages.awarenessDiverseDisabilities,
    messages.awarenessPassedNotCompliant,
  ];
}