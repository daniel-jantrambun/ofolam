# 0006. One worktree and one pull request per change

- Status: Accepted
- Date: 2026-12-27

## Context

Agents worked in the main checkout, on the same files and branch as the person using it. A push to `main`
deploys to production.

## Decision

Every change made with the harness, documentation included, happens in its own git worktree, on its own
branch started from `origin/main`, and ends with a pull request towards `main`. The agent never merges it.

## Consequences

- The main checkout is left alone, and several changes can progress side by side.
- The CI checks every change, and a person decides what reaches production.
- Each worktree has its own dependencies and its own local database.
- The long-lived `dev` branch is not used for these changes.
