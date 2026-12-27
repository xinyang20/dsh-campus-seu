import React, { useSyncExternalStore } from 'react';

const hints = {
  registry: '已通过 npm 安装。在 DSH 插件详情页检查并确认更新。',
  git: '当前使用固定 Git 提交。通过原仓库更新，或按安装说明手动迁移至 npm。',
  manual: '此来源未提供注册表更新。开发目录请手动维护。切换至 npm 前请先确认目标版本可用，并记下原安装来源。',
  restricted: '当前插件不可修改或未正常加载，请在有管理权限的 DSH 中检查插件状态。',
  unavailable: '无法读取安装来源，请在有管理权限的 DSH 中查看插件详情。',
};

export function UpdatePanel({ updater, close }) {
  const { current, source, canOpen } = useSyncExternalStore(updater.subscribe, updater.getSnapshot);
  return <section className="dsh-seu-setting-group" aria-label="插件更新" data-update-source={source}>
    <div className="dsh-seu-setting-row">
      <span><strong>插件更新</strong><small>当前运行 v{current}</small></span>
      {canOpen && <button className="dsh-seu-button" onClick={() => updater.open(close)}>管理插件</button>}
    </div>
    <p className="dsh-seu-setting-note" role="status">{hints[source]}{!canOpen && '请手动打开「插件 → dsh-campus-seu」。'}</p>
    <p className="dsh-seu-setting-note">
      <a href="https://github.com/xinyang20/dsh-campus-seu/releases" target="_blank" rel="noopener noreferrer">版本记录</a>
      {' · '}
      <a href="https://github.com/xinyang20/dsh-campus-seu#安装" target="_blank" rel="noopener noreferrer">安装与迁移说明</a>
    </p>
  </section>;
}
