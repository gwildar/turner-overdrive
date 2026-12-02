/**
 * Lookups for elements a screen has just drawn. They're there, so one
 * that's missing is a bug: it's thrown at once (the error overlay shows
 * it) rather than read as null further on.
 */

/**
 * An element by id
 * @param {string} id
 * @returns {HTMLElement}
 */
export function byId(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`No #${id} on the page`);
  return el;
}

/**
 * The first element in root matching a selector
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLElement}
 */
export function find(root, selector) {
  const el = root.querySelector(selector);
  if (!el) throw new Error(`No ${selector} on the page`);
  return /** @type {HTMLElement} */ (el);
}

/**
 * A data-* attribute an element was drawn with
 * @param {HTMLElement} el
 * @param {string} key - its dataset name ("unitId" for data-unit-id)
 * @returns {string}
 */
export function dataOf(el, key) {
  const value = el.dataset[key];
  if (value === undefined) throw new Error(`No data-${key} on the element`);
  return value;
}
