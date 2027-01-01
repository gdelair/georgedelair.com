// The four mini demos. They are small stand-ins for the released apps, and
// everything happens in this page. No sound plays until a visitor turns it on.
const screen = document.querySelector('#work');
const shell = screen.querySelector('.window');
const view = shell.querySelector('.window-view');
const title = shell.querySelector('#demo-name');
const status = shell.querySelector('[role=status]');
const bar = screen.querySelector('.bar');
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
const tints = ['#ff8568', '#ffba6b', '#ffe891', '#7becbf', '#8ad8ff', '#b69aff'];
const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const say = text => { status.textContent = text; };

function make(html) {
  const holder = document.createElement('template');
  holder.innerHTML = html.trim();
  return holder.content.firstElementChild;
}
const keyboardClick = event => event.detail === 0;

/* Sound */
const sound = (() => {
  const button = bar.querySelector('.bar-sound');
  let context, out, on = false, last = 0;
  button.addEventListener('click', () => {
    on = !on;
    button.setAttribute('aria-checked', on);
    if (!on) return;
    if (!context) {
      context = new AudioContext();
      out = context.createGain();
      out.gain.value = .3;
      const echo = context.createDelay(), back = context.createGain();
      echo.delayTime.value = .23;
      back.gain.value = .26;
      out.connect(context.destination);
      out.connect(echo).connect(back).connect(echo);
      back.connect(context.destination);
    }
    context.resume();
    play(660, .25, .5);
  });
  function play(pitch, length = .5, volume = .5, shape = 'sine', wait = 0) {
    if (!on || !context) return;
    const at = context.currentTime + wait;
    const voice = context.createOscillator(), level = context.createGain();
    voice.type = shape;
    voice.frequency.value = pitch;
    level.gain.setValueAtTime(0, at);
    level.gain.linearRampToValueAtTime(volume, at + .006);
    level.gain.exponentialRampToValueAtTime(.0008, at + length);
    voice.connect(level).connect(out);
    voice.start(at);
    voice.stop(at + length + .02);
  }
  return {
    play,
    tick(pitch = 1500) {
      const now = performance.now();
      if (now - last < 18) return;
      last = now;
      play(pitch, .035, .35, 'triangle');
      if (on) navigator.vibrate?.(6);
    }
  };
})();

/* PomBar: the countdown also runs in the bar above, whichever demo is open. */
function pomBar() {
  const el = make(`<div class="demo pom">
    <div class="demo-main">
      <svg class="tomato" aria-hidden="true" viewBox="0 0 24 24"><use href="#studio-pom"/></svg>
      <div role="timer" class="unseen"></div>
      <svg class="digits" viewBox="0 0 27 7" aria-hidden="true"><path fill="currentColor"/></svg>
      <div class="choices" role="group" aria-label="Session length">
        ${[15, 25, 50].map(n => `<button type="button" data-minutes="${n}">${n} min</button>`).join('')}
      </div>
    </div>
    <div class="demo-foot"><p></p><button type="button" class="key">Skip to the end</button><button type="button" class="key main">Start</button></div>
  </div>`);
  const [skip, start] = el.querySelectorAll('.key');
  const hint = el.querySelector('p'), spoken = el.querySelector('[role=timer]');
  const tomato = el.querySelector('.tomato'), path = el.querySelector('.digits path');
  const inBar = bar.querySelector('.bar-timer');
  // Five pixels wide and seven tall. Each number is one row of a digit.
  const glyphs = [
    [14,17,19,21,25,17,14], [4,12,4,4,4,4,14], [14,17,1,2,4,8,31],
    [31,2,4,2,1,17,14], [2,6,10,18,31,2,2], [31,16,30,1,1,17,14],
    [14,16,16,30,17,17,14], [31,1,2,4,8,8,8], [14,17,17,14,17,17,14], [14,17,17,15,1,1,14]
  ];
  let minutes = 25, left = minutes * 6e4, end = 0, tick, bob;

  function draw() {
    const seconds = Math.ceil(left / 1000);
    const time = [Math.floor(seconds / 60), seconds % 60].map(n => String(n).padStart(2, '0')).join(':');
    let d = 'M13 1h1v1h-1ZM13 5h1v1h-1Z';
    [...time].forEach((digit, i) => {
      if (digit === ':') return;
      glyphs[digit].forEach((row, y) => {
        for (let x = 0; x < 5; x++) if (row & (16 >> x)) d += `M${[0, 6, 0, 16, 22][i] + x} ${y}h1v1h-1Z`;
      });
    });
    path.setAttribute('d', d);
    spoken.textContent = inBar.lastElementChild.textContent = time;
    inBar.classList.toggle('running', end > 0);
    start.textContent = end ? 'Pause' : left === minutes * 6e4 ? 'Start' : left ? 'Resume' : 'Again';
    skip.hidden = !end || left < 5000;
    hint.textContent = end ? 'It’s counting in the bar at the top, too.' : left ? 'A countdown, and nothing else.' : 'Nice work. Time for a break.';
    for (const button of el.querySelectorAll('[data-minutes]')) button.setAttribute('aria-pressed', +button.dataset.minutes === minutes);
  }
  function celebrate() {
    say('Focus session finished.');
    [523, 659, 784, 1047].forEach((pitch, i) => sound.play(pitch, .6, .5, 'triangle', i * .12));
    if (reduced.matches || !el.isConnected) return;
    tomato.animate([{}, { transform: 'translateY(-22%) rotate(-8deg)' }, {}, { transform: 'translateY(-12%) rotate(8deg)' }, {}], { duration: 900, easing: 'ease-out' });
    for (let i = 0; i < 26; i++) {
      const spark = make('<i class="spark"></i>');
      spark.style.background = tints[i % 6];
      el.append(spark);
      const turn = Math.random() * 6.28, far = 90 + Math.random() * 170;
      spark.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${Math.cos(turn) * far}px,${Math.sin(turn) * far * .7}px)`, opacity: 1, offset: .6 }, { transform: `translate(${Math.cos(turn) * far * 1.1}px,${Math.sin(turn) * far * .7 + 70}px)`, opacity: 0 }],
        { duration: 1100 + Math.random() * 500, easing: 'cubic-bezier(.1,.7,.4,1)' }).onfinish = () => spark.remove();
    }
  }
  function run() {
    clearTimeout(tick);
    if (end) {
      left = Math.max(0, end - performance.now());
      if (left) tick = setTimeout(run, left % 1000 + 20);
      else { end = 0; bob?.cancel(); celebrate(); }
    }
    draw();
  }
  function set(ms) { clearTimeout(tick); bob?.cancel(); end = 0; left = ms; draw(); }
  start.addEventListener('click', () => {
    if (end) { set(Math.max(0, end - performance.now())); say('Paused.'); return; }
    if (!left) left = minutes * 6e4;
    end = performance.now() + left;
    if (!reduced.matches) bob = tomato.animate([{}, { transform: 'translateY(-5%) rotate(-3deg)' }, {}], { duration: 1000, iterations: 3, easing: 'ease-in-out' });
    sound.play(440, .2);
    say('Timer started.');
    run();
  });
  skip.addEventListener('click', () => { end = performance.now() + 4000; run(); start.focus({ preventScroll: true }); });
  for (const button of el.querySelectorAll('[data-minutes]')) button.addEventListener('click', () => {
    minutes = +button.dataset.minutes;
    set(minutes * 6e4);
  });
  inBar.addEventListener('click', () => { select(0); shell.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' }); });
  draw();
  return { el };
}

/* SenseSoothe: three of the app's fidgets */
function senseSoothe() {
  const pegs = Array.from({ length: 12 }, (_, i) => {
    const a = i * Math.PI / 6, b = a + Math.PI / 6, p = (r, t) => (100 + r * Math.cos(t)).toFixed(2) + ' ' + (100 + r * Math.sin(t)).toFixed(2);
    return `<path fill="${tints[i % 6]}" d="M${p(88, a)}A88 88 0 0 1 ${p(88, b)}L${p(38, b)}A38 38 0 0 0 ${p(38, a)}Z"/><circle fill="#fff7e9" cx="${100 + 78 * Math.cos(a)}" cy="${100 + 78 * Math.sin(a)}" r="3.4"/>`;
  }).join('');
  const el = make(`<div class="demo sense">
    <div class="demo-main">
      <div class="choices" role="group" aria-label="Fidget">${['Wheel', 'Pop grid', 'Switches'].map(n => `<button type="button">${n}</button>`).join('')}</div>
      <svg class="wheel" viewBox="0 0 200 200" role="slider" tabindex="0" aria-label="Spinning wheel" aria-valuemin="0" aria-valuemax="359" aria-valuenow="0">
        <circle cx="100" cy="100" r="96" fill="#2c2649"/><g>${pegs}<circle cx="100" cy="100" r="34" fill="#f1ecff"/><path fill="#6a58ab" d="M97 74h6v16h-6z"/></g>
      </svg>
      <div class="bubbles" role="group" aria-label="Pop grid">${Array.from({ length: 30 }, (_, i) => `<button type="button" aria-pressed="false" aria-label="Bubble ${i + 1}" style="--tint:${tints[i % 6]}"></button>`).join('')}</div>
      <div class="switches" role="group" aria-label="Switches"><div>${Array.from({ length: 8 }, (_, i) => `<button type="button" role="switch" aria-checked="${i % 3 === 0}" aria-label="Switch ${i + 1}" style="--tint:${tints[i % 6]}"></button>`).join('')}</div><input type="range" min="0" max="24" value="8" aria-label="Slider"></div>
    </div>
    <div class="demo-foot"><p></p><button type="button" class="key main"></button></div>
  </div>`);
  const tabs = [...el.querySelectorAll('.choices button')];
  const wheel = el.querySelector('.wheel'), rotor = wheel.querySelector('g');
  const bubbles = [...el.querySelectorAll('.bubbles button')], switches = [...el.querySelectorAll('.switches button')];
  const parts = [wheel, el.querySelector('.bubbles'), el.querySelector('.switches')];
  const hint = el.querySelector('p'), action = el.querySelector('.key');
  const words = [['Flick it and let it go.', 'Spin'], ['Pop them all.', 'Reset'], ['Click. Click. Click.', 'Flip them all']];
  let tab = 0, angle = 0, speed = 0, frame = 0, held, last;

  function show(i) {
    tab = i;
    tabs.forEach((button, n) => button.setAttribute('aria-pressed', n === i));
    // SVG elements have no hidden property, so set the attribute on each.
    parts.forEach((part, n) => part.toggleAttribute('hidden', n !== i));
    [hint.textContent, action.textContent] = words[i];
  }
  function turn(by) {
    const before = Math.floor(angle / 30);
    angle += by;
    if (Math.floor(angle / 30) !== before) sound.tick(900 + Math.min(1200, Math.abs(speed) * 1500));
    rotor.setAttribute('transform', `rotate(${angle} 100 100)`);
    wheel.setAttribute('aria-valuenow', Math.round((angle % 360 + 360) % 360) % 360);
  }
  function spin() {
    cancelAnimationFrame(frame);
    last = performance.now();
    frame = requestAnimationFrame(function step(now) {
      const dt = Math.min(50, now - last);
      last = now;
      turn(speed * dt);
      speed *= .9988 ** dt;
      if (Math.abs(speed) > .004 && !held && el.isConnected) frame = requestAnimationFrame(step);
    });
  }
  const bearing = event => {
    const box = wheel.getBoundingClientRect();
    return Math.atan2(event.clientY - box.top - box.height / 2, event.clientX - box.left - box.width / 2) * 180 / Math.PI;
  };
  wheel.addEventListener('pointerdown', event => {
    if (event.button) return;
    wheel.setPointerCapture(event.pointerId);
    held = { at: bearing(event), time: event.timeStamp };
    speed = 0;
  });
  wheel.addEventListener('pointermove', event => {
    if (!held) return;
    const at = bearing(event), delta = ((at - held.at + 540) % 360) - 180, dt = Math.max(1, event.timeStamp - held.time);
    speed = speed * .6 + clamp(delta / dt, -2.4, 2.4) * .4;
    held = { at, time: event.timeStamp };
    turn(delta);
  });
  wheel.addEventListener('lostpointercapture', event => {
    if (held && event.timeStamp - held.time > 90) speed = 0;
    held = null;
    if (!reduced.matches) spin();
  });
  wheel.addEventListener('keydown', event => {
    const by = { ArrowRight: 30, ArrowUp: 30, ArrowLeft: -30, ArrowDown: -30 }[event.key];
    if (!by) return;
    event.preventDefault();
    turn(by);
  });
  bubbles.forEach((button, i) => button.addEventListener('click', () => {
    const popped = button.getAttribute('aria-pressed') !== 'true';
    button.setAttribute('aria-pressed', popped);
    sound.play(popped ? 300 + (i % 6) * 60 : 240, .09, .6);
    if (!popped) hint.textContent = words[1][0];
    if (bubbles.every(item => item.getAttribute('aria-pressed') === 'true')) {
      hint.textContent = 'All popped. Go again?';
      [523, 659, 784].forEach((pitch, n) => sound.play(pitch, .4, .4, 'triangle', n * .09));
    }
  }));
  const flip = button => button.setAttribute('aria-checked', button.getAttribute('aria-checked') !== 'true');
  switches.forEach(button => button.addEventListener('click', () => { flip(button); sound.tick(button.getAttribute('aria-checked') === 'true' ? 1300 : 800); }));
  el.querySelector('input').addEventListener('input', event => sound.tick(500 + event.target.value * 50));
  action.addEventListener('click', () => {
    if (tab === 0) {
      speed = 1.1 + Math.random() * .8;
      if (reduced.matches) turn(30); else spin();
    } else if (tab === 1) {
      bubbles.forEach(button => button.setAttribute('aria-pressed', false));
      hint.textContent = words[1][0];
    } else switches.forEach((button, i) => setTimeout(() => { flip(button); sound.tick(900 + i * 60); }, reduced.matches ? 0 : i * 45));
  });
  tabs.forEach((button, i) => button.addEventListener('click', () => show(i)));
  show(0);
  return { el, leave() { cancelAnimationFrame(frame); speed = 0; } };
}

/* node playground: springs, repellers, black holes and notes */
function nodePlayground() {
  const el = make(`<div class="demo nodes">
    <div class="demo-main">
      <canvas role="img" aria-label="A web of glowing nodes joined by springs"></canvas>
      <div class="choices" role="group" aria-label="What a tap adds">${['Node', 'Repeller', 'Black hole'].map(n => `<button type="button">${n}</button>`).join('')}</div>
    </div>
    <div class="demo-foot"><p>Tap to add, drag to fling, double-tap for a shockwave.</p><button type="button" class="key">Clear</button><button type="button" class="key">Add one</button><button type="button" class="key main">Shockwave</button></div>
  </div>`);
  const canvas = el.querySelector('canvas'), c = canvas.getContext('2d');
  const tabs = [...el.querySelectorAll('.choices button')];
  const [clear, add, boom] = el.querySelectorAll('.key');
  const scale = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24].map(n => 220 * 2 ** (n / 12));
  let w = 0, h = 0, kind = 0, nodes = [], rings = [], links = [], held, frame = 0, last = 0, tapped = { time: 0 }, still = 0;

  function place(x, y, type = 0) {
    if (nodes.length >= 46) nodes.splice(nodes.findIndex(n => n !== held), 1);
    const node = { x, y, vx: 0, vy: 0, type, r: [7, 11, 13][type], color: type === 1 ? '#ff8568' : tints[Math.floor(Math.random() * 6)], rest: 0, full: 0, pop: 1 };
    nodes.push(node);
    return node;
  }
  function seed() {
    nodes = [];
    [[.16, .62], [.3, .42], [.33, .74], [.47, .56], [.58, .36], [.64, .7], [.78, .5], [.86, .74]].forEach(([x, y]) => place(x * w, y * h));
  }
  function note(node, force) {
    const now = performance.now();
    if (now - node.rest < 260) return;
    node.rest = now;
    const step = clamp(Math.floor((1 - node.y / h) * scale.length), 0, scale.length - 1);
    sound.play(scale[step], .9, clamp(force * .13, .06, .42));
    rings.push({ x: node.x, y: node.y, r: node.r, max: node.r + 24, color: node.color });
  }
  function wave(x, y) {
    rings.push({ x, y, r: 4, max: 240, color: '#fff1d8', wide: 3 });
    for (const n of nodes) {
      const dx = n.x - x, dy = n.y - y, d = Math.hypot(dx, dy) || 1, push = 15 * Math.max(0, 1 - d / 330);
      n.vx += dx / d * push;
      n.vy += dy / d * push;
    }
    sound.play(82, .8, .8);
    sound.play(123, .5, .4, 'triangle');
    wake();
  }
  function step(dt) {
    links = [];
    for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) {
      const a = nodes[i], b = nodes[j], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
      let pull = 0;
      if (!a.type && !b.type) {
        if (d < 150) { links.push([a, b, 1 - d / 150]); pull = (d - 92) * .0011; }
        if (d < a.r + b.r + 3) { note(a, Math.hypot(a.vx - b.vx, a.vy - b.vy)); pull = -.3; }
      } else {
        const force = Math.min(.55, 1500 / (d * d + 900));
        pull = a.type === 1 || b.type === 1 ? -force * .8 : force;
        const hole = a.type === 2 ? a : b.type === 2 ? b : null, prey = hole === a ? b : a;
        if (hole && prey.type !== 2 && d < 150) {
          const side = hole === a ? 1 : -1;
          prey.vx += -dy / d * .05 * side * dt;
          prey.vy += dx / d * .05 * side * dt;
          if (d < hole.r + 2 && prey !== held) { prey.gone = true; hole.full++; sound.play(70 + hole.full * 12, .5, .5); }
        }
      }
      const fx = dx / d * pull * dt, fy = dy / d * pull * dt;
      if (a !== held && a.type !== 2) { a.vx += fx; a.vy += fy; }
      if (b !== held && b.type !== 2) { b.vx -= fx; b.vy -= fy; }
    }
    // A full black hole bursts and gives back what it swallowed.
    for (const hole of nodes.filter(n => n.full >= 6)) {
      hole.gone = true;
      for (let i = 0; i < 6; i++) place(hole.x + Math.cos(i) * 20, hole.y + Math.sin(i) * 20);
      wave(hole.x, hole.y);
    }
    nodes = nodes.filter(n => !n.gone);
    let energy = 0;
    for (const n of nodes) {
      n.pop = Math.max(0, n.pop - .06 * dt);
      if (n === held) continue;
      const drag = .985 ** dt;
      n.vx = clamp(n.vx * drag, -16, 16);
      n.vy = clamp(n.vy * drag, -16, 16);
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      const hit = Math.max(n.x < n.r || n.x > w - n.r ? Math.abs(n.vx) : 0, n.y < n.r || n.y > h - n.r ? Math.abs(n.vy) : 0);
      if (n.x < n.r || n.x > w - n.r) n.vx *= -.82;
      if (n.y < n.r || n.y > h - n.r) n.vy *= -.82;
      n.x = clamp(n.x, n.r, w - n.r);
      n.y = clamp(n.y, n.r, h - n.r);
      if (hit > .5) note(n, hit);
      energy += Math.abs(n.vx) + Math.abs(n.vy);
    }
    rings = rings.filter(ring => (ring.r += (ring.max - ring.r) * .09 * dt + .3) < ring.max);
    return energy;
  }
  function draw(now) {
    c.clearRect(0, 0, w, h);
    c.lineWidth = 1.6;
    for (const [a, b, near] of links) {
      c.strokeStyle = '#8fd0ff';
      c.globalAlpha = .15 + near * .75;
      c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    }
    for (const ring of rings) {
      c.globalAlpha = Math.max(0, 1 - ring.r / ring.max);
      c.strokeStyle = ring.color;
      c.lineWidth = ring.wide || 2;
      c.beginPath(); c.arc(ring.x, ring.y, ring.r, 0, 7); c.stroke();
    }
    c.globalAlpha = 1;
    for (const n of nodes) {
      const r = n.r + n.pop * 7 + n.full * 2;
      const halo = c.createRadialGradient(n.x, n.y, r * .5, n.x, n.y, r * 3);
      halo.addColorStop(0, (n.type === 2 ? '#a06bff' : n.color) + '88');
      halo.addColorStop(1, n.color + '00');
      c.fillStyle = halo;
      c.beginPath(); c.arc(n.x, n.y, r * 3, 0, 7); c.fill();
      c.fillStyle = n.type === 2 ? '#05030d' : n.color;
      c.beginPath(); c.arc(n.x, n.y, r, 0, 7); c.fill();
      c.strokeStyle = n.type === 2 ? '#c6a5ff' : '#fff6e8';
      c.lineWidth = n.type ? 2.5 : 1.5;
      if (n.type === 1) c.setLineDash([5, 4]);
      if (n.type === 2) { c.beginPath(); c.ellipse(n.x, n.y, r * 1.6, r * .55, reduced.matches ? .4 : now / 900, 0, 7); c.stroke(); }
      else { c.beginPath(); c.arc(n.x, n.y, r + (n.type ? 4 : 0), 0, 7); c.stroke(); }
      c.setLineDash([]);
    }
  }
  function run(now) {
    frame = 0;
    if (!el.isConnected || document.hidden || !onScreen) return;
    const energy = step(Math.min(2.2, (now - last) / 16.67));
    last = now;
    draw(now);
    still = energy > .12 || rings.length || held || nodes.some(n => n.pop || (n.type === 2 && !reduced.matches)) ? 0 : still + 1;
    if (still < 30) frame = requestAnimationFrame(run);
  }
  let onScreen = false;
  function wake() {
    still = 0;
    if (!frame) { last = performance.now(); frame = requestAnimationFrame(run); }
  }
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; if (onScreen) wake(); }).observe(canvas);
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(() => {
    const nw = canvas.clientWidth, nh = canvas.clientHeight;
    if (!nw) return;
    const density = Math.min(2, devicePixelRatio);
    canvas.width = nw * density;
    canvas.height = nh * density;
    c.setTransform(density, 0, 0, density, 0, 0);
    const first = !w;
    for (const n of nodes) { n.x *= nw / w; n.y *= nh / h; }
    w = nw;
    h = nh;
    if (first) seed();
    wake();
  }).observe(canvas);

  const spot = event => { const box = canvas.getBoundingClientRect(); return [event.clientX - box.left, event.clientY - box.top]; };
  canvas.addEventListener('pointerdown', event => {
    if (event.button || held) return;
    const [x, y] = spot(event);
    const double = event.timeStamp - tapped.time < 320 && Math.hypot(x - tapped.x, y - tapped.y) < 26;
    tapped = { time: double ? 0 : event.timeStamp, x, y };
    if (double) return wave(x, y);
    canvas.setPointerCapture(event.pointerId);
    held = nodes.findLast(n => Math.hypot(n.x - x, n.y - y) < n.r + 13);
    if (!held) { held = place(x, y, kind); note(held, 2.4); }
    held.vx = held.vy = 0;
    held.time = event.timeStamp;
    wake();
  });
  canvas.addEventListener('pointermove', event => {
    if (!held) return;
    const [x, y] = spot(event), dt = Math.max(4, event.timeStamp - held.time) / 16.67;
    held.vx = held.vx * .5 + (x - held.x) / dt * .5;
    held.vy = held.vy * .5 + (y - held.y) / dt * .5;
    held.x = clamp(x, held.r, w - held.r);
    held.y = clamp(y, held.r, h - held.r);
    held.time = event.timeStamp;
  });
  canvas.addEventListener('lostpointercapture', event => {
    if (held && event.timeStamp - held.time > 90) held.vx = held.vy = 0;
    held = null;
    wake();
  });
  const choose = i => { kind = i; tabs.forEach((button, n) => button.setAttribute('aria-pressed', n === i)); };
  tabs.forEach((button, i) => button.addEventListener('click', () => choose(i)));
  clear.addEventListener('click', () => { nodes = []; links = []; say('Cleared.'); wake(); });
  add.addEventListener('click', () => {
    note(place(w * (.2 + Math.random() * .6), h * (.3 + Math.random() * .5), kind), 2.4);
    say(tabs[kind].textContent + ' added.');
    wake();
  });
  boom.addEventListener('click', () => wave(w * (.35 + Math.random() * .3), h * (.4 + Math.random() * .25)));
  choose(0);
  return { el, enter: wake };
}

/* FileAtom: reads a photo's details here, in the browser */
function fileAtom() {
  const el = make(`<div class="demo atom">
    <div class="demo-main">
      <label class="drop"><svg aria-hidden="true" viewBox="0 0 24 24"><use href="#studio-file"/></svg>
        <strong>Drop in one of your photos</strong><span>See what it says about you. It’s read right here in your browser and never uploaded.</span>
        <input class="unseen" type="file" accept="image/*,.heic,.heif"></label>
      <div class="report" hidden><figure></figure><div tabindex="0" role="region" aria-label="File details"></div></div>
    </div>
    <div class="demo-foot"><p></p><button type="button" class="key">Try a sample</button><button type="button" class="key main">Choose a photo</button></div>
  </div>`);
  const drop = el.querySelector('.drop'), input = el.querySelector('input'), report = el.querySelector('.report');
  const [figure, details] = report.children, hint = el.querySelector('p');
  const [sample, choose] = el.querySelectorAll('.key');
  const sunset = `<svg viewBox="0 0 180 120" aria-hidden="true"><path fill="#ed8262" d="M0 0h180v120H0Z"/><path fill="#ffb86e" d="M0 53h180v48H0Z"/><circle fill="#ffedac" cx="120" cy="52" r="23"/><path fill="#9f507a" d="m0 76 51-42 54 47 49-29 26 19v49H0Z"/><path fill="#482e63" d="m0 68 26-10 47 30 62-15 45 8v39H0Z"/><path fill="#231c44" d="m0 82 69 22 51-7 60-23v46H0Z"/></svg>`;
  let url, job = 0;

  function show(name, picture, rows, info) {
    drop.hidden = true;
    report.hidden = false;
    figure.replaceChildren(...[picture, Object.assign(document.createElement('figcaption'), { textContent: name })].filter(Boolean));
    const verdict = document.createElement('p');
    verdict.className = 'verdict' + (info.place || info.partial ? ' warn' : '');
    verdict.textContent = locationSummary(info);
    const list = document.createElement('dl');
    for (const [term, value] of rows) {
      if (!value) continue;
      const row = document.createElement('div');
      row.append(Object.assign(document.createElement('dt'), { textContent: term }), Object.assign(document.createElement('dd'), { textContent: value }));
      list.append(row);
    }
    details.replaceChildren(verdict, list);
    details.scrollTop = 0;
    hint.textContent = 'Nothing was uploaded.';
    say(name + '. ' + verdict.textContent);
  }
  async function open(file) {
    if (!file) return;
    const mine = ++job;
    // A failed or slow read must never leave the previous photo’s verdict visible.
    report.hidden = true;
    drop.hidden = false;
    hint.textContent = 'Reading metadata locally…';
    if (file.size > 80e6) { hint.textContent = 'That one’s too big for this demo. Try a photo under 80 MB.'; return; }
    let info;
    try { info = await photoMetadata(new Uint8Array(await file.arrayBuffer())); }
    catch { info = { unreadable: true }; }
    if (mine !== job) return;
    const address = URL.createObjectURL(file);
    const image = new Image();
    image.alt = '';
    image.src = address;
    const opened = await image.decode().then(() => true, () => false);
    if (mine !== job) return URL.revokeObjectURL(address);
    if (!opened && !/^image\//.test(file.type) && info.unsupported) {
      URL.revokeObjectURL(address);
      hint.textContent = 'That doesn’t look like a photo. Try a JPEG, PNG or HEIC.';
      return;
    }
    if (!opened) info.unreadable = true;
    if (url) URL.revokeObjectURL(url);
    url = address;
    const size = file.size > 1e6 ? (file.size / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(file.size / 1e3)) + ' KB';
    const wide = opened ? image.naturalWidth : info.width, tall = opened ? image.naturalHeight : info.height;
    show(file.name, opened ? image : make('<svg aria-hidden="true" viewBox="0 0 24 24"><use href="#studio-file"/></svg>'), [
      ['Taken', info.taken], ['Camera', info.camera], ['Lens', info.lens], ['Exposure', info.exposure],
      ['Altitude', info.altitude], ['Software', info.software], ['Dimensions', wide && `${wide} × ${tall} px`],
      ['Type', file.type], ['Size', size], ['Modified', file.lastModified && new Date(file.lastModified).toLocaleString()]
    ], info);
  }
  sample.addEventListener('click', () => {
    job++;
    show('sunset.jpg (sample)', make(sunset), [
      ['Taken', '14 Aug 2026, 19:42'], ['Camera', 'Sample Phone 12'], ['Exposure', '1/120 s, f/1.8, ISO 64'],
      ['Altitude', '4 m'], ['Software', 'Camera 4.2'], ['Dimensions', '4032 × 2688 px'], ['Size', '3.1 MB']
    ], { place: '34.0083, -118.4988' });
  });
  choose.addEventListener('click', () => input.click());
  input.addEventListener('change', () => { open(input.files[0]); input.value = ''; });
  el.addEventListener('dragover', event => { event.preventDefault(); el.classList.add('over'); });
  el.addEventListener('dragleave', event => { if (!el.contains(event.relatedTarget)) el.classList.remove('over'); });
  el.addEventListener('drop', event => { event.preventDefault(); el.classList.remove('over'); open(event.dataTransfer.files[0]); });
  hint.textContent = 'JPEG, PNG, WebP or HEIC.';
  return { el };
}

function locationSummary(info) {
  if (info.place) return 'GPS coordinates found: ' + info.place;
  if (info.partial) return 'Location tags found, but the coordinates are incomplete or invalid.';
  if (info.unsupported) return 'This demo can’t check this format for location data.';
  if (info.unreadable) return 'Couldn’t read all metadata. Location unknown.';
  return 'No GPS coordinates detected. Other location details may remain.';
}

// Keep each coordinate pair together. A zero value is valid on either axis.
function coordinate(parts, side, axis) {
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > 3 || !parts.every(Number.isFinite)) return NaN;
  const [d, m = 0, s = 0] = parts;
  if (m < 0 || m >= 60 || s < 0 || s >= 60 || (side && (d < 0 || !axis.includes(side)))) return NaN;
  const value = Math.abs(d) + m / 60 + s / 3600;
  if (value > (axis === 'NS' ? 90 : 180)) return NaN;
  return d < 0 || side === axis[1] ? -value : value;
}

function gpsPair(lat, lon) {
  return Number.isFinite(lat) && Number.isFinite(lon) ? lat.toFixed(4) + ', ' + lon.toFixed(4) : '';
}

// XMP stores coordinates as RDF attributes or elements, often in degrees
// and decimal minutes (e.g. 33,30.0N). Read values only, never render the XML.
function xmpLocation(xml) {
  if (/<!DOCTYPE/i.test(xml)) return { unreadable: true };
  const doc = new DOMParser().parseFromString(xml, 'application/xml');
  if (doc.querySelector('parsererror')) return { unreadable: true };
  const tags = {};
  for (const node of doc.getElementsByTagName('*')) {
    for (const field of [node, ...node.attributes]) {
      if (/^GPS(Latitude|Longitude)(Ref)?$/.test(field.localName)) tags[field.localName] = field.textContent.trim().toUpperCase();
    }
  }
  if (!Object.keys(tags).length) return {};
  function parse(value, ref, axis) {
    const match = /^([+-]?\d+(?:\.\d+)?(?:\s*,\s*\d+(?:\.\d+)?){0,2})\s*([NSEW]?)$/.exec(value);
    if (!match || (match[2] && ref && ref !== match[2])) return NaN;
    const parts = match[1].split(',').map(Number);
    const side = match[2] || ref;
    if ((!side && parts.length !== 1) || (side && side.length !== 1)) return NaN;
    return coordinate(parts, side, axis);
  }
  const lat = parse(tags.GPSLatitude, tags.GPSLatitudeRef, 'NS');
  const lon = parse(tags.GPSLongitude, tags.GPSLongitudeRef, 'EW');
  const place = gpsPair(lat, lon);
  return { place, partial: !place };
}

// Read only metadata segments, never decode the entire photo as XML.
async function photoMetadata(bytes) {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const starts = (at, text) => {
    for (let i = 0; i < text.length; i++) if (bytes[at + i] !== text.charCodeAt(i)) return false;
    return true;
  };
  const info = {};
  // A photo can carry both EXIF and XMP. Keep the first complete pair
  // and retain warnings if a later packet is empty or damaged.
  const merge = fields => {
    for (const [key, value] of Object.entries(fields)) info[key] ||= value;
  };
  const exif = (at, end) => {
    try {
      merge(readExif(bytes.subarray(starts(at, 'Exif\0\0') ? at + 6 : at, end)));
    } catch { info.unreadable = true; }
  };
  let remaining = 1024 * 1024;
  const xmp = async (at, end, compressed = false) => {
    // Limit both plain and inflated XML to 1 MiB per photo.
    if (end <= at || end - at > remaining) { info.unreadable = true; return; }
    const packet = bytes.subarray(at, end);
    try {
      let xml;
      if (compressed) {
        const stream = new Blob([packet]).stream().pipeThrough(new DecompressionStream('deflate'));
        const chunks = [];
        for await (const chunk of stream) {
          remaining -= chunk.length;
          if (remaining < 0) { info.unreadable = true; return; }
          chunks.push(chunk);
        }
        xml = await new Blob(chunks).text();
      } else {
        remaining -= packet.length;
        xml = new TextDecoder().decode(packet);
      }
      merge(xmpLocation(xml.replace(/\0$/, '')));
    } catch { info.unreadable = true; }
  };

  if (starts(0, '\xff\xd8')) {
    for (let at = 2; at < bytes.length;) {
      if (bytes[at] !== 0xff) break;
      while (bytes[at] === 0xff) at++;
      const marker = bytes[at++];
      if (marker === 0xda || marker === 0xd9) return info;
      if (at + 2 > bytes.length) break;
      const length = view.getUint16(at), end = at + length;
      if (length < 2 || end > bytes.length) break;
      const data = at + 2, prefix = 'http://ns.adobe.com/xap/1.0/\0';
      if (marker === 0xe1 && starts(data, 'Exif\0\0')) exif(data, end);
      if (marker === 0xe1 && starts(data, prefix)) await xmp(data + prefix.length, end);
      if (marker === 0xe1 && starts(data, 'http://ns.adobe.com/xmp/extension/')) info.unreadable = true;
      at = end;
    }
    info.unreadable = true;
  } else if (starts(0, '\x89PNG\r\n\x1a\n')) {
    for (let at = 8; at + 12 <= bytes.length;) {
      const type = at + 4, data = at + 8, end = data + view.getUint32(at);
      if (end + 4 > bytes.length) break;
      if (starts(type, 'IEND')) return info;
      if (starts(type, 'eXIf')) exif(data, end);
      const prefix = 'XML:com.adobe.xmp\0';
      if (starts(data, prefix)) {
        const start = data + prefix.length;
        if (starts(type, 'tEXt')) await xmp(start, end);
        if (starts(type, 'zTXt')) await xmp(start + 1, end, true);
        if (starts(type, 'iTXt')) {
          // Skip the compression flag, method and two null-terminated strings.
          const language = bytes.subarray(start + 2, end);
          const first = language.indexOf(0), second = language.indexOf(0, first + 1);
          if (second < 0) info.unreadable = true;
          else await xmp(start + 3 + second, end, bytes[start] === 1);
        }
      }
      at = end + 4;
    }
    info.unreadable = true;
  } else if (starts(0, 'RIFF') && starts(8, 'WEBP')) {
    let at = 12;
    while (at + 8 <= bytes.length) {
      const length = view.getUint32(at + 4, true), end = at + 8 + length;
      if (end > bytes.length) break;
      if (starts(at, 'EXIF')) exif(at + 8, end);
      if (starts(at, 'XMP ')) await xmp(at + 8, end);
      at = end + (length % 2);
    }
    if (at !== bytes.length || view.getUint32(4, true) + 8 !== at) info.unreadable = true;
  } else if (starts(4, 'ftyp')) {
    // Some HEIC files embed a contiguous Exif packet. Other layouts are inconclusive.
    // The file's index also says "Exif", so look for the TIFF header that follows the real one.
    for (let at = bytes.indexOf(0x45); at >= 0; at = bytes.indexOf(0x45, at + 1)) {
      if (starts(at, 'Exif\0\0') && (starts(at + 6, 'II*\0') || starts(at + 6, 'MM\0*'))) { exif(at, bytes.length); break; }
    }
    info.unreadable = true;
  } else info.unsupported = true;
  return info;
}

function readExif(bytes) {
  const data = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const signature = data.getUint32(0);
  if (signature !== 0x49492A00 && signature !== 0x4D4D002A) return { unreadable: true };
  const little = signature === 0x49492A00;
  const u16 = at => data.getUint16(at, little), u32 = at => data.getUint32(at, little);
  let unreadable = false;
  const sizes = [0, 1, 1, 2, 4, 8, 1, 1, 2, 4, 8];
  function entries(start) {
    const found = {};
    if (!start) return found;
    if (start + 2 > bytes.length) { unreadable = true; return found; }
    const n = u16(start);
    if (n > 200 || start + 2 + n * 12 > bytes.length) unreadable = true;
    for (let i = 0; i < Math.min(n, 200); i++) {
      const at = start + 2 + i * 12;
      try {
        const type = u16(at + 2), count = u32(at + 4), from = (sizes[type] || 0) * count > 4 ? u32(at + 8) : at + 8;
        if (type === 2) {
          found[u16(at)] = new TextDecoder().decode(bytes.subarray(from, from + Math.min(count, 200))).replace(/\0.*$/s, '').trim();
        } else if ([1, 3, 4, 5, 10].includes(type)) {
          found[u16(at)] = Array.from({ length: Math.min(count, 8) }, (_, k) => {
            const p = from + k * sizes[type];
            if (type === 1) return data.getUint8(p);
            if (type === 3) return u16(p);
            if (type === 4) return u32(p);
            return u32(p) / (u32(p + 4) || NaN);
          });
        }
      } catch { unreadable = true; }
    }
    return found;
  }
  const first = u32(4);
  if (first < 8) return { unreadable: true };
  const main = entries(first), shot = entries(main[0x8769]?.[0]), gps = entries(main[0x8825]?.[0]);
  const degrees = (parts, side, axis) => {
    if (parts?.length !== 3 || typeof side !== 'string' || side.length !== 1) return NaN;
    return coordinate(parts, side.toUpperCase(), axis);
  };
  const place = gpsPair(degrees(gps[2], gps[1], 'NS'), degrees(gps[4], gps[3], 'EW'));
  const [speed] = shot[0x829A] || [], [stop] = shot[0x829D] || [], [iso] = shot[0x8827] || [], [height] = gps[6] || [];
  const make = main[0x10F] || '', model = main[0x110] || '';
  return {
    taken: (shot[0x9003] || main[0x132] || '').replace(/^(\d+):(\d+):(\d+)/, '$1-$2-$3'),
    camera: model.startsWith(make) ? model : `${make} ${model}`.trim(),
    lens: shot[0xA434],
    exposure: [speed && (speed < 1 ? `1/${Math.round(1 / speed)} s` : `${speed} s`), stop && `f/${+stop.toFixed(1)}`, iso && `ISO ${iso}`].filter(Boolean).join(', '),
    software: main[0x131],
    altitude: height >= 0 ? `${Math.round(height)} m${gps[5]?.[0] === 1 ? ' below sea level' : ''}` : '',
    place, partial: !place && Boolean(main[0x8825]), unreadable,
    width: shot[0xA002]?.[0],
    height: shot[0xA003]?.[0]
  };
}

/* The window and the app list */
const demos = [pomBar(), senseSoothe(), nodePlayground(), fileAtom()];
let current = -1;
// The app links always work. Selecting a demo is only added here.
const apps = [...screen.querySelectorAll('.studio-apps li > div')].map((label, i) => {
  const button = make('<button type="button" aria-description="Opens this demo in the window."></button>');
  button.append(...label.childNodes);
  label.replaceWith(button);
  button.addEventListener('click', event => {
    select(i);
    if (keyboardClick(event)) view.querySelector('button')?.focus({ preventScroll: true });
    const box = shell.getBoundingClientRect();
    if (box.top < 50 || box.top > innerHeight * .6) shell.scrollIntoView({ block: 'center', behavior: reduced.matches ? 'instant' : 'smooth' });
  });
  return button;
});
function select(i) {
  if (i === current) return;
  demos[current]?.leave?.();
  current = i;
  apps.forEach((button, n) => button.setAttribute('aria-pressed', n === i));
  view.replaceChildren(demos[i].el);
  demos[i].enter?.();
  title.textContent = bar.querySelector('.bar-app').textContent = apps[i].querySelector('strong').textContent;
  say(title.textContent + ' demo.');
  if (!reduced.matches) view.animate([{ opacity: 0, transform: 'scale(.985)' }, { opacity: 1, transform: 'none' }], { duration: 220, easing: 'ease-out' });
}
const [previous, next] = shell.querySelectorAll('.window-title button');
previous.addEventListener('click', () => select((current + demos.length - 1) % demos.length));
next.addEventListener('click', () => select((current + 1) % demos.length));
select(0);
shell.hidden = bar.hidden = false;
screen.querySelector('.studio-head span').hidden = false;
