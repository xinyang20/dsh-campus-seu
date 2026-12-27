import { readFile, writeFile, mkdir, realpath } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import semver from 'semver';
import { supports, targetVersions } from './compatibility.mjs';

const manifest = JSON.parse(await readFile('package.json', 'utf8'));
const [command, version, source = 'candidate', release = manifest.version] = process.argv.slice(2);
const { name } = manifest;
const registry = 'https://registry.npmjs.org/';
async function metadata(pkg) {
  const reply = await fetch(registry + encodeURIComponent(pkg), {
    headers: { accept: 'application/vnd.npm.install-v1+json' }, signal: AbortSignal.timeout(30000),
  });
  if (!reply.ok) throw new Error(pkg + ' registry returned ' + reply.status);
  return reply.json();
}
if (command === 'discover') {
  const dsh = await metadata('@deepseek-ai/dsh');
  console.log(JSON.stringify(targetVersions(Object.keys(dsh.versions), manifest.engines.dsh, dsh['dist-tags'])));
} else if (command === 'latest') {
  const pkg = await metadata(name);
  const latest = pkg['dist-tags'].latest;
  if (!latest || semver.valid(latest) !== latest || !pkg.versions[latest]) throw new Error('Invalid npm latest');
  console.log(latest);
} else if (['test', 'verify'].includes(command) && version && semver.valid(version) === version && supports(manifest.engines.dsh, version)) {
  if (!release || semver.valid(release) !== release) throw new Error('Invalid plugin version');
  const sources = {
    candidate: '.runtime/dist/' + name + '-' + manifest.version + '.tgz',
    npm: name + '@' + release,
    github: 'https://github.com/xinyang20/' + name + '/releases/download/v' + release + '/' + name + '-' + release + '.tgz',
  };
  if (!Object.hasOwn(sources, source) || (command === 'test' && source !== 'candidate')) throw new Error('Invalid source');
  const directory = path.resolve('.runtime/hosts', version);
  const host = path.join(directory, 'node_modules/@deepseek-ai/dsh');
  await mkdir(directory, { recursive: true });
  const dependencies = { '@deepseek-ai/dsh': version };
  const project = { private: true, packageManager: manifest.packageManager, dependencies };
  await writeFile(path.join(directory, 'package.json'), JSON.stringify(project) + '\n');
  run(['--dir', directory, 'install', '--ignore-scripts', '--prefer-offline']);
  const installed = JSON.parse(await readFile(path.join(host, 'package.json'), 'utf8'));
  if (installed.version !== version || (installed.engines?.node && !semver.satisfies(process.version, installed.engines.node))) {
    throw new Error(`DSH ${version} requires Node ${installed.engines?.node}`);
  }
  const hostRequire = createRequire(await realpath(path.join(host, 'package.json')));
  const cordis = hostRequire('@deepseek-ai/cordis/package.json').version;
  console.log('Host:', version, 'Node:', process.version, 'Cordis:', cordis, 'Source:', sources[source]);
  if (command === 'test') {
    run(['run', 'check']);
    run(['pack', '--pack-destination', '.runtime/dist']);
  }
  run(['run', 'verify-package', sources[source], host], {
    DSH_CHECK_BROWSER: '1', DSH_EXPECT_VERSION: version, DSH_PACKAGE_VERSION: release, DSH_CORDIS: cordis,
  });
} else {
  throw new Error('Use discover, latest, test <host> or verify <host> <candidate|npm|github> <plugin-version>');
}

function run(args, extra = {}) {
  const result = spawnSync('pnpm', args, { env: { ...process.env, ...extra }, stdio: 'inherit' });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}
