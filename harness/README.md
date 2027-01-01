# Harness

What surrounds an agent (or a person) working on Ofolam: how to proceed, and how to prove a change works.
`AGENTS.md` is the entry point; knowledge about the project itself is in `docs/`.

| File | Purpose |
|---|---|
| `checklists.md` | What to verify, by kind of change |
| `worktree.sh` | Creates the worktree of a change, run by `pnpm worktree` |
| `worktree-clean.sh` | Lists or removes merged worktrees, run by `pnpm worktree:clean` |
| `../.claude/skills/worktree-pr/` | Skill: from the worktree to the pull request |
| `../.claude/skills/worktree-clean/` | Skill: clean-up once merged |
| `../.claude/skills/plan-step/` | Skill: the next step of a plan in `docs/plans/active/` |
| `rules/function-size/` | Rule: maximum length and complexity of a function, run by `pnpm check` |
| `ui/check.ts` | Plays the UI scenarios, run by `pnpm check:ui` |
| `ui/scenarios/` | The scenarios, one file per subject |
| `ui/page.ts` | Gestures shared by the scenarios: open, select, drag, import |
| `ui/cards.ts` | Saves the final card of each scenario, and compares two runs |
| `ui/fake-api.ts` | Replaces `src/lib/api.ts`: no Strava account, no worker |
| `ui/vite.config.ts` | Serves the real app with the fake API |

## Working on a change

Every change, however small, has its own worktree and ends with a pull request. Never edit files in the main
checkout.

1. Create the worktree (`worktree-pr` skill, "Start"), and work only in its folder.
2. Read `docs/architecture.md`, and the product spec, conventions and decisions that touch the area. If the task
   takes several steps, write a plan first (`docs/plans/README.md`) and have it approved.
3. Make the change, with a unit test when it is pure logic (`src/lib/`, `worker/`).
4. Run `pnpm check`. If `src/` changed, also run `pnpm check:ui` and look at the screenshots.
5. Go through the matching list in `checklists.md`.
6. If the change settles a question someone could reopen later, record it in `docs/decisions/`.
   If it changes what a feature does, update its spec in `docs/product/`.
7. Commit, push and open the pull request (`worktree-pr` skill, "Finish"), then give its link.

When a mistake gets through, add the check that would have caught it: a unit test or a UI scenario if
possible, a line in `checklists.md` otherwise.

## Worktree and pull request

The procedure is the `worktree-pr` skill, in `.claude/skills/worktree-pr/SKILL.md`. Claude Code loads it by
itself, or with `/worktree-pr`. Other agents, and people, can read it as a plain document.

Once the pull request is merged, the `worktree-clean` skill removes the worktree and its local branch.

## UI checks

```sh
pnpm exec playwright install chromium   # once
pnpm check:ui                           # every scenario
pnpm check:ui editor                    # those whose name contains "editor"
pnpm dev:fake                           # the same app, to open in a browser
```

- Each scenario leaves a screenshot in `harness/ui/out/` (git-ignored), including when it fails.
- It also leaves the exact card it ends with, in `<scenario>.card.png`.
- An error in the browser console fails the scenario.
- The browser is offline, so fonts are fallbacks and map tiles are missing in the screenshots.
- The app opens signed in, in English. Add `?signed-out` to the URL for the login page.
- `fake-api.ts` is typed after the real client: when `src/lib/api.ts` changes, lint fails until it follows.

### Comparing with `main`

For a change that must not alter the card, such as moving code: run `pnpm check:ui` in a worktree at `main`, then
in the worktree of the change:

```sh
pnpm check:ui --against <main worktree>/harness/ui/out
```

It fails if a card differs by a single pixel. Both runs must be made on the same machine, since fonts vary.

### Not covered

The worker, the Strava sign-in, map tiles, the sound of videos, gestures with two fingers, and the native share
sheet, which is replaced by a fake. Test those with `pnpm dev`, and on a real phone for sign-in, sharing and video.
