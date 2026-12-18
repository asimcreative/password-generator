import assert from 'node:assert/strict';
import { afterEach, beforeEach, mock, test } from 'node:test';
import { createAutoClear } from '../js/ui/clipboard.js';

/** A promise whose outcome the test decides. */
function deferred() {
  /** @type {(value?: any) => void} */
  let resolve = () => {};
  /** @type {(reason?: any) => void} */
  let reject = () => {};
  const promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

const flush = () => new Promise((resolve) => setImmediate(resolve));

/** Lets the countdown run out one interval at a time, as it does in a browser. */
function runOutTimer() {
  for (let second = 0; second < 15; second += 1) mock.timers.tick(1000);
}

/** @type {{ readGranted: boolean, reads: ReturnType<typeof deferred>[], writes: { text: string, result: ReturnType<typeof deferred> }[] }} */
let clipboard;
/** @type {Set<Function>} */
let focusListeners;
const realNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator');

beforeEach(() => {
  mock.timers.enable({ apis: ['setInterval', 'Date'] });
  clipboard = { readGranted: false, reads: [], writes: [] };
  focusListeners = new Set();
  Object.defineProperty(globalThis, 'navigator', {
    configurable: true,
    value: {
      permissions: { query: async () => ({ state: clipboard.readGranted ? 'granted' : 'prompt' }) },
      clipboard: {
        readText() {
          const read = deferred();
          clipboard.reads.push(read);
          return read.promise;
        },
        writeText(text) {
          const result = deferred();
          clipboard.writes.push({ text, result });
          return result.promise;
        },
      },
    },
  });
  globalThis.window = /** @type {any} */ ({
    isSecureContext: true,
    addEventListener: (type, listener) => type === 'focus' && focusListeners.add(listener),
    removeEventListener: (type, listener) => type === 'focus' && focusListeners.delete(listener),
  });
});

afterEach(() => {
  mock.timers.reset();
  if (realNavigator) Object.defineProperty(globalThis, 'navigator', realNavigator);
  delete globalThis.window;
});

function setup() {
  const status = { textContent: '' };
  const autoClear = createAutoClear({ status: /** @type {any} */ (status), delay: () => 15, announce: () => {} });
  return { status, autoClear };
}

test('a copy made while the clipboard is being read is still cleared later', async () => {
  clipboard.readGranted = true;
  const { autoClear } = setup();
  autoClear.track('first');
  runOutTimer();
  await flush();
  assert.equal(clipboard.reads.length, 1, 'the first timer reads the clipboard');

  // The visitor copies a new password before that read returns.
  autoClear.track('second');
  clipboard.reads[0].resolve('first');
  await flush();
  assert.equal(clipboard.writes.length, 0);

  runOutTimer();
  await flush();
  clipboard.reads[1].resolve('second');
  await flush();
  assert.deepEqual(clipboard.writes.map((w) => w.text), [''], 'the second password is cleared on time');
});

test('a copy made while a clear is failing does not leave a stale clear-on-focus behind', async () => {
  const { status, autoClear } = setup();
  autoClear.track('first');
  runOutTimer();
  await flush();
  assert.equal(clipboard.writes.length, 1);

  // The visitor copies a new password, then the old clear fails for lack of focus.
  autoClear.track('second');
  clipboard.writes[0].result.reject(new Error('Document is not focused.'));
  await flush();

  assert.equal(focusListeners.size, 0, 'no listener would clear the new password early');
  assert.equal(status.textContent, 'Clipboard will be cleared in 15 seconds.');
});

test('a clear that fails without focus still retries when the tab gets focus back', async () => {
  const { status, autoClear } = setup();
  autoClear.track('first');
  runOutTimer();
  await flush();
  clipboard.writes[0].result.reject(new Error('Document is not focused.'));
  await flush();
  assert.equal(status.textContent, 'The clipboard will be cleared when you return to this tab.');
  assert.equal(focusListeners.size, 1);

  for (const listener of focusListeners) listener();
  await flush();
  clipboard.writes[1].result.resolve();
  await flush();
  assert.equal(status.textContent, 'Clipboard cleared.');
});
