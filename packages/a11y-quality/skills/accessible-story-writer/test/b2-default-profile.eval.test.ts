/**
 * Eval: accessible-story-writer (K-08)
 *
 * K-08 requirements:
 * - Default profile is wcag22-aa (WCAG 2.2 AA covers 2.1 AA + 6 new criteria).
 * - Personas are 10 demand groups (need-based), not 6 disability personas.
 */

import { describe, it, expect } from 'vitest';
import { extendStory } from '../src/extend.js';
import { getDemandCoverageCriteria } from '../src/types.js';
import { skillDefinition } from '../src/index.js';
import { ALL_DEMAND_COVERAGE, DEFAULT_WCAG_LEVEL } from '../src/types.js';
import type { DemandCoverage } from '../src/types.js';

const story = '# Story: Contact Form\n**As a** user\n**I want** to submit a form\n**So that** it is processed\n\n## Acceptance Criteria\n- Submit button sends data';

const DEMAND_GROUPS = [
  'screen_reader_navigation',
  'keyboard_navigation',
  'zoom_reflow',
  'high_contrast',
  'reduced_motion',
  'voice_control',
  'switch_control',
  'cognitive_load',
  'captions_transcripts',
  'color_independent',
] as const;

describe('K-08: default profile wcag22-aa and 10 demand groups', () => {
  it('extendStory with minimal input defaults to wcag22-aa and all 10 groups', async () => {
    const result = await extendStory({ story });
    expect(result.story.wcagLevel).toBe('wcag22-aa');
    expect(result.story.demandCoverage).toEqual([...DEMAND_GROUPS]);
    expect(result.story.demandCoverage).toHaveLength(10);
  });

  it('constants: DEFAULT_WCAG_LEVEL is wcag22-aa, ALL_DEMAND_COVERAGE has 10 groups', () => {
    expect(DEFAULT_WCAG_LEVEL).toBe('wcag22-aa');
    expect(ALL_DEMAND_COVERAGE).toHaveLength(10);
    expect(ALL_DEMAND_COVERAGE).toEqual([...DEMAND_GROUPS]);
  });

  it('every demand group maps to at least one WCAG criterion', () => {
    for (const group of DEMAND_GROUPS) {
      expect(getDemandCoverageCriteria([group]).length).toBeGreaterThan(0);
    }
    // Test invalid group returns empty array - cast to bypass type check for test
    expect(getDemandCoverageCriteria(['not-a-group' as unknown as DemandCoverage])).toEqual([]);
  });

  it('skill definition exposes the 10 groups and wcag22-aa default', () => {
    const extendTool = skillDefinition.tools.find((tool) => tool.name === 'extend_story');
    const schema = extendTool?.inputSchema as { properties: Record<string, { items?: { enum: string[] }; enum?: string[]; default?: string }> };
    const demandCoverageSchema = schema.properties['demandCoverage'];
    const wcagLevelSchema = schema.properties['wcagLevel'];

    expect(demandCoverageSchema?.items?.enum).toEqual([...DEMAND_GROUPS]);
    expect(wcagLevelSchema?.enum).toEqual(['ech0059-v3', 'wcag22-aa']);
    expect(wcagLevelSchema?.default).toBe('wcag22-aa');
  });

  it('legacy disability personas are not exposed anymore', () => {
    const extendTool = skillDefinition.tools.find((tool) => tool.name === 'extend_story');
    const schema = extendTool?.inputSchema as { properties: Record<string, { items?: { enum: string[] } }> };
    const demandCoverageSchema = schema.properties['demandCoverage'];
    for (const legacy of ['screen_reader_user', 'keyboard_only_user', 'low_vision_user', 'cognitive_disability_user', 'motor_impairment_user', 'deaf_hoh_user']) {
      expect(demandCoverageSchema?.items?.enum).not.toContain(legacy);
    }
  });
});
