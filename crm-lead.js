/* Equilibrium — campanha e captação: apenas parâmetros de atribuição, sem pixels. */
(function () {
  'use strict';
  var fields = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'gclid'];
  var key = 'eq_lead_reference_v1';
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
  var current = {};
  var search = new URLSearchParams(window.location.search);
  fields.forEach(function (field) {
    var value = clean(field, search.get(field));
    if (value) current[field] = value;
  });
  var track = { created: Date.now(), page: pagePath(window.location.pathname), params: current };
  try {
    if (Object.keys(current).length) {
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
}());
