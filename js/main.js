import {
  crackSeconds,
  explainPassphrase,
  explainPassword,
  formatDuration,
  passphraseEntropy,
  passwordEntropy,
  strengthFor,
} from './lib/entropy.js';
import { createPassphrase, createPassphrases, passphraseProblem } from './lib/passphrase.js';
import { createPassword, createPasswords, passwordProblem } from './lib/password.js';
import { MAX_COUNT, MIN_COUNT, STORAGE_KEY, clampInt, normalizeSettings, parseSettings } from './lib/settings.js';
import { isTextField, shortcutFor } from './lib/shortcuts.js';
import { WORDS } from './lib/wordlist.js';
import { renderBulk } from './ui/bulk.js';
import { createAutoClear } from './ui/clipboard.js';
import { byId, copyText, createAnnouncer, createToast, debounce } from './ui/dom.js';
import { renderResult, renderStrength } from './ui/output.js';
import { initTheme } from './ui/theme.js';

initTheme(/** @type {HTMLButtonElement | null} */ (document.getElementById('theme-toggle')));

const ui = {
  form: /** @type {HTMLFormElement} */ (byId('options')),
  modeInputs: /** @type {NodeListOf<HTMLInputElement>} */ (document.querySelectorAll('input[name="mode"]')),
  toolTitle: byId('tool-title'),
  result: byId('result'),
  regenerate: /** @type {HTMLButtonElement} */ (byId('regenerate')),
  copy: /** @type {HTMLButtonElement} */ (byId('copy')),
  problem: byId('problem'),
  explanation: byId('explanation'),
  passwordOptions: byId('password-options'),
  passphraseOptions: byId('passphrase-options'),
  length: /** @type {HTMLInputElement} */ (byId('length')),
  lengthRange: /** @type {HTMLInputElement} */ (byId('length-range')),
  lower: /** @type {HTMLInputElement} */ (byId('set-lower')),
  upper: /** @type {HTMLInputElement} */ (byId('set-upper')),
  digits: /** @type {HTMLInputElement} */ (byId('set-digits')),
  symbols: /** @type {HTMLInputElement} */ (byId('set-symbols')),
  excludeAmbiguous: /** @type {HTMLInputElement} */ (byId('exclude-ambiguous')),
  exclude: /** @type {HTMLInputElement} */ (byId('exclude')),
  requireEach: /** @type {HTMLInputElement} */ (byId('require-each')),
  words: /** @type {HTMLInputElement} */ (byId('words')),
  wordsRange: /** @type {HTMLInputElement} */ (byId('words-range')),
  separator: /** @type {HTMLSelectElement} */ (byId('separator')),
  capitalize: /** @type {HTMLInputElement} */ (byId('capitalize')),
  addNumber: /** @type {HTMLInputElement} */ (byId('add-number')),
  count: /** @type {HTMLInputElement} */ (byId('count')),
  bulkCreate: /** @type {HTMLButtonElement} */ (byId('bulk-create')),
  bulkCopy: /** @type {HTMLButtonElement} */ (byId('bulk-copy')),
  bulkList: /** @type {HTMLOListElement} */ (byId('bulk-list')),
  bulkEmpty: byId('bulk-empty'),
  autoClear: /** @type {HTMLSelectElement} */ (byId('auto-clear')),
  clipboardStatus: byId('clipboard-status'),
  shortcuts: /** @type {HTMLInputElement} */ (byId('shortcuts')),
  announcer: byId('announcer'),
};

const strengthView = {
  root: byId('strength'),
  label: byId('strength-label'),
  bits: byId('strength-bits'),
  time: byId('crack-time'),
  summary: byId('strength-summary'),
};

const toast = createToast(byId('toast'));
const say = createAnnouncer(ui.announcer);

const autoClear = createAutoClear({
  status: ui.clipboardStatus,
  delay: () => readSettings().autoClear,
  announce: say,
});

/** The value on screen. Kept in memory only, never stored. */
let current = '';

/** The bulk list, also memory only. */
let bulk = /** @type {string[]} */ ([]);

/** @returns {import('./lib/settings.js').Settings} */
function loadSettings() {
  try {
    return parseSettings(localStorage.getItem(STORAGE_KEY));
  } catch {
    return normalizeSettings(null);
  }
}

/** @param {import('./lib/settings.js').Settings} settings */
function saveSettings(settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Storage may be disabled; settings then last for this visit only.
  }
}

/** Settings kept outside the main form are merged in by later features. */
let extraSettings = {};

/** @returns {import('./lib/settings.js').Settings} */
function readSettings() {
  const mode = Array.from(ui.modeInputs).find((input) => input.checked)?.value;
  return normalizeSettings({
    ...extraSettings,
    mode,
    length: ui.length.value,
    lower: ui.lower.checked,
    upper: ui.upper.checked,
    digits: ui.digits.checked,
    symbols: ui.symbols.checked,
    excludeAmbiguous: ui.excludeAmbiguous.checked,
    exclude: ui.exclude.value,
    requireEach: ui.requireEach.checked,
    words: ui.words.value,
    separator: ui.separator.value,
    capitalize: ui.capitalize.checked,
    addNumber: ui.addNumber.checked,
  });
}

/** @param {import('./lib/settings.js').Settings} s */
function writeSettings(s) {
  ui.modeInputs.forEach((input) => {
    input.checked = input.value === s.mode;
  });
  ui.length.value = ui.lengthRange.value = String(s.length);
  ui.lower.checked = s.lower;
  ui.upper.checked = s.upper;
  ui.digits.checked = s.digits;
  ui.symbols.checked = s.symbols;
  ui.excludeAmbiguous.checked = s.excludeAmbiguous;
  ui.exclude.value = s.exclude;
  ui.requireEach.checked = s.requireEach;
  ui.words.value = ui.wordsRange.value = String(s.words);
  ui.separator.value = s.separator;
  ui.capitalize.checked = s.capitalize;
  ui.addNumber.checked = s.addNumber;
  ui.count.value = String(s.count);
  ui.autoClear.value = String(s.autoClear);
  ui.shortcuts.checked = s.shortcuts;
  extraSettings = { count: s.count, autoClear: s.autoClear, shortcuts: s.shortcuts };
}

/** @param {import('./lib/settings.js').Settings} s */
function showMode(s) {
  const phrase = s.mode === 'passphrase';
  ui.passwordOptions.hidden = phrase;
  ui.passphraseOptions.hidden = !phrase;
  ui.toolTitle.textContent = phrase ? 'Your new passphrase' : 'Your new password';
}

/** @param {import('./lib/settings.js').Settings} s */
function problemFor(s) {
  return s.mode === 'passphrase' ? passphraseProblem(s) : passwordProblem(s);
}

/** @param {import('./lib/settings.js').Settings} s */
function entropyFor(s) {
  if (s.mode === 'passphrase') {
    const e = passphraseEntropy(s, WORDS.length);
    return { bits: e.bits, text: explainPassphrase(e, s) };
  }
  const e = passwordEntropy(s);
  return { bits: e.bits, text: explainPassword(e) };
}

/**
 * Creates one value with the given settings.
 *
 * @param {import('./lib/settings.js').Settings} s
 */
function createOne(s) {
  return s.mode === 'passphrase' ? createPassphrase(s) : createPassword(s);
}

const announce = debounce(say, 700);

function regenerate() {
  const s = readSettings();
  showMode(s);
  saveSettings(s);

  const problem = problemFor(s);
  ui.problem.hidden = !problem;
  ui.problem.textContent = problem ?? '';
  ui.copy.disabled = Boolean(problem);

  if (problem) {
    current = '';
    ui.result.replaceChildren();
    renderStrength(strengthView, null);
    ui.explanation.textContent = '';
    return;
  }

  current = createOne(s);
  renderResult(ui.result, current, s.mode);

  const { bits, text } = entropyFor(s);
  const { level, label } = strengthFor(bits);
  const time = formatDuration(crackSeconds(bits));
  renderStrength(strengthView, { level, label, bits, time });
  ui.explanation.textContent = text;

  const kind = s.mode === 'passphrase' ? 'passphrase' : 'password';
  announce(`New ${kind} ready. ${label}, ${Math.round(bits)} bits.`);
}

/**
 * @param {string} value
 * @param {string} message
 */
async function copyValue(value, message) {
  if (!value) return;
  const ok = await copyText(value);
  toast(ok ? message : 'Copy failed. Select the text and copy it manually.');
  if (ok) autoClear.track(value);
}

function copyCurrent() {
  return copyValue(current, 'Copied to clipboard');
}

function createBulk() {
  const count = clampInt(ui.count.value, MIN_COUNT, MAX_COUNT, 10);
  ui.count.value = String(count);
  extraSettings = { ...extraSettings, count };
  const s = readSettings();
  saveSettings(s);

  const problem = problemFor(s);
  if (problem) {
    toast(problem);
    return;
  }
  bulk = s.mode === 'passphrase' ? createPassphrases(count, s) : createPasswords(count, s);
  renderBulk(ui.bulkList, bulk, (value, index) => copyValue(value, `Copied item ${index + 1}`));
  ui.bulkEmpty.hidden = true;
  ui.bulkCopy.disabled = false;
  const kind = s.mode === 'passphrase' ? 'passphrases' : 'passwords';
  say(`Created a list of ${count} ${kind}.`);
}

/**
 * Keeps a range slider and its number box in step. The number box only
 * triggers an update once it holds a valid value, so typing "16" does not
 * briefly jump to the minimum.
 *
 * @param {HTMLInputElement} range
 * @param {HTMLInputElement} number
 */
function pairRange(range, number) {
  range.addEventListener('input', () => {
    number.value = range.value;
    regenerate();
  });
  number.addEventListener('input', () => {
    const value = Number(number.value);
    if (Number.isInteger(value) && value >= Number(number.min) && value <= Number(number.max)) {
      range.value = number.value;
      regenerate();
    }
  });
  number.addEventListener('change', () => {
    const s = readSettings();
    writeSettings(s);
    regenerate();
  });
}

pairRange(ui.lengthRange, ui.length);
pairRange(ui.wordsRange, ui.words);

ui.form.addEventListener('change', (event) => {
  const target = /** @type {HTMLElement} */ (event.target);
  // Sliders and number boxes are handled by pairRange, the exclude box below.
  if ([ui.length, ui.words, ui.lengthRange, ui.wordsRange, ui.exclude].includes(/** @type {HTMLInputElement} */ (target))) return;
  regenerate();
});
ui.form.addEventListener('submit', (event) => {
  event.preventDefault();
  regenerate();
});
ui.exclude.addEventListener('input', regenerate);
ui.modeInputs.forEach((input) => input.addEventListener('change', regenerate));
ui.regenerate.addEventListener('click', regenerate);
ui.copy.addEventListener('click', copyCurrent);
ui.bulkCreate.addEventListener('click', createBulk);
ui.autoClear.addEventListener('change', () => {
  extraSettings = { ...extraSettings, autoClear: Number(ui.autoClear.value) };
  saveSettings(readSettings());
  if (!readSettings().autoClear) autoClear.cancel();
});
ui.bulkCopy.addEventListener('click', () => copyValue(bulk.join('\n'), `Copied ${bulk.length} lines`));
ui.shortcuts.addEventListener('change', () => {
  extraSettings = { ...extraSettings, shortcuts: ui.shortcuts.checked };
  saveSettings(readSettings());
});

document.addEventListener('keydown', (event) => {
  const selection = window.getSelection();
  const action = shortcutFor({
    key: event.key,
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    altKey: event.altKey,
    repeat: event.repeat,
    inField: isTextField(/** @type {HTMLInputElement | null} */ (event.target)),
    hasSelection: Boolean(selection && !selection.isCollapsed),
    singleKeys: ui.shortcuts.checked,
  });
  if (!action) return;
  event.preventDefault();
  if (action === 'regenerate') regenerate();
  else copyCurrent();
});

ui.count.addEventListener('keydown', (event) => {
  if (event.key === 'Enter') createBulk();
});

writeSettings(loadSettings());
regenerate();
