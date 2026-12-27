# Harness

What surrounds an agent (or a person) working on Ofolam: how to proceed, and how to prove a change works.
`AGENTS.md` is the entry point; knowledge about the project itself is in `docs/`.

| File | Purpose |
|---|---|
| `checklists.md` | What to verify, by kind of change |
| `ui/check.ts` | UI scenarios, run by `pnpm check:ui` |
| `ui/fake-api.ts` | Replaces `src/lib/api.ts`: no Strava account, no worker |
| `ui/vite.config.ts` | Serves the real app with the fake API |

## Working on a change

1. Read `docs/architecture.md` and the decisions that touch the area.
2. Make the change, with a unit test when it is pure logic (`src/lib/`, `worker/`).
3. Run `pnpm check`. If `src/` changed, also run `pnpm check:ui` and look at the screenshots.
4. Go through the matching list in `checklists.md`.
5. If the change settles a question someone could reopen later, record it in `docs/decisions/`.

When a mistake gets through, add the check that would have caught it: a unit test or a UI scenario if
possible, a line in `checklists.md` otherwise.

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
