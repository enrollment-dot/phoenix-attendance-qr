import test from 'node:test';
import assert from 'node:assert/strict';
import { isIOS, saveFile } from '../src/download.js';

test('isIOS detects iPhone and iPadOS, not desktop', () => {
  assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)' }), true);
  assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 5 }), true);
  assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (Macintosh)', platform: 'MacIntel', maxTouchPoints: 0 }), false);
  assert.equal(isIOS({ userAgent: 'Mozilla/5.0 (Windows NT 10.0)' }), false);
});

test('iOS saveFile uses native share sheet with a File', async () => {
  let shared = null;
  const nav = {
    userAgent: 'iPhone',
    canShare: ({ files }) => files.length === 1,
    share: async (payload) => { shared = payload; },
  };
  const result = await saveFile(new Blob(['x'], { type: 'image/png' }), 'ylp-1.png', { navigator: nav });
  assert.equal(result, 'shared');
  assert.equal(shared.files[0].name, 'ylp-1.png');
  assert.equal(shared.files[0].type, 'image/png');
});

test('desktop saveFile uses appended anchor download', async () => {
  const calls = [];
  const anchor = { click: () => calls.push('click'), remove: () => calls.push('remove') };
  const doc = {
    createElement: () => anchor,
    body: { appendChild: () => calls.push('append') },
  };
  const urlApi = { createObjectURL: () => 'blob:test', revokeObjectURL: () => {} };
  const result = await saveFile(new Blob(['a,b'], { type: 'text/csv' }), 'sifer-lab-attendance.csv', {
    navigator: { userAgent: 'Windows' }, document: doc, URL: urlApi,
  });
  assert.equal(result, 'downloaded');
  assert.equal(anchor.download, 'sifer-lab-attendance.csv');
  assert.deepEqual(calls, ['append', 'click', 'remove']);
});
