/* Add, rename or delete a custom category. */
import { button, h } from './dom.js';
import { choices, field, form } from './form.js';
import { confirmSheet, openSheet } from './sheet.js';
import { showError, toast } from './toast.js';
import { categoryName } from '../core/catalog.js';
import { normalize } from '../core/search.js';
import { NAME_MAX } from '../data/store.js';
import { lang, t } from '../prefs.js';

export function openCategoryForm(store, { category } = {}) {
  let type = category?.type || 'expense';
  const name = field(t('category.name'), h('input', { type: 'text', maxlength: String(NAME_MAX), autocomplete: 'off',
    autofocus: true, value: category?.name || '' }));

  const submit = async () => {
    const typed = name.control.value.trim();
    const taken = store.state.categories.some((c) => c.id !== category?.id && c.type === type &&
      normalize(categoryName(c, lang())) === normalize(typed));
    if (!typed || taken) { name.setError(t(typed ? 'error.nameTaken' : 'error.name')); return false; }
    await store.saveCategory({ id: category?.id, type, name: typed });
    dialog.close();
    toast(t('category.saved'));
    return true;
  };
  const remove = async () => {
    const sure = await confirmSheet({ title: t('category.deleteTitle'), text: t('category.deleteText'), action: t('action.delete') });
    if (!sure) return;
    try { await store.deleteCategory(category.id); dialog.close(); toast(t('category.deleted')); } catch (error) { showError(error); }
  };

  const dialog = openSheet(t(category ? 'category.editTitle' : 'category.addTitle'), form([
    !category && choices('category-type', t('tx.type'), ['expense', 'income'].map((x) => [x, t('type.' + x)]), type,
      (x) => { type = x; name.setError(); }, 'choices--segments'),
    name.el,
    h('div', { class: 'sheet__actions' },
      h('button', { type: 'submit', class: 'button button--primary' }, t('action.save')),
      category && button(t('action.delete'), { kind: 'danger-quiet', onclick: remove }))
  ], submit));
}
