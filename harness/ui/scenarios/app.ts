// Pages around the editor: sign-in, list, texts, theme.
import assert from "node:assert/strict";
import { assertNoHorizontalScroll, DESKTOP, PHONE, type Scenario } from "../page.ts";

const textPage = (name: string): Scenario => ({
  name,
  device: PHONE,
  path: `/#/${name}`,
  run: async (page) => {
    await page.getByRole("heading", { level: 1 }).waitFor();
    await assertNoHorizontalScroll(page);
  },
});

export const appScenarios: Scenario[] = [
  {
    name: "login",
    device: PHONE,
    path: "/?signed-out",
    run: async (page) => {
      await page.getByRole("button", { name: "Connect with Strava" }).waitFor();
      await assertNoHorizontalScroll(page);
    },
  },
  {
    name: "list",
    device: PHONE,
    run: async (page) => {
      await page.getByRole("button", { name: /Sunday long run/ }).waitFor();
      // The five legs of the triathlon are grouped into a single row
      await page.getByRole("button", { name: /Triathlon/ }).waitFor();
      assert.equal(await page.getByRole("button", { name: /Tri bike/ }).count(), 0);
      await assertNoHorizontalScroll(page);
    },
  },
  textPage("faq"),
  textPage("privacy"),
  {
    name: "theme",
    device: DESKTOP,
    run: async (page) => {
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByRole("radio", { name: "Dark" }).click();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
    },
  },
];
