/**
 * @bit-a11y/act-lookup — Types
 * Type definitions for Microsoft Accessibility Considerations Toolkit (ACT)
 * Based on EN 301 549 Functional Performance Statements (FPS)
 */

// Provenance information for ACT documents
export interface ACTProvenance {
  source_urls: string[];
  upstream_license: string;
  repository_license: string;
  required_notice: string;
  adaptation: true;
  reviewed_on: string; // ISO date
}

// Evaluation scope and criteria
export interface ACTEvaluation {
  scope: string;
  access_constraints: string[];
  contexts: string[];
  checklist: string[];
}

// Assistive technology definition
export interface ACTAssistiveTech {
  id: string;
  category: string;
  platforms: string[];
  model: string;
}

// Exploration strategy
export interface ACTStrategy {
  id: string;
  mechanisms: string[];
  behavior?: string;
  reqs: string;
}

// Interaction context (user variant)
export interface ACTInteractionContext {
  id: string;
  behavior?: string;
  uses_at: string[];
  uses_strategies?: string[];
  expects: string[];
}

// Learning consideration
export interface ACTLearningItem {
  id: string;
  facts: string;
}

// Full ACT consideration document (elaborated)
export interface ACTConsideration {
  clause: string; // e.g., "4.2.1"
  title: string; // e.g., "Usage without vision"
  fps_statement: string;
  alias: string; // e.g., "nonvisual-access"
  status: 'elaborated' | 'stub';
  device_context?: 'desktop' | 'mobile' | 'all';
  shared_excludes?: string[];
  provenance: ACTProvenance;
  evaluation: ACTEvaluation;
  assistive_tech: ACTAssistiveTech[];
  strategies: ACTStrategy[];
  interaction_contexts: ACTInteractionContext[];
  learning: ACTLearningItem[];
  heuristic_overrides: Record<string, string>; // "1".."10" -> override text
}

// Stub consideration (minimal)
export interface ACTConsiderationStub {
  clause: string;
  title: string;
  alias: string;
  status: 'stub';
  provenance: ACTProvenance;
}

// Shared considerations (reusable across documents)
export interface ACTSharedConsiderations {
  strategies: ACTStrategy[];
  interaction_contexts: ACTInteractionContext[];
  learning: ACTLearningItem[];
  shared_exclusions: Record<string, string[]>; // consideration alias -> excluded shared strategy IDs
}

// Heuristic lens
export interface ACTHeuristicLens {
  number: number;
  name: string;
  definition: string;
  accessibility_lens: string;
  file: string;
}

// Search/filter options
export interface ACTSearchOptions {
  clause?: string;           // e.g., "4.2.1"
  alias?: string;            // e.g., "nonvisual-access"
  strategy_id?: string;      // e.g., "heading-navigation"
  interaction_context_id?: string; // e.g., "desktop-screen-reader-user"
  heuristic_number?: number; // 1-10
  assistive_tech_id?: string; // e.g., "nvda"
  platform?: string;         // "Windows", "macOS", "iOS", "Android"
  category?: string;         // "screen_reader", "braille_display", etc.
  device_context?: 'desktop' | 'mobile' | 'all';
  include_shared?: boolean;  // include shared strategies/contexts/learning
  status?: 'elaborated' | 'stub' | 'all';
}

// Search results
export interface ACTSearchResult {
  considerations: ACTConsideration[];
  shared?: ACTSharedConsiderations;
  heuristics?: ACTHeuristicLens[];
  total: number;
  query: ACTSearchOptions;
}

// ACT Repository metadata
export interface ACTRepositoryInfo {
  version: string;
  fetched_at: string;
  considerations_count: number;
  elaborated_count: number;
  stub_count: number;
  clauses_covered: string[];
  aliases: string[];
}

// Loading options
export interface ACTLoadOptions {
  source: 'local' | 'github' | 'memory';
  local_path?: string;
  github_repo?: string;
  github_ref?: string;
  cache_ttl_ms?: number;
}