/* Keeps the approved page title, description and canonical URL in place on the MyST pages.
 * The static HTML already carries the approved values (scripts/seo-postprocess.mjs). When the theme hydrates
 * in the browser it renders its own title and meta tags (page name plus site name, a generic description, a
 * thumbnail as og:image); this guard rewrites those values back. The expected values are looked up by the
 * CURRENT address every time, so they stay correct after client-side navigation or back/forward.
 * Tags are only edited, never removed, so React can still update or remove its own nodes. */
(function () {
  var E = __SEO__;
  function current() {
    var p = location.pathname.replace(/index\.html$/, '');
    if (p.charAt(p.length - 1) !== '/') p += '/';
    return { path: p, data: E.pages[p] };
  }
  function set(sel, attr, value) {
    document.querySelectorAll(sel).forEach(function (n) { if (n.getAttribute(attr) !== value) n.setAttribute(attr, value); });
  }
  function fix() {
    try {
      var c = current(); if (!c.data) return;
      var url = E.site + c.path;
      if (document.title !== c.data.title) document.title = c.data.title;
      set('meta[name="description"]', 'content', c.data.description);
      set('meta[property="og:title"]', 'content', c.data.title);
      set('meta[property="og:description"]', 'content', c.data.description);
      set('meta[property="og:image"]', 'content', E.image);
      set('meta[property="og:url"]', 'content', url);
      set('meta[name="twitter:title"]', 'content', c.data.title);
      set('meta[name="twitter:description"]', 'content', c.data.description);
      set('meta[name="twitter:image"]', 'content', E.image);
      set('link[rel="canonical"]', 'href', url);
    } catch (e) {}
  }
  try { new MutationObserver(fix).observe(document.head || document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['content', 'href'] }); } catch (e) {}
  ['pushState', 'replaceState'].forEach(function (m) {
    var o = history[m]; if (typeof o !== 'function') return;
    history[m] = function () { var r = o.apply(this, arguments); setTimeout(fix, 0); return r; };
  });
  window.addEventListener('popstate', function () { setTimeout(fix, 0); });
  window.addEventListener('DOMContentLoaded', fix);
  window.addEventListener('load', fix);
})();
