# Interface conventions

Two things are designed here: the app's interface, covered by this page, and the card it produces, covered by
the [card spec](../product/card.md). The app's theme never affects the exported picture.

## Principles

- Phone first. The layout changes at the `lg` width: toolbar and tabs move from the bottom of the screen to
  the top and the side. On a phone, the preview takes at most half the screen so the controls stay visible.
- Light and dark themes, following the device until the user chooses.
- Everything works with a finger, a mouse and a keyboard.

## Colors

- The raw palette and the semantic roles are in `src/lib/colors.ts`, mirrored in `src/index.css`, where the
  dark theme redefines the roles. A new color goes in both files.
- Components use the roles (`bg-primary`, `text-muted`, `border-border`, `bg-surface`...), never a raw value.
- Strava's orange appears only in its official assets. Our own colors stay clearly apart from it.

## Type

- Barlow Condensed (`font-display`) for titles and figures, Barlow (`font-sans`) for the rest.
- `tabular-nums` for figures that line up.

## Shared pieces

They are defined in `src/index.css`. Reuse them before writing new styles.

| Need | Class |
|---|---|
| Main action, one per screen | `btn btn-primary` |
| Other actions | `btn btn-outline`, `btn btn-ghost`, `link` |
| One choice among a few | `seg` with `seg-item` |
| Options to switch on or off | `chip` |
| A color | `swatch` |
| A group of controls | `card`, with `field-label` above each control |
| A state of the page, such as an error | `notice` |
| The result of an action | `toast` |

## Accessibility

- A button with only an icon has an `aria-label` and a `title`.
- State goes through ARIA attributes (`aria-pressed`, `aria-checked`, `aria-expanded`), which also drive the
  styles.
- The focus outline stays visible.

## Text

- Every text comes from the dictionaries, in the five languages. Leave room: labels vary in length.
- Buttons say what happens: "Create video", "Copy".

## Brand files

- `public/`: logo and icons served by the app.
- `public/strava/`: official Strava assets, used unmodified.
- `design/`: working files, not served. The folder is git-ignored: add a new file with `git add -f`.
