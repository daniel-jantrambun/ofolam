# Plans

A task that takes several steps or several pull requests starts with a plan in `active/`, named
`YYYY-MM-DD-subject.md` and copied from [template.md](template.md). A change that fits in one simple pull
request does not need one.

- The plan is written as a `draft`, in its own pull request. Once the user approves it, its status becomes
  `active` and the first step can start.
- Each step is a pull request that leaves the app working. It updates the plan: step ticked, choices made on
  the way, later steps corrected if needed.
- A choice that outlives the plan becomes a [decision](../decisions/README.md).
- The pull request of the last step moves the plan to `done/`, with its status updated.

The `plan-step` skill (`.claude/skills/plan-step/SKILL.md`, or `/plan-step`) carries out the next step.
