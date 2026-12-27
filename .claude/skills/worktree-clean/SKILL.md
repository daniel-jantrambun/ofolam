---
name: worktree-clean
description: Remove the git worktrees of this repository whose pull request is merged, with their local branches. Use when the user asks to clean up or delete a worktree, or says that a pull request is merged and its worktree is no longer needed.
argument-hint: "[branch...]"
---

# Clean up merged worktrees

1. Run `pnpm worktree:clean`. It lists the worktrees of `.worktrees/` and changes nothing: `removable` when a
   merged pull request contains the branch's latest commit and nothing is uncommitted, `keep` otherwise, with
   the reason.
2. Choose what to remove:
   - The user named a branch, a pull request or a folder: only that one.
   - The user asked for a general clean-up: every `removable` one.
   - The user only said that a pull request is merged: offer to remove its worktree, and wait for the answer.
3. Run `pnpm worktree:clean <branch>...` with these branches.
4. Say what was removed, and what was kept and why.

A worktree cannot remove itself: run the command from the main checkout, or from another worktree.

## When the script refuses

Do not work around it with `git worktree remove --force` or `git branch -D`. Show the user what would be lost
(`git status`, `git log origin/main..<branch>`), and force only if they then ask for it.

## Not included

- Remote branches stay on GitHub. Delete one only when the user asks: `git push origin --delete <branch>`.
- The main checkout is not updated. Suggest `git pull` there if `main` is behind `origin/main`.
