---
name: plan-step
description: Carry out the next step of a plan from docs/plans/active in its own worktree, keep the plan up to date, and open the pull request. Use when the user asks to start, continue or move on to a step of a plan.
argument-hint: "[step number or plan name]"
---

# Next step of a plan

Request: `$ARGUMENTS`

One step per run, one pull request per step. This skill does not write plans: for a new one, follow
`docs/plans/README.md`.

1. **Choose the step.** Run `git fetch origin main` and read the plan as it is on `origin/main`: the local
   checkout may be behind. Read all of it, with the specs and decisions it cites. Without a precise request,
   take the first step that is not ticked.
   - No active plan: say so and stop.
   - Several active plans and nothing to tell them apart: ask which one.
2. **Check that it can start.** Stop and tell the user if:
   - the plan's status is still `draft`, or a question under "To confirm" has no answer;
   - a step it depends on is not in `origin/main`, or its pull request is still open.
3. **Create the worktree**: `worktree-pr` skill, "Start", with a branch named after the step.
4. **Do this step only.** First check that what the plan says of the code is still true. Ask the user about a
   choice the plan leaves to them. Settle details yourself, and note them in the plan.
5. **Update the plan in the same pull request**: tick the step, add dated notes on choices and differences,
   and correct the later steps if this work changed them. A choice that outlives the plan also becomes a
   decision in `docs/decisions/`.
6. **Last step**: also check the plan's "Done when" list, set the status to `done on YYYY-MM-DD`, move the file
   with `git mv` to `docs/plans/done/`, and fix the links to it (`git grep <file name>`). If something on the
   list cannot be checked before the merge, leave the plan in `active/` and say what remains.
7. **Open the pull request**: `worktree-pr` skill, "Finish". The description names the plan and the step.
8. **Report**: what is done, what differs from the plan, what was not tested, and the next step. Do not start
   it: it waits for this pull request to be merged.

If a merged step still has its worktree, offer to remove it (`worktree-clean` skill).
