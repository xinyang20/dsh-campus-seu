import React, { useSyncExternalStore } from 'react';

export function UpdatePanel({ updater }) {
  const { current, selected, versions, busy, error, message, pending } = useSyncExternalStore(updater.subscribe, updater.getSnapshot);
  const locked = Boolean(busy || pending);
  return <section className="dsh-seu-setting-group" aria-label="插件更新">
    <div className="dsh-seu-setting-row">
      <span><strong>插件更新</strong><small>当前运行 v{current}</small></span>
      <button className="dsh-seu-button" disabled={locked} onClick={updater.check}>检查更新</button>
    </div>
    {versions.length > 0 && <div className="dsh-seu-setting-row dsh-seu-install">
      <select aria-label="选择插件版本" value={selected} disabled={locked} onChange={event => updater.select(event.target.value)}>
        {!selected && <option value="" disabled>选择插件版本</option>}
        {versions.map(version => <option key={version} value={version}>v{version}{version === current ? ' · 当前版本' : ''}</option>)}
      </select>
      <button className="dsh-seu-button" disabled={locked || !selected} onClick={updater.install}>{selected === current ? '重新安装' : '安装所选版本'}</button>
    </div>}
    {busy && <progress aria-label={message} className="dsh-seu-progress" />}
    {(message || error) && <p className={`dsh-seu-setting-note ${error ? 'dsh-seu-setting-error' : ''}`} role={error ? 'alert' : 'status'}>{error || message}</p>}
    {selected && selected !== current && !pending && !busy && <p className="dsh-seu-setting-note">将从 GitHub 安装 v{selected}，由 DSH 检查兼容性。旧版本可能缺少更新入口。</p>}
  </section>;
}
