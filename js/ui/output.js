import { setOf } from '../lib/charsets.js';

const CLASS_FOR = { digits: 'c-digit', symbols: 'c-symbol' };

/**
 * Shows the result. In password mode digits and symbols get their own
 * colour so similar characters are easier to tell apart; runs of the same
 * kind share one span to keep the DOM small. Text is only ever set with
 * textContent.
 *
 * @param {HTMLElement} el
 * @param {string} text
 * @param {'password' | 'passphrase'} mode
 */
export function renderResult(el, text, mode) {
  el.replaceChildren();
  el.classList.toggle('is-phrase', mode === 'passphrase');
  el.setAttribute('aria-label', mode === 'passphrase' ? 'Current passphrase' : 'Current password');

  if (mode === 'passphrase') {
    el.textContent = text;
  } else {
    /** @type {string | undefined} */
    let currentClass;
    let run = '';
    const flush = () => {
      if (!run) return;
      if (currentClass) {
        const span = document.createElement('span');
        span.className = currentClass;
        span.textContent = run;
        el.append(span);
      } else {
        el.append(run);
      }
      run = '';
    };
    for (const char of text) {
      const id = setOf(char);
      const cls = id === 'digits' || id === 'symbols' ? CLASS_FOR[id] : undefined;
      if (cls !== currentClass) {
        flush();
        currentClass = cls;
      }
      run += char;
    }
    flush();
  }

  // Restart the short fade so a new value is noticeable.
  el.classList.remove('is-fresh');
  void el.offsetWidth;
  el.classList.add('is-fresh');
}

/**
 * @typedef {object} StrengthView
 * @property {HTMLElement} root
 * @property {HTMLElement} label
 * @property {HTMLElement} bits
 * @property {HTMLElement} time
 * @property {HTMLElement} summary  Screen reader text for the whole meter.
 */

/**
 * @param {StrengthView} view
 * @param {{ level: number, label: string, bits: number, time: string } | null} data
 */
export function renderStrength(view, data) {
  if (!data) {
    view.root.removeAttribute('data-level');
    view.label.textContent = '-';
    view.bits.textContent = '0';
    view.time.textContent = '-';
    view.summary.textContent = 'No strength estimate.';
    return;
  }
  view.root.dataset.level = String(data.level);
  view.label.textContent = data.label;
  view.bits.textContent = data.bits.toFixed(1);
  view.time.textContent = data.time;
  view.summary.textContent = `Strength: ${data.label}, ${data.bits.toFixed(1)} bits of entropy.`;
}
