/* Equilibrium — atribuição de captação. Identificadores de clique somente com permissão de medição. */
(function () {
  'use strict';
  var fields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid'];
  var key = 'eq_lead_reference_v1';
  var consentKey = 'eq_ads_measurement_v1';
  var expiryMs = 30 * 60 * 1000;
  var formUrl = 'https://docs.google.com/forms/d/e/1FAIpQLSden2Mn2e2gh-3iKRpnLGI2HickHmU_ilp9-8oO_nbkQ6kVIw/viewform';
  function clean(field, value) {
    if (typeof value !== 'string' || !value || value.length > 200 || /[@<>\x00-\x1F\x7F]/.test(value)) return '';
    if (field === 'gclid' && !/^[A-Za-z0-9_-]+$/.test(value)) return '';
    return value;
  }
  function pagePath(value) {
    return typeof value === 'string' && /^\/[A-Za-z0-9/_-]{0,200}$/.test(value) ? value : '/';
  }
  function allowed() {
    try { return window.localStorage.getItem(consentKey) === 'granted'; } catch (e) { return false; }
  }
  function refresh() {
    var permit = allowed();
    var current = {};
    var search = new URLSearchParams(window.location.search);
    fields.forEach(function (field) {
      if (field === 'gclid' && !permit) return;
      var value = clean(field, search.get(field));
      if (value) current[field] = value;
    });
    var track = { created: Date.now(), page: pagePath(window.location.pathname), params: current };
    try {
      if (!permit) {
        window.sessionStorage.removeItem(key);
      } else if (Object.keys(current).length) {
        window.sessionStorage.setItem(key, JSON.stringify(track));
      } else {
        var saved = JSON.parse(window.sessionStorage.getItem(key) || 'null');
        if (saved && typeof saved.created === 'number' && Date.now() >= saved.created && Date.now() - saved.created < expiryMs && saved.params) {
          track.page = pagePath(saved.page);
          fields.forEach(function (field) {
            var value = clean(field, saved.params[field]);
            if (value) track.params[field] = value;
          });
        } else if (saved) {
          window.sessionStorage.removeItem(key);
        }
      }
    } catch (err) { /* O contato funciona mesmo sem armazenamento de sessão. */ }
    var pairs = fields.filter(function (field) { return !!track.params[field]; }).map(function (field) {
      return field + '=' + encodeURIComponent(track.params[field]);
    });
    pairs.push('page=' + track.page);
    var target = new URL(formUrl);
    target.searchParams.set('usp', 'pp_url');
    target.searchParams.set('entry.1526484212', pairs.join('&'));
    document.querySelectorAll('a[data-eq-lead-form]').forEach(function (link) {
      link.href = target.href;
    });
  }
  refresh();
  // Os botões de consentimento já atualizam a preferência no evento de clique.
  // A leitura posterior no documento garante que os links acompanhem a decisão.
  document.addEventListener('click', function (event) {
    var target = event.target;
    if (!target || !target.closest) return;
    if (target.closest('#eq-measure-allow, #eq-measure-deny, a[data-eq-lead-form]')) refresh();
  });
  window.addEventListener('storage', function (event) {
    if (event.key === consentKey || event.key === null) refresh();
  });
}());
