/* ESP-Drone assembly bench. Everything is in millimetres: x to the right, y up, z toward the viewer (the tail).
   The drone's nose points to -z. Each part has a pose on the mat for the early steps and a pose on the drone
   for the step where it is fitted; changing step tweens every part from where it is to where it belongs. */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const lin = c => new THREE.Color(c).convertSRGBToLinear();
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const ease = t => t < .5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;

/* ================= scene ================= */
const stage = $('#stage');
const renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(); scene.background = lin(0x1a1b19); scene.fog = new THREE.Fog(lin(0x1a1b19), 700, 1700);
const cam = new THREE.PerspectiveCamera(38, 1, 2, 5000);
cam.position.set(0, 330, 280);
const ctl = new THREE.OrbitControls(cam, renderer.domElement);
ctl.enableDamping = true; ctl.dampingFactor = .12; ctl.minDistance = 45; ctl.maxDistance = 900; ctl.maxPolarAngle = Math.PI * .96;
ctl.target.set(0, 0, -10);
scene.add(new THREE.HemisphereLight(0xffffff, 0x3a3a34, .75));
const sun = new THREE.DirectionalLight(0xffffff, .85); sun.position.set(120, 320, 140); sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -220, right: 220, top: 200, bottom: -200, near: 50, far: 800 }); sun.shadow.bias = -.0006;
scene.add(sun);
const fill = new THREE.DirectionalLight(0xdfe8ff, .3); fill.position.set(-200, 120, -160); scene.add(fill);
const under = new THREE.DirectionalLight(0xffffff, .45); under.position.set(60, -200, 120); scene.add(under);   /* for the Under view */

const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: .6, metalness: 0 }, o || {}));
const M = {
  pcb: std(0x161716, { roughness: .45 }), pcbEdge: std(0x2a2b28, { roughness: .6 }), gold: std(0xd0a948, { roughness: .35, metalness: .7 }),
  can: std(0xc9ccd0, { roughness: .3, metalness: .75 }), black: std(0x121212, { roughness: .55 }), chip: std(0x1d1d1d, { roughness: .4 }),
  rubber: std(0x0c0c0c, { roughness: .95 }), motor: std(0xb9bcc1, { roughness: .28, metalness: .8 }), shaft: std(0xe9e9e9, { roughness: .2, metalness: .9 }),
  propA: std(0xe5482a, { roughness: .45, side: THREE.DoubleSide }), propB: std(0x1b1b1b, { roughness: .35, side: THREE.DoubleSide }),
  cell: std(0xc4c6c4, { roughness: .32, metalness: .55 }), cellEdge: std(0xd9b542, { roughness: .5 }), white: std(0xf0ece2, { roughness: .6 }),
  guard: std(0x1a1a1a, { roughness: .7 }), blue: std(0x1e4fa8, { roughness: .45 }), silver: std(0xcfd2d6, { roughness: .3, metalness: .8 }),
  wR: std(0xd8322a), wB: std(0x2a59c9), wK: std(0x151515), wW: std(0xeeeeea),
  silk: new THREE.MeshBasicMaterial({ color: lin(0xe9e6dd) }),
  arrowCW: new THREE.MeshBasicMaterial({ color: lin(0xffb347), side: THREE.DoubleSide, transparent: true, opacity: .95 }),
  arrowCCW: new THREE.MeshBasicMaterial({ color: lin(0x7fc8ff), side: THREE.DoubleSide, transparent: true, opacity: .95 }),
  disc: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .1, depthWrite: false, side: THREE.DoubleSide })
};

/* helpers */
function mesh(geo, mat, x, y, z, parent) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); if (parent) parent.add(m); return m; }
const box = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
const cylY = (r, h, mat, x, y, z, p, seg) => mesh(new THREE.CylinderGeometry(r, r, h, seg || 24), mat, x, y, z, p);
function ringY(ro, ri, h, mat, x, y, z, p, a0, a1) {          /* a flat ring (or arc) lying in the xz plane, height h */
  const s = new THREE.Shape(); const A0 = a0 || 0, A1 = a1 == null ? Math.PI * 2 : a1;
  s.absarc(0, 0, ro, A0, A1, false);
  if (a1 == null) { const hole = new THREE.Path(); hole.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(hole); }
  else s.absarc(0, 0, ri, A1, A0, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 28 }); g.rotateX(-Math.PI / 2);
  return mesh(g, mat, x, y, z, p);                               /* shape (u, v) lands at (u, depth, -v) */
}
function tube(pts, r, mat, p) { const c = new THREE.CatmullRomCurve3(pts.map(a => new THREE.Vector3(a[0], a[1], a[2]))); return mesh(new THREE.TubeGeometry(c, 24, r, 6, false), mat, 0, 0, 0, p); }
function label(text, w, h, px, color) {
  const c = document.createElement('canvas'); c.width = px * text.length * .75 + 16; c.height = px * 1.3;
  const x = c.getContext('2d'); x.fillStyle = color || '#e9e6dd'; x.font = `500 ${px}px "IBM Plex Mono", ui-monospace, monospace`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, c.width / 2, c.height / 2);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4;
  const g = new THREE.PlaneGeometry(w, w * c.height / c.width); g.rotateX(-Math.PI / 2);
  return new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
}

/* cutting mat */
(function () {
  const c = document.createElement('canvas'); c.width = 1600; c.height = 1320; const x = c.getContext('2d');
  x.fillStyle = '#1f3a30'; x.fillRect(0, 0, c.width, c.height);
  for (let i = 0; i <= 400; i += 10) { x.strokeStyle = i % 50 ? 'rgba(220,235,225,.13)' : 'rgba(220,235,225,.32)'; x.lineWidth = i % 50 ? 1.2 : 2; x.beginPath(); x.moveTo(i * 4, 0); x.lineTo(i * 4, c.height); x.stroke(); }
  for (let j = 0; j <= 330; j += 10) { x.strokeStyle = j % 50 ? 'rgba(220,235,225,.13)' : 'rgba(220,235,225,.32)'; x.lineWidth = j % 50 ? 1.2 : 2; x.beginPath(); x.moveTo(0, j * 4); x.lineTo(c.width, j * 4); x.stroke(); }
  x.fillStyle = 'rgba(220,235,225,.45)'; x.font = '22px "IBM Plex Mono", monospace';
  for (let i = 50; i < 400; i += 50) x.fillText(String(i / 10), i * 4 + 5, 24);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8;
  const g = new THREE.PlaneGeometry(400, 330);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(1600, 48).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: lin(0x262522), roughness: 1 })); floor.position.y = -.4; floor.receiveShadow = true; scene.add(floor); g.rotateX(-Math.PI / 2);
  const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, roughness: .92 })); m.position.set(0, -.01, 0); m.receiveShadow = true; scene.add(m);
})();

/* ================= the drone (main board and arms) ================= */
const MOT = [null,
  { n: 1, x: 35, z: -34, cw: false, prop: 'B', gpio: 5, pos: '右前 Front right' },
  { n: 2, x: 35, z: 34, cw: true, prop: 'A', gpio: 6, pos: '右後 Rear right' },
  { n: 3, x: -35, z: 34, cw: false, prop: 'B', gpio: 3, pos: '左後 Rear left' },
  { n: 4, x: -35, z: -34, cw: true, prop: 'A', gpio: 4, pos: '左前 Front left' }];
MOT.slice(1).forEach(m => { const L = Math.hypot(m.x, m.z); m.ux = m.x / L; m.uz = m.z / L; m.th = Math.atan2(-m.uz, m.ux); });
const H = 14;                                        /* legs: mat to underside of the board */
const D = new THREE.Group(); scene.add(D);           /* the board; parts fitted to the drone follow it */
const DB = new THREE.Group(); D.add(DB);             /* board meshes, so they can be picked as one part */
const REF = {};
(function buildBoard() {
  const s = new THREE.Shape(), w = 18.5, d = 18, r = 3;
  s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d);
  s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  mesh(g, M.pcb, 0, 0, 0, DB);
  /* arms: body corner to just short of the motor clip */
  MOT.slice(1).forEach(m => {
    const c = [Math.sign(m.x) * 14, Math.sign(m.z) * 14], e = [m.x - m.ux * 8, m.z - m.uz * 8];
    const L = Math.hypot(e[0] - c[0], e[1] - c[1]);
    const a = box(L, 1, 3.4, M.pcb, (c[0] + e[0]) / 2, .5, (c[1] + e[1]) / 2, DB); a.rotation.y = m.th;
    /* solder pads, 11 mm in from the motor */
    for (const sd of [-1, 1]) box(2.2, .1, 1.3, M.gold, m.x - m.ux * 11 + sd * -m.uz * .9, 1.05, m.z - m.uz * 11 + sd * m.ux * .9, DB).rotation.y = m.th;
    const t = label('M' + m.n, 7, 0, 40); t.position.set(m.x * .5 + (m.x > 0 ? 3.5 : -3.5), 1.06, m.z * .5); DB.add(t);
  });
  /* top side */
  box(14, 1.4, 3, M.chip, 0, 1.7, -16.2, DB); box(12, .2, .8, M.gold, 0, 2.5, -16.8, DB);           /* camera FPC socket, front edge */
  box(6.2, 4.4, 4.2, M.white, -13.2, 3.2, -9, DB);                                                    /* battery socket */
  box(7.6, 2.6, 5.6, M.silver, 16.4, 2.3, -6, DB);                                                    /* micro USB */
  for (const z of [2, 8]) { box(3.2, 1.4, 4.2, M.silver, -16.4, 1.7, z, DB); cylY(.9, .6, M.black, -16.4, 2.6, z, DB); }  /* SW1, SW2 */
  REF.mpu = box(4, .9, 4, M.chip, 7, 1.45, 10, DB);                                                   /* MPU6050 */
  box(3, .8, 3, M.chip, -6, 1.4, 12, DB); box(2, .6, 1.2, M.chip, 2, 1.3, -11, DB); box(2.4, .6, 1.4, M.chip, -4, 1.3, -12, DB);
  for (let i = 0; i < 8; i++) for (const x of [-11, 11]) ringY(.9, .5, .1, M.gold, x, 1, -8.9 + i * 2.54, DB);  /* header holes */
  const fr = label('▲ FRONT', 13, 0, 44); fr.position.set(5, 1.06, -12.5); DB.add(fr);
  /* underside: ESP32-S2-WROVER, metal can forward, antenna out past the tail */
  REF.module = box(18, .8, 31, M.chip, 0, -.4, 7, DB); box(16, 2.4, 18, M.can, 0, -2, -.5, DB);
  box(18, .9, 9.5, M.black, 0, -.45, 18.6, DB); box(14, .12, 6, M.gold, 0, -.92, 19, DB);
})();
/* LEDs: red at the nose, green and blue at the tail (inferred from the pre-flight notes) */
const LED = {};
[['r', 13.5, -15, 0xff3b2a], ['g', -13.5, 15.5, 0x46e070], ['b', 13.5, 15.5, 0x4a8cff]].forEach(([k, x, z, c]) => {
  const mat = new THREE.MeshBasicMaterial({ color: lin(0x3a3a36) });
  const m = box(2, .8, 1.3, mat, x, 1.4, z, DB);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2; halo.position.set(x, 1.9, z); DB.add(halo);
  LED[k] = { mat, halo, on: lin(c), off: lin(0x3a3a36) };
});
function setLed(k, on) { const L = LED[k]; L.mat.color.copy(on ? L.on : L.off); L.halo.material.opacity = on ? .55 : 0; }

/* ================= parts ================= */
/* A part is a group with poses: [step, {w: [x,y,z], r: [rx,ry,rz]}] on the mat or [step, {l: ..., r: ...}] on the drone.
   The pose used at step s is the last one whose step is <= s. hide: true makes it invisible from that step. */
const parts = [], byKey = {};
function part(key, info, obj, poses) {
  const p = { key, info, obj, poses, att: false, t: 1, from: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, vis: true };
  obj.traverse(o => { o.userData.part = p; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  scene.add(obj); parts.push(p); (byKey[key] = byKey[key] || []).push(p); return p;
}
const E = new THREE.Euler(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), MX = new THREE.Matrix4(), S1 = new THREE.Vector3(1, 1, 1);
function poseAt(p, s) { let cur = p.poses[0][1]; for (const [k, v] of p.poses) if (k <= s) cur = v; return cur; }
function targetWorld(pose, outP, outQ) {
  const r = pose.r || [0, 0, 0]; E.set(r[0], r[1], r[2]); Q.setFromEuler(E);
  if (pose.l) { MX.compose(V.set(pose.l[0], pose.l[1], pose.l[2]), Q, S1).premultiply(D.matrixWorld); MX.decompose(outP, outQ, V); }
  else { outP.set(pose.w[0], pose.w[1], pose.w[2]); outQ.copy(Q); }
}

/* --- panel pieces: motor clips, legs, battery frame --- */
function clipObj() {                         /* C-shaped motor clip, opening outward (+x), stub toward the body (-x) */
  const g = new THREE.Group();
  ringY(6.2, 4.6, 1, M.pcb, 0, 0, 0, g, .75, Math.PI * 2 - .75);
  box(4.4, 1, 3.4, M.pcb, -7.6, .5, 0, g); box(1.6, .1, 2.6, M.gold, -8.4, 1.05, 0, g);
  return g;
}
function legObj() {                          /* upright loop leg in its own xy plane, foot at y = 0 */
  const s = new THREE.Shape(), w = 5.8, h = H;
  s.moveTo(-w, 1.5); s.quadraticCurveTo(-w, 0, -w + 1.5, 0); s.lineTo(w - 1.5, 0); s.quadraticCurveTo(w, 0, w, 1.5); s.lineTo(w, h); s.lineTo(-w, h); s.lineTo(-w, 1.5);
  const hole = new THREE.Path(), iw = 4.2; hole.moveTo(-iw, 2.4); hole.lineTo(iw, 2.4); hole.lineTo(iw, h - 1.2); hole.lineTo(-iw, h - 1.2); hole.lineTo(-iw, 2.4); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); geo.translate(0, 0, -.5);
  const g = new THREE.Group(); mesh(geo, M.pcb, 0, 0, 0, g);
  box(2.2, .1, 1.02, M.gold, -w + 1.1, h - 2, 0, g); box(2.2, .1, 1.02, M.gold, w - 1.1, h - 2, 0, g);
  return g;
}
function frameObj() {                        /* battery frame: sits on the two header rows */
  const s = new THREE.Shape(); s.moveTo(-13.5, -14); s.lineTo(13.5, -14); s.lineTo(13.5, 14); s.lineTo(-13.5, 14); s.lineTo(-13.5, -14);
  const hole = new THREE.Path(); hole.moveTo(-8, -10.5); hole.lineTo(8, -10.5); hole.lineTo(8, 10.5); hole.lineTo(-8, 10.5); hole.lineTo(-8, -10.5); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  const g = new THREE.Group(); mesh(geo, M.pcb, 0, 0, 0, g);
  for (let i = 0; i < 8; i++) for (const x of [-11, 11]) ringY(.9, .5, .1, M.gold, x, 1, -8.9 + i * 2.54, g);
  return g;
}
MOT.slice(1).forEach(m => {
  const kx = m.x, kz = m.z;
  part('clip', 'clip', clipObj(), [
    [0, { w: [kx, 3.7, kz], r: [0, m.th, 0] }],
    [1, { w: [kx + m.ux * 14, 0, kz + m.uz * 14], r: [0, m.th, 0] }],
    [2, { l: [m.x, 0, m.z], r: [0, m.th, 0] }]]);
  const sx = Math.sign(m.x), sz = Math.sign(m.z);
  part('leg', 'leg', legObj(), [
    [0, { w: [sx * 29, 3.7, sz * 11 + 7], r: [-Math.PI / 2, 0, 0] }],
    [1, { w: [sx * 44, .5, sz * 12 + 7], r: [-Math.PI / 2, 0, 0] }],
    [2, { l: [m.x, -H, m.z], r: [0, m.th, 0] }]]);
});
part('frame', 'frame', frameObj(), [[0, { w: [0, 3.7, -33] }], [1, { w: [0, 0, -50] }], [5, { l: [0, 8, 0] }]]);

/* --- rubber rings, motors --- */
const motorObjs = [];
MOT.slice(1).forEach((m, i) => {
  const rr = new THREE.Group(); ringY(4.6, 3.5, 4, M.rubber, 0, 0, 0, rr);
  part('ring', 'ring', rr, [[0, { w: [128, 0, -36 + i * 12] }], [2, { l: [m.x, -2, m.z] }]]);
  /* motor: can, shaft, a white mark on the end cap to show it turning, two leads to the pads */
  const g = new THREE.Group();
  cylY(3.5, 16, M.motor, 0, -1, 0, g, 28); cylY(3.55, 1.2, M.chip, 0, -8.4, 0, g, 28); cylY(2.4, .8, M.shaft, 0, 7.4, 0, g);
  const rot = new THREE.Group(); rot.position.y = 7; g.add(rot);
  cylY(.4, 3.4, M.shaft, 0, 1.6, 0, rot); box(2.2, .4, .6, M.wW, 1.1, .9, 0, rot);
  const [cp, cn] = m.cw ? [M.wR, M.wB] : [M.wW, M.wK];
  /* leads leave the bottom of the can on the body side and climb to the pads (motor-local coords) */
  const bx = -m.ux, bz = -m.uz, tx = -m.uz, tz = m.ux;
  for (const [sd, mat] of [[1, cp], [-1, cn]]) {
    const o = [tx * sd * .9, tz * sd * .9];
    tube([[bx * 3.2 + o[0], -8.5, bz * 3.2 + o[1]], [bx * 6 + o[0], -7, bz * 6 + o[1]], [bx * 9 + o[0], -1.5, bz * 9 + o[1]], [bx * 11 + o[0], 1.15, bz * 11 + o[1]]], .32, mat, g);
  }
  const mp = part('motor', 'motor', g, [[0, { w: [100, 3.6, -36 + i * 12], r: [0, 0, Math.PI / 2] }], [3, { l: [m.x, 0, m.z] }]]);
  mp.m = m; mp.rot = rot; motorObjs[m.n] = mp;
});

/* --- propellers --- */
function bladeGeo() {
  const s = new THREE.Shape();
  s.moveTo(1.6, -1.6); s.bezierCurveTo(6, -3.4, 16, -3.6, 22.2, -1.6); s.quadraticCurveTo(23.4, 0, 22.2, 1.4);
  s.bezierCurveTo(16, 2.4, 6, 2.6, 1.6, 1.6); s.lineTo(1.6, -1.6);
  const g = new THREE.ExtrudeGeometry(s, { depth: .5, bevelEnabled: false, curveSegments: 16 }); g.translate(0, 0, -.25); g.rotateX(-Math.PI / 2);
  return g;
}
const BLADE = bladeGeo();
/* type A is pitched for clockwise (seen from above) and B for counter-clockwise: the leading edge sits higher */
function propObj(type) {
  const g = new THREE.Group(), mat = type === 'A' ? M.propA : M.propB, pitch = .32 * (type === 'A' ? -1 : 1);
  for (const a of [0, Math.PI]) { const arm = new THREE.Group(); arm.rotation.y = a; g.add(arm); const b = new THREE.Mesh(BLADE, mat); b.rotation.x = pitch; arm.add(b); }
  cylY(2.3, 4, mat, 0, 0, 0, g); cylY(.9, 1, mat, 0, 2.3, 0, g);
  const l = label(type, 4, 0, 46, type === 'A' ? '#ffd9cf' : '#bdb9b0'); l.position.set(0, 2.85, 0); g.add(l);
  const disc = new THREE.Mesh(new THREE.CircleGeometry(23, 40), M.disc); disc.rotation.x = -Math.PI / 2; disc.visible = false; g.add(disc); g.userData.disc = disc;
  return g;
}
/* props lying on the mat; each slot on a motor has its own prop that shows the chosen type */
const tableProps = { A: [], B: [] };
[['A', -100, -36], ['A', -100, -10], ['B', -100, 16], ['B', -100, 42]].forEach(([t, x, z]) => {
  const p = part('prop' + t, 'prop' + t, propObj(t), [[0, { w: [x, 2, z], r: [0, .4, 0] }]]); tableProps[t].push(p);
});
const slots = [];      /* slots[n] = { type: null|'A'|'B', objA, objB, spin } */
MOT.slice(1).forEach(m => {
  const s = { m, type: null, ang: 0, objs: {} };
  for (const t of ['A', 'B']) {
    const o = propObj(t); o.visible = false; D.add(o); o.position.set(m.x, 10.3, m.z);
    o.traverse(c => { c.userData.part = { key: 'prop' + t, info: 'prop' + t }; if (c.isMesh) c.castShadow = true; });
    s.objs[t] = o;
  }
  slots[m.n] = s;
});
/* spin arrows above each motor */
function arrowObj(cw) {
  const g = new THREE.Group(), r = 12, a0 = .3, a1 = 5.2, sg = cw ? 1 : -1, pts = [];
  for (let i = 0; i <= 30; i++) { const a = a0 + (a1 - a0) * i / 30; pts.push([Math.cos(a) * r, 0, sg * Math.sin(a) * r]); }
  tube(pts, .55, cw ? M.arrowCW : M.arrowCCW, g);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.7, 4.4, 12), cw ? M.arrowCW : M.arrowCCW);
  const e = a1, tan = new THREE.Vector3(-Math.sin(e), 0, sg * Math.cos(e)).normalize();
  cone.position.set(Math.cos(e) * r, 0, sg * Math.sin(e) * r); cone.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), tan); g.add(cone);
  return g;
}
const arrows = [];
MOT.slice(1).forEach(m => { const a = arrowObj(m.cw); a.position.set(m.x, 17, m.z); a.visible = false; D.add(a); arrows[m.n] = a; });

/* --- battery with its lead, header strips, guards, charger, USB cable --- */
(function () {
  const g = new THREE.Group();
  box(17, 6.2, 22, M.cell, 0, 0, 0, g); box(17.2, 1.2, 22.2, M.cellEdge, 0, -2.6, 0, g);
  box(12, .4, 3, M.white, 0, 3.2, 4, g);
  /* lead: from the front face to the socket on the board (battery-local; battery sits at (0, 4.3, 2)) */
  tube([[-3, 0, -11], [-5, .5, -14.5], [-10, 1, -13.5], [-13.2, 0, -11.5]], .55, M.wR, g);
  tube([[-1.5, 0, -11], [-4, -.2, -15.2], [-10.5, -.3, -14.6], [-13.2, -1, -11.8]], .55, M.wK, g);
  box(5.8, 3.6, 3, M.white, -13.2, -.5, -12.4, g);
  part('battery', 'battery', g, [[0, { w: [100, 3.2, 52], r: [0, .3, 0] }], [5, { l: [0, 4.3, 2] }]]);
})();
function headerObj() { const g = new THREE.Group(); box(2.5, 2.5, 20.3, M.black, 0, 1.25, 0, g); for (let i = 0; i < 8; i++) box(.64, 12, .64, M.gold, 0, 4, -8.9 + i * 2.54, g); return g; }
part('header', 'header', headerObj(), [[0, { w: [-4, 1.3, 75], r: [0, 0, Math.PI / 2] }], [5, { l: [-11, 1, 0] }]]);
part('header', 'header', headerObj(), [[0, { w: [-4, 1.3, 84], r: [0, 0, Math.PI / 2] }], [5, { l: [11, 1, 0] }]]);
(function () {
  const g = new THREE.Group(); box(25, 1, 17, M.blue, 0, .5, 0, g); box(6, 2.4, 6, M.chip, 2, 1.7, 0, g); box(7.6, 2.6, 5.6, M.silver, -10, 2.3, 0, g);
  box(2, .6, 1.2, M.chip, 7, 1.3, 5, g); box(2, .6, 1.2, M.chip, 7, 1.3, -5, g);
  tube([[12, 1.2, -2], [20, 1.2, -4], [27, .8, 2], [31, .8, 8]], .55, M.wR, g); tube([[12, 1.2, 2], [19, 1.2, 4], [25, .8, 9], [29, .8, 13]], .55, M.wK, g);
  part('charger', 'charger', g, [[0, { w: [-110, 0, 70], r: [0, -.2, 0] }]]);
})();
function guardObj() {                         /* in its own frame: +x points away from the body */
  const g = new THREE.Group();
  const t = new THREE.Mesh(new THREE.TorusGeometry(30, .9, 8, 72), M.guard); t.rotation.x = Math.PI / 2; t.position.y = 10; g.add(t);
  ringY(6.6, 4.8, 4, M.guard, 0, -2, 0, g);
  for (const a of [-1.05, 0, 1.05]) {
    const c = Math.cos(a), s = Math.sin(a);
    tube([[c * 6.4, 1, s * 6.4], [c * 18, 6, s * 18], [c * 29.5, 10, s * 29.5]], .75, M.guard, g);
    tube([[c * 29.5, 10, s * 29.5], [c * 29.5, 1, s * 29.5]], .7, M.guard, g);
  }
  return g;
}
const guardParts = [];
MOT.slice(1).forEach((m, i) => {
  guardParts.push(part('guard', 'guard', guardObj(), [[0, { w: [-120 + i * 80, 3, -125] }], [7, { l: [m.x, 0, m.z], r: [0, m.th, 0] }]]));
});
(function () {
  const g = new THREE.Group(); box(8.6, 3.6, 7, M.black, 0, 0, 0, g); box(6, 1.8, 4, M.silver, -5.5, 0, 0, g);
  tube([[4, 0, 0], [16, -2, 0], [40, -10, 6], [80, -16, 10], [130, -17, 4]], 1.6, M.black, g);
  part('usb', 'usbcable', g, [[0, { w: [160, 2, -20], hide: true }], [6, { l: [24.6, 2.3, -6] }], [7, { w: [160, 2, -20], hide: true }]]);
})();

/* ================= part info ================= */
const INFO = {
  board: ['主控板', 'ESP32-S2-Drone V1.2', '整片電路板就是機架。正面有電池插座、USB、兩顆按鍵、MPU6050 和 LED；背面是 ESP32-S2-WROVER 模組，天線朝機尾。', 'The board is the frame. On top: battery socket, USB, two buttons, the MPU6050 and the LEDs; underneath, the ESP32-S2-WROVER module with its antenna toward the tail.'],
  module: ['ESP32-S2-WROVER 模組', 'ESP32-S2 module', '飛機的大腦：跑飛控程式、處理感測器、用 Wi-Fi 和手機連線。在主板背面，金屬殼後面那一截是天線，不要用手壓或貼東西。', 'The brain: runs the flight controller, reads the sensors and talks to the phone over Wi-Fi. It sits under the board; the stub behind the metal can is the antenna, so keep fingers and tape off it.'],
  mpu: ['MPU6050 六軸感測器', 'IMU', '三軸加速度計加三軸陀螺儀，讓飛機知道自己傾斜多少、轉多快。接 I2C0：SDA <code>GPIO11</code>、SCL <code>GPIO10</code>，中斷 <code>GPIO12</code>。', 'Three-axis accelerometer and gyroscope: how far the drone leans and how fast it turns. On I2C0: SDA GPIO11, SCL GPIO10, interrupt GPIO12.'],
  motor: ['716 空心杯馬達', 'Coreless motor', '直徑 7 mm、長 16 mm 的有刷直流馬達，由板上的 MOSFET 用 PWM 控制轉速。M1–M4 分別接 <code>GPIO5</code>、<code>6</code>、<code>3</code>、<code>4</code>。', 'Brushed DC motor, 7 mm × 16 mm, speed set by PWM through a MOSFET on the board. M1–M4 on GPIO5, 6, 3 and 4.'],
  ring: ['馬達橡膠圈', 'Rubber ring', '套在馬達外面再塞進馬達夾，吸收震動，也讓馬達卡緊不晃。震動太大，MPU6050 的讀數會很亂。', 'Goes round the motor inside the clip, damping vibration and holding it tight. Too much vibration and the MPU6050 readings turn to noise.'],
  propA: ['螺旋槳 A', '46 mm prop A', '這套件裡是紅色的兩支。葉片的斜向和 B 相反。', 'The two red ones in this kit. The blades lean the opposite way to B.'],
  propB: ['螺旋槳 B', '46 mm prop B', '這套件裡是黑色的兩支。葉片的斜向和 A 相反。', 'The two black ones in this kit. The blades lean the opposite way to A.'],
  battery: ['1S 鋰聚合物電池', '300 mAh LiPo', '一顆電芯，3.7 V，充飽 4.2 V。主板用 <code>GPIO2</code> 量電池電壓的一半（VBAT ÷ 2）。不要刺破、壓扁或放到完全沒電。', 'One cell, 3.7 V, 4.2 V when full. The board reads half the battery voltage on GPIO2. Never puncture, crush or run it flat.'],
  charger: ['1S 充電板', '1S charger', '只用來幫電池充電，不裝上飛機。充電時要有人看著。', 'Only for charging the cell; it does not fly. Stay with it while it charges.'],
  header: ['8 Pin 排針', '8-pin header', '兩排焊在主板上，是擴充接頭（I2C、SPI、蜂鳴器），也撐住電池框。', 'Two rows soldered to the board: the extension connector (I2C, SPI, buzzer), and the posts that hold the battery frame.'],
  leg: ['腳架', 'Leg', '原本連在主板兩側，折下來直立插在機臂末端。四支高度一致，飛機放在桌上才會平。', 'Snapped off the sides of the panel and stood upright at the arm ends. Four equal legs keep the drone level on the table.'],
  clip: ['馬達夾', 'Motor clip', 'C 形的小板子，接在機臂末端，夾住橡膠圈和馬達。', 'A C-shaped piece at the end of each arm that grips the rubber ring and the motor.'],
  frame: ['電池框', 'Battery frame', '原本連在主板前面，折下來後套在排針上，把電池壓在主板上。', 'Snapped off the front of the panel; it sits on the headers and holds the battery down.'],
  guard: ['保護罩', 'Guard', '選配。套在馬達夾外，擋住槳尖，撞到牆或手時保護槳和人。', 'Optional. Clips round the motor mount and rings the prop, protecting prop and people from bumps.'],
  usbcable: ['USB 線', 'USB cable', '接電腦燒錄韌體、看序列埠訊息。燒完拔掉再飛。', 'From the computer, for flashing firmware and reading the serial log. Unplug it before flying.']
};
/* picking the board finds its sub-areas by position */
function boardInfo(local) {
  if (local.y < -.2) return 'module';
  if (Math.abs(local.x - 7) < 4 && Math.abs(local.z - 10) < 4 && local.y > 1) return 'mpu';
  return 'board';
}
DB.traverse(o => { o.userData.part = { key: 'board', info: 'board', isBoard: true }; if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });

/* ================= steps ================= */
const STEPS = [
  { k: '零件', en: 'Parts', t: '認識零件', te: 'Meet the parts',
    p: '整套零件攤在切割墊上。點 3D 裡的零件，或點下面的名稱，看它叫什麼、做什麼。可以拖曳旋轉、雙指縮放，按「底面」看主板背面。',
    pe: 'The kit is laid out on the mat. Tap a part in 3D, or a name below, to see what it is and does. Drag to orbit, pinch to zoom, and press Under to see the bottom of the board.',
    li: [['主板中間那片就是飛機本身，四周的小零件都還連在它身上。', 'The middle of the panel is the drone itself; the small pieces round it are still attached.'],
         ['充電板只用來充電，不會裝上飛機。', 'The charger only charges; it never flies.']],
    cam: [[0, 0, -5], [0, 400, 230]] },
  { k: '折板', en: 'Snap', t: '分離 PCB', te: 'Snap the panel apart',
    p: '機臂末端的四個 C 形馬達夾、兩側四支腳架和前面的電池框，出廠時和主板連在同一片電路板上。沿著連接點輕輕上下折，把它們分開。',
    pe: 'The four C-shaped motor clips at the arm ends, the four legs at the sides and the battery frame in front come joined to the board in one panel. Bend gently up and down at each joint to free them.',
    li: [['用手指壓住機臂根部再折，機臂很細，不要讓力氣傳到主板上。', 'Hold the arm near the joint while you bend; the arms are thin, so keep the force off the board.', 'warn'],
         ['用斜口鉗剪斷連接點比硬折安全。', 'Cutting the joints with side cutters is safer than forcing them.'],
         ['折下來的毛邊用砂紙磨平，免得刮手、刮破電線。', 'Sand the burrs smooth so they don’t cut fingers or wires.']],
    cam: [[0, 0, -6], [50, 290, 250]] },
  { k: '腳架', en: 'Legs', t: '安裝腳架', te: 'Fit the legs',
    p: '四支腳架直立插進機臂末端，接上 C 形馬達夾，再把橡膠圈塞進馬達夾。',
    pe: 'Stand the four legs upright in the arm ends, fit the C-shaped clips, then press a rubber ring into each clip.',
    li: [['四支腳架要插到一樣深。開機時飛機要放平才能校正，腳一長一短，校正就是歪的。', 'Push all four legs in equally. The drone calibrates on power-up while sitting still, so an uneven leg means a tilted calibration.', 'warn'],
         ['橡膠圈要壓到底，等一下馬達才夾得緊。', 'Seat the rubber rings fully so the motors grip.']],
    cam: [[0, 10, 0], [120, 120, 200]] },
  { k: '馬達', en: 'Motors', t: '焊接電機', te: 'Solder the motors',
    p: '馬達從上往下穿過橡膠圈，兩條線沿著機臂拉到焊點焊好。對角的兩顆同一個方向轉：M1、M3 逆時針，M2、M4 順時針。',
    pe: 'Push each motor down through its rubber ring and run the two leads along the arm to the pads. Diagonal motors turn the same way: M1 and M3 counter-clockwise, M2 and M4 clockwise.',
    li: [['7 mm 空心杯馬達常用線色分轉向：紅＋藍－是順時針，白＋黑－是逆時針。這是常見慣例，請以手上的套件為準。', 'A common convention marks direction by colour: red + / blue − clockwise, white + / black − counter-clockwise. Check against the kit in your hands.'],
         ['有刷馬達正負接反就會反轉。焊之前先不裝槳，短暫通電看轉向，按下面的「試轉」看看應該怎麼轉。', 'A brushed motor reverses if its leads are swapped. With no props on, power it briefly and check; press Spin below to see which way each should turn.', 'warn'],
         ['烙鐵碰一下就好，別燙到馬達外殼和橡膠圈。', 'Touch and go with the iron; keep it off the motor can and the rubber ring.']],
    cam: [[0, 10, 0], [110, 120, 180]] },
  { k: '槳', en: 'Props', t: '安裝螺旋槳', te: 'Fit the propellers',
    p: '看每顆馬達上方的箭頭（橘色順時針、藍色逆時針），替它選 A 槳或 B 槳。四支都選好，按「試飛」看結果。',
    pe: 'Read the arrow over each motor (orange clockwise, blue counter-clockwise) and choose an A or a B prop for it. With all four chosen, press Test hover.',
    li: [['槳的葉片是斜的。湊近看：槳轉過去時，前緣要比後緣高，才會把空氣往下撥。', 'The blades are pitched. Look closely: as the prop turns, the leading edge must ride higher than the trailing edge to push air down.'],
         ['裝槳時用手指捏住馬達，不要把力氣壓在馬達軸上。', 'Hold the motor while pressing the prop on; don’t load the shaft.', 'warn']],
    cam: [[0, 12, 0], [0, 250, 180]] },
  { k: '電池', en: 'Battery', t: '安裝電池', te: 'Fit the battery',
    p: '兩排排針焊在主板上，電池放在中間，電池框從上面套進排針壓住電池。最後把插頭插進左前方的白色插座。',
    pe: 'Solder the two header rows to the board, set the battery between them and press the frame down over the pins to hold it. Plug the lead into the white socket at front left.',
    li: [['插頭有方向，紅線是正極。插不進去就翻面，不要硬塞。', 'The plug is keyed; red is positive. If it won’t go, turn it over rather than forcing it.', 'warn'],
         ['電線收好，不要碰到槳。', 'Tuck the lead away from the props.'],
         ['鋰電池不要刺破、壓扁、彎折，也不要放到完全沒電；充電時要有人看著。', 'Never puncture, crush or bend the cell or run it flat, and stay with it while it charges.', 'warn']],
    cam: [[0, 14, 0], [-100, 130, 150]] },
  { k: '開機', en: 'Power', t: '燒錄與開機', te: 'Flash and power up',
    p: '用 USB 線接電腦，在 ESP-IDF 裡把韌體燒進去：目標設成 esp32s2，就會自動選這塊板子。燒完拔掉 USB，把飛機放平，再接電看燈號。',
    pe: 'Connect USB and flash the firmware from ESP-IDF; setting the target to esp32s2 selects this board automatically. Unplug USB, set the drone down level and power it up, watching the lights.',
    li: [['<code>idf.py set-target esp32s2</code>，再 <code>idf.py flash</code>。', '<code>idf.py set-target esp32s2</code>, then <code>idf.py flash</code>.'],
         ['接電後先別動它：藍燈慢閃是感測器在校正，這時一動，水平就校歪了。', 'Leave it alone after power-up: a slow blue blink means the sensors are calibrating, and moving it now skews the level.', 'warn']],
    cam: [[0, 12, 0], [150, 100, 90]] },
  { k: '試飛', en: 'Fly', t: '保護罩與起飛前', te: 'Guards and pre-flight',
    p: '第一次飛、在室內飛，建議裝上保護罩。照官方的起飛前檢查一項一項確認，全部勾完再試飛。',
    pe: 'For first flights and flying indoors, fit the guards. Work through the official pre-flight check and tick every item before the test hover.',
    li: [],
    cam: [[0, 14, 0], [130, 150, 230]] }
];
const CHECK = [
  ['機頭朝前、尾部天線朝向自己', 'Nose forward, tail antenna toward you'],
  ['放在水平面上，等機身穩定才接電', 'On a level surface; power up once it is still'],
  ['確認畫面上的水平是平的', 'Check the app shows it level'],
  ['連線後機尾綠燈快閃', 'Green at the tail blinks fast once connected'],
  ['機頭紅燈沒有亮（亮代表電量不足）', 'The red at the nose is off (on means low battery)'],
  ['先不解鎖，確認油門、橫滾、俯仰、偏航方向正確', 'Disarmed, check throttle, roll, pitch and yaw respond the right way'],
  ['周圍沒有人、沒有易碎物，才解鎖起飛', 'Arm only with nobody and nothing fragile nearby']
];

/* ================= state ================= */
let step = 0, guardsOn = true, motorSpin = false, sel = null, tagTimer = 0;
const checks = CHECK.map(() => false);
const test = { on: false, t: 0, mode: '', k: null, wrong: [] };
const led = { mode: 'off', t: 0 };
let Dy = 3.7, DyFrom = 3.7, Dt = 1;
let camAnim = null, view = 'auto';

function dTarget(s) { return s >= 2 ? H : 3.7; }
function partTarget(p, s) {
  if (p.key === 'guard') return s >= 7 && guardsOn ? p.poses[1][1] : p.poses[0][1];
  return poseAt(p, s);
}
function snapAll() { D.updateMatrixWorld(true); parts.forEach(p => { p.t = 1; }); }
function goStep(s, instant) {
  s = clamp(s, 0, STEPS.length - 1);
  const prev = step; step = s;
  if (s !== 4 && s !== 7) stopTest();
  if (s !== 3) motorSpin = false;
  if (s < 6) led.mode = 'off'; else if (s === 6 && prev !== 6) { led.mode = 'off'; }
  if (s === 7 && led.mode === 'off') { led.mode = 'link'; led.t = 0; }
  retarget(instant);
  if (view === 'auto') flyCam(STEPS[s].cam, instant);
  render(); sel = null; showTag(null);
  try { history.replaceState(null, '', '#s' + (s + 1)); } catch (e) {}
}
function retarget(instant) {
  D.updateMatrixWorld(true);
  DyFrom = D.position.y; Dt = instant ? 1 : 0; if (instant) { Dy = dTarget(step); D.position.y = Dy; D.updateMatrixWorld(true); }
  for (const p of parts) {
    p.from.p.copy(p.obj.position); p.from.q.copy(p.obj.quaternion); p.t = instant ? 1 : 0;
  }
  hideTableProps();
}
function hideTableProps() {      /* as many props leave the mat as are on the drone */
  const used = { A: 0, B: 0 }; if (step >= 4) for (let n = 1; n <= 4; n++) if (slots[n].type) used[slots[n].type]++;
  for (const t of ['A', 'B']) tableProps[t].forEach((p, i) => { p.hidden = i < used[t]; });
}
function flyCam(c, instant) {
  const tg = new THREE.Vector3(...c[0]), ps = new THREE.Vector3(...c[1]);
  if (instant) { ctl.target.copy(tg); cam.position.copy(ps); camAnim = null; return; }
  camAnim = { t: 0, ft: ctl.target.clone(), fp: cam.position.clone(), tt: tg, tp: ps };
}
ctl.addEventListener('start', () => { camAnim = null; });

/* ================= panel ================= */
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function buildDots() {
  $('#dots').innerHTML = STEPS.map((s, i) => `<button data-s="${i}">${String(i + 1).padStart(2, '0')}<small>${s.k}</small></button>`).join('');
  $('#dots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) goStep(+b.dataset.s); });
}
function render() {
  const S = STEPS[step];
  $$('#dots button').forEach((b, i) => { b.classList.toggle('done', i < step); if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  $('#stepNo').textContent = `${step + 1} / ${STEPS.length}`;
  $('#card').innerHTML = `<h2><small>${String(step + 1).padStart(2, '0')} · ${S.te}</small>${S.t}</h2><p>${S.p}</p><p class="e">${S.pe}</p>` +
    (S.li.length ? '<ul>' + S.li.map(l => `<li${l[2] ? ' class="warn"' : ''}>${l[0]}<small>${l[1]}</small></li>`).join('') + '</ul>' : '');
  $('#prevBtn').disabled = step === 0;
  $('#nextBtn').disabled = step === STEPS.length - 1;
  renderTool();
}
function replayBtn() { return `<button class="sbtn" data-act="replay">重播這一步<small>Replay</small></button>`; }
function renderTool() {
  const T = $('#tool');
  if (step === 0) {
    const keys = ['board', 'module', 'mpu', 'motor', 'ring', 'propA', 'propB', 'clip', 'leg', 'frame', 'battery', 'header', 'charger', 'guard'];
    T.innerHTML = `<h3>零件 Parts<span>點一下 Tap</span></h3><div class="chips" id="pchips">${keys.map(k => `<button data-k="${k}" aria-pressed="${sel === k}">${INFO[k][0]}</button>`).join('')}</div><div class="info" id="pinfo">${infoHTML(sel)}</div>`;
    return;
  }
  if (step === 3) {
    T.innerHTML = `<h3>轉向 Spin<span>不裝槳 Props off</span></h3>
      <div class="row"><button class="sbtn ${motorSpin ? 'pri' : ''}" data-act="spin">${motorSpin ? '停止' : '試轉'}<small>${motorSpin ? 'Stop' : 'Spin'}</small></button>${replayBtn()}</div>
      <p class="hint" style="margin:8px 0 0;font-size:12.5px;color:var(--s-dim)">橘色箭頭＝順時針（從上往下看），藍色＝逆時針。馬達頂端的白色小記號跟著轉。<br>Orange = clockwise seen from above, blue = counter-clockwise. The white mark on each motor turns with it.</p>`;
    return;
  }
  if (step === 4) {
    const all = [1, 2, 3, 4].every(n => slots[n].type);
    T.innerHTML = `<h3>選槳 Choose<span>A 紅 · B 黑</span></h3><div class="props">${[4, 1, 3, 2].map(n => slotHTML(n)).join('')}</div>
      <div class="row"><button class="sbtn pri" data-act="hover" ${all ? '' : 'disabled'}>試飛<small>Test hover</small></button><button class="sbtn" data-act="clear">全部拆下<small>Clear</small></button><button class="sbtn" data-act="hint">提示<small>Hint</small></button></div>
      <p class="hint" id="phint" hidden style="margin:8px 0 0;font-size:12.5px;color:var(--s-dim)"></p>`;
    return;
  }
  if (step === 6) {
    T.innerHTML = `<h3>燈號 Lights<span id="ledState">${ledText()}</span></h3>
      <div class="leds"><span><i id="lr"></i>紅 R · GPIO8</span><span><i id="lg"></i>綠 G · GPIO9</span><span><i id="lb"></i>藍 B · GPIO7</span></div>
      <div class="row"><button class="sbtn pri" data-act="boot">接電開機<small>Power on</small></button><button class="sbtn" data-act="link">連上 App<small>Connect</small></button><button class="sbtn" data-act="low">電量低<small>Low battery</small></button></div>`;
    return;
  }
  if (step === 7) {
    const all = [1, 2, 3, 4].every(n => slots[n].type);
    T.innerHTML = `<h3>保護罩 Guards</h3><div class="chips"><button data-act="guard" data-v="1" aria-pressed="${guardsOn}">裝上<small>On</small></button><button data-act="guard" data-v="0" aria-pressed="${!guardsOn}">不裝<small>Off</small></button></div>
      <h3 style="margin-top:14px">起飛前檢查 Pre-flight<span>${checks.filter(Boolean).length} / ${CHECK.length}</span></h3>
      ${CHECK.map((c, i) => `<label class="check"><input type="checkbox" data-ck="${i}" ${checks[i] ? 'checked' : ''}><span>${c[0]}</span><small>${c[1]}</small></label>`).join('')}
      <div class="row"><button class="sbtn pri" data-act="hover" ${all ? '' : 'disabled'}>試飛<small>Test hover</small></button></div>
      ${all ? '' : '<p class="hint" style="margin:8px 0 0;font-size:12.5px;color:var(--s-dim)">還沒裝槳，回到第 5 步選槳。<br>No props yet; go back to step 5.</p>'}`;
    return;
  }
  T.innerHTML = `<h3>動畫 Animation</h3><div class="row">${replayBtn()}</div>`;
}
function infoHTML(k) {
  if (!k || !INFO[k]) return '<p class="e" style="margin:0">還沒選零件。Nothing selected yet.</p>';
  const I = INFO[k]; return `<b>${I[0]}<small>${I[1]}</small></b><p>${I[2]}</p><p class="e">${I[3]}</p>`;
}
function slotHTML(n) {
  const s = slots[n], m = s.m, st = s.type ? (s.type === m.prop ? 'ok' : '') : '';
  return `<div class="pslot ${test.on && test.done && s.type && s.type !== m.prop ? 'bad' : ''}" data-n="${n}"><div class="h"><b>M${n}</b><i class="${m.cw ? 'cw' : 'ccw'}">${m.cw ? '↻ 順時針 CW' : '↺ 逆時針 CCW'}</i></div><div class="h"><span>${m.pos}</span></div>
    <div class="ab"><button class="a" data-n="${n}" data-t="A" aria-pressed="${s.type === 'A'}">A</button><button class="b" data-n="${n}" data-t="B" aria-pressed="${s.type === 'B'}">B</button></div></div>`;
}
function ledText() { return { off: '未接電 Off', boot: '開機中 Booting', link: '已連線 Connected', low: '電量低 Low battery' }[led.mode]; }

$('#tool').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.k) { select(b.dataset.k); return; }
  const act = b.dataset.act;
  if (b.dataset.t) { setSlot(+b.dataset.n, slots[+b.dataset.n].type === b.dataset.t ? null : b.dataset.t); return; }
  if (act === 'replay') { const s = step; goStep(Math.max(0, s - 1), true); setTimeout(() => goStep(s), 120); return; }
  if (act === 'spin') { motorSpin = !motorSpin; renderTool(); return; }
  if (act === 'clear') { stopTest(); for (let n = 1; n <= 4; n++) slots[n].type = null; hideTableProps(); renderTool(); showTag(null); return; }
  if (act === 'hint') { const h = $('#phint'); h.hidden = false; h.innerHTML = '從上往下看，A 槳順時針轉時前緣在上、會往下吹；B 槳正好相反。所以 A 配順時針的馬達，B 配逆時針。<br>Seen from above, an A prop turning clockwise leads with its high edge and blows down; B is the mirror image. So A goes on the clockwise motors, B on the counter-clockwise ones.'; return; }
  if (act === 'hover') { startTest(); return; }
  if (act === 'boot' || act === 'link' || act === 'low') { led.mode = act; led.t = 0; const s = $('#ledState'); if (s) s.textContent = ledText(); return; }
  if (act === 'guard') { guardsOn = b.dataset.v === '1'; retarget(false); renderTool(); return; }
});
$('#tool').addEventListener('change', e => { const c = e.target.closest('input[data-ck]'); if (c) { checks[+c.dataset.ck] = c.checked; renderTool(); } });
$('#prevBtn').addEventListener('click', () => goStep(step - 1));
$('#nextBtn').addEventListener('click', () => goStep(step + 1));

function setSlot(n, t) {
  stopTest();
  const s = slots[n]; const prev = s.type;
  if (t) { const used = [1, 2, 3, 4].filter(k => k !== n && slots[k].type === t).length; if (used >= 2) { showTag(`套件裡 ${t} 槳只有兩支`, `The kit has only two ${t} props`, 'bad'); return; } }
  s.type = t;
  if (t) {                       /* fly the new prop in from where it lay on the mat */
    const o = s.objs[t]; const tp = tableProps[t].find(p => !p.hidden);
    s.fly = { t: 0, from: tp ? tp.obj.position.clone() : null };
  }
  hideTableProps();
  renderTool();
}

/* ================= test hover ================= */
function startTest() {
  const wrong = [1, 2, 3, 4].filter(n => slots[n].type !== slots[n].m.prop);
  test.on = true; test.t = 0; test.done = false; test.wrong = wrong;
  if (!wrong.length) { test.mode = 'ok'; }
  else if (wrong.length === 4) test.mode = 'all';
  else {
    const w = new THREE.Vector3(); wrong.forEach(n => w.add(new THREE.Vector3(MOT[n].x, 0, MOT[n].z)));
    if (w.length() < 1) test.mode = 'diag';
    else { test.mode = 'tip'; test.k = new THREE.Vector3(0, 1, 0).cross(w).normalize(); }
  }
  camAnim = null; if (view === 'auto') flyCam([[0, 40, 0], [150, 150, 260]]);
  showTag('推力 Thrust…', 'spinning up', '');
}
function stopTest() { if (!test.on) return; test.on = false; D.rotation.set(0, 0, 0); D.position.set(0, dTarget(step), 0); }
function testMsg() {
  const ws = test.wrong.map(n => 'M' + n).join('、');
  switch (test.mode) {
    case 'ok': return ['四支都對：每支都往下吹，對角的扭矩互相抵消，平穩離地。', 'All four right: every prop blows down and the diagonal torques cancel, so it lifts off level.', 'good'];
    case 'all': return ['四支全裝反：全部往上吹，飛機被壓在桌上起不來。', 'All four reversed: every prop blows up and the drone is pressed to the table.', 'bad'];
    case 'diag': return [`${ws} 裝反：對角兩支往上吹、兩支往下吹，推力剛好抵消，飛不起來。`, `${ws} reversed: two diagonal props blow up and two blow down; the thrust cancels and it never lifts.`, 'bad'];
    default: return [`${ws} 裝反：那一角往上吹，不但不升反而被往下壓，飛機一起飛就朝 ${ws} 那邊翻過去。`, `${ws} reversed: that corner blows upward and is pushed down instead of lifted, so the drone flips toward ${ws} on take-off.`, 'bad'];
  }
}
function updateTest(dt) {
  if (!test.on) return;
  test.t += dt; const t = test.t, base = dTarget(step);
  D.rotation.set(0, 0, 0);
  if (test.mode === 'ok') {
    const up = t < 1 ? 0 : t < 2.6 ? ease((t - 1) / 1.6) * 70 : t < 5 ? 70 + Math.sin((t - 2.6) * 2.4) * 2.2 : 70 * (1 - ease(clamp((t - 5) / 1.6, 0, 1)));
    D.position.y = base + up; D.rotation.z = Math.sin(t * 1.7) * .02 * (t > 1 && t < 6.6 ? 1 : 0);
    if (t > 7) finishTest();
  } else if (test.mode === 'tip') {
    const a = t < 1 ? 0 : clamp((t - 1) / .7, 0, 1);
    const ang = ease(a) * 1.45, lift = Math.sin(a * Math.PI) * 10;
    D.position.y = base + lift + Math.sin(ang) * 10; if (ang) D.quaternion.setFromAxisAngle(test.k, ang);
    if (t > 4.2) finishTest();
  } else {
    D.position.y = base + (t > 1 ? Math.sin(t * 40) * .25 : 0);
    if (test.mode === 'all') D.position.y = base - (t > 1 ? .6 : 0);
    if (t > 3.5) finishTest();
  }
  if (t > 1.05 && !test.done) { test.done = true; const m = testMsg(); showTag(m[0], m[1], m[2], 9); if (step === 4) renderTool(); }
}
function finishTest() { test.on = false; D.rotation.set(0, 0, 0); D.position.y = dTarget(step); }

/* ================= tag / picking ================= */
function showTag(zh, en, cls, sec) {
  const T = $('#tag'); if (!zh) { T.hidden = true; return; }
  T.className = 'ov tag ' + (cls || ''); T.innerHTML = `<b>${zh}</b>${en ? `<small>${en}</small>` : ''}`; T.hidden = false;
  clearTimeout(tagTimer); if (sec) tagTimer = setTimeout(() => { T.hidden = true; }, sec * 1000);
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(); let down = null;
const boxHelper = new THREE.BoxHelper(undefined, 0xff6b4f); boxHelper.visible = false; scene.add(boxHelper);
let selObj = null;
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 6) { down = null; return; } down = null;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1);
  ray.setFromCamera(ndc, cam);
  const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  const hits = ray.intersectObjects(scene.children, true).filter(h => h.object.userData.part && h.object.material && h.object.material.depthWrite !== false && shown(h.object));
  if (!hits.length) { select(null); return; }
  const h = hits[0], pp = h.object.userData.part;
  let k = pp.info, obj = h.object;
  if (pp.isBoard) { k = boardInfo(DB.worldToLocal(h.point.clone())); obj = REF[k] || DB; }
  else { while (obj.parent && obj.parent !== scene && obj.parent !== D) obj = obj.parent; }
  select(k, obj);
});
function select(k, obj) {
  sel = k || null;
  if (k && !obj) { const p = (byKey[k] || [])[0]; obj = k === 'board' ? DB : REF[k] ? REF[k] : p ? p.obj : null; if (k.startsWith('prop')) { const t = k.slice(4); const vis = tableProps[t].find(p => !p.hidden); obj = vis ? vis.obj : slots.slice(1).map(s => s.objs[t]).find(o => o.visible) || null; } }
  selObj = obj || null; boxHelper.visible = !!selObj; if (selObj) boxHelper.setFromObject(selObj);
  if (k) showTag(INFO[k][0], INFO[k][1], '', 0); else showTag(null);
  if (step === 0) { $$('#pchips button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.k === sel))); const pi = $('#pinfo'); if (pi) pi.innerHTML = infoHTML(sel); }
}

/* ================= view, expand ================= */
$('#viewSeg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; view = b.dataset.v; $$('#viewSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  if (view === 'auto') flyCam(STEPS[step].cam);
  else if (view === 'top') flyCam([[0, D.position.y, 0], [0, step === 0 ? 420 : 190, step === 0 ? 1 : .5]]);
  else flyCam([[0, D.position.y, 0], [80, D.position.y - 95, 120]]);
});
const app = $('#app'); let fullx = null;
function setFull(on) {
  app.classList.toggle('full', on); document.body.classList.toggle('lock', on);
  if (on) { fullx = document.createElement('button'); fullx.className = 'fullx'; fullx.innerHTML = '收合<small style="font:400 10px var(--mono);margin-left:5px;opacity:.75">Close</small>'; fullx.addEventListener('click', () => setFull(false)); document.body.appendChild(fullx); }
  else if (fullx) { fullx.remove(); fullx = null; }
  requestAnimationFrame(resize);
}
$('#fullBtn').addEventListener('click', () => setFull(true));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && app.classList.contains('full')) setFull(false);
  if (e.target.closest && e.target.closest('input')) return;
  if (e.key === 'ArrowRight') goStep(step + 1); if (e.key === 'ArrowLeft') goStep(step - 1);
});

/* ================= frame ================= */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  document.documentElement.style.setProperty('--hdr', $('#top').offsetHeight + 'px');
}
new ResizeObserver(resize).observe(stage); window.addEventListener('resize', resize);

const TP = new THREE.Vector3(), TQ = new THREE.Quaternion();
let last = performance.now();
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  /* the board */
  if (!test.on) {
    if (Dt < 1) { Dt = Math.min(1, Dt + dt / 1.1); D.position.y = DyFrom + (dTarget(step) - DyFrom) * ease(Dt); }
    else D.position.y = dTarget(step);
  }
  updateTest(dt);
  D.updateMatrixWorld(true);
  /* parts */
  for (const p of parts) {
    const pose = partTarget(p, step);
    targetWorld(pose, TP, TQ);
    if (p.t < 1) { p.t = Math.min(1, p.t + dt / 1.1); const k = ease(p.t); p.obj.position.copy(p.from.p).lerp(TP, k); p.obj.quaternion.copy(p.from.q).slerp(TQ, k); }
    else { p.obj.position.copy(TP); p.obj.quaternion.copy(TQ); }
    const vis = !pose.hide && !p.hidden; if (p.obj.visible !== vis) p.obj.visible = vis;
  }
  /* props on the drone */
  const spinning = test.on && test.t > .4;
  for (let n = 1; n <= 4; n++) {
    const s = slots[n], m = s.m;
    for (const t of ['A', 'B']) {
      const o = s.objs[t], on = step >= 4 && s.type === t; o.visible = on;
      if (!on) continue;
      if (s.fly && s.fly.t < 1) {
        s.fly.t = Math.min(1, s.fly.t + dt / .7); const k = ease(s.fly.t);
        const end = new THREE.Vector3(m.x, 10.3, m.z);
        if (s.fly.from) { const fl = D.worldToLocal(s.fly.from.clone()); o.position.copy(fl).lerp(end, k); o.position.y += Math.sin(k * Math.PI) * 30; }
        else o.position.copy(end).setY(10.3 + (1 - k) * 40);
      } else o.position.set(m.x, 10.3, m.z);
      const w = spinning ? (test.t < 1 ? test.t * 9 : 9) : 0;     /* turns per second, slow enough to follow */
      s.ang += (m.cw ? -1 : 1) * w * dt * Math.PI * 2;
      o.rotation.y = s.ang; o.userData.disc.visible = spinning && test.t > .8;
    }
  }
  /* motor test spin and arrows */
  for (let n = 1; n <= 4; n++) {
    const mp = motorObjs[n]; if ((motorSpin && step === 3) || (spinning)) mp.rot.rotation.y += (mp.m.cw ? -1 : 1) * dt * Math.PI * 2 * (motorSpin ? 1.2 : 9);
    arrows[n].visible = (step === 3 && motorSpin) || (step === 4 && !test.on);
    if (arrows[n].visible) arrows[n].rotation.y += (MOT[n].cw ? -1 : 1) * dt * .9;
  }
  /* LEDs */
  led.t += dt; const lt = led.t;
  let r = false, g = false, b = false;
  if (step >= 6) {
    if (led.mode === 'boot') { if (lt < 1.4) r = g = b = true; else if (lt < 5) b = ((lt - 1.4) % 1) < .5; else b = ((lt - 5) % .5) < .25; }
    else if (led.mode === 'link') { b = (lt % .5) < .25; g = (lt % .2) < .1; }
    else if (led.mode === 'low') { r = true; b = (lt % .5) < .25; }
  }
  setLed('r', r); setLed('g', g); setLed('b', b);
  if (step === 6) { const st = $('#ledState'); if (st) { const s2 = led.mode === 'boot' ? (lt < 1.4 ? '白燈恆亮：開機 Power on' : lt < 5 ? '藍燈慢閃：校正中，別動 Calibrating' : '藍燈閃：就緒 Ready') : ledText(); if (st.textContent !== s2) st.textContent = s2; }
    const dot = (id, on, c) => { const el = $(id); if (el) el.style.background = on ? c : '#333'; }; dot('#lr', r, '#ff3b2a'); dot('#lg', g, '#46e070'); dot('#lb', b, '#4a8cff'); }
  /* camera */
  if (camAnim) { camAnim.t = Math.min(1, camAnim.t + dt / 1.2); const k = ease(camAnim.t); ctl.target.copy(camAnim.ft).lerp(camAnim.tt, k); cam.position.copy(camAnim.fp).lerp(camAnim.tp, k); if (camAnim.t >= 1) camAnim = null; }
  ctl.update();
  if (selObj && boxHelper.visible) boxHelper.setFromObject(selObj);
  renderer.render(scene, cam);
  requestAnimationFrame(frame);
}

/* contents bar */
const links = $$('#toc a'), secs = links.map(a => document.getElementById(a.getAttribute('href').slice(1)));
function spy() { const y = window.scrollY + 140; let cur = 0; secs.forEach((s, i) => { if (s && s.offsetTop <= y) cur = i; }); links.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')); }
window.addEventListener('scroll', spy, { passive: true });

/* start */
buildDots();
let s0 = 0; const hm = /^#s(\d)$/.exec(location.hash); if (hm) s0 = clamp(+hm[1] - 1, 0, STEPS.length - 1);
D.position.y = dTarget(s0); step = s0; retarget(true); snapAll();
for (const p of parts) { const pose = partTarget(p, s0); targetWorld(pose, p.obj.position, p.obj.quaternion); }
flyCam(STEPS[s0].cam, true); render();
window.__drone = { goStep, setSlot, startTest, slots, get step() { return step; }, renderer, scene, cam, test, select };
resize(); spy(); requestAnimationFrame(frame);
})();
