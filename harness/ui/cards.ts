// The exact card each scenario ends with, saved to compare two branches on the same machine.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Page } from "playwright";
import { pixels, settle } from "./page.ts";

const SUFFIX = ".card.png";

/** Saves the card shown, if there is one. */
export async function saveCard(page: Page, folder: string, name: string) {
  if ((await page.locator("canvas[role=img]").count()) === 0) return;
  // The scenario may end on a message shown before the card is drawn again
  await settle(page);
  const png = (await pixels(page)).split(",")[1];
  await writeFile(join(folder, name + SUFFIX), Buffer.from(png, "base64"));
}

/** Cards of `folder` that differ from those of `reference`, or are missing on one side. */
export async function differentCards(folder: string, reference: string, names: string[]) {
  const wanted = new Set(names.map((n) => n + SUFFIX));
  const cards = async (dir: string) => (await readdir(dir)).filter((f) => wanted.has(f));
  const files = new Set([...(await cards(folder)), ...(await cards(reference))]);
  const read = (dir: string, file: string) => readFile(join(dir, file)).catch(() => null);
  const different: string[] = [];
  for (const file of files) {
    const [a, b] = await Promise.all([read(folder, file), read(reference, file)]);
    if (!a || !b || !a.equals(b)) different.push(file);
  }
  return { compared: files.size, different };
}
