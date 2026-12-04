/* Add or edit a wallet. */
import { button, h, option } from './dom.js';
import { choices, field, form } from './form.js';
import { confirmSheet, openSheet } from './sheet.js';
import { showError, toast } from './toast.js';
import { amountToInput, parseAmount } from '../core/money.js';
import { PROVIDERS, providerById, WALLET_KINDS, walletName } from '../core/catalog.js';
import { normalize } from '../core/search.js';
import { NAME_MAX } from '../data/store.js';
import { lang, t } from '../prefs.js';

export function openWalletForm(store, { wallet, provider: initial = 'cash' } = {}) {
  const { state } = store;
  let provider = wallet?.provider || initial;
  const defaultName = (id) => providerById(id).names?.[lang()] || '';

  const name = field(t('wallet.name'), h('input', { type: 'text', maxlength: String(NAME_MAX), autocomplete: 'off',
    value: wallet ? walletName(wallet, lang()) : defaultName(provider) }));
  const kind = field(t('wallet.kind'), h('select', null,
    WALLET_KINDS.map((k) => option(k, t('kind.' + k), k === (wallet?.kind || providerById(provider).kind)))));
  const opening = field(t('wallet.opening'), h('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', dir: 'ltr',
    placeholder: '0', maxlength: '30', value: wallet?.opening ? amountToInput(wallet.opening, state.currency) : '' }),
  { hint: t('wallet.openingHint', { currency: t('currency.' + state.currency) }) });

  const chooseProvider = (id) => {
    /* Keep a name the person typed; replace one that came from a provider. */
    const untouched = !name.control.value.trim() || name.control.value === defaultName(provider);
    provider = id;
    if (untouched) name.control.value = defaultName(id);
    kind.control.value = providerById(id).kind;
    name.setError();
    if (id === 'custom') name.control.focus();
  };

  const submit = async () => {
    const typed = name.control.value.trim();
    const parsed = parseAmount(opening.control.value || '0', state.currency);
    let ok = true;
    const fail = (f, code) => { f.setError(t('error.' + code)); ok = false; };
    if (!typed) fail(name, 'name');
    else if (state.wallets.some((w) => w.id !== wallet?.id && normalize(walletName(w, lang())) === normalize(typed))) fail(name, 'nameTaken');
    if (parsed.error) fail(opening, 'amount.' + parsed.error);
    if (!ok) return false;
    /* An unchanged provider name is stored empty so it follows the language. */
    await store.saveWallet({ id: wallet?.id, provider, kind: kind.control.value,
      name: typed === defaultName(provider) ? '' : typed, opening: parsed.value });
    dialog.close();
    toast(t(wallet ? 'wallet.updated' : 'wallet.saved'));
    return true;
  };

  const used = wallet && state.transactions.some((x) => x.walletId === wallet.id || x.toWalletId === wallet.id);
  const remove = async () => {
    const sure = await confirmSheet({ title: t('wallet.deleteTitle'), text: t('wallet.deleteText'), action: t('action.delete') });
    if (!sure) return;
    try { await store.deleteWallet(wallet.id); dialog.close(); toast(t('wallet.deleted')); } catch (error) { showError(error); }
  };
  const archive = async () => {
    try {
      await store.setWalletArchived(wallet.id, !wallet.archived);
      dialog.close();
      toast(t(wallet.archived ? 'wallet.restored' : 'wallet.archivedDone'));
    } catch (error) { showError(error); }
  };

  const body = form([
    choices('provider', t('wallet.provider'),
      PROVIDERS.map((p) => [p.id, p.names ? p.names[lang()] : t('wallet.custom')]), provider, chooseProvider, 'choices--chips'),
    name.el, h('div', { class: 'field-row' }, kind.el, opening.el),
    h('div', { class: 'sheet__actions' },
      h('button', { type: 'submit', class: 'button button--primary' }, t('action.save')),
      wallet && (used || wallet.archived) && button(t(wallet.archived ? 'wallet.restore' : 'wallet.archive'), { kind: 'quiet', onclick: archive }),
      wallet && !used && button(t('action.delete'), { kind: 'danger-quiet', onclick: remove }))
  ], submit);
  const dialog = openSheet(t(wallet ? 'wallet.editTitle' : 'wallet.addTitle'), body);
  if (!wallet) name.control.focus();
}
