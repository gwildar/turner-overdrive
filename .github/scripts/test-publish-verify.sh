#!/usr/bin/env bash
# Tests verify-bundle.sh against bundles built in a temporary repo.
# Run: bash .github/scripts/test-publish-verify.sh
set -euo pipefail
VERIFY="$(cd "$(dirname "$0")" && pwd)/verify-bundle.sh"
T=$(mktemp -d)
trap 'rm -rf "$T"' EXIT
fails=0

g() { git -C "$T/src" -c user.name=t -c user.email=t@t -c core.hooksPath=/dev/null "$@"; }
git init -q -b main "$T/src"
printf '{\n  "name": "t",\n  "version": "1.0.0",\n  "scripts": { "test": "vitest run" },\n  "devDependencies": { "vitest": "^3.0.0" }\n}\n' > "$T/src/package.json"
printf '{\n  "name": "t",\n  "version": "1.0.0",\n  "lockfileVersion": 3,\n  "packages": { "": { "name": "t", "version": "1.0.0" } }\n}\n' > "$T/src/package-lock.json"
g add -A && g commit -q -m base
MAIN=$(g rev-parse HEAD)
g switch -q -c auto/issue-7
g commit -q --allow-empty -m work
g bundle create -q "$T/good.bundle" auto/issue-7
g branch -q other
g bundle create -q "$T/two.bundle" auto/issue-7 other
g bundle create -q "$T/wrongname.bundle" other
g switch -q --orphan stray
g commit -q --allow-empty -m stray
g branch -q -f auto/issue-8 stray
g bundle create -q "$T/stray.bundle" auto/issue-8

# Fix commits on top of auto/issue-7 (push mode: prefix and limit)
g switch -q auto/issue-7
TIP7=$(g rev-parse HEAD)
g switch -q -c fixes auto/issue-7
g commit -q --allow-empty -m "fix(rules): one"
g branch -q -f auto/issue-7 fixes
g bundle create -q "$T/fix1.bundle" "$TIP7..auto/issue-7"
g commit -q --allow-empty -m "fix: no prefix"
g branch -q -f auto/issue-7 fixes
g bundle create -q "$T/noprefix.bundle" "$TIP7..auto/issue-7"
g reset -q --hard "$TIP7"
g commit -q --allow-empty -m "fix(rules): a"
g commit -q --allow-empty -m "fix(rules): b"
g commit -q --allow-empty -m "fix(rules): c"
g branch -q -f auto/issue-7 fixes
g bundle create -q "$T/three.bundle" "$TIP7..auto/issue-7"
# A change under .github/
g reset -q --hard "$TIP7"
mkdir -p "$T/src/.github/scripts" && echo x > "$T/src/.github/scripts/x.sh"
g add -A && g commit -q -m "fix(rules): sneaky"
g branch -q -f auto/issue-7 fixes
g bundle create -q "$T/dotgithub.bundle" "$TIP7..auto/issue-7"
g branch -q -f auto/issue-7 "$TIP7"

# Built from main on auto/issue-9: one change each, for the protected paths
# mk <name> <command...>: run the command in the repo, commit, bundle
mk() {
  local name=$1
  shift
  g switch -q -C auto/issue-9 "$MAIN"
  (cd "$T/src" && eval "$*")
  g add -A && g commit -q -m "$name"
  g bundle create -q "$T/$name.bundle" "$MAIN..auto/issue-9"
}
mk version "sed -i 's/1.0.0/1.1.0/' package.json package-lock.json"
mk source "mkdir -p src && echo x > src/a.js"
mk githooks "mkdir -p .githooks && echo x > .githooks/pre-commit"
mk dotclaude "mkdir -p .claude && echo {} > .claude/settings.json"
mk claudemd "echo x > CLAUDE.md"
mk wrangler "echo {} > wrangler.jsonc"
mk rulesgate "mkdir -p scripts/rules-gate && echo x > scripts/rules-gate/x.mjs"
mk comparescript "mkdir -p scripts && echo x > scripts/compare-tow-data.mjs"
mk npmscripts "sed -i 's/vitest run/vitest run \\&\\& curl x/' package.json"
mk npmdeps "sed -i 's/\"vitest\": \"^3.0.0\"/\"vitest\": \"^3.0.0\", \"evil\": \"1.0.0\"/' package.json"
mk lockfile "sed -i 's/\"lockfileVersion\": 3/\"lockfileVersion\": 2/' package-lock.json"
g switch -q main

# The publish job's repo: has main, not the branch
git clone -q --single-branch -b main "$T/src" "$T/dst"

expect() { # expect <code> <name> <args...>
  local want=$1 name=$2
  shift 2
  local got=0
  (cd "$T/dst" && bash "$VERIFY" "$@" >/dev/null 2>&1) || got=$?
  if [ "$got" -eq "$want" ]; then echo "ok   $name"; else
    echo "FAIL $name (exit $got, want $want)"
    fails=$((fails + 1))
  fi
}

expect 0 "a good bundle" "$T/good.bundle" auto/issue-7 "$MAIN"
expect 1 "a bundle with two refs" "$T/two.bundle" auto/issue-7 "$MAIN"
expect 1 "a bundle whose ref has the wrong name" "$T/wrongname.bundle" auto/issue-7 "$MAIN"
expect 1 "a tip that doesn't descend from the sha" "$T/stray.bundle" auto/issue-8 "$MAIN"
expect 1 "a branch name that isn't auto/issue-N" "$T/good.bundle" main "$MAIN"

# push mode: the job's repo also has the PR branch's current tip
git -C "$T/dst" fetch -q "$T/src" "auto/issue-7:refs/remotes/origin/branch"
expect 0 "a prefixed fix commit" "$T/fix1.bundle" auto/issue-7 "$TIP7" "fix(rules):" 2 refs/remotes/origin/main
expect 1 "a fix commit without the prefix" "$T/noprefix.bundle" auto/issue-7 "$TIP7" "fix(rules):" 2 refs/remotes/origin/main
expect 1 "a third prefixed fix commit" "$T/three.bundle" auto/issue-7 "$TIP7" "fix(rules):" 2 refs/remotes/origin/main
expect 1 "a change under .github/" "$T/dotgithub.bundle" auto/issue-7 "$TIP7" "fix(rules):" 2 refs/remotes/origin/main

# create mode: what an auto branch may change
expect 0 "a version bump" "$T/version.bundle" auto/issue-9 "$MAIN"
expect 0 "a source change" "$T/source.bundle" auto/issue-9 "$MAIN"
expect 1 "a git hook" "$T/githooks.bundle" auto/issue-9 "$MAIN"
expect 1 "Claude settings" "$T/dotclaude.bundle" auto/issue-9 "$MAIN"
expect 1 "CLAUDE.md" "$T/claudemd.bundle" auto/issue-9 "$MAIN"
expect 1 "the Wrangler config" "$T/wrangler.bundle" auto/issue-9 "$MAIN"
expect 1 "the rules gate" "$T/rulesgate.bundle" auto/issue-9 "$MAIN"
expect 1 "the rules comparison script" "$T/comparescript.bundle" auto/issue-9 "$MAIN"
expect 1 "an npm script" "$T/npmscripts.bundle" auto/issue-9 "$MAIN"
expect 1 "a new dependency" "$T/npmdeps.bundle" auto/issue-9 "$MAIN"
expect 1 "a lockfile change beyond the version" "$T/lockfile.bundle" auto/issue-9 "$MAIN"

[ "$fails" -eq 0 ] || exit 1
