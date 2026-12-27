import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

/** Minimal stand-in for HTMLImageElement: tests trigger the load by hand. */
class FakeImage {
  static instances: FakeImage[] = [];
  onload: (() => void) | null = null;
  onerror: (() => void) | null = null;
  src = "";
  constructor() {
    FakeImage.instances.push(this);
  }
}

describe("getBrandLogo", () => {
  beforeEach(() => {
    FakeImage.instances = [];
    vi.resetModules(); // the logo cache is module-level state: start each test clean
    vi.stubGlobal("Image", FakeImage);
    vi.stubGlobal("HTMLImageElement", FakeImage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("notifies every caller waiting for the logo, even when the first one gave no callback", async () => {
    const { getBrandLogo } = await import("./brand");
    const card = vi.fn();
    const other = vi.fn();
    expect(getBrandLogo("black")).toBeNull(); // a template thumbnail
    expect(getBrandLogo("black", card)).toBeNull();
    expect(getBrandLogo("black", other)).toBeNull();
    expect(FakeImage.instances).toHaveLength(1);

    FakeImage.instances[0].onload?.();

    expect(card).toHaveBeenCalledTimes(1);
    expect(other).toHaveBeenCalledTimes(1);
    expect(getBrandLogo("black")).toBe(FakeImage.instances[0]);
  });

  it("only notifies the callers of the logo that arrived", async () => {
    const { getBrandLogo } = await import("./brand");
    const black = vi.fn();
    const white = vi.fn();
    getBrandLogo("black", black);
    getBrandLogo("white", white);

    FakeImage.instances[1].onload?.();

    expect(white).toHaveBeenCalledTimes(1);
    expect(black).not.toHaveBeenCalled();
  });
});
