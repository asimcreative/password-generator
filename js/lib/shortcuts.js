/**
 * Maps a key press to an action.
 *
 * Ctrl+Enter (Cmd+Enter on a Mac) always makes a new value, even inside a
 * field. Single-key shortcuts (R, C) can be turned off, never fire while
 * typing in a field or with a modifier held, and ignore key repeat. C also
 * stays out of the way when text is selected, so selecting and copying by
 * hand keeps working.
 *
 * @typedef {object} KeyInfo
 * @property {string} key
 * @property {boolean} [ctrlKey]
 * @property {boolean} [metaKey]
 * @property {boolean} [altKey]
 * @property {boolean} [repeat]
 * @property {boolean} [inField]       Focus is in a text-like field.
 * @property {boolean} [hasSelection]  Some page text is selected.
 * @property {boolean} [singleKeys]    Single-key shortcuts are enabled.
 *
 * @param {KeyInfo} info
 * @returns {'regenerate' | 'copy' | null}
 */
export function shortcutFor(info) {
  const mod = Boolean(info.ctrlKey || info.metaKey);
  if (mod && !info.altKey && info.key === 'Enter') return 'regenerate';
  if (mod || info.altKey) return null;
  if (!info.singleKeys || info.inField || info.repeat) return null;

  const key = info.key.toLowerCase();
  if (key === 'r') return 'regenerate';
  if (key === 'c' && !info.hasSelection) return 'copy';
  return null;
}

/** Input types where letters are typed rather than toggled. */
const TEXT_INPUTS = new Set(['text', 'number', 'search', 'email', 'url', 'tel', 'password']);

/**
 * @param {{ tagName?: string, type?: string, isContentEditable?: boolean } | null} el
 */
export function isTextField(el) {
  if (!el || !el.tagName) return false;
  const tag = el.tagName.toUpperCase();
  if (tag === 'TEXTAREA' || tag === 'SELECT') return true;
  if (tag === 'INPUT') return TEXT_INPUTS.has((el.type || 'text').toLowerCase());
  return Boolean(el.isContentEditable);
}
