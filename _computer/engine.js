import * as T from 'three';
import { workstation } from './model.js';
import { makeDisplay } from './display.js';

const ratio = 1.19, lens = 23.85;
const spread = 2 * Math.tan(lens * Math.PI / 360);
const clamp = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const mix = (a, b, t) => a + (b - a) * t;

// Each light lists its day and night colour, then its day and night strength.
const looks = {
  sky: [0xffffff, 0xfff8ff, 1.75, .83],
  key: [0xfff0d6, 0xbbc9ff, 1.9, 1.6],
  back: [0xffcf8f, 0xba81ff, 1.5, 3.65],
  side: [0xa9d8ff, 0x8f84ff, 1.5, 3],
  fill: [0xffffff, 0xc0caff, .3, .31],
  accent: [0xffb469, 0x654aff, 3, 10],
  edge: [0x9bd0ff, 0x7b73ff, 2, 6]
};
for (const look of Object.values(looks)) {
  look[0] = new T.Color(look[0]);
  look[1] = new T.Color(look[1]);
}

export function build(canvas) {
  const renderer = new T.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'low-power' });
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(lens, ratio, .1, 80);
  const display = makeDisplay();
  const { rig, screen, caps, typing } = workstation(scene, display.material);

  function finish(shader) {
    shader.fragmentShader = shader.fragmentShader.replace('#include <dithering_fragment>', `
      #include <dithering_fragment>
      float grain=fract(52.982 * fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))))-.5;
      gl_FragColor.rgb+=.039*grain;
    `);
  }
  const shades = [];
  rig.traverse(part => {
    if (part.material?.isMeshStandardMaterial) part.material.onBeforeCompile = finish;
    if (part.userData.shade) shades.push(part);
  });

  const lights = {
    sky: new T.HemisphereLight(0xffffff, 0x795878),
    key: new T.DirectionalLight(),
    back: new T.DirectionalLight(),
    side: new T.DirectionalLight(),
    fill: new T.DirectionalLight(),
    accent: new T.PointLight(0xffffff, 1, 6),
    edge: new T.PointLight(0xffffff, 1, 5)
  };
  lights.key.position.set(3, 6, 5);
  lights.back.position.set(4, 2, -4);
  lights.side.position.set(-4, 2, -3);
  lights.fill.position.set(-3, 2, 4);
  lights.accent.position.set(2.5, 1.3, -2);
  lights.edge.position.set(-2.6, 2.9, -2.6);
  scene.add(...Object.values(lights));
  const ground = [new T.Color(0xe2c6a8), new T.Color(0x795878)];

  let lit;
  function illuminate(night) {
    if (lit === night) return;
    lit = night;
    for (const [name, [day, dark, bright, dim]] of Object.entries(looks)) {
      lights[name].color.lerpColors(day, dark, night);
      lights[name].intensity = mix(bright, dim, night);
    }
    lights.sky.groundColor.lerpColors(ground[0], ground[1], night);
    for (const part of shades) part.material.opacity = part.userData.shade * mix(.42, 1, night);
  }

  let width = 1, height = 1;
  function resize(w, h, density) {
    width = w;
    height = h;
    renderer.setPixelRatio(density);
    renderer.setSize(w, h, false);
  }

  const start = new T.Vector3(), end = new T.Vector3(), target = new T.Vector3();
  const center = new T.Vector3(), normal = new T.Vector3(), point = new T.Vector3();
  let cache = '';

  // `frame` is the rectangle the computer occupies inside the canvas. `view` is
  // the part of the canvas on screen. `zoom` flies from that framing to the glass.
  // `signal` bends and breaks up the picture (tube.js).
  function render({ angle = .49, tilt = 0, night = 0, zoom = 0, picture, signal }, frame, view) {
    const z = zoom * zoom * (3 - 2 * zoom);
    rig.rotation.y = angle * (1 - clamp(z * 1.25));
    rig.updateMatrixWorld(true);
    illuminate(night);

    const key = JSON.stringify(picture) + (night > .5);
    if (key !== cache) {
      display.draw(picture, night > .5);
      cache = key;
    }
    display.tune(signal);

    center.set(0, 0, .13);
    screen.localToWorld(center);
    normal.set(0, 0, 1).transformDirection(screen.matrixWorld);
    const tall = Math.min(1.42, 2 / (view.width / view.height));
    const near = tall / spread;
    start.set(0, 5.97 + tilt, 13.79);
    end.copy(center).addScaledVector(normal, near);
    // Cover the distance at an even rate, so the approach never lurches.
    const far = start.distanceTo(center);
    const travel = far === near ? 0 : (1 - (near / far) ** z) / (1 - near / far);
    camera.position.lerpVectors(start, end, travel);
    camera.lookAt(target.set(0, 1.38, .18).lerp(center, clamp(z * 1.6)));

    const h = mix(frame.height, view.height, z), w = h * ratio;
    const x = mix(frame.x + frame.width / 2, view.x + view.width / 2, z) - w / 2;
    const y = mix(frame.y + frame.height / 2, view.y + view.height / 2, z) - h / 2;
    camera.setViewOffset(w, h, -x, -y, width, height);
    renderer.render(scene, camera);

    point.copy(center).project(camera);
    return [
      ((point.x + 1) / 2 * width - frame.x) / frame.width * 100,
      ((1 - point.y) / 2 * height - frame.y) / frame.height * 100
    ];
  }

  const ray = new T.Raycaster();
  function keyAt(x, y) {
    ray.setFromCamera(new T.Vector2(x / width * 2 - 1, 1 - y / height * 2), camera);
    const [hit] = ray.intersectObject(caps);
    return hit && typing.at(caps.worldToLocal(hit.point));
  }
  return { resize, render, keyAt, keys: typing.keys, settle: typing.settle };
}
