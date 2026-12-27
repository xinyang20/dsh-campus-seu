// Cordis resolves optional services when their providers become available.
export function connectPluginManager(ctx, updater) {
  ctx.inject(['remote', 'remote.pluginManager'], scope => updater.connect(scope.remote.pluginManager));
  ctx.inject(['pluginNavigation'], scope => updater.navigateWith(scope.pluginNavigation));
}

export function registerOptionalSlot(ctx, options, component, report) {
  try {
    return ctx.slots.inject(options.name, () => {
      try {
        return ctx.slots.register(options, component);
      } catch (error) {
        report(options.name, error);
        return () => {};
      }
    });
  } catch (error) {
    report(options.name, error);
    return () => {};
  }
}

// Remote stubs enforce exact arity even when the newer TypeScript argument is optional.
export async function listBundles(manager) {
  try {
    return await manager.listBundles({});
  } catch (error) {
    if (!/listBundles expected 0 argument/.test(error.message)) throw error;
    return manager.listBundles();
  }
}
