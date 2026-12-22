/**
 * @bit-a11y/act-lookup — ACT Loader
 * Loads and parses Microsoft Accessibility Considerations Toolkit (ACT) documents
 * Supports local files, GitHub raw URLs, and in-memory cache
 */

import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { extractCommaSeparated, resolveSafePath } from '@bit-a11y/a11y-quality-shared';
import type {
  ACTConsideration,
  ACTConsiderationStub,
  ACTSharedConsiderations,
  ACTHeuristicLens,
  ACTSearchOptions,
  ACTSearchResult,
  ACTRepositoryInfo,
  ACTLoadOptions,
  ACTStrategy,
  ACTInteractionContext,
  ACTLearningItem,
  ACTProvenance
} from './types.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));

// Default GitHub raw base URL for ACT repository
const ACT_GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/microsoft/Microsoft-Accessibility/main/Accessibility-Considerations-Toolkit';
const ACT_GITHUB_API_BASE = 'https://api.github.com/repos/microsoft/Microsoft-Accessibility/contents/Accessibility-Considerations-Toolkit';

export class ACTLoader {
  private considerations: Map<string, ACTConsideration> = new Map();
  private stubs: Map<string, ACTConsiderationStub> = new Map();
  private shared: ACTSharedConsiderations | null = null;
  private heuristics: Map<number, ACTHeuristicLens> = new Map();
  private loaded = false;
  private loadOptions: ACTLoadOptions;
  private cache: Map<string, { data: string; timestamp: number }> = new Map();

  constructor(options: Partial<ACTLoadOptions> = {}) {
    this.loadOptions = {
      source: options.source || 'github',
      local_path: options.local_path,
      github_repo: options.github_repo || 'microsoft/Microsoft-Accessibility',
      github_ref: options.github_ref || 'main',
      cache_ttl_ms: options.cache_ttl_ms || 3600000 // 1 hour default
    };
  }

  /**
   * Load all ACT data from source
   */
  async load(): Promise<void> {
    if (this.loaded) return;

    switch (this.loadOptions.source) {
      case 'local':
        await this.loadFromLocal();
        break;
      case 'github':
        await this.loadFromGitHub();
        break;
      case 'memory':
        // Already loaded in memory
        break;
      default:
        throw new Error(`Unknown source: ${this.loadOptions.source}`);
    }

    this.loaded = true;
  }

  /**
   * Load from local filesystem (cloned repo)
   */
  private async loadFromLocal(): Promise<void> {
    const requestedBasePath = this.loadOptions.local_path || path.join(__dirname, '../../../..', 'Microsoft-Accessibility', 'Accessibility-Considerations-Toolkit');
    const basePath = await resolveSafePath(requestedBasePath, { mustExist: false });
    
    if (!fs.existsSync(basePath)) {
      throw new Error(`ACT local path not found: ${basePath}. Clone the repo or use 'github' source.`);
    }

    // Load shared considerations
    const sharedPath = path.join(basePath, 'considerations', '_shared-considerations.md');
    if (fs.existsSync(sharedPath)) {
      this.shared = this.parseSharedConsiderations(await fs.promises.readFile(sharedPath, 'utf-8'));
    }

    // Load considerations
    const considerationsDir = path.join(basePath, 'considerations');
    const files = fs.readdirSync(considerationsDir).filter(file => file.endsWith('.md') && file !== '_shared-considerations.md');

    for (const file of files) {
      const content = await fs.promises.readFile(path.join(considerationsDir, file), 'utf-8');
      const parsed = this.parseConsideration(content, file);
      if (parsed.status === 'elaborated') {
        this.considerations.set(parsed.alias, parsed as ACTConsideration);
      } else {
        this.stubs.set(parsed.alias, parsed as ACTConsiderationStub);
      }
    }

    // Load heuristics
    await this.loadHeuristicsFromLocal(basePath);
  }

  /**
   * Load from GitHub raw URLs
   */
  private async loadFromGitHub(): Promise<void> {
    // Load shared considerations
    const sharedUrl = `${ACT_GITHUB_RAW_BASE}/considerations/_shared-considerations.md`;
    const sharedContent = await this.fetchWithCache(sharedUrl);
    this.shared = this.parseSharedConsiderations(sharedContent);

    // Get list of consideration files from GitHub API
    const files = await this.getConsiderationFilesFromGitHub();

    for (const file of files) {
      if (file === '_shared-considerations.md') continue;
      const url = `${ACT_GITHUB_RAW_BASE}/considerations/${file}`;
      const content = await this.fetchWithCache(url);
      const parsed = this.parseConsideration(content, file);
      if (parsed.status === 'elaborated') {
        this.considerations.set(parsed.alias, parsed as ACTConsideration);
      } else {
        this.stubs.set(parsed.alias, parsed as ACTConsiderationStub);
      }
    }

    // Load heuristics
    await this.loadHeuristicsFromGitHub();
  }

  /**
   * Get list of consideration files from GitHub API
   */
  private async getConsiderationFilesFromGitHub(): Promise<string[]> {
    const apiUrl = `${ACT_GITHUB_API_BASE}/considerations?ref=${this.loadOptions.github_ref}`;
    const response = await this.fetchWithCache(apiUrl);
    const files = JSON.parse(response) as Array<{ type: string; name: string }>;
    return files
      .filter((file) => file.type === 'file' && file.name.endsWith('.md'))
      .map((file) => file.name);
  }

  /**
   * Load heuristics from local filesystem
   */
  private async loadHeuristicsFromLocal(basePath: string): Promise<void> {
    const heuristicsDir = path.join(basePath, 'heuristics');
    if (!fs.existsSync(heuristicsDir)) return;

    const indexPath = path.join(heuristicsDir, 'index.md');
    if (fs.existsSync(indexPath)) {
      const content = await fs.promises.readFile(indexPath, 'utf-8');
      this.parseHeuristicsIndex(content);
    }

    // Load individual heuristic files
    const files = fs.readdirSync(heuristicsDir).filter(file => file.startsWith('h') && file.endsWith('.md'));
    for (const file of files) {
      const content = await fs.promises.readFile(path.join(heuristicsDir, file), 'utf-8');
      const numMatch = file.match(/^h(\d+)-/);
      if (numMatch && numMatch[1]) {
        const num = parseInt(numMatch[1], 10);
        this.heuristics.set(num, this.parseHeuristicFile(content, num, file));
      }
    }
  }

  /**
   * Load heuristics from GitHub
   */
  private async loadHeuristicsFromGitHub(): Promise<void> {
    const indexUrl = `${ACT_GITHUB_RAW_BASE}/heuristics/index.md`;
    const indexContent = await this.fetchWithCache(indexUrl);
    this.parseHeuristicsIndex(indexContent);

    // Load individual heuristic files (h1 through h10)
    for (let index = 1; index <= 10; index++) {
      const url = `${ACT_GITHUB_RAW_BASE}/heuristics/h${index}-${this.getHeuristicName(index)}.md`;
      try {
        const content = await this.fetchWithCache(url);
        this.heuristics.set(index, this.parseHeuristicFile(content, index, `h${index}.md`));
      } catch {
        // Heuristic file might not exist
      }
    }
  }

  /**
   * Get heuristic name from number
   */
  private getHeuristicName(num: number): string {
    const names: Record<number, string> = {
      1: 'visibility',
      2: 'match',
      3: 'control',
      4: 'consistency',
      5: 'error-prevention',
      6: 'recognition',
      7: 'flexibility',
      8: 'minimalist',
      9: 'errors',
      10: 'help'
    };
    return names[num] || `h${num}`;
  }

  /**
   * Parse heuristics index file
   */
  private parseHeuristicsIndex(content: string): void {
    // Parse the table of heuristics
    const tableRegex = /\|\s*(\d+)\s*\|\s*([^|]+)\s*\|\s*([^|]+)\s*\|/g;
    let match: RegExpExecArray | null;
    while ((match = tableRegex.exec(content)) !== null) {
      if (match[1] && match[2] && match[3]) {
        const num = parseInt(match[1], 10);
        const name = match[2].trim();
        const file = match[3].trim();
        if (!this.heuristics.has(num)) {
          this.heuristics.set(num, { number: num, name, definition: '', accessibility_lens: '', file });
        }
      }
    }
  }

  /**
   * Parse individual heuristic file
   */
  private parseHeuristicFile(content: string, num: number, file: string): ACTHeuristicLens {
    const lines = content.split('\n');
    let definition = '';
    let accessibility_lens = '';
    let inDefinition = false;
    let inLens = false;

    for (const line of lines) {
      if (line.startsWith('## Definition') || line.startsWith('### Definition')) {
        inDefinition = true;
        inLens = false;
        continue;
      }
      if (line.startsWith('## Accessibility Lens') || line.startsWith('### Accessibility Lens')) {
        inDefinition = false;
        inLens = true;
        continue;
      }
      if (line.startsWith('#') || line.startsWith('##')) {
        inDefinition = false;
        inLens = false;
      }
      if (inDefinition && line.trim()) {
        definition += line.trim() + ' ';
      }
      if (inLens && line.trim()) {
        accessibility_lens += line.trim() + ' ';
      }
    }

    return {
      number: num,
      name: this.getHeuristicName(num),
      definition: definition.trim(),
      accessibility_lens: accessibility_lens.trim(),
      file
    };
  }

  /**
   * Parse shared considerations markdown
   */
  private parseSharedConsiderations(content: string): ACTSharedConsiderations {
    const strategies: ACTStrategy[] = [];
    const interaction_contexts: ACTInteractionContext[] = [];
    const learning: ACTLearningItem[] = [];
    const shared_exclusions: Record<string, string[]> = {};

    // Parse frontmatter for shared_exclusions
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    if (frontmatterMatch) {
      const frontmatter = frontmatterMatch[1] ?? '';
      const exclusionsMatch = frontmatter.match(/shared_exclusions:\s*\n((?:\s+- .+\n)*)/);
      if (exclusionsMatch && exclusionsMatch[1]) {
        // Simple YAML parsing for the exclusions table
        const lines = exclusionsMatch[1].split('\n').filter(frontmatterLine => frontmatterLine.trim());
        let currentKey = '';
        for (const line of lines) {
          if (line.match(/^\s+- /)) {
            const item = line.trim().slice(2);
            if (currentKey) {
              const arr = shared_exclusions[currentKey] || [];
              arr.push(item);
              shared_exclusions[currentKey] = arr;
            }
          } else if (line.includes(':')) {
            const parts = line.split(':');
            if (parts[0]) {
              currentKey = parts[0].trim();
            }
          }
        }
      }
    }

    // Parse sections
    const sections = this.splitSections(content);
    
    for (const [title, sectionContent] of Object.entries(sections)) {
      if (title.toLowerCase().includes('exploration strateg')) {
        strategies.push(...this.parseStrategies(sectionContent));
      } else if (title.toLowerCase().includes('interaction context')) {
        interaction_contexts.push(...this.parseInteractionContexts(sectionContent));
      } else if (title.toLowerCase().includes('learning consideration')) {
        learning.push(...this.parseLearningItems(sectionContent));
      }
    }

    return { strategies, interaction_contexts, learning, shared_exclusions };
  }

  /**
   * Parse consideration markdown file
   */
  private parseConsideration(content: string, filename: string): ACTConsideration | ACTConsiderationStub {
    // Parse frontmatter
    const frontmatterMatch = content.match(/^---\n([\s\S]*?)\n---/);
    const frontmatter = frontmatterMatch && frontmatterMatch[1] ? this.parseFrontmatter(frontmatterMatch[1]) : {};
    
    const frontmatterTyped = frontmatter as Record<string, string | string[] | Record<string, unknown>>;
    const status = ((frontmatterTyped.status as string) || 'elaborated') as 'elaborated' | 'stub';
    const alias = (frontmatterTyped.alias as string) || filename.replace('.md', '');
    const clause = (frontmatterTyped.clause as string) || '';
    const title = (frontmatterTyped.title as string) || '';

    if (status === 'stub') {
      return {
        clause,
        title,
        alias,
        status: 'stub' as const,
        provenance: (frontmatterTyped.provenance as unknown as ACTProvenance) || this.getDefaultProvenance()
      };
    }

    // Parse sections
    const sections = this.splitSections(content);
    
    const evaluation = this.parseEvaluation(sections['evaluation considerations'] || sections['evaluation'] || '');
    const assistive_tech = this.parseAssistiveTech(sections['assistive technologies'] || '');
    const strategies = this.parseStrategies(sections['exploration strategies'] || '');
    const interaction_contexts = this.parseInteractionContexts(sections['interaction contexts'] || '');
    const learning = this.parseLearningItems(sections['learning considerations'] || '');
    const heuristic_overrides = this.parseHeuristicOverrides(sections['heuristic lens overrides'] || '');

    const shared_excludes = (frontmatterTyped.shared_excludes as string[]) || [];

    // Filter out excluded shared strategies
    const filteredStrategies = strategies.filter(strategy => !shared_excludes.includes(strategy.id));

    return {
      clause,
      title,
      fps_statement: (frontmatterTyped.fps_statement as string) || this.extractFPSStatement(content),
      alias,
      status,
      device_context: frontmatterTyped.device_context as 'desktop' | 'mobile' | 'all' | undefined,
      shared_excludes,
      provenance: (frontmatterTyped.provenance as unknown as ACTProvenance) || this.getDefaultProvenance(),
      evaluation,
      assistive_tech,
      strategies: filteredStrategies,
      interaction_contexts,
      learning,
      heuristic_overrides
    };
  }

  /**
   * Parse frontmatter YAML (simple parser)
   */
  private parseFrontmatter(fm: string): Record<string, string | string[] | Record<string, unknown>> {
    const result: Record<string, string | string[] | Record<string, unknown>> = {};
    const lines = fm.split('\n');
    let currentKey = '';
    let currentArray: string[] = [];
    let inArray = false;

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed) continue;

      if (trimmed.startsWith('- ')) {
        if (inArray) {
          currentArray.push(trimmed.slice(2));
        }
        continue;
      }

      if (inArray) {
        result[currentKey] = currentArray;
        currentArray = [];
        inArray = false;
      }

      const colonIndex = trimmed.indexOf(':');
      if (colonIndex > 0) {
        const key = trimmed.slice(0, colonIndex).trim();
        const value = trimmed.slice(colonIndex + 1).trim();
        
        if (value === '' || value.startsWith('[')) {
          currentKey = key;
          currentArray = [];
          inArray = true;
          if (value.startsWith('[')) {
            // Inline array
            const arrMatch = value.match(/\[(.*)\]/);
            if (arrMatch && arrMatch[1]) {
              result[key] = arrMatch[1].split(',').map(part => part.trim().replace(/['"]/g, ''));
              inArray = false;
            }
          }
        } else {
          // Remove quotes
          result[key] = value.replace(/^['"]|['"]$/g, '');
        }
      }
    }

    if (inArray) {
      result[currentKey] = currentArray;
    }

    return result;
  }

  /**
   * Split markdown into sections by headers
   */
  private splitSections(content: string): Record<string, string> {
    const sections: Record<string, string> = {};
    const lines = content.split('\n');
    let currentSection = '';
    let currentContent: string[] = [];

    for (const line of lines) {
      const headerMatch = line.match(/^##\s+(.+)$/);
      if (headerMatch && headerMatch[1]) {
        if (currentSection) {
          sections[currentSection.toLowerCase()] = currentContent.join('\n').trim();
        }
        currentSection = headerMatch[1];
        currentContent = [];
      } else {
        currentContent.push(line);
      }
    }
    if (currentSection) {
      sections[currentSection.toLowerCase()] = currentContent.join('\n').trim();
    }

    return sections;
  }

  /**
   * Extract FPS statement from content
   */
  private extractFPSStatement(content: string): string {
    const match = content.match(/Where ICT provides[^.]+\./);
    return match ? match[0] : '';
  }

  /**
   * Parse evaluation section
   */
  private parseEvaluation(content: string): { scope: string; access_constraints: string[]; contexts: string[]; checklist: string[] } {
    // Extract scope, access_constraints, contexts, checklist from the evaluation text
    const scopeMatch = content.match(/Evaluate whether[^.]+\./);
    const scope = scopeMatch ? scopeMatch[0] : 'Evaluate accessibility barriers for this consideration.';

    // Extract checklist items (lines starting with - ** or bullet points with requirements)
    const checklist: string[] = [];
    const lines = content.split('\n');
    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed.match(/^[-*]\s+\*\*[^*]+\*\*:/)) {
        checklist.push(trimmed.replace(/^[-*]\s+/, ''));
      }
    }

    return {
      scope,
      access_constraints: [],
      contexts: [],
      checklist: checklist.length > 0 ? checklist : [
        'Check structural navigation (headings, landmarks, elements lists)',
        'Check focus management and keyboard access',
        'Check nonvisual feedback for dynamic changes',
        'Check accessible names and roles for all interactive elements'
      ]
    };
  }

  /**
   * Parse assistive technologies section
   */
  private parseAssistiveTech(content: string): Array<{ id: string; category: string; platforms: string[]; model: string }> {
    const techs: Array<{ id: string; category: string; platforms: string[]; model: string }> = [];
    const sections = content.split(/^###\s+/m);
    
    for (const section of sections.slice(1)) {
      const lines = section.split('\n');
      if (lines.length === 0) continue;
      const header = lines[0]?.trim() ?? '';
      const contentLines = lines.slice(1).join('\n') ?? '';
      
      const categoryMatch = header.match(/\*\*Category\*\*:\s*(\w+)/);
      const platformsMatch = header.match(/\*\*Platforms\*\*:\s*([^*]+)/);
      
      const id = header.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      
      techs.push({
        id,
        category: categoryMatch && categoryMatch[1] ? categoryMatch[1].toLowerCase() : 'screen_reader',
        platforms: platformsMatch && platformsMatch[1] ? platformsMatch[1].split(',').map(part => part.trim()) : ['Cross-platform'],
        model: contentLines.trim().slice(0, 500) // First 500 chars as model summary
      });
    }

    return techs;
  }

  /**
   * Parse strategies section
   */
  private parseStrategies(content: string): ACTStrategy[] {
    const strategies: ACTStrategy[] = [];
    const strategySections = content.split(/^###\s+/m);
    
    for (const section of strategySections.slice(1)) {
      const lines = section.split('\n');
      if (lines.length === 0) continue;
      const title = lines[0]?.trim() ?? '';
      const contentLines = lines.slice(1).join('\n') ?? '';
      
      const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      
      // Extract mechanisms (AT Mechanisms line)
      const mechanisms = extractCommaSeparated('**AT Mechanisms**', contentLines);
      
      // Extract behavior
      const behaviorMatch = contentLines.match(/\*\*Behavior\*\*:\s*([^\n]+)/);
      const behavior = behaviorMatch && behaviorMatch[1] ? behaviorMatch[1].trim() : '';
      
      // Extract UI requirements
      const reqsMatch = contentLines.match(/\*\*UI Requirements\*\*:\s*([^\n]+)/);
      const reqs = reqsMatch && reqsMatch[1] ? reqsMatch[1].trim() : '';

      strategies.push({ id, mechanisms, behavior, reqs });
    }

    return strategies;
  }

  /**
   * Parse interaction contexts section
   */
  private parseInteractionContexts(content: string): ACTInteractionContext[] {
    const contexts: ACTInteractionContext[] = [];
    const contextSections = content.split(/^###\s+/m);
    
    for (const section of contextSections.slice(1)) {
      const lines = section.split('\n');
      if (lines.length === 0) continue;
      const title = lines[0]?.trim() ?? '';
      const contentLines = lines.slice(1).join('\n') ?? '';
      
      const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      
      // Extract AT used
      const atMatch = contentLines.match(/\*\*Primary AT\*\*:\s*([^\n]+)/);
      const uses_at = atMatch && atMatch[1] ? atMatch[1].split(',').map(part => part.trim().toLowerCase().replace(/\s+/g, '-')) : [];
      
      // Extract behavior
      const behaviorMatch = contentLines.match(/\*\*Behavior\*\*:\s*([^\n]+)/);
      const behavior = behaviorMatch && behaviorMatch[1] ? behaviorMatch[1].trim() : '';
      
      // Extract expects
      const expects: string[] = [];
      const expectsLines = contentLines.split('\n');
      for (const line of expectsLines) {
        if (line.trim().startsWith('- ') && line.includes('expect')) {
          expects.push(line.trim().slice(2));
        }
      }

      contexts.push({ id, behavior, uses_at, expects });
    }

    return contexts;
  }

  /**
   * Parse learning items section
   */
  private parseLearningItems(content: string): ACTLearningItem[] {
    const learning: ACTLearningItem[] = [];
    const items = content.split(/^###\s+/m);
    
    for (const item of items.slice(1)) {
      const lines = item.split('\n');
      if (lines.length === 0) continue;
      const title = lines[0]?.trim() ?? '';
      const contentLines = (lines.slice(1).join('\n') ?? '').trim();
      
      const id = title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
      const facts = contentLines || title;
      
      learning.push({ id, facts });
    }

    return learning;
  }

  /**
   * Parse heuristic overrides section
   */
  private parseHeuristicOverrides(content: string): Record<string, string> {
    const overrides: Record<string, string> = {};
    const lines = content.split('\n');
    
    for (let lineIndex = 0; lineIndex < lines.length; lineIndex++) {
      const line = lines[lineIndex];
      if (!line) continue;
      const match = line.match(/^###\s*Heuristic\s+(\d+)\s*[—-]\s*(.+)$/);
      if (match && match[1] && match[2]) {
        const num = match[1];
        const text = match[2].trim();
        // Get the next lines until next heuristic
        let overrideText = text;
        for (let index = lineIndex + 1; index < lines.length; index++) {
          const nextLine = lines[index];
          if (!nextLine) break;
          if (nextLine.match(/^###\s*Heuristic\s+\d+/)) break;
          if (nextLine.trim()) overrideText += ' ' + nextLine.trim();
        }
        overrides[num] = overrideText;
      }
    }

    return overrides;
  }

  /**
   * Get default provenance
   */
  private getDefaultProvenance(): ACTProvenance {
    return {
      source_urls: ['https://github.com/microsoft/Microsoft-Accessibility/tree/main/Accessibility-Considerations-Toolkit'],
      upstream_license: 'MIT',
      repository_license: 'MIT',
      required_notice: 'Microsoft Accessibility Considerations Toolkit (ACT)',
      adaptation: true as const,
      reviewed_on: (() => { const datePart = new Date().toISOString().split('T'); return datePart[0] ?? ''; })()
    };
  }

  /**
   * Fetch with cache
   */
  private async fetchWithCache(url: string): Promise<string> {
    const cached = this.cache.get(url);
    const now = Date.now();
    if (cached && (now - cached.timestamp) < (this.loadOptions.cache_ttl_ms || 3600000)) {
      return cached.data;
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`Failed to fetch ${url}: ${response.status} ${response.statusText}`);
    }
    const data = await response.text();
    this.cache.set(url, { data, timestamp: now });
    return data;
  }

  /**
   * Search considerations
   */
  search(options: ACTSearchOptions): ACTSearchResult {
    let results: ACTConsideration[] = [];

    // Start with all elaborated considerations
    for (const [, consideration] of this.considerations) {
      results.push(consideration);
    }

    // Apply filters
    if (options.clause) {
      results = results.filter(consideration => consideration.clause === options.clause);
    }
    if (options.alias) {
      results = results.filter(consideration => consideration.alias === options.alias);
    }
    if (options.status && options.status !== 'all') {
      results = results.filter(consideration => consideration.status === options.status);
    }
    if (options.device_context) {
      results = results.filter(consideration => consideration.device_context === options.device_context || consideration.device_context === 'all');
    }
    if (options.platform) {
      results = results.filter(consideration =>
        consideration.assistive_tech.some(at => at.platforms.some(platform => platform.toLowerCase().includes(options.platform!.toLowerCase())))
      );
    }
    if (options.category) {
      results = results.filter(consideration =>
        consideration.assistive_tech.some(at => at.category.toLowerCase() === options.category!.toLowerCase())
      );
    }
    if (options.assistive_tech_id) {
      results = results.filter(consideration =>
        consideration.assistive_tech.some(at => at.id.toLowerCase().includes(options.assistive_tech_id!.toLowerCase()))
      );
    }
    if (options.strategy_id) {
      results = results.filter(consideration =>
        consideration.strategies.some(strategy => strategy.id === options.strategy_id)
      );
    }
    if (options.interaction_context_id) {
      results = results.filter(consideration =>
        consideration.interaction_contexts.some(ic => ic.id === options.interaction_context_id)
      );
    }
    if (options.heuristic_number) {
      results = results.filter(consideration =>
        consideration.heuristic_overrides[options.heuristic_number!.toString()]
      );
    }

    return {
      considerations: results,
      shared: options.include_shared ? this.shared || undefined : undefined,
      heuristics: Array.from(this.heuristics.values()),
      total: results.length,
      query: options
    };
  }

  /**
   * Get consideration by alias
   */
  getByAlias(alias: string): ACTConsideration | ACTConsiderationStub | undefined {
    return this.considerations.get(alias) || this.stubs.get(alias);
  }

  /**
   * Get consideration by clause
   */
  getByClause(clause: string): ACTConsideration[] {
    return Array.from(this.considerations.values()).filter(consideration => consideration.clause === clause);
  }

  /**
   * Get all considerations
   */
  getAll(): ACTConsideration[] {
    return Array.from(this.considerations.values());
  }

  /**
   * Get all aliases
   */
  getAliases(): string[] {
    return [...this.considerations.keys(), ...this.stubs.keys()].sort();
  }

  /**
   * Get all clauses covered
   */
  getClauses(): string[] {
    const clauses = new Set<string>();
    for (const consideration of this.considerations.values()) {
      clauses.add(consideration.clause);
    }
    return Array.from(clauses).sort();
  }

  /**
   * Get repository info
   */
  getRepositoryInfo(): ACTRepositoryInfo {
    return {
      version: '1.0.0',
      fetched_at: new Date().toISOString(),
      considerations_count: this.considerations.size,
      elaborated_count: this.considerations.size,
      stub_count: this.stubs.size,
      clauses_covered: this.getClauses(),
      aliases: this.getAliases()
    };
  }

  /**
   * Get heuristic by number
   */
  getHeuristic(num: number): ACTHeuristicLens | undefined {
    return this.heuristics.get(num);
  }

  /**
   * Get all heuristics
   */
  getAllHeuristics(): ACTHeuristicLens[] {
    return Array.from(this.heuristics.values()).sort((first, second) => first.number - second.number);
  }

  /**
   * Get shared considerations
   */
  getShared(): ACTSharedConsiderations | null {
    return this.shared;
  }

  /**
   * Check if loaded
   */
  isLoaded(): boolean {
    return this.loaded;
  }
}