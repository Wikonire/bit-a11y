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
    template: `## {criterion} — {rule} — Fehlgeschlagen:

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

/** WCAG criterion descriptions (short) with verification status */
export interface LocalizedText {
  text: string;
  status: 'checked' | 'unchecked';
}

export const CRITERION_DESCRIPTIONS: Record<string, { de: LocalizedText; en: LocalizedText; fr: LocalizedText; it: LocalizedText }> = {
  '1.1.1': { de: { text: 'Nicht-Text-Inhalte haben Textalternativen', status: 'checked' }, en: { text: 'Non-text content has text alternatives', status: 'checked' }, fr: { text: 'Contenu non-textuel a des alternatives textuelles', status: 'unchecked' }, it: { text: 'Contenuti non testuali hanno alternative testuali', status: 'unchecked' } },
  '1.2.2': { de: { text: 'Untertitel für Prerecorded-Videos', status: 'checked' }, en: { text: 'Captions for prerecorded videos', status: 'checked' }, fr: { text: 'Sous-titres pour vidéos préenregistrées', status: 'unchecked' }, it: { text: 'Sottotitoli per video preregistrati', status: 'unchecked' } },
  '1.3.1': { de: { text: 'Informationen und Beziehungen sind programmatisch ermittelbar', status: 'checked' }, en: { text: 'Info and relationships programmatically determinable', status: 'checked' }, fr: { text: 'Info et relations déterminables programmatiquement', status: 'unchecked' }, it: { text: 'Info e relazioni determinabili programmaticamente', status: 'unchecked' } },
  '1.4.3': { de: { text: 'Kontrastverhältnis mindestens 4,5:1', status: 'checked' }, en: { text: 'Contrast ratio at least 4.5:1', status: 'checked' }, fr: { text: 'Rapport de contraste au moins 4,5:1', status: 'unchecked' }, it: { text: 'Rapporto di contrasto almeno 4,5:1', status: 'unchecked' } },
  '2.1.1': { de: { text: 'Alle Funktionalität per Tastatur bedienbar', status: 'checked' }, en: { text: 'All functionality keyboard operable', status: 'checked' }, fr: { text: 'Toutes les fonctionnalités opérables au clavier', status: 'unchecked' }, it: { text: 'Tutte le funzionalità operabili da tastiera', status: 'unchecked' } },
  '2.4.3': { de: { text: 'Fokus-Reihenfolge ist logisch', status: 'checked' }, en: { text: 'Focus order is logical', status: 'checked' }, fr: { text: 'Ordre de focus logique', status: 'unchecked' }, it: { text: 'Ordine di focus logico', status: 'unchecked' } },
  '2.4.7': { de: { text: 'Fokus sichtbar', status: 'checked' }, en: { text: 'Focus visible', status: 'checked' }, fr: { text: 'Focus visible', status: 'unchecked' }, it: { text: 'Focus visibile', status: 'unchecked' } },
  '3.3.2': { de: { text: 'Labels und Anweisungen bei Eingaben', status: 'checked' }, en: { text: 'Labels or instructions for input', status: 'checked' }, fr: { text: 'Étiquettes ou instructions pour la saisie', status: 'unchecked' }, it: { text: 'Etichette o istruzioni per input', status: 'unchecked' } },
  '4.1.1': { de: { text: 'Parsing (entfernt in WCAG 2.2)', status: 'checked' }, en: { text: 'Parsing (removed in WCAG 2.2)', status: 'checked' }, fr: { text: 'Analyse (supprimé dans WCAG 2.2)', status: 'unchecked' }, it: { text: 'Parsing (rimosso in WCAG 2.2)', status: 'unchecked' } },
  '4.1.2': { de: { text: 'Name, Rolle, Wert programmatisch ermittelbar', status: 'checked' }, en: { text: 'Name, role, value programmatically determinable', status: 'checked' }, fr: { text: 'Nom, rôle, valeur déterminables programmatiquement', status: 'unchecked' }, it: { text: 'Nome, ruolo, valore determinabili programmaticamente', status: 'unchecked' } },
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

/** Fix hints per rule (axe/ACT) with verification status */
export const FIX_HINTS: Record<string, { de: LocalizedText; en: LocalizedText; fr: LocalizedText; it: LocalizedText }> = {
  'color-contrast': { de: { text: 'Erhöhen Sie den Kontrast auf mindestens 4,5:1 (Text) oder 3:1 (grosser Text/UI)', status: 'checked' }, en: { text: 'Increase contrast to at least 4.5:1 (text) or 3:1 (large text/UI)', status: 'checked' }, fr: { text: 'Augmenter le contraste à au moins 4,5:1 (texte) ou 3:1 (grand texte/UI)', status: 'unchecked' }, it: { text: 'Aumentare il contrasto ad almeno 4,5:1 (testo) o 3:1 (testo grande/UI)', status: 'unchecked' } },
  'label': { de: { text: 'Fügen Sie ein <label> oder aria-label/aria-labelledby hinzu', status: 'checked' }, en: { text: 'Add <label> or aria-label/aria-labelledby', status: 'checked' }, fr: { text: 'Ajouter <label> ou aria-label/aria-labelledby', status: 'unchecked' }, it: { text: 'Aggiungere <label> o aria-label/aria-labelledby', status: 'unchecked' } },
  'button-name': { de: { text: 'Geben Sie dem Button einen zugänglichen Namen (Text, aria-label, aria-labelledby)', status: 'checked' }, en: { text: 'Give button accessible name (text, aria-label, aria-labelledby)', status: 'checked' }, fr: { text: 'Donner un nom accessible au bouton (texte, aria-label, aria-labelledby)', status: 'unchecked' }, it: { text: 'Dare al pulsante un nome accessibile (testo, aria-label, aria-labelledby)', status: 'unchecked' } },
  'link-name': { de: { text: 'Geben Sie dem Link einen aussagekräftigen Text', status: 'checked' }, en: { text: 'Give link meaningful text', status: 'checked' }, fr: { text: 'Donner un texte significatif au lien', status: 'unchecked' }, it: { text: 'Dare al link un testo significativo', status: 'unchecked' } },
  'image-alt': { de: { text: 'Fügen Sie alt-Attribut hinzu (leer für dekorative Bilder)', status: 'checked' }, en: { text: 'Add alt attribute (empty for decorative images)', status: 'checked' }, fr: { text: 'Ajouter attribut alt (vide pour images décoratives)', status: 'unchecked' }, it: { text: 'Aggiungere attributo alt (vuoto per immagini decorative)', status: 'unchecked' } },
  'focus-order': { de: { text: 'Korrigieren Sie die Tab-Reihenfolge (DOM-Reihenfolge = visuelle Reihenfolge)', status: 'checked' }, en: { text: 'Fix tab order (DOM order = visual order)', status: 'checked' }, fr: { text: 'Corriger l\'ordre de tabulation (ordre DOM = ordre visuel)', status: 'unchecked' }, it: { text: 'Correggere l\'ordine di tab (ordine DOM = ordine visivo)', status: 'unchecked' } },
  'focus-visible': { de: { text: 'Fügen Sie sichtbaren Fokus-Indikator hinzu (:focus-visible { outline: ... })', status: 'checked' }, en: { text: 'Add visible focus indicator (:focus-visible { outline: ... })', status: 'checked' }, fr: { text: 'Ajouter indicateur de focus visible (:focus-visible { outline: ... })', status: 'unchecked' }, it: { text: 'Aggiungere indicatore di focus visibile (:focus-visible { outline: ... })', status: 'unchecked' } },
  'keyboard': { de: { text: 'Stellen Sie sicher, dass alle interaktiven Elemente per Tastatur erreichbar und bedienbar sind', status: 'checked' }, en: { text: 'Ensure all interactive elements are keyboard reachable and operable', status: 'checked' }, fr: { text: 'S\'assurer que tous les éléments interactifs sont accessibles et opérables au clavier', status: 'unchecked' }, it: { text: 'Assicurarsi che tutti gli elementi interattivi siano raggiungibili e operabili da tastiera', status: 'unchecked' } },
  'heading-order': { de: { text: 'Korrigieren Sie die Überschriften-Hierarchie (h1 → h2 → h3)', status: 'checked' }, en: { text: 'Fix heading hierarchy (h1 → h2 → h3)', status: 'checked' }, fr: { text: 'Corriger la hiérarchie des titres (h1 → h2 → h3)', status: 'unchecked' }, it: { text: 'Correggere la gerarchia dei titoli (h1 → h2 → h3)', status: 'unchecked' } },
  'region': { de: { text: 'Fügen Sie Landmark-Regionen hinzu (main, nav, aside, header, footer)', status: 'checked' }, en: { text: 'Add landmark regions (main, nav, aside, header, footer)', status: 'checked' }, fr: { text: 'Ajouter des régions de repère (main, nav, aside, header, footer)', status: 'unchecked' }, it: { text: 'Aggiungere regioni di riferimento (main, nav, aside, header, footer)', status: 'unchecked' } },
  'video-caption': { de: { text: 'Fügen Sie Untertitel für Videos hinzu', status: 'checked' }, en: { text: 'Add captions for videos', status: 'checked' }, fr: { text: 'Ajouter des sous-titres pour les vidéos', status: 'unchecked' }, it: { text: 'Aggiungere sottotitoli per i video', status: 'unchecked' } },
  'select-name': { de: { text: 'Fügen Sie dem Select ein Label oder aria-label hinzu', status: 'checked' }, en: { text: 'Add label or aria-label to select', status: 'checked' }, fr: { text: 'Ajouter un label ou aria-label au select', status: 'unchecked' }, it: { text: 'Aggiungere label o aria-label al select', status: 'unchecked' } },
  'aria-roles': { de: { text: 'Verwenden Sie gültige ARIA-Rollen und -Attribute', status: 'checked' }, en: { text: 'Use valid ARIA roles and attributes', status: 'checked' }, fr: { text: 'Utiliser des rôles et attributs ARIA valides', status: 'unchecked' }, it: { text: 'Usare ruoli e attributi ARIA validi', status: 'unchecked' } },
};