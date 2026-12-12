import { listBundles } from './compatibility.js';
import { PLUGIN_ID } from './lifecycle.js';

const repository = 'xinyang20/dsh-campus-seu';
const releaseId = /^v(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})\.(0|[1-9]\d{0,8})$/;
const compare = new Intl.Collator('en', { numeric: true }).compare;

export function releaseVersions(releases) {
  const versions = new Set();
  for (const release of releases) {
    if (release.draft || release.prerelease || !releaseId.test(release.tag_name)) continue;
    const version = release.tag_name.slice(1);
    if (release.assets?.some(asset => asset.name === `${PLUGIN_ID}-${version}.tgz` && asset.state === 'uploaded')) versions.add(version);
  }
  return [...versions].sort((a, b) => compare(b, a));
}

export function installSource(version, previous) {
  if (!releaseId.test('v' + version)) throw new Error('无效的插件版本。');
  const tag = `github:${repository}#v${version}`;
  if (previous !== tag) return tag;
  return `https://github.com/${repository}/releases/download/v${version}/${PLUGIN_ID}-${version}.tgz`;
}

// Keep a single operation alive across settings navigation and component remounts.
export function createUpdater(current) {
  let manager;
  let state = { current, versions: [], selected: '', busy: '', message: '', error: '' };
  const listeners = new Set();
  function patch(values) {
    state = { ...state, ...values };
    for (const listener of listeners) listener();
  }
  async function check() {
    if (state.busy || state.pending) return;
    patch({ busy: 'checking', error: '', message: '正在查询 GitHub 发布版本…' });
    try {
      const response = await fetch(`https://api.github.com/repos/${repository}/releases?per_page=100`, {
        credentials: 'omit', referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(15000),
      });
      if (!response.ok) throw new Error();
      const versions = releaseVersions(await response.json());
      const selected = versions.find(version => compare(version, current) > 0) ?? (versions.includes(current) ? current : '');
      patch({ versions, selected, message: !versions.length ? '暂无可安装的正式版。' :
        selected && selected !== current ? `发现新版本 v${selected}。` : '已获取正式版本，可选择版本重新安装。' });
    } catch {
      patch({ error: '无法读取 GitHub 版本列表，请稍后重试。', message: '' });
    } finally { patch({ busy: '' }); }
  }
  async function install() {
    const { selected } = state;
    if (state.busy || state.pending || !state.versions.includes(selected)) return;
    const service = manager;
    if (!service) return patch({ error: '当前连接无插件管理权限，请在本机 DSH 中操作。', message: '' });
    patch({ busy: 'installing', message: `正在安装 v${selected}，请保持 DSH 运行…`, error: '' });
    try {
      const listing = await listBundles(service);
      if (!listing.ok) throw new Error('无法读取已安装插件，请检查插件管理权限。');
      const installed = listing.value.find(bundle => bundle.name === PLUGIN_ID);
      if (!installed?.installed || !installed.enabled || installed.readOnlyReason) throw new Error('当前插件无法在此配置中更新。');
      const spec = installSource(selected, installed.source);
      const reply = await service.installBundle(spec, {
        enabled: true, requestId: crypto.randomUUID(), expected: { name: PLUGIN_ID, version: selected },
      });
      if (!reply.ok) throw new Error('未收到安装结果，请先在插件管理中核对当前版本。');
      const result = reply.value;
      if (result.error?.code === 'incompatible-version') throw new Error('该版本与当前 DSH 不兼容，请选择其他版本。');
      if (result.application === 'cancelled') throw new Error('已取消安装。');
      if (!['applied', 'restart-required'].includes(result.application)) {
        throw new Error('安装未完成，请在 DSH 插件管理中查看详情。');
      }
      const after = await listBundles(service);
      const actual = after.ok && after.value.find(bundle => bundle.name === PLUGIN_ID);
      if (!actual?.installed || !actual.enabled || actual.version !== selected || actual.error) {
        throw new Error('无法确认已安装的版本，请在插件管理中核对。');
      }
      patch({ message: `已安装 v${selected}。` + (result.application === 'restart-required' ? '请重启 DSH 生效。' : '请刷新页面加载新版本。'), pending: true });
    } catch (error) {
      patch({ error: error.message || '安装中断，请先在插件管理中核对版本。', message: '' });
    } finally { patch({ busy: '' }); }
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    connect(service) { manager = service; return () => { if (manager === service) manager = undefined; }; },
    select(selected) { if (!state.busy && !state.pending && state.versions.includes(selected)) patch({ selected, error: '', message: '' }); },
    check, install,
  };
}
