/* Translation and direction. Markup hooks:
   data-i18n="key"        sets the element's text
   data-i18n-label="key"  sets its aria-label */
(function () {
  'use strict';
  var root = document.documentElement;

  AD.t = function (key) {
    var table = AD.i18n[AD.lang] || {};
    return table[key] || AD.i18n.ar[key] || key;
  };

  function apply() {
    root.lang = AD.lang;
    root.dir = AD.lang === 'ar' ? 'rtl' : 'ltr';
    document.title = AD.t('meta.title');
    document.querySelector('meta[name="description"]').content = AD.t('meta.description');
    document.querySelectorAll('[data-i18n]').forEach(function (node) {
      node.textContent = AD.t(node.dataset.i18n);
    });
    document.querySelectorAll('[data-i18n-label]').forEach(function (node) {
      node.setAttribute('aria-label', AD.t(node.dataset.i18nLabel));
    });
    document.querySelectorAll('[data-lang]').forEach(function (button) {
      button.setAttribute('aria-pressed', String(button.dataset.lang === AD.lang));
    });
    AD.render();
    root.classList.remove('is-translating');
    document.dispatchEvent(new CustomEvent('ad:language'));
  }

  AD.setLanguage = function (lang) {
    if (AD.languages.indexOf(lang) === -1) return;
    AD.lang = lang;
    AD.store.set('lang', lang);
    apply();
  };

  AD.initLanguage = function () {
    document.querySelectorAll('[data-lang]').forEach(function (button) {
      button.addEventListener('click', function () { AD.setLanguage(button.dataset.lang); });
    });
    apply();
  };
})();
