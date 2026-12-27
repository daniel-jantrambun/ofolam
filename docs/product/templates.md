# Templates

Code: `src/lib/templates.ts`, `src/components/TemplateStrip.tsx`, `/api/templates` in `worker/index.ts`.

- A template is a layout: which elements are shown, where, and in which style.
- Applying one never changes the format, the background, the photo's framing or a custom title.
- The first tab of the editor starts with a strip of live thumbnails: the current activity drawn with each
  template. It holds the base layouts and the personal templates.
- "More" opens variations of the base layouts: route color picked up by the stats, text sizes, fonts.
- Built-in templates ship with the app. Personal ones are stored in D1 per athlete, 20 at most, and cached on
  the device. They are deleted with the athlete's record.
