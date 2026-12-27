# Architecture

What each feature does is in [product/](product/README.md); sign-in, tokens, caches and languages are explained
in the [README](../README.md#how-it-works). This page is the map.

## Overview

```
Browser (PWA, src/)                          Cloudflare Worker (worker/)
  App.tsx: login, list, editor                 index.ts: /api routes
  lib/api.ts + lib/cache.ts  -- /api/* -->       tokens.ts, crypto.ts --> D1 (athletes, sessions, templates)
  lib/render.ts --> canvas                       cache.ts ------------> KV (Strava responses)
       |                                         providers/ ----------> Strava API
       +--> share, copy, download                cleanup.ts: nightly cron
```

## Where to look

| To change | Start with |
|---|---|
| What is drawn on the card | `src/lib/render.ts` |
| Placement, overlaps, alignment | `src/lib/layout.ts`, `src/lib/fit.ts` |
| Editor state, undo, saved settings | `src/components/Editor.tsx` |
| Selecting and dragging on the preview | `src/components/CardOverlay.tsx` |
| Templates | `src/lib/templates.ts`, `/templates` routes in `worker/index.ts` |
| Map background | `src/lib/tiles.ts`, `src/lib/polyline.ts` |
| Video background and export | `src/lib/video.ts` |
| Grouping of multisport events | `src/lib/multisport.ts` |
| Sign-in and sessions | `src/lib/api.ts`, `worker/index.ts` |
| Strava calls | `worker/providers/strava.ts` |
| Data retention | `worker/cleanup.ts` |

## Rules that hold across files

- **The picture is made in the browser.** Photos and videos never reach the worker.
- **`renderCard` is deterministic.** The boxes it returns are what the editor drags and feeds back.
- **The provider's athlete id stops at the OAuth callback.** Everything after uses `athleteKey`.
- **`Activity` is declared twice**, in `src/lib/api.ts` and `worker/providers/types.ts`. Change both.
- **The worker returns error codes**, never sentences. The PWA translates them.
- **Colors are declared twice**, in `src/lib/colors.ts` and `src/index.css`. Change both.
- **`TOKEN_KEY` and `ATHLETE_ID_KEY` never change** once in production: stored tokens and athletes depend
  on them.
