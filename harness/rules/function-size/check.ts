// Refuses functions that are too long or too complex. See README.md.
//   pnpm check:functions             checks
//   pnpm check:functions --tighten   removes from the baseline what is fixed, lowers what has shrunk
import { spawnSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { compare, grown, tighten } from "./baseline.ts";
import { type Measures, measureAll, ROOT } from "./measure.ts";

const BASELINE = "harness/rules/function-size/baseline.json";

const git = (...args: string[]) => spawnSync("git", args, { cwd: ROOT, encoding: "utf8" });

/** Baseline of `main` where this branch started; empty if the rule did not exist there yet. */
function baseBaseline(current: Measures): Measures {
  const base = git("merge-base", "origin/main", "HEAD");
  if (base.status !== 0) throw new Error("origin/main not found: run `git fetch origin main`.");
  const commit = base.stdout.trim();
  // `ls-tree` tells "absent at that commit" from any other git failure
  if (!git("ls-tree", commit, "--", BASELINE).stdout.trim()) return current;
  return JSON.parse(git("show", `${commit}:${BASELINE}`).stdout) as Measures;
}

const measures = measureAll();
let baseline = JSON.parse(readFileSync(`${ROOT}${BASELINE}`, "utf8")) as Measures;
if (process.argv.includes("--tighten")) {
  baseline = tighten(measures, baseline);
  writeFileSync(`${ROOT}${BASELINE}`, `${JSON.stringify(baseline, null, 2)}\n`);
}

const problems = [...compare(measures, baseline), ...grown(baseBaseline(baseline), baseline)];
const count = (m: Measures) =>
  Object.values(m).reduce((n, functions) => n + Object.keys(functions).length, 0);
if (problems.length > 0) {
  console.error(problems.join("\n"));
  console.error(
    "\nSplit the function (helpers, components, hooks) instead of adding it to the baseline." +
      "\nAfter a fix or a move: pnpm check:functions --tighten" +
      "\nDetails: harness/rules/function-size/README.md",
  );
  process.exit(1);
}
console.log(`${count(measures)} functions measured, ${count(baseline)} still in the baseline.`);
