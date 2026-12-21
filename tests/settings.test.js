import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DEFAULTS, clampInt, normalizeSettings, parseSettings } from '../js/lib/settings.js';

test('missing or broken input falls back to defaults', () => {
  assert.deepEqual(normalizeSettings(undefined), DEFAULTS);
  assert.deepEqual(normalizeSettings('nope'), DEFAULTS);
  assert.deepEqual(parseSettings(null), DEFAULTS);
  assert.deepEqual(parseSettings('{not json'), DEFAULTS);
});

test('defaults are sensible', () => {
  assert.equal(DEFAULTS.mode, 'password');
  assert.equal(DEFAULTS.length, 20);
  assert.equal(DEFAULTS.requireEach, true);
  assert.equal(DEFAULTS.autoClear, 0);
});

test('numbers are clamped and rounded', () => {
  const s = normalizeSettings({ length: 500, words: 1, count: '7', autoClear: 30 });
  assert.equal(s.length, 128);
  assert.equal(s.words, 3);
  assert.equal(s.count, 7);
  assert.equal(s.autoClear, 30);
  assert.equal(normalizeSettings({ length: 2 }).length, 4);
  assert.equal(normalizeSettings({ length: 12.6 }).length, 13);
  assert.equal(normalizeSettings({ count: 0 }).count, 1);
  assert.equal(normalizeSettings({ count: 1000 }).count, 100);
});

test('unknown choices are replaced with defaults', () => {
  const s = normalizeSettings({ mode: 'pin', separator: '#', autoClear: 45, lower: 'yes' });
  assert.equal(s.mode, 'password');
  assert.equal(s.separator, '-');
  assert.equal(s.autoClear, 0);
  assert.equal(s.lower, true);
});

test('valid values survive a round trip', () => {
  const custom = {
    ...DEFAULTS,
    mode: 'passphrase',
    length: 32,
    symbols: false,
    excludeAmbiguous: true,
    exclude: '<>&',
    words: 7,
    separator: ' ',
    capitalize: true,
    addNumber: true,
    count: 25,
    autoClear: 60,
    shortcuts: false,
  };
  assert.deepEqual(parseSettings(JSON.stringify(custom)), custom);
  assert.equal(normalizeSettings({ separator: '' }).separator, '');
});

test('the exclude list keeps each possible character once', () => {
  assert.equal(normalizeSettings({ exclude: '<<> &é"a' }).exclude, '<>&a');
  assert.equal(normalizeSettings({ exclude: 5 }).exclude, '');
});

test('clampInt', () => {
  assert.equal(clampInt('', 1, 5, 3), 3);
  assert.equal(clampInt(null, 1, 5, 3), 3);
  assert.equal(clampInt(NaN, 1, 5, 3), 3);
  assert.equal(clampInt('4', 1, 5, 3), 4);
  assert.equal(clampInt(-9, 1, 5, 3), 1);
});
