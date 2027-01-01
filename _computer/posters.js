// Renders the still images in assets/images. See "Editing the computer" in README.md.
import { build } from './engine.js';

export async function posters(save) {
  for (const night of [0, 1]) {
    const lost = { mode: 'run', phase: 'ready', still: true, y: 0, legs: 0, scroll: 0, things: [], home: 0 };
    for (const [name, width, angle, picture] of [
      ['computer', 1428, .49, { mode: 'face' }], ['mail', 1190, -.52, { mode: 'mail' }],
      ['lost', 1428, .3, lost]
    ]) {
      const canvas = document.createElement('canvas');
      const height = Math.round(width / 1.19), box = { x: 0, y: 0, width, height };
      const scene = build(canvas);
      scene.resize(width, height, 1);
      scene.render({ angle, night, picture }, box, box);
      const copy = document.createElement('canvas');
      copy.width = width;
      copy.height = height;
      copy.getContext('2d').drawImage(canvas, 0, 0);
      const image = await new Promise(done => copy.toBlob(done, 'image/webp', .88));
      await save(`${name}-${night ? 'night' : 'day'}.webp`, image);
    }
  }
}
