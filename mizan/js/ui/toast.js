/* Short status messages, announced politely to screen readers. */
import { button, h, iconButton } from './dom.js';
import { t } from '../prefs.js';

let region;
export function initToasts() {
  region = h('div', { class: 'toasts', role: 'status' });
  document.body.append(region);
}

export function toast(message, { action, onAction, error = false } = {}) {
  /* An open dialog covers the page: show the message inside it. */
  const host = [...document.querySelectorAll('dialog[open]')].at(-1);
  if (region.parentElement !== (host || document.body)) (host || document.body).append(region);
  const el = h('div', { class: `toast${error ? ' toast--error' : ''}` }, h('p', null, message),
    action && button(action, { kind: 'toast', onclick: () => { el.remove(); onAction(); } }),
    (action || error) && iconButton(t('action.close'), 'close', { onclick: () => el.remove() }));
  region.replaceChildren(el);
  if (!action) setTimeout(() => el.remove(), error ? 9000 : 3500);
}

/* A dialog about to be removed must not take the region with it. */
export const rescueToasts = () => document.body.append(region);

export function errorText(error) {
  if (error?.name === 'RuleError') return t('error.' + error.code);
  console.error(error);
  return t(error?.name === 'QuotaExceededError' ? 'error.quota' : 'error.save');
}
export const showError = (error) => toast(errorText(error), { error: true });
