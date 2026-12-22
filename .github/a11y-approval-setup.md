# Accessibility approval setup

Required repository settings for `a11y-approval-verify`:

- Protect `main`: require pull requests, disallow direct pushes and force pushes.
- Require at least one approval and enable "Dismiss stale pull request approvals when new commits are pushed".
- Require the status check `a11y-approval-verify`.
- Protect `.github/a11y-approvers.json` on the base branch. It maps GitHub logins to neutral role IDs such as `role:a11y-reviewer`; store no names and no disability information.
- Approval records live in `.a11y/approvals/*.json` and contain only `schemaVersion`, `kind`, `targetPath`, `sha256`, `reviewerRoleId`, and `approvedAt`.
- The reviewing person must differ from the pull request author. Any change to the approved file changes its SHA-256 and voids the approval.
