import assert from 'node:assert/strict';
import { test } from 'node:test';
import { AMBIGUOUS, CHARACTER_SETS, activeSets, removeChars, setOf } from '../js/lib/charsets.js';

const ALL = { lower: true, upper: true, digits: true, symbols: true, excludeAmbiguous: false };

test('set sizes', () => {
  const sizes = Object.fromEntries(CHARACTER_SETS.map((s) => [s.id, s.chars.length]));
  assert.deepEqual(sizes, { lower: 26, upper: 26, digits: 10, symbols: 28 });
});

test('sets have no duplicates and do not overlap', () => {
  const all = CHARACTER_SETS.map((s) => s.chars).join('');
  assert.equal(new Set(all).size, all.length);
});

test('symbols avoid quotes, backtick, backslash and space', () => {
  const symbols = CHARACTER_SETS.find((s) => s.id === 'symbols').chars;
  for (const c of ['"', "'", '`', '\\', ' ']) assert.ok(!symbols.includes(c), c);
});

test('activeSets keeps only selected sets in a stable order', () => {
  const sets = activeSets({ ...ALL, upper: false, symbols: false });
  assert.deepEqual(sets.map((s) => s.id), ['lower', 'digits']);
  assert.deepEqual(activeSets({ ...ALL, lower: false, upper: false, digits: false, symbols: false }), []);
});

test('excludeAmbiguous strips look-alike characters', () => {
  const sets = activeSets({ ...ALL, excludeAmbiguous: true });
  const sizes = Object.fromEntries(sets.map((s) => [s.id, s.chars.length]));
  assert.deepEqual(sizes, { lower: 24, upper: 24, digits: 8, symbols: 27 });
  const joined = sets.map((s) => s.chars).join('');
  for (const c of AMBIGUOUS) assert.ok(!joined.includes(c), c);
});

test('exclude leaves out the listed characters, on top of the look-alikes', () => {
  const sizes = (/** @type {object} */ extra) =>
    Object.fromEntries(activeSets({ ...ALL, ...extra }).map((s) => [s.id, s.chars.length]));
  assert.deepEqual(sizes({ exclude: '<>&a' }), { lower: 25, upper: 26, digits: 10, symbols: 25 });
  assert.deepEqual(sizes({ exclude: '<|', excludeAmbiguous: true }), { lower: 24, upper: 24, digits: 8, symbols: 26 });
  assert.deepEqual(sizes({ exclude: '0123456789' }), { lower: 26, upper: 26, symbols: 28 }, 'an emptied set is dropped');
});

test('removeChars and setOf', () => {
  assert.equal(removeChars('abc0O1', '0O'), 'abc1');
  assert.equal(setOf('a'), 'lower');
  assert.equal(setOf('Z'), 'upper');
  assert.equal(setOf('7'), 'digits');
  assert.equal(setOf('#'), 'symbols');
  assert.equal(setOf('"'), null);
});
