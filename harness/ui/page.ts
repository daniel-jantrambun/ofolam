// What the scenarios share: their type, the devices, and the gestures of a user in the editor.
import assert from "node:assert/strict";
import type { BrowserContext, BrowserContextOptions, Locator, Page } from "playwright";

export const DESKTOP: BrowserContextOptions = { viewport: { width: 1200, height: 900 } };
export const PHONE: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

export type Scenario = {
  name: string;
  device: BrowserContextOptions;
  /** Path opened first; the activity list by default. */
  path?: string;
  /** Runs before the page opens, e.g. to replace a browser function. */
  prepare?: (context: BrowserContext) => Promise<void>;
  run: (page: Page) => Promise<void>;
};

// ---------- Opening ----------

export async function openEditor(page: Page, row: RegExp = /Sunday long run/) {
  await page.getByRole("button", { name: row }).first().click();
  await page.getByRole("img", { name: /preview/i }).waitFor();
  await settle(page);
}

/** Leaves the editor and opens the same activity again: by then the Strava logo is loaded. */
export async function reopenEditor(page: Page) {
  await page.getByRole("button", { name: "Back to activities" }).first().click();
  await openEditor(page);
}

/** Lets React effects, canvas redraws, the undo history and the saved settings (500 ms) finish. */
export const settle = (page: Page) => page.waitForTimeout(700);

// ---------- Controls ----------

/** Visible button with exactly this name. */
export const button = (page: Page, name: string): Locator =>
  page.getByRole("button", { name, exact: true }).first();

export async function press(page: Page, name: string) {
  await button(page, name).click();
  await settle(page);
}

export async function choose(page: Page, option: string) {
  await page.getByRole("radio", { name: option, exact: true }).click();
  await settle(page);
}

export const openTab = (page: Page, tab: "Layout" | "Elements" | "Style") =>
  page.getByRole("navigation").getByRole("button", { name: tab, exact: true }).click();

export const isPressed = async (control: Locator) => (await control.getAttribute("aria-pressed")) === "true";

export const waitForToast = (page: Page, text: string | RegExp) =>
  page.locator(".toast").filter({ hasText: text }).waitFor();

// ---------- Card ----------

const card = (page: Page) => page.locator("canvas[role=img]");

/** Exact pixels of the card, as a PNG data URL. */
export const pixels = (page: Page) => card(page).evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** Runs an action and checks that it changes the card. Returns the new pixels. */
export async function changesCard(page: Page, what: string, action: () => Promise<unknown>) {
  const before = await pixels(page);
  await action();
  await settle(page);
  const after = await pixels(page);
  assert(after !== before, `${what}: the card did not change`);
  return after;
}

/** Drags on the card, from and to fractions of its size. */
export async function dragOnCard(page: Page, from: [number, number], to: [number, number]) {
  const box = await card(page).boundingBox();
  assert(box, "the card is not visible");
  const at = ([x, y]: [number, number]) => [box.x + box.width * x, box.y + box.height * y] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at(to), { steps: 8 });
  await page.mouse.up();
  await settle(page);
}

type Point = { x: number; y: number };
type Frame = Point & { width: number; height: number };

/** Frames of the elements on the card, in the page, deepest first. */
async function frames(page: Page): Promise<Frame[]> {
  const boxes = await Promise.all(
    (await page.getByRole("application").locator("> div").all()).map((d) => d.boundingBox()),
  );
  return boxes.filter((b): b is Frame => b !== null);
}

const center = (f: Frame): Point => ({ x: f.x + f.width / 2, y: f.y + f.height / 2 });

/** Selects one element on the card, found by the title of its settings, and returns its center. */
export async function selectOnCard(page: Page, settings: string): Promise<Point> {
  const title = page.locator("section .field-label").filter({ hasText: settings });
  for (const frame of (await frames(page)).reverse()) {
    const point = center(frame);
    await page.mouse.click(point.x, point.y);
    if (await title.first().isVisible()) return point;
  }
  throw new Error(`No element of the card opens the settings "${settings}"`);
}

/** Selects several elements, with Ctrl + click after the first. Returns where they are. */
export async function selectSeveral(page: Page, settings: string[]) {
  const points: Point[] = [];
  for (const name of settings) points.push(await selectOnCard(page, name));
  await page.mouse.click(points[0].x, points[0].y);
  await page.keyboard.down("Control");
  for (const p of points.slice(1)) await page.mouse.click(p.x, p.y);
  await page.keyboard.up("Control");
  await page.getByText(`${settings.length} elements selected`).waitFor();
  return points;
}

/** Left edge on the page of the frames currently selected. */
export async function selectedFrames(page: Page): Promise<Frame[]> {
  const selected = page.getByRole("application").locator("> div.cursor-move");
  const boxes = await Promise.all((await selected.all()).map((d) => d.boundingBox()));
  return boxes.filter((b): b is Frame => b !== null);
}

// ---------- Layout and files ----------

export async function assertNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  assert.equal(overflow, 0, `the page scrolls sideways by ${overflow}px`);
}

/** A picture to import, drawn on the spot: two bands, so that its framing shows. */
export async function picture(page: Page, name: string, colors: [string, string]) {
  const url = await page.evaluate(([top, bottom]) => {
    const canvas = document.createElement("canvas");
    canvas.width = 600;
    canvas.height = 900;
    const ctx = canvas.getContext("2d")!;
    ctx.fillStyle = top;
    ctx.fillRect(0, 0, 600, 450);
    ctx.fillStyle = bottom;
    ctx.fillRect(0, 450, 600, 450);
    return canvas.toDataURL("image/png");
  }, colors);
  return { name, mimeType: "image/png", buffer: Buffer.from(url.split(",")[1], "base64") };
}

/** Imports pictures as new slides, like "Add photos" does. */
export async function addPhotos(page: Page, files: Awaited<ReturnType<typeof picture>>[]) {
  await page.locator("input[type=file][multiple]").setInputFiles(files);
  await settle(page);
}
