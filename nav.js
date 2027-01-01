(() => {
  const menu = document.querySelector('.menu');
  const nav = document.querySelector('.main-nav');
  const mobile = matchMedia('(max-width: 700px)');
  const header = menu.closest('header');

  function toggle(open) {
    menu.setAttribute('aria-expanded', String(open));
    nav.classList.toggle('is-open', open);
  }

  function layout() {
    toggle(false);
    menu.hidden = !mobile.matches;
    // Keep the navigation next in the tab order when the menu is open.
    if (mobile.matches) menu.after(nav);
    else header.querySelector('.brand').after(nav);
  }

  menu.addEventListener('click', () => toggle(!nav.classList.contains('is-open')));
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && nav.classList.contains('is-open')) {
      toggle(false);
      menu.focus();
    }
  });
  document.addEventListener('click', event => {
    if (!menu.contains(event.target)) toggle(false);
  });
  header.addEventListener('focusout', event => {
    if (event.relatedTarget && !header.contains(event.relatedTarget)) toggle(false);
  });
  mobile.addEventListener('change', layout);
  layout();
  header.classList.add('menu-enabled');

  // Light and dark mode. Added here because it does nothing without JavaScript.
  const theme = document.createElement('button');
  theme.type = 'button';
  theme.className = 'theme';
  theme.setAttribute('role', 'switch');
  theme.setAttribute('aria-label', 'Dark mode');
  theme.innerHTML = `<span aria-hidden="true">
    <svg class="sun" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="currentColor" d="M7 0h2v2H7zm0 14h2v2H7zM0 7h2v2H0zm14 0h2v2h-2zM2 2h2v2H2zm10 0h2v2h-2zM2 12h2v2H2zm10 0h2v2h-2zM6 4h4v1h1v1h1v4h-1v1h-1v1H6v-1H5v-1H4V6h1V5h1z"/></svg>
    <svg class="moon" viewBox="0 0 16 16" shape-rendering="crispEdges"><path fill="currentColor" d="M6 1h3v1H8v2H7v4h1v2h2v1h4v-1h1v2h-1v2h-2v1H6v-1H4v-1H3v-2H2V6h1V4h1V2h2zm6 1h1v1h1v1h-1v1h-1V4h-1V3h1z"/></svg>
  </span>`;
  const describe = () => theme.setAttribute('aria-checked', document.documentElement.dataset.theme !== 'day');
  theme.addEventListener('click', () => {
    window.setTheme(document.documentElement.dataset.theme === 'day' ? 'night' : 'day', theme);
  });
  addEventListener('themechange', describe);
  describe();
  header.querySelector('.chat').before(theme);
})();
