/**
 * The unit a choice's button is on ("On: Grail Knights x8"): the button
 * itself only says that it's cast
 * @param {import("../../widgets/types").Control | null} control
 * @returns {import("../../widgets/types").Line[]} none until one is chosen
 */
export function targetLines(control) {
  const on = control?.options?.find((o) => o.selected);
  return on ? [{ text: `On: ${on.label}`, tint: "magic" }] : [];
}
