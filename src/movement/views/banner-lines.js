/**
 * A unit's row with a line for each banner that changes its Movement,
 * unless one of its chips names the banner already
 * @param {import("../../widgets/types").RowView} row
 * @param {ReturnType<typeof import("../../core/rules/banners.js").bannersOf>} banners
 * @returns {import("../../widgets/types").RowView}
 */
export const withBannerLines = (row, banners) => ({
  ...row,
  lines: [
    ...row.lines,
    ...banners
      .filter(({ name }) => !row.chips.some((c) => c.name === name))
      .map(({ name, change: { m = 0 } }) => ({
        lead: name,
        text: `${m > 0 ? "+" : ""}${m} Movement`,
        tint: /** @type {const} */ ("movement"),
      })),
  ],
});
