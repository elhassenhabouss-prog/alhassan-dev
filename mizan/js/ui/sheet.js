/* Dialogs: a bottom sheet on phones, a centred panel on larger screens. */
import { button, h, iconButton } from './dom.js';
import { t } from '../prefs.js';
import { rescueToasts } from './toast.js';

let count = 0;

export function openSheet(title, content, { onClose, role } = {}) {
  const opener = document.activeElement;
  const id = `sheet-${++count}`;
  const dialog = h('dialog', { class: 'sheet', 'aria-labelledby': id, role },
    h('div', { class: 'sheet__head' }, h('h2', { id }, title),
      iconButton(t('action.close'), 'close', { onclick: () => dialog.close() })),
    content);
  dialog.addEventListener('close', () => {
    rescueToasts();
    dialog.remove();
    onClose?.();
    /* The page may have been redrawn meanwhile: find the same control again. */
    const key = opener?.dataset?.key;
    const target = opener?.isConnected ? opener : key && document.querySelector(`[data-key="${CSS.escape(key)}"]`);
    (target || document.querySelector('main h1'))?.focus();
  });
  document.body.append(dialog);
  dialog.showModal();
  return dialog;
}

/* Resolves true only if the person presses the named action. */
export function confirmSheet({ title, text, action, danger = true }) {
  return new Promise((resolve) => {
    let answer = false;
    const dialog = openSheet(title, h('div', { class: 'sheet__body' },
      h('p', null, text),
      h('div', { class: 'sheet__actions' },
        button(action, { kind: danger ? 'danger' : 'primary', onclick: () => { answer = true; dialog.close(); } }),
        button(t('action.cancel'), { kind: 'quiet', autofocus: true, onclick: () => dialog.close() }))),
    { role: 'alertdialog', onClose: () => resolve(answer) });
  });
}
