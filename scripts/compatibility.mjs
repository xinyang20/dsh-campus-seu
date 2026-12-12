import semver from 'semver';

export function supports(range, version) {
  return semver.satisfies(version, range, { includePrerelease: true });
}

export function targetVersions(versions, range) {
  const newest = new Map();
  for (const version of versions) {
    if (!/^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/.test(version) || !semver.valid(version)) continue;
    const key = semver.major(version) + '.' + semver.minor(version);
    if (!newest.has(key) || semver.gt(version, newest.get(key))) newest.set(key, version);
  }
  const ordered = [...newest.values()].sort(semver.compare);
  const supported = ordered.filter(version => supports(range, version));
  if (!supported.length) throw new Error('No supported DSH releases found');
  const next = ordered.find(version => semver.gt(version, supported.at(-1)));
  return next ? [...supported, next] : supported;
}

export function proposeRange(manifest, version) {
  const range = manifest.engines.dsh;
  if (!semver.valid(version) || version !== semver.valid(version)) throw new Error('Invalid DSH version');
  if (supports(range, version)) return false;
  // A probe may only advance the upper boundary. Preserve intentional gaps.
  if (!semver.gtr(version, range, { includePrerelease: true })) throw new Error('Refusing to reopen an excluded DSH version');
  const upper = `${semver.major(version)}.${semver.minor(version) + 1}.0-0`;
  manifest.engines.dsh = `${range} || >=${version} <${upper}`;
  for (const key of Object.keys(manifest.peerDependencies)) {
    if (/^@deepseek-ai\/dsh(?:-|$)/.test(key)) {
      if (manifest.peerDependencies[key] !== range) throw new Error('Review non-uniform DSH peer ranges');
      manifest.peerDependencies[key] = manifest.engines.dsh;
    }
  }
  return true;
}
