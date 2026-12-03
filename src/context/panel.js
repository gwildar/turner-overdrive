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
 * A panel's border and title classes ("phase" and "rules": the phase shown)
 * @param {keyof typeof PANEL_COLOURS | "phase"} colour
 */
function coloursFor(colour) {
  const key =
    (colour === "phase" || colour === "rules") && currentPhase
      ? currentPhase
      : colour === "phase"
        ? "rules"
        : colour;
  return PANEL_COLOURS[key];
}

/**
 * A panel's name for selectors, from its colour ("combat", "magic"),
 * whichever phase "phase" stood for
 * @param {string} border - its border class ("border-wh-phase-combat/30")
 */
const panelName = (border) =>
  border.match(/wh-(?:phase-)?([a-z-]+)/)?.[1] ?? "";

/**
 * @param {keyof typeof PANEL_COLOURS | "phase"} colour - "phase": the
 *   colour of the phase being shown ("rules" too, when there is one)
 * @param {string} title
 * @param {string} body - the panel's contents (HTML)
 * @param {{ titleGap?: "mb-1" | "mb-2" | "mb-3", bare?: boolean }} [opts] - bare:
 *   no frame, just the title over the body
 */
export function panel(
  colour,
  title,
  body,
  { titleGap = "mb-3", bare = true } = {},
) {
  const [border, text] = coloursFor(colour);
  // bare: the title over the body, no frame (cards that are their own
  // boxes get the full width)
  if (bare)
    return `
    <section class="mb-4" data-panel="${panelName(border)}">
      <h3 class="text-sm font-bold ${text} ${titleGap}">${title}</h3>
      ${body}
    </section>
  `;
  return `
    <div class="bg-wh-surface rounded-lg border ${border} p-4 mb-4">
      <h3 class="text-sm font-bold ${text} ${titleGap}">${title}</h3>
      ${body}
    </div>
  `;
}

/**
 * A panel that folds: the panel's border and title, a chevron, and a
 * short summary on the right ("2 units hit")
 * @param {keyof typeof PANEL_COLOURS | "phase"} colour
 * @param {string} title
 * @param {string} body
 * @param {{ summary?: string, key?: string, open?: boolean }} [opts] -
 *   key: data-fold, for folds kept open across re-renders
 */
export function fold(
  colour,
  title,
  body,
  { summary = "", key = "", open = false } = {},
) {
  const [border, text] = coloursFor(colour);
  return `
    <details class="group mb-4" data-panel="${panelName(border)}" ${key ? `data-fold="${key}"` : ""} ${open ? "open" : ""}>
      <summary class="cursor-pointer select-none list-none flex justify-between items-baseline gap-2">
        <h3 class="text-sm font-bold ${text} flex items-baseline gap-1.5"><span class="text-xs transition-transform group-open:rotate-90" aria-hidden="true">\u25B8</span>${title}</h3>
        ${summary ? `<span class="text-xs text-wh-muted">${summary}</span>` : ""}
      </summary>
      <div class="mt-3">${body}</div>
    </details>
  `;
}

/**
 * A fold inside a panel (the Miscast table, Unharmed units): a smaller
 * chevron title in muted text
 * @param {string} title
 * @param {string} body
 * @param {{ key?: string, open?: boolean, cls?: string }} [opts]
 */
export function subFold(
  title,
  body,
  { key = "", open = false, cls = "mt-3" } = {},
) {
  return `
    <details class="group/sub ${cls}" ${key ? `data-fold="${key}"` : ""} ${open ? "open" : ""}>
      <summary class="cursor-pointer select-none list-none text-xs font-semibold text-wh-muted hover:text-wh-text flex items-baseline gap-1.5"><span class="transition-transform group-open/sub:rotate-90" aria-hidden="true">\u25B8</span>${title}</summary>
      <div class="mt-2">${body}</div>
    </details>
  `;
}
