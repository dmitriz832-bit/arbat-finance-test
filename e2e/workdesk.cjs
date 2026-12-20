/* No external network or work accounts. Use the actual editors and data model. */
const test = require('node:test'),
  assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright'),
  fs = require('node:fs'),
  path = require('node:path');
const { fixture } = require('../tests/helpers/business-cycle.cjs');
const { routes, desks } = require('../app/workdesk-model');
const root = path.resolve(__dirname, '..', 'app'),
  url = 'http://localhost:3377/app/';
const build = () => {
  const { finance: f, warehouse: w } = fixture(),
    org = f.deals[0].org,
    projectKey = org + '::1C#CYCLE-air';
  f.deals.push({ ...f.deals[0], _id: 'south', order1c: '2', name: 'Юг' });
  f.deals[0].name = 'Север';
  f.cash.push({
    _id: 'receipt',
    type: 'in',
    date: '2026-10-17',
    org,
    projectKey,
    walletId: 'air',
    customerId: 'customer',
    articleId: 'in',
    amount: 20000,
    note: 'Оплата объекта',
  });
  f.realizations.push(
    ...['a', 'b'].map((_id) => ({
      _id,
      org,
      projectKey,
      date: '2026-10-11',
      amount: 20000,
      document: 'Акт ' + _id,
      vatRate: 0,
    })),
  );
  return { f, w };
};
async function check(browser, width) {
  const ctx = await browser.newContext({
      viewport: { width, height: 844 },
      reducedMotion: 'reduce',
      locale: 'ru-RU',
      serviceWorkers: 'block',
    }),
    p = await ctx.newPage(),
    errors = [];
  p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => errors.push(e.message));
  await ctx.route('**/*', (r) => {
    const u = new URL(r.request().url());
    if (!u.href.startsWith(url)) return r.abort();
    const file = path.resolve(root, u.pathname.slice(5) || 'index.html');
    if (!file.startsWith(root + path.sep) || !fs.existsSync(file)) return r.abort();
    if (['sync.js', 'auth.js', 'telemetry.js'].includes(path.basename(file)))
      return r.fulfill({ contentType: 'text/javascript', body: '' });
    return r.fulfill({ path: file });
  });
  await ctx.addInitScript(({ f, w }) => {
    const DateBase = Date;
    window.Date = class extends DateBase {
      constructor(...a) {
        super(...(a.length ? a : ['2026-10-26T10:00:00Z']));
      }
      static now() {
        return +new DateBase('2026-10-26T10:00:00Z');
      }
    };
    if (!localStorage.getItem('arbat-finance-demo-live')) {
      localStorage.setItem('arbat-finance-demo-live', JSON.stringify(f));
      localStorage.setItem('arbat-warehouse-v1', JSON.stringify(w));
    }
  }, build());
  const boot = async (query = '', role = 'admin') => {
    await p.goto(url + query, { timeout: 65000 });
    await p.evaluate((role) => {
      const user = { role, user_id: 'local-' + role, email: 'example@example.test' };
      window.abIdentity = user;
      document.body.classList.add('ab-ready');
      window.arbatDeskReady(user, async () => []);
    }, role);
  };
  const click = async (selector) =>
    p
      .locator(selector + ':visible')
      .first()
      .click();
  const money = () => p.evaluate(() => JSON.parse(localStorage.getItem('arbat-finance-demo-live')).cash);
  const pick = async (desk) => {
    await click('#aw-top [data-aw="desks"]');
    await click('#aw-dialog [data-aw="desk:' + desk + '"]');
  };
  try {
    await boot('?ui=work');
    const before = await money();
    for (const [desk, [, title]] of Object.entries(desks)) {
      await pick(desk);
      assert.equal(await p.locator('#aw-heading').innerText(), title);
      assert.equal(await p.evaluate(() => window.abIdentity.role), 'admin');
      assert.equal(await p.locator('#aw-start .aw-focus').count(), 1);
    }
    await pick('accounts');
    await click('#aw-start [data-aw^="match:"]');
    await p.locator('#aw-match input').first().fill('10100,50');
    await p.locator('#aw-match [data-aw^="fill:"]').last().click();
    await click('#aw-match button[type=submit]');
    await p.locator('#aw-dialog [data-aw^="doc:"]').filter({ hasText: 'Акт a' }).first().click();
    assert.match(await p.locator('#aw-dialog').innerText(), /Оплата объекта/);
    await click('#aw-dialog [data-aw=close]');
    const saved = await money();
    assert.equal(saved[0].amount, before[0].amount);
    assert.deepEqual(
      saved[0].actLinks.map((x) => x.amount),
      ['10100.50', '9899.50'],
    );
    await click('#aw-start [data-aw="do:in"]');
    assert.equal(await p.locator('#cashForm [name=type]').inputValue(), 'in');
    await click('.ui-sheet .aw-fold');
    assert.ok(await p.locator('.ui-sheet .aw-folded').count());
    await click('.ui-sheet .aw-fold');
    await click('.ui-sheet [data-sheet-close]');
    await p.locator('.ui-sheet-overlay').waitFor({ state: 'hidden' });
    for (const name of Object.keys(routes)) {
      const result = await p.evaluate(async (route) => {
        window.arbatNavigate(route);
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        return [
          document.querySelector('main.wrap>section.active')?.offsetWidth > 0,
          document.querySelector('#aw-bar')?.offsetWidth > 0,
          document.documentElement.scrollWidth <= innerWidth,
        ];
      }, name);
      assert.deepEqual(result, [true, true, true], name);
    }
    await p.evaluate(() => window.arbatNavigate('cash'));
    await click('[data-arbat-kind=cash][data-arbat-id=receipt]');
    await click('#aw-dialog [data-aw^="split:"]');
    for (const [i, amount] of [7000, 13000].entries()) {
      if (i) await click('#allocAdd');
      const row = p.locator('#allocRows tr').nth(i);
      await row.locator('select').selectOption({ index: i + 1 }, { force: true });
      await row.locator('.alloc-amount').fill(String(amount));
    }
    await click('#allocSave');
    await p.locator('#allocModal.open').waitFor({ state: 'hidden' });
    const split = await money();
    assert.deepEqual(
      split[0].allocations.map((x) => x.amount),
      [7000, 13000],
    );
    await click('#aw-top [data-aw=desks]');
    await click('#aw-dialog [data-aw=classic]');
    assert.equal(await p.locator('#aw-start').isVisible(), false);
    assert.deepEqual(await money(), split);
    await boot();
    assert.equal(await p.locator('#aw-start').isVisible(), false);
    await boot('?ui=work');
    assert.equal(await p.locator('#aw-start').isVisible(), true);
    assert.deepEqual(await money(), split);
    await boot('?ui=classic');
    assert.equal(await p.locator('#aw-start').isVisible(), false);
    assert.deepEqual(await money(), split);
    await boot('', 'accountant');
    assert.equal(await p.locator('#aw-heading').innerText(), desks.accounts[1]);
    assert.equal(await p.locator('#aw-top [data-aw=desks]').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
  }
}
for (const [name, engine, width] of [
  ['chromium', chromium, 1440],
  ['webkit', webkit, 390],
]) {
  if (process.env.ARBAT_BROWSER && process.env.ARBAT_BROWSER !== name) continue;
  test(
    'Workspaces, all modules, payment, split and persistent UI rollback · ' + name,
    { timeout: 360000 },
    async () => {
      const browser = await engine.launch();
      try {
        await check(browser, width);
      } finally {
        await browser.close();
      }
    },
  );
}
