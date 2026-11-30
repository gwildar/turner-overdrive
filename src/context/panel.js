/**
 * The card each step's information sits in: a tinted border and a title in
 * the same colour. Colours are spelled out in full so Tailwind keeps them.
 * General panels ("rules", "phase") take the colour of the phase being
 * shown: a Units list on Strategy is teal, on Movement green.
 */
const PANEL_COLOURS = {
  strategy: ["border-wh-phase-strategy/30", "text-wh-phase-strategy"],
  movement: ["border-wh-phase-movement/30", "text-wh-phase-movement"],
  shooting: ["border-wh-phase-shooting/30", "text-wh-phase-shooting"],
  combat: ["border-wh-phase-combat/30", "text-wh-phase-combat"],
  magic: ["border-wh-magic/30", "text-wh-magic"],
  virtues: ["border-blue-400/30", "text-blue-400"],
  rules: ["border-wh-accent/20", "text-wh-accent"],
  scoring: ["border-wh-phase-scoring/30", "text-wh-phase-scoring"],
};

/** The phase being rendered, or null (its panels then use the accent) */
/** @type {"strategy" | "movement" | "shooting" | "combat" | "scoring" | null} */
let currentPhase = null;

/**
 * Set the phase whose colour general panels take (null to clear)
 * @param {string | null} phaseId
 */
export function setPanelPhase(phaseId) {
  currentPhase =
    phaseId && phaseId in PANEL_COLOURS ? /** @type {any} */ (phaseId) : null;
}

/**
 * @param {keyof typeof PANEL_COLOURS | "phase"} colour - "phase": the
 *   colour of the phase being shown ("rules" too, when there is one)
 * @param {string} title
 * @param {string} body - the panel's contents (HTML)
 * @param {{ titleGap?: "mb-1" | "mb-2" | "mb-3" }} [opts]
 */
export function panel(colour, title, body, { titleGap = "mb-3" } = {}) {
  const key =
    (colour === "phase" || colour === "rules") && currentPhase
      ? currentPhase
      : colour === "phase"
        ? "rules"
        : colour;
  const [border, text] = PANEL_COLOURS[key];
  return `
    <div class="bg-wh-surface rounded-lg border ${border} p-4 mb-4">
      <h3 class="text-sm font-bold ${text} ${titleGap}">${title}</h3>
      ${body}
    </div>
  `;
}
