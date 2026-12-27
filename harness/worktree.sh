#!/bin/sh
# Creates a worktree for one change: `pnpm worktree <branch>`, e.g. `pnpm worktree fix/strava-logo`.
set -eu

branch="${1:-}"
if [ -z "$branch" ]; then
  echo "Usage: pnpm worktree <branch>, e.g. pnpm worktree fix/strava-logo" >&2
  exit 1
fi

# The main checkout, even when called from another worktree
root="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
dir="$root/.worktrees/$(printf '%s' "$branch" | tr '/' '-')"

git fetch origin main
git worktree add --no-track -b "$branch" "$dir" origin/main

# Git-ignored files the app needs to run
for file in .env .dev.vars; do
  if [ -f "$root/$file" ]; then cp "$root/$file" "$dir/$file"; fi
done

cd "$dir"
pnpm install --frozen-lockfile
echo "Ready: $dir"
