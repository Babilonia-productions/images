#!/usr/bin/env bash
# Apply one change to the gh-pages branch and push it, retrying when another
# run pushed first.
#
# Production deploys, PR preview deploys and preview cleanups run in separate
# concurrency groups (see pages.yml), so they can push to gh-pages at the same
# moment and the later push is rejected as non-fast-forward. Each writer only
# touches its own paths (production: the site root, previews: preview/pr-N),
# so on rejection we fetch the new tip, re-apply the same change on top of it
# and push again: the same thing a manual re-run of the job does.
#
# Usage:
#   push-gh-pages.sh --message MSG --copy SRC_DIR [--dest DIR] [--cname DOMAIN]
#   push-gh-pages.sh --message MSG --remove DIR
#
#   --copy SRC_DIR  copy SRC_DIR's contents into --dest (default: the branch
#                   root) without deleting files already there (keep_files)
#   --remove DIR    delete DIR from the branch
#   --cname DOMAIN  write DOMAIN to CNAME at the branch root
#
# Environment:
#   GITHUB_TOKEN, GITHUB_REPOSITORY  used to build the push URL
#   GH_PAGES_REMOTE   remote URL to use instead (for local testing)
#   GH_PAGES_BRANCH   branch to deploy to (default gh-pages)
#   GH_PAGES_ATTEMPTS how many times to try the push (default 6)
set -euo pipefail

message="" src="" dest="." remove="" cname=""
while [ $# -gt 0 ]; do
  case "$1" in
    --message) message="$2"; shift 2 ;;
    --copy)    src="$2"; shift 2 ;;
    --dest)    dest="$2"; shift 2 ;;
    --remove)  remove="$2"; shift 2 ;;
    --cname)   cname="$2"; shift 2 ;;
    *) echo "push-gh-pages: unknown argument: $1" >&2; exit 2 ;;
  esac
done
if [ -z "$message" ] || { [ -z "$src" ] && [ -z "$remove" ]; }; then
  echo "push-gh-pages: need --message and one of --copy or --remove" >&2
  exit 2
fi
if [ -n "$src" ]; then
  src="$(cd "$src" && pwd)"
fi

branch="${GH_PAGES_BRANCH:-gh-pages}"
attempts="${GH_PAGES_ATTEMPTS:-6}"
remote="${GH_PAGES_REMOTE:-https://x-access-token:${GITHUB_TOKEN}@github.com/${GITHUB_REPOSITORY}.git}"

work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT
cd "$work"
git init -q
git remote add origin "$remote"
git config user.name "github-actions[bot]"
git config user.email "github-actions[bot]@users.noreply.github.com"

for attempt in $(seq 1 "$attempts"); do
  # Start from the branch tip as it is now, every attempt.
  git fetch -q --depth=1 origin "$branch"
  git checkout -q -B "$branch" FETCH_HEAD
  git reset -q --hard FETCH_HEAD
  git clean -qfdx

  if [ -n "$src" ]; then
    mkdir -p "$dest"
    cp -a "$src/." "$dest/"
  fi
  if [ -n "$remove" ]; then
    rm -rf -- "$remove"
  fi
  if [ -n "$cname" ]; then
    printf '%s\n' "$cname" > CNAME
  fi
  touch .nojekyll

  git add -A
  if git diff --cached --quiet; then
    echo "push-gh-pages: nothing to change on $branch"
    exit 0
  fi
  git commit -q -m "$message"

  if git push -q origin "HEAD:refs/heads/$branch"; then
    echo "push-gh-pages: pushed to $branch on attempt $attempt"
    exit 0
  fi

  if [ "$attempt" -lt "$attempts" ]; then
    # Back off 2, 4, 8, ... seconds plus jitter so two retrying runs drift apart.
    wait=$(( (1 << attempt) + RANDOM % 3 ))
    echo "push-gh-pages: push rejected (attempt $attempt/$attempts), refetching in ${wait}s"
    sleep "$wait"
  fi
done

echo "push-gh-pages: gave up after $attempts attempts" >&2
exit 1
