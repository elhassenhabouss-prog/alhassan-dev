/* Forgiving text search: ignores case, Latin accents, Arabic diacritics and
   common spelling variants, and accepts any digit style. */
import { latinDigits } from './money.js';

export function normalize(text) {
  return latinDigits(String(text))
    .normalize('NFD')
    .replace(/[̀-ͯؐ-ؚـً-ٰٟ]/g, '')
    .replace(/[آأإٱ]/g, 'ا')
    .replace(/ى/g, 'ي')
    .replace(/ة/g, 'ه')
    .toLowerCase()
    .trim();
}

/* Every word must appear somewhere in the fields. */
export function matches(query, fields) {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const haystack = normalize(fields.filter(Boolean).join(' \n '));
  return words.every((word) => haystack.includes(word));
}
