// The 404 page's game: a lost page jumps cookies, and keeps its head down for
// trackers, on its way home. Distances are in screen pixels of a 128 × 96 grid.
export const goal = 404;
export const ground = 76;
const startX = 18, step = 1 / 120;
const lift = 24, airtime = .64;
const gravity = 8 * lift / airtime ** 2, leap = 4 * lift / airtime;
const perPoint = 4.6;
// The part of each sprite that counts. Smaller than the drawing, to be kind.
const kinds = {
  cookie: { w: 10, x: 2, width: 6, top: 8, bottom: 0 },
  pair: { w: 19, x: 2, width: 15, top: 8, bottom: 0 },
  tracker: { w: 13, x: 2, width: 9, top: 34, bottom: 19 }
};

export function makeRunner(random = Math.random) {
  let phase = 'ready', distance, height, rise, things, wait, clock = 0, spare, buffered, cause, since = 0;

  function reset() {
    distance = height = rise = spare = buffered = 0;
    things = [];
    wait = 1.3;
  }
  reset();
  const speed = () => 50 + Math.min(1, distance / perPoint / goal) * 30;
  const score = () => Math.min(goal, Math.floor(distance / perPoint));

  function change(next) { phase = next; since = clock; }

  function tick() {
    clock += step;
    if (phase === 'home') { height = Math.max(0, height - 60 * step); return; }
    if (phase !== 'run') return;
    const pace = speed();
    distance += pace * step;
    buffered = Math.max(0, buffered - step);
    if (height > 0 || rise > 0) {
      height += rise * step;
      rise -= gravity * step;
      if (height <= 0) height = rise = 0;
    }
    // A jump pressed just before landing still counts.
    if (buffered && height === 0) { rise = leap; buffered = 0; height = .01; }

    for (const thing of things) thing.x -= pace * step;
    things = things.filter(thing => thing.x > -24);
    wait -= step;
    // Leave a clear run up to the front door.
    if (wait <= 0 && score() < goal - 34) {
      const roll = random(), points = score();
      const kind = points > 90 && roll < .24 ? 'tracker' : points > 170 && roll < .5 ? 'pair' : 'cookie';
      things.push({ kind, x: 132 });
      wait = 1.12 + random() * .85;
    }
    for (const { kind, x } of things) {
      const k = kinds[kind];
      if (x + k.x < startX + 9 && x + k.x + k.width > startX + 2 && height < k.top && height + 12 > k.bottom) {
        cause = kind;
        change('caught');
        return;
      }
    }
    if (score() >= goal) change('home');
  }

  return {
    get phase() { return phase; },
    get cause() { return cause; },
    get score() { return score(); },
    get sinceChange() { return clock - since; },
    // Starts, jumps or tries again, whichever makes sense.
    press() {
      if (phase === 'run') { buffered = .12; return; }
      // Ignore a jump that arrives just after being caught, or while walking home.
      if (clock - since < { ready: 0, caught: .55, home: 2.2 }[phase]) return;
      reset();
      change('run');
    },
    advance(seconds) {
      spare += Math.min(.1, seconds);
      while (spare >= step) { spare -= step; tick(); }
    },
    view() {
      return {
        mode: 'run', phase, cause, score: score(), y: Math.round(height),
        legs: phase === 'run' && height === 0 ? 1 + Math.floor(distance / 7) % 2 : 0,
        scroll: Math.round(distance) % 128,
        things: things.map(({ kind, x }) => [kind, Math.round(x)]),
        // The house slides in at the end, then the page walks to the door.
        home: phase === 'home' ? Math.min(60, Math.round((clock - since) * 40)) : 0
      };
    }
  };
}
