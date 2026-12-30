/**
 * A destroyed unit's or slain character's row, wherever losses are
 * recorded: its name, its losses (to take back) and what it gives away,
 * and any rule or item that acts as it dies (a Phoenix's From the Ashes)
 */
import { casualtyBand } from "../../core/views/casualty-band.js";
import { rulesOf } from "../../core/rules/characters.js";
import { ruleLinkFor } from "../../core/views/rule-link.js";

/**
 * @param {import("../../types").Unit | undefined} unit
 * @returns {import("../../widgets/types").Band[]}
 */
function whenSlainBand(unit) {
  if (!unit) return [];
  const acts = [
    ...rulesOf(unit)
      .filter((r) => r.whenSlain)
      .map((r) => ({ name: r.displayName, text: r.description })),
    ...(unit.magicItems ?? [])
      .filter((i) => i?.whenSlain)
      .map((i) => ({ name: i.name, text: i.effect })),
  ];
  const at = { hostId: unit.id, owner: unit.name, version: unit.rulesVersion };
  return acts.length
    ? [
        {
          kind: "lines",
          lines: acts.map(({ name, text }) => ({
            text: `${ruleLinkFor(name, name, at)}${text ? `: ${text}` : ""}`,
          })),
        },
      ]
    : [];
}

/**
 * @param {Pick<import("../../widgets/types").RowView, "unitId" | "name" | "count" | "icons">} head
 * @param {import("../../core/types").Casualties} casualties
 * @param {import("../../types").Unit | undefined} unit
 * @param {{ character?: boolean }} [opts] - character: joined to a unit
 * @returns {import("../../widgets/types").RowView}
 */
export const destroyedRow = (head, casualties, unit, opts) => ({
  ...head,
  pills: [],
  lines: [],
  chips: [],
  bands: [
    // (all its losses, whichever phase they're from; not what its items
    // track)
    casualtyBand(head.unitId, { ...casualties, tracked: [] }, opts),
    ...whenSlainBand(unit),
  ],
  joined: [],
  struck: true,
});

/**
 * Those destroyed after the rest, each in the order it was in
 * @template {{ casualties?: import("../../core/types").Casualties | null }} T
 * @param {T[]} rows
 * @returns {T[]}
 */
export const destroyedLast = (rows) => [
  ...rows.filter((r) => !r.casualties?.destroyed),
  ...rows.filter((r) => r.casualties?.destroyed),
];
