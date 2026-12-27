import assert from "node:assert/strict";
import {
  button,
  changesCard,
  DESKTOP,
  openEditor,
  pixels,
  press,
  type Scenario,
  waitForToast,
} from "../page.ts";

export const templateScenarios: Scenario[] = [
  {
    name: "templates-built-in",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await changesCard(page, "a template", () => press(page, "Stats on the right"));
      await button(page, "More").click();
      const dialog = page.getByRole("dialog");
      await changesCard(page, "an extra template", () => dialog.getByTitle("Classic · Trail").click());
      assert.equal(await dialog.count(), 0, "the dialog stays open after a choice");
    },
  },
  {
    name: "templates-personal",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await press(page, "Stats on the left");
      const saved = await pixels(page);
      await button(page, "Save the current look as a template").click();
      await page.getByPlaceholder("Template name").fill("My look");
      await button(page, "Save").click();
      await waitForToast(page, "Template saved.");
      await changesCard(page, "another template", () => press(page, "Minimal"));
      await press(page, "My look");
      assert((await pixels(page)) === saved, "the personal template does not give the saved card");
      await press(page, "Delete this template");
      assert.equal(await button(page, "My look").count(), 0, "the template is still there");
    },
  },
];
