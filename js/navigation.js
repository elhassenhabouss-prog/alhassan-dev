/* Mobile menu and current-section highlighting. */
(function () {
  'use strict';

  AD.initNavigation = function () {
    var header = document.querySelector('.site-header');
    var toggle = document.getElementById('menu-toggle');
    var outside = document.querySelectorAll('main, .site-footer, .skip-link');
    var wide = window.matchMedia('(min-width: 56.25em)'); /* same as components.css */

    function isOpen() { return header.classList.contains('is-open'); }

    function label() {
      toggle.setAttribute('aria-label', AD.t(isOpen() ? 'a11y.menuClose' : 'a11y.menuOpen'));
    }

    function setOpen(open) {
      header.classList.toggle('is-open', open);
      document.documentElement.classList.toggle('menu-open', open);
      toggle.setAttribute('aria-expanded', String(open));
      outside.forEach(function (node) { node.inert = open; });
      label();
    }

    toggle.addEventListener('click', function () { setOpen(!isOpen()); });
    header.addEventListener('click', function (event) {
      if (isOpen() && event.target.closest('a')) setOpen(false);
    });
    document.addEventListener('keydown', function (event) {
      if (event.key === 'Escape' && isOpen()) { setOpen(false); toggle.focus(); }
    });
    wide.addEventListener('change', function () { if (isOpen()) setOpen(false); });
    document.addEventListener('ad:language', label);
    label();

    var sections = Array.prototype.slice.call(document.querySelectorAll('main > section[id]'));
    var links = document.querySelectorAll('.site-nav a');
    var queued = false;

    function update() {
      queued = false;
      var line = window.innerHeight * 0.4;
      var current = sections[0];
      sections.forEach(function (section) {
        if (section.getBoundingClientRect().top <= line) current = section;
      });
      /* A short last section may never reach the line. */
      if (window.scrollY > 0 &&
          window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 2) {
        current = sections[sections.length - 1];
      }
      links.forEach(function (a) {
        if (a.getAttribute('href') === '#' + current.id) a.setAttribute('aria-current', 'location');
        else a.removeAttribute('aria-current');
      });
      header.classList.toggle('is-scrolled', window.scrollY > 8);
    }

    function queue() {
      if (!queued) { queued = true; window.requestAnimationFrame(update); }
    }
    window.addEventListener('scroll', queue, { passive: true });
    window.addEventListener('resize', queue);
    document.addEventListener('ad:language', queue);
    update();
  };
})();
