import assert from 'node:assert/strict';
import test from 'node:test';
import { createUpdater, updateSource } from '../src/client/updates.js';
import { listBundles } from '../src/client/compatibility.js';
import { targetVersions } from '../scripts/compatibility.mjs';

test('discovery keeps minimum, tags, stable and newest per line, skipping excluded versions', () => {
  const versions = ['0.4.0-alpha.2', '0.3.3', '0.3.2', '0.2.3', '0.2.1-rc.2', '0.5.0-alpha.10', '0.5.0-alpha.2',
    '0.5.0', '0.5.1-beta.1', '0.5.1-rc.1', '1.0.0', '0.3.4', '0.2.0', 'invalid'];
  const tags = { latest: '0.3.2', alpha: '0.5.0-alpha.2', next: '0.5.1-beta.1' };
  const original = [...versions];
  assert.deepEqual(targetVersions(versions, '>=0.2.1-rc.2 <0.3.4-0 || >=0.4.0-rc.1', tags),
    ['0.2.1-rc.2', '0.2.3', '0.3.2', '0.3.3', '0.5.0-alpha.2', '0.5.0', '0.5.1-beta.1', '0.5.1-rc.1', '1.0.0']);
  assert.deepEqual(versions, original);
  assert.throws(() => targetVersions([], '*'));
});

test('only legacy arity errors retry listBundles', async () => {
  assert.equal(await listBundles({ listBundles(...args) {
    if (args.length) throw new Error('client api: pluginManager/listBundles expected 0 argument(s), got 1');
    return 'ok';
  } }), 'ok');
  await assert.rejects(listBundles({ listBundles() { throw new Error('denied'); } }), /denied/);
});

const bundle = { name: 'dsh-campus-seu', installed: true, enabled: true, update: 'registry' };
test('only the host decides which source is updatable', () => {
  assert.equal(updateSource(bundle), 'registry');
  assert.equal(updateSource({ ...bundle, update: 'git' }), 'git');
  assert.equal(updateSource({ ...bundle, update: undefined, source: 'github:owner/repo#v1' }), 'manual');
  for (const change of [{ installed: false }, { enabled: false }, { error: 'failed' }, { readOnlyReason: 'protected' }]) {
    assert.equal(updateSource({ ...bundle, ...change }), 'restricted');
  }
});

test('navigation is optional and closes settings before opening the native detail page', () => {
  const updater = createUpdater('0.4.2');
  const calls = [];
  const open = () => updater.open(() => calls.push('close'));
  open();
  const dispose = updater.navigateWith({ openBundle: name => calls.push(name) });
  open();
  dispose();
  open();
  assert.deepEqual(calls, ['close', bundle.name]);
  assert.equal(updater.getSnapshot().canOpen, false);
});

test('a disconnected manager cannot overwrite new inventory and never writes', async () => {
  const updater = createUpdater('0.4.2');
  const deferred = Promise.withResolvers();
  const unsubscribe = updater.subscribe(() => {});
  const disconnect = updater.connect({ listBundles: () => deferred.promise });
  disconnect();
  const flush = () => new Promise(resolve => setImmediate(resolve));
  updater.connect({ listBundles: () => ({ ok: true, value: [bundle] }) });
  await flush();
  deferred.resolve({ ok: false });
  await flush();
  assert.equal(updater.getSnapshot().source, 'registry');
  for (const listBundles of [() => ({ ok: false }), () => { throw new Error('network'); }]) {
    updater.connect({ listBundles });
    await flush();
    assert.equal(updater.getSnapshot().source, 'unavailable');
  }
  unsubscribe();
});
