import assert from 'node:assert/strict';
import { test } from 'node:test';
import { WORDS } from '../js/lib/wordlist.js';

test('word list has 7,775 unique words', () => {
  assert.equal(WORDS.length, 7775);
  assert.equal(new Set(WORDS).size, WORDS.length);
});

test('words are lowercase letters, with a few hyphenated words', () => {
  for (const word of WORDS) assert.match(word, /^[a-z]+(-[a-z]+)?$/, word);
  assert.deepEqual(WORDS.filter((w) => w.includes('-')), ['drop-down', 'felt-tip', 't-shirt', 'yo-yo']);
});

test('words are 3 to 9 letters long', () => {
  for (const word of WORDS) assert.ok(word.length >= 3 && word.length <= 9, word);
});

test('list keeps the original alphabetical order', () => {
  assert.equal(WORDS[0], 'abacus');
  assert.equal(WORDS.at(-1), 'zoom');
  const sorted = [...WORDS].sort();
  assert.deepEqual(WORDS, sorted);
});

test('list is frozen', () => {
  assert.ok(Object.isFrozen(WORDS));
});
