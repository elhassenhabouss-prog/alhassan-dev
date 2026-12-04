/* One transaction as a button that opens it for editing. */
import { h, icon, money } from '../ui/dom.js';
import { openTransactionForm } from '../ui/transaction-form.js';
import { effectOn } from '../core/ledger.js';
import { categoryName, walletName } from '../core/catalog.js';
import { formatShortDay } from '../core/dates.js';
import { lang, t } from '../prefs.js';

export const nameOfWallet = (state, id) => walletName(state.wallets.find((w) => w.id === id), lang());

export function transactionTitle(state, tx) {
  if (tx.type === 'transfer') return t('type.transfer');
  return categoryName(state.categories.find((c) => c.id === tx.categoryId), lang());
}
export function transactionPlace(state, tx) {
  if (tx.type !== 'transfer') return nameOfWallet(state, tx.walletId);
  return t('tx.fromTo', { from: nameOfWallet(state, tx.walletId), to: nameOfWallet(state, tx.toWalletId) });
}

/* Transfers are neutral, unless looked at from one wallet's side. */
export function transactionRow(store, tx, { walletId, dated } = {}) {
  const { state } = store;
  let signed = tx.amount;
  let plus = false;
  if (tx.type !== 'transfer' || walletId) {
    signed = effectOn(tx, walletId || tx.walletId);
    plus = true;
  }
  return h('li', null, h('button', { type: 'button', class: 'row', 'data-key': 'tx-' + tx.id, onclick: () => openTransactionForm(store, { tx }) },
    h('span', { class: `row__icon row__icon--${tx.type}` }, icon(tx.type)),
    h('span', { class: 'row__main' },
      h('span', { class: 'row__title' }, transactionTitle(state, tx),
        tx.type !== 'transfer' && h('span', { class: 'visually-hidden' }, ' (' + t('type.' + tx.type) + ')')),
      h('span', { class: 'row__sub' }, [dated && formatShortDay(tx.date, lang()), transactionPlace(state, tx), tx.note].filter(Boolean).map((x, i) => [i ? t('list.separator') : '', h('bdi', null, x)]))),
    money(signed, state.currency, { plus, unit: false, className: tx.type === 'income' ? 'money--income' : '' })));
}
