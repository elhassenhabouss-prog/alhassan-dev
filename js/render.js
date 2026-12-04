/* Builds the product and project lists from data/*.js.
   Text always goes through textContent, never innerHTML. */
(function () {
  'use strict';

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (text != null) node.textContent = text;
    return node;
  }

  function pick(field) {
    if (field == null) return '';
    return typeof field === 'string' ? field : field[AD.lang] || field.ar || '';
  }

  /* Accept http(s) and relative links; reject empty values and other schemes. */
  function safeUrl(url) {
    if (typeof url !== 'string') return null;
    url = url.trim();
    if (!url || url === '#') return null;
    var hasScheme = /^[a-z][a-z0-9+.-]*:/i.test(url);
    return !hasScheme || /^https?:\/\//i.test(url) ? url : null;
  }

  function link(url, label, className) {
    var a = el('a', className, label);
    a.href = url;
    if (/^https?:/i.test(url)) {
      a.target = '_blank';
      a.rel = 'noopener noreferrer';
      a.append(' ', el('span', 'visually-hidden', '(' + AD.t('a11y.newTab') + ')'));
    }
    return a;
  }

  function status(key, version) {
    var p = el('p', 'status status--' + key);
    p.append(el('span', 'visually-hidden', AD.t('products.status') + ': '), AD.t('status.' + key));
    if (version) p.append(' ', el('bdi', null, version));
    return p;
  }

  function heading(item) {
    var h = el('h3', 'item-name');
    h.append(el('span', null, pick(item.name)));
    var alt = pick(item.altName);
    if (alt) {
      var altNode = el('span', 'item-name__alt', alt);
      altNode.lang = /[؀-ۿ]/.test(alt) ? 'ar' : 'en';
      h.append(' ', altNode);
    }
    return h;
  }

  function productNode(product) {
    var art = el('article', 'product');
    art.id = 'product-' + product.id;
    var info = el('div', 'product__info');
    info.append(heading(product));
    if (product.tagline) info.append(el('p', 'product__tagline', pick(product.tagline)));
    info.append(status(product.status, product.version), el('p', 'product__text', pick(product.description)));
    if (product.note) info.append(el('p', 'product__text product__note', pick(product.note)));

    var areas = product.areas && (product.areas[AD.lang] || product.areas.ar);
    if (areas && areas.length) {
      var list = el('ul', 'areas');
      list.setAttribute('role', 'list');
      list.setAttribute('aria-label', AD.t('products.areas'));
      areas.forEach(function (area) { list.append(el('li', null, area)); });
      info.append(list);
    }

    var url = safeUrl(product.url);
    if (url) info.append(link(url, AD.t('products.open'), 'button'));
    art.append(info);

    var svg = product.visual && AD.visuals[product.visual];
    if (svg) {
      art.classList.add('product--visual');
      var figure = el('figure', 'product__visual');
      figure.innerHTML = svg;
      if (product.visualNote) figure.append(el('figcaption', null, pick(product.visualNote)));
      art.append(figure);
    }
    return art;
  }

  function projectNode(project) {
    var li = el('li', 'project');
    li.id = 'project-' + project.id;
    var meta = el('div', 'project__meta');
    if (project.year) meta.append(el('span', null, String(project.year)));
    meta.append(status(project.status));

    var body = el('div', 'project__body');
    body.append(heading(project), el('p', null, pick(project.description)));
    if (project.stack && project.stack.length) {
      body.append(el('p', 'project__stack', project.stack.join(AD.lang === 'ar' ? '، ' : ', ')));
    }

    var links = el('div', 'project__links');
    var url = safeUrl(project.url);
    var repo = safeUrl(project.repo);
    if (url) links.append(link(url, AD.t('projects.visit'), 'text-link'));
    if (repo) links.append(link(repo, AD.t('projects.source'), 'text-link'));
    li.append(meta, body, links);
    return li;
  }

  AD.render = function () {
    var products = AD.data.products || [];
    var projects = AD.data.projects || [];
    document.getElementById('product-list').replaceChildren.apply(
      document.getElementById('product-list'), products.map(productNode));
    var list = document.getElementById('project-list');
    list.replaceChildren.apply(list, projects.map(projectNode));
    list.hidden = projects.length === 0;
    document.getElementById('project-empty').hidden = projects.length > 0;
  };
})();
