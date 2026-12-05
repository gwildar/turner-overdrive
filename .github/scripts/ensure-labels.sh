#!/usr/bin/env bash
set -euo pipefail

# Idempotently create labels used by the Agy GitHub workflows.
# Requires GH_TOKEN and optional REPO (defaults to current gh repo).
REPO_ARGS=()
if [[ -n "${REPO:-}" ]]; then
  REPO_ARGS=(--repo "$REPO")
fi

ensure_label() {
  local name="$1"
  local color="$2"
  local desc="$3"
  gh label create "$name" "${REPO_ARGS[@]}" --color "$color" --description "$desc" 2>/dev/null || true
}

ensure_label "model:claude" "d97706" "Use Claude (fallback to Gemini)"
ensure_label "model:gemini" "2563eb" "Use Gemini"
ensure_label "approved:plan" "16a34a" "gwildar approved plan"
ensure_label "approved:release" "7c3aed" "gwildar approved release"
ensure_label "release:patch" "64748b" "Force patch version bump"
ensure_label "release:minor" "64748b" "Force minor version bump"
ensure_label "release:major" "64748b" "Force major version bump"
ensure_label "implemented-by:claude" "fef3c7" "Implemented with Claude"
ensure_label "implemented-by:gemini" "dbeafe" "Implemented with Gemini"
ensure_label "status:awaiting-plan-approval" "eab308" "Plan posted; awaiting gwildar approval"
ensure_label "status:awaiting-release" "0ea5e9" "PR ready; awaiting gwildar release approval"
