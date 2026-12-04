/* Light and dark themes. Follows the system until the visitor chooses. */
(function () {
  'use strict';
  var root = document.documentElement;

  function apply(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = AD.themeColors[theme];
    label();
  }

  function label() {
    document.getElementById('theme-toggle').setAttribute(
      'aria-label', AD.t(root.dataset.theme === 'dark' ? 'a11y.toLight' : 'a11y.toDark'));
  }

  AD.initTheme = function () {
    document.getElementById('theme-toggle').addEventListener('click', function () {
      var next = root.dataset.theme === 'dark' ? 'light' : 'dark';
      AD.store.set('theme', next);
      apply(next);
    });
    window.matchMedia('(prefers-color-scheme: light)').addEventListener('change', function (event) {
      if (!AD.store.get('theme')) apply(event.matches ? 'light' : 'dark');
    });
    document.addEventListener('ad:language', label);
    label();
  };
})();
