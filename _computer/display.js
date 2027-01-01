import { CanvasTexture, SRGBColorSpace } from 'three';
import { write } from './font.js';
import { run } from './arcade.js';

// Matches --screen in studio.css so the camera can land inside the page.
const phosphor = '#141127';

export function makeDisplay() {
  const panel = document.createElement('canvas');
  panel.width = 640;
  panel.height = 480;
  const c = panel.getContext('2d');
  const map = new CanvasTexture(panel);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;

  function shine(x, y, r, color) {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, color);
    g.addColorStop(1, 'transparent');
    c.fillStyle = g;
    c.fillRect(0, 0, 640, 480);
  }
  function glow(color, halo, blur = 18) {
    c.fillStyle = color;
    c.shadowColor = halo;
    c.shadowBlur = blur;
  }
  const pixel = (x, y, w, h) => c.fillRect(320 + x * 14, 230 + y * 14, w * 14, h * 14);

  function face({ x = 0, y = 0, blink, active }, night) {
    c.translate(Math.round(x * 29), Math.round(y * 22));
    glow(night ? '#c6c6ff' : '#ffae75', night ? '#9a73ff' : '#ff723a');
    for (const start of [-7, 4]) {
      if (blink) pixel(start, -2, 3, 1);
      else {
        pixel(start, -5, 3, 5);
        pixel(start + 1, -6, 1, 7);
      }
    }
    if (active) {
      pixel(-4, 3, 8, 2); pixel(-3, 5, 6, 1); pixel(-2, 6, 4, 1);
    } else {
      pixel(-5, 3, 2, 2); pixel(-3, 5, 6, 1); pixel(3, 3, 2, 2);
    }
    c.fillStyle = night ? '#a28eee' : '#ff756c';
    pixel(-10, 1, 3, 1); pixel(7, 1, 3, 1);
  }

  // `open` runs from 0 to 1. The flap folds up, then the letter slides out.
  function envelope({ open = 0 }, night) {
    const flap = Math.round(Math.min(1, open * 2) * 10) - 5;
    const letter = Math.round(Math.max(0, open * 2 - 1) * 6);
    glow(night ? '#c6c6ff' : '#ffae75', night ? '#9a73ff' : '#ff723a');
    if (letter) {
      c.save();
      c.fillStyle = '#fff2dc';
      pixel(-6, -3 - letter, 12, letter + 4);
      c.shadowBlur = 0;
      c.fillStyle = '#ff8a5e';
      pixel(-4, -1 - letter, 3, 1);
      if (letter > 2) pixel(-4, 1 - letter, 8, 1);
      if (letter > 4) pixel(-4, 3 - letter, 6, 1);
      c.restore();
      c.save();
      c.shadowBlur = 0;
      c.fillStyle = night ? '#171438' : '#271b31';
      pixel(-7, -1, 14, 6);
      c.restore();
    }
    pixel(-8, 5, 16, 1);
    pixel(-8, -4, 1, 9);
    pixel(7, -4, 1, 9);
    if (!letter) pixel(-8, -5, 16, 1);
    for (let i = 0; i < 7; i++) {
      // The point of the flap travels from the front of the envelope to above it.
      const offset = Math.round(-4 - (i + 1) * .76 * flap / 5);
      if (!letter) { pixel(-7 + i, offset, 1, 1); pixel(6 - i, offset, 1, 1); }
      if (open) {
        const fold = Math.round(-1 + i * .5);
        pixel(-7 + i, fold, 1, 1); pixel(6 - i, fold, 1, 1);
      }
    }
  }

  function lines({ rows, cursor }, night) {
    const size = 4;
    glow(night ? '#d3d1ff' : '#ffc08e', night ? '#8a6bff' : '#ff723a', 12);
    rows.forEach((row, i) => {
      const end = write(c, row, 62, 74 + i * size * 12, size);
      if (cursor && i === rows.length - 1) c.fillRect(end + 2, 74 + i * size * 12, size * 4, size * 7);
    });
  }

  function draw(view = { mode: 'face' }, night = false) {
    c.globalAlpha = 1;
    c.fillStyle = view.mode === 'off' ? '#0b0914' : night ? '#100e28' : '#170f23';
    c.fillRect(0, 0, 640, 480);
    if (view.mode !== 'off') {
      shine(300, 200, 340, night ? '#333274' : '#3f2845');
      shine(100, 80, 280, '#66588288');
    }
    c.save();
    c.globalAlpha = view.fade ?? 1;
    if (view.mode === 'face') face(view, night);
    if (view.mode === 'mail') envelope(view, night);
    if (view.mode === 'lines') lines(view, night);
    if (view.mode === 'run') run(c, view, night);
    if (view.mode === 'spark') {
      // The tube warms up: a dot becomes a line, then opens into a picture.
      const wide = Math.min(1, view.at * 2), tall = Math.max(0, view.at * 2 - 1);
      glow('#fff1e2', '#ffb081', 30);
      c.fillRect(320 - 300 * wide, 240 - 2 - 215 * tall, 600 * wide, 4 + 430 * tall);
    }
    c.restore();

    const vignette = c.createRadialGradient(320, 240, 160, 320, 240, 360);
    vignette.addColorStop(0, 'transparent');
    vignette.addColorStop(1, '#05040fab');
    c.fillStyle = vignette;
    c.fillRect(0, 0, 640, 480);
    c.fillStyle = '#02031138';
    for (let y = 0; y < 480; y += 4) c.fillRect(0, y, 640, 1.3);

    const enter = view.enter || 0;
    c.globalAlpha = 1 - enter;
    const glare = c.createLinearGradient(0, 0, 0, 230);
    glare.addColorStop(0, '#bbbfff40');
    glare.addColorStop(.56, '#f8f4ff09');
    glare.addColorStop(1, '#929bfd00');
    c.fillStyle = glare;
    c.beginPath(); c.roundRect(18, 17, 604, 208, 46); c.fill();
    c.fillStyle = '#eedfff13';
    c.beginPath(); c.moveTo(19, 64); c.quadraticCurveTo(21, 19, 69, 19); c.lineTo(326, 19);
    c.quadraticCurveTo(195, 75, 19, 357); c.fill();
    if (enter) {
      // Cover the text just as the studio starts to fade in over it.
      c.globalAlpha = Math.min(1, Math.max(0, (enter - .6) * 4.5));
      c.fillStyle = phosphor;
      c.fillRect(0, 0, 640, 480);
    }
    c.globalAlpha = 1;
    map.needsUpdate = true;
  }
  draw();
  return { map, draw };
}
