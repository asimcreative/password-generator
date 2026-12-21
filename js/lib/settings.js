import { setOf } from './charsets.js';
import { MAX_WORDS, MIN_WORDS, SEPARATORS } from './passphrase.js';
import { MAX_LENGTH, MIN_LENGTH } from './password.js';

/**
 * Settings kept in localStorage between visits. Passwords themselves are
 * never stored.
 */

export const STORAGE_KEY = 'pwg-settings';

export const MIN_COUNT = 1;
export const MAX_COUNT = 100;

/** Seconds before the clipboard is cleared; 0 turns it off. */
export const AUTO_CLEAR_CHOICES = Object.freeze([0, 15, 30, 60, 120]);

/**
 * @typedef {object} Settings
 * @property {'password' | 'passphrase'} mode
 * @property {number} length
 * @property {boolean} lower
 * @property {boolean} upper
 * @property {boolean} digits
 * @property {boolean} symbols
 * @property {boolean} excludeAmbiguous
 * @property {string} exclude
 * @property {boolean} requireEach
 * @property {number} words
 * @property {string} separator
 * @property {boolean} capitalize
 * @property {boolean} addNumber
 * @property {number} count
 * @property {number} autoClear
 * @property {boolean} shortcuts
 */

/** @type {Readonly<Settings>} */
export const DEFAULTS = Object.freeze({
  mode: 'password',
  length: 20,
  lower: true,
  upper: true,
  digits: true,
  symbols: true,
  excludeAmbiguous: false,
  exclude: '',
  requireEach: true,
  words: 5,
  separator: '-',
  capitalize: false,
  addNumber: false,
  count: 10,
  autoClear: 0,
  shortcuts: true,
});

/**
 * @param {unknown} value
 * @param {number} min
 * @param {number} max
 * @param {number} fallback
 */
export function clampInt(value, min, max, fallback) {
  const n = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (typeof n !== 'number' || !Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, Math.round(n)));
}

/**
 * @param {unknown} value
 * @param {boolean} fallback
 */
function bool(value, fallback) {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * The characters to leave out: each once, and only ones that could occur.
 *
 * @param {unknown} value
 */
function excludeList(value) {
  if (typeof value !== 'string') return '';
  return Array.from(new Set(value)).filter((c) => setOf(c) !== null).join('');
}

/**
 * Turns anything (parsed JSON, form values, nothing) into valid settings.
 *
 * @param {unknown} raw
 * @returns {Settings}
 */
export function normalizeSettings(raw) {
  const input = raw && typeof raw === 'object' ? /** @type {Record<string, unknown>} */ (raw) : {};
  const d = DEFAULTS;
  const autoClear = clampInt(input.autoClear, 0, 3600, d.autoClear);

  return {
    mode: input.mode === 'passphrase' ? 'passphrase' : 'password',
    length: clampInt(input.length, MIN_LENGTH, MAX_LENGTH, d.length),
    lower: bool(input.lower, d.lower),
    upper: bool(input.upper, d.upper),
    digits: bool(input.digits, d.digits),
    symbols: bool(input.symbols, d.symbols),
    excludeAmbiguous: bool(input.excludeAmbiguous, d.excludeAmbiguous),
    exclude: excludeList(input.exclude),
    requireEach: bool(input.requireEach, d.requireEach),
    words: clampInt(input.words, MIN_WORDS, MAX_WORDS, d.words),
    separator:
      typeof input.separator === 'string' && SEPARATORS.some((s) => s.value === input.separator)
        ? input.separator
        : d.separator,
    capitalize: bool(input.capitalize, d.capitalize),
    addNumber: bool(input.addNumber, d.addNumber),
    count: clampInt(input.count, MIN_COUNT, MAX_COUNT, d.count),
    autoClear: AUTO_CLEAR_CHOICES.includes(autoClear) ? autoClear : d.autoClear,
    shortcuts: bool(input.shortcuts, d.shortcuts),
  };
}

/**
 * @param {string | null} json
 * @returns {Settings}
 */
export function parseSettings(json) {
  if (!json) return normalizeSettings(null);
  try {
    return normalizeSettings(JSON.parse(json));
  } catch {
    return normalizeSettings(null);
  }
}
