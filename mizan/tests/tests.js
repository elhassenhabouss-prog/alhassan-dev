import { parseAmount, formatAmount, amountToInput, add, MAX_AMOUNT } from '../js/core/money.js';
import { walletBalances, totalBalance, summarize, byCategory, inMonth, effectOn } from '../js/core/ledger.js';
import { isDate, shiftMonth, toDateString } from '../js/core/dates.js';
import { matches } from '../js/core/search.js';
import { openDatabase, run, req } from '../js/data/db.js';
import { createStore } from '../js/data/store.js';
import { createBackup, readBackup } from '../js/data/backup.js';
import ar from '../js/i18n/ar.js';
import fr from '../js/i18n/fr.js';
import en from '../js/i18n/en.js';

const tests = [];
const test = (name, fn) => tests.push([name, fn]);
function eq(actual, expected) {
  const [a, b] = [JSON.stringify(actual), JSON.stringify(expected)];
  if (a !== b) throw new Error(`expected ${b}, got ${a}`);
}
async function refuses(fn, code) {
  let caught;
  try { await fn(); } catch (error) { caught = error; }
  if (!caught) throw new Error('should have been refused');
  if (code) eq(caught.code, code);
}

/* Money ------------------------------------------------------------------ */
test('parses typed amounts into minor units', () => {
  const cases = { '0.1': 10, '0.2': 20, '1250': 125000, '1250.5': 125050, '1250,50': 125050, '1,250.50': 125050,
    '1.250,50': 125050, '1 250,50': 125050, '1 250,50': 125050, '1,250': 125000, '1.250': 125000,
    '1,250,000': 125000000, '1.005.000': 100500000, '١٢٥٠٫٥': 125050,
    '١٬٢٥٠': 125000, '۱۲': 1200, '.5': 50, '5.': 500, '007': 700, '0': 0 };
  for (const [text, value] of Object.entries(cases)) eq([text, parseAmount(text, 'MRU')], [text, { value }]);
});
test('rejects unclear or impossible amounts', () => {
  const cases = { '': 'empty', '  ': 'empty', abc: 'format', '-5': 'format', '1e5': 'format', '.': 'format',
    '0.123': 'decimals', '1234.567': 'decimals', '1,2,3': 'format', '1,25,000': 'format', '1.2,3.4': 'format',
    '99999999999999999999': 'max', '100000000000.01': 'max' };
  for (const [text, error] of Object.entries(cases)) eq([text, parseAmount(text, 'MRU')], [text, { error }]);
});
test('zero-decimal currency', () => {
  eq(parseAmount('1500', 'XOF'), { value: 1500 });
  eq(parseAmount('15.5', 'XOF'), { error: 'decimals' });
  eq(formatAmount(1234567, 'XOF', 'en'), '1,234,567');
});
test('0.1 + 0.2 is exactly 0.3; ten thousand times 0.01 is 100', () => {
  eq(formatAmount(add(parseAmount('0.1', 'MRU').value, parseAmount('0.2', 'MRU').value), 'MRU', 'en'), '0.30');
  let sum = 0;
  for (let i = 0; i < 10000; i++) sum = add(sum, parseAmount('0.01', 'MRU').value);
  eq(formatAmount(sum, 'MRU', 'en'), '100.00');
});
test('formats in each language, including negatives', () => {
  eq(formatAmount(123456789, 'MRU', 'ar'), '1,234,567.89');
  eq(formatAmount(123456789, 'MRU', 'fr'), '1 234 567,89');
  eq(formatAmount(-5, 'MRU', 'en'), '−0.05');
  eq(formatAmount(0, 'MRU', 'en'), '0.00');
});
test('format and parse round-trip for 5000 random amounts', () => {
  for (let i = 0; i < 5000; i++) {
    const n = Math.floor(Math.random() * 10 ** (1 + (i % 13)));
    for (const lang of ['ar', 'fr', 'en']) eq(parseAmount(formatAmount(n, 'MRU', lang), 'MRU'), { value: n });
    eq(parseAmount(amountToInput(n, 'MRU'), 'MRU'), { value: n });
  }
});
test('addition refuses to lose precision', () => refuses(() => add(Number.MAX_SAFE_INTEGER, 1)));

/* Ledger ------------------------------------------------------------------ */
const W = [{ id: 'a', opening: 100000 }, { id: 'b', opening: 0 }];
const T = (o) => ({ id: 'x', walletId: 'a', toWalletId: null, categoryId: 'expense.food', date: '2026-01-15', createdAt: 1, note: '', ...o });
const LIST = [
  T({ type: 'income', amount: 50010, categoryId: 'income.salary' }),
  T({ type: 'expense', amount: 20005 }),
  T({ type: 'transfer', amount: 30000, toWalletId: 'b', categoryId: null }),
  T({ type: 'expense', amount: 1000, walletId: 'b', date: '2026-02-01' })
];
test('balances, totals and summary', () => {
  const balances = walletBalances(W, LIST);
  eq([...balances], [['a', 100005], ['b', 29000]]);
  eq(totalBalance(balances), 129005);
  eq(summarize(LIST), { income: 50010, expense: 21005, net: 29005 });
  eq(summarize(inMonth(LIST, '2026-01')), { income: 50010, expense: 20005, net: 30005 });
});
test('a transfer changes no total, income or expense', () => {
  const only = [LIST[2]];
  eq(totalBalance(walletBalances(W, only)), totalBalance(walletBalances(W, [])));
  eq(summarize(only), { income: 0, expense: 0, net: 0 });
  eq([effectOn(LIST[2], 'a'), effectOn(LIST[2], 'b'), effectOn(LIST[2], 'c')], [-30000, 30000, 0]);
});
test('identity: openings + income - expenses = total (2000 random operations)', () => {
  const wallets = ['a', 'b', 'c'].map((id, i) => ({ id, opening: i * 12345 }));
  const list = Array.from({ length: 2000 }, (_, i) => {
    const type = ['income', 'expense', 'transfer'][i % 3];
    const from = wallets[Math.floor(Math.random() * 3)].id;
    const to = wallets.find((w) => w.id !== from).id;
    return T({ type, amount: 1 + Math.floor(Math.random() * 1e9), walletId: from, toWalletId: type === 'transfer' ? to : null });
  });
  eq(totalBalance(walletBalances(wallets, list)), 12345 * 3 + summarize(list).net);
});
test('expenses grouped by category', () => eq(byCategory(LIST, 'expense'), [{ categoryId: 'expense.food', amount: 21005 }]));

/* Dates and search --------------------------------------------------------- */
test('calendar dates', () => {
  eq(['2026-02-28', '2026-02-29', '2028-02-29', '2026-13-01', 'x'].map(isDate), [true, false, true, false, false]);
  eq([shiftMonth('2026-01', -1), shiftMonth('2026-12', 1)], ['2025-12', '2027-01']);
  eq(toDateString(new Date(2026, 0, 1, 0, 5)), '2026-01-01');
});
test('search ignores diacritics, accents, case and digit style', () => {
  eq([matches('مصرفى', ['مَصْرِفي']), matches('اكل', ['أكْل']), matches('epargne', ['Épargne']), matches('٥٠', ['1,250.50']),
    matches('taxi marché', ['Taxi au marché']), matches('bus', ['Taxi'])], [true, true, true, true, true, false]);
});

/* Storage ------------------------------------------------------------------- */
const DB = 'mizan-test-' + Date.now();
let db;
let store;
let cash;
let bank;
const income = (o) => ({ type: 'income', amount: 1000, walletId: cash, toWalletId: null, categoryId: 'income.salary', date: '2026-01-10', note: '', ...o });
const transfer = (from, to, amount) => ({ type: 'transfer', amount, walletId: from, toWalletId: to, categoryId: null, date: '2026-01-11', note: '' });

test('a new database is empty and uses MRU', async () => {
  db = await openDatabase(DB);
  store = createStore(db);
  await store.load();
  eq([store.state.currency, store.state.wallets.length, store.state.transactions.length, store.state.total], ['MRU', 0, 0, 0]);
});
test('data survives closing and reopening', async () => {
  cash = await store.saveWallet({ provider: 'cash', kind: 'cash', name: '', opening: 50000 });
  bank = await store.saveWallet({ provider: 'bankily', kind: 'mobile', name: '', opening: 0 });
  await store.saveTransaction(income({ amount: 12345 }));
  await store.saveTransaction(transfer(cash, bank, 10000));
  db.close();
  db = await openDatabase(DB);
  store = createStore(db);
  await store.load();
  eq([store.state.balances.get(cash), store.state.balances.get(bank), store.state.total], [52345, 10000, 62345]);
});
test('editing and deleting a transaction updates balances', async () => {
  const id = await store.saveTransaction(income({ amount: 700 }));
  eq(store.state.total, 63045);
  await store.saveTransaction({ id, ...income({ type: 'expense', amount: 300, categoryId: 'expense.food' }) });
  eq(store.state.total, 62045);
  await store.deleteTransaction(id);
  eq(store.state.total, 62345);
  await refuses(() => store.saveTransaction({ id, ...income() }), 'gone');
});
test('invalid transactions are refused and nothing is written', async () => {
  const count = store.state.transactions.length;
  const bad = [{ amount: 0 }, { amount: -5 }, { amount: 10.5 }, { amount: NaN }, { amount: '100' }, { amount: MAX_AMOUNT + 1 },
    { walletId: 'nope' }, { categoryId: 'expense.food' }, { categoryId: null }, { date: '2026-02-30' }, { type: 'loan' },
    { note: 'x'.repeat(201) }, { type: 'transfer', toWalletId: cash }, { type: 'transfer', toWalletId: 'nope' }];
  for (const o of bad) await refuses(() => store.saveTransaction(income(o)), 'invalid');
  await store.load();
  eq(store.state.transactions.length, count);
});
test('a failed write rolls back completely', async () => {
  await refuses(() => run(db, ['wallets'], 'readwrite', async (s) => {
    await req(s('wallets').clear());
    throw new Error('stop');
  }));
  await store.load();
  eq(store.state.wallets.length, 2);
});
test('wallets: used ones cannot be deleted, only empty ones archived', async () => {
  await refuses(() => store.deleteWallet(bank), 'walletInUse');
  await refuses(() => store.setWalletArchived(bank, true), 'walletNotEmpty');
  const back = await store.saveTransaction(transfer(bank, cash, 10000));
  await store.setWalletArchived(bank, true);
  eq(store.state.wallets.find((w) => w.id === bank).archived, true);
  await store.setWalletArchived(bank, false);
  await store.deleteTransaction(back);
  const spare = await store.saveWallet({ provider: 'custom', kind: 'bank', name: 'Spare', opening: 5 });
  await store.deleteWallet(spare);
  await refuses(() => store.saveWallet({ provider: 'custom', kind: 'bank', name: ' ', opening: 0 }), 'name');
  await refuses(() => store.saveWallet({ provider: 'cash', kind: 'cash', name: '', opening: -1 }), 'amount');
});
test('deleting a category moves its transactions to "other"', async () => {
  const cat = await store.saveCategory({ type: 'income', name: 'Test' });
  const id = await store.saveTransaction(income({ categoryId: cat }));
  await store.deleteCategory(cat);
  eq(store.state.transactions.find((t) => t.id === id).categoryId, 'income.other');
  await store.deleteTransaction(id);
});
test('currency is locked once wallets exist', () => refuses(() => store.setCurrency('EUR'), 'currencyLocked'));
test('backup restores exactly what was saved', async () => {
  const text = createBackup(store.state);
  const snapshot = () => JSON.stringify([store.state.wallets, store.state.transactions, store.state.total]);
  const before = snapshot();
  await store.eraseAll();
  eq([store.state.wallets.length, store.state.total], [0, 0]);
  await store.replaceAll(readBackup(text));
  eq(snapshot(), before);
});
test('damaged backups are refused', async () => {
  const good = JSON.parse(createBackup(store.state));
  const change = (fn) => { const copy = structuredClone(good); fn(copy); return JSON.stringify(copy); };
  for (const text of ['', '{}', 'null', '[]', change((b) => { b.currency = 'toString'; }), change((b) => { b.transactions[0].amount = 1.5; }),
    change((b) => { b.transactions[0].walletId = 'ghost'; }), change((b) => { b.wallets.push(b.wallets[0]); }),
    change((b) => { delete b.wallets; }), change((b) => { b.transactions[0] = null; })]) await refuses(() => readBackup(text), 'backup');
  await refuses(() => readBackup(change((b) => { b.format = 99; })), 'backupNewer');
});
test('5000 transactions load and total correctly', async () => {
  const transactions = Array.from({ length: 5000 }, (_, i) => ({ id: 't' + i, createdAt: i, updatedAt: i, ...income({ amount: 101 }) }));
  await store.replaceAll({ currency: 'MRU', wallets: store.state.wallets, categories: [], transactions });
  eq(store.state.total, 50000 + 5000 * 101);
});
test('the three languages have the same texts and placeholders', () => {
  const shape = (d) => Object.keys(d).sort().map((k) => k + (d[k].match(/\{\w+\}/g) || []).sort().join(''));
  eq(shape(fr), shape(ar));
  eq(shape(en), shape(ar));
});

const list = document.getElementById('results');
let failed = 0;
for (const [name, fn] of tests) {
  const li = document.createElement('li');
  try { await fn(); li.textContent = 'PASS  ' + name; } catch (error) { failed++; li.textContent = `FAIL  ${name}: ${error.message}`; }
  list.append(li);
}
db?.close();
indexedDB.deleteDatabase(DB);
document.getElementById('summary').textContent = `${tests.length - failed} passed, ${failed} failed`;
document.title = failed ? 'FAILED' : 'PASSED';
