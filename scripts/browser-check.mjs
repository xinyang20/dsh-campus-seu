import semver from 'semver';
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

export async function checkBrowser(origin, cookie, { registry, version, runtime }) {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ locale: 'zh-CN', colorScheme: 'light' });
    page.setDefaultTimeout(12000);
    const separator = cookie.indexOf('=');
    await page.context().addCookies([{ url: origin, name: cookie.slice(0, separator), value: cookie.slice(separator + 1) }]);
    const github = [];
    await page.route('https://api.github.com/**', route => { github.push(route.request().url()); return route.abort(); });
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    const hero = page.locator('.dsh-seu-hero');
    const button = name => page.getByRole('button', { name, exact: true });
    const toggle = name => page.getByRole('switch', { name, exact: true });
    await hero.waitFor();
    await hero.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    async function dismissWelcome() {
      for (const label of ['继续', '关闭']) {
        const control = page.getByRole('dialog').getByRole('button', { name: label, exact: true }).first();
        await control.waitFor({ timeout: 1800 }).catch(() => {});
        if (await control.isVisible()) await control.click();
      }
    }
    await dismissWelcome();
    await hero.waitFor();
    assert.ok((await hero.boundingBox()).width > 360);
    const expectBackground = color => page.waitForFunction(expected =>
      getComputedStyle(document.querySelector('.dsh-seu-hero')).getPropertyValue('--dsw-alias-bg-base').trim().toLowerCase() === expected, color);
    await expectBackground('#faf9f3');
    await button('账号菜单').click();
    await page.getByRole('menuitem', { name: '设置', exact: true }).click();
    await button('校园主题(SEU)').click();
    await toggle('启用校园主题').click();
    await hero.waitFor({ state: 'detached' });
    await toggle('启用校园主题').click();
    await hero.waitFor({ state: 'attached' });
    await button('展示校区').click();
    await page.getByRole('option', { name: /四牌楼/ }).click();
    await toggle('显示叮东').click();
    await hero.getByAltText('叮东挥手相伴').waitFor({ state: 'attached' });
    await hero.getByAltText(/四牌楼/).waitFor({ state: 'attached' });
    await hero.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    const legacy = semver.lt(version, '0.4.2-0');
    const modernHost = semver.gte(runtime, '0.2.3-alpha.2');
    if (legacy) {
      await button('检查更新').waitFor();
    } else {
      const panel = page.locator('[aria-label="插件更新"]');
      await panel.getByText('当前运行 v' + version, { exact: true }).waitFor();
      if (modernHost) {
        await button('管理插件').waitFor();
        await page.locator(registry ? '[data-update-source="registry"]' : '[data-update-source="manual"],[data-update-source="git"]').waitFor();
      } else {
        await button('管理插件').or(panel.getByText(/手动打开/)).first().waitFor();
      }
    }
    await page.emulateMedia({ colorScheme: 'dark' });
    await expectBackground('#19251e');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.locator('.dsh-seu-settings').waitFor();
    assert.ok(await page.locator('.dsh-seu-settings').evaluate(node => node.scrollWidth <= node.clientWidth + 1));
    await page.keyboard.press('Escape');
    await page.getByRole('dialog').waitFor({ state: 'hidden' });
    // Wait for the sidebar transition to finish before measuring the narrow layout.
    await page.waitForFunction(() => {
      const rect = document.querySelector('.dsh-seu-hero')?.getBoundingClientRect();
      return rect && rect.width > 220 && rect.x >= -1 && rect.right <= window.innerWidth + 1;
    });
    if (!legacy) {
      await page.setViewportSize({ width: 1280, height: 800 });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await hero.getByAltText(/四牌楼/).waitFor();
      await hero.getByAltText('叮东挥手相伴').waitFor();
      await dismissWelcome();
      await button('账号菜单').click();
      await page.getByRole('menuitem', { name: '设置', exact: true }).click();
      await button('校园主题(SEU)').click();
      await button('管理插件').click();
      await page.locator('[data-plugin-detail="dsh-campus-seu"]').waitFor();
      await page.locator('.dsh-seu-settings').waitFor({ state: 'hidden' });
    }
    if (process.env.DSH_FIXTURE_REGISTRY) {
      const target = process.env.DSH_FIXTURE_TARGET;
      if (legacy) {
        await page.setViewportSize({ width: 1280, height: 800 });
        await button('插件').first().click();
        await page.locator('[data-plugin-package="dsh-campus-seu"]').first().click();
      }
      const detail = page.locator('[data-plugin-detail="dsh-campus-seu"]');
      await detail.getByRole('button', { name: '升级到 ' + target }).click({ timeout: 30000 });
      await page.getByRole('dialog').getByRole('button', { name: '更新', exact: true }).click();
      await page.locator('[data-plugin-update="done"]').waitFor({ timeout: 90000 });
      await page.reload({ waitUntil: 'domcontentloaded' });
      await hero.getByAltText(/四牌楼/).waitFor();
      await hero.getByAltText('叮东挥手相伴').waitFor();
      await dismissWelcome();
      await button('账号菜单').click();
      await page.getByRole('menuitem', { name: '设置', exact: true }).click();
      await button('校园主题(SEU)').click();
      await page.locator('[data-update-source="registry"]').getByText('当前运行 v' + target).waitFor();
    }
    assert.deepEqual(github, []);
  } finally { await browser.close(); }
}
