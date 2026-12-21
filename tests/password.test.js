import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AMBIGUOUS, CHARACTER_SETS } from '../js/lib/charsets.js';
import { createPassword, createPasswords, hasEverySet, passwordPool, passwordProblem } from '../js/lib/password.js';
import { chiSquare, sequenceSource } from './helpers.js';

/** @type {import('../js/lib/password.js').PasswordOptions} */
const BASE = {
  length: 16,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
  requireEach: false,
};

const charsOf = (id) => CHARACTER_SETS.find((s) => s.id === id).chars;

test('length is honoured', () => {
  for (const length of [4, 5, 16, 64, 128]) {
    assert.equal(createPassword({ ...BASE, length }).length, length);
  }
});

test('only characters from the selected sets are used', () => {
  const options = { ...BASE, upper: false, symbols: false, length: 64 };
  const allowed = charsOf('lower') + charsOf('digits');
  for (let i = 0; i < 200; i += 1) {
    for (const c of createPassword(options)) assert.ok(allowed.includes(c), c);
  }
});

test('ambiguous characters never appear when excluded', () => {
  const options = { ...BASE, excludeAmbiguous: true, length: 128 };
  for (let i = 0; i < 300; i += 1) {
    const password = createPassword(options);
    for (const c of AMBIGUOUS) assert.ok(!password.includes(c), `${c} in ${password}`);
  }
});

test('excluded characters never appear, also when one set is almost used up', () => {
  const options = { ...BASE, length: 4, requireEach: true, exclude: '<>&%#012345678' };
  for (let i = 0; i < 500; i += 1) {
    const password = createPassword(options);
    for (const c of options.exclude) assert.ok(!password.includes(c), `${c} in ${password}`);
    assert.ok(password.includes('9'), 'the only digit left is still required');
  }
});

test('excluding everything is reported as a problem', () => {
  const options = { ...BASE, lower: false, upper: false, symbols: false, exclude: '0123456789' };
  assert.equal(passwordProblem(options), 'Every character of the selected sets is left out.');
  assert.throws(() => createPassword(options), RangeError);
});

test('require-each is honoured over many short passwords', () => {
  const combos = [
    { ...BASE, length: 4, requireEach: true },
    { ...BASE, length: 4, requireEach: true, excludeAmbiguous: true },
    { ...BASE, length: 4, requireEach: true, upper: false, symbols: false, lower: false },
    { ...BASE, length: 6, requireEach: true, lower: false },
  ];
  for (const options of combos) {
    const { sets } = passwordPool(options);
    for (let i = 0; i < 2000; i += 1) {
      const password = createPassword(options);
      assert.ok(hasEverySet(password, sets), `${password} misses a set`);
    }
  }
});

test('require-each redraws instead of patching the password', () => {
  // Pool is lower (26) + digits (10) = 36 characters: indices 0-25 are
  // letters, 26-35 digits. The first draw "aaaa" has no digit and is thrown
  // away as a whole; the second "aab0" is kept.
  const options = { ...BASE, length: 4, upper: false, symbols: false, requireEach: true };
  const source = sequenceSource([0, 0, 0, 0, 0, 0, 1, 26]);
  assert.equal(createPassword(options, source), 'aab0');
  assert.equal(source.reads, 8);
});

test('characters are uniform across the pool', () => {
  const options = { ...BASE, upper: false, symbols: false, length: 128 };
  const { chars } = passwordPool(options);
  const counts = new Array(chars.length).fill(0);
  for (let i = 0; i < 400; i += 1) {
    for (const c of createPassword(options)) counts[chars.indexOf(c)] += 1;
  }
  // 35 degrees of freedom, critical value at p = 0.0001 is about 72.
  assert.ok(chiSquare(counts) < 72, `chi-square ${chiSquare(counts).toFixed(2)}`);
});

test('problems are reported in plain words', () => {
  assert.equal(passwordProblem(BASE), null);
  assert.match(passwordProblem({ ...BASE, lower: false, upper: false, digits: false, symbols: false }), /at least one/);
  assert.match(passwordProblem({ ...BASE, length: 3 }), /4 to 128/);
  assert.match(passwordProblem({ ...BASE, length: 129 }), /4 to 128/);
  assert.match(passwordProblem({ ...BASE, length: 4.5 }), /whole number/);
  assert.throws(() => createPassword({ ...BASE, length: 2 }), RangeError);
});

test('createPasswords returns the requested count of distinct passwords', () => {
  const list = createPasswords(50, BASE);
  assert.equal(list.length, 50);
  assert.equal(new Set(list).size, 50);
});
