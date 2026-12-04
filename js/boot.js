/* Runs in <head> before first paint: applies the saved theme and language
   so the page never flashes in the wrong colours, direction or language. */
(function () {
  'use strict';
  var root = document.documentElement;
  var AD = (window.AD = { i18n: {}, data: {} });

  AD.languages = ['ar', 'fr', 'en'];
  AD.themeColors = { light: '#FAFAFA', dark: '#09090B' };

  /* localStorage can throw (private mode, blocked storage). */
  AD.store = {
    get: function (key) {
      try { return window.localStorage.getItem('alhassan-dev:' + key); } catch (e) { return null; }
    },
    set: function (key, value) {
      try { window.localStorage.setItem('alhassan-dev:' + key, value); } catch (e) { /* not persisted */ }
    }
  };

  var theme = AD.store.get('theme');
  if (theme !== 'light' && theme !== 'dark') {
    theme = window.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark';
  }
  root.dataset.theme = theme;
  var meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.content = AD.themeColors[theme];

  var lang = AD.store.get('lang');
  if (AD.languages.indexOf(lang) === -1) lang = 'ar';
  AD.lang = lang;
  root.lang = lang;
  root.dir = lang === 'ar' ? 'rtl' : 'ltr';
  root.classList.add('js');

  /* The HTML ships in Arabic; hold the first paint until it is translated. */
  if (lang !== 'ar') {
    root.classList.add('is-translating');
    window.setTimeout(function () { root.classList.remove('is-translating'); }, 1500);
  }
})();
