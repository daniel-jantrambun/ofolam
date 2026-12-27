// Drives the real UI in a headless browser, on top of the fake API. Run with `pnpm check:ui`,
// or `pnpm check:ui <text>` for the scenarios whose name contains <text>.
// `--against <folder>` also compares the final cards with those of another run.
import assert from "node:assert/strict";
import { mkdir, rm } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";
import { type Browser, chromium, type Page } from "playwright";
import { createServer } from "vite";
import { differentCards, saveCard } from "./cards.ts";
import type { Scenario } from "./page.ts";
import { appScenarios } from "./scenarios/app.ts";
import { editorScenarios } from "./scenarios/editor.ts";
import { elementScenarios } from "./scenarios/elements.ts";
import { sharingScenarios } from "./scenarios/sharing.ts";
import { slideScenarios } from "./scenarios/slides.ts";
import { templateScenarios } from "./scenarios/templates.ts";
import { videoScenarios } from "./scenarios/video.ts";

const OUT = fileURLToPath(new URL("./out/", import.meta.url));

const scenarios: Scenario[] = [
  ...appScenarios,
  ...editorScenarios,
  ...elementScenarios,
  ...slideScenarios,
  ...templateScenarios,
  ...sharingScenarios,
  ...videoScenarios,
];

/** Context without network (fonts, map tiles): results must not depend on it. */
async function openContext(browser: Browser, scenario: Scenario, origin: string) {
  const context = await browser.newContext({ locale: "en-US", ...scenario.device });
  await context.route(
    (url) => url.origin !== new URL(origin).origin,
    (route) => route.abort(),
  );
  await scenario.prepare?.(context);
  return context;
}

function collectErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error" && !m.text().startsWith("Failed to load resource")) errors.push(m.text());
  });
  return errors;
}

/** Runs one scenario; true when it passes. */
async function play(browser: Browser, scenario: Scenario, origin: string): Promise<boolean> {
  const context = await openContext(browser, scenario, origin);
  const page = await context.newPage();
  page.setDefaultTimeout(10_000);
  const errors = collectErrors(page);
  let passed = true;
  try {
    await page.goto(new URL(scenario.path ?? "/", origin).href);
    await scenario.run(page);
    await saveCard(page, OUT, scenario.name);
    assert.deepEqual(errors, [], "errors in the browser console");
    console.log(`ok    ${scenario.name}`);
  } catch (e) {
    passed = false;
    console.error(`FAIL  ${scenario.name}\n${e instanceof Error ? e.message : String(e)}`);
    if (errors.length > 0) console.error(`Browser errors:\n${errors.join("\n")}`);
  }
  await page.screenshot({ path: `${OUT}${scenario.name}.png` }).catch(() => {});
  await context.close();
  return passed;
}

/** Plays the scenarios one after the other; returns how many failed. */
async function playAll(selected: Scenario[]): Promise<number> {
  const server = await createServer({
    configFile: fileURLToPath(new URL("./vite.config.ts", import.meta.url)),
    logLevel: "warn",
  });
  try {
    await server.listen();
    const origin = server.resolvedUrls?.local[0];
    assert(origin, "the dev server has no local URL");
    const browser = await chromium.launch();
    let failures = 0;
    try {
      for (const scenario of selected) if (!(await play(browser, scenario, origin))) failures++;
    } finally {
      await browser.close();
    }
    return failures;
  } finally {
    await server.close();
  }
}

/** Compares the cards with those of another run; returns how many differ. */
async function compareWith(reference: string, selected: Scenario[]): Promise<number> {
  const names = selected.map((s) => s.name);
  const { compared, different } = await differentCards(OUT, reference, names);
  console.log(`${compared - different.length}/${compared} cards identical to ${reference}`);
  for (const file of different) console.error(`DIFFERENT  ${file}`);
  return compared === 0 ? 1 : different.length;
}

const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: { against: { type: "string" } },
});
const filter = positionals[0] ?? "";
const reference = values.against ? resolve(values.against) : null;
const selected = scenarios.filter((s) => s.name.includes(filter));
if (selected.length === 0) {
  console.error(`No scenario matches "${filter}". Known: ${scenarios.map((s) => s.name).join(", ")}`);
  process.exit(1);
}
if (reference === resolve(OUT)) {
  console.error("--against needs the folder of another run: this one is emptied first.");
  process.exit(1);
}

await rm(OUT, { recursive: true, force: true });
await mkdir(OUT, { recursive: true });
const failures = await playAll(selected);
console.log(`\n${selected.length - failures}/${selected.length} passed, screenshots in harness/ui/out/`);
const differences = reference ? await compareWith(reference, selected) : 0;
process.exit(failures + differences > 0 ? 1 : 0);
