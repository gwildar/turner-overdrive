/**
 * A screen's frame: the page's full height, its header, its main content
 * (growing to fill it) and any footer below
 */

/** A setup screen's main: centred, readable width */
const MAIN = "flex-1 p-4 max-w-2xl mx-auto w-full";

/**
 * @param {{
 *   header: string,
 *   main: string,
 *   mainClass?: string,
 *   mainAttrs?: string,
 *   footer?: string,
 * }} s - mainClass: the main's classes, if not a setup screen's;
 *   mainAttrs: its other attributes (data-no-feedback-link)
 */
export const screenFrame = ({
  header,
  main,
  mainClass = MAIN,
  mainAttrs = "",
  footer = "",
}) =>
  `<div class="min-h-dvh flex flex-col">${header}<main${mainAttrs ? ` ${mainAttrs}` : ""} class="${mainClass}">${main}</main>${footer}</div>`;

/**
 * A setup screen's title, and a line on what it's for
 * @param {string} title
 * @param {string} intro
 */
export const screenTitle = (title, intro) =>
  `<div class="mb-4"><h2 class="text-2xl font-bold text-wh-text">${title}</h2><p class="text-sm text-wh-muted mt-1">${intro}</p></div>`;

/**
 * A screen outside the game (About, Feedback): ← Back, and its title
 * centred; the back button is #back-btn
 * @param {string} title
 */
export const backHeader = (title) =>
  `<header class="p-4 border-b border-wh-border"><div class="flex justify-between items-center max-w-2xl mx-auto"><button id="back-btn" class="text-sm text-wh-muted hover:text-wh-accent transition-colors">&larr; Back</button><h1 class="text-2xl font-bold text-wh-accent text-center">${title}</h1><div></div></div></header>`;
