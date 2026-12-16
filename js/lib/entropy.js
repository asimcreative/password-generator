import { NUMBER_RANGE } from './passphrase.js';
import { passwordPool } from './password.js';

/**
 * Entropy here means: log2 of the number of equally likely outcomes the
 * chosen settings can produce. It assumes an attacker knows exactly how the
 * password was made (length, sets, word list) and only lacks the random
 * choices. Human-chosen passwords cannot be measured this way.
 */

/** Offline attack against a fast, unsalted hash on a large GPU rig. */
export const GUESSES_PER_SECOND = 1e10;

/**
 * log2 of a positive BigInt, accurate to double precision even far beyond
 * Number.MAX_SAFE_INTEGER.
 *
 * @param {bigint} n
 */
export function log2BigInt(n) {
  if (n <= 0n) throw new RangeError('log2BigInt needs a positive value');
  const bits = n.toString(2).length;
  if (bits <= 53) return Math.log2(Number(n));
  const shift = bits - 53;
  return Math.log2(Number(n >> BigInt(shift))) + shift;
}

/**
 * Number of strings of `length` characters over a pool made of disjoint sets
 * with the given sizes that use every set at least once (inclusion-exclusion).
 *
 * @param {number[]} sizes
 * @param {number} length
 */
export function countWithEverySet(sizes, length) {
  const total = sizes.reduce((sum, s) => sum + s, 0);
  const L = BigInt(length);
  let count = 0n;
  for (let mask = 0; mask < 1 << sizes.length; mask += 1) {
    let left = total;
    let excluded = 0;
    sizes.forEach((size, i) => {
      if (mask & (1 << i)) {
        left -= size;
        excluded += 1;
      }
    });
    const term = BigInt(left) ** L;
    count += excluded % 2 === 0 ? term : -term;
  }
  return count;
}

/**
 * @param {import('./password.js').PasswordOptions} options
 */
export function passwordEntropy(options) {
  const { sets, chars } = passwordPool(options);
  const poolSize = chars.length;
  const perChar = poolSize > 0 ? Math.log2(poolSize) : 0;
  const unrestricted = options.length * perChar;

  if (poolSize === 0) {
    return { bits: 0, perChar: 0, poolSize: 0, length: options.length, unrestricted: 0, requireEach: false };
  }
  if (!options.requireEach || sets.length < 2) {
    return { bits: unrestricted, perChar, poolSize, length: options.length, unrestricted, requireEach: false };
  }
  const count = countWithEverySet(sets.map((s) => s.chars.length), options.length);
  const bits = count > 0n ? log2BigInt(count) : 0;
  return { bits, perChar, poolSize, length: options.length, unrestricted, requireEach: true };
}

/**
 * @param {import('./passphrase.js').PassphraseOptions} options
 * @param {number} listSize
 */
export function passphraseEntropy(options, listSize) {
  const perWord = Math.log2(listSize);
  const numberBits = options.addNumber ? Math.log2(NUMBER_RANGE) : 0;
  return {
    bits: options.words * perWord + numberBits,
    perWord,
    listSize,
    words: options.words,
    numberBits,
  };
}

/** Labels from weakest to strongest, with the lowest bit count for each. */
export const STRENGTH_LEVELS = Object.freeze([
  { min: 0, label: 'Very weak' },
  { min: 36, label: 'Weak' },
  { min: 50, label: 'Fair' },
  { min: 64, label: 'Strong' },
  { min: 80, label: 'Very strong' },
]);

/**
 * @param {number} bits
 * @returns {{ level: number, label: string }}
 */
export function strengthFor(bits) {
  let level = 0;
  STRENGTH_LEVELS.forEach((entry, i) => {
    if (bits >= entry.min) level = i;
  });
  return { level, label: STRENGTH_LEVELS[level].label };
}

/**
 * Average time to find the password by brute force: half the space.
 *
 * @param {number} bits
 * @param {number} [rate] Guesses per second.
 */
export function crackSeconds(bits, rate = GUESSES_PER_SECOND) {
  return 2 ** (bits - 1) / rate;
}

const MINUTE = 60;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;
const YEAR = 365.25 * DAY;

/**
 * @param {number} value
 * @param {string} unit
 */
function plural(value, unit) {
  return `${value} ${unit}${value === 1 ? '' : 's'}`;
}

/**
 * A rough, human-friendly duration.
 *
 * @param {number} seconds
 */
export function formatDuration(seconds) {
  if (!(seconds >= 1)) return 'less than a second';
  if (seconds < MINUTE) return plural(Math.floor(seconds), 'second');
  if (seconds < HOUR) return plural(Math.floor(seconds / MINUTE), 'minute');
  if (seconds < DAY) return plural(Math.floor(seconds / HOUR), 'hour');
  if (seconds < YEAR) return plural(Math.floor(seconds / DAY), 'day');

  const years = seconds / YEAR;
  if (years < 1000) return plural(Math.floor(years), 'year');

  const scales = [
    [1e12, 'trillion'],
    [1e9, 'billion'],
    [1e6, 'million'],
    [1e3, 'thousand'],
  ];
  if (years >= 1e15) return 'more than a thousand trillion years';
  for (const [scale, word] of scales) {
    if (years >= scale) {
      const value = years / scale;
      const shown = value < 10 ? (Math.floor(value * 10) / 10).toString() : Math.floor(value).toString();
      return `${shown} ${word} years`;
    }
  }
  return plural(Math.floor(years), 'year');
}

/** @param {number} n */
export function groupThousands(n) {
  return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

/**
 * Plain-language account of where the bits come from.
 *
 * @param {ReturnType<typeof passwordEntropy>} e
 */
export function explainPassword(e) {
  if (e.poolSize === 0) return 'Pick at least one character set to see the estimate.';
  let text =
    `Each of the ${e.length} characters is picked at random from ${e.poolSize} possibilities, ` +
    `which adds log2(${e.poolSize}) ≈ ${e.perChar.toFixed(2)} bits per character: ` +
    `${e.length} × ${e.perChar.toFixed(2)} ≈ ${e.unrestricted.toFixed(1)} bits.`;
  if (e.requireEach) {
    const share = 2 ** (e.bits - e.unrestricted) * 100;
    const shown = share > 99.9 ? 'more than 99.9%' : `${share.toFixed(1)}%`;
    text +=
      ` Requiring every selected set rules out passwords that miss one. ${shown} of all combinations remain, ` +
      `so the exact figure is ${e.bits.toFixed(1)} bits.`;
  }
  return text;
}

/**
 * @param {ReturnType<typeof passphraseEntropy>} e
 * @param {{ capitalize: boolean }} options
 */
export function explainPassphrase(e, options) {
  let text =
    `Each of the ${e.words} words is picked at random from a list of ${groupThousands(e.listSize)}, ` +
    `which adds log2(${groupThousands(e.listSize)}) ≈ ${e.perWord.toFixed(2)} bits per word: ` +
    `${e.words} × ${e.perWord.toFixed(2)} ≈ ${(e.words * e.perWord).toFixed(1)} bits.`;
  if (e.numberBits > 0) {
    text += ` The number from 0 to 99 adds log2(100) ≈ ${e.numberBits.toFixed(2)} bits, for ${e.bits.toFixed(1)} bits in total.`;
  }
  if (options.capitalize) {
    text += ' Capitalising every word is predictable, so it adds no entropy.';
  }
  return text;
}
