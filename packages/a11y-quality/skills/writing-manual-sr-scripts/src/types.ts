/**
 * Type definitions for writing-manual-sr-scripts skill
 */

export type ScreenreaderName =
  | 'nvda'
  | 'voiceover'
  | 'jaws'
  | 'talkback'
  | 'orca';

export type OSName =
  | 'windows'
  | 'macos'
  | 'ios'
  | 'android'
  | 'linux';

export type BrowserName =
  | 'chrome'
  | 'firefox'
  | 'safari'
  | 'edge';

export type Priority = 'P1' | 'P2' | 'P3';

export interface SRCombination {
  screenreader: ScreenreaderName;
  browser: BrowserName;
  os: OSName;
  priority: Priority;
  label: string;
  /** Expected announcement differences vs baseline (NVDA+Chrome) */
  announcementNotes?: string;
}

/** Verbosity levels for output formatting */
export type OutputVerbosity = 'compact' | 'standard' | 'verbose' | 'screenreader-friendly';

/** Icon handling modes for screenreader accessibility */
export type IconMode = 'emoji' | 'text' | 'none' | 'sr-only';

/** Output formatting configuration */
export interface OutputFormatConfig {
  verbosity: OutputVerbosity;
  iconMode: IconMode;
  useHeadings: boolean;
  includeTimestamps: boolean;
  includeStepNumbers: boolean;
  /** When true, uses explicit text instead of symbols (e.g. "Step 1" not "1.") */
  explicitLabels: boolean;
  /** Line length limit for screenreader-friendly wrapping */
  lineLength?: number;
}

export const DEFAULT_OUTPUT_FORMAT: OutputFormatConfig = {
  verbosity: 'screenreader-friendly',
  iconMode: 'none',
  useHeadings: true,
  includeTimestamps: true,
  includeStepNumbers: true,
  explicitLabels: true,
  lineLength: 80,
};

export const ICON_FRIENDLY_FORMAT: OutputFormatConfig = {
  verbosity: 'standard',
  iconMode: 'text',
  useHeadings: true,
  includeTimestamps: false,
  includeStepNumbers: true,
  explicitLabels: true,
  lineLength: 80,
};

export interface SRScriptStep {
  stepNumber: number;
  title: string;
  action: string;
  expectedAnnouncement: string;
  expectedRole?: string;
  expectedState?: string;
  verification?: string;
  notes?: string;
  wcagCriteria?: string[];
}

export interface SRScriptCombination {
  combination: SRCombination;
  steps: SRScriptStep[];
}

export interface SRScriptMetadata {
  scriptId: string;
  targetUrl: string;
  wcagCriteria: string[];
  combinations: SRCombination[];
  createdAt: string;
  author: string;
  reviewedBy?: string;
  reviewedAt?: string;
  source: 'journey' | 'component' | 'diff';
  sourceRef: string;
}

export interface ManualSRScript {
  metadata: SRScriptMetadata;
  combinations: SRScriptCombination[];
}

export interface ManualSRScriptInput {
  source: 'journey' | 'component' | 'diff';
  sourceRef: string;
  targetCombinations?: SRCombination[];
  wcagCriteria?: string[];
  outputFormat?: Partial<OutputFormatConfig>;
}

export interface GenerateScriptOptions {
  input: ManualSRScriptInput;
  outputFormat?: OutputFormatConfig;
  projectRoot?: string;
}

/** Standard P1 combinations based on WebAIM Survey #11 & GOV.UK */
export const STANDARD_P1_COMBINATIONS: SRCombination[] = [
  { screenreader: 'nvda', browser: 'chrome', os: 'windows', priority: 'P1', label: 'NVDA + Chrome (Windows)', announcementNotes: 'Baseline reference' },
  { screenreader: 'voiceover', browser: 'safari', os: 'macos', priority: 'P1', label: 'VoiceOver + Safari (macOS)', announcementNotes: 'Announces fewer elements by default; uses "Textfeld" not "Bearbeitungsfeld"' },
  { screenreader: 'nvda', browser: 'firefox', os: 'windows', priority: 'P1', label: 'NVDA + Firefox (Windows)', announcementNotes: 'Similar to Chrome; may differ on ARIA support' },
  { screenreader: 'voiceover', browser: 'chrome', os: 'macos', priority: 'P1', label: 'VoiceOver + Chrome (macOS)', announcementNotes: 'Growing usage; similar to Safari' },
];

/** Standard P2 combinations */
export const STANDARD_P2_COMBINATIONS: SRCombination[] = [
  { screenreader: 'nvda', browser: 'edge', os: 'windows', priority: 'P2', label: 'NVDA + Edge (Windows)', announcementNotes: 'Enterprise standard' },
  { screenreader: 'jaws', browser: 'chrome', os: 'windows', priority: 'P2', label: 'JAWS + Chrome (Windows)', announcementNotes: '55% desktop SR usage; verbose announcements' },
  { screenreader: 'jaws', browser: 'edge', os: 'windows', priority: 'P2', label: 'JAWS + Edge (Windows)', announcementNotes: 'Enterprise standard' },
];

/** Standard P3 combinations (mobile) */
export const STANDARD_P3_COMBINATIONS: SRCombination[] = [
  { screenreader: 'talkback', browser: 'chrome', os: 'android', priority: 'P3', label: 'TalkBack + Chrome (Android)', announcementNotes: '72.2% mobile SR; swipe navigation' },
  { screenreader: 'voiceover', browser: 'safari', os: 'ios', priority: 'P3', label: 'VoiceOver + Safari (iOS)', announcementNotes: 'iOS standard; rotor navigation' },
];

/** All standard combinations */
export const STANDARD_COMBINATIONS: SRCombination[] = [
  ...STANDARD_P1_COMBINATIONS,
  ...STANDARD_P2_COMBINATIONS,
  ...STANDARD_P3_COMBINATIONS,
];

/** SR-specific announcement variations */
export interface SRAnnouncementProfile {
  screenreader: ScreenreaderName;
  roleMappings: Record<string, string>;
  stateMappings: Record<string, string>;
  verbosity: 'concise' | 'verbose';
  notes: string;
}

export const SR_ANNOUNCEMENT_PROFILES: Record<ScreenreaderName, SRAnnouncementProfile> = {
  nvda: {
    screenreader: 'nvda',
    roleMappings: {
      textbox: 'Bearbeitungsfeld',
      button: 'Schaltfläche',
      link: 'Link',
      checkbox: 'Kontrollkästchen',
      radio: 'Optionsfeld',
      combobox: 'Kombinationsfeld',
      listbox: 'Listenfeld',
      dialog: 'Dialog',
      alert: 'Warnung',
      form: 'Formular',
      region: 'Bereich',
      navigation: 'Navigation',
      main: 'Hauptinhalt',
      banner: 'Kopfzeile',
      contentinfo: 'Fußzeile',
    },
    stateMappings: {
      focused: 'fokussiert',
      selected: 'ausgewählt',
      checked: 'aktiviert',
      unchecked: 'nicht aktiviert',
      expanded: 'erweitert',
      collapsed: 'eingeklappt',
      disabled: 'deaktiviert',
      required: 'erforderlich',
      invalid: 'ungültig',
      readonly: 'schreibgeschützt',
      password: 'geschützt',
    },
    verbosity: 'verbose',
    notes: 'Announces role + state + name; echoes typed characters',
  },
  voiceover: {
    screenreader: 'voiceover',
    roleMappings: {
      textbox: 'Textfeld',
      button: 'Taste',
      link: 'Link',
      checkbox: 'Kontrollkästchen',
      radio: 'Optionsfeld',
      combobox: 'Popup-Taste',
      listbox: 'Liste',
      dialog: 'Dialog',
      alert: 'Warnung',
      form: 'Formular',
      region: 'Bereich',
      navigation: 'Navigation',
      main: 'Hauptinhalt',
      banner: 'Kopfzeile',
      contentinfo: 'Fußzeile',
    },
    stateMappings: {
      focused: '',
      selected: 'ausgewählt',
      checked: 'aktiviert',
      unchecked: 'nicht aktiviert',
      expanded: 'erweitert',
      collapsed: 'eingeklappt',
      disabled: 'nicht verfügbar',
      required: 'erforderlich',
      invalid: 'ungültig',
      readonly: 'schreibgeschützt',
      password: 'geschützt',
    },
    verbosity: 'concise',
    notes: 'Announces fewer elements by default; uses rotor for navigation',
  },
  jaws: {
    screenreader: 'jaws',
    roleMappings: {
      textbox: 'Edit',
      button: 'Button',
      link: 'Link',
      checkbox: 'Checkbox',
      radio: 'Radio button',
      combobox: 'Combo box',
      listbox: 'List box',
      dialog: 'Dialog',
      alert: 'Alert',
      form: 'Form',
      region: 'Region',
      navigation: 'Navigation',
      main: 'Main',
      banner: 'Banner',
      contentinfo: 'Content info',
    },
    stateMappings: {
      focused: 'Focused',
      selected: 'Selected',
      checked: 'Checked',
      unchecked: 'Unchecked',
      expanded: 'Expanded',
      collapsed: 'Collapsed',
      disabled: 'Unavailable',
      required: 'Required',
      invalid: 'Invalid',
      readonly: 'Read-only',
      password: 'Password',
    },
    verbosity: 'verbose',
    notes: 'Very verbose; announces extensive context; enterprise features',
  },
  talkback: {
    screenreader: 'talkback',
    roleMappings: {
      textbox: 'Edit box',
      button: 'Button',
      link: 'Link',
      checkbox: 'Checkbox',
      radio: 'Radio button',
      combobox: 'Combo box',
      listbox: 'List box',
      dialog: 'Dialog',
      alert: 'Alert',
      form: 'Form',
      region: 'Region',
      navigation: 'Navigation',
      main: 'Main',
      banner: 'Banner',
      contentinfo: 'Content info',
    },
    stateMappings: {
      focused: 'Focused',
      selected: 'Selected',
      checked: 'Checked',
      unchecked: 'Unchecked',
      expanded: 'Expanded',
      collapsed: 'Collapsed',
      disabled: 'Disabled',
      required: 'Required',
      invalid: 'Invalid',
      readonly: 'Read-only',
      password: 'Password',
    },
    verbosity: 'concise',
    notes: 'Swipe navigation; announces on touch exploration',
  },
  orca: {
    screenreader: 'orca',
    roleMappings: {
      textbox: 'Entry',
      button: 'Button',
      link: 'Link',
      checkbox: 'Check box',
      radio: 'Radio button',
      combobox: 'Combo box',
      listbox: 'List box',
      dialog: 'Dialog',
      alert: 'Alert',
      form: 'Form',
      region: 'Region',
      navigation: 'Navigation',
      main: 'Main',
      banner: 'Banner',
      contentinfo: 'Content info',
    },
    stateMappings: {
      focused: 'Focused',
      selected: 'Selected',
      checked: 'Checked',
      unchecked: 'Unchecked',
      expanded: 'Expanded',
      collapsed: 'Collapsed',
      disabled: 'Disabled',
      required: 'Required',
      invalid: 'Invalid',
      readonly: 'Read-only',
      password: 'Password',
    },
    verbosity: 'verbose',
    notes: 'Linux desktop; similar to NVDA verbosity',
  },
};