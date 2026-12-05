#!/usr/bin/env bash
set -euo pipefail

export PATH="$HOME/.local/bin:$PATH"

# Run Claude (via Antigravity if AGY_MODEL_CLAUDE is set, or Claude Code CLI via
# CLAUDE_CODE_OAUTH_TOKEN), falling back to Gemini via Antigravity if unavailable.
# Usage: run-agy.sh <claude|gemini> <plan|auto> <prompt_file> <output_file> <used_model_file>
REQUESTED="${1:?Missing requested model (claude|gemini)}"
MODE="${2:?Missing mode (plan|auto)}"
PROMPT_FILE="${3:?Missing prompt file path}"
OUTPUT_FILE="${4:?Missing output file path}"
USED_MODEL_FILE="${5:?Missing used_model file path}"

AGY_CLAUDE_MODEL="${AGY_MODEL_CLAUDE:-}"
CLAUDE_CODE_MODEL="${CLAUDE_MODEL:-opus}"
GEMINI_MODEL="${AGY_MODEL_GEMINI:?AGY_MODEL_GEMINI variable must be set}"

run_agy_with_model() {
  local model="$1"
  local args=(-p --mode "$MODE" --model "$model" --output-format text)
  if [[ "$MODE" == "auto" ]]; then
    args+=(--dangerously-skip-permissions)
  fi
  agy "${args[@]}" "$(cat "$PROMPT_FILE")" >"$OUTPUT_FILE" && [[ -s "$OUTPUT_FILE" ]]
}

run_claude_cli() {
  local cmd=()
  if command -v claude >/dev/null 2>&1; then
    cmd=(claude)
  elif command -v npx >/dev/null 2>&1; then
    cmd=(npx --yes @anthropic-ai/claude-code)
  else
    return 1
  fi

  local args=(-p --output-format text --model "$CLAUDE_CODE_MODEL")
  if [[ "$MODE" == "plan" ]]; then
    args+=(--permission-mode plan)
  else
    args+=(--dangerously-skip-permissions)
  fi

  "${cmd[@]}" "${args[@]}" "$(cat "$PROMPT_FILE")" >"$OUTPUT_FILE" && [[ -s "$OUTPUT_FILE" ]]
}

reset_partial_edits() {
  if [[ "$MODE" == "auto" ]]; then
    git reset --hard HEAD
    git clean -fd
  fi
}

if [[ "$REQUESTED" == "claude" ]]; then
  if [[ -n "$AGY_CLAUDE_MODEL" ]]; then
    if run_agy_with_model "$AGY_CLAUDE_MODEL"; then
      echo "claude" >"$USED_MODEL_FILE"
      exit 0
    fi
    reset_partial_edits
  fi

  if [[ -n "${CLAUDE_CODE_OAUTH_TOKEN:-}" ]]; then
    if run_claude_cli; then
      echo "claude" >"$USED_MODEL_FILE"
      exit 0
    fi
    reset_partial_edits
  fi

  echo "::warning::Claude unavailable or failed; falling back to Gemini ($GEMINI_MODEL)" >&2
fi

run_agy_with_model "$GEMINI_MODEL"
echo "gemini" >"$USED_MODEL_FILE"
