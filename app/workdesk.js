/* Role-specific paths over the live ARBAT OS documents. The desk is a
   presentation preference, never an access grant. */
(() => {
  'use strict';
  const M = window.ArbatDeskModel,
    C = window.ArbatFinanceCore;
  if (!M || !C || !getComputedStyle(document.documentElement).getPropertyValue('--aw-ready')) return;
  const { routes, groups, desks, kinds, ref } = M;
  const $ = (s) => document.querySelector(s),
    el = (id) => document.getElementById(id);
  const esc = (s) =>
    String(s ?? '').replace(
      /[<>&"']/g,
      (x) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', '"': '&quot;', "'": '&#39;' })[x],
    );
  const currency = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 2 });
  const money = (n) => (typeof n === 'bigint' ? currency.format(Number(n) / 100) + ' ₽' : '—');
  const day = () => {
    const t = new Date();
    return new Date(+t - t.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
  };
  const date = (s) => (/^\d{4}-\d\d-\d\d/.test(s) ? s.slice(0, 10).split('-').reverse().join('.') : '');
  const paths = {
    home: 'M3 10 12 3l9 7v10H3z M9 20v-7h6v7',
    menu: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
    task: 'M4 5h16v16H4z M9 3h6v4H9z M8 14l3 3 5-6',
    user: 'M16 8a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21a8 7 0 0 1 16 0',
    down: 'm6 9 6 6 6-6',
    right: 'm9 6 6 6-6 6',
    back: 'm10 5-7 7 7 7M3 12h17',
    close: 'M6 6l12 12M6 18 18 6',
    plus: 'M4 12h16M12 4v16',
    cash: 'M3 9 9-6 9 6H3Zm2 3v6m4-6v6m6-6v6m4-6v6M2 21h20',
    deals: 'M3 6a2 2 0 0 1 2-2h5l2 3h7a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM3 10h18',
    paper: 'M5 3h10l4 4v14H5zM14 3v5h5m-11 4h8m-8 4h6',
    calendar: 'M5 5h14q2 0 2 2v11q0 2-2 2H5q-2 0-2-2V7q0-2 2-2ZM7 3v4m10-4v4M3 10h18m-14 5h3',
    box: 'm3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10m-4.5-17.5 9 5v4',
    reports: 'M3 3v18h18M8 16v-5m5 5V6m5 10V9',
    search: 'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0Zm-2 6 6 6',
    restore: 'M4 10a8 8 0 1 1 2 8M4 4v6h6',
    ok: 'm4 12 5 5L20 6',
    settings:
      'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0m7 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 0 1 5 0',
  };
  const icon = (k, n = 19) =>
    '<svg width="' +
    n +
    '" height="' +
    n +
    '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' +
    (paths[k] || paths.paper) +
    '"/></svg>';
  const sym = (k) =>
    ({
      overview: 'reports',
      deals: 'deals',
      cash: 'cash',
      calendar: 'calendar',
      obligations: 'task',
      materials: 'box',
      issue: 'box',
      receipt: 'box',
      work: 'task',
      labor: 'user',
      reports: 'reports',
      balance: 'reports',
      planning: 'calendar',
      settings: 'settings',
    })[k.split(':')[0]] || 'paper';
  const btn = (a, t, c = '', extra = '') =>
    '<button type="button" class="aw-btn ' + c + '" data-aw="' + esc(a) + '" ' + extra + '>' + t + '</button>';
  const row = (a, i, title, line, value = '', cl = '') =>
    btn(
      a,
      '<span class="aw-glyph">' +
        icon(i) +
        '</span><span class="aw-grow"><strong>' +
        esc(title) +
        '</strong>' +
        (line ? '<small>' + esc(line) + '</small>' : '') +
        '</span>' +
        (value ? '<b>' + esc(value) + '</b>' : '') +
        icon('right', 16),
      'aw-row ' + cl,
    );
  const glyphBtn = (action, label, i) => btn(action, icon(i, 20), 'aw-solo', 'aria-label="' + esc(label) + '"');
  const hint = (t) => '<p class="aw-hint">' + esc(t) + '</p>';
  const empty = (t) => '<p class="aw-empty">' + esc(t) + '</p>';
  const pair = (k, v) => '<div class="aw-pair"><span>' + esc(k) + '</span><strong>' + esc(v) + '</strong></div>';
  const actions = (s) => '<div class="aw-actions">' + s + '</div>';
  const legend = {
    dealForm: 'Новая сделка',
    realizationForm: 'Создать акт',
    costForm: 'Общий расход',
    expenseForm: 'Расход проекта',
    in: 'Поступление',
    out: 'Оплата',
    import: 'Загрузить выписку',
    receipt: 'Принять поставку',
    batch: 'Ведомость работ',
    profile: 'Мои начисления',
  };
  const quick = (a, c = '') =>
    btn(
      'do:' + a,
      (a in legend && a !== 'profile' ? icon('plus', 17) : icon(sym(a), 17)) + esc(legend[a] || routes[a]),
      c,
    );
  const make = (tag, id, parent) => {
    const n = document.createElement(tag);
    n.id = id;
    if (parent) parent.append(n);
    return n;
  };
  const body = document.body,
    active = () => body.classList.contains('aw-on'),
    home = () => body.classList.contains('aw-home');
  let actor,
    desk,
    remote,
    privileged,
    baseKey,
    rail,
    top,
    heading,
    start,
    bar,
    mobile,
    dialog,
    employeePane,
    profileButton;
  let current = 'overview',
    view,
    warehouse,
    stack = [],
    tasks = [],
    people = [],
    loadError = '',
    busy = false,
    dirty = false,
    requestNumber = 0,
    refreshTimer,
    focusReturn;
  let query = '',
    taskFilter = 'open',
    docFilter = '',
    showMore = 24;
  const accountKey = () => actor?.user_id || actor?.email || '';
  const own = (t) => t.assignee === actor.user_id || !privileged;
  const getPref = (k) => {
    try {
      return localStorage.getItem(baseKey + k);
    } catch {
      return null;
    }
  };
  const putPref = (k, v) => {
    try {
      localStorage.setItem(baseKey + k, v);
    } catch {}
  };
  const org = () => (privileged ? el('orgFilter')?.value || '' : '');
  const data = () => (typeof db !== 'undefined' ? db : {});
  function read() {
    if (!privileged) return;
    warehouse = JSON.parse(localStorage.getItem('arbat-warehouse-v1') || '{}');
    view = M.snapshot(data(), warehouse, org(), day());
  }
  const routeCode = () => ref('route', current);
  const getRoute = () => {
    try {
      return sessionStorage.getItem('arbat-last-route') || 'overview';
    } catch {
      return 'overview';
    }
  };
  const states = {
    new: 'Новое',
    active: 'В работе',
    review: 'На проверке',
    returned: 'На доработке',
    done: 'Принято',
    cancelled: 'Отменено',
  };
  const archived = (t) => ['done', 'cancelled'].includes(t.state);
  const scoped = () => tasks.filter((t) => !org() || !t.org || t.org === org());
  const activeTasks = () => scoped().filter((t) => !archived(t));
  const status = (t) =>
    [states[t.state], t.recipient_name || desks[t.desk]?.[0], t.due && 'до ' + date(t.due)]
      .filter(Boolean)
      .join(' · ');
  const taskRow = (t) =>
    row(
      'task:' + t.id,
      'task',
      t.subject,
      status(t),
      '',
      t.due && t.due < day() && !archived(t) ? 'aw-warn' : '',
    );
  function navBtn(k, label, i, sel) {
    return btn(
      k,
      icon(i) + '<span>' + esc(label) + '</span>',
      sel ? 'aw-selected' : '',
      'aria-label="' + esc(label) + '" ' + (sel ? 'aria-current="page"' : ''),
    );
  }
  function chrome() {
    if (!active() || !privileged) return;
    const [name, title, nav] = desks[desk],
      count = activeTasks().length;
    heading.textContent = title;
    top.innerHTML =
      actor.role === 'admin'
        ? btn(
            'desks',
            esc(name) + icon('down', 16),
            'aw-role',
            'aria-label="Рабочее место · ' + name + '" aria-haspopup="dialog"',
          )
        : btn('home', icon('home') + name, 'aw-role');
    const first = navBtn('home', 'Моя работа', 'home', home()),
      all = navBtn('menu', 'Все разделы', 'menu', false),
      todo = navBtn('tasks', 'Задания' + (count ? ' · ' + count : ''), 'task', false);
    rail.innerHTML =
      first +
      todo +
      navBtn('docs', 'Документы', 'search', false) +
      '<hr>' +
      nav.map((k) => navBtn('go:' + k, routes[k], sym(k), !home() && k === current)).join('') +
      '<hr>' +
      all +
      navBtn('profile', 'Мой профиль', 'user', false) +
      navBtn('classic', 'Прежний вид', 'restore', false);
    mobile.innerHTML =
      first + todo + navBtn('docs', 'Поиск', 'search', false) + navBtn('menu', 'Разделы', 'menu', false);
    moduleBar();
  }
  const docTitle = (d) => kinds[d.kind][0];
  const docRow = (d, why = '', value = null) =>
    row(
      'doc:' + d.code,
      sym(d.kind),
      d.label,
      [why || docTitle(d), date(d.date), d.org].filter(Boolean).join(' · '),
      value ?? (d.amt !== null ? money(d.amt) : ''),
    );
  // Each route has a direct continuation. Keep existing controls, filters and
  // deep links in the DOM so table preferences, focus and unsaved edits survive.
  const steps = {
    overview: ['planning', 'Прогноз денег'],
    cash: ['obligations', 'Сверить оплаты'],
    calendar: ['cash', 'Проверить факт'],
    planning: ['calendar', 'К календарю'],
    loans: ['cash', 'К платежам'],
    fixedAssets: ['balance', 'В балансе'],
    obligations: ['cash', 'К платежам'],
    'expenses:project': ['deals', 'К проектам'],
    'expenses:general': ['reports:pnl', 'Проверить ОПиУ'],
    deals: ['realizations', 'К актам'],
    realizations: ['cash', 'К оплатам'],
    work: ['labor:summary', 'К начислениям'],
    'labor:summary': ['cash', 'К выплатам'],
    labor: ['labor:summary', 'К начислениям'],
    taxes: ['cash', 'К платежам'],
    'materials:summary': ['materials:receipt', 'К поставкам'],
    'materials:receipt': ['obligations', 'К оплате'],
    'materials:movement': ['work', 'К работам'],
    'materials:catalog': ['materials:movement', 'К выдаче'],
    'reports:summary': ['balance', 'К балансу'],
    balance: ['obligations', 'Сверить долги'],
    'reports:cash': ['cash', 'К операциям'],
    'reports:pnl': ['realizations', 'К выручке'],
    'reports:stock': ['materials:catalog', 'К остаткам'],
    settings: ['labor', 'К сотрудникам'],
  };
  function moduleBar() {
    const next = steps[current] || ['overview', 'Сводка'];
    bar.innerHTML =
      btn('go:' + next[0], esc(next[1]) + icon('right', 16), 'aw-link') +
      '<div>' +
      btn('related', icon('deals', 17) + 'Связи', 'aw-link') +
      btn('assign:' + routeCode(), icon('plus', 17) + 'Поручить', 'aw-link') +
      btn(
        'density',
        icon('settings', 17) + (body.classList.contains('aw-full') ? 'Кратко' : 'Подробнее'),
        'aw-link',
        'aria-pressed="' + body.classList.contains('aw-full') + '"',
      ) +
      '</div>';
  }
  function registerDetail(e) {
    if (
      !active() ||
      home() ||
      !privileged ||
      body.classList.contains('aw-full') ||
      (e.type === 'click' && !e.isTrusted) ||
      e.defaultPrevented ||
      e.button > 0 ||
      e.ctrlKey ||
      e.shiftKey ||
      e.metaKey ||
      e.altKey ||
      (e.type === 'keydown' && !['Enter', ' '].includes(e.key))
    )
      return;
    const tr = e.target.closest('main.wrap>section.active tr[data-arbat-kind][data-arbat-id]');
    if (!tr || e.target.closest('button,input,select,label,textarea,a,[role=button],[contenteditable=true]'))
      return;
    const { arbatKind, arbatId } = tr.dataset;
    if (!['cash', 'deals', 'realizations', 'expenses', 'costs', 'labor'].includes(arbatKind)) return;
    try {
      read();
      const code = ref(arbatKind, arbatId);
      if (!view.docs.has(code)) return;
      push('doc', code);
      e.preventDefault();
      e.stopImmediatePropagation();
    } catch {
      finish();
    }
  }
  // Short forms have a single editable block at a time on request. Do not
  // rearrange or disable fields, including tax evidence and validation errors.
  function formGroups() {
    const names = {
      cashForm: 'Денежная операция',
      realizationForm: 'Акт по проекту',
      expenseForm: 'Расход по проекту',
      costForm: 'Расход компании',
      calendarForm: 'Запланировать платёж',
      dealForm: 'Сделка',
      laborForm: 'Начисление',
    };
    const refresh = () => {
      if (!active()) return;
      for (const fs of document.querySelectorAll(
        '.ui-sheet-content fieldset.document-section,#genericFields fieldset.document-section,#editDealForm fieldset.document-section',
      )) {
        const legend = fs.querySelector(':scope > legend');
        if (!legend || legend.querySelector('button')?.onclick) continue;
        fs.classList.remove('aw-folded');
        fs.querySelector('.aw-fold-note')?.remove();
        const label = legend.textContent;
        legend.innerHTML =
          '<button class="aw-fold" type="button" aria-expanded="true">' +
          esc(label) +
          icon('down', 15) +
          '</button>';
        legend.firstElementChild.onclick = () => {
          const folded = fs.classList.toggle('aw-folded');
          legend.firstElementChild.setAttribute('aria-expanded', String(!folded));
          let note = fs.querySelector('.aw-fold-note');
          if (!note) {
            note = document.createElement('span');
            note.className = 'aw-fold-note';
            fs.append(note);
          }
          const values = [
            ...fs.querySelectorAll('select,input:not([type=hidden],.smart-combobox-input),textarea'),
          ]
            .filter(
              (e) =>
                e.value && e.type !== 'checkbox' && !e.disabled && e.closest('label')?.style.display !== 'none',
            )
            .map((e) =>
              e.options ? e.selectedOptions[0]?.textContent : e.type === 'date' ? date(e.value) : e.value,
            );
          note.textContent = values.filter(Boolean).slice(0, 4).join(' · ') || 'Не заполнено';
        };
      }
      const sheet = $('.ui-sheet-content.document-form'),
        action = $('.ui-sheet [data-sheet-save]');
      if (!action || !sheet || !names[sheet.id]) return;
      const label = {
        cashForm: 'Записать операцию',
        dealForm: 'Создать сделку',
        calendarForm: 'Запланировать',
        realizationForm: 'Записать акт',
        costForm: 'Записать расход',
        expenseForm: 'Записать расход',
        laborForm: 'Начислить',
      }[sheet.id];
      if (label && action.textContent !== label) action.textContent = label;
    };
    const expand = (fs) => {
      fs.classList.remove('aw-folded');
      fs.querySelector('.aw-fold')?.setAttribute('aria-expanded', 'true');
    };
    const observer = new MutationObserver((records) => {
      for (const r of records)
        if (r.attributeName === 'hidden' || r.target.classList?.contains('open'))
          r.target.querySelectorAll('.aw-folded').forEach(expand);
      refresh();
    });
    for (const n of [$('.ui-sheet-overlay'), el('dealModal'), el('genericModal')])
      if (n) observer.observe(n, { attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener(
      'invalid',
      (e) => {
        const f = e.target.closest('.aw-folded');
        if (f) expand(f);
      },
      true,
    );
  }

  function queue() {
    const q = [];
    const add = (a, name, text, call, i = 'task') => q.push({ a, name, text, call, i });
    for (const t of activeTasks()
      .filter(
        (t) =>
          (t.state === 'review' && ['owner', 'director', 'accounts'].includes(desk)) ||
          t.desk === desk ||
          (actor.role === 'accountant' && own(t)),
      )
      .sort((a, b) => (a.due || '9999').localeCompare(b.due || '9999'))) {
      add(
        'task:' + t.id,
        t.subject,
        status(t),
        t.state === 'review' ? 'Проверить результат' : own(t) ? 'Открыть задание' : 'Проверить ход работы',
      );
    }
    if (['accounts', 'manager', 'director', 'owner'].includes(desk)) {
      for (const key of view.conflicts) {
        let d = view.docs.get(key);
        if (d)
          add(
            'doc:' + key,
            'Сверить платёж',
            d.label + ' · ' + money(d.amt) + ' · Проверьте проект, плательщика и суммы',
            'Проверить связи',
            'cash',
          );
      }
      if (desk === 'accounts') {
        for (const d of view.pending)
          add(
            'match:' + d.code,
            'Распределить по актам',
            d.label + ' · ' + money(d.amt) + ' · ' + d.org,
            'Выбрать акты',
            'cash',
          );
        for (const d of view.missing)
          add(
            'doc:' + d.code,
            'Проверить назначение',
            d.label + ' · Часть поступления без проекта',
            'Открыть поступление',
            'cash',
          );
      }
      if (desk !== 'manager')
        for (const d of view.suppliers.filter(
          (d) => d.payable.overdue || d.payable.issues.length || d.payable.dueDate === day(),
        )) {
          add(
            'doc:' + d.code,
            d.payable.issues.length
              ? 'Сверить оплату'
              : d.payable.overdue
                ? 'Срок оплаты прошёл'
                : 'Оплата сегодня',
            d.label + ' · ' + money(d.payable.remaining),
            'Проверить документ',
            'calendar',
          );
        }
      for (const d of view.debtors)
        add(
          'doc:' + d.code,
          d.label,
          'К получению по актам · ' + money(d.debt.receivable),
          'Сверить с оплатами',
          'deals',
        );
      if (['manager', 'director'].includes(desk))
        for (const d of view.incomplete)
          add(
            'doc:' + d.code,
            d.label,
            'В сделке не хватает данных клиента или суммы договора',
            'Уточнить сделку',
            'deals',
          );
    }
    if (['stock', 'crew', 'director'].includes(desk)) {
      for (const d of view.open)
        add(
          'doc:' + d.code,
          d.label,
          'Открытая выдача · ' + date(d.date) + ' · ' + (d.x.lines || []).length + ' поз.',
          'Сверить расход и возврат',
          'box',
        );
      for (const p of warehouse.plans || []) {
        const d = view.docs.get(ref('deals', p.dealId));
        if (!d || !p.lines?.length || warehouse.projectIssues?.some((x) => x.dealId === p.dealId)) continue;
        add(
          'kit:' + d.code,
          d.label,
          'Комплектация по плану · ' + p.lines.length + ' поз.',
          'Проверить наличие',
          'box',
        );
      }
    }
    return q;
  }
  function metrics() {
    function metric(key, label, value, caption) {
      return btn(
        'go:' + key,
        '<span>' +
          esc(label) +
          '</span><strong>' +
          esc(value) +
          '</strong><small>' +
          esc(caption) +
          ' ' +
          icon('right', 14) +
          '</small>',
        'aw-stat',
      );
    }
    const debts = metric('obligations', 'К получению', money(view.debt.receivable), 'По всем актам');
    const bills = metric(
      'obligations',
      'К оплате',
      view.suppliers.some((d) => d.payable.issues.length)
        ? 'Сверить'
        : money(view.suppliers.reduce((s, d) => s + (d.payable.remaining || 0n), 0n)),
      'Поставщики',
    );
    const issued = metric('materials:movement', 'Открытые выдачи', view.open.length, 'Сверить материалы');
    if (desk === 'owner') {
      const m = C.ownerPeriodSnapshot(
        { ...data(), warehouse, fifo: window.arbatFifo(warehouse), wipAccounting: true },
        C.ownerPeriodBounds('month', day()),
        org(),
      );
      const balances = C.walletConsolidation(data().wallets || [], data().cash || []);
      return (
        metric(
          'overview',
          'Деньги на счетах',
          money(org() ? balances.byOrg[org()] || 0n : balances.total),
          'Расчётный остаток',
        ) +
        metric(
          'reports:pnl',
          'Результат за месяц',
          money(m.confirmedResult),
          m.confirmedResult == null ? 'Требуется сверка' : 'По начислению',
        ) +
        debts +
        bills
      );
    }
    if (desk === 'director') return debts + issued + bills;
    if (desk === 'manager')
      return debts + metric('deals', 'Всего проектов', view.projects.size, 'Перейти к сделкам');
    if (desk === 'accounts')
      return (
        bills +
        metric('labor:summary', 'К выплате команде', money(view.debt.payrollPayable), 'Расчёт зарплаты') +
        debts
      );
    return (
      issued +
      metric(
        'work',
        'Ведомости работ',
        (data().workBatches || []).filter((x) => !org() || x.org === org()).length,
        'Производство',
      )
    );
  }
  function draw() {
    if (!active() || !privileged || !home()) return;
    try {
      read();
      const q = queue(),
        first = q[0],
        ops = desks[desk][3];
      const next = first
        ? '<div class="aw-focus"><div class="aw-kicker">' +
          icon(first.i) +
          ' Ближайшее действие</div><h2>' +
          esc(first.name) +
          '</h2>' +
          hint(first.text) +
          actions(
            btn(first.a, esc(first.call) + icon('right', 17), 'aw-primary') +
              (q.length > 1 ? btn('queue', 'Все действия · ' + q.length, 'aw-link') : ''),
          ) +
          '</div>'
        : '<div class="aw-focus"><div class="aw-kicker">' +
          icon('ok') +
          ' ' +
          date(day()) +
          '</div><h2>' +
          esc(legend[ops[0]] || routes[ops[0]]) +
          '</h2>' +
          hint(
            loadError
              ? 'Список заданий не загрузился. Документы доступны.'
              : 'В очереди нет срочных действий по выбранной организации.',
          ) +
          actions(quick(ops[0], 'aw-primary') + btn('tasks', 'Мои задания', 'aw-link')) +
          '</div>';
      const items = Array.from(view.docs.values())
        .filter((d) => desks[desk][2].includes(kinds[d.kind][1]) || desk === 'director' || desk === 'owner')
        .sort((a, b) => b.date.localeCompare(a.date))
        .slice(0, 5);
      start.innerHTML =
        '<div class="aw-grid"><div class="aw-card">' +
        next +
        '<div class="aw-quick">' +
        (first ? ops : ops.slice(1)).map((k) => quick(k)).join('') +
        '</div></div><div class="aw-card aw-stats">' +
        metrics() +
        '</div><div class="aw-card aw-list"><div class="aw-between"><h2>Последние документы</h2>' +
        btn('docs', 'Все', 'aw-link') +
        '</div>' +
        (items.map((d) => docRow(d)).join('') || empty('Документов по этому направлению пока нет.')) +
        '</div><div class="aw-card aw-list"><div class="aw-between"><h2>Задания</h2>' +
        btn('new', icon('plus', 17) + 'Создать', 'aw-link') +
        '</div>' +
        (loadError
          ? hint(loadError) + btn('refresh', 'Повторить')
          : activeTasks().slice(0, 4).map(taskRow).join('') || empty('Нет открытых заданий.')) +
        btn('tasks', 'Открыть журнал' + icon('right', 16), 'aw-link') +
        '</div></div>';
    } catch (error) {
      start.innerHTML =
        '<div class="aw-card aw-list"><h2>Не удалось собрать сводку</h2>' +
        hint('Проверьте исходные документы. Все разделы доступны по отдельности.') +
        actions(btn('menu', 'Все разделы', 'aw-primary') + btn('classic', 'Прежний вид')) +
        '</div>';
      console.warn('Workdesk summary', error);
    }
  }
  function closeRail() {
    if (el('layout')?.classList.contains('mobile-open')) el('ui-nav-toggle')?.click();
  }
  function go(k) {
    closeRail();
    if (k === 'home') {
      body.classList.add('aw-home');
      draw();
      chrome();
      window.scrollTo(0, 0);
      heading.focus({ preventScroll: true });
      return;
    }
    if (Object.hasOwn(routes, k)) window.arbatNavigate(k);
  }
  function onRoute(event) {
    current = event.detail.route;
    if (!active() || !privileged) return;
    body.classList.remove('aw-home');
    chrome();
  }

  function shell(title, html, focus) {
    dialog.innerHTML =
      '<div class="aw-between aw-top"><div>' +
      (stack.length > 1 ? glyphBtn('back', 'Назад', 'back') : '') +
      '<h2 id="aw-dialog-title">' +
      esc(title) +
      '</h2></div>' +
      glyphBtn('close', 'Закрыть', 'close') +
      '</div><div class="aw-body">' +
      html +
      '<p class="aw-error" role="alert" hidden></p></div>';
    if (!dialog.open) {
      focusReturn = document.activeElement;
      dialog.showModal();
    }
    dialog.scrollTop = 0;
    dirty = false;
    ((focus && dialog.querySelector(focus)) || dialog.querySelector('[data-aw=close]'))?.focus({
      preventScroll: true,
    });
  }
  function finish() {
    stack = [];
    dirty = false;
    if (dialog?.open) dialog.close();
    if (dialog) dialog.replaceChildren();
    if (focusReturn?.isConnected) focusReturn.focus({ preventScroll: true });
    focusReturn = null;
  }
  const canLeave = () => !busy && (!dirty || window.confirm('Выйти без сохранения введённых данных?'));
  function error(e) {
    let out = dialog?.querySelector('.aw-error');
    if (!out) return;
    out.hidden = false;
    out.textContent = e.message || String(e);
    out.scrollIntoView({ block: 'nearest' });
  }
  function push(name, code = '') {
    stack.push({ name, code });
    paint();
  }
  function back() {
    if (!canLeave()) return;
    stack.pop();
    if (!stack.length) return finish();
    paint();
  }
  const search = (text = 'Найти раздел или документ') =>
    '<label class="aw-search">' +
    icon('search') +
    '<input autocomplete="off" type="search" data-aw-search placeholder="' +
    esc(text) +
    '" aria-label="' +
    esc(text) +
    '" value="' +
    esc(query) +
    '"></label><div id="aw-results"></div>';
  function results() {
    const node = el('aw-results');
    if (!node) return;
    const q = query.toLocaleLowerCase('ru').trim(),
      mode = stack.at(-1)?.name,
      menu = mode === 'menu';
    const pass = (s) => s.toLocaleLowerCase('ru').includes(q);
    const groupRows = groups
      .map(([group, keys]) => {
        const r = keys
          .filter((k) =>
            pass(
              [
                routes[k],
                group,
                {
                  'reports:pnl': 'опиу прибыль отчёт',
                  cash: 'платёж ддс выписка',
                  deals: 'заказ клиент',
                  settings: 'контрагенты счета кассы периоды копии статьи',
                  'materials:receipt': 'поступления закупки',
                  work: 'монтаж расценки бригады',
                  labor: 'зарплата отпуск',
                }[k] || '',
              ].join(' '),
            ),
          )
          .map((k) => btn('go:' + k, icon(sym(k)) + esc(routes[k]), 'aw-item'))
          .join('');
        return r ? '<div><h3>' + esc(group) + '</h3>' + r + '</div>' : '';
      })
      .join('');
    const matches = Array.from(view?.docs.values() || [])
      .filter(
        (d) =>
          (!docFilter || docFilter === d.kind) &&
          pass(
            [
              d.label,
              d.org,
              d.key,
              d.date,
              date(d.date),
              docTitle(d),
              d.x.customer,
              d.x.order1c,
              d.x.document,
              d.x.note,
              view.projects.get(d.projectKey)?.label,
              d.amt && C.rubles(d.amt),
            ]
              .filter(Boolean)
              .join(' '),
          ),
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    let html = menu && groupRows ? '<div class="aw-menu">' + groupRows + '</div>' : '';
    if (!menu || (q && matches.length))
      html +=
        '<h3>Документы · ' +
        matches.length +
        '</h3>' +
        matches
          .slice(0, showMore)
          .map((d) => docRow(d))
          .join('') +
        (matches.length > showMore ? btn('more', 'Показать ещё') : '');
    node.innerHTML =
      !html || (!menu && !matches.length) ? empty('Ничего не найдено. Проверьте запрос и организацию.') : html;
  }
  const routeLinks = {
    overview: ['reports:summary', 'reports:cash', 'reports:pnl', 'balance'],
    cash: ['obligations', 'calendar', 'reports:cash'],
    calendar: ['cash', 'planning', 'obligations'],
    planning: ['calendar', 'obligations', 'loans'],
    loans: ['cash', 'calendar', 'balance'],
    fixedAssets: ['cash', 'balance', 'reports:pnl'],
    obligations: ['cash', 'materials:receipt', 'expenses:general'],
    'expenses:project': ['deals', 'obligations', 'reports:pnl'],
    'expenses:general': ['obligations', 'reports:pnl', 'cash'],
    deals: ['realizations', 'materials:movement', 'work'],
    realizations: ['deals', 'cash', 'taxes'],
    work: ['materials:movement', 'labor:summary', 'expenses:project'],
    'labor:summary': ['labor', 'cash', 'work'],
    labor: ['work', 'labor:summary', 'cash'],
    taxes: ['cash', 'reports:pnl', 'settings'],
    'materials:summary': ['materials:receipt', 'materials:movement', 'reports:stock'],
    'materials:receipt': ['obligations', 'materials:catalog', 'materials:movement'],
    'materials:movement': ['work', 'deals', 'materials:catalog'],
    'materials:catalog': ['materials:movement', 'materials:receipt', 'reports:stock'],
    'reports:summary': ['reports:cash', 'reports:pnl', 'balance'],
    balance: ['obligations', 'fixedAssets', 'loans'],
    'reports:cash': ['cash', 'calendar', 'balance'],
    'reports:pnl': ['realizations', 'expenses:project', 'expenses:general'],
    'reports:stock': ['materials:summary', 'materials:catalog', 'materials:movement'],
    settings: ['labor', 'cash', 'taxes'],
  };
  function related() {
    let list = Array.from(view.docs.values())
      .filter((d) => kinds[d.kind][1] === current)
      .sort((a, b) => b.date.localeCompare(a.date));
    const items = scoped().filter(
      (t) => (t.source_kind === 'route' && t.source_id === current) || kinds[t.source_kind]?.[1] === current,
    );
    shell(
      routes[current],
      '<h3>Связанные разделы</h3>' +
        (routeLinks[current] || []).map((k) => row('go:' + k, sym(k), routes[k])).join('') +
        (list.length
          ? '<h3>Последние документы</h3>' +
            list
              .slice(0, 5)
              .map((d) => docRow(d))
              .join('') +
            btn('browse:' + list[0].kind, 'Все документы раздела', 'aw-link')
          : '') +
        '<h3>Задания по разделу</h3>' +
        (items.map(taskRow).join('') || empty('Заданий пока нет.')) +
        actions(btn('assign:' + routeCode(), 'Поручить', 'aw-primary')),
    );
  }
  function documentView(code) {
    const d = view.docs.get(code);
    if (!d)
      return shell(
        'Документ недоступен',
        hint('Он изменён, удалён или относится к другой организации. Проверьте отбор.'),
      );
    const { kind, key, x } = d;
    const isProject = kind === 'deals',
      isIssue = kind === 'issue',
      pay = kind === 'cash' && x.type === 'in';
    let html =
      '<div class="aw-lead"><h3>' +
      esc(d.label) +
      '</h3>' +
      hint([x.customer, d.org, date(d.date)].filter(Boolean).join(' · ')) +
      '</div>';
    if (kind === 'cash') {
      const counterparty =
        data().counterparties?.find((p) => p.id === x.customerId)?.name ||
        data().people?.find((p) => p.id === x.personId)?.name ||
        x.counterparty;
      if (counterparty) html += pair(x.type === 'in' ? 'Плательщик' : 'Получатель', counterparty);
      const wallet = data().wallets?.find((p) => p.id === x.walletId)?.name;
      if (wallet) html += pair('Счёт', wallet);
    }
    if (d.amt !== null) html += pair(isProject ? 'Договор' : 'Сумма документа', money(d.amt));
    if (isProject && d.debt) {
      html +=
        pair('По актам', money(d.debt.revenue)) +
        pair('Поступило за вычетом возвратов', money(d.debt.received)) +
        (d.debt.advance > 0n
          ? pair('Аванс', money(d.debt.advance))
          : pair('К получению', money(d.debt.receivable)));
    }
    if (d.payable)
      html +=
        pair('Оплачено', money(d.payable.paid)) +
        pair('Осталось', d.payable.issues.length ? 'Требует сверки' : money(d.payable.remaining));
    if (view.conflicts.has(code))
      html += hint(
        'Связь требует сверки. Проверьте плательщика, проекты, возвраты и суммы. Спорные распределения по актам не учтены.',
      );
    if (pay) html += pair('Привязано к актам', money(view.byPayment.get(code) || 0n));
    if (kind === 'realizations') html += pair('Привязано поступлений', money(view.byAct.get(code) || 0n));
    if (isIssue) {
      html += pair('Выдача', x.closed ? 'Закрыта' : 'У бригады');
      for (const l of x.lines || [])
        html += pair(
          warehouse.items?.find((i) => i.id === l.itemId)?.name || 'Материал',
          'Выдано ' + l.issued + (x.closed ? ' · Расход ' + l.used + ' · Возврат ' + l.returned : ''),
        );
    }
    let main = '';
    if (kind === 'cash' && ['in', 'out'].includes(x.type)) main += btn('split:' + code, 'По проектам');
    if (kind === 'realizations' && d.projectKey && view.projects.has(d.projectKey))
      main += btn('fromPay:' + view.projects.get(d.projectKey).code, 'Получили оплату', 'aw-primary');
    if (pay && (view.choices(code).length || x.actLinks?.length))
      main += btn('match:' + code, x.actLinks?.length ? 'Сверить акты' : 'Распределить по актам', 'aw-primary');
    if (d.payable) main += btn('payable:' + code, 'Сверить оплату', 'aw-primary');
    if (isIssue && !x.closed) main += btn('closeIssue:' + code, 'Расход и возврат', 'aw-primary');
    if (isProject)
      main +=
        btn('fromAct:' + code, 'Создать акт', 'aw-primary') +
        btn('fromPay:' + code, 'Получили оплату') +
        btn('kit:' + code, 'Комплектация');
    html += actions(
      main +
        btn(
          'source:' + code,
          isIssue ? 'Открыть выдачу' : isProject ? 'Полная карточка' : 'Открыть документ',
          main ? '' : 'aw-primary',
        ) +
        btn(
          'assign:' + code,
          icon('task') + (pay ? 'Уточнить у менеджера' : isIssue ? 'Передать бригаде' : 'Поручить'),
        ),
    );
    const linked = Array.from(d.links)
      .map(([k, why]) => {
        const other = view.docs.get(k);
        if (!other) return '';
        const n = view.matches.get(ref(code, k)) || view.matches.get(ref(k, code));
        return docRow(other, why, n ? money(n) : null);
      })
      .join('');
    html += '<h3>Связанные документы</h3>' + (linked || empty('Связанных документов пока нет.'));
    const children = scoped().filter((t) => ref(t.source_kind, t.source_id) === code);
    if (children.length) html += '<h3>Задания и ответы</h3>' + children.map(taskRow).join('');
    shell(docTitle(d), html);
  }
  const signature = () =>
    JSON.stringify([
      window.abIdentity?.user_id,
      window.abIdentity?.role,
      org(),
      data().deals,
      data().cash,
      data().realizations,
      data().vatAdvanceEvents,
    ]);
  let editBasis;
  function match(code) {
    const d = view.docs.get(code);
    if (!d) return documentView(code);
    const opts = view.choices(code);
    editBasis = signature();
    let html =
      '<h3>' +
      esc(d.label) +
      '</h3>' +
      pair('Поступление · ' + date(d.date), money(d.amt)) +
      hint('Связь уточняет назначение уже полученных денег. Повторного поступления и выручки не будет.');
    if (view.conflicts.has(code))
      html += hint('Старое распределение некорректно. Сохранение заменит его целиком.');
    html += '<form id="aw-match">';
    for (const group of opts) {
      html +=
        '<fieldset><legend>' +
        esc(group.project.label) +
        '</legend>' +
        pair('Доступно по проекту', money(group.cap));
      for (const { act, own, limit } of group.acts) {
        html +=
          '<div class="aw-split"><label><span>' +
          esc(act.label) +
          '<small>' +
          date(act.date) +
          ' · до ' +
          money(limit) +
          '</small></span><input inputmode="decimal" autocomplete="off" placeholder="0,00" data-aw-amount="' +
          esc(act.code) +
          '" value="' +
          (own ? C.rubles(own).replace('.', ',') : '') +
          '"></label>' +
          btn('fill:' + act.code, 'По остатку', 'aw-link') +
          '</div>';
      }
      html += '<div data-aw-total aria-live="polite"></div></fieldset>';
    }
    if (!opts.length) html += hint('Доступных актов с совпадающими проектом и плательщиком нет.');
    html += actions(
      (opts.length ? '<button class="aw-btn aw-primary" type="submit">Сохранить распределение</button>' : '') +
        btn('assign:' + code, 'Уточнить у менеджера') +
        (d.x.actLinks?.length ? btn('unlink', 'Снять привязки') : ''),
    );
    shell('Связать с актами', html + '</form>');
    updateTotals();
  }
  function fields() {
    return new Map([...dialog.querySelectorAll('[data-aw-amount]')].map((e) => [e.dataset.awAmount, e.value]));
  }
  function updateTotals(fill) {
    const opts = view.choices(stack.at(-1).code);
    [...dialog.querySelectorAll('#aw-match fieldset')].forEach((group, i) => {
      const { cap, acts } = opts[i],
        inputs = [...group.querySelectorAll('input')];
      let total = 0n;
      try {
        for (const input of inputs) if (input.dataset.awAmount !== fill) total += C.cents(input.value || 0);
        const target = inputs.find((e) => e.dataset.awAmount === fill);
        if (target) {
          const limit = acts.find((a) => a.act.code === fill).limit;
          const value = cap <= total ? 0n : cap - total > limit ? limit : cap - total;
          target.value = C.rubles(value).replace('.', ',');
          total += value;
          dirty = true;
        }
        group.querySelector('[data-aw-total]').innerHTML = pair(
          total <= cap ? 'Без привязки' : 'Превышение',
          money(total <= cap ? cap - total : total - cap),
        );
      } catch {
        group.querySelector('[data-aw-total]').textContent = 'Проверьте суммы';
      }
    });
  }
  async function storeMatch(clear = false) {
    const code = stack.at(-1).code;
    if (!privileged || signature() !== editBasis) throw Error('Данные изменились. Откройте платёж заново.');
    read();
    const d = view.docs.get(code);
    if (!d || d.kind !== 'cash' || d.x.type !== 'in') throw Error('Поступление не найдено');
    const next = clear ? [] : M.allocation(view, code, fields());
    if (!clear && !next.length) throw Error('Укажите сумму хотя бы для одного акта');
    if (clear && !window.confirm('Снять привязки к актам? Платёж и сумма по проекту сохранятся.')) return;
    if (window.arbatEnsureOpenPeriods) await window.arbatEnsureOpenPeriods([d.date]);
    if (signature() !== editBasis || d.x !== data().cash.find((x) => x._id === d.key))
      throw Error('Обновите документ перед сохранением');
    const old = d.x.actLinks;
    if (clear) delete d.x.actLinks;
    else d.x.actLinks = next;
    try {
      save();
    } catch (e) {
      if (old === undefined) delete d.x.actLinks;
      else d.x.actLinks = old;
      throw e;
    }
    read();
    draw();
    stack = [{ name: 'doc', code }];
    paint();
  }

  const offline = 'Не удалось загрузить задания. Проверьте подключение и повторите.';
  const rpc = (op, args = {}) => remote({ op, args });
  async function fetchTasks(force = false) {
    if (!active() || !actor?.user_id) return;
    const token = ++requestNumber;
    try {
      const result = await rpc('list');
      if (token !== requestNumber || !active()) return;
      if (!Array.isArray(result)) throw Error(offline);
      const same = JSON.stringify(tasks) === JSON.stringify(result) && !loadError;
      tasks = result;
      loadError = '';
      if (same && !force) return;
    } catch (e) {
      if (token !== requestNumber) return;
      loadError = offline;
      tasks = [];
    }
    if (privileged) {
      chrome();
      draw();
    } else employeeView();
    if (stack.at(-1)?.name === 'tasks') paint();
  }
  function taskList() {
    const rows = scoped().filter((t) =>
      taskFilter === 'archive'
        ? archived(t)
        : taskFilter === 'mine'
          ? own(t) && !archived(t)
          : taskFilter === 'review'
            ? t.state === 'review'
            : !archived(t),
    );
    return (
      actions(
        Object.entries({
          open: 'Открытые',
          ...(privileged ? { mine: 'Мои', review: 'На проверке' } : {}),
          archive: 'Архив',
        })
          .map(([v, label]) => btn('filter:' + v, label, v === taskFilter ? 'aw-selected' : ''))
          .join(''),
      ) +
      (loadError ? hint(loadError) : rows.map(taskRow).join('') || empty('В этом списке заданий нет.')) +
      (taskFilter === 'archive'
        ? hint('Показаны последние 100 закрытых заданий по доступным организациям.')
        : '') +
      actions(
        (privileged ? btn('new', 'Создать задание', 'aw-primary') : '') +
          btn('refresh', icon('restore', 16) + 'Обновить', 'aw-link'),
      )
    );
  }
  function employeeView() {
    if (!employeePane || privileged || !active()) return;
    const open = activeTasks(),
      roles = Array.from(new Set(open.map((t) => t.desk))),
      title = el('ab-profile-heading');
    title.textContent = roles.length === 1 ? desks[roles[0]][0] + ' · Моя работа' : 'Моя работа';
    employeePane.innerHTML =
      '<div class="aw-between"><h3>Мои задания</h3>' +
      btn('refresh', icon('restore', 16) + 'Обновить', 'aw-link') +
      '</div>' +
      (loadError ? hint(loadError) : activeTasks().map(taskRow).join('') || empty('Открытых заданий нет.')) +
      btn('tasks', 'Журнал заданий' + icon('right', 16), 'aw-link');
  }
  async function compose(code) {
    const [kind, key] = JSON.parse(code),
      d = view?.docs.get(code);
    if (!d && kind !== 'route') return documentView(code);
    const marker = stack.at(-1),
      id = crypto.randomUUID();
    const clarify = kind === 'cash' && d?.x.type === 'in',
      stock = kind === 'issue';
    const subject = clarify
      ? 'Уточнить назначение платежа'
      : stock
        ? 'Отчитаться по выдаче'
        : d?.label || routes[key] || '';
    const preset = clarify ? 'manager' : stock ? 'crew' : desk;
    shell('Новое задание', hint('Загружаем сотрудников…'));
    try {
      people = await rpc('people');
      if (!Array.isArray(people)) throw Error(offline);
    } catch (e) {
      if (marker === stack.at(-1))
        shell(
          'Новое задание',
          hint('Не удалось получить список сотрудников с активным доступом.') + btn('retry', 'Повторить'),
        );
      return;
    }
    if (marker !== stack.at(-1)) return;
    if (!people.length)
      return shell(
        'Новое задание',
        hint('В списке появятся сотрудники, которые вошли в систему и имеют действующий доступ.'),
      );
    const options = (rows, selected) =>
      rows
        .map(
          ([k, label]) =>
            '<option value="' +
            esc(k) +
            '" ' +
            (k === selected ? 'selected' : '') +
            '>' +
            esc(label) +
            '</option>',
        )
        .join('');
    const recipients = people.map((p) => [p.id, p.name + (p.id === actor.user_id ? ' (я)' : '')]);
    const src = d ? docTitle(d) + ' · ' + d.label + ' · ' + d.org : routes[key];
    const form =
      '<form id="aw-create" data-request="' +
      id +
      '">' +
      hint('Основание — ' + src) +
      '<label>Задача<input name="subject" required maxlength="160" value="' +
      esc(subject.slice(0, 160)) +
      '"></label><div class="aw-two"><label>Кому<select data-searchable-select="2" name="assignee" required><option value="">Выберите сотрудника</option>' +
      options(recipients) +
      '</select></label><label>Рабочее место<select data-searchable-select="2" name="desk">' +
      options(
        Object.entries(desks).map(([k, [name]]) => [k, name]),
        preset,
      ) +
      '</select></label></div><label>Что нужно сделать<textarea name="note" required maxlength="1800" rows="3">' +
      (clarify
        ? 'Уточните у клиента, к каким актам и в какой сумме относится платёж. Укажите номера актов в ответе.'
        : stock
          ? 'Укажите фактический расход по каждой позиции и передайте остаток на склад.'
          : '') +
      '</textarea></label><label>Срок, если нужен<input type="date" name="due"></label>' +
      hint(
        'Исполнитель увидит название, организацию, срок, текст задания' +
          (stock ? ' и выданные количества' : '') +
          '. Доступ к финансовым документам останется прежним.',
      ) +
      actions('<button class="aw-btn aw-primary" type="submit">Передать задание</button>') +
      '</form>';
    shell('Новое задание', form);
  }
  function taskDetail(id) {
    const t = tasks.find((i) => i.id === id);
    if (!t) return shell('Задание недоступно', btn('refresh', 'Обновить список'));
    const reviewer = privileged && (actor.role === 'admin' || t.author === actor.user_id);
    const edit = own(t) && ['new', 'active', 'returned'].includes(t.state),
      code = privileged ? ref(t.source_kind, t.source_id) : '';
    const d = view?.docs.get(code),
      worker = t.recipient_name
        ? desks[t.desk]?.[0]
        : privileged
          ? people.find((p) => p.id === t.assignee)?.name
          : '';
    let html =
      '<h3>' +
      esc(t.subject) +
      '</h3>' +
      hint([status(t), t.org, worker].filter(Boolean).join(' · ')) +
      '<p class="aw-text">' +
      esc(t.instructions) +
      '</p>';
    if (privileged) {
      if (t.source_kind === 'route' && Object.hasOwn(routes, t.source_id))
        html += row('go:' + t.source_id, sym(t.source_id), routes[t.source_id], 'Перейти в раздел');
      else html += d ? docRow(d, 'Основание') : hint('Документ не найден в выбранной организации.');
    }
    if (t.history?.length)
      html +=
        '<h3>Ход работы</h3>' +
        t.history
          .map(
            (h) =>
              '<div class="aw-history"><strong>' +
              esc(states[h.state]) +
              '</strong><small>' +
              date(h.at) +
              ' · ' +
              (h.worker ? 'Исполнитель' : 'Проверяющий') +
              '</small>' +
              (h.note ? '<p class="aw-text">' + esc(h.note) + '</p>' : '') +
              '</div>',
          )
          .join('');
    html += '<form id="aw-update" data-version="' + t.version + '">';
    if (t.lines) {
      html += '<h3>Материалы</h3>';
      t.lines.forEach((l, i) => {
        const n = t.amounts?.[i];
        html += edit
          ? '<label>' +
            esc(l.name) +
            ' · выдано ' +
            esc(l.issued) +
            ' ' +
            esc(l.unit) +
            '<input type="number" step="any" inputmode="decimal" min="0" max="' +
            esc(l.issued) +
            '" required placeholder="Расход" name="used' +
            i +
            '" value="' +
            esc(n ?? '') +
            '"><small data-aw-return></small></label>'
          : pair(
              l.name,
              n == null
                ? 'Выдано ' + l.issued
                : 'Расход ' + n + ' · Возврат ' + currency.format(M.returnQty(l, n)),
            );
      });
      html += hint(
        'Отчёт не изменяет склад. Уполномоченный сотрудник сверяет фактический возврат и проводит выдачу.',
      );
      if (privileged && t.amounts && d && !d.x.closed && ['review', 'done'].includes(t.state))
        html += actions(btn('postIssue:' + id, 'Проверить и оформить возврат', 'aw-primary'));
    }
    if (edit || (reviewer && !archived(t)))
      html +=
        '<label>Комментарий<textarea name="note" maxlength="1800" rows="3" placeholder="' +
        (edit ? 'Результат работы или вопрос' : 'Комментарий для исполнителя') +
        '"></textarea></label>';
    const action = (op, name, style = '') =>
      '<button type="submit" class="aw-btn ' +
      style +
      '" value="' +
      op +
      '" ' +
      (op !== 'report' ? 'formnovalidate' : '') +
      '>' +
      name +
      '</button>';
    html += actions(
      (edit
        ? (t.state !== 'active' ? action('start', 'Взять в работу') : '') +
          action('report', 'На проверку', 'aw-primary')
        : '') +
        (reviewer && t.state === 'review'
          ? action('accept', 'Принять ответ', 'aw-primary') + action('return', 'На доработку')
          : '') +
        (reviewer && !archived(t) ? action('cancel', 'Отменить задание', 'aw-link') : ''),
    );
    shell('Задание', html + '</form>');
    returns();
  }
  function returns() {
    const task = tasks.find((t) => t.id === stack.at(-1)?.code);
    for (const input of dialog.querySelectorAll('input[name^=used]')) {
      const l = task?.lines?.[Number(input.name.slice(4))];
      if (!l) continue;
      const returning = M.returnQty(l, Number(input.value)),
        crew = Math.max(0, l.issued - Number(input.value) - returning);
      input.nextElementSibling.textContent =
        input.value && input.validity.valid
          ? 'Вернуть на склад · ' +
            currency.format(returning) +
            ' ' +
            (l.unit || '') +
            (crew ? ' · Останется у бригады ' + currency.format(crew) : '')
          : '';
    }
  }
  async function commitTask(form, button) {
    const fields = Object.fromEntries(new FormData(form)),
      code = stack.at(-1).code;
    const op = form.id === 'aw-create' ? 'create' : button.value;
    let args;
    if (op === 'create') {
      const [kind, source] = JSON.parse(code),
        d = view.docs.get(code);
      args = { ...fields, id: form.dataset.request, org: d?.org || org(), kind, source };
      if (!args.subject.trim() || !args.note.trim()) throw Error('Заполните задачу и инструкцию.');
    } else {
      args = { id: code, version: Number(form.dataset.version), note: fields.note?.trim() || '' };
      if (['report', 'return', 'cancel'].includes(op) && !args.note) throw Error('Добавьте комментарий.');
      if (op === 'report')
        args.amounts = Array.from(form.querySelectorAll('input[name^=used]')).map((e) => Number(e.value));
    }
    const result = await rpc(op, args);
    await fetchTasks(true);
    stack = [{ name: 'tasks' }, { name: 'task', code: result.id }];
    paint();
  }
  function paint() {
    const { name, code } = stack.at(-1);
    if (privileged) read();
    if (name === 'tasks') return shell('Задания', taskList());
    if (name === 'task') return taskDetail(code);
    if (!privileged) return;
    if (name === 'assign') return compose(code);
    if (name === 'menu' || name === 'docs') {
      const menu = name === 'menu',
        filters = menu
          ? ''
          : '<div class="aw-filters">' +
            [['', 'Все'], ...Object.entries(kinds).map(([key, [label]]) => [key, label])]
              .map(([key, label]) => btn('kind:' + key, label, key === docFilter ? 'aw-selected' : ''))
              .join('') +
            '</div>';
      shell(
        menu ? 'Все разделы' : 'Поиск документов',
        filters +
          search(menu ? undefined : 'Проект, номер, сумма или название') +
          (menu ? actions(btn('classic', icon('restore') + 'Прежний вид', 'aw-link')) : ''),
        innerWidth > 700 ? 'input' : null,
      );
      results();
      return;
    }
    if (name === 'queue')
      return shell(
        'Что требует внимания',
        queue()
          .map((r) => row(r.a, r.i, r.name, r.text))
          .join('') || empty('Очередь пуста.'),
      );
    if (name === 'related') return related();
    if (name === 'desks' && actor.role === 'admin')
      return shell(
        'Рабочее место',
        hint('Выберите, с какими задачами начать. Права вашей учётной записи сохраняются.') +
          Object.entries(desks)
            .map(([k, [label, desc, nav]]) =>
              row('desk:' + k, k === desk ? 'ok' : sym(nav[0]), label, desc, '', k === desk ? 'aw-selected' : ''),
            )
            .join('') +
          actions(btn('classic', icon('restore', 16) + 'Прежний вид', 'aw-link')),
      );
    if (name === 'doc') return documentView(code);
    if (name === 'match') return match(code);
  }

  function triggerForm(formId, values, origin) {
    const evt = new CustomEvent('arbat:open-document', { detail: { formId, trigger: origin, values } });
    window.dispatchEvent(evt);
  }
  function quickAction(k, origin) {
    if (k === 'profile') {
      el('ab-profile-open').click();
      $('#ab-profile-tabs button')?.click();
      return;
    }
    if (k === 'batch') {
      go('work');
      $('#work [data-pane="work"]')?.click();
      el('openBatch').click();
      return;
    }
    if (k === 'receipt' || k === 'import') {
      go(k === 'receipt' ? 'materials:receipt' : 'cash');
      const trigger =
        k === 'receipt'
          ? $('#arbatWarehouseIntro [data-stock-trigger=whNewMove]')
          : Array.from(el('cash').querySelectorAll('button')).find(
              (b) => b.textContent.trim() === 'Импорт выписки',
            );
      trigger?.click();
      return;
    }
    if (Object.hasOwn(routes, k)) return go(k);
    const values = org() ? { org: org() } : {};
    if (k === 'in' || k === 'out') {
      values.type = k;
      k = 'cashForm';
    }
    triggerForm(k, values, origin);
  }
  function previewReturn(form) {
    const batch = form?.elements?.batch?.value;
    if (!batch || !active()) return;
    const issue = JSON.parse(localStorage.getItem('arbat-warehouse-v1') || '{}').projectIssues?.find(
      (i) => i.id === batch,
    );
    if (!issue) return;
    issue.lines.forEach((l, i) => {
      const input = form.elements['used' + i],
        value = Number(input?.value);
      if (!input) return;
      const result = input.closest('tr')?.lastElementChild;
      if (result)
        result.textContent = input.value && input.validity.valid ? currency.format(M.returnQty(l, value)) : '—';
    });
  }
  function kit(d, close = false, t = null) {
    const isIssue = d.kind === 'issue',
      key = isIssue ? d.x.dealId : d.key;
    if (
      t &&
      (!d.x.lines ||
        !t.amounts ||
        t.lines.length !== d.x.lines.length ||
        d.x.lines.some(
          (l, i) =>
            l.itemId !== t.lines[i].itemId ||
            +l.issued !== +t.lines[i].issued ||
            Number(l.fromCrew || 0) !== Number(t.lines[i].fromCrew || 0) ||
            Number(l.warehouseQty ?? l.issued) !== Number(t.lines[i].warehouseQty ?? t.lines[i].issued),
        ))
    )
      throw Error('Состав выдачи изменился. Запросите новый отчёт.');
    if (close && d.x.closed) throw Error('Выдача уже закрыта.');
    finish();
    go('materials:movement');
    $('#warehouseApp [data-pane=project]')?.click();
    function set(field, value) {
      if (!field || ![...field.options].some((o) => o.value === value))
        throw Error('Документ изменился. Проверьте проект и бригаду.');
      field.value = value;
      field.dispatchEvent(new Event('change', { bubbles: true }));
    }
    set(el('psDeal'), key);
    if (isIssue) set(el('psCrew'), d.x.crewId);
    el('psDeal').closest('label')?.scrollIntoView({ block: 'center' });
    if (!isIssue) return;
    if (!close) {
      Array.from(el('psIssues').querySelectorAll('[data-issue-id]'))
        .find((r) => r.dataset.issueId === d.key)
        ?.click();
      return;
    }
    el('psClose').click();
    const form = el('psForm');
    if (!form?.elements.batch) throw Error('Откройте выдачу из списка проекта.');
    set(form.elements.batch, d.key);
    previewReturn(form);
    if (t)
      t.amounts.forEach((value, i) => {
        const f = form.elements['used' + i];
        f.value = value;
        f.dispatchEvent(new Event('input', { bubbles: true }));
      });
  }
  function documentAction(a, code, origin) {
    read();
    let task;
    if (a === 'postIssue') {
      task = tasks.find((t) => t.id === code);
      code = ref('issue', task?.source_id);
    }
    const d = view.docs.get(code);
    if (!d) throw Error('Документ изменился. Обновите список.');
    if (a === 'kit' || d.kind === 'issue') return kit(d, a === 'closeIssue' || a === 'postIssue', task);
    finish();
    if (a === 'fromAct' || a === 'fromPay') {
      const values = { org: d.org, projectKey: d.projectKey };
      if (a === 'fromPay')
        Object.assign(values, { type: 'in', partyRef: d.x.customerId ? 'cp:' + d.x.customerId : '' });
      return triggerForm(a === 'fromAct' ? 'realizationForm' : 'cashForm', values, origin);
    }
    if (a === 'split') return allocOpen(d.key);
    if (a === 'payable') return window.arbatOpenPayables(d.payable.key);
    if (d.kind === 'deals') return window.showDealModal(d.key);
    if (d.kind === 'receipt') return window.arbatOpenReceipt(d.key);
    if (d.kind === 'workActs') return openWorkEdit('act', d.key);
    if (d.kind === 'calendar') return editCalendar(d.key);
    if (['fixedAssets', 'loanContracts'].includes(d.kind)) return window.arbatOpenFinancialSource(d.kind, d.key);
    openRecord(d.kind, d.key);
  }
  function changeMode(enable) {
    putPref('ui', enable ? 'work' : 'classic');
    finish();
    closeRail();
    body.classList.toggle('aw-on', enable);
    body.classList.remove('aw-home');
    if (profileButton) profileButton.textContent = enable ? 'Прежний вид' : 'Новый вид';
    if (!enable) {
      document.querySelectorAll('legend .aw-fold').forEach((b) => {
        b.closest('fieldset').classList.remove('aw-folded');
        b.closest('fieldset').querySelector('.aw-fold-note')?.remove();
        b.replaceWith(b.textContent);
      });
      ++requestNumber;
      tasks = [];
      people = [];
      view = null;
      start?.replaceChildren();
      employeePane?.replaceChildren();
      if (!privileged) el('ab-profile-heading').textContent = 'Личный кабинет';
      if (privileged) window.arbatNavigate(current);
      return;
    }
    if (privileged) go('home');
    else employeeView();
    fetchTasks(true);
  }
  async function handle(action, origin) {
    const at = action.indexOf(':'),
      a = at < 0 ? action : action.slice(0, at),
      k = at < 0 ? '' : action.slice(at + 1);
    if (busy) return;
    if (a === 'close') {
      if (canLeave()) finish();
      return;
    }
    if (a === 'back') return back();
    if (a === 'restore' || a === 'classic') {
      if (canLeave()) changeMode(a === 'restore');
      return;
    }
    if (!active()) return;
    if (a === 'refresh') return fetchTasks(true);
    if (a === 'tasks') {
      taskFilter = 'open';
      push('tasks');
      fetchTasks(true);
      return;
    }
    if (a === 'task') return push('task', k);
    if (a === 'filter') {
      taskFilter = k;
      paint();
      return;
    }
    if (!privileged) return;
    if (a === 'desk' && actor.role === 'admin' && Object.hasOwn(desks, k)) {
      desk = k;
      putPref('desk', k);
      finish();
      go('home');
      return;
    }
    if (a === 'menu' || a === 'docs' || a === 'browse') {
      query = '';
      showMore = 24;
      docFilter = k;
      push(a === 'browse' ? 'docs' : a);
      return;
    }
    if (a === 'more') {
      showMore += 24;
      results();
      return;
    }
    if (a === 'kind') {
      docFilter = k;
      showMore = 24;
      paint();
      return;
    }
    if (a === 'new') {
      if (!view) read();
      return push('assign', ref('route', home() ? desks[desk][2][0] : current));
    }
    if (a === 'density') {
      body.classList.toggle('aw-full');
      putPref('density', body.classList.contains('aw-full') ? 'full' : 'brief');
      moduleBar();
      return;
    }
    if (a === 'retry') return paint();
    if (a === 'fill') return updateTotals(k);
    if (a === 'unlink') return waitForSave(() => storeMatch(true));
    if (a === 'linked') {
      if (
        !(await window.arbatRequestModalClose(
          el(origin.closest('#dealModal') ? 'closeDealModal' : 'genericClose'),
        ))
      )
        return;
      if (
        el('dealModal').classList.contains('open') &&
        !(await window.arbatRequestModalClose(el('closeDealModal')))
      )
        return;
      push('doc', k);
      return;
    }
    if (!canLeave()) return;
    if (['related', 'desks', 'doc', 'match', 'assign', 'queue'].includes(a)) {
      push(a, k);
      return;
    }
    if (['source', 'kit', 'fromAct', 'fromPay', 'closeIssue', 'postIssue', 'payable', 'split'].includes(a))
      return documentAction(a, k, origin);
    finish();
    if (a === 'profile') return el('ab-profile-open').click();
    if (a === 'go' || a === 'home') return go(k || 'home');
    if (a === 'do') return quickAction(k, origin);
  }
  function report(e) {
    if (dialog.open) error(e);
    else window.alert(e.message || 'Не удалось выполнить действие');
  }
  async function waitForSave(callback) {
    if (busy) return;
    busy = true;
    dialog.setAttribute('aria-busy', 'true');
    try {
      await callback();
    } catch (e) {
      report(e);
    } finally {
      busy = false;
      dialog.removeAttribute('aria-busy');
    }
  }
  function linkBar(id) {
    const modal = el(id),
      isDeal = id === 'dealModal',
      node = make('div', isDeal ? 'aw-deal-links' : 'aw-source-links');
    modal.querySelector('.modal-head').after(node);
    const sync = () => {
      if (!active() || !modal.classList.contains('open')) return;
      const target = isDeal ? { key: 'deals', id: modalDealId } : genericTarget;
      const code = target && Object.hasOwn(kinds, target.key) ? ref(target.key, target.id) : '';
      if (node.dataset.source === code) return;
      node.dataset.source = code;
      node.innerHTML = code
        ? btn(
            'linked:' + code,
            icon('deals', 17) + 'Связанные документы и задания' + icon('right', 15),
            'aw-link',
          )
        : '';
    };
    new MutationObserver(sync).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }
  function init(value, api) {
    if (!['admin', 'accountant', 'employee'].includes(value?.role)) return;
    if (actor) {
      if (actor.user_id !== value.user_id || actor.role !== value.role) window.location.reload();
      return;
    }
    actor = value;
    remote = api;
    privileged = actor.role !== 'employee';
    baseKey = 'arbat:workdesk:' + accountKey() + ':';
    const preset = getPref('desk');
    desk = actor.role === 'admin' ? (Object.hasOwn(desks, preset) ? preset : 'owner') : 'accounts';
    dialog = make('dialog', 'aw-dialog', privileged ? body : el('ab-profile-window'));
    dialog.setAttribute('aria-labelledby', 'aw-dialog-title');
    dialog.addEventListener('cancel', (e) => {
      e.preventDefault();
      back();
    });
    dialog.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') e.stopPropagation();
    });
    dialog.addEventListener('submit', (e) => {
      e.preventDefault();
      const form = e.target;
      waitForSave(() => (form.id === 'aw-match' ? storeMatch() : commitTask(form, e.submitter)));
    });
    dialog.addEventListener('input', (e) => {
      if (e.target.matches('[data-aw-search]')) {
        query = e.target.value;
        showMore = 24;
        results();
        return;
      }
      dirty = true;
      if (e.target.hasAttribute('data-aw-amount')) updateTotals();
      if (e.target.name?.startsWith('used')) returns();
    });
    document.addEventListener('click', (e) => {
      const b = e.target.closest('button[data-aw]');
      if (!b) return;
      e.preventDefault();
      handle(b.dataset.aw, b).catch(report);
    });
    profileButton = make('button', 'aw-preference', el('ab-profile-logout-area'));
    profileButton.type = 'button';
    profileButton.textContent = 'Новый вид';
    profileButton.onclick = () => changeMode(!active());
    if (privileged) {
      current = getRoute();
      rail = make('nav', 'aw-rail');
      rail.setAttribute('aria-label', 'Моё рабочее место');
      el('tabs').before(rail);
      top = make('div', 'aw-top');
      el('os-account').before(top);
      heading = make('h1', 'aw-heading');
      heading.tabIndex = -1;
      el('title').after(heading);
      const h = $('main .ui-page-heading');
      bar = make('div', 'aw-bar');
      start = make('div', 'aw-start');
      h.after(bar, start);
      mobile = make('nav', 'aw-mobile', body);
      mobile.setAttribute('aria-label', 'Быстрый доступ');
      document.addEventListener('arbat:navigate', onRoute);
      body.classList.toggle('aw-full', getPref('density') === 'full');
      document.addEventListener('click', registerDetail, true);
      document.addEventListener('keydown', registerDetail, true);
      formGroups();
      for (const name of ['input', 'change'])
        document.addEventListener(name, (e) => {
          if (e.target.closest('#psForm')) previewReturn(el('psForm'));
        });
      linkBar('genericModal');
      linkBar('dealModal');
      const refresh = () => {
        if (!active() || !home()) return;
        clearTimeout(refreshTimer);
        refreshTimer = setTimeout(draw, 90);
      };
      el('orgFilter').addEventListener('change', () => {
        chrome();
        refresh();
      });
      for (const key of ['arbat:cloud-update', 'arbat-warehouse-changed', 'arbat:document-saved'])
        window.addEventListener(key, refresh);
      const original = window.render;
      window.render = function () {
        const result = original.apply(this, arguments);
        refresh();
        return result;
      };
    } else {
      employeePane = make('div', 'aw-personal');
      el('ab-profile-tabs').before(employeePane);
    }
    const u = new URL(location.href),
      mode = u.searchParams.get('ui');
    if (mode === 'classic' || mode === 'work') {
      putPref('ui', mode);
      u.searchParams.delete('ui');
      try {
        history.replaceState(history.state, '', u.href);
      } catch {}
    }
    const use = mode === 'work' || (mode !== 'classic' && getPref('ui') !== 'classic');
    if (use) changeMode(true);
    window.addEventListener('focus', () => {
      if (!busy && active()) fetchTasks();
    });
    setInterval(() => {
      if (active() && !document.hidden && !busy) fetchTasks();
    }, 90000);
  }
  window.arbatDeskReady = (value, api) => {
    try {
      init(value, api);
    } catch (e) {
      body.classList.remove('aw-on', 'aw-home');
      console.warn('Workdesk unavailable', e);
    }
  };
  window.dispatchEvent(new Event('arbat:desk-loaded'));
})();
