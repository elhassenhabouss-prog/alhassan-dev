/* Classic script in <head>: applies language and theme before first paint. */
(function () {
  'use strict';
  var root = document.documentElement;
  function read(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
  var langs = ['ar', 'fr', 'en'];
  /* First visit: follow the language chosen on the ALHASSAN DEV site. */
  var lang = read('mizan:lang') || read('alhassan-dev:lang');
  root.lang = langs.indexOf(lang) === -1 ? 'ar' : lang;
  root.dir = root.lang === 'ar' ? 'rtl' : 'ltr';
  var theme = read('mizan:theme');
  var dark = theme === 'dark' || (theme !== 'light' && matchMedia('(prefers-color-scheme: dark)').matches);
  root.dataset.theme = dark ? 'dark' : 'light';
})();
