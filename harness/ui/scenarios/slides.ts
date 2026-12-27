// Backgrounds: carousel, photos, map, sticker.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import {
  addPhotos,
  button,
  changesCard,
  choose,
  DESKTOP,
  isPressed,
  openEditor,
  picture,
  pixels,
  press,
  type Scenario,
  settle,
  waitForToast,
} from "../page.ts";

const thumb = (page: Page, i: number, total: number) => button(page, `Image ${i} of ${total}`);

async function dragThumb(page: Page, from: number, to: number, total: number) {
  const [a, b] = await Promise.all([from, to].map((i) => thumb(page, i, total).boundingBox()));
  assert(a && b, "the thumbnails are not visible");
  await page.mouse.move(a.x + a.width / 2, a.y + a.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2, { steps: 8 });
  await page.mouse.up();
  await settle(page);
}

export const slideScenarios: Scenario[] = [
  {
    name: "slides-carousel",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const plain = await pixels(page);
      await press(page, "Add a map");
      await choose(page, "Night");
      const night = await pixels(page);
      assert(night !== plain, "the new slide looks like the first one");
      await press(page, "Next image");
      assert((await pixels(page)) === plain, "the arrow did not go back to the first slide");
      // The slide shown stays the one shown, wherever it goes
      await thumb(page, 1, 2).focus();
      await page.keyboard.press("Shift+ArrowRight");
      await settle(page);
      assert(await isPressed(thumb(page, 2, 2)), "Shift + arrow did not move the slide");
      await dragThumb(page, 2, 1, 2);
      assert(await isPressed(thumb(page, 1, 2)), "dragging did not move the slide");
      assert((await pixels(page)) === plain, "reordering changed the slide shown");
      await press(page, "Remove this image");
      assert((await pixels(page)) === night, "the slide left is not the other one");
      assert.equal(await button(page, "Remove this image").count(), 0, "the last slide can be removed");
    },
  },
  {
    name: "slides-photos",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      const first = await picture(page, "a.png", ["#336699", "#cc8844"]);
      const second = await picture(page, "b.png", ["#227744", "#eeeecc"]);
      // The first photo takes the place of the lone plain background
      await changesCard(page, "importing photos", () => addPhotos(page, [first, second]));
      assert(await isPressed(thumb(page, 1, 2)), "the first photo is not the slide shown");
      await changesCard(page, "zooming in the photo", () =>
        page.locator("section input[type=range]").fill("2"),
      );
      await page.locator("input[type=file]:not([multiple])").setInputFiles(second);
      await settle(page);
      assert.equal(await button(page, "Image 1 of 2").count(), 1, "replacing a photo added a slide");
      const broken = { name: "c.png", mimeType: "image/png", buffer: Buffer.from("not a picture") };
      await addPhotos(page, [broken]);
      await waitForToast(page, "This image could not be read.");
      await addPhotos(page, Array(9).fill(first));
      await waitForToast(page, "A carousel holds up to 10 images.");
      assert(await button(page, "+ Add photos").isDisabled(), "photos can be added past the limit");
    },
  },
  {
    // Tiles are missing offline; the framing of the route and the settings remain
    name: "slides-map",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await changesCard(page, "the map", () => choose(page, "Map"));
      await changesCard(page, "the dark map", () => choose(page, "Dark"));
      await page.locator("#map-opacity").fill("0.5");
      await settle(page);
    },
  },
  {
    name: "slides-colors",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await changesCard(page, "the tint", () => page.locator("section .swatch").nth(1).click());
      await changesCard(page, "the sticker", () => choose(page, "Sticker"));
    },
  },
];
