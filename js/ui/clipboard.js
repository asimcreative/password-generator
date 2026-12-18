import { clearDecision, countdownText } from '../lib/clipboard.js';

/**
 * Reads the clipboard only if permission is already granted, so the timer
 * never triggers a surprise permission prompt. Returns null when the
 * content cannot be read.
 *
 * @returns {Promise<string | null>}
 */
async function readIfAllowed() {
  try {
    const status = await navigator.permissions.query(/** @type {PermissionDescriptor} */ ({ name: 'clipboard-read' }));
    if (status.state !== 'granted') return null;
    return await navigator.clipboard.readText();
  } catch {
    return null;
  }
}

/**
 * Optional clipboard auto-clear. Call track() after every copy; the
 * previous timer is replaced.
 *
 * The visible status shows a ticking countdown. Screen readers only hear
 * the start and the outcome, through `announce`, not every second.
 *
 * @param {{ status: HTMLElement, delay: () => number, announce: (message: string) => void }} options
 */
export function createAutoClear({ status, delay, announce }) {
  /** @type {ReturnType<typeof setInterval> | undefined} */
  let interval;
  let copied = '';
  let deadline = 0;
  /** @type {(() => void) | null} */
  let pendingFocus = null;
  // Bumped by every copy and cancel, so a clear that is still waiting on the
  // clipboard can tell it has been overtaken and must not touch the new state.
  let generation = 0;

  function stop() {
    clearInterval(interval);
    interval = undefined;
    if (pendingFocus) {
      window.removeEventListener('focus', pendingFocus);
      pendingFocus = null;
    }
  }

  /** @param {string} message */
  function report(message) {
    status.textContent = message;
    announce(message);
  }

  async function clearNow() {
    if (!navigator.clipboard || !window.isSecureContext) {
      report('This browser does not let the page clear the clipboard here.');
      return;
    }
    const run = generation;
    const current = await readIfAllowed();
    if (run !== generation) return;
    const decision = clearDecision(current, copied);
    if (decision === 'keep') {
      report('You copied something else since, so the clipboard was left alone.');
      copied = '';
      return;
    }
    try {
      await navigator.clipboard.writeText('');
      if (run !== generation) return;
      report('Clipboard cleared.');
      copied = '';
    } catch {
      if (run !== generation) return;
      // Writing needs the page to have focus. Try again when it comes back.
      report('The clipboard will be cleared when you return to this tab.');
      pendingFocus = () => {
        pendingFocus = null;
        clearNow();
      };
      window.addEventListener('focus', pendingFocus, { once: true });
    }
  }

  function tick() {
    const left = (deadline - Date.now()) / 1000;
    if (left <= 0) {
      stop();
      clearNow();
      return;
    }
    status.textContent = countdownText(left);
  }

  return {
    /** @param {string} value */
    track(value) {
      stop();
      generation += 1;
      const seconds = delay();
      if (!seconds) {
        status.textContent = '';
        return;
      }
      copied = value;
      deadline = Date.now() + seconds * 1000;
      tick();
      announce(countdownText(seconds));
      interval = setInterval(tick, 1000);
    },
    cancel() {
      stop();
      generation += 1;
      copied = '';
      status.textContent = '';
    },
  };
}
