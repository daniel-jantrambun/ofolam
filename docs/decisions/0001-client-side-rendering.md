# 0001. Render the card in the browser

- Status: Accepted
- Date: before October 2026 (recorded 2026-12-27)

## Context

A card combines an activity with the user's own photo or video, and is adjusted by dragging elements on a
live preview.

## Decision

The card is drawn on a canvas in the browser (`src/lib/render.ts`), for the preview and for the export.
Videos are also encoded in the browser, with WebCodecs and Mediabunny (`src/lib/video.ts`).

## Consequences

- Photos and videos stay on the device.
- `renderCard` must be deterministic: a box it returns, fed back as a position, redraws the same thing.
- Images drawn on the canvas must be same-origin or sent with CORS headers, or the export is blocked. This
  applies to map tile providers.
- The video background is hidden in browsers without WebCodecs.
