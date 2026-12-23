/**
 * @bit-a11y/a11y-quality-shared — Approval Records
 *
 * Approvals are granted only by a PR review on a protected branch by an
 * authorised person other than the author. Local tools write pending
 * candidates and never grant approval. Records store neutral role IDs only.
 */

import { createHash } from 'crypto';

export type ApprovalKind = 'baseline' | 'manual-at' | 'aria-snapshot';

export interface ApprovalRecord {
  schemaVersion: 1;
  kind: ApprovalKind;
  targetPath: string;
  sha256: string;
  reviewerRoleId: string;
  approvedAt: string;
}

export interface ApprovalValidationResult {
  valid: boolean;
  errors: string[];
  record?: ApprovalRecord;
}

export interface PullRequestReview {
  reviewer: string;
  state: 'APPROVED' | 'CHANGES_REQUESTED' | 'COMMENTED' | 'DISMISSED';
  commitId: string;
}

export interface PullRequestApprover {
  login: string;
  roleId: string;
}

export interface PullRequestApprovalInput {
  author: string;
  headSha: string;
  reviews: PullRequestReview[];
  approvers: PullRequestApprover[];
  approval: unknown;
  filesByPath: Record<string, string>;
}

export interface PullRequestApprovalResult {
  valid: boolean;
  errors: string[];
  reviewerRoleId?: string;
}

export interface PendingCandidate {
  kind: ApprovalKind;
  targetPath: string;
  status: 'pending';
  state: 'needs_human_review';
  approved: false;
  sha256: string;
  createdAt: string;
}

const ALLOWED_FIELDS = [
  'schemaVersion',
  'kind',
  'targetPath',
  'sha256',
  'reviewerRoleId',
  'approvedAt',
];

const ROLE_ID_PATTERN = /^role:[a-z0-9-]+$/;
const SHA256_PATTERN = /^[a-f0-9]{64}$/;
const KINDS: ApprovalKind[] = ['baseline', 'manual-at', 'aria-snapshot'];

export function sha256(content: string | Buffer): string {
  return createHash('sha256').update(content).digest('hex');
}

export function computeCandidateRecord(
  kind: ApprovalKind,
  targetPath: string,
  content: string
): PendingCandidate {
  return {
    kind,
    targetPath,
    status: 'pending',
    state: 'needs_human_review',
    approved: false,
    sha256: sha256(content),
    createdAt: new Date().toISOString(),
  };
}

export function validateApprovalRecord(value: unknown): ApprovalValidationResult {
  const errors: string[] = [];
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return { valid: false, errors: ['Approval record must be an object'] };
  }
  const record = value as Record<string, unknown>;
  for (const key of Object.keys(record)) {
    if (!ALLOWED_FIELDS.includes(key)) {
      errors.push(`Field not allowed: ${key}`);
    }
  }
  if (record['schemaVersion'] !== 1) errors.push('schemaVersion must be 1');
  if (!KINDS.includes(record['kind'] as ApprovalKind)) errors.push('Invalid kind');
  if (typeof record['targetPath'] !== 'string' || record['targetPath'].length === 0) {
    errors.push('targetPath is required');
  }
  if (typeof record['sha256'] !== 'string' || !SHA256_PATTERN.test(record['sha256'])) {
    errors.push('sha256 must be 64 lowercase hex characters');
  }
  if (typeof record['reviewerRoleId'] !== 'string' || !ROLE_ID_PATTERN.test(record['reviewerRoleId'])) {
    errors.push('reviewerRoleId must be a neutral role ID like role:a11y-reviewer');
  }
  if (typeof record['approvedAt'] !== 'string' || Number.isNaN(Date.parse(record['approvedAt']))) {
    errors.push('approvedAt must be an ISO timestamp');
  }
  if (errors.length > 0) return { valid: false, errors };
  return { valid: true, errors: [], record: record as unknown as ApprovalRecord };
}

export function verifyPullRequestApproval(input: PullRequestApprovalInput): PullRequestApprovalResult {
  const errors: string[] = [];
  const validation = validateApprovalRecord(input.approval);
  if (!validation.valid || !validation.record) {
    return { valid: false, errors: validation.errors };
  }
  const record = validation.record;

  const approver = input.approvers.find(entry => entry.login !== input.author);
  const matchingApprover = input.approvers.find(entry => entry.roleId === record.reviewerRoleId);
  if (!matchingApprover) {
    errors.push('reviewerRoleId is not in the protected approver allowlist');
  }

  if (matchingApprover && matchingApprover.login === input.author) {
    errors.push('Author cannot approve their own approval record');
  }

  const candidateReviewer = matchingApprover?.login ?? approver?.login ?? '';
  const reviewerReviews = input.reviews.filter(review => review.reviewer === candidateReviewer);
  const lastReview = reviewerReviews[reviewerReviews.length - 1];
  if (!lastReview || lastReview.state !== 'APPROVED' || lastReview.commitId !== input.headSha) {
    errors.push('No valid APPROVED review by an authorised reviewer on the current head');
  } else if (reviewerReviews.some(review => review.state === 'CHANGES_REQUESTED')) {
    errors.push('Reviewer requested changes');
  }

  const fileContent = input.filesByPath[record.targetPath];
  if (fileContent === undefined) {
    errors.push(`Approved file not found in PR head: ${record.targetPath}`);
  } else if (sha256(fileContent) !== record.sha256) {
    errors.push('Approved file SHA-256 does not match the approval record');
  }

  return {
    valid: errors.length === 0,
    errors,
    reviewerRoleId: matchingApprover?.roleId,
  };
}
