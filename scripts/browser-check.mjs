import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';

export async function checkBrowser(origin, cookie) {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    const page = await browser.newPage({ locale: 'zh-CN', colorScheme: 'light' });
    page.setDefaultTimeout(12000);
    const separator = cookie.indexOf('=');
    await page.context().addCookies([{ url: origin, name: cookie.slice(0, separator), value: cookie.slice(separator + 1) }]);
    await page.goto(origin, { waitUntil: 'domcontentloaded' });
    const hero = page.locator('.dsh-seu-hero');
    const button = name => page.getByRole('button', { name, exact: true });
    const toggle = name => page.getByRole('switch', { name, exact: true });
    await hero.waitFor();
    await hero.locator('img').evaluateAll(images => Promise.all(images.map(image => image.decode())));
    for (const label of ['继续', '关闭']) {
      const control = page.getByRole('dialog').getByRole('button', { name: label, exact: true }).first();
      await control.waitFor({ timeout: 1800 }).catch(() => {});
      if (await control.isVisible()) await control.click();
    }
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
    await button('检查更新').waitFor();
    if (process.env.DSH_INSTALL_RELEASE) {
      await button('检查更新').click();
      await page.getByLabel('选择插件版本').selectOption(process.env.DSH_INSTALL_RELEASE, { timeout: 20000 });
      const target = process.env.DSH_INSTALL_RELEASE;
      await page.locator('.dsh-seu-install button').click();
      await page.locator('.dsh-seu-progress').waitFor({ state: 'detached', timeout: 150000 });
      // HMR can dispose this panel before installBundle resolves, even when downgrading.
      const error = page.locator('[aria-label=插件更新] [role=alert]');
      if (await error.isVisible()) throw new Error(await error.innerText());
      await page.reload({ waitUntil: 'domcontentloaded' });
      await hero.getByAltText(/四牌楼/).waitFor({ state: 'attached' });
      await hero.getByAltText('叮东挥手相伴').waitFor({ state: 'attached' });
      console.log('Preferences restored after switching to ' + target);
      return;
    }
    // Keep routine CI independent of the GitHub API and never modify a real profile.
    await page.route('https://api.github.com/repos/xinyang20/dsh-campus-seu/releases**', route => route.fulfill({
      json: [{ tag_name: 'v9.9.9', assets: [{ name: 'dsh-campus-seu-9.9.9.tgz', state: 'uploaded' }] }],
    }));
    await button('检查更新').click();
    await page.getByLabel('选择插件版本').waitFor();
    assert.equal(await page.getByLabel('选择插件版本').inputValue(), '9.9.9');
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
  } finally { await browser.close(); }
}
