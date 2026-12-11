/* Aviso de cookies · Jorman Bravo · sin dependencias.
   Tres opciones con el mismo peso (Aceptar todas, Rechazar todas, Configurar), categorías y nada opcional antes del permiso.
   Uso: <script src="cookies.js" defer data-owner="Negocio" data-policy="cookies.html" data-key="mi-sitio"></script>
   Scripts opcionales: <script type="text/plain" data-cookie-category="analitica" data-src="..."></script>
   API: window.CookieConsent.get() · .open() · .set({analitica, marketing}) · .onChange(fn) */
(function () {
  'use strict';
  var me = document.currentScript || document.querySelector('script[src*="cookies.js"]');
  var ds = (me && me.dataset) || {};
  var base = me ? me.src.replace(/cookies\.js(\?.*)?$/, '') : '';
  var KEY = 'ck-' + (ds.key || location.pathname.split('/')[1] || 'raiz');
  var VERSION = 1, MAX_AGE = 365 * 24 * 3600e3; // se vuelve a preguntar a los 12 meses
  var POLICY = ds.policy || base + 'cookies.html';
  var OWNER = ds.owner || document.title.split(/[·|]/).pop().trim();
  var LANGS = {
    es: {
      bannerLabel: 'Aviso de cookies', accept: 'Aceptar todas', reject: 'Rechazar todas', config: 'Configurar', save: 'Guardar mi selección', close: 'Cerrar sin cambiar',
      policyLink: 'política de cookies', viewPolicy: 'Ver la política de cookies', prefsLink: 'Preferencias de cookies', policyFooter: 'Política de cookies',
      bannerTitle: 'Cookies. ', bannerText: 'Solo lo necesario para que el sitio funcione. Lo opcional solo si lo aceptas. ',
      dlgTitle: 'Preferencias de cookies', dlgText: 'Elige qué permites. Las necesarias no se pueden desactivar porque sin ellas el sitio no funciona. Tu elección se guarda en este navegador con la fecha, durante 12 meses.',
      locked: ' (siempre activas)',
      cats: [
        { id: 'necesarias', name: 'Necesarias', desc: 'Hacen que el sitio funcione: guardan tu elección de cookies y, si existen, el carrito o el pedido en tu navegador. Siempre activas.', locked: true },
        { id: 'analitica', name: 'Analítica', desc: 'Google Analytics 4 (mediante Google Tag Manager) mide visitas y Microsoft Clarity registra interacciones enmascaradas y mapas de calor. Solo se activan si lo aceptas y pueden usar cookies opcionales de sesión.' },
        { id: 'marketing', name: ds.marketingName || 'Marketing', desc: ds.marketing || 'Contenido de terceros o publicidad que puede usar cookies propias. Ahora mismo no usamos ninguna.' }
      ]
    },
    en: {
      bannerLabel: 'Cookie notice', accept: 'Accept all', reject: 'Reject all', config: 'Settings', save: 'Save my choice', close: 'Close without changes',
      policyLink: 'cookie policy', viewPolicy: 'Read the cookie policy', prefsLink: 'Cookie preferences', policyFooter: 'Cookie policy',
      bannerTitle: 'Cookies. ', bannerText: 'Only what the site needs to work. Optional ones load only if you accept. ',
      dlgTitle: 'Cookie preferences', dlgText: 'Choose what you allow. Essential cookies can\'t be turned off because the site needs them. Your choice is saved in this browser with the date, for 12 months.',
      locked: ' (always on)',
      cats: [
        { id: 'necesarias', name: 'Essential', desc: 'Keep the site working: they store your cookie choice and, where there is one, your cart or order in this browser. Always on.', locked: true },
        { id: 'analitica', name: 'Analytics', desc: 'Google Analytics 4 (through Google Tag Manager) measures visits and Microsoft Clarity records masked interactions and heatmaps. They only run if you accept them and may set optional session cookies.' },
        { id: 'marketing', name: ds.marketingName || 'Marketing', desc: ds.marketingEn || 'Third-party content or ads that may set their own cookies. We don\'t use any right now.' }
      ]
    }
  };
  var LANG = document.documentElement.lang && document.documentElement.lang.toLowerCase().indexOf('en') === 0 ? 'en' : 'es';
  function T() { return LANGS[LANG]; }
  function policyHref() { return LANG === 'en' && ds.policyEn ? ds.policyEn : POLICY; }
  var CATS = T().cats;

  var listeners = [], banner = null, dlg = null, lastFocus = null;
  if (ds.accent) document.documentElement.style.setProperty('--ck-accent', ds.accent);

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY));
      if (c && c.v === VERSION && Date.now() - Date.parse(c.date) < MAX_AGE) return c;
    } catch (e) {}
    return null;
  }
  function write(choice) {
    var c = { v: VERSION, date: new Date().toISOString(), necesarias: true, analitica: !!choice.analitica, marketing: !!choice.marketing };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    apply(c); return c;
  }
  function apply(c) {
    document.documentElement.classList.remove('has-cookie-banner');
    // Activa los scripts opcionales que el visitante permitió (solo una vez cada uno)
    Array.prototype.forEach.call(document.querySelectorAll('script[type="text/plain"][data-cookie-category]'), function (s) {
      if (!c || !c[s.dataset.cookieCategory] || s.dataset.done) return;
      var n = document.createElement('script');
      if (s.dataset.src) n.src = s.dataset.src; else n.textContent = s.textContent;
      s.dataset.done = '1'; s.parentNode.insertBefore(n, s.nextSibling);
    });
    listeners.forEach(function (fn) { try { fn(c); } catch (e) {} });
    try { document.dispatchEvent(new CustomEvent('cookieconsent', { detail: c })); } catch (e) {}
  }

  function h(tag, attrs, kids) {
    var n = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) { if (k === 'text') n.textContent = attrs[k]; else n.setAttribute(k, attrs[k]); });
    (kids || []).forEach(function (k) { n.appendChild(typeof k === 'string' ? document.createTextNode(k) : k); });
    return n;
  }
  function buttons(onConfig) {
    var acc = h('button', { type: 'button', 'class': 'ck-btn', text: T().accept });
    var rej = h('button', { type: 'button', 'class': 'ck-btn', text: T().reject });
    acc.addEventListener('click', function () { write({ analitica: true, marketing: true }); close(); });
    rej.addEventListener('click', function () { write({ analitica: false, marketing: false }); close(); });
    var kids = [acc, rej];
    if (onConfig) { var cfg = h('button', { type: 'button', 'class': 'ck-btn', text: T().config }); cfg.addEventListener('click', onConfig); kids.push(cfg); }
    return h('div', { 'class': 'ck-actions' }, kids);
  }
  function buildBanner() {
    var policy = h('a', { href: policyHref(), text: T().policyLink });
    banner = h('section', { 'class': 'ck-banner', role: 'region', 'aria-label': T().bannerLabel, id: 'ck-banner' }, [
      h('p', { 'class': 'ck-text' }, [h('strong', { text: T().bannerTitle }), T().bannerText, policy, '.']),
      buttons(function () { openConfig(); })
    ]);
    banner.hidden = true;
    document.body.appendChild(banner);
  }
  function buildDialog() {
    var c = read() || { analitica: false, marketing: false };
    var title = h('h2', { id: 'ck-title', text: T().dlgTitle });
    var list = h('div', { 'class': 'ck-cats' });
    CATS.forEach(function (cat) {
      var id = 'ck-' + cat.id;
      var input = h('input', { type: 'checkbox', id: id, role: 'switch', 'aria-describedby': id + '-d' });
      input.checked = cat.locked ? true : !!c[cat.id]; if (cat.locked) input.disabled = true;
      list.appendChild(h('div', { 'class': 'ck-cat' }, [
        h('div', { 'class': 'ck-cat-head' }, [h('label', { 'for': id, text: cat.name + (cat.locked ? T().locked : '') }), input]),
        h('p', { id: id + '-d', text: cat.desc })
      ]));
    });
    var save = h('button', { type: 'button', 'class': 'ck-btn', text: T().save });
    save.addEventListener('click', function () { write({ analitica: dlg.querySelector('#ck-analitica').checked, marketing: dlg.querySelector('#ck-marketing').checked }); close(); });
    var x = h('button', { type: 'button', 'class': 'ck-x', 'aria-label': T().close, text: '×' });
    x.addEventListener('click', function () { dlg.close(); });
    var acts = buttons(null); acts.appendChild(save);
    dlg = h('dialog', { 'class': 'ck-dialog', 'aria-labelledby': 'ck-title' }, [x, title,
      h('p', { text: T().dlgText }),
      list, acts, h('p', { 'class': 'ck-small' }, [h('a', { href: policyHref(), text: T().viewPolicy })])]);
    dlg.addEventListener('close', function () { if (!read()) showBanner(); if (lastFocus && lastFocus.focus) lastFocus.focus(); });
    document.body.appendChild(dlg);
  }
  function showBanner() { if (!banner) buildBanner(); banner.hidden = false; document.documentElement.classList.add('has-cookie-banner'); }
  function close() {
    if (banner) banner.hidden = true;
    if (dlg && dlg.open) dlg.close();
  }
  function openConfig() {
    lastFocus = document.activeElement;
    if (dlg) dlg.remove(); buildDialog();
    if (banner) banner.hidden = true;
    if (dlg.showModal) dlg.showModal(); else dlg.setAttribute('open', '');
    var first = dlg.querySelector('#ck-analitica'); if (first) first.focus();
  }

  // Enlace "Preferencias de cookies" en el pie (si la página no lo trae ya)
  function footerLink() {
    if (!document.querySelector('[data-cookie-prefs]')) {
      var foot = document.querySelector('footer') || document.querySelector('main');
      if (foot) {
        var p = h('p', { 'class': 'ck-foot' }, [h('button', { type: 'button', 'class': 'ck-link', 'data-cookie-prefs': '', text: T().prefsLink })]);
        if (!document.querySelector('a[href$="cookies.html"]')) { p.appendChild(document.createTextNode(' · ')); p.appendChild(h('a', { href: policyHref(), text: T().policyFooter })); }
        foot.appendChild(p);
      }
    }
    document.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-cookie-prefs], [data-reset-consent]');
      if (t) { e.preventDefault(); openConfig(); }
    });
  }

  function setLanguage(lang) {
    lang = lang === 'en' ? 'en' : 'es';
    if (lang === LANG) return;
    LANG = lang;
    CATS = T().cats;
    var wasOpen = dlg && dlg.open;
    if (banner) { var wasHidden = banner.hidden; banner.remove(); banner = null; buildBanner(); banner.hidden = wasHidden; }
    if (dlg) { dlg.remove(); dlg = null; if (wasOpen) openConfig(); }
    var link = document.querySelector('[data-cookie-prefs]');
    if (link && link.classList.contains('ck-link')) {
      link.textContent = T().prefsLink;
      var a = link.parentNode.querySelector('a[href$="cookies.html"]');
      if (a) { a.textContent = T().policyFooter; a.href = policyHref(); }
    }
  }

  window.CookieConsent = {
    get: read,
    setLanguage: setLanguage,
    open: openConfig,
    set: function (choice) { var c = read() || {}; return write({ analitica: 'analitica' in choice ? choice.analitica : c.analitica, marketing: 'marketing' in choice ? choice.marketing : c.marketing }); },
    onChange: function (fn) { listeners.push(fn); var c = read(); if (c) fn(c); }
  };

  function start() {
    footerLink();
    var c = read();
    if (c) apply(c);
    // La hoja de estilos se inserta desde aquí (no bloquea el pintado). El aviso aparece cuando ya tiene estilo y no mueve el contenido: es fijo.
    var css = document.querySelector('link[href*="cookies.css"]');
    if (!css) {
      css = h('link', { rel: 'stylesheet', href: base + 'cookies.css?v=1' });
      if (!c) { css.addEventListener('load', showBanner); css.addEventListener('error', showBanner); }
      document.head.appendChild(css);
    } else if (!c) showBanner();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
