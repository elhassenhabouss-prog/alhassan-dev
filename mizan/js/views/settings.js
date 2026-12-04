import { button, h, option, pageHead } from '../ui/dom.js';
import { choices } from '../ui/form.js';
import { confirmSheet } from '../ui/sheet.js';
import { openCategoryForm } from '../ui/category-form.js';
import { showError, toast } from '../ui/toast.js';
import { CURRENCIES } from '../core/money.js';
import { today } from '../core/dates.js';
import { createBackup, MAX_FILE_BYTES, readBackup } from '../data/backup.js';
import { RuleError } from '../data/store.js';
import { canInstall, install, isInstalled, VERSION } from '../pwa.js';
import { LANGUAGES, lang, setLanguage, setTheme, t, theme, THEMES } from '../prefs.js';

const group = (title, ...content) => h('section', { class: 'panel settings' }, h('h2', null, title), ...content);
const line = (label, hint, control) => h('div', { class: 'setting' },
  h('div', null, h('p', { class: 'setting__label' }, label), hint && h('p', { class: 'setting__hint' }, hint)), control);

function exportBackup(state) {
  const url = URL.createObjectURL(new Blob([createBackup(state)], { type: 'application/json' }));
  const a = h('a', { href: url, download: `mizan-${today()}.json` });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
  toast(t('backup.exported'));
}

async function importBackup(store, file) {
  try {
    if (file.size > MAX_FILE_BYTES) throw new RuleError('backup');
    const data = readBackup(await file.text());
    const sure = await confirmSheet({ title: t('backup.importTitle'), action: t('backup.importAction'),
      text: t('backup.importText', { wallets: data.wallets.length, transactions: data.transactions.length }) });
    if (!sure) return;
    await store.replaceAll(data);
    toast(t('backup.imported'));
  } catch (error) { showError(error); }
}

async function eraseAll(store) {
  const sure = await confirmSheet({ title: t('erase.title'), text: t('erase.text'), action: t('erase.action') });
  if (!sure) return;
  try { await store.eraseAll(); toast(t('erase.done')); } catch (error) { showError(error); }
}

export function settings(store, { refresh }) {
  const { state } = store;
  const custom = state.categories.filter((c) => !c.builtIn);
  const file = h('input', { type: 'file', accept: '.json,application/json', hidden: true, onchange: async (event) => {
    const [chosen] = event.target.files;
    if (chosen) await importBackup(store, chosen);
    event.target.value = '';
  } });
  const currency = h('select', { 'aria-label': t('settings.currency'), disabled: state.wallets.length > 0,
    onchange: (event) => store.setCurrency(event.target.value).catch(showError) },
  Object.keys(CURRENCIES).map((c) => option(c, t('currencyName.' + c), c === state.currency)));
  const changeLanguage = (code) => {
    setLanguage(code);
    refresh({ shell: true, select: `input[name="lang"][value="${code}"]` });
  };

  return h('div', { class: 'narrow' }, pageHead(t('nav.settings')),
    group(t('settings.display'),
      line(t('settings.language'), null, choices('lang', t('settings.language'), LANGUAGES, lang(), changeLanguage, 'choices--segments')),
      line(t('settings.theme'), null, choices('theme', t('settings.theme'), THEMES.map((x) => [x, t('theme.' + x)]), theme(), setTheme, 'choices--segments'))),
    group(t('settings.accounting'),
      line(t('settings.currency'), t(state.wallets.length ? 'settings.currencyLocked' : 'settings.currencyHint'), currency),
      line(t('settings.categories'), t('settings.categoriesHint'),
        button(t('category.add'), { kind: 'quiet', iconName: 'plus', 'data-key': 'category-add', onclick: () => openCategoryForm(store) })),
      custom.length > 0 && h('ul', { class: 'tags', role: 'list' }, custom.map((c) => h('li', null,
        h('button', { type: 'button', 'data-key': 'category-' + c.id, onclick: () => openCategoryForm(store, { category: c }) },
          h('bdi', null, c.name), ' ', h('span', null, t('type.' + c.type))))))),
    group(t('settings.data'),
      h('p', { class: 'setting__hint' }, t('privacy.long')),
      line(t('backup.export'), t('backup.exportHint'),
        button(t('backup.exportAction'), { kind: 'quiet', disabled: !state.wallets.length, onclick: () => exportBackup(state) })),
      line(t('backup.import'), t('backup.importHint'), h('div', null, button(t('backup.choose'), { kind: 'quiet', onclick: () => file.click() }), file)),
      line(t('erase.label'), t('erase.hint'),
        button(t('erase.action'), { kind: 'danger-quiet', disabled: !state.wallets.length && !custom.length, onclick: () => eraseAll(store) }))),
    group(t('settings.app'),
      line(t('install.label'), t(isInstalled() ? 'install.done' : canInstall() ? 'install.ready' : 'install.manual'),
        canInstall() && button(t('install.action'), { kind: 'quiet', onclick: async () => { await install(); refresh(); } })),
      line(t('settings.version'), null, h('bdi', { dir: 'ltr' }, VERSION)),
      h('p', { class: 'setting__hint' }, t('settings.by'), ' ', h('a', { class: 'link', href: '../' }, 'ALHASSAN DEV'))));
}
