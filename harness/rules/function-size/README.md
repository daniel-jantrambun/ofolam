# function-size

Refuses a function that goes over one of these limits, in `src/`, `worker/` and `harness/` (tests excluded):

| | Limit | Measured by |
|---|---|---|
| Lines, from the first to the last, all included | 50 | TypeScript parser |
| Cognitive complexity | 15 | Biome |

A nested function counts on its own and in the one that holds it, for the lines. The reasons are in
[decision 0007](../../../docs/decisions/0007-function-size.md).

```sh
pnpm check:functions             # check, also part of `pnpm check` and of the CI
pnpm check:functions --tighten   # update the baseline after a fix or a move
```

## When it fails

Split the function: a helper for a calculation, a component for a part of the screen, a hook for state and
its effects. Do not squeeze the code to save lines. `biome-ignore` is refused for this rule.

## Baseline

`baseline.json` lists the functions that were already over the limits when the rule arrived, with the maximum
tolerated for each; 0 means that the normal limit applies. It can only shrink: an entry added or raised since
`main` is refused.

- A listed function can change, as long as it does not grow. To add to it, first take something out.
- Function fixed, reduced, deleted or moved to another file: run `--tighten` and commit the result.
- A listed function that is renamed counts as a new one, so split it on that occasion.
