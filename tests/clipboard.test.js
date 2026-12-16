import assert from 'node:assert/strict';
import { test } from 'node:test';
import { clearDecision, countdownText, normalizeNewlines } from '../js/lib/clipboard.js';

test('clears when the clipboard still holds what was copied', () => {
  assert.equal(clearDecision('Xy7#pq', 'Xy7#pq'), 'clear');
});

test('keeps the clipboard when the visitor copied something else', () => {
  assert.equal(clearDecision('meeting notes', 'Xy7#pq'), 'keep');
  assert.equal(clearDecision('', 'Xy7#pq'), 'keep');
});

test('clears when the clipboard cannot be read', () => {
  assert.equal(clearDecision(null, 'Xy7#pq'), 'clear');
});

test('ignores line-ending differences from the operating system', () => {
  assert.equal(clearDecision('one\r\ntwo\r\nthree', 'one\ntwo\nthree'), 'clear');
  assert.equal(normalizeNewlines('a\rb\r\nc'), 'a\nb\nc');
});

test('countdown text', () => {
  assert.equal(countdownText(30), 'Clipboard will be cleared in 30 seconds.');
  assert.equal(countdownText(0.4), 'Clipboard will be cleared in 1 second.');
  assert.equal(countdownText(-2), 'Clipboard will be cleared in 0 seconds.');
});
