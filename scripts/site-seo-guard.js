/* Keeps the approved page title and description metadata in place on the MyST pages.
 * The static HTML already carries the approved values (scripts/seo-postprocess.mjs). When the theme hydrates
 * in the browser it renders its own title and meta tags (page name plus site name, a generic description, a
 * thumbnail as og:image); this guard rewrites those values back. Tags are only edited, never removed,
 * so React can still update or remove its own nodes. Values are injected at build time. */
(function () {
  var E = __SEO__;
  var map = [['meta[name="description"]', E.description], ['meta[property="og:title"]', E.title], ['meta[property="og:description"]', E.description],
    ['meta[property="og:image"]', E.image], ['meta[name="twitter:title"]', E.title], ['meta[name="twitter:description"]', E.description], ['meta[name="twitter:image"]', E.image]];
  function fix() {
    try {
      if (document.title !== E.title) document.title = E.title;
      map.forEach(function (m) {
        document.querySelectorAll(m[0]).forEach(function (n) { if (n.getAttribute('content') !== m[1]) n.setAttribute('content', m[1]); });
      });
    } catch (e) {}
  }
  try { new MutationObserver(fix).observe(document.head || document.documentElement, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['content'] }); } catch (e) {}
  window.addEventListener('DOMContentLoaded', fix);
  window.addEventListener('load', fix);
})();
