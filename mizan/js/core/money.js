/* Money is always an integer count of minor units (hundredths of an ouguiya,
   cents…). No floating-point value ever represents an amount: text is parsed
   digit by digit and formatted the same way. */

export const CURRENCIES = {
  MRU: { exponent: 2 },
  EUR: { exponent: 2 },
  USD: { exponent: 2 },
  MAD: { exponent: 2 },
  XOF: { exponent: 0 }
};
export const DEFAULT_CURRENCY = 'MRU';

/* Largest single amount, in minor units. Keeps any realistic sum far inside
   Number.MAX_SAFE_INTEGER; add() still checks. */
export const MAX_AMOUNT = 10_000_000_000_000;

export function isAmount(value, { allowZero = false } = {}) {
  return Number.isSafeInteger(value) && value <= MAX_AMOUNT && (allowZero ? value >= 0 : value > 0);
}

/* Exact integer addition: throws instead of silently losing precision. */
export function add(a, b) {
  const sum = a + b;
  if (!Number.isSafeInteger(a) || !Number.isSafeInteger(b) || !Number.isSafeInteger(sum)) {
    throw new RangeError('Amount outside the exact integer range');
  }
  return sum;
}

/* Arabic-Indic and Persian digits to ASCII. */
export function latinDigits(text) {
  return text
    .replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x0660))
    .replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x06F0));
}

const isGrouped = (text, sep) => new RegExp(`^\\d{1,3}(?:\\${sep}\\d{3})+$`).test(text);

/* Reads what a person types ("1 250,50", "1,250.5", "١٢٥٠٫٥").
   Returns { value } in minor units, or { error: 'empty'|'format'|'decimals'|'max' }. */
export function parseAmount(input, currency) {
  const { exponent } = CURRENCIES[currency];
  const text = latinDigits(String(input))
    .replace(/[\s​-‏‪-‮⁦-⁩؜'’٬]/g, '')
    .replace(/٫/g, '.')
    .replace(/،/g, ',');
  if (!text) return { error: 'empty' };
  if (!/^[\d.,]+$/.test(text) || !/\d/.test(text)) return { error: 'format' };

  let whole = text;
  let fraction = '';
  const last = Math.max(text.lastIndexOf('.'), text.lastIndexOf(','));
  if (last !== -1) {
    const sep = text[last];
    const other = sep === '.' ? ',' : '.';
    const before = text.slice(0, last);
    const after = text.slice(last + 1);
    if (before.includes(other)) {
      /* Both separators: the last one is the decimal point. */
      if (before.includes(sep) || !isGrouped(before, other)) return { error: 'format' };
      whole = before.replaceAll(other, '');
      fraction = after;
    } else if (before.includes(sep) || (after.length === 3 && /^[1-9]\d{0,2}$/.test(before))) {
      /* Repeated, or exactly three digits after it: thousands separator. */
      if (!isGrouped(text, sep)) return { error: 'format' };
      whole = text.replaceAll(sep, '');
    } else {
      whole = before || '0';
      fraction = after;
    }
  }
  if (fraction.length > exponent) return { error: 'decimals' };
  const digits = (whole + fraction.padEnd(exponent, '0')).replace(/^0+(?=\d)/, '');
  if (digits.length > 15) return { error: 'max' };
  const value = Number(digits);
  return value > MAX_AMOUNT ? { error: 'max' } : { value };
}

const SEPARATORS = { ar: [',', '.'], en: [',', '.'], fr: [' ', ','] };

/* { sign, whole, fraction, separator }: the caller decides how to style each part. */
export function amountParts(minor, currency, lang) {
  if (!Number.isSafeInteger(minor)) throw new RangeError('Not an exact amount');
  const { exponent } = CURRENCIES[currency];
  const [group, decimal] = SEPARATORS[lang] || SEPARATORS.en;
  const digits = String(Math.abs(minor)).padStart(exponent + 1, '0');
  const cut = digits.length - exponent;
  return {
    sign: minor < 0 ? '−' : '',
    whole: digits.slice(0, cut).replace(/\B(?=(\d{3})+$)/g, group),
    fraction: digits.slice(cut),
    separator: exponent ? decimal : ''
  };
}

export function formatAmount(minor, currency, lang) {
  const p = amountParts(minor, currency, lang);
  return p.sign + p.whole + p.separator + p.fraction;
}

/* Plain text for an input field: "1250.50", "1250". */
export function amountToInput(minor, currency) {
  const { exponent } = CURRENCIES[currency];
  const digits = String(minor).padStart(exponent + 1, '0');
  const cut = digits.length - exponent;
  const fraction = digits.slice(cut);
  return digits.slice(0, cut) + (/[1-9]/.test(fraction) ? '.' + fraction : '');
}
