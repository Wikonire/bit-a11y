import { describe, it, expect } from 'vitest';
import {
  validateApprovalRecord,
  verifyPullRequestApproval,
  sha256,
  computeCandidateRecord,
} from '../src/approval/index.js';

const content = JSON.stringify({ baseline: true });
const hash = sha256(content);

const approval = {
  schemaVersion: 1,
  kind: 'baseline',
  targetPath: 'sr-snapshots/button-voiceover-15.0.sr-protokoll.json',
  sha256: hash,
  reviewerRoleId: 'role:a11y-reviewer',
  approvedAt: '2026-12-22T00:00:00Z',
};

describe('approval record', () => {
  it('accepts a neutral role ID and matching SHA-256', () => {
    expect(validateApprovalRecord(approval).valid).toBe(true);
  });

  it('rejects names, disability fields and unknown fields', () => {
    expect(validateApprovalRecord({ ...approval, reviewerName: 'Jane Doe' }).valid).toBe(false);
    expect(validateApprovalRecord({ ...approval, disability: 'screenreader user' }).valid).toBe(false);
    expect(validateApprovalRecord({ ...approval, reviewerRoleId: 'Jane Doe' }).valid).toBe(false);
  });

  it('computes a pending candidate with a marker and hash', () => {
    const candidate = computeCandidateRecord('baseline', approval.targetPath, content);
    expect(candidate.state).toBe('needs_human_review');
    expect(candidate.status).toBe('pending');
    expect(candidate.sha256).toBe(hash);
    expect(candidate.approved).toBe(false);
  });
});

describe('PR review approval', () => {
  const baseInput = {
    author: 'alice',
    headSha: 'head-sha',
    reviews: [{ reviewer: 'bob', state: 'APPROVED' as const, commitId: 'head-sha' }],
    approvers: [{ login: 'bob', roleId: 'role:a11y-reviewer' }],
    approval,
    filesByPath: { [approval.targetPath]: content },
  };

  it('accepts approval by another authorised reviewer on the current head', () => {
    expect(verifyPullRequestApproval(baseInput).valid).toBe(true);
  });

  it('rejects self-approval', () => {
    const result = verifyPullRequestApproval({ ...baseInput, author: 'bob' });
    expect(result.valid).toBe(false);
  });

  it('rejects reviewers not in the protected allowlist', () => {
    const result = verifyPullRequestApproval({
      ...baseInput,
      approvers: [{ login: 'someone-else', roleId: 'role:a11y-reviewer' }],
    });
    expect(result.valid).toBe(false);
  });

  it('rejects reviews on an older commit', () => {
    const result = verifyPullRequestApproval({
      ...baseInput,
      reviews: [{ reviewer: 'bob', state: 'APPROVED', commitId: 'old-sha' }],
    });
    expect(result.valid).toBe(false);
  });

  it('rejects a changed file after approval', () => {
    const result = verifyPullRequestApproval({
      ...baseInput,
      filesByPath: { [approval.targetPath]: `${content} ` },
    });
    expect(result.valid).toBe(false);
  });

  it('rejects approval followed by changes requested', () => {
    const result = verifyPullRequestApproval({
      ...baseInput,
      reviews: [
        { reviewer: 'bob', state: 'APPROVED', commitId: 'head-sha' },
        { reviewer: 'bob', state: 'CHANGES_REQUESTED', commitId: 'head-sha' },
      ],
    });
    expect(result.valid).toBe(false);
  });
});
