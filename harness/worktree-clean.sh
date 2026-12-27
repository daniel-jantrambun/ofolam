#!/bin/sh
# Worktrees whose pull request is merged: `pnpm worktree:clean` lists them all and changes nothing,
# `pnpm worktree:clean <branch>...` removes these worktrees and their local branches.
# Refuses to remove anything that is not entirely in a merged pull request.
set -eu

root="$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")"
here="$(pwd -P)"

# Folder of the worktree holding branch $1, only under .worktrees/
folder_of() {
  git worktree list --porcelain | awk -v ref="refs/heads/$1" -v base="$root/.worktrees/" '
    /^worktree / { dir = substr($0, 10) }
    $0 == "branch " ref && index(dir, base) == 1 { print dir }'
}

# Prints "ok <pull request>", or the reason why branch $1 in folder $2 must stay
state_of() {
  case "$here/" in "$2/"*) echo "current folder: run this from the main checkout" && return ;; esac
  if [ -n "$(git -C "$2" status --porcelain)" ]; then echo "uncommitted changes" && return; fi
  # The merged pull request must contain the very commit the local branch is on
  head="$(git rev-parse "refs/heads/$1")"
  if ! merged="$(gh pr list --state merged --head "$1" --json number,headRefOid \
    --jq ".[] | select(.headRefOid == \"$head\") | \"#\\(.number)\"")"; then
    echo "GitHub could not be read" && return
  fi
  if [ -z "$merged" ]; then echo "no merged pull request with its latest commit" && return; fi
  echo "ok $merged"
}

if [ "$#" -eq 0 ]; then
  git worktree list --porcelain | sed -n 's#^branch refs/heads/##p' | while read -r branch; do
    dir="$(folder_of "$branch")"
    if [ -z "$dir" ]; then continue; fi
    state="$(state_of "$branch" "$dir" </dev/null)"
    case "$state" in
      "ok "*) echo "removable  $branch (merged in ${state#ok })" ;;
      *) echo "keep       $branch ($state)" ;;
    esac
  done
  exit 0
fi

failed=0
for branch in "$@"; do
  dir="$(folder_of "$branch")"
  if [ -z "$dir" ]; then
    echo "skipped    $branch (no worktree in .worktrees/)" >&2
    failed=1
    continue
  fi
  state="$(state_of "$branch" "$dir")"
  case "$state" in
    "ok "*)
      git worktree remove "$dir"
      git branch -q -D "$branch"
      echo "removed    $branch (merged in ${state#ok })"
      ;;
    *)
      echo "kept       $branch ($state)" >&2
      failed=1
      ;;
  esac
done
exit "$failed"
