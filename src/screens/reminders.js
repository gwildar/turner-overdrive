/**
 * "Don't forget" reminders at the top of a step, for rules players often
 * miss. They slide in in the phase colour, glow, then fade away (see
 * .priority-reminder in style.css).
 */
import { hasRule } from "../utils/rules.js";

/**
 * Reminders by step. `when` (optional) decides whether the army needs it.
 * @type {Record<string, { text: string, when?: (army: import("../types").Army) => boolean }[]>}
 */
const REMINDERS = {
  "declare-charges": [
    {
      text: "Terror tests!",
      // only if something in the army causes Terror (its own or its mount's)
      when: (army) => army.units.some((unit) => hasRule(unit, "terror")),
    },
  ],
  conjuration: [{ text: "Dispel remains in play" }],
};

/**
 * The reminders for a step, as cards; empty if it has none
 * @param {import("../types").Step} subPhase
 * @param {import("../types").Army} army
 * @param {import("../types").Phase} phase
 * @returns {string}
 */
export function renderReminders(subPhase, army, phase) {
  const reminders = (REMINDERS[subPhase.id] ?? []).filter(
    (r) => !r.when || r.when(army),
  );
  if (reminders.length === 0) return "";
  return `<div class="priority-reminders">
    ${reminders
      .map(
        (r, i) => `<div class="priority-reminder" role="status"
          style="--reminder: var(--color-${phase.colour}); --reminder-index: ${i}">
          <span class="priority-reminder__icon" aria-hidden="true">!</span>
          <div>
            <p class="priority-reminder__label">Don't forget</p>
            <p class="priority-reminder__text">${r.text}</p>
          </div>
        </div>`,
      )
      .join("")}
  </div>`;
}

/** Faded-out reminders leave the page (and the screen reader's view) */
export function bindReminders() {
  for (const el of document.querySelectorAll(".priority-reminder")) {
    el.addEventListener("animationend", (e) => {
      if (/** @type {AnimationEvent} */ (e).animationName === "reminder-out")
        el.remove();
    });
  }
}
