import { defaultSource, randomBelow } from './random.js';
import { WORDS } from './wordlist.js';

export const MIN_WORDS = 3;
export const MAX_WORDS = 20;

/** Separators offered in the interface, with readable names. */
export const SEPARATORS = Object.freeze([
  { value: '-', label: 'Hyphen (-)' },
  { value: ' ', label: 'Space' },
  { value: '.', label: 'Period (.)' },
  { value: '_', label: 'Underscore (_)' },
  { value: ',', label: 'Comma (,)' },
  { value: '', label: 'None' },
]);

/** The number added by "add a number" is 0 to 99, so it adds log2(100) bits. */
export const NUMBER_RANGE = 100;

/**
 * @typedef {object} PassphraseOptions
 * @property {number} words
 * @property {string} separator
 * @property {boolean} capitalize   Upper-case the first letter of each word.
 * @property {boolean} addNumber    Append a random number from 0 to 99.
 */

/**
 * @param {PassphraseOptions} options
 * @returns {string | null}
 */
export function passphraseProblem(options) {
  if (!Number.isInteger(options.words) || options.words < MIN_WORDS || options.words > MAX_WORDS) {
    return `Word count must be a whole number from ${MIN_WORDS} to ${MAX_WORDS}.`;
  }
  if (!SEPARATORS.some((s) => s.value === options.separator)) {
    return 'Pick one of the listed separators.';
  }
  return null;
}

/** @param {string} word */
export function capitalizeWord(word) {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/**
 * Creates one passphrase from words picked uniformly and independently.
 *
 * @param {PassphraseOptions} options
 * @param {import('./random.js').RandomSource} [source]
 * @param {readonly string[]} [list]
 */
export function createPassphrase(options, source = defaultSource(), list = WORDS) {
  const problem = passphraseProblem(options);
  if (problem) throw new RangeError(problem);

  const parts = [];
  for (let i = 0; i < options.words; i += 1) {
    const word = list[randomBelow(list.length, source)];
    parts.push(options.capitalize ? capitalizeWord(word) : word);
  }
  if (options.addNumber) parts.push(String(randomBelow(NUMBER_RANGE, source)));
  return parts.join(options.separator);
}

/**
 * @param {number} count
 * @param {PassphraseOptions} options
 * @param {import('./random.js').RandomSource} [source]
 */
export function createPassphrases(count, options, source = defaultSource()) {
  return Array.from({ length: count }, () => createPassphrase(options, source));
}
