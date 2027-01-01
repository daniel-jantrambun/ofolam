// Elements of the card: shown or hidden, selected, styled, aligned.
import assert from "node:assert/strict";
import {
  button,
  changesCard,
  DESKTOP,
  dragOnCard,
  isPressed,
  openEditor,
  openTab,
  pixels,
  press,
  type Scenario,
  selectedFrames,
  selectOnCard,
  selectSeveral,
  waitForToast,
} from "../page.ts";

export const elementScenarios: Scenario[] = [
  {
    name: "elements-shown",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const before = await pixels(page);
      await openTab(page, "Elements");
      for (const name of ["Route", "Activity name", "Sport and date", "Time"]) {
        await changesCard(page, `hiding ${name}`, () => press(page, name));
        assert(!(await isPressed(button(page, name))), `${name} still looks shown`);
        await press(page, name);
      }
      // A stat shown again goes last: put the first order back
      await press(page, "Pace");
      await press(page, "Pace");
      assert((await pixels(page)) === before, "showing everything again did not restore the card");
      await changesCard(page, "the date alone", () => page.getByRole("radio", { name: "Date" }).click());
    },
  },
  {
    name: "elements-title-text",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const before = await pixels(page);
      await selectOnCard(page, "Text · Activity name");
      const text = page.getByLabel("Text", { exact: true });
      await changesCard(page, "a new title", () => text.fill("Harbour loop"));
      // Longer than the card allows: cut, with the reason
      await text.fill("W".repeat(120));
      await waitForToast(page, /Text cut short/);
      assert((await text.inputValue()).length < 120, "the title was not cut");
      await press(page, "Use the Strava name");
      assert((await pixels(page)) === before, "the Strava name did not come back");
      await text.fill("Harbour loop");
    },
  },
  {
    name: "elements-text-style",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const before = await pixels(page);
      await selectOnCard(page, "Text · Distance");
      await changesCard(page, "the font", () => press(page, "Serif"));
      await changesCard(page, "the color", () => page.locator("section .swatch").nth(1).click());
      await changesCard(page, "the size", () => page.locator("#text-size").fill("0.8"));
      const styled = await pixels(page);
      await press(page, "Reset style");
      assert((await pixels(page)) === before, "resetting the style did not restore the card");
      await press(page, "Undo");
      assert((await pixels(page)) === styled, "undo did not bring the style back");
      // Undo clears the selection
      await selectOnCard(page, "Text · Distance");
      await page.locator("#text-size").fill("2");
      await waitForToast(page, /Size limited/);
    },
  },
  {
    name: "elements-align",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await selectSeveral(page, ["Text · Activity name", "Text · Pace"]);
      await changesCard(page, "aligning", () => press(page, "Align right"));
      const [a, b] = await selectedFrames(page);
      assert(Math.abs(a.x + a.width - (b.x + b.width)) < 1, "the right edges are not aligned");
      await changesCard(page, "the shared color", () => page.locator("section .swatch").nth(2).click());
      await changesCard(page, "the shared size", () => page.locator("#multi-size").fill("0.7"));
    },
  },
  {
    name: "elements-route",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const before = await pixels(page);
      await selectOnCard(page, "Route position");
      await changesCard(page, "the route's size", () => page.locator("#route-size").fill("0.4"));
      await changesCard(page, "centering", () => press(page, "Center vertically"));
      await press(page, "Automatic position");
      assert((await pixels(page)) === before, "the automatic position did not restore the card");
      await changesCard(page, "the route's color", () => page.locator("section .swatch").nth(3).click());
      await changesCard(page, "hiding the ends", () =>
        page.locator("section input[max='1000']").fill("1000"),
      );
    },
  },
  {
    name: "elements-mentions",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await selectOnCard(page, "“Made with ofolam.com” color");
      await changesCard(page, "the credit's color", () => page.locator("section .swatch").nth(1).click());
      await selectOnCard(page, "“Powered by Strava” position");
      await changesCard(page, "the logo's color", () => page.getByRole("radio", { name: "Orange" }).click());
      await changesCard(page, "the logo's corner", () => press(page, "Bottom right"));
      // Texts make room for the logo, except those placed by hand
      await dragOnCard(page, [0.27, 0.11], [0.27, 0.05]);
      await selectOnCard(page, "“Powered by Strava” position");
      await press(page, "Top left");
      await waitForToast(page, /Another element is in the way/);
    },
  },
];
