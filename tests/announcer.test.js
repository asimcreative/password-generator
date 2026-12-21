import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAnnouncer, createToast } from '../js/ui/dom.js';

/** A stand-in element that records every text change, like a live region. */
function region() {
  const changes = [];
  let text = '';
  return {
    changes,
    classList: { add() {}, remove() {} },
    get textContent() {
      return text;
    },
    set textContent(value) {
      if (value !== text) changes.push(value);
      text = value;
    },
  };
}

test('a repeated message changes the live region again', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const el = region();
  const say = createAnnouncer(el);

  say('New password ready.');
  say('New password ready.');
  assert.equal(el.textContent, '');
  t.mock.timers.tick(50);
  assert.deepEqual(el.changes, ['New password ready.', '', 'New password ready.']);
});

test('a newer message is not overwritten by a pending repeat', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const el = region();
  const say = createAnnouncer(el);

  say('Copied item 1');
  say('Copied item 1');
  say('Copied item 2');
  t.mock.timers.tick(1000);
  assert.equal(el.textContent, 'Copied item 2');
});

test('the toast announces every copy', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const el = region();
  const toast = createToast(el);

  toast('Copied to clipboard');
  t.mock.timers.tick(5000);
  toast('Copied to clipboard');
  t.mock.timers.tick(5000);
  assert.deepEqual(el.changes, ['Copied to clipboard', '', 'Copied to clipboard']);
});
