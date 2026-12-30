import assert from 'node:assert/strict';
import semver from 'semver';

export function supports(range, version) {
  return semver.satisfies(version, range, { includePrerelease: true });
}

export function assertCordisPeer(range, version) {
  // DSH can ship a prerelease of the next Cordis patch within a supported line.
  assert.ok(typeof range === 'string' && range.trim() && supports(range, version),
    `Cordis peer mismatch: host=${version || 'missing'}, peer=${range || 'missing'}`);
}

export function targetVersions(versions, range, tags = {}) {
  const eligible = versions.filter(version =>
    /^\d+\.\d+\.\d+(?:-(?:alpha|beta|rc)\.\d+)?$/.test(version) &&
    semver.valid(version) && supports(range, version)).sort(semver.compare);
  if (!eligible.length) throw new Error('No supported DSH releases found');
  const picks = new Map([['minimum', eligible[0]]]);
  for (const version of eligible) {
    const line = semver.major(version) + '.' + semver.minor(version);
    picks.set(line, version);
    if (!semver.prerelease(version)) picks.set(line + '-stable', version);
  }
  for (const tag of ['latest', 'next', 'alpha']) {
    if (eligible.includes(tags[tag])) picks.set(tag, tags[tag]);
  }
  return [...new Set(picks.values())].sort(semver.compare);
}
