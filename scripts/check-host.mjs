import { readFile, writeFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import semver from 'semver';
import { proposeRange, supports, targetVersions } from './compatibility.mjs';

const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const [command, version] = process.argv.slice(2);
if (command === 'discover') {
  const reply = await fetch('https://registry.npmjs.org/@deepseek-ai%2fdsh', {
    headers: { accept: 'application/vnd.npm.install-v1+json' }, signal: AbortSignal.timeout(30000),
  });
  if (!reply.ok) throw new Error('DSH registry returned ' + reply.status);
  const versions = Object.keys((await reply.json()).versions);
  console.log(JSON.stringify(targetVersions(versions, manifest.engines.dsh)));
} else if (command === 'propose') {
  if (proposeRange(manifest, version)) await writeFile('package.json', JSON.stringify(manifest, null, 2) + '\n');
} else if (command === 'test' && semver.valid(version) === version && supports(manifest.engines.dsh, version)) {
  const directory = path.resolve('.runtime/hosts', version);
  const host = path.join(directory, 'node_modules/@deepseek-ai/dsh');
  await mkdir(directory, { recursive: true });
  const dependencies = { '@deepseek-ai/dsh': version };
  const project = { private: true, packageManager: manifest.packageManager, dependencies };
  await writeFile(path.join(directory, 'package.json'), JSON.stringify(project) + '\n');
  run(['--dir', directory, 'install', '--ignore-scripts', '--prefer-offline']);
  const installed = JSON.parse(await readFile(path.join(host, 'package.json'), 'utf8'));
  if (installed.version !== version || !semver.satisfies(process.version, installed.engines.node)) {
    throw new Error(`DSH ${version} requires Node ${installed.engines.node}`);
  }
  run(['run', 'check']);
  run(['pack', '--pack-destination', '.runtime/dist']);
  run(['run', 'verify-package', '.runtime/dist', host], { DSH_CHECK_BROWSER: '1', DSH_EXPECT_VERSION: version });
} else {
  throw new Error('Use discover, propose <new-version>, or test <supported-version>');
}

function run(args, extra = {}) {
  const result = spawnSync('pnpm', args, { env: { ...process.env, ...extra }, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
