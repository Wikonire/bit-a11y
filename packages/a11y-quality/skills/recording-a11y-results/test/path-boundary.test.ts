import { describe, it, expect } from 'vitest';
import { createEARLReport } from '../src/core/recorder.js';
import { createRecordingA11yResultsSkill } from '../src/index.js';
import { PathAccessError } from '@bit-a11y/a11y-quality-shared';

const input = {
  source: 'manual' as const,
  rawResults: [{
    passed: false,
    wcagCriterion: '1.4.3',
    title: 'Contrast',
    description: 'Low contrast',
    selector: '#submit',
  }],
  context: {
    url: 'https://example.ch',
    commit: 'abc',
    branch: 'main',
    toolVersions: {},
    environment: { os: 'linux', browser: 'chrome' },
    wcagBaseline: ['1.4.3'],
  },
};

describe('recording path boundary', () => {
  it('rejects writing an EARL report outside the workspace', async () => {
    await expect(createEARLReport({ input, outputPath: '/tmp/outside-report.json' }))
      .rejects.toBeInstanceOf(PathAccessError);
  });

  it('rejects reading a suppression report outside the workspace', async () => {
    const skill = createRecordingA11yResultsSkill();
    await expect(skill.addSuppressionTool({
      reportPath: '/tmp/outside-report.json',
      suppression: {
        id: 'sup-1',
        ruleId: '1.4.3',
        tool: 'axe-core',
        selector: '#submit',
        justification: 'test',
        responsible: 'team',
        createdAt: '2026-01-01T00:00:00Z',
        expiresAt: '2999-01-01T00:00:00Z',
        status: 'active',
      },
    })).rejects.toBeInstanceOf(PathAccessError);
  });
});
