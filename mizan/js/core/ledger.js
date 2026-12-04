/* The accounting rules. Pure functions over plain data.
   - income adds to a wallet, expense subtracts from it;
   - a transfer moves money between two wallets and is neither income nor expense;
   - an opening balance is part of the balance but is not income. */
import { add, isAmount } from './money.js';
import { isDate, monthOf } from './dates.js';

export const TYPES = ['expense', 'income', 'transfer'];
export const NOTE_MAX = 200;

/* Signed effect of a transaction on one wallet, in minor units. */
export function effectOn(tx, walletId) {
  if (tx.type === 'transfer') {
    if (tx.walletId === walletId) return -tx.amount;
    return tx.toWalletId === walletId ? tx.amount : 0;
  }
  if (tx.walletId !== walletId) return 0;
  return tx.type === 'income' ? tx.amount : -tx.amount;
}

export function walletBalances(wallets, transactions) {
  const balances = new Map(wallets.map((w) => [w.id, w.opening]));
  const apply = (id, amount) => {
    if (!balances.has(id)) throw new Error('Transaction refers to an unknown wallet');
    balances.set(id, add(balances.get(id), amount));
  };
  for (const tx of transactions) {
    apply(tx.walletId, effectOn(tx, tx.walletId));
    if (tx.type === 'transfer') apply(tx.toWalletId, tx.amount);
  }
  return balances;
}

export const totalBalance = (balances) => [...balances.values()].reduce((a, b) => add(a, b), 0);

/* Income, expenses and net. Transfers never count. */
export function summarize(transactions) {
  let income = 0;
  let expense = 0;
  for (const tx of transactions) {
    if (tx.type === 'income') income = add(income, tx.amount);
    else if (tx.type === 'expense') expense = add(expense, tx.amount);
  }
  return { income, expense, net: add(income, -expense) };
}

export const inMonth = (transactions, month) => transactions.filter((tx) => monthOf(tx.date) === month);

/* [{ categoryId, amount }], largest first. */
export function byCategory(transactions, type) {
  const totals = new Map();
  for (const tx of transactions) {
    if (tx.type === type) totals.set(tx.categoryId, add(totals.get(tx.categoryId) || 0, tx.amount));
  }
  return [...totals].map(([categoryId, amount]) => ({ categoryId, amount })).sort((a, b) => b.amount - a.amount);
}

/* Newest day first; within a day, last recorded first. */
export const newestFirst = (a, b) =>
  (a.date < b.date ? 1 : a.date > b.date ? -1 : b.createdAt - a.createdAt) || (a.id < b.id ? 1 : -1);

/* Structural rules every stored transaction obeys. Returns { field: errorCode }. */
export function transactionErrors(tx, { hasWallet, categoryType }) {
  const errors = {};
  if (!TYPES.includes(tx.type)) errors.type = 'required';
  if (!isAmount(tx.amount)) errors.amount = 'positive';
  if (!isDate(tx.date)) errors.date = 'date';
  if (typeof tx.note !== 'string' || tx.note.length > NOTE_MAX) errors.note = 'long';
  if (!hasWallet(tx.walletId)) errors.walletId = 'required';
  if (tx.type === 'transfer') {
    if (!hasWallet(tx.toWalletId)) errors.toWalletId = 'required';
    else if (tx.toWalletId === tx.walletId) errors.toWalletId = 'sameWallet';
  } else if (categoryType(tx.categoryId) !== tx.type) {
    errors.categoryId = 'required';
  }
  return errors;
}
