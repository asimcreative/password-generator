/**
 * Unbiased random selection on top of a cryptographic source.
 *
 * A "source" is any object with a getRandomValues(typedArray) method, the
 * same shape as the Web Crypto API. Browsers and Node 20+ expose one as
 * globalThis.crypto; tests pass a deterministic stand-in.
 *
 * @typedef {{ getRandomValues: (array: Uint32Array) => Uint32Array }} RandomSource
 */

const RANGE = 2 ** 32;

/** @returns {RandomSource} */
export function defaultSource() {
  const source = globalThis.crypto;
  if (!source || typeof source.getRandomValues !== 'function') {
    throw new Error('A secure random source (crypto.getRandomValues) is not available in this environment.');
  }
  return source;
}

/**
 * The largest multiple of n that fits in 32 bits. Values at or above it are
 * thrown away, because keeping them would make the low results of `value % n`
 * slightly more likely than the high ones (modulo bias).
 *
 * @param {number} n
 */
export function rejectionLimit(n) {
  return RANGE - (RANGE % n);
}

/**
 * Returns a uniformly distributed integer in [0, n) using rejection sampling.
 *
 * @param {number} n Exclusive upper bound, 1 to 2^32.
 * @param {RandomSource} [source]
 */
export function randomBelow(n, source = defaultSource()) {
  if (!Number.isInteger(n) || n < 1 || n > RANGE) {
    throw new RangeError(`randomBelow needs an integer from 1 to 2^32, got ${n}`);
  }
  if (n === 1) return 0;

  const limit = rejectionLimit(n);
  const buffer = new Uint32Array(1);

  // Each draw is accepted with probability limit / 2^32, which is always
  // above 1/2, so the expected number of draws is below 2.
  for (;;) {
    source.getRandomValues(buffer);
    const value = buffer[0];
    if (value < limit) return value % n;
  }
}

/**
 * Picks one element of a non-empty array or string uniformly.
 *
 * @template T
 * @param {ArrayLike<T>} items
 * @param {RandomSource} [source]
 * @returns {T}
 */
export function randomItem(items, source = defaultSource()) {
  if (!items || items.length === 0) {
    throw new RangeError('randomItem needs at least one item');
  }
  return items[randomBelow(items.length, source)];
}
