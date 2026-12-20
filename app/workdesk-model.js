/* Work queues and links are projections of the existing ledgers. Monetary values are cents. */
((root, init) => {
  if (typeof module === 'object' && module.exports)
    module.exports = init(require('./finance-core'), require('./payables-model'));
  else root.ArbatDeskModel = init(root.ArbatFinanceCore, root.ArbatPayables);
})(globalThis, (core, payables) => {
  'use strict';
  const routes = {
    overview: 'Сводка',
    cash: 'Движение денег',
    calendar: 'Календарь платежей',
    planning: 'План и прогноз',
    loans: 'Кредиты и займы',
    fixedAssets: 'Имущество',
    obligations: 'Долги и оплаты',
    'expenses:project': 'Расходы проектов',
    'expenses:general': 'Общие расходы',
    deals: 'Сделки и проекты',
    realizations: 'Акты и реализации',
    work: 'Производство',
    'labor:summary': 'Расчёты с командой',
    labor: 'Сотрудники',
    taxes: 'Налоги',
    'materials:summary': 'Склад и резервы',
    'materials:receipt': 'Приходные накладные',
    'materials:movement': 'Выдача и возврат',
    'materials:catalog': 'Остатки и товары',
    'reports:summary': 'Финансовая сводка',
    balance: 'Баланс',
    'reports:cash': 'ДДС',
    'reports:pnl': 'Прибыли и убытки',
    'reports:stock': 'Отчёт по складу',
    settings: 'Настройки',
  };
  // One section can belong to several paths. No route is removed by a preset.
  const groups = [
    ['Деньги', ['cash', 'calendar', 'planning', 'obligations', 'loans', 'fixedAssets']],
    ['Клиенты и проекты', ['deals', 'realizations', 'expenses:project', 'expenses:general']],
    ['Производство и команда', ['work', 'labor', 'labor:summary', 'taxes']],
    [
      'Склад',
      ['materials:summary', 'materials:receipt', 'materials:movement', 'materials:catalog', 'reports:stock'],
    ],
    ['Результат', ['overview', 'reports:summary', 'reports:cash', 'reports:pnl', 'balance']],
    ['Управление', ['settings']],
  ];
  const desks = {
    owner: [
      'Собственник',
      'Состояние бизнеса',
      ['overview', 'reports:pnl', 'reports:cash', 'balance', 'planning'],
      ['overview', 'reports:pnl', 'planning'],
    ],
    director: [
      'Директор',
      'Контроль исполнения',
      ['deals', 'work', 'materials:summary', 'calendar', 'labor:summary'],
      ['planning', 'work', 'obligations'],
    ],
    manager: [
      'Менеджер',
      'Клиенты и сделки',
      ['deals', 'realizations', 'obligations', 'calendar', 'materials:catalog'],
      ['dealForm', 'realizationForm', 'in'],
    ],
    accounts: [
      'Бухгалтер',
      'Расчёты и документы',
      ['cash', 'obligations', 'calendar', 'labor:summary', 'taxes'],
      ['in', 'out', 'import', 'costForm'],
    ],
    stock: [
      'Кладовщик',
      'Движение материалов',
      ['materials:summary', 'materials:receipt', 'materials:movement', 'materials:catalog', 'reports:stock'],
      ['receipt', 'materials:movement', 'materials:catalog'],
    ],
    crew: [
      'Монтажник',
      'Работы на объектах',
      ['work', 'materials:movement', 'deals', 'labor:summary'],
      ['batch', 'materials:movement', 'profile'],
    ],
  };
  const kinds = {
    deals: ['Сделка', 'deals'],
    cash: ['Платёж', 'cash'],
    realizations: ['Акт', 'realizations'],
    expenses: ['Расход проекта', 'expenses:project'],
    costs: ['Общий расход', 'expenses:general'],
    calendar: ['План', 'calendar'],
    labor: ['Начисление', 'labor:summary'],
    workActs: ['Работа', 'work'],
    issue: ['Выдача', 'materials:movement'],
    receipt: ['Накладная', 'materials:receipt'],
    loanContracts: ['Кредит', 'loans'],
    fixedAssets: ['Имущество', 'fixedAssets'],
  };
  const id = (x) => String(x?._id || x?.id || ''),
    list = (x) => (Array.isArray(x) ? x : []),
    ref = (kind, key) => JSON.stringify([kind, String(key)]);
  const amount = (x) => {
    try {
      return core.cents(x);
    } catch {
      return null;
    }
  };
  const sum = (rows) => rows.reduce((s, x) => s + x.amount, 0n);
  function projectParts(payment) {
    const shares = Array.isArray(payment.allocations) ? payment.allocations : payment.projectAllocations;
    if (shares?.length) return list(shares).map((s) => ({ projectKey: s.projectKey, amount: amount(s.amount) }));
    return payment.projectKey ? [{ projectKey: payment.projectKey, amount: amount(payment.amount) }] : [];
  }
  function snapshot(data, warehouse, org, day) {
    const docs = new Map(),
      duplicate = new Set(),
      projects = new Map(),
      badProjects = new Set(),
      shares = new Map(),
      matches = new Map(),
      conflicts = new Set(),
      pending = [],
      missing = [],
      open = [],
      debtors = [],
      suppliers = [],
      incomplete = [];
    const applies = (x) => !org || x.org === org;
    const debt = core.ownerDebtSnapshot(data, org),
      debtMap = new Map(debt.rows.map((x) => [x.key, x]));
    const payable = payables.snapshot(data, warehouse, day);
    function put(kind, key, x, label, amt, projectKey = '') {
      if (!key || !applies(x)) return;
      const code = ref(kind, key);
      if (docs.has(code) || duplicate.has(code)) {
        docs.delete(code);
        duplicate.add(code);
        return;
      }
      const d = {
        code,
        kind,
        key: String(key),
        x,
        label: String(label || kinds[kind][0]),
        org: x.org,
        date: String(x.date || x.dt || '').slice(0, 10),
        amt,
        projectKey,
        links: new Map(),
      };
      docs.set(code, d);
      return d;
    }
    for (const x of list(data.deals)) {
      const k = core.dealKey(x),
        d = put('deals', id(x), x, x.name, amount(x.contractTotal), k);
      if (!d) continue;
      if (projects.has(k)) badProjects.add(k);
      projects.set(k, d);
      d.debt = debtMap.get(k);
    }
    for (const [k, d] of projects) if (badProjects.has(k) || !docs.has(d.code)) projects.delete(k);
    for (const kind of [
      'cash',
      'realizations',
      'expenses',
      'costs',
      'calendar',
      'labor',
      'workActs',
      'fixedAssets',
      'loanContracts',
    ]) {
      for (const x of list(data[kind])) {
        const d = put(
          kind,
          id(x),
          x,
          x.document ||
            x.note ||
            x.name ||
            x.priceName ||
            (kind === 'cash' ? { in: 'Поступление', out: 'Оплата', transfer: 'Перевод' }[x.type] : ''),
          amount(x.amountGross ?? x.amount ?? x.total ?? x.principal),
          kind === 'cash' ? '' : x.projectKey,
        );
        if (d && kind === 'cash' && x.type === 'in') d.parts = projectParts(x);
      }
    }
    for (const x of list(warehouse.projectIssues)) {
      const deal = docs.get(ref('deals', x.dealId));
      const d = put('issue', id(x), x, deal?.label || 'Материалы бригады', null, deal?.projectKey);
      if (d && !x.closed) open.push(d);
    }
    for (const p of payable.documents.filter(applies)) {
      const d =
        p.collection === 'receipt'
          ? put('receipt', p.key, p, p.label, p.total)
          : docs.get(ref(p.collection, p.id));
      if (!d) continue;
      d.payable = p;
      if (p.remaining > 0n || p.issues.length) suppliers.push(d);
    }
    function link(d, b, why) {
      if (!d || !b || d.org !== b.org || d === b) return;
      d.links.set(b.code, why);
      b.links.set(d.code, why);
    }
    for (const d of docs.values()) {
      const x = d.x;
      if (d.kind === 'deals' && projects.get(d.projectKey) === d) {
        if (d.debt?.receivable > 0n) debtors.push(d);
        if (!x.customerId || !(d.amt > 0n)) incomplete.push(d);
      }
      if (d.projectKey) link(d, projects.get(d.projectKey), 'Проект');
      if (d.payable) {
        for (const l of d.payable.links) link(d, docs.get(ref('cash', l.paymentId)), 'Оплата поставщику');
        for (const line of d.payable.sources)
          if (line.dealId) link(d, docs.get(ref('deals', line.dealId)), 'Закупка');
      }
      if (d.kind === 'cash' && x.type !== 'transfer') {
        const parts = projectParts(x),
          seen = new Set();
        let valid = true;
        for (const part of parts) {
          const deal = projects.get(part.projectKey);
          if (!deal || seen.has(part.projectKey) || x.org !== deal.org || !(part.amount > 0n)) {
            valid = false;
            continue;
          }
          seen.add(part.projectKey);
          link(d, deal, 'Распределение по проекту');
          if (x.type === 'in' && (!deal.x.customerId || !x.customerId || x.customerId !== deal.x.customerId))
            valid = false;
        }
        if (x.type !== 'in') continue;
        if (
          !valid ||
          sum(parts) > d.amt ||
          debt.issues.some((i) => i.source === x && i.code !== 'unallocated-receipt')
        ) {
          conflicts.add(d.code);
          continue;
        }
        if (sum(parts) < d.amt) missing.push(d);
        for (const part of parts) {
          for (const refund of debt.refundRows)
            if (refund.originalCashId === d.key && refund.projectKey === part.projectKey)
              part.amount -= refund.amount;
        }
        shares.set(d.code, parts);
      }
    }
    // Existing links that are no longer provable are presented for review.
    // Never apply them to another document, even after a project reassignment.
    const claims = new Map(),
      byAct = new Map(),
      byPayment = new Map();
    for (const d of docs.values())
      if (d.kind === 'cash' && d.x.actLinks?.length) {
        const rows = list(d.x.actLinks),
          used = new Map(),
          keys = new Set();
        if (!rows.length) conflicts.add(d.code);
        for (const row of rows) {
          const act = docs.get(ref('realizations', row?.actId)),
            n = amount(row?.amount),
            k = act?.projectKey,
            cap = shares.get(d.code)?.find((s) => s.projectKey === k)?.amount;
          if (!act || !cap || act.org !== d.org || k !== row.projectKey || !(n > 0n) || keys.has(act.code)) {
            conflicts.add(d.code);
            continue;
          }
          keys.add(act.code);
          used.set(k, (used.get(k) || 0n) + n);
          if (used.get(k) > cap) conflicts.add(d.code);
          if (!claims.has(act)) claims.set(act, []);
          claims.get(act).push({ doc: d, amount: n });
        }
      }
    for (const [act, items] of claims)
      if (sum(items) > act.amt) for (const { doc } of items) conflicts.add(doc.code);
    for (const [act, items] of claims)
      for (const { doc, amount: n } of items)
        if (!conflicts.has(doc.code)) {
          link(doc, act, 'Зачтено по акту');
          matches.set(ref(doc.code, act.code), n);
          byAct.set(act.code, (byAct.get(act.code) || 0n) + n);
          byPayment.set(doc.code, (byPayment.get(doc.code) || 0n) + n);
        }
    function choices(code) {
      const d = docs.get(code),
        parts = shares.get(code) || [];
      if (!d) return [];
      return parts
        .map((part) => {
          const project = projects.get(part.projectKey);
          const acts = [];
          for (const k of project.links.keys()) {
            const act = docs.get(k);
            if (act?.kind !== 'realizations' || !(act.amt > 0n)) continue;
            const own = matches.get(ref(code, k)) || 0n,
              limit = act.amt - (byAct.get(k) || 0n) + own;
            if (limit > 0n) acts.push({ act, own, limit });
          }
          return { project, cap: part.amount, acts };
        })
        .filter((x) => x.acts.length && x.cap > 0n);
    }
    for (const [code] of shares)
      if (
        !conflicts.has(code) &&
        choices(code).some((group) => group.cap > group.acts.reduce((s, a) => s + a.own, 0n))
      )
        pending.push(docs.get(code));
    suppliers.sort((a, b) => (a.payable.dueDate || '9999').localeCompare(b.payable.dueDate || '9999'));
    debtors.sort((a, b) => (a.debt.receivable > b.debt.receivable ? -1 : 1));
    return {
      docs,
      projects,
      debt,
      pending,
      conflicts,
      missing,
      open: open.filter((d) => docs.has(d.code)),
      debtors,
      suppliers,
      incomplete,
      choices,
      byAct,
      byPayment,
      matches,
      duplicate,
    };
  }
  function allocation(view, code, fields) {
    const result = [],
      used = new Set();
    for (const { project, cap, acts } of view.choices(code)) {
      let total = 0n;
      for (const { act, limit } of acts) {
        const raw = String(fields.get(act.code) || '')
          .trim()
          .replace(/[\s\u00a0]/g, '');
        if (!raw) continue;
        if (!/^\d+([.,]\d{1,2})?$/.test(raw)) throw Error('Введите сумму с точностью до копейки');
        const n = core.cents(raw);
        if (n === 0n) continue;
        if (n > limit) throw Error('Сумма превышает остаток по акту');
        total += n;
        used.add(act.code);
        result.push({ actId: act.key, projectKey: project.projectKey, amount: core.rubles(n) });
      }
      if (total > cap) throw Error('Сумма превышает доступный платёж по проекту');
    }
    for (const [key, val] of fields)
      if (amount(val || 0) !== 0n && !used.has(key)) throw Error('Проверьте акт, проект и плательщика');
    return result;
  }
  // Match psClose: consume the crew's prior inventory first. Only the
  // unused part of the transfer from this warehouse is due back there.
  function returnQty(line, used) {
    const transferred = Number(line.warehouseQty ?? line.issued),
      own = Number(line.fromCrew || 0);
    return Math.max(0, transferred - Math.max(0, used - own));
  }
  return { routes, groups, desks, kinds, ref, projectParts, snapshot, allocation, returnQty };
});
