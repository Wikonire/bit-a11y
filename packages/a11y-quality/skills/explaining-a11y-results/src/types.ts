/**
 * Type definitions for explaining-a11y-results skill
 */

import type {
  EARLAssertion,
  EARLReport,
  EARLOutcome,
  TestMode,
} from '@bit-a11y/recording-a11y-results';

// Re-export TestMode for use in ExplainInput
export type { TestMode } from '@bit-a11y/recording-a11y-results';

export type Audience = 'developer' | 'product-owner' | 'executive' | 'screenreader-user';
export type Language = 'de' | 'fr' | 'it' | 'en';
export type ExplanationType = 'violation' | 'pass' | 'regression' | 'suppression' | 'coverage-gap';
export type Severity = 'critical' | 'high' | 'medium' | 'low';

export interface ExplainInput {
  earlReportPaths: string[];
  audience: Audience;
  language: Language;
  scope?: {
    criteria?: string[];
    modes?: TestMode[];
    outcomes?: ('passed' | 'failed' | 'cantTell' | 'inapplicable')[];
  };
  includePasses?: boolean;
  includeSuppressed?: boolean;
  maxLength?: number;
}

export interface ExplanationEntry {
  assertionId: string;
  criterion: string;
  rule: string;
  outcome: 'passed' | 'failed' | 'cantTell' | 'inapplicable';
  selector: string;
  mode: TestMode;
  explanation: string;
  citations: string[];
  fixHint?: string;
  businessImpact?: string;
  severity?: Severity;
  type: ExplanationType;
}

export interface FactCheckResult {
  checked: number;
  verified: number;
  flagged: number;
  hallucinated: string[];
}

export interface ExplanationOutput {
  generatedAt: string;
  audience: Audience;
  language: Language;
  summary: {
    totalAssertions: number;
    passed: number;
    failed: number;
    cantTell: number;
    inapplicable: number;
    suppressed: number;
  };
  explanations: ExplanationEntry[];
  factCheck: FactCheckResult;
}

export interface Template {
  id: string;
  name: string;
  audience: Audience;
  language: Language;
  type: ExplanationType;
  template: string;
  variables: string[];
}

export interface ExplainAssertionInput {
  assertionId: string;
  earlReportPath: string;
  audience: Audience;
  language: Language;
}

/** Default templates per audience/language/type */
export const DEFAULT_TEMPLATES: Template[] = [
  {
    id: 'violation-developer-de',
    name: 'Violation Explanation (Developer, DE)',
    audience: 'developer',
    language: 'de',
    type: 'violation',
    template: `## {criterion} — {rule} — FEHLGESCHLAGEN

**Selektor:** \`{selector}\`
**Modus:** {mode}
**Assertion:** {assertionId}

**Was passiert ist:** {tool} meldete: {resultDescription}

**Warum es wichtig ist:** {criterionDescription} — {wcagDescription}

**Wie zu beheben:** {fixHint}

**Quellen:** {assertionId}`,
    variables: ['criterion', 'rule', 'selector', 'mode', 'assertionId', 'tool', 'resultDescription', 'criterionDescription', 'wcagDescription', 'fixHint'],
  },
  {
    id: 'violation-product-owner-de',
    name: 'Violation Explanation (Product Owner, DE)',
    audience: 'product-owner',
    language: 'de',
    type: 'violation',
    template: `## {criterion} — {severity}

**Komponente:** \`{selector}\`
**Test-Typ:** {mode}

**Problem:** {plainLanguageDescription}

**Auswirkung auf Nutzer:** {userImpact}

**Compliance:** Verletzt WCAG {criterion} ({level})

**Quellen:** {assertionId}`,
    variables: ['criterion', 'severity', 'selector', 'mode', 'plainLanguageDescription', 'userImpact', 'level'],
  },
  {
    id: 'regression-developer-de',
    name: 'Regression Explanation (Developer, DE)',
    audience: 'developer',
    language: 'de',
    type: 'regression',
    template: `## REGRESSION — {criterion} — {rule}

**Selektor:** \`{selector}\`
**Vorheriger Lauf:** {previousDate} ({previousCommit})
**Aktueller Lauf:** {currentDate} ({currentCommit})
**Änderung:** {previousOutcome} → {currentOutcome}

**Wahrscheinliche Ursache:** {diffAnalysis}

**Quellen:** {previousAssertionId}, {currentAssertionId}`,
    variables: ['criterion', 'rule', 'selector', 'previousDate', 'previousCommit', 'currentDate', 'currentCommit', 'previousOutcome', 'currentOutcome', 'diffAnalysis'],
  },
  {
    id: 'suppression-developer-de',
    name: 'Suppression Explanation (Developer, DE)',
    audience: 'developer',
    language: 'de',
    type: 'suppression',
    template: `## SUPPRESSION — {criterion} — {rule}

**Selektor:** \`{selector}\`
**Begründung:** {justification}
**Verantwortlich:** {responsible}
**Erstellt:** {createdAt}
**Läuft ab:** {expiresAt}
**Status:** {status}

**Quellen:** {assertionId}`,
    variables: ['criterion', 'rule', 'selector', 'justification', 'responsible', 'createdAt', 'expiresAt', 'status'],
  },
  {
    id: 'coverage-gap-developer-de',
    name: 'Coverage Gap Explanation (Developer, DE)',
    audience: 'developer',
    language: 'de',
    type: 'coverage-gap',
    template: `## COVERAGE GAP — {criterion}

**Nicht getestet:** {reason}
**Risiko:** {risk}
**Empfohlene Methode:** {recommendedMethod}

**Quellen:** Keine EARL-Assertions für dieses Kriterium gefunden.`,
    variables: ['criterion', 'reason', 'risk', 'recommendedMethod'],
  },
  // English versions
  {
    id: 'violation-developer-en',
    name: 'Violation Explanation (Developer, EN)',
    audience: 'developer',
    language: 'en',
    type: 'violation',
    template: `## {criterion} — {rule} — FAILED

**Selector:** \`{selector}\`
**Mode:** {mode}
**Assertion:** {assertionId}

**What happened:** {tool} reported: {resultDescription}

**Why it matters:** {criterionDescription} — {wcagDescription}

**How to fix:** {fixHint}

**Citations:** {assertionId}`,
    variables: ['criterion', 'rule', 'selector', 'mode', 'assertionId', 'tool', 'resultDescription', 'criterionDescription', 'wcagDescription', 'fixHint'],
  },
  {
    id: 'violation-product-owner-en',
    name: 'Violation Explanation (Product Owner, EN)',
    audience: 'product-owner',
    language: 'en',
    type: 'violation',
    template: `## {criterion} — {severity}

**Component:** \`{selector}\`
**Test Type:** {mode}

**Issue:** {plainLanguageDescription}

**User Impact:** {userImpact}

**Compliance:** Violates WCAG {criterion} ({level})

**Citations:** {assertionId}`,
    variables: ['criterion', 'severity', 'selector', 'mode', 'plainLanguageDescription', 'userImpact', 'level'],
  },
  {
    id: 'regression-developer-en',
    name: 'Regression Explanation (Developer, EN)',
    audience: 'developer',
    language: 'en',
    type: 'regression',
    template: `## REGRESSION — {criterion} — {rule}

**Selector:** \`{selector}\`
**Previous Run:** {previousDate} ({previousCommit})
**Current Run:** {currentDate} ({currentCommit})
**Change:** {previousOutcome} → {currentOutcome}

**Likely Cause:** {diffAnalysis}

**Citations:** {previousAssertionId}, {currentAssertionId}`,
    variables: ['criterion', 'rule', 'selector', 'previousDate', 'previousCommit', 'currentDate', 'currentCommit', 'previousOutcome', 'currentOutcome', 'diffAnalysis'],
  },
  {
    id: 'suppression-developer-en',
    name: 'Suppression Explanation (Developer, EN)',
    audience: 'developer',
    language: 'en',
    type: 'suppression',
    template: `## SUPPRESSION — {criterion} — {rule}

**Selector:** \`{selector}\`
**Justification:** {justification}
**Responsible:** {responsible}
**Created:** {createdAt}
**Expires:** {expiresAt}
**Status:** {status}

**Citations:** {assertionId}`,
    variables: ['criterion', 'rule', 'selector', 'justification', 'responsible', 'createdAt', 'expiresAt', 'status'],
  },
  {
    id: 'coverage-gap-developer-en',
    name: 'Coverage Gap Explanation (Developer, EN)',
    audience: 'developer',
    language: 'en',
    type: 'coverage-gap',
    template: `## COVERAGE GAP — {criterion}

**Not Tested:** {reason}
**Risk:** {risk}
**Recommended Method:** {recommendedMethod}

**Citations:** No EARL assertions found for this criterion.`,
    variables: ['criterion', 'reason', 'risk', 'recommendedMethod'],
  },
];

/** WCAG criterion descriptions (short) */
export const CRITERION_DESCRIPTIONS: Record<string, { de: string; en: string; fr: string; it: string }> = {
  '1.1.1': { de: 'Nicht-Text-Inhalte haben Textalternativen', en: 'Non-text content has text alternatives', fr: 'Contenu non-textuel a des alternatives textuelles', it: 'Contenuti non testuali hanno alternative testuali' },
  '1.2.2': { de: 'Untertitel für Prerecorded-Videos', en: 'Captions for prerecorded videos', fr: 'Sous-titres pour vidéos préenregistrées', it: 'Sottotitoli per video preregistrati' },
  '1.3.1': { de: 'Informationen und Beziehungen sind programmatisch ermittelbar', en: 'Info and relationships programmatically determinable', fr: 'Info et relations déterminables programmatiquement', it: 'Info e relazioni determinabili programmaticamente' },
  '1.4.3': { de: 'Kontrastverhältnis mindestens 4,5:1', en: 'Contrast ratio at least 4.5:1', fr: 'Rapport de contraste au moins 4,5:1', it: 'Rapporto di contrasto almeno 4,5:1' },
  '2.1.1': { de: 'Alle Funktionalität per Tastatur bedienbar', en: 'All functionality keyboard operable', fr: 'Toutes les fonctionnalités opérables au clavier', it: 'Tutte le funzionalità operabili da tastiera' },
  '2.4.3': { de: 'Fokus-Reihenfolge ist logisch', en: 'Focus order is logical', fr: 'Ordre de focus logique', it: 'Ordine di focus logico' },
  '2.4.7': { de: 'Fokus sichtbar', en: 'Focus visible', fr: 'Focus visible', it: 'Focus visibile' },
  '3.3.2': { de: 'Labels und Anweisungen bei Eingaben', en: 'Labels or instructions for input', fr: 'Étiquettes ou instructions pour la saisie', it: 'Etichette o istruzioni per input' },
  '4.1.1': { de: 'Parsing (entfernt in WCAG 2.2)', en: 'Parsing (removed in WCAG 2.2)', fr: 'Analyse (supprimé dans WCAG 2.2)', it: 'Parsing (rimosso in WCAG 2.2)' },
  '4.1.2': { de: 'Name, Rolle, Wert programmatisch ermittelbar', en: 'Name, role, value programmatically determinable', fr: 'Nom, rôle, valeur déterminables programmatiquement', it: 'Nome, ruolo, valore determinabili programmaticamente' },
};

/** Severity mapping by criterion */
export const CRITERION_SEVERITY: Record<string, Severity> = {
  '1.1.1': 'critical',
  '1.2.2': 'high',
  '1.3.1': 'high',
  '1.4.3': 'high',
  '2.1.1': 'critical',
  '2.4.3': 'high',
  '2.4.7': 'high',
  '3.3.2': 'medium',
  '4.1.1': 'critical',
  '4.1.2': 'critical',
};

/** WCAG level mapping by criterion (A/AA/AAA) */
export const CRITERION_LEVEL: Record<string, 'A' | 'AA' | 'AAA'> = {
  '1.1.1': 'A',
  '1.2.2': 'A',
  '1.3.1': 'A',
  '1.4.3': 'AA',
  '2.1.1': 'A',
  '2.4.3': 'A',
  '2.4.7': 'AA',
  '3.3.2': 'A',
  '4.1.1': 'A',
  '4.1.2': 'A',
};

/** Fix hints per rule (axe/ACT) */
export const FIX_HINTS: Record<string, { de: string; en: string; fr: string; it: string }> = {
  'color-contrast': { de: 'Erhöhen Sie den Kontrast auf mindestens 4,5:1 (Text) oder 3:1 (grosser Text/UI)', en: 'Increase contrast to at least 4.5:1 (text) or 3:1 (large text/UI)', fr: 'Augmenter le contraste à au moins 4,5:1 (texte) ou 3:1 (grand texte/UI)', it: 'Aumentare il contrasto ad almeno 4,5:1 (testo) o 3:1 (testo grande/UI)' },
  'label': { de: 'Fügen Sie ein <label> oder aria-label/aria-labelledby hinzu', en: 'Add <label> or aria-label/aria-labelledby', fr: 'Ajouter <label> ou aria-label/aria-labelledby', it: 'Aggiungere <label> o aria-label/aria-labelledby' },
  'button-name': { de: 'Geben Sie dem Button einen zugänglichen Namen (Text, aria-label, aria-labelledby)', en: 'Give button accessible name (text, aria-label, aria-labelledby)', fr: 'Donner un nom accessible au bouton (texte, aria-label, aria-labelledby)', it: 'Dare al pulsante un nome accessibile (testo, aria-label, aria-labelledby)' },
  'link-name': { de: 'Geben Sie dem Link einen aussagekräftigen Text', en: 'Give link meaningful text', fr: 'Donner un texte significatif au lien', it: 'Dare al link un testo significativo' },
  'image-alt': { de: 'Fügen Sie alt-Attribut hinzu (leer für dekorative Bilder)', en: 'Add alt attribute (empty for decorative images)', fr: 'Ajouter attribut alt (vide pour images décoratives)', it: 'Aggiungere attributo alt (vuoto per immagini decorative)' },
  'focus-order': { de: 'Korrigieren Sie die Tab-Reihenfolge (DOM-Reihenfolge = visuelle Reihenfolge)', en: 'Fix tab order (DOM order = visual order)', fr: 'Corriger l\'ordre de tabulation (ordre DOM = ordre visuel)', it: 'Correggere l\'ordine di tab (ordine DOM = ordine visivo)' },
  'focus-visible': { de: 'Fügen Sie sichtbaren Fokus-Indikator hinzu (:focus-visible { outline: ... })', en: 'Add visible focus indicator (:focus-visible { outline: ... })', fr: 'Ajouter indicateur de focus visible (:focus-visible { outline: ... })', it: 'Aggiungere indicatore di focus visibile (:focus-visible { outline: ... })' },
  'keyboard': { de: 'Stellen Sie sicher, dass alle interaktiven Elemente per Tastatur erreichbar und bedienbar sind', en: 'Ensure all interactive elements are keyboard reachable and operable', fr: 'S\'assurer que tous les éléments interactifs sont accessibles et opérables au clavier', it: 'Assicurarsi che tutti gli elementi interattivi siano raggiungibili e operabili da tastiera' },
  'heading-order': { de: 'Korrigieren Sie die Überschriften-Hierarchie (h1 → h2 → h3)', en: 'Fix heading hierarchy (h1 → h2 → h3)', fr: 'Corriger la hiérarchie des titres (h1 → h2 → h3)', it: 'Correggere la gerarchia dei titoli (h1 → h2 → h3)' },
  'region': { de: 'Fügen Sie Landmark-Regionen hinzu (main, nav, aside, header, footer)', en: 'Add landmark regions (main, nav, aside, header, footer)', fr: 'Ajouter des régions de repère (main, nav, aside, header, footer)', it: 'Aggiungere regioni di riferimento (main, nav, aside, header, footer)' },
  'video-caption': { de: 'Fügen Sie Untertitel für Videos hinzu', en: 'Add captions for videos', fr: 'Ajouter des sous-titres pour les vidéos', it: 'Aggiungere sottotitoli per i video' },
  'select-name': { de: 'Fügen Sie dem Select ein Label oder aria-label hinzu', en: 'Add label or aria-label to select', fr: 'Ajouter un label ou aria-label au select', it: 'Aggiungere label o aria-label al select' },
  'aria-roles': { de: 'Verwenden Sie gültige ARIA-Rollen und -Attribute', en: 'Use valid ARIA roles and attributes', fr: 'Utiliser des rôles et attributs ARIA valides', it: 'Usare ruoli e attributi ARIA validi' },
};