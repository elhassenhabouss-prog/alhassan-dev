/* Calendar dates are plain 'YYYY-MM-DD' strings in the person's own time zone.
   They sort as text and never shift by a day through UTC conversion. */

const pad = (n, width = 2) => String(n).padStart(width, '0');
const LOCALES = { ar: 'ar-MR-u-nu-latn-ca-gregory', fr: 'fr-FR', en: 'en-GB' };

export function toDateString(date) {
  return `${pad(date.getFullYear(), 4)}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}
export const today = () => toDateString(new Date());
export function yesterday() {
  const d = new Date();
  return toDateString(new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1, 12));
}

function toLocalDate(value) {
  const [y, m, d] = value.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}

export function isDate(value) {
  return typeof value === 'string' && /^(19|20|21)\d{2}-\d{2}-\d{2}$/.test(value) &&
    toDateString(toLocalDate(value)) === value;
}

export const monthOf = (date) => date.slice(0, 7);

export function shiftMonth(month, by) {
  const [y, m] = month.split('-').map(Number);
  return toDateString(new Date(y, m - 1 + by, 1, 12)).slice(0, 7);
}

const format = (value, lang, options) => new Intl.DateTimeFormat(LOCALES[lang], options).format(toLocalDate(value));
export const formatMonth = (month, lang) => format(month + '-01', lang, { month: 'long', year: 'numeric' });
export const formatDay = (date, lang) =>
  format(date, lang, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
export const formatShortDay = (date, lang) => format(date, lang, { day: 'numeric', month: 'short', year: 'numeric' });
