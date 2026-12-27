// Measures every function: real lines (first to last, all included) with the TypeScript parser, and
// cognitive complexity with Biome. Biome's own line count is not used: it skips a large part of the JSX.
import { spawnSync } from "node:child_process";
import { globSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import ts from "typescript";

export const ROOT = fileURLToPath(new URL("../../../", import.meta.url));
export const LIMITS = { lines: 50, complexity: 15 } as const;

export type Measure = { lines: number; complexity: number };
/** By file, then by function name, e.g. `Editor.undo` for a function inside another. */
export type Measures = Record<string, Record<string, Measure>>;

type Complexity = { line: number; column: number; value: number };
type BiomeReport = {
  summary: { unchanged: number; diagnosticsNotPrinted: number };
  diagnostics: {
    category: string;
    message: string;
    location: { path: string; start: { line: number; column: number } };
  }[];
};

const BIOME_CONFIG = fileURLToPath(new URL("./biome-limits.json", import.meta.url));
const COMPLEXITY_RULE = "lint/complexity/noExcessiveCognitiveComplexity";
/** Comments that would hide a function from the measure. */
const SUPPRESSION = /biome-ignore\S*\s+lint(\/complexity(\/noExcessive\w+)?)?\s*(:|$)/m;

/** Name of the variable, property or call that receives an anonymous function. */
function receiverName(node: ts.Node): string {
  const { parent } = node;
  if (ts.isVariableDeclaration(parent) || ts.isPropertyAssignment(parent)) return parent.name.getText();
  if (ts.isPropertyDeclaration(parent)) return parent.name.getText();
  if (ts.isJsxExpression(parent) && ts.isJsxAttribute(parent.parent)) return parent.parent.name.getText();
  if (ts.isCallExpression(parent)) {
    const outer = ts.isVariableDeclaration(parent.parent) ? receiverName(parent) : "";
    return outer || `${parent.expression.getText().split(".").at(-1)}()`;
  }
  return "(anonymous)";
}

const ownName = (node: ts.SignatureDeclaration): string =>
  ts.isConstructorDeclaration(node) ? "constructor" : (node.name?.getText() ?? receiverName(node));

type Span = { name: string; start: number; end: number };

/** Prefix that `node` gives to the names of the functions it holds; null when it gives none. */
function scopeName(node: ts.Node): string | null {
  if (ts.isClassLike(node)) return node.name?.getText() ?? "(class)";
  return ts.isFunctionLike(node) && "body" in node && node.body ? ownName(node) : null;
}

/** Every function with a body, the outer ones before those they hold. */
function functionsIn(node: ts.Node, prefix = ""): Span[] {
  const spans: Span[] = [];
  const own = scopeName(node);
  const name = `${prefix}${own}`;
  if (own !== null && !ts.isClassLike(node)) spans.push({ name, start: node.getStart(), end: node.getEnd() });
  const scope = own === null ? prefix : `${name}.`;
  ts.forEachChild(node, (child) => {
    spans.push(...functionsIn(child, scope));
  });
  return spans;
}

/** Measures the functions of one file. Two functions with the same name: the worst values are kept. */
export function measureSource(
  file: string,
  source: string,
  complexities: Complexity[],
): Record<string, Measure> {
  const tree = ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);
  const lineOf = (position: number) => tree.getLineAndCharacterOfPosition(position).line;
  const spans = functionsIn(tree);
  const found: Record<string, Measure> = {};
  for (const { name, start, end } of spans) {
    const lines = lineOf(end) - lineOf(start) + 1;
    found[name] = { lines: Math.max(lines, found[name]?.lines ?? 0), complexity: 0 };
  }
  for (const { line, column, value } of complexities) {
    const at = tree.getPositionOfLineAndCharacter(line - 1, column - 1);
    // The last one is the innermost
    const owner = spans.findLast((f) => f.start <= at && at < f.end);
    if (!owner) throw new Error(`${file}: Biome reports a complexity outside any function.`);
    found[owner.name].complexity = Math.max(found[owner.name].complexity, value);
  }
  return found;
}

/** Functions above the complexity limit, by file. Fails rather than let a file go unmeasured. */
function readBiome(files: string[]): Map<string, Complexity[]> {
  const args = [
    "lint",
    `--config-path=${BIOME_CONFIG}`,
    "--reporter=json",
    "--max-diagnostics=none",
    ...files,
  ];
  const run = spawnSync("node_modules/.bin/biome", args, {
    cwd: ROOT,
    encoding: "utf8",
    maxBuffer: 64 * 1024 * 1024,
  });
  if (!run.stdout) throw new Error(`Biome returned nothing: ${run.error?.message ?? run.stderr}`);
  const report = JSON.parse(run.stdout) as BiomeReport;
  if (report.summary.unchanged !== files.length || report.summary.diagnosticsNotPrinted > 0) {
    throw new Error(`Biome did not measure every file: ${JSON.stringify(report.summary)}`);
  }
  const byFile = new Map<string, Complexity[]>();
  for (const { category, message, location } of report.diagnostics) {
    if (category.startsWith("suppressions/")) continue;
    const value = /complexity of (\d+)/.exec(message);
    if (category !== COMPLEXITY_RULE || !value) throw new Error(`Unexpected Biome report: ${message}`);
    const list = byFile.get(location.path) ?? [];
    byFile.set(location.path, [...list, { ...location.start, value: Number(value[1]) }]);
  }
  return byFile;
}

/** Tests are left out: a `describe` is a single function that holds every case. */
export function measureAll(): Measures {
  const files = globSync("{src,worker,harness}/**/*.{ts,tsx}", { cwd: ROOT })
    .filter((f) => !f.includes(".test."))
    .sort();
  const complexities = readBiome(files);
  const measures: Measures = {};
  for (const file of files) {
    const source = readFileSync(`${ROOT}${file}`, "utf8");
    if (SUPPRESSION.test(source)) throw new Error(`${file}: remove the biome-ignore that hides a function.`);
    measures[file] = measureSource(file, source, complexities.get(file) ?? []);
  }
  return measures;
}
