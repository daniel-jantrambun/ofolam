# 0005. Check the UI on the real app with a fake API

- Status: Accepted
- Date: 2026-12-27

## Context

The UI was checked with scripts in `.harness/`, outside git. They depended on absolute paths and on another
repository's Playwright, and printed values for someone to read.

## Decision

`harness/ui/` serves the real `index.html` and `src/main.tsx` and only replaces `src/lib/api.ts`. The
scenarios in `check.ts` assert their result and exit with an error when one fails. Playwright is a
development dependency.

## Consequences

- Anyone with the repository can run the checks, without a Strava account.
- The fake API must follow the real one; types enforce it.
- The worker is not exercised.
- The checks do not run in the CI yet.
