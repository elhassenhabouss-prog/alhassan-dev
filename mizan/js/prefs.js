/* Language and theme: small conveniences in localStorage. Financial data never
   goes here; it lives only in IndexedDB. */
import ar from './i18n/ar.js';
import fr from './i18n/fr.js';
import en from './i18n/en.js';

const TEXTS = { ar, fr, en };
export const LANGUAGES = [['ar', 'العربية'], ['fr', 'Français'], ['en', 'English']];
export const THEMES = ['system', 'light', 'dark'];
const root = document.documentElement;
const systemDark = matchMedia('(prefers-color-scheme: dark)');

const read = (key) => { try { return localStorage.getItem('mizan:' + key); } catch { return null; } };
const save = (key, value) => { try { localStorage.setItem('mizan:' + key, value); } catch { /* not persisted */ } };

export const lang = () => root.lang;

export function t(key, values = {}) {
  const text = TEXTS[root.lang][key];
  if (text === undefined) { console.error('Missing text: ' + key); return key; }
  return text.replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

export function setLanguage(code) {
  root.lang = code;
  root.dir = code === 'ar' ? 'rtl' : 'ltr';
  save('lang', code);
}

export const theme = () => (THEMES.includes(read('theme')) ? read('theme') : 'system');

export function applyTheme(choice = theme()) {
  const dark = choice === 'dark' || (choice === 'system' && systemDark.matches);
  root.dataset.theme = dark ? 'dark' : 'light';
  document.querySelector('meta[name="theme-color"]').content = dark ? '#0A1524' : '#F5F7F6';
}
export function setTheme(choice) { save('theme', choice); applyTheme(choice); }
systemDark.addEventListener('change', () => applyTheme());
