/* Load the actual entry screens locally and deny all external requests. */
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { chromium, webkit } = require('playwright');

const root = path.resolve(__dirname, '..', 'app');
const origin = 'http://arbat.test';
const files = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml'};
const engines = process.env.ARBAT_BROWSER === 'chromium' ? [chromium] : [chromium, webkit];

for (const engine of engines) {
  test(engine.name() + ' shows ARBAT OS throughout sign-in, invitation and password reset', async () => {
    const browser = await engine.launch();
    try {
      for (const [mode, width, heading] of [
        ['login', 320, 'Войдите в рабочую систему'],
        ['invite', 390, 'Завершите первый вход'],
        ['recovery', 1440, 'Установите новый пароль']
      ]) {
        const page = await browser.newPage({viewport:{width,height:820}, reducedMotion:'reduce'});
        const errors = [];
        page.on('pageerror', e => errors.push(e.message));
        await page.route('**/*', route => {
          const url = new URL(route.request().url());
          if (url.origin !== origin || !url.pathname.startsWith('/app/')) return route.abort();
          if (url.pathname === '/app/telemetry.js') return route.fulfill({body:'', contentType:files['.js']});
          const file = path.resolve(root, url.pathname.slice(5) || 'index.html');
          if (!file.startsWith(root + path.sep)) return route.abort();
          return route.fulfill({path:file,contentType:files[path.extname(file)]});
        });
        const setup = mode !== 'login';
        const hash = setup ? '#access_token=local-test-only&type=' + mode : '';
        await page.goto(origin + '/app/' + hash);
        await page.locator('#ab-auth #ab-password').waitFor({state:'visible'});
        await page.evaluate(() => document.fonts.ready);
        assert.equal(await page.title(), 'ARBAT OS');
        assert.equal(await page.locator('#ab-auth h2').innerText(), 'ARBAT OS');
        assert.equal(await page.locator('#ab-auth .os-brand img').evaluate(img => img.naturalWidth > 0), true);
        assert.equal(await page.locator('#ab-message').innerText(), heading);
        assert.equal(await page.locator('#ab-email').isVisible(), !setup);
        assert.equal(await page.locator('#ab-password-confirm').isVisible(), setup);
        assert.equal(await page.locator('#ab-auth .card').evaluate(el => {
          const r = el.getBoundingClientRect();
          return r.left >= 0 && r.right <= innerWidth && el.scrollWidth <= el.clientWidth + 1;
        }), true);
        await page.locator(setup ? '#ab-password' : '#ab-email').focus();
        await page.keyboard.press('Tab');
        assert.equal(await page.evaluate(() => document.activeElement.id), setup ? 'ab-password-confirm' : 'ab-password');
        assert.deepEqual(errors, []);
        await page.close();
      }
    } finally { await browser.close(); }
  });
}
