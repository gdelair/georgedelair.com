import * as T from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { makeKeyboard } from './keyboard.js';

const flat = color => new T.MeshBasicMaterial({color});
const plastic = (color, roughness = .54) => new T.MeshStandardMaterial({ color, roughness });
const tau = Math.PI * 2;

function mesh(parent, geometry, material, x=0, y=0, z=0) {
  const object = new T.Mesh(geometry,material);
  object.position.set(x,y,z);
  parent.add(object);
  return object;
}
function box(parent, material, x,y,z, w,h,d, radius=.015, segments=2) {
  return mesh(parent, radius ? new RoundedBoxGeometry(w,h,d,segments,radius) :
    new T.BoxGeometry(w,h,d), material, x,y,z);
}

function texture(w,h,paint) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  paint(canvas.getContext('2d'),w,h);
  const tex = new T.CanvasTexture(canvas);
  tex.colorSpace = T.SRGBColorSpace;
  tex.anisotropy = 4;
  return tex;
}
function decal(parent,x,y,z,w,h,paint, lit=true) {
  const map = texture(768,Math.round(768*h/w),paint);
  const Mat = lit ? T.MeshStandardMaterial : T.MeshBasicMaterial;
  return mesh(parent,new T.PlaneGeometry(w,h),new Mat({map,transparent:true,depthWrite:false}),x,y,z);
}

// A single moulded bezel. Each profile specifies width, height, corner radius,
// depth, vertical centre and local ambient occlusion at that contour.
function profile(parent,material,loops) {
  const verts=[], shades=[], indices=[];
  const steps=12, count=4*(steps+1);
  loops.forEach(([w,h,r,z,cy,v],i)=>{
    for(let side=0;side<4;side++) {
      const x = (side===0||side===3 ? 1 : -1)*(w/2-r);
      const y = (side<2 ? 1 : -1)*(h/2-r);
      for(let j=0;j<=steps;j++){
        const a = (side + j/steps)*tau/4;
        verts.push(x+r*Math.cos(a),cy+y+r*Math.sin(a),z);
        shades.push(v,v,v);
      }
    }
    if (i===0) return;
    for(let j=0;j<count;j++){
      const a=(i-1)*count+j, b=(i-1)*count+(j+1)%count;
      indices.push(a,b,b+count,a,b+count,a+count);
    }
  });
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(verts,3));
  geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return mesh(parent,geometry,material);
}

// Keep repeated vents, case details and cables cheap to draw.
function batch(group) {
  const groups = new Map();
  for(const part of [...group.children]) {
    if(!part.isMesh || part.material.transparent || part.material.map || part.userData.apart) continue;
    part.updateMatrix();
    const g = part.geometry.index ? part.geometry.toNonIndexed() : part.geometry;
    if(g.getAttribute('color')) continue;
    g.applyMatrix4(part.matrix);
    if(!groups.has(part.material)) groups.set(part.material,[]);
    groups.get(part.material).push(g);
    group.remove(part);
  }
  groups.forEach((items,m)=>mesh(group,mergeGeometries(items,false),m));
}

function cable(parent,mat,points,radius) {
  const curve = new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));
  mesh(parent,new T.TubeGeometry(curve,Math.min(points.length*10,220),radius,10,false),mat);
}

function shadow(parent,x,z,w,h,strength,blur,angle=0) {
  const map = texture(512,512,(c)=>{
    c.fillStyle = '#030210';
    c.filter = 'blur('+blur+'px)';
    c.beginPath(); c.roundRect(85,85,342,342,44); c.fill();
  });
  const plane = mesh(parent,new T.PlaneGeometry(w*1.5,h*1.5),
    new T.MeshBasicMaterial({map,transparent:true,opacity:strength,depthWrite:false}),x,.001,z);
  plane.rotation.order='YXZ';
  plane.rotation.x=-Math.PI/2;
  plane.rotation.y=angle;
  plane.userData.shade=strength;
  return plane;
}

function badge(c,w,h) {
  c.scale(w/24,h/12);
  c.fillStyle='#272138';
  c.fill(new Path2D('M2 1h7v2h1v1H7V3H3v6h4V7H5V5h5v6H2v-1H0V3h2ZM12 1h7v1h1v1h1v6h-1v1h-1v1h-7Zm3 2v6h3V3Z'),'evenodd');
  c.fillStyle='#fc562d';c.fillRect(22,9,2,2);
}

export function workstation(scene,picture) {
  const rig = new T.Group();
  scene.add(rig);
  const shell = new T.Group();
  rig.add(shell);
  shell.position.set(-.06,1.86,-.65);
  shell.rotation.x=-.055;

  const caseColor=0xe7dfd3;
  const body=plastic(0xb6b0ae), cream=plastic(caseColor), rim=plastic(0xc4bcb8);
  const shadowGrey=plastic(0x706979), graphite=plastic(0x252438), inset=plastic(0x100f1d);
  const orange=plastic(0xff6424,.41), lilac=plastic(0x9a88ff);
  const bezel=plastic(caseColor);
  bezel.vertexColors=true;
  const glassRim=plastic(0x211f2b,.25);
  glassRim.vertexColors=true;

  // Clamshell, join, portless rear and gently inset foot.
  box(shell,body,0,0,-.22,3.31,3.30,1.98,.15,5);
  box(shell,shadowGrey,0,0,.715,3.28,3.26,.12,.053,3);
  box(shell,body,0,0,.735,3.28,3.27,.05,.02);
  box(shell,body,0,-.04,-1.19,2.94,2.95,.2,.099,4);
  box(rig,shadowGrey,-.06,.132,-.62,2.96,.23,2.08,.09,4);
  box(rig,graphite,-.06,.066,-.63,2.87,.125,1.98,.05);

  profile(shell,bezel,[
    [3.25,3.25,.16,.765,0,.63],[3.31,3.31,.188,.785,0,.92],
    [3.345,3.345,.2,.825,0,1],[3.35,3.35,.20,.88,0,1],
    [3.35,3.35,.2,1.21,0,1],[3.344,3.344,.198,1.245,0,1],
    [3.32,3.32,.19,1.277,0,1],[3.274,3.274,.175,1.298,0,1],
    [3.225,3.225,.162,1.305,0,1],[3.14,3.14,.16,1.305,0,1],
    [2.994,2.34,.22,1.305,.304,1],[2.953,2.298,.21,1.305,.304,1],
    [2.919,2.264,.21,1.3,.304,.90],[2.89,2.235,.212,1.286,.304,.84],
    [2.695,2.04,.22,1.131,.304,.54],[2.68,2.025,.22,1.11,.304,.35],
    [2.64,1.982,.208,1.095,.304,.29]
  ]);
  profile(shell,glassRim,[
    [2.68,2.018,.223,1.104,.304,.55],[2.66,2,.222,1.12,.304,1],
    [2.615,1.955,.22,1.118,.304,.92],[2.566,1.91,.21,1.097,.304,.73],
    [2.51,1.85,.19,1.04,.304,.5]
  ]);
  // Curved glass with rounded corners and a shallow convex phosphor surface.
  const tube=new T.PlaneGeometry(2.59,1.935,64,48);
  const pos=tube.attributes.position;
  for(let i=0;i<pos.count;i++){
    let x=pos.getX(i),y=pos.getY(i);
    const dx=Math.max(0,Math.abs(x)-1.07),dy=Math.max(0,Math.abs(y)-.74);
    const corner=Math.hypot(dx,dy);
    if(corner>.21){
      x=Math.sign(x)*(1.07+dx*.21/corner);
      y=Math.sign(y)*(.74+dy*.21/corner);
    }
    const z=.135*(1-(x/1.33)**2)*(1-(y/1.01)**2);
    pos.setXYZ(i,x,y,z);
  }
  tube.computeVertexNormals();
  const screen=mesh(shell,tube,picture,0,.304,1.08);
  // The camera aims at the screen, so it can't be merged into the case.
  screen.userData.apart=true;
  box(shell,inset,0,.304,1.02,2.69,2.02,.1,.04);

  // Signature badge, drive slot, recessed seams and small power light.
  box(shell,rim,-1.13,-1.208,1.31,.628,.345,.025,.012);
  box(shell,cream,-1.13,-1.208,1.329,.599,.312,.028,.013);
  decal(shell,-1.13,-1.208,1.344,.456,.228,badge);
  box(shell,shadowGrey,.62,-1.122,1.306,1.66,.148,.02,.01);
  box(shell,inset,.62,-1.118,1.321,1.617,.098,.02,.01);
  box(shell,graphite,1.236,-1.14,1.339,.29,.08,.035,.016);
  box(shell,orange,1.236,-1.14,1.36,.235,.06,.042,.015);
  for(let j=0;j<8;j++){
    box(shell,rim,-.65+j*.052,-1.206,1.309,.031,.294,.01,.005,1);
    box(shell,graphite,-.65+j*.052,-1.215,1.319,.022,.262,.008,.003,1);
  }
  box(shell,graphite,1.336,-1.396,1.31,.17,.063,.022,.011);
  box(shell,flat(0x95ffd0),1.336,-1.395,1.324,.133,.038,.02,.009);
  decal(shell,.271,-1.389,1.312,.955,.115,(c,w,h)=>{
    c.fillStyle='#38303e'; c.font='bold 68px monospace';
    c.fillText('D E L A I R   /   0 1',0,73,w);
  });

  // Heat slots run continuously from the top into the sides.
  for(let j=0;j<12;j++){
    const z=-.862+j*.117;
    box(shell,shadowGrey,0,1.65,z,2.92,.008,.052,.003,1);
    box(shell,graphite,0,1.657,z,2.91,.007,.035,.003,1);
    for(const side of [-1,1]){
      box(shell,shadowGrey,side*1.655,.945,z,.012,.927,.063,.005,1);
      box(shell,graphite,side*1.663,.95,z,.008,.903,.043,.003,1);
    }
  }
  for(const side of [-1,1]){
    for(let j=0;j<6;j++){
      box(shell,graphite,side*1.657,-1.14+.085*j,-.088,.012,.029,1.43,.005,1);
    }
    const label=decal(shell,side*1.664,-.206,-.13,.86,.412,(c,w,h)=>{
      c.fillStyle='#282439';
      c.beginPath();c.roundRect(0,0,w,h,34);c.fill();
      for(let i=0;i<4;i++){
        c.fillStyle=['#fc6945','#ffa372','#e8bfd6','#aa9fff'][i];
        c.beginPath();
        const x=62+i*152;
        c.moveTo(x,h-50);c.lineTo(x+82,50);c.lineTo(x+214,50);c.lineTo(x+132,h-50);c.fill();
      }
    });
    label.rotation.y=side*Math.PI/2;
  }
  batch(shell);

  const {keyboard,mesh:caps,...typing}=makeKeyboard();
  keyboard.position.set(-.25,0,1.824);
  keyboard.rotation.y=-.14;
  rig.add(keyboard);

  // Corded, two-button mouse and a soft keyboard cord.
  const mouse=new T.Group();
  mouse.position.set(2.266,0,1.65);
  mouse.rotation.y=.13;
  rig.add(mouse);
  box(mouse,shadowGrey,0,.089,0,.654,.137,1.02,.065,3);
  box(mouse,cream,0,.178,.145,.668,.218,.754,.105,5);
  for (let i=0;i<2;i++) box(mouse,i?lilac:rim,i?.164:-.164,.182,-.295,.307,.171,.45,.074,4);
  batch(mouse);
  cable(rig,shadowGrey,[[2.2,.12,1.18],[2.06,.048,.54],[2.12,.04,-.1],[2.41,.043,-.77],[2.29,.054,-1.72],[1.8,.08,-2.04],[.96,.24,-1.89]],.031);
  cable(rig,graphite,[[-1.65,.14,.991],[-1.87,.051,.689],[-2.31,.041,.59],[-2.58,.041,.82],[-2.59,.044,1.26],[-2.94,.04,1.24],[-3.05,.046,.747],[-2.856,.044,.19],[-2.262,.044,-.288],[-1.678,.136,-.494]],.044);
  shadow(rig,-.22,-.45,4.2,3.12,.40,44);
  shadow(rig,-.03,-.65,3.54,2.87,.76,28);
  shadow(rig,-.055,-.624,2.92,2.16,.9,7);
  shadow(rig,-.29,1.81,3.92,1.4,.82,15,-.14);
  shadow(rig,2.265,1.65,.68,1,.78,18,.13);
  return {rig,screen,caps,typing};
}
