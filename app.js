(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const nf1 = new Intl.NumberFormat('ru-RU', { maximumFractionDigits: 1 });
  const nfLoad = new Intl.NumberFormat('ru-RU', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

  /* ---------- Данные из задания ---------- */
  const PERIODS = {
    june:   { label: 'Июнь',   to: 'июню',   warm: 92,  hot: 9 },
    july:   { label: 'Июль',   to: 'июлю',   warm: 127, hot: 14 },
    august: { label: 'Август', to: 'августу', warm: 176, hot: 18 },
  };
  const MONTH_ORDER = ['june', 'july', 'august'];

  const FUNNELS = {
    warm: {
      label: 'Тёплые контакты',
      stages: [
        { name: 'Вошли в воронку',                  note: 'тёплые контакты',      value: 100 },
        { name: 'Начали диалог',                     note: '64% от входящих',      value: 64 },
        { name: 'Оформили заказ / внесли деньги',    note: '28% от диалогов',      value: 18 },
        { name: 'Полностью оплатили за 14 дней',     note: '39% от заказов',       value: 7 },
      ],
      big: '7',
      caption: 'тёплых контактов полностью оплачивают программу за 14 дней',
      compareLabel: 'Горячие заявки',
      compareValue: '43 из 100',
      compareDiff: '×6,1 разница',
      insight: 'Горячая заявка уже пришла за покупкой: 61 из 100 оформляют заказ или вносят деньги, а 43 оплачивают полностью. Тёплые контакты требуют прогрева — и это нормально.',
      aria: 'Воронка тёплых контактов: из 100 начали диалог 64, оформили заказ 18, полностью оплатили 7.',
    },
    hot: {
      label: 'Горячие заявки',
      stages: [
        { name: 'Вошли в воронку',                  note: 'горячие заявки',       value: 100 },
        { name: 'Начали диалог',                     note: '82% от входящих',      value: 82 },
        { name: 'Оформили заказ / внесли деньги',    note: '74% от диалогов',      value: 61 },
        { name: 'Полностью оплатили за 14 дней',     note: '70% от заказов',       value: 43 },
      ],
      big: '43',
      caption: 'горячих заявок полностью оплачивают программу за 14 дней',
      compareLabel: 'Тёплые контакты',
      compareValue: '7 из 100',
      compareDiff: 'в 6,1 раза реже',
      insight: 'Горячая заявка уже пришла за покупкой: 61 из 100 оформляют заказ или вносят деньги, а 43 оплачивают полностью. Тёплые контакты требуют прогрева — и это нормально.',
      aria: 'Воронка горячих заявок: из 100 начали диалог 82, оформили заказ 61, полностью оплатили 43.',
    },
  };

  /* ---------- 02 · Период и динамика ---------- */
  const warmChart = $('#warmChart');
  const hotChart = $('#hotChart');
  const periodButtons = $$('[data-period]');
  const warmValue = $('#warmValue');
  const warmDelta = $('#warmDelta');
  const hotValue = $('#hotValue');
  const hotDelta = $('#hotDelta');
  const hotShare = $('#hotShare');
  const hotShareNote = $('#hotShareNote');

  function buildBarChart(container, dataKey, max) {
    container.innerHTML = '';
    MONTH_ORDER.forEach((key) => {
      const p = PERIODS[key];
      const col = document.createElement('div');
      col.className = 'bar-col';
      col.dataset.month = key;
      col.innerHTML = `
        <span class="bar-val">${p[dataKey]}</span>
        <div class="bar-wrap"><div class="bar" style="height:0%"></div></div>
        <span class="bar-month">${p.label}</span>`;
      container.appendChild(col);
    });
  }

  function updateCharts(activeKey) {
    const charts = [
      { el: warmChart, key: 'warm', max: 176, label: 'Тёплые контакты в день' },
      { el: hotChart,  key: 'hot',  max: 18,  label: 'Горячие заявки в день' },
    ];
    charts.forEach(({ el, key, max, label }) => {
      if (!el) return;
      $$('.bar-col', el).forEach((col) => {
        const month = col.dataset.month;
        const value = PERIODS[month][key];
        col.classList.toggle('is-active', month === activeKey);
        const bar = $('.bar', col);
        if (bar) bar.style.height = `${(value / max) * 100}%`;
      });
      const parts = MONTH_ORDER.map((k) => `${PERIODS[k].label.toLowerCase()} ${PERIODS[k][key]}`);
      el.setAttribute('aria-label', `${label}: ${parts.join(', ')}`);
    });
  }

  function fmtDelta(current, previous, prevTo) {
    if (previous == null) return 'старт наблюдения';
    const delta = ((current - previous) / previous) * 100;
    const sign = delta > 0 ? '+' : '';
    return `${sign}${nf1.format(delta)}% к ${prevTo}`;
  }

  function updatePeriod(key) {
    const p = PERIODS[key];
    if (!p) return;
    const idx = MONTH_ORDER.indexOf(key);
    const prevKey = idx > 0 ? MONTH_ORDER[idx - 1] : null;
    const prev = prevKey ? PERIODS[prevKey] : null;

    warmValue.textContent = p.warm;
    warmDelta.textContent = fmtDelta(p.warm, prev ? prev.warm : null, prev ? prev.to : '');
    warmDelta.classList.toggle('kpi-delta--muted', !prev);

    hotValue.textContent = p.hot;
    hotDelta.textContent = fmtDelta(p.hot, prev ? prev.hot : null, prev ? prev.to : '');
    hotDelta.classList.toggle('kpi-delta--muted', !prev);

    hotShare.textContent = `${nf1.format((p.hot / p.warm) * 100)}%`;
    hotShareNote.textContent = `1 горячая на ${nf1.format(p.warm / p.hot)} тёплых`;

    periodButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.period === key ? 'true' : 'false');
    });
    updateCharts(key);
  }

  buildBarChart(warmChart, 'warm', 176);
  buildBarChart(hotChart, 'hot', 18);
  periodButtons.forEach((btn) => {
    btn.addEventListener('click', () => updatePeriod(btn.dataset.period));
  });
  updatePeriod('august');
  requestAnimationFrame(() => requestAnimationFrame(() => updateCharts('august')));
  // На случай, если вкладка открыта в фоне: всё равно проявим бары
  setTimeout(() => updateCharts($('[data-period][aria-pressed="true"]')?.dataset.period || 'august'), 300);

  /* ---------- 04 · Воронка ---------- */
  const funnelBars = $('#funnelBars');
  const funnelButtons = $$('[data-funnel]');
  const funnelInsightLabel = $('#funnelInsightLabel');
  const funnelBig = $('#funnelBig');
  const funnelCaption = $('#funnelCaption');
  const funnelCompare = $('#funnelCompare');
  const funnelNote = $('.funnel-note');
  let funnelRows = [];

  function buildFunnel() {
    funnelBars.innerHTML = '';
    funnelRows = FUNNELS.warm.stages.map((stage) => {
      const row = document.createElement('div');
      row.className = 'funnel-row';
      row.innerHTML = `
        <div class="funnel-name"><b></b><span></span></div>
        <div class="funnel-track"><div class="funnel-fill" style="--w:0%"></div></div>
        <div class="funnel-value"></div>`;
      funnelBars.appendChild(row);
      return {
        row,
        name: $('.funnel-name b', row),
        note: $('.funnel-name span', row),
        fill: $('.funnel-fill', row),
        value: $('.funnel-value', row),
      };
    });
  }

  function updateFunnel(kind, animate = true) {
    const data = FUNNELS[kind];
    if (!data) return;

    data.stages.forEach((stage, i) => {
      const item = funnelRows[i];
      if (!item) return;
      item.name.textContent = stage.name;
      item.note.textContent = stage.note;
      item.value.innerHTML = `${stage.value} <small>/100</small>`;
      item.fill.style.setProperty('--w', `${animate ? stage.value : 0}%`);
      if (!animate) {
        requestAnimationFrame(() => requestAnimationFrame(() => {
          item.fill.style.setProperty('--w', `${stage.value}%`);
        }));
      }
    });

    funnelBars.setAttribute('aria-label', data.aria);
    funnelInsightLabel.textContent = data.label;
    funnelBig.innerHTML = `${data.big} <small>из 100</small>`;
    funnelCaption.textContent = data.caption;
    funnelCompare.innerHTML = `
      <span>${data.compareLabel}</span>
      <b>${data.compareValue}</b>
      <em>${data.compareDiff}</em>`;
    funnelNote.textContent = data.insight;

    funnelButtons.forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.funnel === kind ? 'true' : 'false');
    });
  }

  buildFunnel();
  funnelButtons.forEach((btn) => {
    btn.addEventListener('click', () => updateFunnel(btn.dataset.funnel));
  });
  updateFunnel('warm', false);

  /* ---------- 05 · Калькулятор штата ---------- */
  const DEMAND = 48;          // полезных часов в день
  const PER_MANAGER = 7;      // часов на менеджера за смену
  const MIN_SHIFT = Math.ceil(DEMAND / PER_MANAGER); // 7 менеджеров в смене
  const MAX_MANAGERS = 12;
  const MAX_CAPACITY = MAX_MANAGERS * PER_MANAGER;

  function plural(n, one, few, many) {
    const n10 = n % 10;
    const n100 = n % 100;
    if (n10 === 1 && n100 !== 11) return one;
    if (n10 >= 2 && n10 <= 4 && (n100 < 10 || n100 >= 20)) return few;
    return many;
  }

  const calcPanel = $('.calc-panel');
  const staffRange = $('#staffRange');
  const staffValue = $('#staffValue');
  const staffStatus = $('#staffStatus');
  const staffCapacity = $('#staffCapacity');
  const staffLoad = $('#staffLoad');
  const staffUtil = $('#staffUtil');
  const staffNote = $('#staffNote');
  const capacityFill = $('#capacityFill');
  const staffMinus = $('#staffMinus');
  const staffPlus = $('#staffPlus');

  function updateStaff() {
    const n = Math.max(4, Math.min(MAX_MANAGERS, parseInt(staffRange.value, 10) || 7));
    staffRange.value = n;
    staffValue.textContent = n;

    const capacity = n * PER_MANAGER;
    const load = DEMAND / n;
    const util = (DEMAND / capacity) * 100;

    let status = 'reserve';
    let statusLabel = 'Резерв';
    let note = '';

    if (capacity < DEMAND) {
      status = 'deficit';
      statusLabel = 'Дефицит';
      const missing = DEMAND - capacity;
      const needMore = MIN_SHIFT - n;
      note = `Не хватает ${missing} ч в день — нужно минимум ${MIN_SHIFT} менеджеров в смене (добавьте ещё ${needMore}).`;
    } else if (util >= 90) {
      status = 'balance';
      statusLabel = 'Баланс';
      note = `${capacity} ч мощности на 48 ч нагрузки — оптимум. Нагрузка на человека ${nfLoad.format(load)} ч из 7 доступных.`;
    } else {
      status = 'reserve';
      statusLabel = 'Резерв';
      const spare = capacity - DEMAND;
      const sparePct = Math.round(100 - util);
      note = `Запас ${spare} ч в день (${sparePct}%). Подходит для закрытия пиков запусков и подмен.`;
    }

    calcPanel.dataset.status = status;
    staffStatus.dataset.status = status;
    staffStatus.textContent = statusLabel;
    staffCapacity.textContent = `${capacity} ч`;
    staffLoad.textContent = `${nfLoad.format(load)} ч`;
    staffUtil.textContent = `${Math.round(util)}%`;
    staffNote.textContent = note;
    capacityFill.style.setProperty('--w', `${(capacity / MAX_CAPACITY) * 100}%`);
    staffRange.setAttribute('aria-valuetext', `${n} ${plural(n, 'менеджер', 'менеджера', 'менеджеров')} в смене, нагрузка ${nfLoad.format(load)} часов на человека, статус: ${statusLabel.toLowerCase()}`);
  }

  function stepStaff(delta) {
    const next = Math.max(4, Math.min(MAX_MANAGERS, parseInt(staffRange.value, 10) + delta));
    staffRange.value = next;
    updateStaff();
  }

  staffRange.addEventListener('input', updateStaff);
  staffMinus.addEventListener('click', () => stepStaff(-1));
  staffPlus.addEventListener('click', () => stepStaff(1));
  updateStaff();

  /* ---------- 06 · Модалка «Показать рекомендацию» ---------- */
  const dialog = $('#recDialog');
  const openButtons = $$('#openRec, [data-open-rec]');
  const closeButtons = [$('#closeRec'), $('#closeRec2')].filter(Boolean);
  const dialogToStaff = $('#dialogToStaff');

  function openDialog() {
    if (!dialog) return;
    if (typeof dialog.showModal === 'function') {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
    document.documentElement.classList.add('modal-open');
  }
  function closeDialog() {
    if (!dialog) return;
    if (typeof dialog.close === 'function' && dialog.open) dialog.close();
    else dialog.removeAttribute('open');
    document.documentElement.classList.remove('modal-open');
  }

  openButtons.forEach((btn) => btn.addEventListener('click', openDialog));
  closeButtons.forEach((btn) => btn.addEventListener('click', closeDialog));
  if (dialog) {
    dialog.addEventListener('close', () => document.documentElement.classList.remove('modal-open'));
    dialog.addEventListener('click', (event) => {
      if (event.target === dialog) closeDialog();
    });
  }
  if (dialogToStaff) {
    dialogToStaff.addEventListener('click', () => {
      closeDialog();
      const staff = $('#staff');
      if (staff) staff.scrollIntoView({ behavior: 'smooth', block: 'start' });
      window.setTimeout(() => {
        if (staffRange) staffRange.focus({ preventScroll: true });
      }, 450);
    });
  }

  /* ---------- Мягкое появление секций ---------- */
  const revealEls = $$('.reveal');
  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduced || !('IntersectionObserver' in window)) {
    revealEls.forEach((el) => el.classList.add('is-visible'));
  } else {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    revealEls.forEach((el) => observer.observe(el));
    // Страховка: если секция уже видна при загрузке
    revealEls.forEach((el) => {
      const rect = el.getBoundingClientRect();
      if (rect.top < window.innerHeight * 0.92) el.classList.add('is-visible');
    });
  }
})();
