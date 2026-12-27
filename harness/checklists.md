# Checklists

`pnpm check` and `pnpm check:ui` come first. These lists hold what they do not catch.

## User-facing text

- The key exists in the five dictionaries (`src/i18n/`), actually translated.
- A fact stated in the FAQ (`src/faq/`, five languages) still agrees with the privacy policy
  (`src/legal/`, English and French).

## Card rendering (`src/lib/render.ts`)

- Every box returned by `renderCard`, fed back as a position, redraws the element at the same place.
- Checked in the four formats, on a light and a dark background, and with a multisport event.
- An image that loads late triggers a new drawing of the card.
- The Strava logo is the official file, unmodified.

## Editor and components

- Looked at on a phone and a desktop width, in light and dark themes.
- Colors come from the semantic utilities, not hard-coded values.
- One gesture gives one undo step.
- Sharing still runs directly inside the click handler, with no `await` before `navigator.share`.

## Worker and database

- No provider athlete id is stored in D1 or KV, only `athleteKey`.
- A new table keyed by athlete is emptied by both `forgetAthlete` and `cleanup` (`worker/cleanup.ts`).
- The schema changes through a new migration. An applied migration is never edited.
- A new error code is translated in the five dictionaries.
- New personal data is reflected in the privacy policy and the FAQ.

## Configuration

- A new `VITE_*` variable is in `.env.example`, `src/vite-env.d.ts` and `.github/workflows/deploy.yml`
  (both build steps). It is public: never a secret.
- A new worker secret is in `.dev.vars.example`, `worker/env.ts` and the README, and is set in production
  before the deployment that needs it.
