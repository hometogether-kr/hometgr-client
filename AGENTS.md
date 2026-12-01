# Project Instructions

This repository contains production code for HomeTogether.
These rules govern future AI work; do not use them to revert completed features
or rewrite historical work.

## Required References

- Follow [Development Guide](./docs/development-guide.md).
  Its rules are mandatory. Read the relevant sections before implementation
  or technical review.
- Use [README](./README.md) for setup and execution commands.
- Before changing product behavior or policy, check the relevant specification:
  https://app.notion.com/p/41b63a07b34a80f2b8ffd3b5c17e6394
- Compare adopted requirements, Figma, API contracts, and current implementation.
  Explain discrepancies instead of inventing policies.
- Check document dates, scope, and superseding records. Do not reimplement
  completed work based only on an older incomplete status.
- If a required source is inaccessible, report the gap and continue unaffected work.
- Link to Notion originals rather than copying entire requirements documents.

## Working Scope

- For drafts or reviews, do not modify files or create branches.
- Begin file changes when the user requests implementation. Stop when asked.
- Modify only files directly related to the request.
- Do not perform unrelated refactoring, file moves or deletions, or bulk formatting.
- Inspect the branch and working tree first. Preserve user changes, untracked files,
  and unrelated artifacts. Explain any condition that prevents safe progress.
- Do not modify other repositories outside the requested scope.
- Do not edit Notion or send messages to collaborators unless requested.

## Git And Deployment

- Do not modify files, commit, push, or merge directly on `main` or `dev`.
  Read-only inspection is allowed.
- For a new independent task, create a working branch based on `dev`.
  Check the working tree and base revision before branching.
- Reuse the task branch for follow-up changes.
  Existing working branches explicitly assigned by the user are also allowed.
- Do not otherwise modify another person's branch or mix unrelated work.
- You may commit, push, and create PRs targeting `dev` on task branches
  you created or the user assigned. Inspect the diff and include only task changes.
- Do not force push, rebase, or run `reset --hard`.
- Do not delete branches unless the user explicitly requests the deletion.
- Never merge a PR yourself. The user or administrator reviews and performs the merge.
- You may prepare code before merge; final integration is the user's decision.
- Do not run deployment commands, including Vercel CLI deployment commands.
- Do not change deployment configuration or automation without explicit authorization.
- Deployment follows the existing pipeline. Check the actual target environment;
  a merge into `dev` does not establish production deployment or success.

## Protected Files And Areas

Do not modify the following without an explicit request or authorization
covering the affected area:

- `.github/`, `.codex/`, or `AGENTS.md`
- `.env*`
- Project, build, and deployment configuration, such as `next.config.*`,
  `tsconfig.json`, `eslint.config.*`, and `vercel.json`
- Dependencies in `package.json`
- `pnpm-lock.yaml` and `pnpm-workspace.yaml`
- Database migrations
- Authentication or payment code

An explicit request to change a protected area authorizes only that scope.
If another task requires an unauthorized protected change, explain the reason
and impact before making it. Continue unaffected work.
The development guide does not grant permission to modify protected areas.

## Environment And Disk

- Reuse tools, dependencies, caches, and verified startup methods.
  Reuse running servers when their branch, settings, and port match the task.
- Do not reinstall or delete them merely because the stage, chat, or branch changed.
- Do not repeat known environment failures or terminate processes used by other work.
- Stop only processes started for this task unless otherwise authorized.
- If the development drive has less than 5 GB free, investigate disk usage.
- Before cleanup, explain the target, expected space recovery, regeneration time,
  and whether downloads are required.
- Obtain user confirmation before deleting active project environments or shared
  caches. Keep items that will be reused soon.

## Completion Report

Report changed files and reasons, verification scope and results, and remaining gaps.
Distinguish implementation, verification, merge, and deployment completion.
Do not report skipped, timed-out, or failed checks as passed.
