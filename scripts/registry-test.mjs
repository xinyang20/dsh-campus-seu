// Serve only two local tarballs to a disposable DSH profile. No writes to any registry.
import { createServer } from 'node:http';
import { execFileSync, spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { once } from 'node:events';
import assert from 'node:assert/strict';
import semver from 'semver';

const { name, version } = JSON.parse(await readFile('package.json', 'utf8'));
const previous = process.argv[2];
const runtime = process.argv[3] ?? '0.4.0-rc.1';
assert.ok(semver.valid(previous) && semver.lt(previous, version) && semver.valid(runtime));
const versions = {};
const files = new Map();
const server = createServer((req, res) => {
  const pathname = new URL(req.url, 'http://localhost').pathname;
  if (files.has(pathname)) return res.end(files.get(pathname));
  if (pathname !== '/' + name) { res.writeHead(404); return res.end('{}'); }
  res.setHeader('Content-Type', 'application/json');
  res.end(JSON.stringify({ name, 'dist-tags': { latest: version }, versions }));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
try {
  const registry = 'http://127.0.0.1:' + server.address().port + '/';
  for (const v of [previous, version]) {
    const path = '.runtime/dist/' + name + '-' + v + '.tgz';
    const pkg = JSON.parse(execFileSync('tar', ['-xOzf', path, 'package/package.json']));
    assert.equal(pkg.name, name);
    assert.equal(pkg.version, v);
    files.set('/' + v + '.tgz', await readFile(path));
    versions[v] = { ...pkg, dist: { tarball: registry + v + '.tgz' } };
  }
  const child = spawn(process.execPath, ['scripts/verify-package.mjs', name + '@' + previous,
    '.runtime/hosts/' + runtime + '/node_modules/@deepseek-ai/dsh'], {
    stdio: 'inherit', env: { ...process.env, DSH_CHECK_BROWSER: '1', DSH_PACKAGE_VERSION: previous,
      DSH_FIXTURE_REGISTRY: registry, DSH_FIXTURE_TARGET: version },
  });
  const [code] = await once(child, 'exit');
  assert.equal(code, 0);
} finally { server.close(); }
