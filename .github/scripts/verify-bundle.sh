#!/usr/bin/env bash
# verify-bundle.sh <bundle> <branch> <must-descend-from-sha> [<prefix> <max> <main-ref>]
#
# Run inside the publish job's git repo, which already has <sha>. Exits 0 only
# when the bundle holds exactly one ref, refs/heads/<branch>, <branch> is
# auto/issue-<N>, its tip descends from <sha>, and nothing that runs with
# more trust than the branch changes after <sha>: .github/, git hooks, Claude
# settings, the Wrangler config, the rules gate, or package.json and
# package-lock.json beyond their version. With <prefix>: every new commit's subject starts with
# it, and <main-ref>..tip holds at most <max> such commits (the fix limit).
# The tip is left at refs/verified/tip. Any other outcome exits 1 with a
# one-line reason.
set -uo pipefail
bundle=$1 branch=$2 sha=$3 prefix=${4:-} max=${5:-} main=${6:-}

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
git diff --quiet "$sha" refs/verified/tip -- .github ||
  fail "changes .github/"

# Run later by git, npm, Claude, the deploy or the rules check, with more
# trust than the branch had
protected=(.githooks .husky .claude CLAUDE.md wrangler.jsonc wrangler.json wrangler.toml
  scripts/rules-gate scripts/compare-tow-data.mjs)
changed=$(git diff --name-only "$sha" refs/verified/tip -- "${protected[@]}" | head -n 1)
[ -z "$changed" ] || fail "changes $changed"

# package.json and package-lock.json may change only their version (npm
# version): new scripts or dependencies run at npm ci
unversioned() {
  git show "$1:$2" 2>/dev/null | node -e '
    let s = "";
    process.stdin.on("data", (d) => (s += d)).on("end", () => {
      if (!s) return;
      const j = JSON.parse(s);
      delete j.version;
      if (j.packages?.[""]) delete j.packages[""].version;
      process.stdout.write(JSON.stringify(j));
    });'
}
for f in package.json package-lock.json; do
  [ "$(unversioned "$sha" "$f")" = "$(unversioned refs/verified/tip "$f")" ] ||
    fail "changes $f beyond its version"
done

if [ -n "$prefix" ]; then
  while IFS= read -r subject; do
    [[ $subject == "$prefix"* ]] || fail "a commit's subject doesn't start with $prefix"
  done < <(git log --format=%s "$sha..refs/verified/tip")
  n=$(git log --format=%s "$main..refs/verified/tip" | grep -cF -- "$prefix" || true)
  [ "$n" -le "$max" ] || fail "$n $prefix commits; the limit is $max"
fi

echo "verify-bundle: ok, $branch at $(git rev-parse refs/verified/tip)"
