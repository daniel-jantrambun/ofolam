// The baseline holds the functions that were above the limits when the rule arrived. It can only shrink.
import { LIMITS, type Measure, type Measures } from "./measure.ts";

const KEYS = ["lines", "complexity"] as const;
const LABELS = { lines: "lines", complexity: "of complexity" } as const;
const NONE: Measure = { lines: 0, complexity: 0 };

const get = (m: Measures, file: string, name: string): Measure => m[file]?.[name] ?? NONE;

function* entries(m: Measures): Generator<[file: string, name: string, measure: Measure]> {
  for (const [file, functions] of Object.entries(m))
    for (const [name, measure] of Object.entries(functions)) yield [file, name, measure];
}

/** Only what is above the limits; 0 for the rest. */
const excess = (m: Measure): Measure => ({
  lines: m.lines > LIMITS.lines ? m.lines : 0,
  complexity: m.complexity > LIMITS.complexity ? m.complexity : 0,
});

/** Functions above the limits, or above what the baseline tolerates, and baseline entries now useless. */
export function compare(measures: Measures, baseline: Measures): string[] {
  const problems: string[] = [];
  for (const [file, name, measure] of entries(measures)) {
    const over = excess(measure);
    const tolerated = get(baseline, file, name);
    for (const key of KEYS) {
      const max = Math.max(tolerated[key], LIMITS[key]);
      if (over[key] > max) problems.push(`${file}: ${name}: ${over[key]} ${LABELS[key]} (maximum ${max})`);
      else if (tolerated[key] && !over[key])
        problems.push(`${file}: ${name}: back under ${LIMITS[key]} ${LABELS[key]}, run --tighten`);
    }
  }
  for (const [file, name] of entries(baseline))
    if (!measures[file]?.[name]) problems.push(`${file}: ${name}: no longer exists, run --tighten`);
  return problems;
}

/** Entries added or raised since the base branch. A function moved to another file keeps its tolerance. */
export function grown(before: Measures, after: Measures): string[] {
  const gone = [...entries(before)].filter(([file, name]) => !after[file]?.[name]);
  const problems: string[] = [];
  for (const [file, name, measure] of entries(after)) {
    let reference = before[file]?.[name];
    if (!reference) {
      const moved = gone.findIndex(([, goneName]) => goneName === name);
      reference = moved >= 0 ? gone.splice(moved, 1)[0][2] : NONE;
    }
    if (KEYS.some((key) => measure[key] > reference[key]))
      problems.push(`baseline.json: ${name} (${file}) was added or raised`);
  }
  return problems;
}

/** File that now holds `name`, when a single one does and it is not in the baseline already. */
function movedTo(name: string, measures: Measures, baseline: Measures): string | undefined {
  const files = Object.keys(measures).filter((f) => measures[f][name] && !baseline[f]?.[name]);
  return files.length === 1 ? files[0] : undefined;
}

/** Baseline reduced to what is still above the limits. Never adds nor raises anything. */
export function tighten(measures: Measures, baseline: Measures): Measures {
  const result: Measures = {};
  for (const [file, name, tolerated] of entries(baseline)) {
    const target = measures[file]?.[name] ? file : (movedTo(name, measures, baseline) ?? file);
    const over = excess(get(measures, target, name));
    const kept = {
      lines: Math.min(tolerated.lines, over.lines),
      complexity: Math.min(tolerated.complexity, over.complexity),
    };
    if (kept.lines || kept.complexity) result[target] = { ...result[target], [name]: kept };
  }
  return result;
}
