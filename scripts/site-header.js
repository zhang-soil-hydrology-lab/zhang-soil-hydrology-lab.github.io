/* Shared header behaviour for the MyST pages. Inlined into the <head> of every built
   page by scripts/finalize-site.mjs (it runs before the theme's own scripts).
   1. The site is light only: pin the theme to "light" and never let "dark" stick.
   2. Mobile menu: the theme's drawer (a modal dialog that stays open after a page is
      chosen) is replaced by the same dropdown the homepage uses. The header CSS in
      custom.css shows the links when .myst-top-nav carries data-zsh-menu="open". */
(function () {
  try { localStorage.setItem('myst:theme', 'light'); } catch (e) {}

  var root = document.documentElement;
  function keepLight() {
    if (root.classList.contains('dark')) root.classList.remove('dark');
    if (!root.classList.contains('light')) root.classList.add('light');
  }
  keepLight();
  new MutationObserver(keepLight).observe(root, { attributes: true, attributeFilter: ['class'] });

  var nav = function () { return document.querySelector('.myst-top-nav'); };
  var button = function () { return document.querySelector('.myst-top-nav-menu-button'); };
  function setOpen(open, focusButton) {
    var n = nav(), b = button();
    if (!n) return;
    if (open) n.setAttribute('data-zsh-menu', 'open'); else n.removeAttribute('data-zsh-menu');
    if (b) {
      b.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (!open && focusButton) b.focus();
    }
  }
  function isOpen() { var n = nav(); return !!n && n.getAttribute('data-zsh-menu') === 'open'; }

  // capture phase on window: runs before the theme's own click handler opens its drawer
  window.addEventListener('click', function (e) {
    var t = e.target;
    if (!t || !t.closest) return;
    if (t.closest('.myst-top-nav-menu-button')) {
      e.preventDefault();
      e.stopImmediatePropagation();
      setOpen(!isOpen());
    } else if (isOpen() && (t.closest('.myst-top-nav a') || !t.closest('.myst-top-nav'))) {
      setOpen(false);
    }
  }, true);

  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && isOpen()) setOpen(false, true);
  });
  window.addEventListener('popstate', function () { setOpen(false); });
  // 3. Footer "<Page> ↑" links: the footer shows the link of the current page (html[data-zsh-page], see custom.css).
  //    The attribute is written at build time; it is also recomputed from the address so it survives hydration and
  //    client-side navigation. Clicking a link scrolls to the top of the CURRENT page (no navigation, no new page view).
  var PAGES = { research: 1, people: 1, publications: 1, teaching: 1, news: 1, 'join-us': 1 };
  function markPage() {
    var seg = location.pathname.replace(/index\.html$/, '').split('/').filter(Boolean)[0] || '';
    if (PAGES[seg]) root.setAttribute('data-zsh-page', seg);
  }
  markPage();
  window.addEventListener('popstate', markPage);
  ['pushState', 'replaceState'].forEach(function (k) {
    var o = history[k];
    history[k] = function () { var r = o.apply(this, arguments); markPage(); return r; };
  });
  window.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('.zsh-top a');
    if (!a || e.defaultPrevented || e.button) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    var calm = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, left: 0, behavior: calm ? 'auto' : 'smooth' });
  }, true);
  // 4. Publications navigation links (.zsh-jump / .zsh-journal): MyST renders in-page links as cross-reference
  //    hover cards that list publications. Stop the hover/focus events of these links before React's listeners (React hydrates
  //    the whole document, so the guard must sit on window, in the capture phase) see them, so no card opens. Clicks, CSS :hover, keyboard focus and touch are untouched.
  //    React derives "enter" from the pointerout/mouseout of the element being left (relatedTarget = the link), so
  //    those events are checked on both target and relatedTarget.
  var JUMP = ':is(.zsh-jump, .zsh-journal, .zsh-top) a[href^="#"]'; // also the footer "<Page> ↑" links (.zsh-top)
  function inJump(n) { return !!(n && n.closest && n.closest(JUMP)); }
  ['pointerover', 'pointerout', 'pointerenter', 'mouseover', 'mouseout', 'mouseenter', 'focusin'].forEach(function (type) {
    window.addEventListener(type, function (e) {
      if (inJump(e.target) || inJump(e.relatedTarget)) e.stopPropagation();
    }, true);
  });
})();
