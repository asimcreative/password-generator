import { CHARACTER_SETS, activeSets } from './charsets.js';
import { defaultSource, randomBelow } from './random.js';

export const MIN_LENGTH = 4;
export const MAX_LENGTH = 128;

/**
 * @typedef {import('./charsets.js').SetOptions & {
 *   length: number,
 *   requireEach: boolean,
 * }} PasswordOptions
 */

/**
 * The combined pool of characters and the sets it came from.
 *
 * @param {PasswordOptions} options
 */
export function passwordPool(options) {
  const sets = activeSets(options);
  return { sets, chars: sets.map((s) => s.chars).join('') };
}

/**
 * Checks why a set of options cannot produce a password, or returns null.
 *
 * @param {PasswordOptions} options
 * @returns {string | null}
 */
export function passwordProblem(options) {
  const { sets } = passwordPool(options);
  if (sets.length === 0) {
    return CHARACTER_SETS.some((set) => options[set.id])
      ? 'Every character of the selected sets is left out.'
      : 'Pick at least one character set.';
  }
  if (!Number.isInteger(options.length) || options.length < MIN_LENGTH || options.length > MAX_LENGTH) {
    return `Length must be a whole number from ${MIN_LENGTH} to ${MAX_LENGTH}.`;
  }
  if (options.requireEach && options.length < sets.length) {
    return `A ${options.length}-character password cannot include all ${sets.length} selected sets.`;
  }
  return null;
}

/**
 * Whether the password has at least one character from every set.
 *
 * @param {string} password
 * @param {{ chars: string }[]} sets
 */
export function hasEverySet(password, sets) {
  return sets.every((set) => Array.from(password).some((c) => set.chars.includes(c)));
}

/**
 * Creates one password.
 *
 * Every character is drawn uniformly from the combined pool. When every set
 * is required, a password that misses a set is thrown away and drawn again
 * from scratch. That keeps every valid password equally likely, so the
 * entropy figure is exact. (Forcing one character per set and shuffling
 * would favour passwords that use each set exactly once.)
 *
 * @param {PasswordOptions} options
 * @param {import('./random.js').RandomSource} [source]
 */
export function createPassword(options, source = defaultSource()) {
  const problem = passwordProblem(options);
  if (problem) throw new RangeError(problem);

  const { sets, chars } = passwordPool(options);
  const pool = Array.from(chars);

  // With full sets the worst case (4 characters, all 4 sets) succeeds about 6%
  // of the time. Leaving out characters can bring that below 0.1%, which still
  // makes reaching this cap practically impossible.
  for (let attempt = 0; attempt < 100_000; attempt += 1) {
    let password = '';
    for (let i = 0; i < options.length; i += 1) password += pool[randomBelow(pool.length, source)];
    if (!options.requireEach || hasEverySet(password, sets)) return password;
  }
  throw new Error('Could not meet the character set requirement.');
}

/**
 * @param {number} count
 * @param {PasswordOptions} options
 * @param {import('./random.js').RandomSource} [source]
 */
export function createPasswords(count, options, source = defaultSource()) {
  return Array.from({ length: count }, () => createPassword(options, source));
}
