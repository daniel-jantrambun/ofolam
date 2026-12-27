# Card

Decision: [0001](../decisions/0001-client-side-rendering.md). Code: `src/lib/render.ts`,
`src/components/Editor.tsx`, `src/components/CardOverlay.tsx`.

- **Formats**: story 1080×1920, post 1080×1350, square 1080×1080, landscape 1920×1080.
- **Elements**: the route, the title, the sport and date, the stats. Power, cadence, heart rate and calories
  are offered only when the activity has them.
- **Editing**: move, resize and stack the route and every text; change a text's font, color and size; align
  several selected elements; undo and redo. One gesture is one undo step.
- **Hiding the start and end**: a chosen distance is removed at both ends of the route, 200 m by default.
- **Instagram safe zone** (story format only): shows the area that Instagram's story or reel interface leaves
  free, and keeps the automatic placement inside it.
- **Credits**: the official "Powered by Strava" logo and our own credit are always drawn, on top of
  everything. They sit on opposite sides, so that they do not read as a partnership. The user chooses their
  corner and color, but cannot remove them.
- **Memory**: the last settings used apply to the next activity. Positions, photos and videos are not kept.
