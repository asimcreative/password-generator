import assert from 'node:assert/strict';
import { test } from 'node:test';
import { isTextField, shortcutFor } from '../js/lib/shortcuts.js';

const on = { singleKeys: true };

test('Ctrl or Cmd + Enter regenerates everywhere', () => {
  assert.equal(shortcutFor({ key: 'Enter', ctrlKey: true }), 'regenerate');
  assert.equal(shortcutFor({ key: 'Enter', metaKey: true, inField: true }), 'regenerate');
  assert.equal(shortcutFor({ key: 'Enter', ctrlKey: true, singleKeys: false }), 'regenerate');
  assert.equal(shortcutFor({ key: 'Enter', ctrlKey: true, altKey: true }), null);
  assert.equal(shortcutFor({ key: 'Enter', ...on }), null);
});

test('single keys R and C', () => {
  assert.equal(shortcutFor({ key: 'r', ...on }), 'regenerate');
  assert.equal(shortcutFor({ key: 'R', ...on }), 'regenerate');
  assert.equal(shortcutFor({ key: 'c', ...on }), 'copy');
  assert.equal(shortcutFor({ key: 'x', ...on }), null);
});

test('single keys stay quiet when they would get in the way', () => {
  assert.equal(shortcutFor({ key: 'r', singleKeys: false }), null);
  assert.equal(shortcutFor({ key: 'r', ...on, inField: true }), null);
  assert.equal(shortcutFor({ key: 'r', ...on, repeat: true }), null);
  assert.equal(shortcutFor({ key: 'c', ...on, ctrlKey: true }), null, 'Ctrl+C is the browser copy');
  assert.equal(shortcutFor({ key: 'r', ...on, metaKey: true }), null, 'Cmd+R reloads');
  assert.equal(shortcutFor({ key: 'r', ...on, altKey: true }), null);
  assert.equal(shortcutFor({ key: 'c', ...on, hasSelection: true }), null);
});

test('isTextField', () => {
  assert.equal(isTextField(null), false);
  assert.equal(isTextField({ tagName: 'INPUT', type: 'number' }), true);
  assert.equal(isTextField({ tagName: 'input', type: 'text' }), true);
  assert.equal(isTextField({ tagName: 'INPUT', type: 'checkbox' }), false);
  assert.equal(isTextField({ tagName: 'INPUT', type: 'range' }), false);
  assert.equal(isTextField({ tagName: 'INPUT', type: 'radio' }), false);
  assert.equal(isTextField({ tagName: 'SELECT' }), true);
  assert.equal(isTextField({ tagName: 'TEXTAREA' }), true);
  assert.equal(isTextField({ tagName: 'DIV', isContentEditable: true }), true);
  assert.equal(isTextField({ tagName: 'BUTTON' }), false);
});
