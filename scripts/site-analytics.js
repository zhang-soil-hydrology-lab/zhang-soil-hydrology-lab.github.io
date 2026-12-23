/* Zhang Soil Hydrology Lab - privacy-first analytics (inlined into every page at build time).
 * - Opt-in: nothing from Google is loaded and nothing is sent until the visitor clicks Accept.
 * - Direct Google tag (gtag.js), measurement ID below. No Tag Manager, Signals, ads or user IDs.
 * - Tracks only on the official hostname. Failures never affect the page.
 * - One page_view per page visit, sent manually (send_page_view is off) with the query string and hash removed.
 * Maintenance notes: README.md ("Analytics, privacy and SEO"). */
(function () {
  'use strict';
  if (window.__zshAnalytics) return;
  window.__zshAnalytics = true;
  var CFG = { id: '__GA_ID__', host: 'zhang-soil-hydrology-lab.github.io', src: 'https://www.googletagmanager.com/gtag/js', key: 'zsh-analytics-consent' };
  var STAGES = ['Rainfall', 'Infiltration', 'Groundwater', 'Ecosystem Feedbacks'];
  var state = { loaded: false, lastPath: null, ui: false };
  var canTrack = function () { return location.hostname === CFG.host; };

  function store(v) { try { if (v === undefined) return localStorage.getItem(CFG.key); localStorage.setItem(CFG.key, v); } catch (e) { return null; } }
  function norm(p) { return (p || '/').replace(/\/index\.html$/, '/').replace(/(.)\/$/, '$1'); }
  function cleanUrl(u) { try { var x = new URL(u, location.href); return x.origin + x.pathname; } catch (e) { return ''; } }

  /* ---------- Google tag (loaded only after consent) ---------- */
  function load() {
    if (state.loaded || !canTrack()) return;
    state.loaded = true;
    try {
      window[('ga-disable-' + CFG.id)] = false;
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      gtag('consent', 'default', { analytics_storage: 'granted', ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied' });
      gtag('js', new Date());
      gtag('config', CFG.id, { send_page_view: false, allow_google_signals: false, allow_ad_personalization_signals: false, transport_type: 'beacon' });
      var s = document.createElement('script');
      s.async = true; s.src = CFG.src + '?id=' + CFG.id; s.onerror = function () {};
      document.head.appendChild(s);
      pageView();
    } catch (e) {}
  }
  function pageView() {
    if (!state.loaded || store() !== 'granted') return;
    var path = location.pathname;
    if (state.lastPath === path) return;           // exactly one page_view per page
    state.lastPath = path;
    try { gtag('event', 'page_view', { page_location: location.origin + location.pathname, page_referrer: cleanUrl(document.referrer), page_title: document.title }); } catch (e) {}
  }
  function send(name, params) {
    if (!state.loaded || store() !== 'granted') return;
    try { params = params || {}; params.page_path = location.pathname; gtag('event', name, params); } catch (e) {}
  }
  function revoke() {
    window[('ga-disable-' + CFG.id)] = true;
    try {
      var h = location.hostname, parts = h.split('.');
      document.cookie.split(';').forEach(function (c) {
        var n = c.split('=')[0].trim();
        if (n === '_ga' || n.indexOf('_ga_') === 0 || n === '_gid' || n.indexOf('_gat') === 0) {
          [h, '.' + h, '.' + parts.slice(-2).join('.')].forEach(function (d) { document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/; domain=' + d; });
          document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/';
        }
      });
    } catch (e) {}
  }
  function choose(v) {
    store(v);
    if (v === 'granted') { if (canTrack()) load(); } else revoke();
    removeBanner();
    var d = document.getElementById('zsh-privacy-dialog'); if (d && d.open) d.close();
  }

  /* ---------- custom events (one delegated listener) ---------- */
  function area(a) { return a.closest('header, .myst-top-nav, nav') ? 'header' : (a.closest('footer, .zsh-address') ? 'footer' : 'content'); }
  function pubCategory(a) {
    var heads = document.querySelectorAll('article h2'), cur = '';
    for (var i = 0; i < heads.length; i++) { if (heads[i].compareDocumentPosition(a) & 4) cur = heads[i].textContent; }
    cur = cur.toLowerCase();
    return cur.indexOf('book') > -1 ? 'book_chapter' : cur.indexOf('technical') > -1 ? 'technical_outreach' : 'journal_article';
  }
  function onClick(e) {
    if (!state.loaded || store() !== 'granted') return;
    var t = e.target; if (!t || !t.closest) return;
    var b = t.closest('#magnify');
    if (b) { if (e.isTrusted && b.getAttribute('aria-pressed') !== 'true') send('pore_view_open'); return; }
    var st = t.closest('.step');
    if (st) { var n = st.textContent.trim(); if (e.isTrusted && STAGES.indexOf(n) > -1) send('animation_stage_click', { stage_name: n }); return; }
    var a = t.closest('a[href]'); if (!a) return;
    var href = a.getAttribute('href') || '', u;
    try { u = new URL(a.href); } catch (err) { return; }
    if (/^mailto:/i.test(href)) { send('email_click', { link_location: area(a) }); return; }
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return;
    if (u.hostname === 'scholar.google.com' && /[?&]user=1rKZI8UAAAAJ/.test(u.search)) { send('scholar_click', { link_location: area(a) }); return; }
    if (u.hostname === 'utia.tennessee.edu' && /[?&]id=208141(&|$)/.test(u.search)) { send('faculty_profile_click', { link_location: area(a) }); return; }
    if (u.origin === location.origin) {
      var to = norm(u.pathname), from = norm(location.pathname);
      if (to === from) return;
      if (to === '/join-us') send('join_us_click', { link_location: area(a) });
      else if (to === '/research') send('research_click', { link_location: area(a) });
      return;
    }
    if (norm(location.pathname) === '/publications' && a.closest('article')) {
      var li = a.closest('li') || a.parentElement, yrs = (li.textContent.match(/\b(?:19|20)\d{2}\b/g) || []), doi = (decodeURIComponent(u.pathname + u.search).match(/10\.\d{4,9}\/[^\s?#]+/) || [''])[0];
      var p = { publication_category: pubCategory(a), link_domain: u.hostname };
      if (yrs.length) p.publication_year = yrs[yrs.length - 1];
      if (doi) p.doi = doi;
      send('publication_click', p);
    }
  }
  document.addEventListener('click', onClick, true);
  document.addEventListener('auxclick', function (e) { if (e.button === 1) onClick(e); }, true);

  /* ---------- page_view on history navigation (soft navigation); deduplicated by path ---------- */
  ['pushState', 'replaceState'].forEach(function (m) {
    var orig = history[m]; if (typeof orig !== 'function') return;
    history[m] = function () { var r = orig.apply(this, arguments); setTimeout(pageView, 0); return r; };
  });
  window.addEventListener('popstate', function () { setTimeout(pageView, 0); });

  /* ---------- consent interface (created after the page has loaded) ---------- */
  var CSS = '#zsh-consent,#zsh-privacy-dialog{font:14px/1.5 Inter,system-ui,-apple-system,"Segoe UI",Roboto,Arial,sans-serif;color:#102e3d}' +
    '#zsh-consent{position:fixed;left:16px;bottom:16px;z-index:2147483000;max-width:min(420px,calc(100vw - 32px));background:#fff;border:1px solid #dbe4e3;border-radius:6px;padding:14px 16px}' +
    '#zsh-consent p{margin:0 0 10px;font-size:14px;line-height:1.5}#zsh-consent a,#zsh-privacy-dialog a{color:#086b61}' +
    '.zsh-cbtns{display:flex;gap:10px;flex-wrap:wrap;align-items:center}' +
    '.zsh-cbtn{font:inherit;font-weight:560;min-width:92px;padding:7px 16px;border:1.5px solid #086b61;border-radius:4px;background:#fff;color:#086b61;cursor:pointer}' +
    '.zsh-cbtn:hover{background:#086b61;color:#fff}.zsh-cbtn:focus-visible,.zsh-clink:focus-visible{outline:3px solid #8cc9c0;outline-offset:2px}' +
    '.zsh-clink{font:inherit;background:none;border:0;padding:6px 2px;color:#086b61;text-decoration:underline;cursor:pointer}' +
    '#zsh-privacy-dialog{max-width:min(620px,calc(100vw - 32px));border:1px solid #dbe4e3;border-radius:6px;padding:22px 24px;background:#fff}' +
    '#zsh-privacy-dialog::backdrop{background:rgba(16,46,61,.45)}#zsh-privacy-dialog h2{margin:0 0 .6em;font-size:20px;line-height:1.3;color:#102e3d;font-weight:600}' +
    '#zsh-privacy-dialog p,#zsh-privacy-dialog li{margin:0 0 .7em;font-size:14.5px;line-height:1.55}#zsh-privacy-dialog ul{margin:0 0 .9em;padding-left:1.2em}' +
    '@media (prefers-reduced-motion:no-preference){#zsh-consent{transition:none}}';
  function style() { if (document.getElementById('zsh-consent-style')) return; var s = document.createElement('style'); s.id = 'zsh-consent-style'; s.textContent = CSS; document.head.appendChild(s); }
  function mk(tag, attrs, text) { var e = document.createElement(tag); for (var k in attrs) e.setAttribute(k, attrs[k]); if (text) e.textContent = text; return e; }
  function buttons(extra) {
    var w = mk('div', { 'class': 'zsh-cbtns' }), a = mk('button', { type: 'button', 'class': 'zsh-cbtn', 'data-zsh-choice': 'granted' }, 'Accept'), d = mk('button', { type: 'button', 'class': 'zsh-cbtn', 'data-zsh-choice': 'denied' }, 'Decline');
    a.onclick = function () { choose('granted'); }; d.onclick = function () { choose('denied'); };
    w.appendChild(a); w.appendChild(d); if (extra) w.appendChild(extra); return w;
  }
  function removeBanner() { var b = document.getElementById('zsh-consent'); if (b) b.remove(); }
  function banner() {
    if (state.ui || store() || document.getElementById('zsh-consent')) return;
    state.ui = true; style();
    var b = mk('div', { id: 'zsh-consent', role: 'region', 'aria-label': 'Analytics consent' });
    b.appendChild(mk('p', {}, 'We would like to use Google Analytics to count visits and clicks on this site. Nothing is sent to Google unless you accept.'));
    var more = mk('button', { type: 'button', 'class': 'zsh-clink' }, 'Privacy notice'); more.onclick = function () { dialog(); };
    b.appendChild(buttons(more)); document.body.appendChild(b);
  }
  function dialog() {
    style();
    var d = document.getElementById('zsh-privacy-dialog');
    if (!d) {
      d = mk('dialog', { id: 'zsh-privacy-dialog', 'aria-labelledby': 'zsh-privacy-title' });
      d.appendChild(mk('h2', { id: 'zsh-privacy-title' }, 'Privacy and analytics'));
      d.appendChild(mk('p', {}, 'This website is run by the Zhang Soil Hydrology Lab at the University of Tennessee, Knoxville. It has no accounts, forms or advertising.'));
      d.appendChild(mk('p', {}, 'If you accept, we use Google Analytics 4 (Google tag) to learn how the site is used. Google then sets analytics cookies in your browser and receives:'));
      var ul = mk('ul', {});
      ['the page address without any query string or fragment, the page title and the referring page address;',
       'which pages you visit and a few interactions: clicks on publication, Google Scholar, faculty profile, Research, Join Us and e-mail links, and selecting an animation stage or the pore view;',
       'standard technical data that Google collects, such as your IP address, browser, device and approximate location.'].forEach(function (t) { ul.appendChild(mk('li', {}, t)); });
      d.appendChild(ul);
      d.appendChild(mk('p', {}, 'We never send e-mail addresses, names, message text or form content. E-mail link clicks are counted without the address. Google signals, advertising features and user IDs are turned off.'));
      d.appendChild(mk('p', {}, 'If you decline, nothing is loaded from or sent to Google. Your choice is stored only in your browser (local storage) and you can change it at any time with "Privacy settings" in the footer. Declining after accepting removes the analytics cookies.'));
      d.appendChild(mk('p', {}, 'Independently of this choice, some pages load style sheets from public content delivery networks (jsDelivr and cdnjs), which therefore receive your IP address and browser details with the request.'));
      var cur = mk('p', { id: 'zsh-privacy-current' }); d.appendChild(cur);
      var close = mk('button', { type: 'button', 'class': 'zsh-clink' }, 'Close'); close.onclick = function () { d.close(); };
      d.appendChild(buttons(close)); document.body.appendChild(d);
    }
    var v = store();
    d.querySelector('#zsh-privacy-current').textContent = v === 'granted' ? 'Current choice: analytics accepted.' : v === 'denied' ? 'Current choice: analytics declined.' : 'No choice made yet.';
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  }
  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-zsh-privacy], a[href$="#privacy-settings"]');
    if (a) { e.preventDefault(); dialog(); }
  }, false);

  function init() {
    var v = store();
    // returning visitors: the Google tag starts ~1.2 s after load, i.e. after MyST's own post-load history.replaceState calls,
    // so Enhanced Measurement "history change" detection cannot count them as extra page views
    if (v === 'granted' && canTrack()) setTimeout(load, 1200);
    else if (!v) setTimeout(banner, 1500);          // after hydration, so the page markup is never disturbed
  }
  if (document.readyState === 'complete') init(); else window.addEventListener('load', init);
})();
