/* Backup files: plain JSON the person keeps. An import is checked completely
   before anything is replaced. */
import { CURRENCIES } from '../core/money.js';
import { transactionErrors, walletBalances, totalBalance } from '../core/ledger.js';
import { builtInType, cleanCategory, cleanTransaction, cleanWallet, RuleError } from './store.js';

const FORMAT = 1;
export const MAX_FILE_BYTES = 50 * 1024 * 1024;

export function createBackup(state) {
  return JSON.stringify({
    app: 'mizan',
    format: FORMAT,
    exportedAt: new Date().toISOString(),
    currency: state.currency,
    wallets: state.wallets,
    categories: state.categories.filter((c) => !c.builtIn),
    transactions: state.transactions
  }, null, 2);
}

const isId = (id) => typeof id === 'string' && id.length > 0 && id.length <= 64;
const isTime = (t) => Number.isSafeInteger(t) && t >= 0;

function cleanList(list, clean) {
  if (!Array.isArray(list)) throw new RuleError('backup');
  const ids = new Set();
  return list.map((item) => {
    if (!item || typeof item !== 'object' || !isId(item.id) || ids.has(item.id) || !isTime(item.createdAt)) {
      throw new RuleError('backup');
    }
    ids.add(item.id);
    return clean({ ...item, updatedAt: isTime(item.updatedAt) ? item.updatedAt : item.createdAt });
  });
}

/* Text to safe data, or RuleError('backup' | 'backupNewer'). */
export function readBackup(text) {
  let raw;
  try { raw = JSON.parse(text); } catch { throw new RuleError('backup'); }
  if (!raw || raw.app !== 'mizan' || !Number.isInteger(raw.format)) throw new RuleError('backup');
  if (raw.format > FORMAT) throw new RuleError('backupNewer');
  if (!Object.hasOwn(CURRENCIES, raw.currency)) throw new RuleError('backup');
  try {
    const wallets = cleanList(raw.wallets, cleanWallet);
    const categories = cleanList(raw.categories, (c) => {
      if (builtInType(c.id)) throw new RuleError('backup');
      return cleanCategory(c);
    });
    const walletIds = new Set(wallets.map((w) => w.id));
    const types = new Map(categories.map((c) => [c.id, c.type]));
    const transactions = cleanList(raw.transactions, (t) => {
      const tx = cleanTransaction(t);
      const errors = transactionErrors(tx, {
        hasWallet: (id) => walletIds.has(id),
        categoryType: (id) => builtInType(id) || types.get(id)
      });
      if (Object.keys(errors).length) throw new RuleError('backup');
      return tx;
    });
    totalBalance(walletBalances(wallets, transactions)); /* throws if sums are not exact */
    return { currency: raw.currency, wallets, categories, transactions };
  } catch {
    throw new RuleError('backup');
  }
}
