# Harness

What surrounds an agent (or a person) working on Ofolam: how to proceed, and how to prove a change works.
`AGENTS.md` is the entry point; knowledge about the project itself is in `docs/`.

| File | Purpose |
|---|---|
| `checklists.md` | What to verify, by kind of change |
| `worktree.sh` | Creates the worktree of a change, run by `pnpm worktree` |
| `ui/check.ts` | UI scenarios, run by `pnpm check:ui` |
| `ui/fake-api.ts` | Replaces `src/lib/api.ts`: no Strava account, no worker |
| `ui/vite.config.ts` | Serves the real app with the fake API |

## Working on a change

Every change, however small, has its own worktree and ends with a pull request. Never edit files in the main
checkout.

1. Create the worktree with `pnpm worktree <branch>`, and work only in the folder it prints.
2. Read `docs/architecture.md` and the decisions that touch the area.
3. Make the change, with a unit test when it is pure logic (`src/lib/`, `worker/`).
4. Run `pnpm check`. If `src/` changed, also run `pnpm check:ui` and look at the screenshots.
5. Go through the matching list in `checklists.md`.
6. If the change settles a question someone could reopen later, record it in `docs/decisions/`.
7. Commit, push and open the pull request (see below), then give its link.

When a mistake gets through, add the check that would have caught it: a unit test or a UI scenario if
possible, a line in `checklists.md` otherwise.

## Worktree and pull request

```sh
pnpm worktree fix/strava-logo                # .worktrees/fix-strava-logo, from origin/main
cd .worktrees/fix-strava-logo
# ... change, check, commit ...
git push -u origin fix/strava-logo
gh pr create --base main
```

- Branch and commits follow the same prefixes: `feat`, `fix`, `docs`, `chore`...
- One subject per pull request. Follow-up changes go to the same branch while it is open.
- The description says what changes, why, and which checks were run. A failing check is stated, not hidden.
- **Never merge the pull request, and never push to `main`**: that deploys to production.
- `gh` needs an account with write access. If several are signed in, pick one for a single command with
  `GH_TOKEN=$(gh auth token --user <account>) gh pr create ...`.
- `.env` and `.dev.vars` are copied into the worktree. The local database is not: run
  `pnpm db:migrate:local` before `pnpm dev`, which only runs in one worktree at a time (fixed port).
- Once merged: `git worktree remove .worktrees/fix-strava-logo`, then `git branch -D fix/strava-logo`.

## UI checks

```sh
pnpm exec playwright install chromium   # once
pnpm check:ui                           # every scenario
pnpm check:ui editor                    # those whose name contains "editor"
pnpm dev:fake                           # the same app, to open in a browser
```

- Each scenario leaves a screenshot in `harness/ui/out/` (git-ignored), including when it fails.
- An error in the browser console fails the scenario.
- The browser is offline, so fonts are fallbacks and map tiles are missing in the screenshots.
- The app opens signed in, in English. Add `?signed-out` to the URL for the login page.
- `fake-api.ts` is typed after the real client: when `src/lib/api.ts` changes, lint fails until it follows.

Not covered: the worker, the Strava sign-in, map tiles, video export and the native share sheet. Test those
with `pnpm dev`, and on a real phone for sign-in and sharing.
