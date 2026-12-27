# 0007. Limit the length and complexity of functions

- Status: Accepted
- Date: 2026-12-27

## Context

Agents write most changes, and easily extend a function that is already long. `Editor` has 1,674 lines and
`renderCard` 437: hard to review, to test, and to change without side effects.

## Decision

- A function has at most 50 lines and a cognitive complexity of 15, Biome's default. These are the limits
  already used in the Savapav project.
- Lines are real lines. Biome's own count is not used, because it skips a large part of the JSX: it sees
  1,088 lines in `Editor`.
- The 29 functions already over the limits are in a baseline that can only shrink.
- Tests are excluded: a `describe` is a single function that holds every case.

## Consequences

- Adding to a function of the baseline means taking something out of it first. This will be felt most in
  `Editor`.
- The baseline is emptied separately, in dedicated pull requests.
- The rule reads Biome's JSON report, which may change with a new version. It then fails, rather than pass
  without measuring.
