/**
 * The Deployment screen's Chaos Rewards panel (narrative play): each
 * Champion or Chieftain of Ruin, its rolls left, its profile as its
 * rewards leave it, and the table to tap the reward each roll gave
 */
import { chaosRewardsOf, rewardRow } from "../parsers/chaos-rewards.js";
import { getChaosRewards, saveChaosRewards } from "../state.js";
import { mainProfile } from "../utils/unit-profile.js";
import { plainLabel } from "../utils/unit-name.js";

/** Text from the list or data, safe in HTML @param {string} s */
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const STATS = ["M", "WS", "BS", "S", "T", "W", "I", "A", "Ld"];

/**
 * The 1/2/3 picker under a row whose reward needs a D3
 * @param {string} unitId
 * @param {number} roll
 */
const d3Picker = (unitId, roll) =>
  `<div class="flex items-center gap-2 px-4 py-2 bg-wh-card border-b border-wh-border text-sm">Roll a D3:${[
    1, 2, 3,
  ]
    .map(
      (n) =>
        `<button type="button" data-unit="${escapeHtml(unitId)}" data-roll-for="${roll}" data-d3="${n}" class="min-w-11 min-h-11 rounded border border-wh-accent text-wh-accent font-mono font-bold">${n}</button>`,
    )
    .join("")}</div>`;

/**
 * @param {import("../types").Unit} unit
 * @param {NonNullable<ReturnType<typeof chaosRewardsOf>>} rewards
 * @param {import("../parsers/chaos-rewards.js").TakenReward[]} taken
 */
function characterOf(unit, rewards, taken) {
  const left = rewards.rolls - taken.length;
  const rewardOf = (/** @type {number} */ roll) =>
    rewardRow(rewards.rule, roll)?.reward;
  // what the rewards changed: shown in gold
  const changed = new Set(
    taken.flatMap((t) => {
      const r = rewardOf(t.roll);
      return [
        ...Object.keys(r?.statMods ?? {}),
        ...(r?.d3 === "A" ? ["A"] : []),
        ...(r?.again === "Ld" ? ["Ld"] : []),
      ];
    }),
  );
  const profile = /** @type {Record<string, any>} */ (mainProfile(unit) ?? {});
  const stats = STATS.map(
    (k) =>
      `<span class="${changed.has(k) ? "text-wh-accent font-bold" : ""}">${k}${escapeHtml(String(profile[k] ?? "-"))}</span>`,
  ).join("");
  const ap = taken
    .filter((t) => rewardOf(t.roll)?.d3 === "AP")
    .reduce((n, t) => n + (t.d3 ?? 0), 0);
  const gained = [
    ...new Set(
      taken.flatMap((t) => {
        const r = rewardOf(t.roll);
        // as taking it again leaves it
        if (r?.again === "Regeneration")
          return [`Regeneration (${unit.regen})`];
        if (r?.again === "Impetuous test" && unit.impetuousLdMod)
          return [`Impetuous (${unit.impetuousLdMod} Ld)`];
        return r?.rules ?? [];
      }),
    ),
    ...(ap ? [`AP +${ap} in combat`] : []),
  ];
  const rows = rewards.rule.phases
    ?.flatMap((p) => (typeof p === "object" ? (p.table?.rows ?? []) : []))
    .map((row) => {
      const roll = Number(row.roll);
      const [name, effect] = row.result.split(/:\s*/);
      const count = taken.filter((t) => t.roll === roll).length;
      const reRoll = count > 0 && rewardOf(roll)?.once;
      return `<button type="button" data-unit="${escapeHtml(unit.id)}" data-roll="${roll}"${rewardOf(roll)?.d3 ? " data-needs-d3" : ""} ${left <= 0 || reRoll ? "disabled" : ""}
        class="grid grid-cols-[2.25rem_minmax(0,1fr)_auto] gap-3 items-center w-full text-left px-4 py-2 min-h-12 border-b border-wh-border disabled:opacity-45">
        <span class="font-mono font-bold text-wh-accent text-center">${roll}</span>
        <span class="text-sm text-wh-text">${escapeHtml(name)}<span class="block text-xs text-wh-muted">${escapeHtml(effect ?? "")}</span></span>
        <span class="font-mono text-xs text-wh-purple">${reRoll ? "Re-roll" : count ? `×${count}` : ""}</span>
      </button>`;
    })
    .join("");
  const chips = taken
    .map((t, i) => {
      const name = rewardRow(rewards.rule, t.roll)?.result.split(":")[0] ?? "";
      return `<span class="inline-flex items-center gap-1 text-sm bg-wh-card border border-wh-purple rounded pl-2 min-h-9">${t.roll} · ${escapeHtml(name)}${t.d3 ? ` (D3: ${t.d3})` : ""}<button type="button" data-unit="${escapeHtml(unit.id)}" data-del="${i}" aria-label="Take off ${escapeHtml(name)}" class="min-w-9 min-h-9 text-wh-muted text-lg">×</button></span>`;
    })
    .join("");
  return `
    <div class="flex justify-between items-baseline gap-2 mt-3 mb-1">
      <b class="text-base text-wh-text">${escapeHtml(plainLabel(unit))}</b>
      <span class="font-mono text-sm ${left > 0 ? "text-wh-accent" : "text-wh-phase-movement"}">${left > 0 ? `${left} of ${rewards.rolls} rolls left` : `All ${rewards.rolls} rolled`}</span>
    </div>
    <div class="flex flex-wrap gap-x-2.5 font-mono text-sm text-wh-muted mb-1">${stats}</div>
    ${gained.length ? `<div class="font-mono text-sm text-wh-accent font-bold mb-1">${escapeHtml(gained.join(" · "))}</div>` : ""}
    ${chips ? `<div class="flex flex-wrap gap-1.5 mb-2">${chips}</div>` : ""}
    <div class="-mx-4 border-t border-wh-border">${rows ?? ""}</div>`;
}

/**
 * The panel, or "" when no unit rolls for Chaos Rewards
 * @param {import("../types").Army} army
 */
export function renderChaosRewardsPanel(army) {
  const stored = getChaosRewards();
  const characters = army.units.flatMap((unit) => {
    const rewards = chaosRewardsOf(unit);
    return rewards ? [characterOf(unit, rewards, stored[unit.id] ?? [])] : [];
  });
  if (!characters.length) return "";
  return `
    <section id="chaos-rewards" class="bg-wh-surface border-t border-wh-purple border-b border-b-wh-border -mx-4 mb-4 px-4 py-3.5">
      <div class="flex items-center gap-2.5">
        <h3 class="text-sm font-bold text-wh-purple">Chaos Rewards</h3>
        <span class="text-xs text-wh-muted border border-wh-border rounded-full px-2">Narrative play</span>
      </div>
      <p class="text-sm text-wh-muted mt-1.5">After sharing muster lists, roll 2D6 for each roll and tap what you rolled. The rewards apply to the character for this game.</p>
      ${characters.join("")}
    </section>`;
}

/**
 * Taps on the panel: a reward, its D3, or × to take one off; each change
 * is saved, then the screen is drawn again with the army reloaded
 * @param {() => void} rerender
 */
export function bindChaosRewardsPanel(rerender) {
  document.getElementById("chaos-rewards")?.addEventListener("click", (e) => {
    const b = /** @type {HTMLElement | null} */ (
      /** @type {HTMLElement} */ (e.target).closest("button[data-unit]")
    );
    if (!b) return;
    const unitId = b.dataset.unit ?? "";
    const taken = [...(getChaosRewards()[unitId] ?? [])];
    if (b.dataset.del) taken.splice(Number(b.dataset.del), 1);
    else if (b.dataset.d3)
      taken.push({ roll: Number(b.dataset.rollFor), d3: Number(b.dataset.d3) });
    else if (b.hasAttribute("data-needs-d3")) {
      // wait for the D3: the picker goes under the row, the rows wait
      b.insertAdjacentHTML(
        "afterend",
        d3Picker(unitId, Number(b.dataset.roll)),
      );
      for (const row of document.querySelectorAll("#chaos-rewards [data-roll]"))
        /** @type {HTMLButtonElement} */ (row).disabled = true;
      return;
    } else if (b.dataset.roll) taken.push({ roll: Number(b.dataset.roll) });
    saveChaosRewards(unitId, taken);
    rerender();
  });
}
