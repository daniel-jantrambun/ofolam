# Decisions

One file per decision: `NNNN-short-title.md`, numbered in order, copied from [template.md](template.md).

Write one when a choice would be costly to reverse, or when someone could reasonably ask "why not the other
way?". Once accepted, a decision is not rewritten: a new one replaces it, and the old one's status becomes
"Replaced by NNNN".

| # | Decision | Status |
|---|---|---|
| [0001](0001-client-side-rendering.md) | Render the card in the browser | Accepted |
| [0002](0002-cookieless-oauth.md) | Sign in without cookies | Accepted |
| [0003](0003-provider-interface.md) | Put Strava behind a provider interface | Accepted |
| [0004](0004-pseudonymous-athletes.md) | Never store the provider's athlete id | Accepted |
| [0005](0005-ui-harness.md) | Check the UI on the real app with a fake API | Accepted |
| [0006](0006-worktree-and-pull-request.md) | One worktree and one pull request per change | Accepted |
| [0007](0007-function-size.md) | Limit the length and complexity of functions | Accepted |

0001 to 0004 were written afterwards, from the code, the README and the git history.
