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
})();
