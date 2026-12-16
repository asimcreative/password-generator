/**
 * Character sets for passwords.
 *
 * Symbols leave out the quote characters, the backtick and the backslash,
 * which commonly break shell commands, config files and some login forms.
 */

/** @typedef {'lower' | 'upper' | 'digits' | 'symbols'} SetId */
/** @typedef {{ id: SetId, label: string, chars: string }} CharacterSet */

/** @type {readonly CharacterSet[]} */
export const CHARACTER_SETS = Object.freeze([
  { id: 'lower', label: 'Lowercase (a-z)', chars: 'abcdefghijklmnopqrstuvwxyz' },
  { id: 'upper', label: 'Uppercase (A-Z)', chars: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ' },
  { id: 'digits', label: 'Digits (0-9)', chars: '0123456789' },
  { id: 'symbols', label: 'Symbols (!#$%...)', chars: '!#$%&()*+,-./:;<=>?@[]^_{|}~' },
]);

/** Characters that are easy to confuse in many fonts. */
export const AMBIGUOUS = 'Il1|O0o';

/**
 * @typedef {object} SetOptions
 * @property {boolean} lower
 * @property {boolean} upper
 * @property {boolean} digits
 * @property {boolean} symbols
 * @property {boolean} excludeAmbiguous
 */

/**
 * The selected sets, each with ambiguous characters removed when asked.
 * Sets left empty after filtering are dropped.
 *
 * @param {SetOptions} options
 * @returns {CharacterSet[]}
 */
export function activeSets(options) {
  return CHARACTER_SETS.filter((set) => options[set.id])
    .map((set) => ({
      ...set,
      chars: options.excludeAmbiguous ? removeChars(set.chars, AMBIGUOUS) : set.chars,
    }))
    .filter((set) => set.chars.length > 0);
}

/**
 * @param {string} chars
 * @param {string} unwanted
 */
export function removeChars(chars, unwanted) {
  return Array.from(chars).filter((c) => !unwanted.includes(c)).join('');
}

/**
 * Which set a character belongs to, or null.
 *
 * @param {string} char
 * @returns {SetId | null}
 */
export function setOf(char) {
  const set = CHARACTER_SETS.find((s) => s.chars.includes(char));
  return set ? set.id : null;
}
