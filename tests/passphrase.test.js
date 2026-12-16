import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  SEPARATORS,
  capitalizeWord,
  createPassphrase,
  createPassphrases,
  passphraseProblem,
} from '../js/lib/passphrase.js';
import { WORDS } from '../js/lib/wordlist.js';
import { chiSquare, sequenceSource } from './helpers.js';

/** @type {import('../js/lib/passphrase.js').PassphraseOptions} */
const BASE = { words: 5, separator: '-', capitalize: false, addNumber: false };

test('word count and separator are honoured', () => {
  for (const { value } of SEPARATORS.filter((s) => s.value !== '' && s.value !== '-')) {
    for (const words of [3, 6, 20]) {
      const phrase = createPassphrase({ ...BASE, words, separator: value });
      const parts = phrase.split(value);
      assert.equal(parts.length, words, phrase);
      for (const part of parts) assert.ok(WORDS.includes(part), part);
    }
  }
});

test('hyphen separator still yields list words in order', () => {
  // A few list words contain a hyphen, so check with a known sequence.
  const source = sequenceSource([0, 1, 7774]);
  assert.equal(createPassphrase({ ...BASE, words: 3 }, source), 'abacus-abdomen-zoom');
});

test('no separator joins words directly', () => {
  const source = sequenceSource([0, 1, 2]);
  assert.equal(createPassphrase({ ...BASE, words: 3, separator: '' }, source), 'abacusabdomenabdominal');
});

test('capitalize upper-cases the first letter of every word', () => {
  const source = sequenceSource([0, 1, 2]);
  assert.equal(createPassphrase({ ...BASE, words: 3, capitalize: true }, source), 'Abacus-Abdomen-Abdominal');
  assert.equal(capitalizeWord('t-shirt'), 'T-shirt');
  assert.equal(capitalizeWord(''), '');
});

test('add number appends 0-99 as its own part', () => {
  const source = sequenceSource([0, 1, 2, 42]);
  assert.equal(createPassphrase({ ...BASE, words: 3, separator: ' ', addNumber: true }, source), 'abacus abdomen abdominal 42');
  for (let i = 0; i < 300; i += 1) {
    const parts = createPassphrase({ ...BASE, separator: ' ', addNumber: true }).split(' ');
    assert.equal(parts.length, 6);
    const n = Number(parts.at(-1));
    assert.ok(Number.isInteger(n) && n >= 0 && n < 100);
  }
});

test('custom list is used uniformly', () => {
  const list = ['red', 'green', 'blue', 'gold'];
  const counts = [0, 0, 0, 0];
  for (let i = 0; i < 4000; i += 1) {
    for (const word of createPassphrase({ ...BASE, words: 3, separator: ' ' }, undefined, list).split(' ')) {
      counts[list.indexOf(word)] += 1;
    }
  }
  // 3 degrees of freedom, critical value at p = 0.0001 is about 21.1.
  assert.ok(chiSquare(counts) < 21.1, `chi-square ${chiSquare(counts).toFixed(2)}`);
});

test('invalid options are rejected', () => {
  assert.equal(passphraseProblem(BASE), null);
  assert.match(passphraseProblem({ ...BASE, words: 2 }), /3 to 20/);
  assert.match(passphraseProblem({ ...BASE, words: 21 }), /3 to 20/);
  assert.match(passphraseProblem({ ...BASE, separator: '#' }), /separator/);
  assert.throws(() => createPassphrase({ ...BASE, words: 0 }), RangeError);
});

test('createPassphrases returns the requested count', () => {
  assert.equal(createPassphrases(25, BASE).length, 25);
});
