/* Labelled fields with inline errors, and forms that cannot be sent twice. */
import { h } from './dom.js';
import { errorText } from './toast.js';

let count = 0;

/* { el, control, setError, setHint } */
export function field(label, control, { hint } = {}) {
  const id = `f${++count}`;
  control.id = id;
  control.setAttribute('aria-describedby', `${id}-hint ${id}-error`);
  const hintEl = h('p', { class: 'field__hint', id: `${id}-hint` }, hint);
  const errorEl = h('p', { class: 'field__error', id: `${id}-error` });
  const el = h('div', { class: 'field' }, h('label', { for: id }, label), control, hintEl, errorEl);
  const setError = (message) => {
    errorEl.textContent = message || '';
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
  };
  control.addEventListener('input', () => setError());
  return { el, control, setError, setHint: (...nodes) => hintEl.replaceChildren(...nodes) };
}

/* A row of exclusive choices (native radios). */
export function choices(name, legend, items, selected, onChange, className = '') {
  return h('fieldset', { class: `choices ${className}` }, h('legend', { class: 'visually-hidden' }, legend),
    items.map(([value, ...content]) => {
      const input = h('input', { type: 'radio', name, value, onchange: () => onChange(value) });
      input.checked = value === selected;
      return h('label', null, input, h('span', null, ...content));
    }));
}

/* submit() returns false after showing field errors, or does the work. */
export function form(children, submit) {
  const problem = h('p', { class: 'form__problem', role: 'alert' });
  let busy = false;
  const el = h('form', { class: 'sheet__body', novalidate: true, onsubmit: async (event) => {
    event.preventDefault();
    if (busy) return;
    busy = true;
    problem.textContent = '';
    try {
      if ((await submit()) === false) el.querySelector('[aria-invalid="true"]')?.focus();
    } catch (error) {
      problem.textContent = errorText(error);
    } finally {
      busy = false;
    }
  } }, children, problem);
  /* Keep the message next to the buttons. */
  const actions = el.querySelector('.sheet__actions');
  if (actions) actions.before(problem);
  return el;
}
