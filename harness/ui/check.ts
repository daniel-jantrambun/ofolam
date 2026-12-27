// Drives the real UI in a headless browser, on top of the fake API. Run with `pnpm check:ui`,
// or `pnpm check:ui <text>` for the scenarios whose name contains <text>.
import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { type BrowserContextOptions, chromium, type Page } from "playwright";
import { createServer } from "vite";

const OUT = fileURLToPath(new URL("./out/", import.meta.url));
const DESKTOP: BrowserContextOptions = { viewport: { width: 1200, height: 900 } };
const PHONE: BrowserContextOptions = {
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
};

type Scenario = {
  name: string;
  device: BrowserContextOptions;
  /** Path opened first; the activity list by default. */
  path?: string;
  run: (page: Page) => Promise<void>;
};

// ---------- Helpers ----------

async function openEditor(page: Page, row: RegExp = /Sunday long run/) {
  await page.getByRole("button", { name: row }).first().click();
  await page.getByRole("img", { name: /preview/i }).waitFor();
  await settle(page);
}

/** Leaves the editor and opens the same activity again: by then the Strava logo is loaded. */
async function reopenEditor(page: Page) {
  await page.getByRole("button", { name: "Back to activities" }).first().click();
  await openEditor(page);
}

/** Lets React effects, canvas redraws and the undo history's debounce finish. */
const settle = (page: Page) => page.waitForTimeout(600);

/** Exact pixels of the card. */
const pixels = (page: Page) =>
  page.locator("canvas[role=img]").evaluate((c) => (c as HTMLCanvasElement).toDataURL());

/** Drags on the card, from and to fractions of its size. */
async function dragOnCard(page: Page, from: [number, number], to: [number, number]) {
  const box = await page.locator("canvas[role=img]").boundingBox();
  assert(box, "the card is not visible");
  const at = ([x, y]: [number, number]) => [box.x + box.width * x, box.y + box.height * y] as const;
  await page.mouse.move(...at(from));
  await page.mouse.down();
  await page.mouse.move(...at(to), { steps: 8 });
  await page.mouse.up();
  await settle(page);
}

async function assertNoHorizontalScroll(page: Page) {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  assert.equal(overflow, 0, `the page scrolls sideways by ${overflow}px`);
}

// ---------- Scenarios ----------

const scenarios: Scenario[] = [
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
  {
    name: "faq",
    device: PHONE,
    path: "/#/faq",
    run: async (page) => {
      await page.getByRole("heading", { level: 1 }).waitFor();
      await assertNoHorizontalScroll(page);
    },
  },
  {
    name: "privacy",
    device: PHONE,
    path: "/#/privacy",
    run: async (page) => {
      await page.getByRole("heading", { level: 1 }).waitFor();
      await assertNoHorizontalScroll(page);
    },
  },
  {
    name: "theme",
    device: DESKTOP,
    run: async (page) => {
      await page.getByRole("button", { name: "Settings" }).click();
      await page.getByRole("radio", { name: "Dark" }).click();
      assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), "dark");
    },
  },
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
    run: (page) => openEditor(page, /Triathlon/),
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
      await reopenEditor(page);
      const undo = page.getByRole("button", { name: "Undo", exact: true });
      const redo = page.getByRole("button", { name: "Redo", exact: true });
      const before = await pixels(page);
      assert(await undo.isDisabled(), "nothing to undo when the editor opens");

      await dragOnCard(page, [0.5, 0.4], [0.5, 0.3]);
      const moved = await pixels(page);
      assert(moved !== before, "dragging the route did not change the card");

      await undo.click();
      await settle(page);
      assert((await pixels(page)) === before, "undo did not restore the exact card");
      assert(await undo.isDisabled(), "a single drag left several history entries");

      await redo.click();
      await settle(page);
      assert((await pixels(page)) === moved, "redo did not restore the exact card");
    },
  },
];

// ---------- Runner ----------

const filter = process.argv[2] ?? "";
const selected = scenarios.filter((s) => s.name.includes(filter));
if (selected.length === 0) {
  console.error(`No scenario matches "${filter}". Known: ${scenarios.map((s) => s.name).join(", ")}`);
  process.exit(1);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });

const server = await createServer({
  configFile: fileURLToPath(new URL("./vite.config.ts", import.meta.url)),
  logLevel: "warn",
});
let failures = 0;
try {
  await server.listen();
  const origin = server.resolvedUrls?.local[0];
  assert(origin, "the dev server has no local URL");
  const browser = await chromium.launch();
  try {
    for (const scenario of selected) {
      const context = await browser.newContext({ locale: "en-US", ...scenario.device });
      // Offline on purpose (fonts, map tiles): results must not depend on the network
      await context.route(
        (url) => url.origin !== new URL(origin).origin,
        (route) => route.abort(),
      );
      const page = await context.newPage();
      page.setDefaultTimeout(10_000);
      const errors: string[] = [];
      page.on("pageerror", (e) => errors.push(e.message));
      page.on("console", (m) => {
        if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text());
      });
      try {
        await page.goto(new URL(scenario.path ?? "/", origin).href);
        await scenario.run(page);
        assert.deepEqual(errors, [], "errors in the browser console");
        console.log(`ok    ${scenario.name}`);
      } catch (e) {
        failures++;
        console.error(`FAIL  ${scenario.name}\n${e instanceof Error ? e.message : String(e)}`);
        if (errors.length > 0) console.error(`Browser errors:\n${errors.join("\n")}`);
      }
      await page.screenshot({ path: `${OUT}${scenario.name}.png` }).catch(() => {});
      await context.close();
    }
  } finally {
    await browser.close();
  }
} finally {
  await server.close();
}
console.log(`\n${selected.length - failures}/${selected.length} passed, screenshots in harness/ui/out/`);
process.exit(failures > 0 ? 1 : 0);
