/**
 * A screen's header: the title row (title, army name, tools, New Game)
 * over its progress bar. Setup and the game draw theirs with it
 */
import { armyListButton } from "../tools/launchers.js";

/**
 * @param {object} p
 * @param {string[]} p.title - "Setup", "Round 2" and any badge, one line each
 * @param {string} p.name - the army's name, with its class
 * @param {string[]} p.tools - buttons after the army list's, one line each
 * @param {string} p.newGameId - the New Game button's id
 * @param {string} p.bar - the progress bar's steps
 * @returns {string}
 */
export function headerFrame({ title, name, tools, newGameId, bar }) {
  const line = "\n          ";
  return `
    <header class="bg-wh-surface border-b border-wh-border p-3">
      <div class="flex justify-between items-center mb-2">
        <div class="flex items-center gap-2">
          ${title.join(line)}
          <span class="text-wh-muted text-sm hidden sm:inline">|</span>
          ${name}
        </div>
        <div class="flex items-center gap-1.5 sm:gap-3">
          ${[armyListButton(), ...tools].join(line)}
          <button id="${newGameId}"
            class="text-xs text-wh-muted hover:text-wh-red border border-wh-border px-2 py-1 rounded transition-colors">
            New Game
          </button>
        </div>
      </div>
      <div class="flex gap-1">${bar}</div>
    </header>
  `;
}
