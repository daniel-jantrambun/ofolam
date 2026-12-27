// Video background, up to the encoded file.
import assert from "node:assert/strict";
import type { Page } from "playwright";
import { button, choose, DESKTOP, openEditor, press, type Scenario, waitForToast } from "../page.ts";

/**
 * A silent two-second clip, encoded in another page with the library the app uses: loading it twice in
 * the same page logs an error.
 */
async function clip(app: Page) {
  const page = await app.context().newPage();
  await page.goto(new URL("/", app.url()).href);
  const base64 = await page.evaluate(async () => {
    const path = "/@id/mediabunny"; // served by Vite; a variable, so that TypeScript does not resolve it
    const lib = (await import(path)) as typeof import("mediabunny");
    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 360;
    const ctx = canvas.getContext("2d")!;
    const target = new lib.BufferTarget();
    const output = new lib.Output({ format: new lib.Mp4OutputFormat(), target });
    const source = new lib.CanvasSource(canvas, { codec: "avc", bitrate: 500_000 });
    output.addVideoTrack(source);
    await output.start();
    for (let i = 0; i < 20; i++) {
      ctx.fillStyle = `hsl(${i * 18} 60% 40%)`;
      ctx.fillRect(0, 0, 640, 360);
      await source.add(i / 10, 1 / 10);
    }
    await output.finalize();
    return btoa(Array.from(new Uint8Array(target.buffer!), (b) => String.fromCharCode(b)).join(""));
  });
  await page.close();
  return { name: "clip.mp4", mimeType: "video/mp4", buffer: Buffer.from(base64, "base64") };
}

export const videoScenarios: Scenario[] = [
  {
    name: "video-export",
    device: DESKTOP,
    run: async (page) => {
      await openEditor(page);
      await choose(page, "Video");
      await page.locator("input[type=file][accept='video/*']").setInputFiles(await clip(page));
      await page.getByText("This video has no sound.").waitFor();
      await button(page, "Create video").click();
      await waitForToast(page, /Video ready/);
      const download = page.waitForEvent("download");
      await button(page, "Download").click();
      assert.equal((await download).suggestedFilename(), "ofolam-1.mp4");
      // Any edit makes the finished file stale
      await press(page, "Minimal");
      await button(page, "Create video").waitFor();
    },
  },
];
