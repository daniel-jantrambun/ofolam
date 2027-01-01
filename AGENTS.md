# AGENTS.md

Guidance for agents when working in this repository.

## Context

Ofolam is a PWA that turns a Strava activity into a shareable visual (story, post, sticker).
Single package, no monorepo. See `README.md` for setup, deployment and how the app works.

- **Frontend** (`src/`): Vite + React 19 + Tailwind v4. Rendering is 100% client-side on a canvas
  (`src/lib/render.ts`); the editor UI lives in `src/components/`.
- **API** (`worker/`): Cloudflare Worker with Hono. OAuth with Strava, token refresh, Strava proxy,
  KV cache. Runs inside the Vite dev server through `@cloudflare/vite-plugin`.
- **Storage**: D1 (tokens, sessions, OAuth states), KV (cache of Strava responses). Athletes are keyed by
  an HMAC of their provider id (`athleteKey` in `worker/crypto.ts`); the raw id is never stored.
- **i18n**: `src/i18n/` (English, French, Spanish, Italian, German). Every user-facing string goes through the dictionaries;
  the others are typed against `en.ts`, so a missing key fails the build.

Before a change, read what applies:

- `harness/README.md`: how to work here, which checks to run for which change.
- `docs/architecture.md`: where things live and the rules that hold across files.
- `docs/product/`: what each feature does. Update the spec in the same pull request as the behaviour.
- `docs/design/`: interface conventions.
- `docs/decisions/`: why things are the way they are. Do not undo a decision without recording a new one.
- `docs/plans/`: a task in several steps starts with a plan there, approved before the first step.

## Commands

```bash
# Package manager: pnpm (not npm/npx). Use `pnpm wrangler …` instead of `npx wrangler …`.
pnpm install               # Install dependencies
pnpm dev                   # Dev server (frontend + worker) on http://localhost:5175
pnpm build                 # Typecheck (tsc -b) + Vite build
pnpm lint                  # Biome (format + lint) + typecheck
pnpm test                  # Unit tests (vitest, node environment, src/ and worker/)
pnpm worktree <branch>     # Create the worktree of a change, in .worktrees/
pnpm worktree:clean        # List merged worktrees; with <branch>, remove them
pnpm check                 # Lint + function size + unit tests + build, same as the CI
pnpm check:functions       # Refuse functions too long or too complex; --tighten updates the baseline
pnpm check:ui [name]       # Drive the real UI in a headless browser, on a fake API
                           # --against <folder>: also compare the cards with another run
pnpm dev:fake              # Same UI and fake API, to open in a browser (http://localhost:5311)
pnpm format                # Apply Biome formatting
pnpm run deploy            # Build + wrangler deploy (`pnpm deploy` alone is a pnpm built-in)

# Database (D1, Wrangler migrations)
pnpm db:migrate <name>     # Create migrations/000N_<name>.sql
pnpm db:migrate:local      # Apply pending migrations locally
pnpm db:migrate:remote     # Apply pending migrations in production
```

Use `pnpm lint` and `pnpm build` rather than calling biome, tsc or vite directly.
Unit tests cover pure logic in `src/lib/` and `worker/` (see `src/lib/tiles.test.ts`); the UI is covered by
the scenarios of `harness/ui/scenarios/`.

## Configuration

- `wrangler.jsonc`: worker config, D1 and KV bindings, public vars (`STRAVA_CLIENT_ID`).
- `.dev.vars` (git-ignored): worker secrets for local dev (`STRAVA_CLIENT_SECRET`, `TOKEN_KEY`,
  `ATHLETE_ID_KEY`).
  In production they are set with `pnpm wrangler secret put`.
- `.env` (git-ignored): `VITE_*` variables bundled into the client (map tiles, coffee link).
  Never put a secret there. Declare new ones in `.env.example` and `src/vite-env.d.ts`.

## Formatting & Linting

Biome (`biome.json`): 2-space indent, 110 char line width, double quotes, imports organized automatically.
Buttons need an explicit `type`. Run `pnpm lint` before finishing.

## Code style

- A function has at most 50 lines and a cognitive complexity of 15 (`pnpm check:functions`). Split it rather
  than touch the baseline; see `harness/rules/function-size/README.md`.
- Strict TypeScript. Never use `any` or disable strict mode; use `unknown` + type guards, or better,
  proper types.
- All code comments in English, regardless of the language used in chat.
- Colors: raw palette and semantic roles are declared once in `src/lib/colors.ts` and mirrored in
  `src/index.css` (`@theme`, with dark overrides). Use semantic utilities (`bg-primary`, `text-muted`,
  `border-border`, `bg-surface`…) and the shared component classes (`btn`, `chip`, `seg`, `card`…),
  not hard-coded colors.
- Canvas rendering must stay deterministic: any box reported by `renderCard` must redraw the
  element exactly where it is when fed back as its position (the editor relies on it for dragging).

## Changes workflow

Every change goes through its own worktree and a pull request, without waiting to be asked. Follow the
`worktree-pr` skill (`.claude/skills/worktree-pr/SKILL.md`):

1. Before the first edit, run `pnpm worktree <branch>` and work only in the folder it prints
   (`.worktrees/<branch>`). Never edit files in the main checkout.
2. When the change is done and checked, commit, push the branch and open a pull request towards `main`.
3. Never merge it and never push to `main`: that deploys to production.

Before the pull request, `pnpm check` must pass, and `pnpm check:ui` too when `src/` changed. Then go through
the matching list in `harness/checklists.md`. Details in `harness/README.md`.
