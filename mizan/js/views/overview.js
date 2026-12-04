import { button, h, iconButton, logo, money } from '../ui/dom.js';
import { openTransactionForm } from '../ui/transaction-form.js';
import { openWalletForm } from '../ui/wallet-form.js';
import { walletRow } from './wallets.js';
import { transactionRow } from './transaction-row.js';
import { byCategory, inMonth, summarize } from '../core/ledger.js';
import { formatMonth, monthOf, shiftMonth, today } from '../core/dates.js';
import { add } from '../core/money.js';
import { categoryName } from '../core/catalog.js';
import { lang, t } from '../prefs.js';

const TOP_CATEGORIES = 6;
let month = null; /* null follows the current month */

function welcome(store) {
  return h('section', { class: 'welcome' }, logo(),
    h('h1', { tabindex: '-1' }, t('app.tagline')),
    h('p', null, t('welcome.text')),
    button(t('welcome.action'), { iconName: 'plus', onclick: () => openWalletForm(store) }),
    h('p', { class: 'welcome__privacy' }, t('privacy.short')));
}

/* Income and expenses weighed against each other from one pivot. The figures
   above it carry the values, so the drawing is decorative. */
function scale({ income, expense }) {
  const max = Math.max(income, expense);
  const share = (value) => (value ? `${Math.max((value / max) * 100, 1.5)}%` : '0%');
  return h('div', { class: 'scale', 'aria-hidden': 'true' },
    h('div', { class: 'scale__side scale__side--income' }, h('span', { width: share(income) })),
    h('div', { class: 'scale__pivot' }),
    h('div', { class: 'scale__side scale__side--expense' }, h('span', { width: share(expense) })));
}

function monthPanel(state, current, changeMonth) {
  const list = inMonth(state.transactions, current);
  const sums = summarize(list);
  const figure = (key) => h('div', { class: `figure figure--${key}` }, h('dt', null, t(`type.${key}Total`)),
    h('dd', null, money(sums[key], state.currency, { unit: false })));
  return h('div', { class: 'month' },
    h('div', { class: 'month__head' },
      iconButton(t('month.previous'), 'chevron', { class: 'icon-button icon-button--back', 'data-key': 'month-prev', onclick: () => changeMonth(-1) }),
      h('h2', { 'aria-live': 'polite' }, formatMonth(current, lang())),
      iconButton(t('month.next'), 'chevron', { class: 'icon-button', 'data-key': 'month-next',
        disabled: current >= monthOf(today()), onclick: () => changeMonth(1) })),
    h('dl', { class: 'month__figures' }, figure('income'), figure('expense')),
    scale(sums),
    h('p', { class: 'month__net' }, list.length ? [t('month.net'), ' ', money(sums.net, state.currency, { plus: true })] : t('month.empty')));
}

function categories(state, current) {
  const groups = byCategory(inMonth(state.transactions, current), 'expense');
  if (!groups.length) return null;
  const rows = groups.slice(0, TOP_CATEGORIES).map(({ categoryId, amount }) =>
    ({ name: categoryName(state.categories.find((c) => c.id === categoryId), lang()), amount }));
  const rest = groups.slice(TOP_CATEGORIES);
  if (rest.length) rows.push({ name: t('overview.otherCategories'), amount: rest.reduce((sum, g) => add(sum, g.amount), 0) });
  const max = Math.max(...rows.map((r) => r.amount));
  return h('section', { class: 'panel' },
    h('div', { class: 'panel__head' }, h('h2', null, t('overview.categories')), h('p', null, formatMonth(current, lang()))),
    h('ul', { class: 'bars', role: 'list' }, rows.map((r) => h('li', null,
      h('span', { class: 'bars__name' }, r.name),
      money(r.amount, state.currency, { unit: false }),
      h('span', { class: 'bars__track', 'aria-hidden': 'true' }, h('span', { width: `${(r.amount / max) * 100}%` }))))));
}

export function overview(store, { refresh }) {
  const { state } = store;
  if (!state.wallets.length) return welcome(store);
  const latest = monthOf(today());
  const current = month || latest;
  const changeMonth = (by) => {
    const next = shiftMonth(current, by);
    month = next >= latest ? null : next;
    refresh({ focus: by > 0 && month ? 'month-next' : 'month-prev' });
  };
  const recent = state.transactions.slice(0, 6);
  return h('div', { class: 'overview' },
    h('section', { class: 'balance' },
      h('div', { class: 'balance__total' },
        h('h1', { tabindex: '-1' }, t('overview.total')),
        h('p', { class: 'balance__figure' }, money(state.total, state.currency, { className: Math.abs(state.total) >= 1e11 ? 'money--long' : '' })),
        h('p', { class: 'balance__note' }, t('overview.walletCount', { count: state.wallets.filter((w) => !w.archived).length }))),
      monthPanel(state, current, changeMonth)),
    h('div', { class: 'overview__columns' },
      h('section', { class: 'panel' },
        h('div', { class: 'panel__head' }, h('h2', null, t('overview.recent')),
          recent.length > 0 && h('a', { href: '#/transactions', class: 'link' }, t('overview.all'))),
        recent.length
          ? h('ul', { class: 'rows', role: 'list' }, recent.map((tx) => transactionRow(store, tx, { dated: true })))
          : h('div', { class: 'empty' }, h('p', null, t('tx.none')),
            button(t('tx.add'), { kind: 'quiet', iconName: 'plus', onclick: () => openTransactionForm(store) }))),
      h('section', { class: 'panel overview__wallets' },
        h('div', { class: 'panel__head' }, h('h2', null, t('nav.wallets')), h('a', { href: '#/wallets', class: 'link' }, t('overview.manage'))),
        h('ul', { class: 'rows', role: 'list' }, state.wallets.filter((w) => !w.archived).map((w) => walletRow(store, w)))),
      categories(state, current)));
}
