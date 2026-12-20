const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { fixture } = require('./helpers/business-cycle.cjs');
const core = require('../app/finance-core');
const M = require('../app/workdesk-model');
const { ref } = M;
const payment = ref('cash', 'incoming'),
  a = ref('realizations', 'a'),
  b = ref('realizations', 'b');
function setup() {
  const { finance: f, warehouse: w } = fixture();
  const deal = f.deals[0],
    org = deal.org,
    projectKey = core.dealKey(deal);
  const incoming = {
    _id: 'incoming',
    type: 'in',
    org,
    projectKey,
    date: '2026-10-19',
    amount: 20000,
    customerId: deal.customerId,
  };
  f.cash.push(incoming);
  f.realizations.push(...['a', 'b'].map((_id) => ({ _id, projectKey, org, amount: 20000, date: '2026-10-10' })));
  const view = (filter) => M.snapshot(f, w, filter || '', '2026-10-22');
  return { f, w, deal, incoming, view, org, projectKey };
}
test('all live routes are reachable from the directory and all six workspaces', () => {
  const html = fs.readFileSync(require.resolve('../app/index.html'), 'utf8');
  const map = html
    .match(/const sectionMap=\{([^}]+)\}/)[1]
    .split(',')
    .map((p) => p.slice(0, p.lastIndexOf(':')).replaceAll("'", ''));
  assert.deepEqual(Object.keys(M.routes).sort(), map.sort());
  assert.deepEqual(M.groups.flatMap((g) => g[1]).sort(), map);
  assert.equal(Object.keys(M.desks).length, 6);
  for (const [, , nav] of Object.values(M.desks)) for (const r of nav) assert.ok(M.routes[r]);
});
test('allocation is reversible and does not change cash, debt or profit', () => {
  const { f, incoming, view } = setup();
  const amounts = () => [
    core.ownerDebtSnapshot(f),
    core.ownerPeriodSnapshot(f, { from: '2026-10-01', to: '2026-10-31' }).result,
    core.cashFlow(f.cash),
  ];
  const before = JSON.stringify(f),
    values = amounts();
  assert.equal(view().pending.length, 1);
  incoming.actLinks = M.allocation(
    view(),
    payment,
    new Map([
      [a, '10 100,50'],
      [b, '9899.50'],
    ]),
  );
  const v = view();
  assert.equal(v.byAct.get(a), 1010050n);
  assert.equal(v.byAct.get(b), 989950n);
  assert.equal(v.pending.length, 0);
  assert.ok(v.docs.get(payment).links.has(a) && v.docs.get(a).links.has(payment));
  assert.deepEqual(amounts(), values);
  delete incoming.actLinks;
  assert.equal(JSON.stringify(f), before);
});
test('different project, payer, organization, invalid precision and over-allocation are rejected', () => {
  const { f, incoming, view } = setup();
  for (const x of ['20000.01', '10.001', '-1', 'abc'])
    assert.throws(() => M.allocation(view(), payment, new Map([[a, x]])));
  assert.throws(() =>
    M.allocation(
      view(),
      payment,
      new Map([
        [a, 19999],
        [b, 2],
      ]),
    ),
  );
  assert.throws(() => M.allocation(view(), payment, new Map([['missing', 1]])));
  assert.equal(view(f.deals[1].org).docs.has(payment), false);
  incoming.customerId = 'other';
  assert.equal(view().choices(payment).length, 0);
  assert.equal(view().conflicts.has(payment), true);
  incoming.customerId = 'customer';
  f.realizations[0].org = f.deals[1].org;
  assert.throws(() => M.allocation(view(), payment, new Map([[a, 1]])));
});
test('project splits take precedence and caps cannot be borrowed from another project', () => {
  const { f, view, deal, incoming, projectKey } = setup();
  const other = { ...deal, _id: 'two', order1c: '2' };
  f.deals.push(other);
  f.realizations[1].projectKey = core.dealKey(other);
  incoming.allocations = [
    { projectKey, amount: 7000 },
    { projectKey: core.dealKey(other), amount: 13000 },
  ];
  const v = view();
  assert.equal(v.choices(payment).length, 2);
  assert.throws(() => M.allocation(v, payment, new Map([[a, '7000.01']])));
  incoming.actLinks = M.allocation(
    v,
    payment,
    new Map([
      [a, 7000],
      [b, 13000],
    ]),
  );
  assert.equal(view().byPayment.get(payment), 2000000n);
  f.realizations[1].projectKey = projectKey;
  assert.ok(view().conflicts.has(payment));
  assert.equal(view().byPayment.has(payment), false);
});
test('existing payments limit the act, later changes invalidate stale matches', () => {
  const { f, incoming, view } = setup();
  f.cash.push({ ...incoming, _id: 'next' });
  incoming.actLinks = M.allocation(view(), payment, new Map([[a, 18000]]));
  const next = ref('cash', 'next');
  assert.throws(() => M.allocation(view(), next, new Map([[a, 2001]])));
  f.cash[1].actLinks = M.allocation(view(), next, new Map([[a, 2000]]));
  assert.equal(view().byAct.get(a), 2000000n);
  f.realizations[0].amount = 19000;
  const invalid = view();
  assert.equal(invalid.conflicts.size, 2);
  assert.equal(invalid.byAct.has(a), false);
});
test('supplier link and project issue point back to exact records', () => {
  const { f, w, view, deal, org, projectKey } = setup();
  f.expenses.push({ _id: 'vendor', supplierId: 'supplier', org, amount: 1000, projectKey, date: '2026-10-02' });
  f.cash.push({
    _id: 'out',
    org,
    customerId: 'supplier',
    type: 'out',
    amount: 600,
    supplierAllocations: [{ documentKey: 'expenses:vendor', amount: 600 }],
  });
  w.projectIssues = [{ id: 'one', org, dealId: deal._id, closed: false, lines: [] }];
  const v = view(),
    out = ref('cash', 'out'),
    bill = ref('expenses', 'vendor');
  assert.ok(v.docs.get(out).links.has(bill));
  assert.ok(v.docs.get(bill).links.has(out));
  assert.equal(v.docs.get(bill).payable.remaining, 40000n);
  assert.equal(v.open.length, 1);
  assert.ok(v.docs.get(ref('deals', deal._id)).links.has(ref('issue', 'one')));
  w.projectIssues[0].closed = true;
  assert.equal(view().open.length, 0);
});
test('crew inventory stays with the crew when only part of the issued kit came from the warehouse', () => {
  const line = { issued: 5, fromCrew: 2, warehouseQty: 3 };
  assert.equal(M.returnQty(line, 1), 3);
  assert.equal(M.returnQty(line, 4), 1);
  assert.equal(M.returnQty({ issued: 5 }, 4), 1);
  assert.equal(M.returnQty(line, 5), 0);
});
