/**
 * A filter for lists with gaps: keeps what's there, and tells TypeScript so
 */

/**
 * For filter: keeps the values that are there (not null or undefined), and
 * tells the type checker so, which filter(Boolean) doesn't
 * @template T
 * @param {T} value
 * @returns {value is NonNullable<T>}
 */
export const present = (value) => value != null;
