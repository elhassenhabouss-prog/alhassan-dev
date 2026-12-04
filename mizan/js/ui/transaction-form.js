/* Record or edit an income, an expense or a transfer. */
import { button, h, icon, money, option } from './dom.js';
import { choices, field, form } from './form.js';
import { confirmSheet, openSheet } from './sheet.js';
import { showError, toast } from './toast.js';
import { amountToInput, parseAmount } from '../core/money.js';
import { effectOn, NOTE_MAX, TYPES } from '../core/ledger.js';
import { isDate, today } from '../core/dates.js';
import { categoryName, fallbackCategory, walletName } from '../core/catalog.js';
import { lang, t } from '../prefs.js';

export async function removeTransaction(store, tx) {
  const sure = await confirmSheet({ title: t('tx.deleteTitle'), text: t('tx.deleteText'), action: t('action.delete') });
  if (!sure) return false;
  try {
    await store.deleteTransaction(tx.id);
    toast(t('tx.deleted'));
    return true;
  } catch (error) { showError(error); return false; }
}

export function openTransactionForm(store, { tx, walletId } = {}) {
  const { state } = store;
  const usable = state.wallets.filter((w) => !w.archived || w.id === tx?.walletId || w.id === tx?.toWalletId);
  let type = tx?.type || 'expense';

  const recent = state.transactions.find((x) => usable.some((w) => w.id === x.walletId))?.walletId;
  const from = tx?.walletId || (usable.some((w) => w.id === walletId) && walletId) || recent || usable[0].id;
  const to = tx?.toWalletId || usable.find((w) => w.id !== from)?.id;
  const walletSelect = (selected) => h('select', { onchange: () => updateHints() },
    usable.map((w) => option(w.id, walletName(w, lang()), w.id === selected)));

  const amount = field(t('tx.amount'), h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr',
    class: 'input--amount', placeholder: '0', maxlength: '30', autofocus: true,
    value: tx ? amountToInput(tx.amount, state.currency) : '', oninput: () => updateHints() }));
  const wallet = field(t('tx.wallet'), walletSelect(from));
  const toWallet = field(t('tx.toWallet'), walletSelect(to));
  const category = field(t('tx.category'), h('select'));
  const date = field(t('tx.date'), h('input', { type: 'date', max: today(), min: '1900-01-01', value: tx?.date || today() }));
  const note = field(t('tx.note'), h('input', { type: 'text', maxlength: String(NOTE_MAX), autocomplete: 'off', value: tx?.note || '' }));

  function draft(value) {
    return { type, amount: value, walletId: wallet.control.value,
      toWalletId: type === 'transfer' ? toWallet.control.value : null };
  }

  /* Balance of a wallet once this form is saved (replacing the edited entry). */
  function balanceAfter(id, value) {
    return state.balances.get(id) - (tx ? effectOn(tx, id) : 0) + effectOn(draft(value), id);
  }

  function updateHints() {
    const { value } = parseAmount(amount.control.value, state.currency);
    amount.setHint(value ? money(value, state.currency) : '');
    for (const [target, active] of [[wallet, true], [toWallet, type === 'transfer']]) {
      const id = target.control.value;
      if (!active || !id) { target.setHint(); continue; }
      const after = balanceAfter(id, value || 0);
      target.setHint(h('span', null, t(value ? 'tx.balanceAfter' : 'tx.balanceNow'), ' ', money(after, state.currency)),
        after < 0 ? h('span', { class: 'warning' }, ' ', t('tx.negative')) : '');
    }
  }

  function setType(next) {
    type = next;
    const transfer = type === 'transfer';
    wallet.el.querySelector('label').textContent = t(transfer ? 'tx.fromWallet' : 'tx.wallet');
    toWallet.el.hidden = !transfer;
    category.el.hidden = transfer;
    if (!transfer) {
      const list = state.categories.filter((c) => c.type === type);
      const last = state.transactions.find((x) => x.type === type)?.categoryId;
      const selected = tx?.type === type ? tx.categoryId : last || list[0]?.id || fallbackCategory(type);
      category.control.replaceChildren(...list.map((c) => option(c.id, categoryName(c, lang()), c.id === selected)));
    }
    [wallet, toWallet, category].forEach((f) => f.setError());
    updateHints();
  }

  const submit = async () => {
    const parsed = parseAmount(amount.control.value, state.currency);
    let ok = true;
    const fail = (f, code) => { f.setError(t('error.' + code)); ok = false; };
    if (parsed.error) fail(amount, 'amount.' + parsed.error);
    else if (!parsed.value) fail(amount, 'amount.empty');
    if (type === 'transfer' && usable.length < 2) fail(toWallet, 'needTwoWallets');
    else if (type === 'transfer' && wallet.control.value === toWallet.control.value) fail(toWallet, 'sameWallet');
    if (!isDate(date.control.value)) fail(date, 'date');
    else if (date.control.value > today()) fail(date, 'futureDate');
    if (!ok) return false;
    await store.saveTransaction({ id: tx?.id, ...draft(parsed.value),
      categoryId: type === 'transfer' ? null : category.control.value, date: date.control.value, note: note.control.value });
    dialog.close();
    toast(t(tx ? 'tx.updated' : 'tx.saved'));
    return true;
  };

  const body = form([
    choices('type', t('tx.type'), TYPES.map((x) => [x, icon(x), t('type.' + x)]), type, setType, 'choices--segments'),
    amount.el, wallet.el, toWallet.el, category.el,
    h('div', { class: 'field-row' }, date.el, note.el),
    h('div', { class: 'sheet__actions' },
      h('button', { type: 'submit', class: 'button button--primary' }, t('action.save')),
      tx && button(t('action.delete'), { kind: 'danger-quiet',
        onclick: async () => { if (await removeTransaction(store, tx)) dialog.close(); } }))
  ], submit);
  setType(type);
  const dialog = openSheet(t(tx ? 'tx.editTitle' : 'tx.addTitle'), body);
}
