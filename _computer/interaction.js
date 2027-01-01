import { build } from './engine.js';
import { makeTerminal } from './terminal.js';
import { makeRunner } from './runner.js';
import { printable } from './font.js';
import { makeSignal } from './tube.js';

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const isNight = () => document.documentElement.dataset.theme !== 'day';

// Keep large canvases affordable on integrated graphics.
function density(width, height) {
  return Math.min(devicePixelRatio, 2, Math.sqrt(4.2e6 / (width * height)));
}

// A click or tap leaves its target focused, and the next key press would then
// outline it. Let go after a pointer, and keep the outline for the Tab key.
const letGo = event => { if (event.detail) document.activeElement?.blur(); };

// Draws only when something changed and the canvas can be seen.
function loop(canvas, draw, onChange) {
  let frame = 0, last = 0, timer, visible = false, lost = false;
  const awake = () => visible && !lost && !document.hidden;
  function wake() {
    if (!frame && awake()) frame = requestAnimationFrame(now => {
      frame = 0;
      const step = Math.min(65, now - last);
      last = now;
      draw(step, now);
    });
  }
  function later(ms) {
    clearTimeout(timer);
    timer = setTimeout(wake, ms);
  }
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    onChange({ lost, visible });
    wake();
  }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault();
    lost = true;
    onChange({ lost, visible });
  });
  canvas.addEventListener('webglcontextrestored', () => {
    lost = false;
    onChange({ lost, visible });
    wake();
  });
  return { wake, later, awake };
}

export function mount(stage, { setCinema, motionPreference }) {
  const hero = stage.closest('.workstation');
  const canvas = stage.querySelector('canvas');
  const container = stage.querySelector('.computer');
  const dial = container.querySelector('.dial');
  const link = container.querySelector('.machine-link');
  const motion = stage.querySelector('.motion');
  const scene = build(canvas);

  const state = { angle: .49, tilt: 0, night: isNight() ? 1 : 0, zoom: 0, picture: { mode: 'off' } };
  let view = 28, aimX = 0, aimY = 0, progress = 0;
  let paused = reduced.matches, unavailable = false, blink = false, blinkAt = 0, hiccupAt = 0, on = false, active = false, dragging;
  let box = { x: 0, y: 0, width: 1, height: 1 }, port = { ...box };

  const signal = makeSignal(() => paused || reduced.matches);
  const terminal = makeTerminal(command => {
    if (command === 'DAY' || command === 'NIGHT') window.setTheme(command.toLowerCase());
    const demo = document.querySelector('#flow')?.hidden === false ? '#flow' : '#services';
    const destination = { APPS: '#work', WORK: '#services', DEMO: demo, CALL: '#contact' }[command];
    if (destination) setTimeout(() => { location.href = destination; }, 700);
  });

  const { wake, later, awake } = loop(canvas, draw, ({ lost }) => {
    hero.classList.toggle('ready', !lost);
    dial.hidden = lost;
    if (lost === unavailable) return;
    unavailable = lost;
    if (lost) link.removeAttribute('style');
    sync();
  });

  const entering = () => clamp((state.zoom - .2) / .62, 0, 1);

  function screenPicture(now, still) {
    if (state.zoom > .2) {
      const enter = entering();
      const text = '> OPEN WORK';
      return { mode: 'lines', rows: [text.slice(0, 2 + Math.round(clamp(enter * 2.4, 0, 1) * 9))], cursor: true };
    }
    const [picture, next] = terminal.view(now);
    if (next !== undefined) later(Math.max(0, next));
    if (picture) {
      // The set settles down once it has warmed up.
      if (!on && picture.mode === 'lines') { on = true; signal.kick('on', now); }
      return picture;
    }
    if (!still) {
      if (now >= blinkAt) {
        blink = !blink;
        blinkAt = now + (blink ? 130 : 3500 + Math.random() * 3200);
      }
      // Now and then the reception wobbles.
      if (now >= hiccupAt) {
        if (hiccupAt) signal.kick('tick', now);
        hiccupAt = now + 7000 + Math.random() * 8000;
      }
      later(Math.min(blinkAt, hiccupAt) - now);
    }
    return {
      mode: 'face', active, blink: blink && !still,
      x: still ? 0 : Math.round(aimX * 5) / 5,
      y: still ? 0 : Math.round(aimY * 5) / 5
    };
  }

  function draw(step, now) {
    const following = !paused && !dragging;
    const ease = 1 - Math.exp(-step / 92);
    const turn = following ? aimX * .11 : 0;
    const angle = clamp(view * Math.PI / 180 + turn, -.98, .98);
    const tilt = following ? aimY * .43 : 0;
    const night = isNight() ? 1 : 0;
    state.angle += (angle - state.angle) * (following ? ease : 1);
    state.tilt += (tilt - state.tilt) * (following ? ease : 1);
    state.zoom += (progress - state.zoom) * (1 - Math.exp(-step / 70));
    if (Math.abs(progress - state.zoom) < .0006) state.zoom = progress;
    state.night += (night - state.night) * (reduced.matches ? 1 : 1 - Math.exp(-step / 190));
    if (Math.abs(night - state.night) < .004) state.night = night;
    state.picture = screenPicture(now, paused);
    state.signal = signal.read(now);
    const enter = state.signal.enter = entering();
    if (enter) {
      // Static ripples past on the way through the glass. Scrolling drives it.
      state.signal.burst = Math.max(state.signal.burst, .55 * Math.sin(Math.PI * clamp(enter / .75, 0, 1)) ** 2);
      state.signal.seed = Math.floor(enter * 60) * .618 % 1;
    }

    const typing = scene.settle(1 - Math.exp(-step / 26));
    const [x, y] = scene.render(state, box, port);
    link.style.left = x + '%';
    link.style.top = y + '%';
    link.style.width = 30 * Math.cos(state.angle) + '%';
    stage.style.setProperty('--zoom', state.zoom.toFixed(4));
    // The introduction stays interactive for its entire fade.
    stage.classList.toggle('flying', state.zoom >= .2);

    const unsettled = Math.abs(state.angle - angle) + Math.abs(state.tilt - tilt) > .002 ||
      state.zoom !== progress || state.night !== night || typing || signal.busy;
    if (unsettled) wake();
  }

  function measure() {
    const outer = stage.getBoundingClientRect(), inner = container.getBoundingClientRect();
    if (!outer.width) return;
    box = { x: inner.left - outer.left, y: inner.top - outer.top, width: inner.width, height: inner.height };
    // A tall stage is pinned by its bottom edge, so that is the part to fill.
    const tall = Math.min(innerHeight, outer.height);
    port = { x: 0, y: outer.height - tall, width: outer.width, height: tall };
    hero.style.setProperty('--pin', Math.min(0, innerHeight - outer.height) + 'px');
    scene.resize(outer.width, outer.height, density(outer.width, outer.height));
    scroll();
    wake();
  }

  function scroll() {
    if (!hero.classList.contains('cinema')) {
      state.zoom = progress = 0;
      return;
    }
    const begin = Math.max(0, stage.offsetHeight - innerHeight) + hero.offsetTop;
    // The glass has gone dark by about .68, as the screen reaches the top.
    const arrive = hero.nextElementSibling.offsetTop - begin;
    progress = arrive > 0 ? clamp((scrollY - begin) / arrive * .68, 0, 1) : 0;
    wake();
  }

  function rotate(degrees) {
    if (view !== degrees) hero.classList.add('rotated');
    view = clamp(Math.round(degrees), -55, 55);
    dial.setAttribute('aria-valuenow', view);
    dial.setAttribute('aria-valuetext', view === 0 ? 'Front' : Math.abs(view) + ' degrees ' + (view < 0 ? 'left' : 'right'));
    wake();
  }

  // Dragging turns the computer. A tap without a drag presses a key.
  let dragged = false;
  container.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary) return;
    dragged = false;
    dragging = { pointer: event.pointerId, x: event.clientX, view };
  });
  container.addEventListener('pointermove', event => {
    if (!dragging || event.pointerId !== dragging.pointer) return;
    const delta = event.clientX - dragging.x;
    if (!dragged && Math.abs(delta) < 6) return;
    if (!dragged) {
      container.setPointerCapture(event.pointerId);
      container.classList.add('turning');
      dragged = true;
    }
    rotate(dragging.view + 160 * delta / container.clientWidth);
  });
  const release = () => {
    if (!dragging) return;
    dragging = null;
    container.classList.remove('turning');
    wake();
  };
  addEventListener('pointerup', release);
  addEventListener('pointercancel', release);
  link.addEventListener('click', event => { if (dragged && event.detail) event.preventDefault(); });
  link.addEventListener('dragstart', event => event.preventDefault());
  container.addEventListener('click', letGo);
  dial.addEventListener('click', event => {
    if (dragged) return;
    const bounds = canvas.getBoundingClientRect();
    const key = scene.keyAt(event.clientX - bounds.left, event.clientY - bounds.top);
    if (!key) return;
    press(key);
    setTimeout(() => lift(key), 130);
  });
  dial.addEventListener('keydown', event => {
    const turns = { ArrowRight: view + 8, ArrowUp: view + 8, ArrowLeft: view - 8, ArrowDown: view - 8, Home: -55, End: 55 };
    if (!Object.hasOwn(turns, event.key)) return;
    event.preventDefault();
    aimX = aimY = 0;
    rotate(turns[event.key]);
  });

  function press(key) {
    key.held = true;
    const now = performance.now();
    if (key.code === 'Enter') { if (terminal.writing) signal.kick('tick', now); terminal.enter(now); }
    else if (key.code === 'Backspace') terminal.erase(now);
    else if (key.code === 'Escape') terminal.clear();
    else if (key.code === 'Space') terminal.writing && terminal.type(' ', now);
    else if (key.label?.length === 1 && !'←↓→↑'.includes(key.label)) terminal.type(key.label, now);
    wake();
  }
  const lift = key => { key.held = false; wake(); };

  // The model's keyboard mirrors the visitor's. Nothing typed is stored or sent.
  addEventListener('keydown', event => {
    if (!awake() || state.zoom > .15 || event.ctrlKey || event.metaKey || event.altKey || event.isComposing) return;
    // Native controls own their keystrokes, even mid-command. Only listen
    // from the page background or the computer's rotation control.
    if (event.defaultPrevented || (event.target !== document.body && event.target !== dial)) return;
    const key = scene.keys.find(item => item.code === event.code);
    if (!key) return;
    const mine = terminal.writing && ['Enter', 'Space', 'Backspace'].includes(event.code);
    if (mine) event.preventDefault();
    else if (event.code === 'Enter' || event.code === 'Space') return;
    if (event.key === '?') { key.held = true; terminal.type('?', performance.now()); wake(); return; }
    press(key);
  });
  addEventListener('keyup', event => {
    const key = scene.keys.find(item => item.code === event.code);
    if (key) lift(key);
  });
  addEventListener('blur', () => scene.keys.forEach(lift));

  hero.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || paused || dragging || !awake()) return;
    const b = container.getBoundingClientRect();
    aimX = clamp((event.clientX - b.left - b.width * .53) / (b.width * .48), -1, 1);
    aimY = clamp((event.clientY - b.top - b.height * .38) / (b.height * .48), -1, 1);
    wake();
  }, { passive: true });
  hero.addEventListener('pointerleave', () => { aimX = aimY = 0; wake(); });
  for (const name of ['pointerenter', 'focus', 'pointerleave', 'blur']) {
    link.addEventListener(name, () => { active = link.matches(':hover,:focus-visible'); wake(); });
  }

  function sync() {
    setCinema(!unavailable && !paused && !reduced.matches);
    motion.hidden = unavailable;
    if (!unavailable) measure();
    hero.classList.toggle('paused', paused);
    motion.title = paused ? 'Play animation' : 'Pause animation';
    motion.setAttribute('aria-label', motion.title);
    blink = false;
    wake();
  }
  motion.addEventListener('click', () => {
    paused = !paused;
    if (paused) terminal.skip();
    sync();
  });
  // Use the page's original query for changes. Reading a query on every
  // animation frame can swallow its change event in Chromium.
  motionPreference.addEventListener('change', event => {
    paused = event.matches;
    if (paused) terminal.skip();
    sync();
  });
  addEventListener('themechange', () => { signal.kick('tick'); wake(); });
  addEventListener('scroll', scroll, { passive: true });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(container);
  document.fonts?.ready.then(measure);

  rotate(view);
  sync();
  state.zoom = progress;
  let seen = false;
  try { seen = sessionStorage.booted; sessionStorage.booted = 1; } catch {}
  if (paused || seen || progress > 0) terminal.skip();
  else terminal.boot(performance.now() + 250);
  draw(0, performance.now());
}

// The smaller computer beside the contact details. Its envelope opens when a
// visitor points at, or tabs to, the links that start a conversation.
export function mountMail(container) {
  const canvas = container.querySelector('canvas');
  const area = container.closest('[data-mail]');
  const triggers = area.querySelectorAll('.actions a');
  const scene = build(canvas);
  const state = { angle: -.52, tilt: 0, night: isNight() ? 1 : 0, picture: { mode: 'mail' } };
  const signal = makeSignal(() => reduced.matches);
  let aimX = 0, aimY = 0, open = 0, wanted = 0, box;

  const { wake } = loop(canvas, (step, now) => {
    const still = reduced.matches, ease = still ? 1 : 1 - Math.exp(-step / 110);
    const night = isNight() ? 1 : 0;
    const angle = -.52 + (still ? 0 : aimX * .16 + wanted * .1), tilt = still ? 0 : aimY * .4;
    state.angle += (angle - state.angle) * ease;
    state.tilt += (tilt - state.tilt) * ease;
    state.night += (night - state.night) * ease;
    if (Math.abs(night - state.night) < .004) state.night = night;
    open = still ? wanted : clamp(open + Math.sign(wanted - open) * step / 420, 0, 1);
    state.picture = { mode: 'mail', open: Math.round(open * 24) / 24 };
    state.signal = signal.read(now);
    scene.render(state, box, box);
    if (Math.abs(angle - state.angle) + Math.abs(tilt - state.tilt) > .002 || state.night !== night || open !== wanted || signal.busy) wake();
  }, ({ lost, visible }) => {
    container.classList.toggle('live', !lost);
    // The picture settles each time the computer scrolls into view.
    if (visible) signal.kick('on');
  });

  function measure() {
    const width = container.clientWidth, height = container.clientHeight;
    if (!width) return;
    box = { x: 0, y: 0, width, height };
    scene.resize(width, height, density(width, height));
    scene.render(state, box, box);
    wake();
  }
  for (const trigger of triggers) {
    for (const name of ['pointerenter', 'focus', 'pointerleave', 'blur']) {
      trigger.addEventListener(name, () => {
        const now = [...triggers].some(item => item.matches(':hover,:focus-visible')) ? 1 : 0;
        if (now > wanted) signal.kick('tick');
        wanted = now;
        wake();
      });
    }
  }
  area.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse') return;
    const b = container.getBoundingClientRect();
    aimX = clamp((event.clientX - b.left - b.width / 2) / b.width, -1, 1);
    aimY = clamp((event.clientY - b.top - b.height / 2) / b.height, -1, 1);
    wake();
  }, { passive: true });
  addEventListener('themechange', () => { signal.kick('tick'); wake(); });
  new ResizeObserver(measure).observe(container);
  measure();
}

// The computer on 404.html, where a lost page runs home across the screen.
// `onChange` hears about each start and finish.
export function mountLost(stage, { onChange }) {
  const canvas = stage.querySelector('canvas');
  const container = stage.querySelector('.computer');
  const pad = container.querySelector('.pad');
  const play = stage.querySelector('.play-game');
  const scene = build(canvas);
  const game = makeRunner();
  const space = scene.keys.find(key => key.code === 'Space');
  const touch = matchMedia('(pointer: coarse)');
  const state = { angle: .3, tilt: 0, night: isNight() ? 1 : 0, zoom: 0, picture: { mode: 'off' } };
  const signal = makeSignal(() => reduced.matches);
  let aimX = 0, aimY = 0, phase = game.phase, spaced = false, on = false, box;

  // First, the computer looks for the address that was asked for.
  let address = location.pathname;
  try { address = decodeURI(address); } catch {}
  address = [...address.toUpperCase()].map(letter => printable(letter) ? letter : '-').join('');
  if (address.length > 19) address = address.slice(0, 16) + '...';
  const search = ['> OPEN', address, '', 'LOOKING........', '', 'UH-OH. IT RAN!'];
  const shownAt = [260, 420, 800, 800, 1500, 1500], searched = 2700;
  let booted = reduced.matches ? -Infinity : performance.now() + 250;

  const { wake, later, awake } = loop(canvas, draw, ({ lost }) => {
    stage.classList.toggle('ready', !lost);
    pad.hidden = play.hidden = lost;
  });

  function screenPicture(now) {
    const age = now - booted;
    if (age < 0) { later(-age); return { mode: 'off' }; }
    if (age < 260) { later(0); return { mode: 'spark', at: Math.round(age / 20) / 13 }; }
    if (age < searched) {
      if (!on) { on = true; signal.kick('on', now); }
      later(60);
      return { mode: 'lines', rows: search.slice(0, shownAt.filter(at => age >= at).length), cursor: true };
    }
    return { ...game.view(), touch: touch.matches };
  }

  function draw(step, now) {
    game.advance(step / 1000);
    if (phase !== game.phase) {
      signal.kick(game.phase === 'caught' ? 'hit' : 'tick', now);
      phase = game.phase;
      stage.classList.add('close-up');
      stage.classList.toggle('playing', phase === 'run');
      onChange(phase, game);
    }
    const playing = phase !== 'ready', still = reduced.matches;
    const ease = still ? 1 : 1 - Math.exp(-step / 92);
    const night = isNight() ? 1 : 0;
    const angle = .3 + (still || playing ? 0 : aimX * .11), tilt = still || playing ? 0 : aimY * .43;
    const zoom = playing ? .36 : 0;
    state.angle += (angle - state.angle) * ease;
    state.tilt += (tilt - state.tilt) * ease;
    state.zoom += (zoom - state.zoom) * (still ? 1 : 1 - Math.exp(-step / 160));
    if (Math.abs(zoom - state.zoom) < .0006) state.zoom = zoom;
    state.night += (night - state.night) * (still ? 1 : 1 - Math.exp(-step / 190));
    if (Math.abs(night - state.night) < .004) state.night = night;
    state.picture = screenPicture(now);
    state.signal = signal.read(now);
    const typing = scene.settle(1 - Math.exp(-step / 26));
    scene.render(state, box, box);
    // Keep the clock going after a finish, for the walk home and the retry delay.
    if (phase === 'run' || (playing && game.sinceChange < 2.4) || typing || signal.busy || state.zoom !== zoom ||
        state.night !== night || Math.abs(state.angle - angle) + Math.abs(state.tilt - tilt) > .002) wake();
  }

  function press() {
    if (!awake()) return;
    booted = -Infinity;
    game.press();
    space.held = true;
    setTimeout(() => { space.held = false; wake(); }, 110);
    wake();
  }
  // Jump as soon as a finger lands. Starting waits for a full tap, so that a
  // swipe down the page doesn't set the game off.
  pad.addEventListener('pointerdown', event => {
    if (event.button === 0 && game.phase === 'run') press();
  });
  for (const button of [pad, play]) {
    button.addEventListener('click', event => {
      letGo(event);
      // The space bar was already handled when it went down.
      if (spaced || (event.detail && button === pad && game.phase === 'run')) return;
      press();
      if (button === play) container.scrollIntoView({ block: 'nearest' });
    });
  }
  addEventListener('keydown', event => {
    if (event.ctrlKey || event.metaKey || event.altKey || !awake()) return;
    if (![document.body, pad, play].includes(event.target)) return;
    if (event.code !== 'Space' && !(event.code === 'ArrowUp' && game.phase === 'run')) return;
    event.preventDefault();
    if (event.code === 'Space') spaced = true;
    if (!event.repeat) press();
  });
  addEventListener('keyup', () => setTimeout(() => { spaced = false; }));

  stage.addEventListener('pointermove', event => {
    if (event.pointerType !== 'mouse' || !awake()) return;
    const b = container.getBoundingClientRect();
    aimX = clamp((event.clientX - b.left - b.width * .53) / (b.width * .48), -1, 1);
    aimY = clamp((event.clientY - b.top - b.height * .38) / (b.height * .48), -1, 1);
    wake();
  }, { passive: true });
  stage.addEventListener('pointerleave', () => { aimX = aimY = 0; wake(); });

  function measure() {
    const outer = stage.getBoundingClientRect(), inner = container.getBoundingClientRect();
    if (!outer.width) return;
    box = { x: inner.left - outer.left, y: inner.top - outer.top, width: inner.width, height: inner.height };
    scene.resize(outer.width, outer.height, density(outer.width, outer.height));
    scene.render(state, box, box);
    wake();
  }
  addEventListener('themechange', () => { signal.kick('tick'); wake(); });
  addEventListener('resize', measure);
  new ResizeObserver(measure).observe(container);
  document.fonts?.ready.then(measure);
  measure();
}
