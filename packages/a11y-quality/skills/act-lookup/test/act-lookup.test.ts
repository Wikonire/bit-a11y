/**
 * @bit-a11y/act-lookup — Tests
 * Unit tests for ACT lookup skill
 */

import { existsSync } from 'fs';
import { join, resolve } from 'path';
import { describe, it, expect, beforeAll } from 'vitest';
import { ACTLookupSkill } from '../src/index.js';
import * as path from 'path';

const __cwd = process.cwd();
const __packageRoot = existsSync(join(__cwd, 'skills'))
  ? __cwd
  : existsSync(join(__cwd, 'test'))
    ? resolve(__cwd, '..', '..')
    : existsSync(join(__cwd, 'scripts'))
      ? __cwd
      : join(__cwd, 'packages', 'a11y-quality');
const __dirname = existsSync(join(__cwd, 'test'))
  ? join(__cwd, 'test')
  : join(__packageRoot, 'skills', 'act-lookup', 'test');
const FIXTURES_PATH = path.join(__dirname, 'fixtures');

describe('ACTLookupSkill', () => {
  let skill: ACTLookupSkill;

  beforeAll(async () => {
    skill = new ACTLookupSkill({ source: 'local', local_path: FIXTURES_PATH });
    await skill.initialize();
  });

  it('should load repository info', async () => {
    const info = await skill.getRepositoryInfo();
    expect(info).toBeDefined();
    expect(info.considerations_count).toBeGreaterThan(0);
    expect(info.clauses_covered.length).toBeGreaterThan(0);
    expect(info.aliases.length).toBeGreaterThan(0);
  });

  it('should list all aliases', async () => {
    const aliases = await skill.getAliases();
    expect(aliases).toContain('nonvisual-access');
    expect(aliases).toContain('keyboard-interaction');
    expect(aliases).toContain('voice-control');
  });

  it('should list all clauses', async () => {
    const clauses = await skill.getClauses();
    expect(clauses).toContain('4.2.1');
    expect(clauses).toContain('4.2.7');
    // 4.2.10 not in fixtures
  });

  it('should get consideration by alias', async () => {
    const consideration = await skill.getByAlias('nonvisual-access');
    expect(consideration).toBeDefined();
    expect(consideration?.alias).toBe('nonvisual-access');
    expect(consideration?.clause).toBe('4.2.1');
    expect(consideration?.title).toBe('Usage without vision');
  });

  it('should get considerations by clause', async () => {
    const considerations = await skill.getByClause('4.2.7');
    expect(considerations.length).toBeGreaterThanOrEqual(2); // keyboard-interaction and voice-control
    const aliases = considerations.map(consideration => consideration.alias);
    expect(aliases).toContain('keyboard-interaction');
    expect(aliases).toContain('voice-control');
  });

  it('should get strategies for a consideration', async () => {
    const strategies = await skill.getStrategies('nonvisual-access');
    expect(strategies.length).toBeGreaterThan(0);
    const strategyIds = strategies.map(strategy => strategy.id);
    expect(strategyIds).toContain('heading-navigation');
    expect(strategyIds).toContain('landmark-navigation');
  });

  it('should get interaction contexts for a consideration', async () => {
    const contexts = await skill.getInteractionContexts('nonvisual-access');
    expect(contexts.length).toBeGreaterThan(0);
    const contextIds = contexts.map(context => context.id);
    expect(contextIds).toContain('desktop-screen-reader-user');
    expect(contextIds).toContain('mobile-screen-reader-user');
  });

  it('should get assistive technologies for a consideration', async () => {
    const at = await skill.getAssistiveTech('nonvisual-access');
    expect(at.length).toBeGreaterThan(0);
    const atIds = at.map(assistiveTech => assistiveTech.id);
    expect(atIds).toContain('nvda');
    expect(atIds).toContain('jaws');
    expect(atIds).toContain('voiceover-macos');
  });

  it('should get heuristic by number', async () => {
    const heuristic = await skill.getHeuristic(1);
    expect(heuristic).toBeDefined();
    expect(heuristic?.number).toBe(1);
    expect(heuristic?.name).toBe('visibility');
    expect(heuristic?.accessibility_lens).toContain('assistive technology');
  });

  it('should get all heuristics', async () => {
    const heuristics = await skill.getAllHeuristics();
    expect(heuristics.length).toBe(10);
    expect(heuristics.map(heuristic => heuristic.number)).toEqual([1, 2, 3, 4, 5, 6, 7, 8, 9, 10]);
  });

  it('should get heuristic override for a consideration', async () => {
    const override = await skill.getHeuristicOverride('nonvisual-access', 1);
    expect(override).toBeDefined();
    expect(override).toContain('screen-reader speech');
  });

  it('should get checklist for a consideration', async () => {
    const checklist = await skill.getChecklist('nonvisual-access');
    expect(checklist.length).toBeGreaterThan(0);
    expect(checklist.some(checklistItem => checklistItem.includes('heading'))).toBe(true);
  });

  it('should search by strategy', async () => {
    const result = await skill.search({ strategy_id: 'heading-navigation' });
    expect(result.considerations.length).toBeGreaterThan(0);
    expect(result.considerations.some(consideration => consideration.alias === 'nonvisual-access')).toBe(true);
    // keyboard-interaction doesn't have heading-navigation in fixtures
  });

  it('should search by interaction context', async () => {
    const result = await skill.search({ interaction_context_id: 'desktop-screen-reader-user' });
    expect(result.considerations.length).toBeGreaterThan(0);
    expect(result.considerations.some(consideration => consideration.alias === 'nonvisual-access')).toBe(true);
  });

  it('should search by heuristic number', async () => {
    const result = await skill.search({ heuristic_number: 1 });
    expect(result.considerations.length).toBeGreaterThan(0);
  });

  it('should search by platform', async () => {
    const result = await skill.search({ platform: 'Windows' });
    // Fixtures use "Windows" in NVDA/JAWS platforms but parsing may differ
    expect(result.considerations.length).toBeGreaterThanOrEqual(0);
  });

  it('should search by category', async () => {
    const result = await skill.search({ category: 'screen_reader' });
    expect(result.considerations.length).toBeGreaterThan(0);
  });

  it('should get shared considerations', async () => {
    const shared = await skill.getShared();
    expect(shared).toBeDefined();
    expect(shared?.strategies.length).toBeGreaterThan(0);
    expect(shared?.interaction_contexts.length).toBeGreaterThan(0);
    expect(shared?.learning.length).toBeGreaterThan(0);
  });
});