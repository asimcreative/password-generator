/**
 * @template {HTMLElement} T
 * @param {string} id
 * @returns {T}
 */
export function byId(id) {
  const el = document.getElementById(id);
  if (!el) throw new Error(`Missing element #${id}`);
  return /** @type {T} */ (el);
}

/**
 * @template {(...args: any[]) => void} F
 * @param {F} fn
 * @param {number} wait
 * @returns {(...args: Parameters<F>) => void}
 */
export function debounce(fn, wait) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  return (...args) => {
    clearTimeout(timer);
    timer = setTimeout(() => fn(...args), wait);
  };
}

/**
 * Writes text to the clipboard. Falls back to a hidden textarea and
 * execCommand where the async Clipboard API is missing (for example on
 * plain http).
 *
 * @param {string} text
 * @returns {Promise<boolean>}
 */
export async function copyText(text) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy path.
  }

  const area = document.createElement('textarea');
  area.value = text;
  area.setAttribute('readonly', '');
  area.style.position = 'fixed';
  area.style.opacity = '0';
  area.style.pointerEvents = 'none';
  document.body.append(area);
  const active = /** @type {HTMLElement | null} */ (document.activeElement);
  area.select();
  let ok = false;
  try {
    ok = document.execCommand('copy');
  } catch {
    ok = false;
  }
  area.remove();
  active?.focus({ preventScroll: true });
  return ok;
}

/**
 * Puts a message in a live region. Screen readers only announce a change, so
 * a message that repeats the current text is cleared first and set a moment
 * later; otherwise the second "Copied to clipboard" would be silent.
 *
 * @param {HTMLElement} region
 * @returns {(message: string) => void}
 */
export function createAnnouncer(region) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  return (message) => {
    clearTimeout(timer);
    if (region.textContent !== message) {
      region.textContent = message;
      return;
    }
    region.textContent = '';
    timer = setTimeout(() => {
      region.textContent = message;
    }, 50);
  };
}

/**
 * Short visual confirmation. Screen readers get the same message through
 * the toast's role="status".
 *
 * @param {HTMLElement} toast
 */
export function createToast(toast) {
  /** @type {ReturnType<typeof setTimeout> | undefined} */
  let timer;
  const say = createAnnouncer(toast);
  return (/** @type {string} */ message) => {
    say(message);
    toast.classList.add('is-visible');
    clearTimeout(timer);
    timer = setTimeout(() => toast.classList.remove('is-visible'), 2200);
  };
}
