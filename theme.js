// Runs before the first paint. Follows the system's light or dark setting
// until a visitor picks one, then remembers that choice on their device.
(() => {
  const root = document.documentElement;
  const light = matchMedia('(prefers-color-scheme: light)');
  const saved = () => { try { return localStorage.theme; } catch {} };
  function apply(theme) {
    root.dataset.theme = theme;
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'day' ? '#bfe0f2' : '#0b0b20');
    dispatchEvent(new Event('themechange'));
  }
  const pick = () => /^(day|night)$/.test(saved()) ? saved() : light.matches ? 'day' : 'night';
  window.setTheme = (theme, from) => {
    if (theme === root.dataset.theme) return;
    try { localStorage.theme = theme; } catch {}
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!document.startViewTransition || still) return apply(theme);
    // The new theme spreads out from the switch.
    const box = from?.getBoundingClientRect();
    const x = box ? box.left + box.width / 2 : innerWidth / 2, y = box ? box.top + box.height / 2 : 0;
    root.classList.add('theme-changing');
    const change = document.startViewTransition(() => apply(theme));
    change.ready.then(() => root.animate(
      { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))}px at ${x}px ${y}px)`] },
      { duration: 620, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }
    )).catch(() => {});
    change.finished.finally(() => root.classList.remove('theme-changing'));
  };
  light.addEventListener('change', () => apply(pick()));
  addEventListener('storage', event => { if (event.key === 'theme') apply(pick()); });
  addEventListener('DOMContentLoaded', () => apply(pick()));
  addEventListener('load', () => setTimeout(() => root.classList.add('smooth'), 200));
  root.dataset.theme = pick();
})();
