import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// 65% ANSI, 16 units on each row. +Z faces the typist.
const rows = [
  ['ESC', ...'1234567890-=', ['BACKSPACE', 2], 'DEL'],
  [['TAB', 1.5], ...'QWERTYUIOP[]', ['\\', 1.5], 'HOME'],
  [['CAPS', 1.75], ..."ASDFGHJKL;'", ['RETURN', 2.25], 'PG UP'],
  [['SHIFT', 2.25], ...'ZXCVBNM,./', ['SHIFT', 1.75], '↑', 'PG DN'],
  [['CTRL', 1.25], ['OPT', 1.25], ['CMD', 1.25], ['', 6.25], 'CMD', 'OPT', 'FN', '←', '↓', '→']
];
// Physical keys in the same order as the rows above, as KeyboardEvent.code values.
const codes = `Escape Digit1 Digit2 Digit3 Digit4 Digit5 Digit6 Digit7 Digit8 Digit9 Digit0 Minus Equal Backspace Delete
Tab KeyQ KeyW KeyE KeyR KeyT KeyY KeyU KeyI KeyO KeyP BracketLeft BracketRight Backslash Home
CapsLock KeyA KeyS KeyD KeyF KeyG KeyH KeyJ KeyK KeyL Semicolon Quote Enter PageUp
ShiftLeft KeyZ KeyX KeyC KeyV KeyB KeyN KeyM Comma Period Slash ShiftRight ArrowUp PageDown
ControlLeft AltLeft MetaLeft Space MetaRight AltRight Fn ArrowLeft ArrowDown ArrowRight`.split(/\s+/);
const pitch = .22, slope = .066, shell = .155;
const ivory = 0xf4efdf, taupe = 0xc5bbae, orange = 0xff7240, violet = 0xaf97ff;
const size = 3.8, resolution = 1024;

function legends() {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = resolution;
  canvas.height = resolution / 2;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.scale(resolution / size, resolution / size);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#373439';
  return ctx;
}

function print(ctx, x, z, label, width) {
  if (!ctx || !label) return;
  ctx.save();
  ctx.translate(x, z);
  // Set the type at 100× and scale down to avoid subpixel font-size rounding.
  ctx.scale(.01, .01);
  const direction = '→↓←↑'.indexOf(label);
  if (direction >= 0) {
    ctx.rotate(direction * Math.PI / 2);
    ctx.beginPath();
    ctx.moveTo(-5, -1); ctx.lineTo(.3, -1); ctx.lineTo(.3, -4);
    ctx.lineTo(5, 0); ctx.lineTo(.3, 4); ctx.lineTo(.3, 1); ctx.lineTo(-5, 1);
    ctx.fill();
  } else {
    ctx.font = label.length === 1 ? 'bold 10px Arial, sans-serif' : 'bold 5.8px Arial, sans-serif';
    ctx.fillText(label, 0, .45, width * 100 - 9);
  }
  ctx.restore();
}

// Join the molded profiles, legends and hardware in one indexed draw.
// Vertices on the keys use a planar projection. All other parts sample
// the same blank corner of the white atlas and only use vertex colors.
export function makeKeyboard() {
  const ctx = legends();
  const positions = [], normals = [], tints = [], uv = [], indices = [];
  const color = new THREE.Color(), normal = new THREE.Vector3();
  function point(x,y,z,nx,ny,nz,tint,ao,printed=false) {
    positions.push(x,y,z);
    normal.set(nx,ny,nz).normalize();
    normals.push(normal.x,normal.y,normal.z);
    color.setHex(tint).multiplyScalar(ao);
    tints.push(color.r,color.g,color.b);
    uv.push(printed ? .5 + x / size : .01, printed ? .5 - z * 2 / size : .99);
    return positions.length / 3 - 1;
  }

  function box(w,h,d,r,x,y,z,tint) {
    const part = new RoundedBoxGeometry(w,h,d,1,r);
    const p = part.attributes.position, n = part.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const px = p.getX(i), py = p.getY(i), pz = p.getZ(i);
      indices.push(point(x+px, y+py, z+pz, n.getX(i), n.getY(i), n.getZ(i), tint, 1));
    }
    part.dispose();
  }

  // Walk each rounded rectangle clockwise as seen from above.
  function loop(x,z,w,d,r,y,tilt,radial,vertical,tint,ao,printed=false,steps=2) {
    const start = positions.length / 3;
    for (let quadrant = 0; quadrant < 4; quadrant++) {
      const centerX = (quadrant === 0 || quadrant === 3 ? 1 : -1) * (w/2 - r);
      const centerZ = (quadrant < 2 ? 1 : -1) * (d/2 - r);
      for (let j = 0; j <= steps; j++) {
        const angle = (quadrant + j / steps) * Math.PI / 2;
        const dx = Math.cos(angle), dz = Math.sin(angle);
        const px = x + centerX + r*dx, pz = z + centerZ + r*dz;
        point(px, y - tilt*pz, pz, dx*radial, vertical, dz*radial + tilt*vertical, tint, ao, printed);
      }
    }
    return { start, count:4*(steps+1) };
  }
  function join(a,b) {
    for (let i = 0; i < a.count; i++) {
      const j = (i+1) % a.count;
      indices.push(a.start+i,b.start+i,a.start+j, a.start+j,b.start+i,b.start+j);
    }
    return b;
  }
  function close(ring,center) {
    for (let i = 0; i < ring.count; i++)
      indices.push(center, ring.start + (i+1)%ring.count, ring.start+i);
  }

  // Two-piece ABS case. The top deck rolls down around a recessed switch plate.
  box(3.74,.069,1.287,.025,0,.0345,0,0xb8ad9c);
  const rim = (...args) => loop(0,0,...args,false,6);
  const cream = 0xe7decb;
  let edge = rim(3.71,1.25,.075,.055,0,1,0,0x554a40,.75);
  edge = join(edge,rim(3.71,1.25,.075,.073,0,1,0,0x554a40,.75));
  edge = join(edge,rim(3.77,1.31,.09,.073,0,.5,-.8,cream,.64));
  edge = join(edge,rim(3.80,1.34,.105,.087,0,1,0,cream,.94));
  edge = join(edge,rim(3.80,1.34,.105,shell-.023,slope,1,0,cream,1));
  edge = join(edge,rim(3.784,1.324,.097,shell-.006,slope,.62,.7,cream,1));
  edge = join(edge,rim(3.75,1.29,.08,shell,slope,0,1,cream,1));
  edge = join(edge,rim(3.598,1.178,.05,shell,slope,0,1,cream,1));
  edge = join(edge,rim(3.567,1.147,.036,shell-.005,slope,-.6,.8,cream,.8));
  edge = join(edge,rim(3.55,1.13,.027,shell-.015,slope,-1,0,0x998c7e,.72));
  edge = join(edge,rim(3.55,1.13,.027,shell-.033,slope,-1,.3,0x534945,.45));
  close(edge,point(0,shell-.033,0,0,1,slope,0x4e453f,.55));

  // Widen the skirt toward the switch, soften the shoulder, then slightly dish
  // the typing surface. The darker rings approximate occlusion inside the well.
  const keys = [];
  rows.forEach((row, r) => {
    let cursor = -8;
    for (const item of row) {
      const [label, units] = Array.isArray(item) ? item : [item, 1];
      const x = (cursor + units/2) * pitch, z = (r - 2) * pitch;
      const w = units * pitch - .012, d = pitch - .012;
      cursor += units;
      const regular = !label || (label.length === 1 && !'←↓→↑'.includes(label));
      const tint = label === 'ESC' ? orange : label === 'RETURN' ? violet : regular ? ivory : taupe;
      const top = .253 + [.004,.001,0,.001,.004][r];
      const band = (inset, radius, height, radial, vertical, ao) =>
        loop(x,z,w-2*inset,d-2*inset,radius,height,slope,radial,vertical,tint,ao,true);
      const first = positions.length / 3;
      let cap = band(0,.024,shell-.033,1,0,.19);
      cap = join(cap,band(0,.024,shell+.008,1,.12,.45));
      cap = join(cap,band(.014,.024,top-.019,1,.2,.86));
      cap = join(cap,band(.019,.021,top-.006,.72,.7,.98));
      cap = join(cap,band(.031,.015,top,-.06,1,1));
      close(cap,point(x,top-slope*z-(label ? .005 : -.002),z,0,1,slope,tint,1,true));
      print(ctx,x,z,label,w);
      if (label === 'F' || label === 'J')
        box(.06,.008,.012,.004,x,top-slope*z-.004,z+.051,0xddd4bf);
      keys.push({ code:codes[keys.length], label, x, z, w, d, first, last:positions.length / 3, down:0, held:false });
    }
  });

  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  const map = ctx ? new THREE.CanvasTexture(ctx.canvas) : null;
  if (map) {
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;
  }
  const material = new THREE.MeshStandardMaterial({ vertexColors:true, map, roughness:.57, metalness:0 });
  const mesh = new THREE.Mesh(geometry,material);
  mesh.name = 'Keyboard · case and caps';
  mesh.castShadow = mesh.receiveShadow = true;
  const keyboard = new THREE.Group();
  keyboard.name = 'Keyboard';
  keyboard.add(mesh);

  // Every cap lives in one mesh. Move only the vertices that belong to a key.
  const rest = Float32Array.from(positions), points = geometry.attributes.position;
  function settle(amount) {
    let moving = false;
    for (const key of keys) {
      const target = key.held ? 1 : 0;
      if (key.down === target) continue;
      key.down += (target - key.down) * amount;
      if (Math.abs(target - key.down) < .02) key.down = target;
      else moving = true;
      for (let i = key.first; i < key.last; i++) points.setY(i, rest[i * 3 + 1] - key.down * .045);
      points.needsUpdate = true;
    }
    return moving;
  }
  const at = ({x, z}) => keys.find(key => Math.abs(key.x - x) < key.w / 2 && Math.abs(key.z - z) < key.d / 2);
  return { keyboard, mesh, keys, settle, at };
}

