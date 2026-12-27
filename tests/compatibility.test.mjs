import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import test from 'node:test';

const manifest = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
// Use the same compatibility gate as the installed DSH, including prerelease handling.
const require = createRequire(import.meta.resolve('@deepseek-ai/dsh/package.json'));
const { evaluatePluginCompatibility, getDshRuntimeVersion } = await import(pathToFileURL(require.resolve('@deepseek-ai/dsh-app-boot')).href);

test('the release manifest passes the installed DSH compatibility gate without exemptions', () => {
  assert.equal(getDshRuntimeVersion(), manifest.devDependencies['@deepseek-ai/dsh']);
  assert.equal(evaluatePluginCompatibility(manifest), undefined);
});

for (const runtimeVersion of [
  '0.2.1-rc.2', '0.2.1-rc.3', '0.2.1', '0.2.2-rc.1', '0.2.2', '0.2.3-alpha.2', '0.2.3-alpha.4', '0.2.4-alpha.1',
  '0.3.0-rc.1', '0.3.0-rc.5', '0.3.0', '0.3.1-alpha.1', '0.4.0-rc.1', '0.4.0', '0.4.1-alpha.1',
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

test('the next minor prerelease stays blocked and DSH peer ranges match the engine', () => {
  const upper = manifest.engines.dsh.split(' ').at(-1).slice(1);
  assert.match(upper, /^\d+\.\d+\.0-0$/);
  for (const version of [upper, upper.replace(/-0$/, '-alpha.1'), upper.replace(/-0$/, '')]) {
    assert.ok(evaluatePluginCompatibility(manifest, {}, version));
  }
  for (const name of ['@deepseek-ai/dsh-client-connection', '@deepseek-ai/dsh-host-webserver']) {
    assert.equal(manifest.peerDependencies[name], manifest.engines.dsh);
  }
});
