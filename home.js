(() => {
  const clock = document.querySelector('#local-time');
  const pacific = new Intl.DateTimeFormat('en-US', {
    hour: 'numeric', minute: '2-digit', timeZone: 'America/Los_Angeles'
  });
  function localTime() {
    clock.textContent = pacific.format(new Date()) + ' PT';
    setTimeout(localTime, 60000 - Date.now() % 60000);
  }
  localTime();

  const hero = document.querySelector('.workstation');
  const stage = hero.querySelector('.stage');
  const canvas = stage.querySelector('canvas');
  // Keep the poster and its link on devices without WebGL 2.
  if (!window.ResizeObserver || !window.IntersectionObserver || navigator.connection?.saveData ||
      !canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' })) return;

  // Reserve the scroll distance before the model loads. The pause control,
  // motion preference and WebGL fallback all use the same layout switch.
  const screenPanel = hero.nextElementSibling;
  const heading = screenPanel.querySelector('#consulting-title');
  function reveal() {
    if (!hero.classList.contains('cinema')) return;
    const show = Math.max(0, Math.min(1, -screenPanel.getBoundingClientRect().top / (innerHeight * .15)));
    screenPanel.style.setProperty('--show', show.toFixed(3));
    screenPanel.classList.toggle('waiting', show < .5);
  }
  function setCinema(enabled) {
    if (hero.classList.contains('cinema') === enabled) return;
    // Preserve the reader's position if motion changes below the intro.
    const before = heading.getBoundingClientRect().top;
    const reading = scrollY > 0 && before < innerHeight;
    hero.classList.toggle('cinema', enabled);
    if (!enabled) {
      screenPanel.style.removeProperty('--show');
      screenPanel.classList.remove('waiting');
      stage.classList.remove('flying');
      stage.style.removeProperty('--zoom');
    }
    if (reading) {
      window.scrollBy({ top: heading.getBoundingClientRect().top - before, behavior: 'instant' });
    }
    reveal();
  }
  const motionPreference = matchMedia('(prefers-reduced-motion: reduce)');
  setCinema(!motionPreference.matches);
  addEventListener('scroll', reveal, { passive: true });
  addEventListener('resize', reveal);
  screenPanel.addEventListener('focusin', () => {
    if (screenPanel.classList.contains('waiting')) screenPanel.scrollIntoView({ behavior: 'instant' });
  });
  import('/assets/computer.js')
    .then(({ mount }) => mount(stage, { setCinema, motionPreference }))
    .catch(() => {
      hero.classList.remove('ready');
      setCinema(false);
    });
})();
