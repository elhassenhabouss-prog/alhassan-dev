/* Small DOM helpers. Text is always inserted as text, never as HTML. */
import { amountParts } from '../core/money.js';
import { lang, t } from '../prefs.js';

export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  for (const [key, value] of Object.entries(props || {})) {
    if (value === undefined || value === null || value === false) continue;
    if (key.startsWith('on')) el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.className = value;
    else if (key === 'value') el.value = value;
    else if (key === 'width') el.style.width = value;
    else el.setAttribute(key, value === true ? '' : value);
  }
  el.append(...children.flat(Infinity).filter((c) => c !== null && c !== undefined && c !== false));
  return el;
}

/* 24×24 stroke icons. */
const ICONS = {
  home: 'M3 11 12 4l9 7M5.5 9.5V20h13V9.5',
  list: 'M8 6h13M8 12h13M8 18h13M3.5 6h.01M3.5 12h.01M3.5 18h.01',
  wallet: 'M4 7V18.5h16.5V8H4.5A1.5 1.5 0 0 1 4 5h13.5M16.5 13.2h.01',
  settings: 'M4 7h9M17 7h3M4 17h3M11 17h9M13 4.5v5M11 14.5v5',
  plus: 'M12 5v14M5 12h14',
  close: 'M6 6l12 12M18 6 6 18',
  edit: 'M4 20l1-4.5L16.5 4l3.5 3.5L8.5 19 4 20M14 6.5l3.5 3.5',
  income: 'M12 4v15M5.5 12.5 12 19l6.5-6.5',
  expense: 'M12 20V5M5.5 11.5 12 5l6.5 6.5',
  transfer: 'M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4',
  chevron: 'M9 5l7 7-7 7',
  search: 'M10.5 4a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M15.5 15.5 20.5 20.5',
  cash: 'M3 7h18v10H3zM12 9.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5M6 12h.01M18 12h.01',
  bank: 'M3 9.5 12 4l9 5.5zM5.5 12.5V17M10 12.5V17M14 12.5V17M18.5 12.5V17M3 20h18',
  mobile: 'M7 3h10v18H7zM11 18h2',
  lock: 'M5 11h14v9H5zM8 11V8a4 4 0 0 1 8 0v3'
};
export function icon(name, className = '') {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 24 24');
  svg.setAttribute('class', `icon ${className}`);
  svg.setAttribute('aria-hidden', 'true');
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', ICONS[name]);
  svg.append(path);
  return svg;
}

/* The mark: two equal pillars around the pointer of a scale, forming an M. */
export function logo() {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '9 11 30 26');
  svg.setAttribute('class', 'logo');
  svg.setAttribute('aria-hidden', 'true');
  for (const [cls, d] of [
    ['logo__ink', 'M9 11H16V37H9ZM32 11H39V37H32Z'],
    ['logo__accent', 'M18 11H30L24 27Z']
  ]) {
    const path = document.createElementNS(ns, 'path');
    path.setAttribute('class', cls);
    path.setAttribute('d', d);
    svg.append(path);
  }
  return svg;
}

/* An amount, always laid out left to right, with a quieter fraction. */
export function money(minor, currency, { plus = false, unit = true, className = '' } = {}) {
  const p = amountParts(minor, currency, lang());
  return h('span', { class: `money ${className}` },
    h('bdi', { dir: 'ltr' }, (plus && minor > 0 ? '+' : p.sign) + p.whole,
      p.separator && h('span', { class: 'money__fraction' }, p.separator + p.fraction)),
    unit && h('span', { class: 'money__unit' }, ' ' + t('currency.' + currency)));
}

export function button(label, { kind = 'primary', iconName, ...props } = {}) {
  return h('button', { type: 'button', class: `button button--${kind}`, ...props }, iconName && icon(iconName), h('span', null, label));
}
export const iconButton = (label, name, props) =>
  h('button', { type: 'button', class: 'icon-button', 'aria-label': label, ...props }, icon(name));

export const pageHead = (title, ...actions) =>
  h('header', { class: 'page-head' }, h('h1', { tabindex: '-1' }, title), ...actions);

export const option = (value, label, selected) => {
  const o = h('option', { value }, label);
  o.selected = Boolean(selected);
  return o;
};
