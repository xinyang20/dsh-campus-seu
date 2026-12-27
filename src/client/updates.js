import { listBundles } from './compatibility.js';
import { PLUGIN_ID } from './lifecycle.js';

export function updateSource(bundle) {
  if (!bundle?.installed || !bundle.enabled || bundle.readOnlyReason || bundle.error) return 'restricted';
  if (bundle.update === 'registry' || bundle.update === 'git') return bundle.update;
  return 'manual';
}

// Only read inventory while settings are visible. All writes belong to DSH.
export function createUpdater(current) {
  let manager, navigation;
  let generation = 0;
  let state = { current, source: 'unavailable', canOpen: false };
  const listeners = new Set();
  function patch(values) {
    state = { ...state, ...values };
    for (const listener of listeners) listener();
  }
  async function refresh() {
    const ticket = ++generation;
    if (!manager || !listeners.size) return;
    try {
      const reply = await listBundles(manager);
      if (ticket !== generation) return;
      const bundle = reply.ok && reply.value.find(item => item.name === PLUGIN_ID);
      patch({ source: reply.ok ? updateSource(bundle) : 'unavailable' });
    } catch {
      if (ticket === generation) patch({ source: 'unavailable' });
    }
  }
  return {
    getSnapshot: () => state,
    subscribe(listener) {
      listeners.add(listener);
      if (listeners.size === 1) void refresh();
      return () => { listeners.delete(listener); if (!listeners.size) generation++; };
    },
    connect(service) {
      manager = service;
      void refresh();
      return () => {
        if (manager !== service) return;
        manager = undefined;
        generation++;
        patch({ source: 'unavailable' });
      };
    },
    navigateWith(service) {
      navigation = service;
      patch({ canOpen: typeof service?.openBundle === 'function' });
      return () => {
        if (navigation !== service) return;
        navigation = undefined;
        patch({ canOpen: false });
      };
    },
    open(close) {
      if (!state.canOpen) return;
      try {
        close?.();
        navigation.openBundle(PLUGIN_ID);
      } catch { patch({ canOpen: false }); }
    },
  };
}
