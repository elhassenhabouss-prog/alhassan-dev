import { button, h, icon, iconButton, money, pageHead } from '../ui/dom.js';
import { openWalletForm } from '../ui/wallet-form.js';
import { providerById, walletName } from '../core/catalog.js';
import { lang, t } from '../prefs.js';

export function walletRow(store, wallet, { editable = false } = {}) {
  const { state } = store;
  const name = walletName(wallet, lang());
  const { code } = providerById(wallet.provider);
  const balance = state.balances.get(wallet.id);
  return h('li', { class: 'wallet' },
    h('a', { class: 'row', href: `#/transactions?wallet=${encodeURIComponent(wallet.id)}` },
      h('span', { class: 'row__icon', 'aria-hidden': 'true' }, code ? h('span', { class: 'row__code' }, code) : icon(wallet.kind)),
      h('span', { class: 'row__main' }, h('span', { class: 'row__title' }, h('bdi', null, name)), name !== t('kind.' + wallet.kind) && h('span', { class: 'row__sub' }, t('kind.' + wallet.kind))),
      money(balance, state.currency, { unit: false, className: balance < 0 ? 'money--negative' : '' })),
    editable && iconButton(t('wallet.editNamed', { name }), 'edit', { 'data-key': 'wallet-' + wallet.id, onclick: () => openWalletForm(store, { wallet }) }));
}

export function wallets(store) {
  const { state } = store;
  const active = state.wallets.filter((w) => !w.archived);
  const archived = state.wallets.filter((w) => w.archived);
  const list = (items) => h('ul', { class: 'rows', role: 'list' }, items.map((w) => walletRow(store, w, { editable: true })));
  return h('div', { class: 'narrow' },
    pageHead(t('nav.wallets'), button(t('wallet.add'), { iconName: 'plus', 'data-key': 'wallet-add', onclick: () => openWalletForm(store) })),
    active.length
      ? h('section', { class: 'panel' },
        h('div', { class: 'panel__head' }, h('h2', null, t('overview.total')), money(state.total, state.currency, { className: 'money--strong' })),
        list(active))
      : h('section', { class: 'panel empty' }, h('p', null, t('wallet.none'))),
    archived.length > 0 && h('section', { class: 'panel' }, h('div', { class: 'panel__head' }, h('h2', null, t('wallet.archivedTitle'))), list(archived)),
    h('p', { class: 'footnote' }, t('wallet.disclaimer')));
}
