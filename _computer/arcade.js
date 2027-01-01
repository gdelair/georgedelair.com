// Pixel art for the game in runner.js, drawn on the computer's 640 × 480 screen.
import { write } from './font.js';
import { goal, ground } from './runner.js';

const size = 5;
const palette = {
  c: '#fff7e9', s: '#d9cfe6', k: '#1c1733', r: '#ff8a5e', b: '#d99558', l: '#f0b779', d: '#6d3b35',
  e: '#ff6f7d', w: '#fff7e9', p: '#8f74ff', g: '#83e6ad', y: '#ffd27a'
};
const art = {
  page: [
    'cccccccc...', 'cccccccsc..', 'cccccccscc.', 'cccccccssss', 'ccccccccccc', 'ccckcccckcc',
    'ccckcccckcc', 'ccccccccccc', 'crccckkccrc', 'ccccccccccc', 'cssssssssss'
  ],
  oops: [
    'cccccccc...', 'cccccccsc..', 'cccccccscc.', 'cccccccssss', 'cckckckckcc', 'ccckcccckcc',
    'cckckckckcc', 'ccccccccccc', 'ccccckkcccc', 'cccckcckccc', 'ccccccccccc'
  ],
  legs0: ['..k.....k..', '..kk....kk.'],
  legs1: ['..k.....k..', '.kk.......k'],
  legs2: ['...k...k...', '...kk.kk...'],
  cookie: [
    '...bbbb...', '.bbllbbdb.', '.bdllbbbb.', 'bbbbbbbbbb', 'bbbbdbblbb', 'bdbbbbbbdb', '.bbbbdbbb.', '.bblbbbbb.', '...bbbb...'
  ],
  tracker: [
    '....eeeee....', '..eewwwwwee..', '.ewwwpppwwwe.', 'ewwwppkppwwwe', 'ewwwpkkkpwwwe', 'ewwwppkppwwwe',
    '.ewwwpppwwwe.', '..eewwwwwee..', '....eeeee....'
  ],
  house: [
    '..............rr..............', '............rrrrrr............', '..........rrrrrrrrrr..........',
    '........rrrrrrrrrrrrrr........', '......rrrrrrrrrrrrrrrrrr......', '....rrrrrrrrrrrrrrrrrrrrrr....',
    '..rrrrrrrrrrrrrrrrrrrrrrrrrr..', '....cccccccccccccccccccccc....', '....cccccccccccccccccccccc....',
    '....ccyyyccccccccccccyyycc....', '....ccyyycccppppppcccyyycc....',
    '....ccyyycccppppppcccyyycc....', '....ccccccccppppppcccccccc....',
    '....ccccccccppppppcccccccc....', '....ccccccccppppppcccccccc....',
    '....ccccccccppppypcccccccc....', '....ccccccccppppppcccccccc....',
    '....ccccccccppppppcccccccc....', '....ccccccccppppppcccccccc....',
    '....ccccccccppppppcccccccc....'
  ]
};

const sprites = new Map();
function sprite(name, ink) {
  const id = name + ink;
  if (!sprites.has(id)) {
    const rows = art[name], picture = document.createElement('canvas');
    picture.width = rows[0].length * size;
    picture.height = rows.length * size;
    const c = picture.getContext('2d');
    rows.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter === '.') return;
      c.fillStyle = name.startsWith('legs') ? ink : palette[letter];
      c.fillRect(x * size, y * size, size, size);
    }));
    sprites.set(id, picture);
  }
  return sprites.get(id);
}

export function run(c, view, night) {
  const ink = night ? '#c6c6ff' : '#ffae75', dim = night ? '#6c62b8' : '#a3664f';
  // `x` and `bottom` are in grid pixels. `bottom` is the height above the ground.
  const stamp = (name, x, bottom = 0) => {
    const picture = sprite(name, ink);
    c.drawImage(picture, x * size, (ground - bottom) * size - picture.height);
  };
  const block = (x, y, w, h = 1) => c.fillRect(x * size, y * size, w * size, h * size);
  const middle = (text, y, scale, color = ink) => {
    c.fillStyle = color;
    write(c, text, Math.round(320 - (text.length * 6 - 1) * scale / 2), y, scale);
  };

  // A few slow stars, then the ground with pebbles that pass at full speed.
  c.fillStyle = dim;
  const drift = Math.floor(view.scroll / 4);
  for (const [x, y] of [[16, 30], [47, 22], [79, 34], [103, 25]]) block((x - drift + 128) % 128, y, 1);
  block(0, ground, 128);
  for (const [x, y, w] of [[5, 3, 4], [31, 5, 2], [52, 3, 3], [77, 6, 5], [99, 3, 2], [118, 5, 3]]) {
    block((x - view.scroll + 256) % 128, ground + y, w);
  }

  c.shadowColor = night ? '#8a6bff88' : '#ff723a88';
  c.shadowBlur = 12;
  for (const [kind, x] of view.things) {
    if (kind === 'tracker') stamp('tracker', x, 20);
    else stamp('cookie', x);
    if (kind === 'pair') stamp('cookie', x + 9);
  }
  const won = view.phase === 'home';
  if (won) stamp('house', 140 - view.home);
  const walked = won ? Math.min(74, Math.max(0, view.home - 20) * 1.9) : 0;
  const arrived = walked >= 74;
  if (!arrived) {
    const legs = won && walked ? 1 + Math.floor(walked / 5) % 2 : view.legs;
    stamp('legs' + legs, 18 + Math.round(walked), view.y);
    stamp(view.phase === 'caught' ? 'oops' : 'page', 18 + Math.round(walked), view.y + 2);
  }
  c.shadowBlur = 8;

  if (view.phase === 'ready') {
    stamp('cookie', 92);
    middle('404', 62, 12);
    middle('THIS PAGE RAN AWAY', 172, 4);
    if (!view.still) middle(view.touch ? 'TAP TO HELP IT HOME' : 'SPACE: HELP IT HOME', 418, 4, '#ffd27a');
  } else if (view.phase === 'run') {
    c.fillStyle = ink;
    write(c, String(view.score).padStart(3, '0') + '/' + goal, 424, 50, 4);
    if (view.score < 26) middle(view.touch ? 'TAP TO JUMP' : 'SPACE TO JUMP', 130, 4);
    else if (view.score > 90 && view.score < 125) middle('TRACKERS: STAY LOW', 130, 4);
  } else if (view.phase === 'caught') {
    middle(view.cause === 'tracker' ? 'YOU WERE TRACKED!' : 'COOKIE ACCEPTED!', 78, 5);
    middle(view.score + ' OF ' + goal, 138, 4, night ? '#a7a0e8' : '#e0a088');
    middle(view.touch ? 'TAP TO REJECT ALL' : 'SPACE TO REJECT ALL', 418, 4, '#ffd27a');
  } else if (won) {
    middle('HOME SAFE!', 72, 7);
    middle('0 COOKIES ACCEPTED', 146, 4, '#83e6ad');
  }
}
