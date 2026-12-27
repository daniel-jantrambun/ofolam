// The editor as a whole: opening, history, saved settings, language, guide.
import assert from "node:assert/strict";
import {
  assertNoHorizontalScroll,
  button,
  changesCard,
  choose,
  DESKTOP,
  dragOnCard,
  openEditor,
  openTab,
  PHONE,
  pixels,
  press,
  reopenEditor,
  type Scenario,
  settle,
} from "../page.ts";

export const editorScenarios: Scenario[] = [
  {
    name: "editor-phone",
    device: PHONE,
    run: async (page) => {
      await openEditor(page);
      await assertNoHorizontalScroll(page);
    },
  },
  {
    name: "editor-multisport",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page, /Triathlon/);
      await openTab(page, "Elements");
      await changesCard(page, "hiding the legs", () => press(page, "Legs"));
      await changesCard(page, "showing the legs", () => press(page, "Legs"));
    },
  },
  {
    // The logo loads after the first drawing: the card must be redrawn with it, or the placeholder
    // text ends up in the shared picture instead of the official logo
    name: "editor-strava-logo",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const first = await pixels(page);
      await reopenEditor(page);
      assert(first === (await pixels(page)), "the card first shown lacks the official Strava logo");
    },
  },
  {
    // One drag is one history entry, and a position fed back to renderCard redraws the same pixels
    name: "editor-drag-undo-redo",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const undo = button(page, "Undo");
      const before = await pixels(page);
      assert(await undo.isDisabled(), "nothing to undo when the editor opens");

      const moved = await changesCard(page, "dragging the route", () =>
        dragOnCard(page, [0.5, 0.4], [0.5, 0.3]),
      );
      await press(page, "Undo");
      assert((await pixels(page)) === before, "undo did not restore the exact card");
      assert(await undo.isDisabled(), "a single drag left several history entries");
      await press(page, "Redo");
      assert((await pixels(page)) === moved, "redo did not restore the exact card");
    },
  },
  {
    name: "editor-undo-keyboard",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const before = await pixels(page);
      await openTab(page, "Elements");
      const hidden = await changesCard(page, "hiding the name", () => press(page, "Activity name"));
      await page.keyboard.press("Control+z");
      await settle(page);
      assert((await pixels(page)) === before, "Ctrl + Z did not restore the exact card");
      await page.keyboard.press("Control+Shift+z");
      await settle(page);
      assert((await pixels(page)) === hidden, "Ctrl + Shift + Z did not redo");
    },
  },
  {
    name: "editor-settings-kept",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await choose(page, "Post 4:5");
      await choose(page, "Night");
      await openTab(page, "Elements");
      await press(page, "Pace");
      await press(page, "Elevation");
      const left = await pixels(page);
      await page.reload();
      await openEditor(page);
      assert((await pixels(page)) === left, "the settings were not found again after a reload");
    },
  },
  {
    name: "editor-language",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await changesCard(page, "switching to French", async () => {
        await button(page, "Settings").click();
        await choose(page, "fr");
      });
      assert(await button(page, "Annuler").isDisabled(), "a change of language can be undone");
    },
  },
  {
    // The guide keeps the elements clear of Instagram's interface; it is not part of the card
    name: "editor-story-guide",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await choose(page, "Story 9:16");
      const guide = page.locator(".border-dashed.border-white\\/80");
      assert(await guide.isVisible(), "the story format does not show the guide");
      await changesCard(page, "the reel guide", () => choose(page, "Reel"));
      await changesCard(page, "no guide", () => choose(page, "Off"));
      assert.equal(await guide.count(), 0, "the guide is still shown");
      await choose(page, "Reel");
    },
  },
];
