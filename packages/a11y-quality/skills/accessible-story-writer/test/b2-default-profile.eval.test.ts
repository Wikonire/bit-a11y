/**
 * Eval: accessible-story-writer (K-08)
 *
 * K-08 requirements:
 * - Default profile is ech0059-v3 (not wcag 2.2 AA / '2.2 AA').
 * - Personas are 10 Bedarfsgruppen (bedarfsorientiert), not 6 disability personas.
 */

import { describe, it, expect } from 'vitest';
import { extendStory } from '../src/extend.js';
import { getPersonaCriteria } from '../src/wcag-mapping.js';
import { skillDefinition } from '../src/index.js';
import { DEFAULT_PERSONAS, DEFAULT_WCAG_LEVEL } from '../src/types.js';

const story = '# Story: Contact Form\n**As a** user\n**I want** to submit a form\n**So that** it is processed\n\n## Acceptance Criteria\n- Submit button sends data';

const BEDARFSGRUPPEN = [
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

describe('K-08: default profile ech0059-v3 and 10 Bedarfsgruppen', () => {
  it('extendStory with minimal input defaults to ech0059-v3 and all 10 groups', async () => {
    const result = await extendStory({ story });
    expect(result.story.wcagLevel).toBe('ech0059-v3');
    expect(result.story.personas).toEqual([...BEDARFSGRUPPEN]);
    expect(result.story.personas).toHaveLength(10);
  });

  it('constants: DEFAULT_WCAG_LEVEL is ech0059-v3, DEFAULT_PERSONAS has 10 groups', () => {
    expect(DEFAULT_WCAG_LEVEL).toBe('ech0059-v3');
    expect(DEFAULT_PERSONAS).toHaveLength(10);
    expect(DEFAULT_PERSONAS).toEqual([...BEDARFSGRUPPEN]);
  });

  it('every Bedarfsgruppe maps to at least one WCAG criterion', () => {
    for (const group of BEDARFSGRUPPEN) {
      expect(getPersonaCriteria([group]).length).toBeGreaterThan(0);
    }
    expect(getPersonaCriteria(['not-a-group'])).toEqual([]);
  });

  it('skill definition exposes the 10 groups and ech0059-v3 default', () => {
    const extendTool = skillDefinition.tools.find((t) => t.name === 'extend_story');
    const personasSchema = (extendTool?.inputSchema.properties.personas as { items: { enum: string[] } });
    const wcagLevelSchema = (extendTool?.inputSchema.properties.wcagLevel as { enum: string[]; default: string });

    expect(personasSchema.items.enum).toEqual([...BEDARFSGRUPPEN]);
    expect(wcagLevelSchema.enum).toEqual(['ech0059-v3', 'wcag22-aa']);
    expect(wcagLevelSchema.default).toBe('ech0059-v3');
  });

  it('legacy disability personas are not exposed anymore', () => {
    const extendTool = skillDefinition.tools.find((t) => t.name === 'extend_story');
    const personasSchema = (extendTool?.inputSchema.properties.personas as { items: { enum: string[] } });
    for (const legacy of ['screen_reader_user', 'keyboard_only_user', 'low_vision_user', 'cognitive_disability_user', 'motor_impairment_user', 'deaf_hoh_user']) {
      expect(personasSchema.items.enum).not.toContain(legacy);
    }
  });
});
