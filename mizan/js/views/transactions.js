import { button, h, icon, money, option, pageHead } from '../ui/dom.js';
import { openTransactionForm } from '../ui/transaction-form.js';
import { openWalletForm } from '../ui/wallet-form.js';
import { transactionPlace, transactionRow, transactionTitle } from './transaction-row.js';
import { summarize, TYPES } from '../core/ledger.js';
import { formatAmount, amountToInput } from '../core/money.js';
import { formatDay, formatMonth, monthOf, today, yesterday } from '../core/dates.js';
import { categoryName, walletName } from '../core/catalog.js';
import { matches } from '../core/search.js';
import { lang, t } from '../prefs.js';

const PAGE = 100;
const blank = () => ({ query: '', type: '', wallet: '', category: '', month: '' });
let filters = blank();

/* Opening the page from a wallet starts with only that wallet selected. */
export const filterByWallet = (id) => { filters = { ...blank(), wallet: id }; };
export const resetFilters = () => { filters = blank(); };

function find(state) {
  return state.transactions.filter((tx) =>
    (!filters.type || tx.type === filters.type) &&
    (!filters.wallet || tx.walletId === filters.wallet || tx.toWalletId === filters.wallet) &&
    (!filters.category || tx.categoryId === filters.category) &&
    (!filters.month || monthOf(tx.date) === filters.month) &&
    (!filters.query || matches(filters.query, [transactionTitle(state, tx), transactionPlace(state, tx), t('type.' + tx.type), tx.note,
      formatAmount(tx.amount, state.currency, lang()), amountToInput(tx.amount, state.currency)])));
}

export function transactions(store) {
  const { state } = store;
  if (!state.wallets.length) {
    return h('div', { class: 'narrow' }, pageHead(t('nav.transactions')),
      h('section', { class: 'panel empty' }, h('p', null, t('tx.needWallet')),
        button(t('wallet.add'), { iconName: 'plus', onclick: () => openWalletForm(store) })));
  }
  /* Drop choices that no longer exist (deleted wallet, restored backup…). */
  if (!state.wallets.some((w) => w.id === filters.wallet)) filters.wallet = '';
  if (!state.categories.some((c) => c.id === filters.category)) filters.category = '';
  const months = [...new Set(state.transactions.map((tx) => monthOf(tx.date)))];
  if (!months.includes(filters.month)) filters.month = '';

  let shown = PAGE;
  const results = h('div', { class: 'results' });

  function draw() {
    const found = find(state);
    const filtered = Object.values(filters).some(Boolean);
    clear.hidden = !filtered;
    if (!found.length) {
      results.replaceChildren(h('section', { class: 'panel empty' }, h('p', { role: 'status' }, t(filtered ? 'tx.noMatch' : 'tx.none'))));
      return;
    }
    const sums = summarize(found);
    const days = new Map();
    for (const tx of found.slice(0, shown)) {
      if (!days.has(tx.date)) days.set(tx.date, []);
      days.get(tx.date).push(tx);
    }
    const dayName = (d) => (d === today() ? t('date.today') : d === yesterday() ? t('date.yesterday') : formatDay(d, lang()));
    results.replaceChildren(
      h('dl', { class: 'totals' },
        h('div', null, h('dt', null, t('tx.count')), h('dd', { role: 'status' }, String(found.length))),
        h('div', null, h('dt', null, t('type.incomeTotal')), h('dd', null, money(sums.income, state.currency, { unit: false }))),
        h('div', null, h('dt', null, t('type.expenseTotal')), h('dd', null, money(sums.expense, state.currency, { unit: false })))),
      ...[...days].map(([date, list]) => h('section', { class: 'day' }, h('h2', null, dayName(date)),
        h('ul', { class: 'rows panel', role: 'list' }, list.map((tx) => transactionRow(store, tx, { walletId: filters.wallet }))))),
      found.length > shown ? button(t('tx.more'), { kind: 'quiet', onclick: () => { shown += PAGE; draw(); } }) : '');
  }

  const select = (key, label, items) => h('select', { 'aria-label': label, 'data-filter': key,
    onchange: (event) => { filters[key] = event.target.value; shown = PAGE; draw(); } },
  option('', label, !filters[key]), items.map(([value, text]) => option(value, text, value === filters[key])));

  const search = h('input', { type: 'search', 'aria-label': t('tx.search'), placeholder: t('tx.search'), autocomplete: 'off', value: filters.query,
    oninput: (event) => { filters.query = event.target.value; shown = PAGE; draw(); } });
  const group = (type) => state.categories.filter((c) => c.type === type).map((c) => [c.id, categoryName(c, lang())]);
  const controls = h('div', { class: 'filters' },
    h('div', { class: 'search' }, icon('search'), search),
    select('type', t('filter.type'), TYPES.map((x) => [x, t('type.' + x)])),
    select('wallet', t('filter.wallet'), state.wallets.map((w) => [w.id, walletName(w, lang())])),
    select('category', t('filter.category'), [...group('expense'), ...group('income')]),
    select('month', t('filter.month'), months.map((m) => [m, formatMonth(m, lang())])));
  const clear = button(t('filter.clear'), { kind: 'text', onclick: () => {
    resetFilters();
    search.value = '';
    controls.querySelectorAll('select').forEach((s) => { s.value = ''; });
    draw();
    search.focus();
  } });

  draw();
  return h('div', { class: 'narrow' },
    pageHead(t('nav.transactions'), button(t('tx.add'), { iconName: 'plus', 'data-key': 'tx-add',
      onclick: () => openTransactionForm(store, { walletId: filters.wallet }) })),
    controls, clear, results);
}
