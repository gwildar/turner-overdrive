/**
 * The control that records a roll on the Gaze of the Gods table: a list of
 * its results. Bound by bindFormationControls
 */
import { gazeRows } from "../rules/table-rolls.js";

/**
 * @param {string} unitId
 * @param {string} face - what the button says ("Challenge won?")
 * @returns {import("../../widgets/types").Control}
 */
export const gazeControl = (unitId, face) => ({
  label: `Gaze of the Gods: ${face}`,
  face,
  data: { gazeUnit: unitId },
  options: [
    { value: "", label: "Gaze of the Gods: what did you roll?" },
    ...gazeRows().map((r) => ({
      value: r.roll ?? "",
      label: `${r.roll} ${r.result}`,
    })),
  ],
});
