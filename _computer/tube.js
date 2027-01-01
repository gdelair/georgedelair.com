// Makes the flat picture from display.js look like an old television: a curved
// image, glowing phosphor, scanlines and, now and then, a bad signal.
import { CanvasTexture, Color, NoColorSpace, ShaderMaterial, Vector2 } from 'three';

// Everything here works on screen colours, the way the 2D canvas mixes them.
const fragment = `
  uniform sampler2D picture, glare;
  uniform vec3 phosphor;
  uniform vec2 size;
  uniform float enter, burst, roll, bright, seed;
  varying vec2 spot;

  float random(vec2 p) {
    vec3 q = fract(vec3(p.xyx) * .1031);
    q += dot(q, q.yzx + 33.33);
    return fract((q.x + q.y) * q.z);
  }
  vec3 halo(vec2 at, float level) {
    vec2 reach = exp2(level) / size * .9;
    return (textureLod(picture, at + reach * vec2(.5, 1.), level).rgb
      + textureLod(picture, at + reach * vec2(-1., .5), level).rgb
      + textureLod(picture, at + reach * vec2(-.5, -1.), level).rgb
      + textureLod(picture, at + reach * vec2(1., -.5), level).rgb) * .25;
  }

  void main() {
    // Bulge the picture, and flatten it again on the way through the glass.
    vec2 middle = spot - .5;
    vec2 at = .5 + middle * (1. + (1. - enter) * vec2(.16, .2) * middle.yx * middle.yx
      + (1. - enter) * .07 * dot(middle, middle));
    float edge = min(min(at.x, 1. - at.x) * size.x, min(at.y, 1. - at.y) * size.y);
    vec2 steady = at;

    // A bad signal slides whole rows sideways, most of all in a passing band.
    float row = floor(at.y * 96.);
    float band = exp(-pow((fract(at.y + seed * .37) - .5) * 5., 2.));
    at.x += burst * ((random(vec2(row, seed * 61.)) - .5) * .05 * (.25 + band)
      + sin(at.y * 17. + seed * 40.) * .012 * band);
    at.y = fract(at.y + roll + 1.);

    // Red and blue land a hair apart, and further apart when the signal is bad.
    float split = (.0007 + burst * .006) * (1. + 3. * abs(middle.x));
    vec3 color = vec3(texture2D(picture, at + vec2(split, 0.)).r, texture2D(picture, at).g,
      texture2D(picture, at - vec2(split, 0.)).b);

    // Bright pixels spill light. The smaller copies of the picture are ready-made blurs.
    vec3 near = max(halo(at, 2.6) - .2, 0.), far = max(halo(at, 4.4) - .17, 0.);
    color += (near * .3 + far * .8) * (1. - min(color, 1.));

    // Scanlines and phosphor stripes fade out when they'd be finer than the display.
    float lines = steady.y * 120., stripes = steady.x * 320.;
    float fineLines = clamp(1.7 - fwidth(lines) * 3.4, 0., 1.), fineStripes = clamp(1.5 - fwidth(stripes) * 3.5, 0., 1.);
    color *= 1. - .3 * fineLines * (.5 + .5 * cos(6.2832 * lines)) * (1. - .35 * color.g);
    color *= 1. + .11 * fineStripes * cos(6.2832 * (stripes + vec3(0., .333, .667)));

    // Static keeps the average brightness level, so it crackles rather than flashes.
    float snow = random(floor(steady * vec2(320., 240.)) + floor(seed * 997.)) - .42;
    color += burst * snow * vec3(.42, .4, .5) * (.45 + .8 * band);
    color *= bright;

    float corner = clamp((length(middle * size) - 160.) / 200., 0., 1.);
    color = mix(color, vec3(.02, .016, .06), corner * .67);
    color = mix(vec3(.016, .012, .04), color, mix(smoothstep(0., 9., edge), 1., enter));

    // Reflections sit on the glass, so they don't bend or flicker.
    vec4 shine = texture2D(glare, spot);
    color = mix(color, color * (1. - shine.a) + shine.rgb, 1. - enter);
    // Cover the text just as the studio starts to fade in over it.
    color = mix(color, phosphor, clamp((enter - .6) * 4.5, 0., 1.));
    gl_FragColor = vec4(color, 1.);
  }
`;

function reflections() {
  const panel = document.createElement('canvas');
  panel.width = 640;
  panel.height = 480;
  const c = panel.getContext('2d');
  const glare = c.createLinearGradient(0, 0, 0, 230);
  glare.addColorStop(0, '#bbbfff40');
  glare.addColorStop(.56, '#f8f4ff09');
  glare.addColorStop(1, '#929bfd00');
  c.fillStyle = glare;
  c.beginPath(); c.roundRect(18, 17, 604, 208, 46); c.fill();
  c.fillStyle = '#eedfff13';
  c.beginPath(); c.moveTo(19, 64); c.quadraticCurveTo(21, 19, 69, 19); c.lineTo(326, 19);
  c.quadraticCurveTo(195, 75, 19, 357); c.fill();
  const map = new CanvasTexture(panel);
  map.premultiplyAlpha = true;
  return map;
}

export function makeTube(picture, phosphor) {
  picture.colorSpace = NoColorSpace;
  const clear = { enter: 0, burst: 0, roll: 0, bright: 1, seed: 0 };
  const uniforms = {
    picture: { value: picture }, glare: { value: reflections() },
    phosphor: { value: new Color().setStyle(phosphor, NoColorSpace) },
    size: { value: new Vector2(640, 480) }
  };
  for (const name in clear) uniforms[name] = { value: clear[name] };
  const material = new ShaderMaterial({
    uniforms, fragmentShader: fragment,
    vertexShader: 'varying vec2 spot; void main() { spot = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }'
  });
  return {
    material,
    tune(signal) { for (const name in clear) uniforms[name].value = signal?.[name] ?? clear[name]; }
  };
}

const kinds = {
  // Switching on: the picture rolls into place and settles.
  on: { time: 950, burst: .5, roll: .22, flicker: .1 },
  // A cookie or tracker gets the page.
  hit: { time: 560, burst: 1, roll: .035, flicker: .08 },
  // An ordinary hiccup.
  tick: { time: 300, burst: .3, roll: 0, flicker: .07 }
};

// Keeps track of the trouble on one screen. `kick` starts some, and `read`
// reports how bad it is now. With `still` true, the signal is always perfect.
export function makeSignal(still) {
  let kind, began = 0;
  return {
    kick(name, now = performance.now()) {
      if (still() || (kind && kind.burst > kinds[name].burst)) return;
      kind = kinds[name];
      began = now;
    },
    get busy() { return !!kind; },
    read(now) {
      if (kind && (still() || now - began >= kind.time)) kind = null;
      if (!kind) return { burst: 0, roll: 0, bright: 1, seed: 0 };
      const left = 1 - Math.max(0, now - began) / kind.time;
      // Change the noise about 24 times a second, like film.
      const seed = Math.floor(now / 42) * .618 % 1;
      return {
        burst: kind.burst * left * left * (.65 + .35 * seed), roll: kind.roll * left ** 3,
        bright: 1 + kind.flicker * left * Math.sin(now / 38), seed
      };
    }
  };
}
