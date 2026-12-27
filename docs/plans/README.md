# Plans

A task that takes several steps or several pull requests starts with a plan in `active/`, named
`YYYY-MM-DD-subject.md` and copied from [template.md](template.md). A change that fits in one simple pull
request does not need one.

- The plan is written and approved before the first step.
- Each step is a pull request that leaves the app working. It updates the plan: step ticked, choices made on
  the way, later steps corrected if needed.
- A choice that outlives the plan becomes a [decision](../decisions/README.md).
- Once the last pull request is merged, the plan moves to `done/`, with its status updated.
