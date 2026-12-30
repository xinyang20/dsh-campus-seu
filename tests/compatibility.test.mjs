import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import test from 'node:test';
import { assertCordisPeer } from '../scripts/compatibility.mjs';

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
// Use the same compatibility gate as the installed DSH, including prerelease handling.
const require = createRequire(import.meta.resolve('@deepseek-ai/dsh/package.json'));
const { evaluatePluginCompatibility, getDshRuntimeVersion } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-app-boot')).href);

test('Cordis peer checks accept prerelease patches within the installed range', () => {
  const range = manifest.peerDependencies['@deepseek-ai/cordis'];
  for (const version of ['4.3.0', '4.3.1-alpha.1', '4.3.1-beta.1', '4.3.1-rc.1', '4.3.1']) {
    assertCordisPeer(range, version);
  }
  assertCordisPeer('~4.2.0-alpha.1', '4.2.0-alpha.1');
});

test('Cordis peer checks preserve lower bounds and exclude the next release line', () => {
  for (const version of ['4.3.0-alpha.1', '4.4.0-alpha.1', '4.4.0', '5.0.0']) {
    assert.throws(() => assertCordisPeer('~4.3.0', version), /Cordis peer mismatch/);
  }
  assert.throws(() => assertCordisPeer('~4.2.0-alpha.1', '4.2.0-alpha.0'), /Cordis peer mismatch/);
});

test('Cordis checks reject missing or invalid peer ranges and host versions', () => {
  for (const value of [undefined, '', '  ', 'invalid']) {
    assert.throws(() => assertCordisPeer(value, '4.3.1-alpha.1'), /Cordis peer mismatch/);
    assert.throws(() => assertCordisPeer('~4.3.0', value), /Cordis peer mismatch/);
  }
});

test('the release manifest passes the installed DSH compatibility gate without exemptions', () => {
  assert.equal(getDshRuntimeVersion(), manifest.devDependencies['@deepseek-ai/dsh']);
  assert.equal(evaluatePluginCompatibility(manifest), undefined);
});

for (const runtimeVersion of [
  '0.2.1-rc.2', '0.2.1-rc.3', '0.2.1', '0.2.2-rc.1', '0.2.2', '0.2.3-alpha.2', '0.2.3-alpha.4', '0.2.4-alpha.1',
  '0.3.0-rc.1', '0.3.0-rc.5', '0.3.0', '0.3.1-alpha.1', '0.4.0-rc.1', '0.4.0', '0.4.1-alpha.1', '0.5.0-alpha.1', '0.5.0', '1.0.0',
]) {
  test(`the declared support range admits ${runtimeVersion} through both engines and peers`, () => {
    assert.equal(evaluatePluginCompatibility(manifest, {}, runtimeVersion), undefined);
    const peerManifest = { ...manifest, engines: { node: manifest.engines.node } };
    assert.equal(evaluatePluginCompatibility(peerManifest, {}, runtimeVersion), undefined);
  });
}

for (const runtimeVersion of ['0.2.0-rc.2', '0.2.1-rc.1', '0.2.2-alpha.1', '0.2.3-alpha.1', '0.3.0-alpha.1', '0.4.0-alpha.3']) {
  test(`the declared support range rejects ${runtimeVersion} without exemptions`, () => {
    const issue = evaluatePluginCompatibility(manifest, {}, runtimeVersion);
    assert.ok(issue);
    assert.equal(issue.exempted, false);
    const peerManifest = { ...manifest, engines: { node: manifest.engines.node } };
    assert.ok(evaluatePluginCompatibility(peerManifest, {}, runtimeVersion));
  });
}

test('v0.3.3 is blocked on 0.2.3-alpha.2 by its engine ceiling', () => {
  const legacy = { name: manifest.name, version: '0.3.3', engines: { dsh: '>=0.2.1-rc.2 <0.2.2-0 || >=0.2.2-rc.1 <0.2.3-0' } };
  const issue = evaluatePluginCompatibility(legacy, {}, '0.2.3-alpha.2');
  assert.deepEqual(issue?.requirements, { 'engines.dsh': legacy.engines.dsh });
  assert.equal(issue.exempted, false);
});

test('the DSH gate reproduces v0.3.2 being rejected on 0.2.2-rc.1', () => {
  const legacy = {
    name: manifest.name,
    version: '0.3.2',
    engines: { dsh: '>=0.2.1-rc.2 <0.2.2-0' },
  };
  const issue = evaluatePluginCompatibility(legacy, {}, '0.2.2-rc.1');
  assert.ok(issue);
  assert.deepEqual(issue.requirements, { 'engines.dsh': legacy.engines.dsh });
  assert.equal(issue.exempted, false);
});

test('the DSH gate reproduces v0.3.1 being rejected on rc.3', () => {
  const legacy = {
    name: manifest.name,
    version: '0.3.1',
    peerDependencies: {
      '@deepseek-ai/dsh-host-webserver': '0.2.1-rc.2',
      '@deepseek-ai/dsh-client-connection': '0.2.1-rc.2',
    },
  };
  const issue = evaluatePluginCompatibility(legacy, {}, '0.2.1-rc.3');
  assert.ok(issue);
  assert.deepEqual(issue.requirements, legacy.peerDependencies);
  assert.equal(issue.exempted, false);
});

test('the DSH gate reproduces the incompatible v0.3.0 host requirements', () => {
  const legacy = {
    name: manifest.name,
    version: '0.3.0',
    peerDependencies: {
      '@deepseek-ai/dsh-host-webserver': '0.2.0-rc.2',
      '@deepseek-ai/dsh-client-connection': '0.2.0-rc.2',
    },
  };
  const issue = evaluatePluginCompatibility(legacy);
  assert.ok(issue);
  assert.deepEqual(issue.requirements, legacy.peerDependencies);
  assert.equal(issue.exempted, false);
});

test('DSH peers share the open engine range', () => {
  for (const name of ['@deepseek-ai/dsh-client-connection', '@deepseek-ai/dsh-host-webserver']) {
    assert.equal(manifest.peerDependencies[name], manifest.engines.dsh);
  }
});
