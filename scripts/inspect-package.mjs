import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import semver from 'semver';

const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const { name, version } = manifest;
const file = `.runtime/dist/${name}-${version}.tgz`;
assert.equal(name, 'dsh-campus-seu');
assert.equal(semver.valid(version), version);
assert.match(version, /^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/);
if (process.argv[2]) assert.equal(process.argv[2], 'v' + version);
const entries = execFileSync('tar', ['-tzf', file], { encoding: 'utf8' }).trim().split('\n');
const read = entry => execFileSync('tar', ['-xOzf', file, 'package/' + entry]);
const pkg = JSON.parse(read('package.json'));
for (const field of ['name', 'version', 'repository', 'engines', 'peerDependencies', 'dsh', 'exports', 'publishConfig']) {
  assert.deepEqual(pkg[field], manifest[field]);
}
assert.equal(pkg.private, false);
assert.equal(pkg.publishConfig.access, 'public');
assert.equal(pkg.repository.url, 'git+https://github.com/xinyang20/dsh-campus-seu.git');
assert.equal(pkg.dsh.bundle.patch, './cordis.patch.yml');
assert.ok(read('CHANGELOG.md').toString().split('\n').includes('## ' + version));
const tracked = new Set(execFileSync('git', ['ls-files'], { encoding: 'utf8' }).trim().split('\n'));
for (const entry of entries) {
  const path = entry.slice('package/'.length);
  assert.ok(entry === 'package/' + path && tracked.has(path), 'Unexpected file: ' + entry);
  assert.ok(/^(?:src\/[\w/-]+\.jsx?|lib\/client\.js|assets\/[\w.-]+\.(?:jpg|png|md)|docs\/dingdong-generation\.md|package\.json|cordis\.patch\.yml|LICENSE|(?:README|CHANGELOG|NOTICE|ATTRIBUTION)\.md)$/.test(path), entry);
}
for (const entry of [pkg.main, pkg.exports['./client'], pkg.dsh.bundle.patch, 'NOTICE.md', 'ATTRIBUTION.md', 'LICENSE']) {
  assert.deepEqual(read(entry.replace(/^\.\//, '')), await readFile(entry));
}
console.log(file, entries.length, 'files verified');
