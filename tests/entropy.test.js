import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  GUESSES_PER_SECOND,
  countWithEverySet,
  crackSeconds,
  explainPassphrase,
  explainPassword,
  formatDuration,
  groupThousands,
  log2BigInt,
  passphraseEntropy,
  passwordEntropy,
  strengthFor,
} from '../js/lib/entropy.js';

const close = (actual, expected, eps = 1e-9) =>
  assert.ok(Math.abs(actual - expected) < eps, `${actual} is not close to ${expected}`);

const BASE = {
  length: 16,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
  requireEach: false,
};

test('log2BigInt is exact for powers of two and accurate for huge values', () => {
  assert.equal(log2BigInt(1n), 0);
  assert.equal(log2BigInt(1024n), 10);
  assert.equal(log2BigInt(2n ** 600n), 600);
  close(log2BigInt(3n ** 300n), 300 * Math.log2(3));
  close(log2BigInt(90n ** 128n), 128 * Math.log2(90), 1e-9);
  assert.throws(() => log2BigInt(0n), RangeError);
});

test('countWithEverySet matches brute-force enumeration', () => {
  const cases = [
    [[2, 1], 3],
    [[2, 2, 1], 4],
    [[3, 1, 1], 3],
    [[1, 1, 1, 1], 4],
    [[2, 3], 1],
  ];
  for (const [sizes, length] of cases) {
    const total = sizes.reduce((a, b) => a + b, 0);
    const owner = sizes.flatMap((size, i) => new Array(size).fill(i));
    let valid = 0;
    for (let n = 0; n < total ** length; n += 1) {
      const used = new Set();
      let x = n;
      for (let i = 0; i < length; i += 1) {
        used.add(owner[x % total]);
        x = Math.floor(x / total);
      }
      if (used.size === sizes.length) valid += 1;
    }
    assert.equal(countWithEverySet(sizes, length), BigInt(valid), JSON.stringify([sizes, length]));
  }
  // 36^4 - 26^4 - 10^4
  assert.equal(countWithEverySet([26, 10], 4), 1212640n);
});

test('password entropy without requirements is length × log2(pool)', () => {
  const lower8 = passwordEntropy({ ...BASE, length: 8, upper: false, digits: false, symbols: false });
  close(lower8.bits, 8 * Math.log2(26));
  assert.equal(lower8.poolSize, 26);
  close(lower8.bits, 37.603517745128734);

  const all16 = passwordEntropy(BASE);
  assert.equal(all16.poolSize, 90);
  close(all16.bits, 16 * Math.log2(90));
  close(all16.bits, 103.8696495412748, 1e-9);

  const ambiguous = passwordEntropy({ ...BASE, excludeAmbiguous: true, length: 20 });
  assert.equal(ambiguous.poolSize, 83);
  close(ambiguous.bits, 20 * Math.log2(83));
});

test('require-each entropy counts only valid passwords', () => {
  const e = passwordEntropy({ ...BASE, length: 4, upper: false, symbols: false, requireEach: true });
  assert.equal(e.requireEach, true);
  close(e.bits, Math.log2(1212640));
  close(e.unrestricted, 4 * Math.log2(36));
  assert.ok(e.bits < e.unrestricted);

  // With a single set the rule changes nothing.
  const single = passwordEntropy({ ...BASE, upper: false, digits: false, symbols: false, requireEach: true });
  assert.equal(single.requireEach, false);
  close(single.bits, 16 * Math.log2(26));

  // Long passwords almost always contain every set: the cost is tiny.
  const long = passwordEntropy({ ...BASE, length: 64, requireEach: true });
  assert.ok(long.unrestricted - long.bits < 0.01);
  assert.ok(long.bits < long.unrestricted);
});

test('passphrase entropy is words × log2(list size) plus the number', () => {
  const e = passphraseEntropy({ words: 6, separator: '-', capitalize: true, addNumber: false }, 7775);
  close(e.bits, 6 * Math.log2(7775));
  close(e.perWord, 12.924626959905327);
  const withNumber = passphraseEntropy({ words: 6, separator: '-', capitalize: false, addNumber: true }, 7775);
  close(withNumber.bits, 6 * Math.log2(7775) + Math.log2(100));
  close(withNumber.numberBits, 6.643856189774724);
});

test('strength labels follow the thresholds', () => {
  assert.deepEqual(strengthFor(0), { level: 0, label: 'Very weak' });
  assert.equal(strengthFor(35.99).label, 'Very weak');
  assert.equal(strengthFor(36).label, 'Weak');
  assert.equal(strengthFor(50).label, 'Fair');
  assert.equal(strengthFor(63.9).label, 'Fair');
  assert.equal(strengthFor(64).label, 'Strong');
  assert.deepEqual(strengthFor(80), { level: 4, label: 'Very strong' });
  assert.equal(strengthFor(500).level, 4);
});

test('crack time is half the space divided by the guess rate', () => {
  assert.equal(GUESSES_PER_SECOND, 1e10);
  assert.equal(crackSeconds(41, 1), 2 ** 40);
  close(crackSeconds(64), 2 ** 63 / 1e10, 1);
});

test('formatDuration', () => {
  assert.equal(formatDuration(0), 'less than a second');
  assert.equal(formatDuration(0.4), 'less than a second');
  assert.equal(formatDuration(1), '1 second');
  assert.equal(formatDuration(59.9), '59 seconds');
  assert.equal(formatDuration(120), '2 minutes');
  assert.equal(formatDuration(3600), '1 hour');
  assert.equal(formatDuration(86400 * 3.5), '3 days');
  assert.equal(formatDuration(86400 * 365.25 * 42), '42 years');
  assert.equal(formatDuration(86400 * 365.25 * 2500), '2.5 thousand years');
  assert.equal(formatDuration(86400 * 365.25 * 3.2e7), '32 million years');
  assert.equal(formatDuration(86400 * 365.25 * 1.5e12), '1.5 trillion years');
  assert.equal(formatDuration(Infinity), 'more than a thousand trillion years');
  assert.equal(formatDuration(NaN), 'less than a second');
});

test('explanations show the arithmetic', () => {
  assert.equal(
    explainPassword(passwordEntropy({ ...BASE, length: 10, upper: false, symbols: false })),
    'Each of the 10 characters is picked at random from 36 possibilities, which adds log2(36) ≈ 5.17 bits per character: 10 × 5.17 ≈ 51.7 bits.',
  );
  const required = explainPassword(passwordEntropy({ ...BASE, length: 4, upper: false, symbols: false, requireEach: true }));
  assert.match(required, /72\.2% of all combinations remain, so the exact figure is 20\.2 bits\./);
  assert.match(explainPassword(passwordEntropy({ ...BASE, lower: false, upper: false, digits: false, symbols: false })), /at least one/);

  const phrase = explainPassphrase(
    passphraseEntropy({ words: 5, separator: '-', capitalize: true, addNumber: true }, 7775),
    { capitalize: true },
  );
  assert.match(phrase, /^Each of the 5 words is picked at random from a list of 7,775/);
  assert.match(phrase, /5 × 12\.92 ≈ 64\.6 bits\./);
  assert.match(phrase, /adds log2\(100\) ≈ 6\.64 bits, for 71\.3 bits in total\./);
  assert.match(phrase, /adds no entropy/);
  assert.equal(groupThousands(1234567), '1,234,567');
});
