// Share, copy, download. The functions of the browser that leave the page are replaced by fakes.
import assert from "node:assert/strict";
import type { BrowserContext, Page } from "playwright";
import { button, choose, DESKTOP, openEditor, press, type Scenario, settle, waitForToast } from "../page.ts";

type Sent = { files: { name: string; type: string; size: number }[]; insideTap: boolean };
type FakeWindow = Window & { sent: Sent[]; copied: { type: string; size: number }[] };

/**
 * Records what is shared. `insideTap` tells whether the call came before the click event was over:
 * Safari refuses to share once the app has waited for anything.
 */
const fakeShare = (context: BrowserContext) =>
  context.addInitScript(() => {
    const w = window as unknown as FakeWindow;
    w.sent = [];
    let insideTap = false;
    const setTap = (value: boolean) => () => {
      insideTap = value;
    };
    window.addEventListener("click", setTap(true), true);
    window.addEventListener("click", setTap(false));
    navigator.canShare = () => true;
    navigator.share = async (data) => {
      const files = (data?.files ?? []).map(({ name, type, size }) => ({ name, type, size }));
      w.sent.push({ files, insideTap });
    };
  });

const fakeClipboard = (context: BrowserContext) =>
  context.addInitScript(() => {
    const w = window as unknown as FakeWindow;
    w.copied = [];
    const write = async (items: ClipboardItem[]) => {
      const { type, size } = await items[0].getType("image/png");
      w.copied.push({ type, size });
    };
    Object.defineProperty(navigator, "clipboard", { value: { write } });
  });

const names = async (page: Page, count: number, action: () => Promise<unknown>) => {
  const found: string[] = [];
  page.on("download", (d) => found.push(d.suggestedFilename()));
  await action();
  await page.waitForTimeout(400 * count);
  return found;
};

async function checkShared(page: Page, expected: string[]) {
  const [sent, ...more] = await page.evaluate(() => (window as unknown as FakeWindow).sent.splice(0));
  assert(sent && more.length === 0, "nothing was shared, or several times");
  assert.deepEqual(
    sent.files.map((f) => f.name),
    expected,
  );
  assert(
    sent.files.every((f) => f.type === "image/png" && f.size > 1000),
    "a shared picture is empty",
  );
  assert(sent.insideTap, "sharing waited for something after the tap: Safari would refuse it");
}

export const sharingScenarios: Scenario[] = [
  {
    name: "sharing-native",
    device: DESKTOP,
    prepare: fakeShare,
    run: async (page) => {
      await openEditor(page);
      await press(page, "Share");
      await checkShared(page, ["ofolam-1.png"]);
      await press(page, "Add a map");
      await choose(page, "Night");
      // The pictures of a carousel are prepared shortly after the last edit
      await settle(page);
      await press(page, "Share 2 images");
      await checkShared(page, ["ofolam-1-1.png", "ofolam-1-2.png"]);
    },
  },
  {
    name: "sharing-copy",
    device: DESKTOP,
    prepare: fakeClipboard,
    run: async (page) => {
      await openEditor(page);
      await press(page, "Copy");
      await waitForToast(page, /Sticker copied/);
      const copied = await page.evaluate(() => (window as unknown as FakeWindow).copied);
      assert(copied.length === 1 && copied[0].size > 1000, "no picture in the clipboard");
    },
  },
  {
    name: "sharing-download",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await button(page, "Settings").click();
      assert.deepEqual(await names(page, 1, () => press(page, "Download")), ["ofolam-1.png"]);
      await press(page, "Add a map");
      const both = await names(page, 2, () => press(page, "Download 2 images"));
      assert.deepEqual(both, ["ofolam-1-1.png", "ofolam-1-2.png"]);
    },
  },
];
