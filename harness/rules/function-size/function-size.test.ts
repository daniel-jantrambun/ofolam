import { describe, expect, it } from "vitest";
import { compare, grown, tighten } from "./baseline";
import { measureSource } from "./measure";

const m = (lines: number, complexity = 0) => ({ lines, complexity });

describe("measureSource", () => {
  it("counts every line, JSX and blank lines included", () => {
    const source = "export default function Page() {\n  return (\n    <p>\n\n    </p>\n  );\n}\n";
    expect(measureSource("a.tsx", source, [])).toEqual({ Page: m(7) });
  });

  it("names functions after what holds them", () => {
    const source = [
      "class Box { constructor() {} get() {} }",
      "const Page = () => { const save = async () => {}; useEffect(() => {}); };",
      "const cached = useCallback(() => {}, []);",
    ].join("\n");
    expect(Object.keys(measureSource("a.ts", source, []))).toEqual([
      "Box.constructor",
      "Box.get",
      "Page",
      "Page.save",
      "Page.useEffect()",
      "cached",
    ]);
  });

  it("gives a complexity to the innermost function", () => {
    const source = "function outer() {\n  const inner = () => {};\n}\n";
    const measures = measureSource("a.ts", source, [
      { line: 1, column: 10, value: 20 },
      { line: 2, column: 20, value: 16 },
    ]);
    expect(measures).toEqual({ outer: m(3, 20), "outer.inner": m(1, 16) });
  });
});

describe("compare", () => {
  it("accepts a function at the limits and refuses one above", () => {
    expect(compare({ "a.ts": { f: m(50, 15) } }, {})).toEqual([]);
    expect(compare({ "a.ts": { f: m(51, 16) } }, {})).toHaveLength(2);
  });

  it("tolerates the baseline, not more", () => {
    const baseline = { "a.ts": { f: m(80) } };
    expect(compare({ "a.ts": { f: m(80) } }, baseline)).toEqual([]);
    expect(compare({ "a.ts": { f: m(81) } }, baseline)).toHaveLength(1);
  });

  it("reports baseline entries that no longer serve", () => {
    expect(compare({ "a.ts": { f: m(40) } }, { "a.ts": { f: m(80) } })).toHaveLength(1);
    expect(compare({}, { "a.ts": { f: m(80) } })).toHaveLength(1);
  });
});

describe("tighten", () => {
  it("lowers and removes, but never adds nor raises", () => {
    const baseline = { "a.ts": { fixed: m(80), smaller: m(80, 20), bigger: m(80) } };
    const measures = { "a.ts": { fixed: m(10), smaller: m(60, 5), bigger: m(90), added: m(90) } };
    expect(tighten(measures, baseline)).toEqual({ "a.ts": { smaller: m(60), bigger: m(80) } });
  });

  it("follows a function moved to another file", () => {
    expect(tighten({ "b.ts": { f: m(70) } }, { "a.ts": { f: m(80) } })).toEqual({ "b.ts": { f: m(70) } });
  });
});

describe("grown", () => {
  it("refuses an entry added or raised by hand", () => {
    const before = { "a.ts": { f: m(80) } };
    expect(grown(before, { "a.ts": { f: m(80) } })).toEqual([]);
    expect(grown(before, { "a.ts": { f: m(90) } })).toHaveLength(1);
    expect(grown(before, { "a.ts": { f: m(80), g: m(60) } })).toHaveLength(1);
  });

  it("lets a moved function keep its tolerance", () => {
    expect(grown({ "a.ts": { f: m(80) } }, { "b.ts": { f: m(80) } })).toEqual([]);
  });
});
