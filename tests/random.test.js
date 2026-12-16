import assert from 'node:assert/strict';
import { test } from 'node:test';
import { defaultSource, randomBelow, randomItem, rejectionLimit } from '../js/lib/random.js';
import { chiSquare, sequenceSource } from './helpers.js';

const RANGE = 2 ** 32;

test('rejection limit is a multiple of n and keeps more than half the range', () => {
  for (const n of [2, 3, 7, 10, 26, 62, 90, 94, 7775, 7776, 1e6, 2 ** 31 + 1, RANGE - 1]) {
    const limit = rejectionLimit(n);
    assert.equal(limit % n, 0, `limit for ${n}`);
    assert.ok(limit <= RANGE);
    assert.ok(limit > RANGE / 2, `limit for ${n} keeps most values`);
  }
  assert.equal(rejectionLimit(2 ** 16), RANGE, 'powers of two never reject');
});

test('values in the biased tail are rejected and redrawn', () => {
  // 2^32 % 3 === 1, so only 0xFFFFFFFF would bias the result toward 0.
  const source = sequenceSource([0xffffffff, 0xffffffff, 5]);
  assert.equal(randomBelow(3, source), 2);
  assert.equal(source.reads, 3);

  // For n = 2^31 + 1 almost half of all values fall in the biased tail.
  const big = 2 ** 31 + 1;
  const tail = sequenceSource([big, RANGE - 1, big - 1]);
  assert.equal(randomBelow(big, tail), big - 1);
  assert.equal(tail.reads, 3);
});

test('accepted values map straight to value % n', () => {
  const source = sequenceSource([0, 9, 10, 4294967289]);
  assert.equal(randomBelow(10, source), 0);
  assert.equal(randomBelow(10, source), 9);
  assert.equal(randomBelow(10, source), 0);
  // 4294967289 is below the limit 4294967290 for n = 10, so it is kept.
  assert.equal(randomBelow(10, source), 9);
});

test('n = 1 needs no randomness', () => {
  const source = sequenceSource([]);
  assert.equal(randomBelow(1, source), 0);
  assert.equal(source.reads, 0);
});

test('rejects invalid bounds', () => {
  for (const n of [0, -1, 1.5, NaN, RANGE + 1, Infinity]) {
    assert.throws(() => randomBelow(n), RangeError, String(n));
  }
  assert.throws(() => randomItem([]), RangeError);
});

test('default source is the Web Crypto API', () => {
  assert.equal(defaultSource(), globalThis.crypto);
});

test('uniformity sanity check with the real crypto source', () => {
  // 6,000 draws per bucket. The chi-square critical value for 9 degrees of
  // freedom at p = 0.0001 is about 33.7; a correct implementation stays far
  // below it almost always, a biased one (e.g. Math.random * 9) would not.
  for (const n of [10, 7, 26]) {
    const counts = new Array(n).fill(0);
    const draws = 6_000 * n;
    for (let i = 0; i < draws; i += 1) counts[randomBelow(n)] += 1;
    const critical = { 7: 27.9, 10: 33.7, 26: 56.4 }[n];
    assert.ok(chiSquare(counts) < critical, `chi-square for n=${n}: ${chiSquare(counts).toFixed(2)}`);
    for (const count of counts) assert.ok(count > 0);
  }
});

test('randomItem picks from strings and arrays', () => {
  assert.equal(randomItem('abc', sequenceSource([4])), 'b');
  assert.equal(randomItem(['x', 'y'], sequenceSource([3])), 'y');
});
