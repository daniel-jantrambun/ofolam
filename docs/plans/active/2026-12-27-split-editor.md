# Split `Editor`

- **Status**: active
- **Request**: split the `Editor` component, which the function size rule keeps from growing.
- **References**: decision [0007](../../decisions/0007-function-size.md) and its
  [rule](../../../harness/rules/function-size/README.md), [card](../../product/card.md),
  [backgrounds](../../product/backgrounds.md), [templates](../../product/templates.md),
  [sharing](../../product/sharing.md), [interface conventions](../../design/README.md).

## Goal

`src/components/Editor.tsx` has 2,234 lines. Its `Editor` function has 1,674 of them, for a cognitive complexity
of 115: about 420 lines of state and effects, 500 of handlers, and 750 of JSX.

Once done, `Editor` only assembles hooks and panels, no function that came out of it is over the limits, and its
seven entries (`Editor`, five functions nested in it, and `EditorNav`) have left the function size baseline.

Users see no difference, apart from the two bugs below being fixed.

Left out on purpose: `renderCard`, `CardOverlay` and the other functions of the baseline, any new feature, any
change of look, and any new dependency.

### Target

| Where | What |
|---|---|
| `src/lib/` | Logic without React, unit tested: saved settings, history, slides, alignment, text fitting |
| `src/components/editor/` | The hooks, one per subject, and the panels, one per tab and per selected element |
| `src/components/Editor.tsx` | Calls the hooks, places the toolbar, the preview and the current tab |

- State stays in React hooks, and each panel receives what it needs through props. No context, no store: the
  tree is only two or three levels deep.
- `CardOptions` stays a single object with a single setter. Undo, saved settings and rendering all rely on it.

### Bugs found while preparing this plan

Both were reproduced in the real app, in a headless browser.

1. **Undo is available on a card nobody touched**, when the editor opens in story format with a guide shown (the
   default guide). The guide's margins are copied into `opts` by an effect after the first render, and the history
   takes that for an edit.
2. **The toolbar is recreated each time the editor renders**, because `Navbar`, `UndoRedo` and `ShareButton` are
   components declared inside `Editor`. The settings menu closes by itself when a message disappears, and the
   keyboard focus is lost after pressing Undo.

## To confirm

Nothing left. Settled on 2026-12-27:

1. The two bugs are fixed as part of this plan. The first has its own step (2), so that a change of behaviour is
   never mixed with a move of code. The second goes away by itself in step 5.
2. Large new editor features wait until the plan is done, since each would conflict with the step in progress. An
   urgent fix can go in between two steps.

## Steps

One pull request each, in this order. Each one leaves the app working, runs `pnpm check:functions --tighten`, and
adds nothing to the baseline: a function that is moved is split at the same time.

- [x] 1. **Safety net.** Add UI scenarios for what `pnpm check:ui` does not cover yet: elements shown and hidden,
  title and text style, multiple selection and alignment, slides added, reordered and removed, photo import,
  personal template saved, applied and deleted, settings found again on the next opening, story guide, undo with
  the keyboard, language change, share, copy and download with the browser functions replaced by fakes. Also save
  the exact card of each scenario in `harness/ui/out/`, to compare two branches on the same machine.
  *Finished when* the scenarios pass on the current `Editor`, and two runs in a row give identical cards.
- [ ] 2. **Undo bug.** Work out the guide's margins from the format and the guide when drawing, instead of storing
  them through an effect. *Finished when* a new scenario opens the editor in story format and finds Undo disabled;
  it fails before the fix.
- [ ] 3. **Logic of the settings.** Move to `src/lib/`, with unit tests: `loadPrefs` and `savePrefs`, including the
  formats of earlier versions, the undo history, and the operations on slides. *Finished when* `Editor` only calls
  them.
- [ ] 4. **Logic of the placement.** Same for `alignSelection`, `onOverlayChange`, `applyTextStyles`, `setTitleText`
  and `pickBrandCorner`. The measurement of the card is passed as a parameter, so the tests need no canvas.
  *Finished when* the entries of `applyTextStyles`, `alignSelection` and `onOverlayChange` have left the baseline.
- [ ] 5. **Small components.** Create `src/components/editor/` with the toolbar, undo and redo, the share button,
  `EditorNav`, and the fields at the bottom of the file (`Field`, `Segmented`, `Pill`, `RouteTrim`...).
  *Finished when* a scenario checks that the settings menu stays open when a message disappears, and that the focus
  stays on Undo.
- [ ] 6. **State hooks.** Options with their history and saved settings, activity loading, personal templates,
  guide, selection with its tab, messages. *Finished when* `Editor` holds no effect for these subjects.
- [ ] 7. **Media and export hooks.** Drawing of the card, photos and clips, video preview, video export, sharing.
  The riskiest step for sharing: the picture is still prepared before the tap. *Finished when* `onPickPhoto` has
  left the baseline, and sharing and video export have been tried on an iPhone.
- [ ] 8. **"Elements" and "Style" tabs.** One component per tab, and one per kind of selection: several elements,
  text, credit, logo, route.
- [ ] 9. **"Layout" tab.** Templates, background with one component per kind of slide, video, format and guide.
- [ ] 10. **Preview and assembly.** The preview with its video, guide, progress and slide arrows, then `Editor`
  itself down to 50 lines. Update `docs/architecture.md` and the code paths in `docs/product/`, and move this plan
  to `done/`.

Steps 8 and 9 do not depend on each other. All the others follow the previous one.

## Done when

- [ ] `harness/rules/function-size/baseline.json` has no entry left for `Editor.tsx`, and none under
  `src/components/editor/`.
- [ ] From step 3 on, the cards of all the scenarios are identical, pixel for pixel, between `main` and the branch
  (`pnpm check:ui --against`, see `harness/README.md`).
- [ ] Settings saved by the version before step 3 are still read.
- [ ] On an iPhone and on an Android phone: share a picture, share a carousel, create and share a video, drag an
  element.

## Risks

- **Each merge goes to production.** Hence small steps. To go back, revert the pull request: there is no database
  or worker change, and the format of the saved settings must not change.
- **Sharing on Safari** fails if anything is awaited between the tap and `navigator.share`. The headless browser
  cannot show Safari's refusal. The `sharing-native` scenario checks that the call comes before the click event is
  over, but only a real iPhone settles it (step 7).
- **Order of the effects.** The history, the saved settings, the drawing and the dropping of an outdated video all
  react to `opts`. Moved into hooks, they must keep their order and dependencies.
- **Slower dragging**, if a hook returns new functions or objects that trigger effects again. To try on a phone at
  steps 6 and 7.
- **Video with sound, and gestures on a touch screen** (pinch, long press), have no automated check. To try by hand
  at steps 7 and 10.

## Notes

- 2026-12-27: also seen when reading the code, not reproduced. Undoing a change of guide would restore the margins
  but not the guide shown. Step 2 should cover it.
- 2026-12-27, step 1: 20 scenarios added, 29 in all, in about two minutes. Video export does run in the headless
  browser, so it has its scenario, with a clip without sound.
- 2026-12-27, step 1: the scenarios were tried against deliberate faults in `Editor`: a wait before sharing, a
  stale video kept, a lost setting, a wrong alignment, an undoable change of language, a wrong size limit. All were
  caught, the last one by the comparison of cards alone.
- 2026-12-27, step 1: another existing bug, seen in a scenario. Moving the logo to a top corner shifts the texts
  placed automatically, which can then overlap a text placed by hand: `pickBrandCorner` only looks for overlaps with
  the logo and the credit. Not fixed; to decide before step 4, which moves this function.
