/* Application state over IndexedDB. The database is the source of truth: every
   rule is checked inside the write transaction, then state is reloaded. */
import { run, req } from './db.js';
import { BUILT_IN_CATEGORIES, fallbackCategory, providerById, WALLET_KINDS } from '../core/catalog.js';
import { CURRENCIES, DEFAULT_CURRENCY, isAmount } from '../core/money.js';
import { transactionErrors, newestFirst, walletBalances, totalBalance, effectOn } from '../core/ledger.js';

export const NAME_MAX = 40;
const ALL = ['meta', 'wallets', 'categories', 'transactions'];

/* An expected refusal. `code` maps to a translated message. */
export class RuleError extends Error {
  constructor(code) { super(code); this.name = 'RuleError'; this.code = code; }
}

function newId() {
  if (crypto.randomUUID) return crypto.randomUUID();
  return [...crypto.getRandomValues(new Uint8Array(16))].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export const builtInType = (id) => BUILT_IN_CATEGORIES.find((c) => c.id === id)?.type;

/* Field-by-field copies: nothing unexpected reaches the database. */
export function cleanWallet(w) {
  const provider = providerById(w.provider);
  const name = typeof w.name === 'string' ? w.name.trim() : '';
  if (!provider || !WALLET_KINDS.includes(w.kind)) throw new RuleError('invalid');
  if (name.length > NAME_MAX || (!name && !provider.names)) throw new RuleError('name');
  if (!isAmount(w.opening, { allowZero: true })) throw new RuleError('amount');
  return { id: w.id, provider: w.provider, kind: w.kind, name, opening: w.opening,
    archived: w.archived === true, createdAt: w.createdAt, updatedAt: w.updatedAt };
}

export function cleanCategory(c) {
  const name = typeof c.name === 'string' ? c.name.trim() : '';
  if (!name || name.length > NAME_MAX) throw new RuleError('name');
  if (c.type !== 'income' && c.type !== 'expense') throw new RuleError('invalid');
  return { id: c.id, type: c.type, name, createdAt: c.createdAt };
}

export function cleanTransaction(t) {
  const transfer = t.type === 'transfer';
  return { id: t.id, type: t.type, amount: t.amount, walletId: t.walletId,
    toWalletId: transfer ? t.toWalletId : null, categoryId: transfer ? null : t.categoryId,
    date: t.date, note: typeof t.note === 'string' ? t.note.trim() : '', createdAt: t.createdAt, updatedAt: t.updatedAt };
}

export function createStore(db, { onChange = () => {} } = {}) {
  const listeners = new Set();
  const state = { currency: DEFAULT_CURRENCY, wallets: [], categories: [], transactions: [], balances: new Map(), total: 0 };

  async function load() {
    const [currency, wallets, categories, transactions] = await run(db, ALL, 'readonly', (s) => Promise.all([
      req(s('meta').get('currency')), req(s('wallets').getAll()),
      req(s('categories').getAll()), req(s('transactions').getAll())
    ]));
    const balances = walletBalances(wallets, transactions);
    Object.assign(state, {
      currency: currency?.value || DEFAULT_CURRENCY,
      wallets: wallets.sort((a, b) => a.createdAt - b.createdAt),
      categories: [...BUILT_IN_CATEGORIES, ...categories.sort((a, b) => a.createdAt - b.createdAt)],
      transactions: transactions.sort(newestFirst),
      balances,
      total: totalBalance(balances)
    });
    listeners.forEach((fn) => fn(state));
  }

  async function write(stores, work) {
    const result = await run(db, stores, 'readwrite', work);
    await load();
    onChange();
    return result;
  }

  const historyOf = async (s, walletId) => (await Promise.all([
    req(s('transactions').index('walletId').getAll(walletId)),
    req(s('transactions').index('toWalletId').getAll(walletId))
  ])).flat();

  return {
    state,
    load,
    subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); },

    saveWallet(draft) {
      return write(['wallets'], async (s) => {
        const now = Date.now();
        const before = draft.id ? await req(s('wallets').get(draft.id)) : null;
        if (draft.id && !before) throw new RuleError('gone');
        const wallet = cleanWallet({ ...before, ...draft, id: before?.id || newId(),
          createdAt: before?.createdAt ?? now, updatedAt: now });
        await req(s('wallets').put(wallet));
        return wallet.id;
      });
    },

    /* Only a wallet with no history can disappear; others are archived. */
    deleteWallet(id) {
      return write(['wallets', 'transactions'], async (s) => {
        if ((await historyOf(s, id)).length) throw new RuleError('walletInUse');
        await req(s('wallets').delete(id));
      });
    },

    setWalletArchived(id, archived) {
      return write(['wallets', 'transactions'], async (s) => {
        const wallet = await req(s('wallets').get(id));
        if (!wallet) throw new RuleError('gone');
        const balance = (await historyOf(s, id)).reduce((sum, t) => sum + effectOn(t, id), wallet.opening);
        if (archived && balance !== 0) throw new RuleError('walletNotEmpty');
        await req(s('wallets').put({ ...wallet, archived, updatedAt: Date.now() }));
      });
    },

    saveTransaction(draft) {
      return write(['wallets', 'categories', 'transactions'], async (s) => {
        const now = Date.now();
        const before = draft.id ? await req(s('transactions').get(draft.id)) : null;
        if (draft.id && !before) throw new RuleError('gone');
        const tx = cleanTransaction({ ...before, ...draft, id: before?.id || newId(),
          createdAt: before?.createdAt ?? now, updatedAt: now });
        const ids = [tx.walletId, tx.toWalletId].filter(Boolean);
        const found = await Promise.all(ids.map((id) => req(s('wallets').get(id))));
        const custom = tx.categoryId && !builtInType(tx.categoryId) ? await req(s('categories').get(tx.categoryId)) : null;
        const errors = transactionErrors(tx, {
          hasWallet: (id) => found.some((w) => w && w.id === id),
          categoryType: (id) => builtInType(id) || custom?.type
        });
        if (Object.keys(errors).length) throw new RuleError('invalid');
        await req(s('transactions').put(tx));
        return tx.id;
      });
    },

    deleteTransaction(id) {
      return write(['transactions'], (s) => req(s('transactions').delete(id)));
    },

    saveCategory(draft) {
      return write(['categories'], async (s) => {
        const before = draft.id ? await req(s('categories').get(draft.id)) : null;
        if (draft.id && !before) throw new RuleError('gone');
        const cat = cleanCategory({ ...draft, type: before?.type || draft.type, id: before?.id || newId(),
          createdAt: before?.createdAt ?? Date.now() });
        await req(s('categories').put(cat));
        return cat.id;
      });
    },

    /* Its transactions move to "other" in the same atomic write. */
    deleteCategory(id) {
      return write(['categories', 'transactions'], async (s) => {
        const cat = await req(s('categories').get(id));
        if (!cat) throw new RuleError('gone');
        const used = await req(s('transactions').index('categoryId').getAll(id));
        await Promise.all(used.map((t) => req(s('transactions').put({ ...t, categoryId: fallbackCategory(cat.type) }))));
        await req(s('categories').delete(id));
      });
    },

    /* Changing it later would relabel existing amounts without converting them. */
    setCurrency(code) {
      return write(['meta', 'wallets'], async (s) => {
        if (!Object.hasOwn(CURRENCIES, code)) throw new RuleError('invalid');
        if (await req(s('wallets').count())) throw new RuleError('currencyLocked');
        await req(s('meta').put({ key: 'currency', value: code }));
      });
    },

    /* data must come from readBackup(). */
    replaceAll(data) {
      return write(ALL, async (s) => {
        await Promise.all(ALL.map((name) => req(s(name).clear())));
        await req(s('meta').put({ key: 'currency', value: data.currency }));
        for (const name of ['wallets', 'categories', 'transactions']) {
          await Promise.all(data[name].map((item) => req(s(name).add(item))));
        }
      });
    },

    eraseAll() {
      return write(ALL, (s) => Promise.all(ALL.map((name) => req(s(name).clear()))));
    }
  };
}
