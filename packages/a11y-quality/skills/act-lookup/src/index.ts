/**
 * @bit-a11y/act-lookup — Main Entry Point
 * MCP Skill for querying Microsoft Accessibility Considerations Toolkit (ACT)
 * EN 301 549 FPS aligned accessibility knowledge base
 */

import { ACTLoader } from './act-loader.js';
export { ACTLoader } from './act-loader.js';
export * from './types.js';

import type {
  ACTSearchOptions,
  ACTSearchResult,
  ACTConsideration,
  ACTConsiderationStub,
  ACTRepositoryInfo,
  ACTHeuristicLens,
  ACTStrategy,
  ACTInteractionContext,
  ACTAssistiveTech,
  ACTSharedConsiderations
} from './types.js';

/**
 * ACTLookupSkill — Main class for programmatic usage
 */
export class ACTLookupSkill {
  private loader: ACTLoader;

  constructor(options?: { source?: 'local' | 'github' | 'memory'; local_path?: string; cache_ttl_ms?: number }) {
    this.loader = new ACTLoader(options);
  }

  /**
   * Initialize and load ACT data
   */
  async initialize(): Promise<void> {
    await this.loader.load();
  }

  /**
   * Search considerations with filters
   */
  async search(options: ACTSearchOptions): Promise<ACTSearchResult> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.search(options);
  }

  /**
   * Get consideration by alias (e.g., "nonvisual-access")
   */
  async getByAlias(alias: string): Promise<ACTConsideration | ACTConsiderationStub | undefined> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getByAlias(alias);
  }

  /**
   * Get considerations by EN clause (e.g., "4.2.1")
   */
  async getByClause(clause: string): Promise<ACTConsideration[]> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getByClause(clause);
  }

  /**
   * Get all considerations
   */
  async getAll(): Promise<ACTConsideration[]> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getAll();
  }

  /**
   * Get all available aliases
   */
  async getAliases(): Promise<string[]> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getAliases();
  }

  /**
   * Get all covered EN clauses
   */
  async getClauses(): Promise<string[]> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getClauses();
  }

  /**
   * Get repository metadata
   */
  async getRepositoryInfo(): Promise<ACTRepositoryInfo> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getRepositoryInfo();
  }

  /**
   * Get heuristic by number (1-10)
   */
  async getHeuristic(num: number): Promise<ACTHeuristicLens | undefined> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getHeuristic(num);
  }

  /**
   * Get all heuristics
   */
  async getAllHeuristics(): Promise<ACTHeuristicLens[]> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getAllHeuristics();
  }

  /**
   * Get shared considerations (strategies, interaction contexts, learning items)
   */
  async getShared(): Promise<ACTSharedConsiderations | null> {
    if (!this.loader.isLoaded()) {
      await this.loader.load();
    }
    return this.loader.getShared();
  }

  /**
   * Type guard to check if consideration is elaborated (not a stub)
   */
  private isElaborated(consideration: ACTConsideration | ACTConsiderationStub | undefined): consideration is ACTConsideration {
    return consideration !== undefined && consideration.status === 'elaborated';
  }

  /**
   * Get strategies for a consideration
   */
  async getStrategies(alias: string): Promise<ACTStrategy[]> {
    const consideration = await this.getByAlias(alias);
    return this.isElaborated(consideration) ? consideration.strategies : [];
  }

  /**
   * Get interaction contexts for a consideration
   */
  async getInteractionContexts(alias: string): Promise<ACTInteractionContext[]> {
    const consideration = await this.getByAlias(alias);
    return this.isElaborated(consideration) ? consideration.interaction_contexts : [];
  }

  /**
   * Get assistive technologies for a consideration
   */
  async getAssistiveTech(alias: string): Promise<ACTAssistiveTech[]> {
    const consideration = await this.getByAlias(alias);
    return this.isElaborated(consideration) ? consideration.assistive_tech : [];
  }

  /**
   * Get heuristic override for a consideration
   */
  async getHeuristicOverride(alias: string, heuristicNumber: number): Promise<string | undefined> {
    const consideration = await this.getByAlias(alias);
    return this.isElaborated(consideration) ? consideration.heuristic_overrides[heuristicNumber.toString()] : undefined;
  }

  /**
   * Get evaluation checklist for a consideration
   */
  async getChecklist(alias: string): Promise<string[]> {
    const consideration = await this.getByAlias(alias);
    return this.isElaborated(consideration) ? consideration.evaluation.checklist : [];
  }
}

/**
 * Create ACTLookupSkill instance
 */
export function createACTLookupSkill(options?: { source?: 'local' | 'github' | 'memory'; local_path?: string; cache_ttl_ms?: number }): ACTLookupSkill {
  return new ACTLookupSkill(options);
}

/**
 * MCP Skill Definition
 */
export const skillDefinition = {
  name: 'act-lookup',
  version: '0.1.0',
  description: 'Query Microsoft Accessibility Considerations Toolkit (ACT) — EN 301 549 FPS aligned accessibility knowledge base for agent evaluation, design review, and requirements analysis',
  tools: [
    {
      name: 'act_search',
      description: 'Search ACT considerations with filters (clause, alias, strategy, heuristic, AT, platform, etc.)',
      inputSchema: {
        type: 'object',
        properties: {
          clause: { type: 'string', description: 'EN 301 549 FPS clause (e.g., "4.2.1")' },
          alias: { type: 'string', description: 'Consideration alias (e.g., "nonvisual-access")' },
          strategy_id: { type: 'string', description: 'Strategy ID (e.g., "heading-navigation")' },
          interaction_context_id: { type: 'string', description: 'Interaction context ID (e.g., "desktop-screen-reader-user")' },
          heuristic_number: { type: 'number', minimum: 1, maximum: 10, description: 'Heuristic number (1-10)' },
          assistive_tech_id: { type: 'string', description: 'Assistive technology ID (e.g., "nvda", "voiceover")' },
          platform: { type: 'string', description: 'Platform filter (e.g., "Windows", "macOS", "iOS", "Android")' },
          category: { type: 'string', description: 'AT category (e.g., "screen_reader", "braille_display")' },
          device_context: { type: 'string', enum: ['desktop', 'mobile', 'all'], description: 'Device context filter' },
          include_shared: { type: 'boolean', default: false, description: 'Include shared strategies/contexts/learning' },
          status: { type: 'string', enum: ['elaborated', 'stub', 'all'], default: 'elaborated', description: 'Filter by status' }
        }
      }
    },
    {
      name: 'act_get_consideration',
      description: 'Get full consideration by alias (e.g., "nonvisual-access", "keyboard-interaction")',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Consideration alias' }
        },
        required: ['alias']
      }
    },
    {
      name: 'act_get_by_clause',
      description: 'Get all considerations for an EN 301 549 clause (e.g., "4.2.1")',
      inputSchema: {
        type: 'object',
        properties: {
          clause: { type: 'string', description: 'EN clause number (e.g., "4.2.1")' }
        },
        required: ['clause']
      }
    },
    {
      name: 'act_get_strategies',
      description: 'Get exploration strategies for a consideration',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Consideration alias' }
        },
        required: ['alias']
      }
    },
    {
      name: 'act_get_interaction_contexts',
      description: 'Get interaction contexts (user variants) for a consideration',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Consideration alias' }
        },
        required: ['alias']
      }
    },
    {
      name: 'act_get_assistive_tech',
      description: 'Get assistive technologies described for a consideration',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Consideration alias' }
        },
        required: ['alias']
      }
    },
    {
      name: 'act_get_heuristic',
      description: 'Get usability heuristic with accessibility lens (1-10)',
      inputSchema: {
        type: 'object',
        properties: {
          number: { type: 'number', minimum: 1, maximum: 10, description: 'Heuristic number' }
        },
        required: ['number']
      }
    },
    {
      name: 'act_get_heuristic_override',
      description: 'Get consideration-specific heuristic lens override',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Consideration alias' },
          heuristic_number: { type: 'number', minimum: 1, maximum: 10, description: 'Heuristic number (1-10)' }
        },
        required: ['alias', 'heuristic_number']
      }
    },
    {
      name: 'act_get_checklist',
      description: 'Get evaluation checklist for a consideration',
      inputSchema: {
        type: 'object',
        properties: {
          alias: { type: 'string', description: 'Consideration alias' }
        },
        required: ['alias']
      }
    },
    {
      name: 'act_list_aliases',
      description: 'List all available consideration aliases',
      inputSchema: {
        type: 'object',
        properties: {}
      }
    },
    {
      name: 'act_list_clauses',
      description: 'List all EN 301 549 clauses covered',
      inputSchema: {
        type: 'object',
        properties: {}
      }
    },
    {
      name: 'act_repository_info',
      description: 'Get ACT repository metadata',
      inputSchema: {
        type: 'object',
        properties: {}
      }
    },
    {
      name: 'act_get_shared',
      description: 'Get shared considerations (strategies, interaction contexts, learning items)',
      inputSchema: {
        type: 'object',
        properties: {}
      }
    }
  ]
};