/**
 * Decides whether the clipboard should be cleared when the auto-clear timer
 * runs out.
 *
 * `current` is what the clipboard holds now, or null when the browser does
 * not let the page read it. If it can be read and the visitor has copied
 * something else since, it is left alone. If it cannot be read there is no
 * way to tell, so it is cleared, which is what the visitor asked for.
 *
 * Some systems turn "\n" into "\r\n" on the way into the clipboard, so line
 * endings are ignored when comparing.
 *
 * @param {string | null} current
 * @param {string} copied
 * @returns {'clear' | 'keep'}
 */
export function clearDecision(current, copied) {
  if (current === null) return 'clear';
  return normalizeNewlines(current) === normalizeNewlines(copied) ? 'clear' : 'keep';
}

/** @param {string} text */
export function normalizeNewlines(text) {
  return text.replace(/\r\n?/g, '\n');
}

/**
 * @param {number} secondsLeft
 */
export function countdownText(secondsLeft) {
  const s = Math.max(0, Math.ceil(secondsLeft));
  return `Clipboard will be cleared in ${s} second${s === 1 ? '' : 's'}.`;
}
