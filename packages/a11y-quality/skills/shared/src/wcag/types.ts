/**
 * Type definitions for WCAG data files
 */

// ACT Requirements
export interface ACTRequirement {
  id: string;
  title: string;
  level: 'A' | 'AA' | 'AAA';
  principle: 'perceivable' | 'operable' | 'understandable' | 'robust';
  version: string;
  url: string;
  actRules: string[];
  note?: string;
}

export interface ACTRequirements {
  version: string;
  generated: string;
  source: string;
  requirements: Record<string, ACTRequirement>;
}

// Component Baseline
export interface ComponentBaselineEntry {
  criteria: string[];
  description: string;
}

export interface ComponentBaseline {
  version: string;
  generated: string;
  sources: string[];
  description: string;
  componentBaseline: Record<string, ComponentBaselineEntry>;
}

// Helper types for component mapping
export type ComponentType =
  | 'button' | 'link' | 'input' | 'textarea' | 'select' | 'checkbox' | 'radio' | 'switch' | 'slider'
  | 'dialog' | 'alertdialog' | 'menu' | 'menubar' | 'tab' | 'tablist' | 'tabpanel'
  | 'tree' | 'treegrid' | 'grid' | 'listbox' | 'combobox' | 'autocomplete'
  | 'list' | 'listitem' | 'table' | 'row' | 'cell' | 'columnheader' | 'rowheader' | 'gridcell'
  | 'toolbar' | 'tooltip' | 'alert' | 'status' | 'log' | 'marquee' | 'timer'
  | 'progressbar' | 'scrollbar' | 'spinbutton' | 'separator'
  | 'heading' | 'img' | 'figure'
  | 'navigation' | 'breadcrumb' | 'pagination' | 'form' | 'search'
  | 'region' | 'article' | 'main' | 'banner' | 'contentinfo' | 'complementary'
  | 'generic';

export type WCAGLevel = 'A' | 'AA' | 'AAA';
export type WCAGPrinciple = 'perceivable' | 'operable' | 'understandable' | 'robust';
export type AutomatableLevel = 'full' | 'partial' | 'manual';
export type ProfileName = 'wcag22-aa' | 'ech0059-v3';