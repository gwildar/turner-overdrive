/**
 * Helpers for typed tests: no app imports, so a test can use them before
 * its vi.mock() calls take effect.
 */

/**
 * A value the test expects to be there (a unit found by name, an
 * element): it, or a thrown error naming what was missing
 * @template T
 * @param {T} value
 * @param {string} [what]
 * @returns {NonNullable<T>}
 */
export function defined(value, what = "value") {
  if (value == null) throw new Error(`Expected a ${what}, got ${value}`);
  return value;
}

/**
 * A unit built by hand for a test, with only the fields the code under
 * test reads (the ones given are still type checked)
 * @param {import("./test-types").DeepPartial<import("../types").Unit>} unit
 * @returns {import("../types").Unit}
 */
export const testUnit = (unit) =>
  /** @type {import("../types").Unit} */ (/** @type {unknown} */ (unit));

/**
 * An army built by hand for a test (see testUnit)
 * @param {import("./test-types").DeepPartial<import("../types").Army>} army
 * @returns {import("../types").Army}
 */
export const testArmy = (army) =>
  /** @type {import("../types").Army} */ (/** @type {unknown} */ (army));

/**
 * The page's elements matching a selector, as HTML elements (dataset,
 * click()), in an array
 * @param {ParentNode} root
 * @param {string} selector
 * @returns {HTMLElement[]}
 */
export const findAll = (root, selector) =>
  /** @type {HTMLElement[]} */ ([...root.querySelectorAll(selector)]);

/**
 * Any value built by hand for a test, with only the fields the code under
 * test reads: its type comes from where it's used (an argument, a field)
 * @template T
 * @param {NoInfer<import("./test-types").DeepPartial<T>>} value
 * @returns {T}
 */
export const partial = (value) => /** @type {T} */ (value);

/**
 * A test army list file read as the app reads an imported one: its shape
 * isn't known until the parser walks it (Old World Builder files carry
 * much more than the app types)
 * @param {unknown} json
 * @returns {import("../parsers/types").OwbList}
 */
export const owbList = (json) =>
  /** @type {import("../parsers/types").OwbList} */ (json);

/**
 * A game with nothing recorded yet but these fields, for a rules function
 * to read in place of the saved game: no browser storage
 * @param {Partial<import("../state.js").GameState>} [over]
 * @returns {import("../state.js").GameState}
 */
export const testGame = (over = {}) => ({
  round: 1,
  isOpponentTurn: false,
  stepIndex: 0,
  firstTurn: null,
  scores: {},
  scenarioOptions: {
    domination: false,
    baggageTrains: false,
    strategicLocations: { enabled: false, count: 3 },
    specialFeatures: false,
    disastrousMiscasts: false,
    channelling: false,
  },
  casualties: {},
  tracked: {},
  uses: {},
  channelling: {},
  unitStatuses: {},
  prayed: null,
  blessingGained: new Set(),
  blessingLost: new Set(),
  characterAssignments: {},
  spellSelections: {},
  formations: {},
  formationModes: {},
  blunted: {},
  disruptedUnits: new Set(),
  activeEffects: [],
  supplementVersion: () => null,
  ...over,
});
