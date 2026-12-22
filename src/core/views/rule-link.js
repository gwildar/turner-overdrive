/**
 * A word on a card that opens its rule or magic item, for every domain's
 * panels (a combat card's weapon names, a shooting weapon's)
 */
import { getStepInfo } from "./chip-coverage.js";
import { plainChip } from "../rules/step-chips.js";
import { registerChip, escapeAttr } from "../../widgets/chip.js";
import { ruleKey } from "../../utils/rules.js";

/**
 * A word that opens a rule (dotted underline): on a chip step the unit's
 * own chip for it ("Stomp Attacks (D3+1)"), else the rule; plain text if
 * the app has no text for it
 * @param {string} rule
 * @param {string} label
 * @param {object} at - where it's shown
 * @param {string} at.hostId - the card's unit
 * @param {string} at.owner - whose rule
 * @param {string} [at.weapon] - the weapon it comes from, if only the weapon has it
 * @param {string | null | undefined} at.version - the army's rulesVersion
 */
export function ruleLinkFor(
  rule,
  label,
  { hostId, owner, weapon = "", version },
) {
  const chip =
    // theirs, or their mount's (a Screaming Bell's Impact Hits)
    (getStepInfo()?.get(hostId) ?? []).find(
      (c) =>
        ruleKey(c.name) === ruleKey(rule) &&
        (c.units.includes(owner) || c.units.length > 0),
    ) ?? plainChip(rule, { weapon, version });
  if (!chip) return label;
  registerChip(chip);
  // a magic item (a magic weapon's name, a banner) in the magic purple
  const look = chip.kind === "item" ? " text-wh-item" : "";
  return `<button type="button" data-info="${escapeAttr(chip.key)}" class="underline decoration-dotted underline-offset-3 hover:brightness-125${look}">${label}</button>`;
}
