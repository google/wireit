/**
 * @license
 * Copyright 2026 Google LLC
 * SPDX-License-Identifier: Apache-2.0
 */

import {test} from 'node:test';
import * as assert from 'node:assert';
import {EventEmitter} from 'node:events';
import {LineMonitor} from '../util/line-monitor.js';
import type {ScriptChildProcess} from '../script-child-process.js';

const fakeChild = () => {
  const stdout = new EventEmitter();
  const stderr = new EventEmitter();
  return {
    stdout,
    stderr,
    child: {stdout, stderr} as unknown as ScriptChildProcess,
  };
};

const settled = async (promise: Promise<unknown>) =>
  Promise.race([
    promise.then(() => true),
    new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 20)),
  ]);

test('matches a complete line', async () => {
  const {child, stdout} = fakeChild();
  const monitor = new LineMonitor(child, /^ready$/);
  stdout.emit('data', 'starting\nready\n');
  assert.deepEqual(await monitor.matched, {ok: true, value: undefined});
});

test('matches an end-anchored pattern on a CRLF line', async () => {
  const {child, stdout} = fakeChild();
  const monitor = new LineMonitor(child, /^Server ready$/);
  stdout.emit('data', 'Server ready\r\n');
  assert.equal(await settled(monitor.matched), true);
  monitor.abort();
});
