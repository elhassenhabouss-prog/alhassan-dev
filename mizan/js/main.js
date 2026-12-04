/* Entry point: opens the database, draws the shell and routes between views. */
import { openDatabase } from './data/db.js';
import { createStore } from './data/store.js';
import { button, h, icon, logo } from './ui/dom.js';
import { initToasts, showError, toast } from './ui/toast.js';
import { openTransactionForm } from './ui/transaction-form.js';
import { openWalletForm } from './ui/wallet-form.js';
import { overview } from './views/overview.js';
import { filterByWallet, resetFilters, transactions } from './views/transactions.js';
import { wallets } from './views/wallets.js';
import { settings } from './views/settings.js';
import { registerServiceWorker, watchInstall } from './pwa.js';
import { applyTheme, t } from './prefs.js';

const ROUTES = {
  '': { view: overview, label: 'nav.overview', icon: 'home' },
  transactions: { view: transactions, label: 'nav.transactions', icon: 'list' },
  wallets: { view: wallets, label: 'nav.wallets', icon: 'wallet' },
  settings: { view: settings, label: 'nav.settings', icon: 'settings' }
};
const app = document.getElementById('app');
let store;
let main;

function route() {
  const [path, query] = location.hash.replace(/^#\/?/, '').split('?');
  return { name: Object.hasOwn(ROUTES, path) ? path : '', params: new URLSearchParams(query) };
}

function addTransaction() {
  if (store.state.wallets.some((w) => !w.archived)) openTransactionForm(store);
  else { openWalletForm(store); toast(t('tx.needWallet')); }
}

function drawShell() {
  const items = Object.entries(ROUTES).map(([name, r]) => h('li', null,
    h('a', { href: '#/' + name, 'data-route': name }, icon(r.icon), h('span', null, t(r.label)))));
  items.splice(2, 0, h('li', { class: 'nav__add' },
    h('button', { type: 'button', 'aria-label': t('tx.add'), 'data-key': 'nav-add', onclick: addTransaction }, icon('plus'))));
  main = h('main', { id: 'main', tabindex: '-1' });
  app.replaceChildren(
    h('a', { class: 'skip-link', href: '#main', onclick: (event) => { event.preventDefault(); main.focus(); } }, t('a11y.skip')),
    h('header', { class: 'brand' }, h('a', { href: '#/' }, logo(), h('span', null, t('app.name')))),
    h('div', { class: 'side' },
      button(t('tx.add'), { iconName: 'plus', class: 'button button--primary side__add', 'data-key': 'side-add', onclick: addTransaction }),
      h('nav', { class: 'nav', 'aria-label': t('a11y.nav') }, h('ul', { role: 'list' }, items)),
      h('p', { class: 'side__privacy' }, icon('lock'), h('span', null, t('privacy.short')))),
    main);
}

/* Redraws the current view. Options: shell (rebuild navigation too), focus (data-key),
   select (CSS selector to focus), navigated (the person changed page). */
function refresh({ shell = false, focus, select, navigated = false } = {}) {
  if (shell) drawShell();
  const { name } = route();
  main.replaceChildren(ROUTES[name].view(store, { refresh }));
  document.title = name ? `${t(ROUTES[name].label)} | ${t('app.name')}` : `${t('app.name')} | ${t('app.tagline')}`;
  app.querySelectorAll('[data-route]').forEach((a) => {
    if (a.dataset.route === name) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  if (navigated) { scrollTo(0, 0); main.querySelector('h1')?.focus({ preventScroll: true }); }
  const target = focus ? main.querySelector(`[data-key="${focus}"]`) : select && main.querySelector(select);
  target?.focus();
}

function readFilters() {
  const { name, params } = route();
  if (name !== 'transactions') return;
  if (params.has('wallet')) filterByWallet(params.get('wallet'));
  else resetFilters();
}

function fatal(title, text) {
  document.querySelectorAll('dialog').forEach((d) => d.remove());
  app.replaceChildren(h('div', { class: 'fatal' }, logo(), h('h1', null, title), h('p', null, text),
    button(t('action.reload'), { onclick: () => location.reload() })));
}

async function start() {
  applyTheme();
  initToasts();
  const channel = 'BroadcastChannel' in window ? new BroadcastChannel('mizan') : null;
  try {
    const db = await openDatabase(undefined, { onClosed: () => fatal(t('fatal.closedTitle'), t('fatal.closedText')) });
    store = createStore(db, { onChange: () => channel?.postMessage('changed') });
    await store.load();
  } catch (error) {
    console.error(error);
    fatal(t('fatal.title'), t('fatal.text'));
    return;
  }
  readFilters();
  refresh({ shell: true });

  store.subscribe(() => refresh());
  /* Another tab saved something: show it here too. */
  channel?.addEventListener('message', () => store.load().catch(showError));
  addEventListener('hashchange', () => { readFilters(); refresh({ navigated: true }); });
  addEventListener('unhandledrejection', (event) => showError(event.reason));

  watchInstall(() => { if (route().name === 'settings') refresh(); });
  registerServiceWorker((apply) => toast(t('update.ready'), { action: t('update.action'), onAction: apply }));

  /* Once there is data, ask the browser not to evict it. */
  const keep = () => { if (store.state.wallets.length) navigator.storage?.persist?.().catch(() => {}); };
  keep();
  store.subscribe(keep);
}

start();
