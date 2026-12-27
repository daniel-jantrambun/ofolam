---
name: worktree-pr
description: Start a change to this repository in its own git worktree, and finish it with a pull request towards main. Use before the first edit of any change (code, docs, configuration), and again when the change is ready to commit, push or open as a pull request.
argument-hint: "[start <branch> | finish]"
---

# Worktree and pull request

Every change to Ofolam has its own worktree and ends with a pull request (`docs/decisions/0006-*.md`).

Pick the part that applies: **Start** when nothing has been edited yet, **Finish** when the change is made.
With no argument, decide from `git status` and the current branch. For a complete task, do Start, the change
itself (`harness/README.md`), then Finish.

## Start

1. Look at where you are: `git status -sb`, `git worktree list`, and `gh pr list --state open`.
   - Same subject as an open pull request: work in its worktree, on its branch. Do not create another one.
   - Uncommitted changes in the main checkout: they belong to the user. Leave them there, and say so if the
     task needs them, since the worktree will not contain them.
2. Choose a branch name `<type>/<short-subject>` in English, with the same types as the commits: `feat`,
   `fix`, `docs`, `chore`, `refactor`.
3. Run `pnpm worktree <branch>`. It starts from `origin/main`, copies `.env` and `.dev.vars`, installs the
   dependencies, and prints the folder.
4. From then on, read, edit and run commands only in that folder.

The local database is not copied: run `pnpm db:migrate:local` before `pnpm dev`. The dev server has a fixed
port, so it runs in one worktree at a time.

## Finish

1. Run `pnpm check`, and `pnpm check:ui` if `src/` changed. Go through `harness/checklists.md`. Fix what the
   change broke. A failure that is also on `main` is reported in the pull request, not fixed in passing.
2. Read `git status` and `git diff`. Stage files by name, only those of this change. Never commit `.env`,
   `.dev.vars` or another secret.
3. Commit as `type(scope): summary`, in English. The body says why when the summary is not enough.
4. `git push -u origin <branch>`
5. If the branch already has an open pull request, update its description when it no longer matches, and stop
   here. Otherwise create it:

   ```sh
   gh pr create --base main --title "<type(scope): summary>" --body-file <file>
   ```

   The description, in English, says what changes and why, then lists the checks that were run and their
   result, including failures and what was not tested.
6. Give the user the link, and anything they must do by hand (production secret, test on a phone).

### GitHub account

`gh repo view --json viewerPermission` must answer `WRITE`, `MAINTAIN` or `ADMIN`. If it does not, look for
another signed-in account with `gh auth status`, and use it for the single command, without switching the
active account:

```sh
GH_TOKEN=$(gh auth token --user <account>) gh pr create ...
```

Never print a token. If no account has write access, push the branch and give the user the link that git
prints to open the pull request.

## Never

- Merge the pull request, or push to `main`: both deploy to production.
- Force-push a branch, or remove a worktree with uncommitted work, unless the user asks.

## After the merge

When the user asks to clean up, check that the pull request is merged, then from the main checkout:

```sh
git worktree remove .worktrees/<folder>
git branch -D <branch>
```
