// Swaps the contact picture for the live computer once it is nearly in view.
(() => {
  const picture = document.querySelector('.mail');
  if (!window.WebGL2RenderingContext || !window.IntersectionObserver || navigator.connection?.saveData) return;
  const watcher = new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) return;
    watcher.disconnect();
    import('/assets/computer.js')
      .then(({ mountMail }) => mountMail(picture))
      .catch(() => picture.classList.remove('live'));
  }, { rootMargin: '300px' });
  watcher.observe(picture);
})();
