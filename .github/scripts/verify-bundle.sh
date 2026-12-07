#!/usr/bin/env bash
# verify-bundle.sh <bundle> <branch> <must-descend-from-sha>
#
# Run inside the publish job's git repo, which already has <sha>. Exits 0 only
# when the bundle holds exactly one ref, refs/heads/<branch>, <branch> is
# auto/issue-<N>, and its tip descends from <sha>. The tip is left at
# refs/verified/tip. Any other outcome exits 1 with a one-line reason.
set -uo pipefail
bundle=$1 branch=$2 sha=$3

fail() {
  echo "verify-bundle: $*" >&2
  exit 1
}

[[ $branch =~ ^auto/issue-[0-9]+$ ]] || fail "branch '$branch' is not auto/issue-N"

heads=$(git bundle list-heads "$bundle" 2>/dev/null) || fail "not a readable bundle"
[ "$(printf '%s\n' "$heads" | grep -c .)" -eq 1 ] || fail "bundle holds more than one ref"
ref=$(printf '%s\n' "$heads" | awk '{print $2}')
[ "$ref" = "refs/heads/$branch" ] || fail "bundle ref is $ref, not refs/heads/$branch"

git -c core.hooksPath=/dev/null fetch -q "$bundle" "+$ref:refs/verified/tip" 2>/dev/null ||
  fail "bundle can't be fetched (missing history?)"
git merge-base --is-ancestor "$sha" refs/verified/tip 2>/dev/null ||
  fail "tip does not descend from $sha"
echo "verify-bundle: ok, $branch at $(git rev-parse refs/verified/tip)"
