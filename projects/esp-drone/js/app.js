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
  fr4: std(0x4a4636, { roughness: .8 }), tan: std(0xb89a6a, { roughness: .55 }), smdK: std(0x1a1a1a, { roughness: .5 }),
  tin: std(0xd4d6d8, { roughness: .3, metalness: .8 }), brass: std(0xc9a24a, { roughness: .35, metalness: .75 }), clay: std(0xd8a04a, { roughness: .9 }),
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

function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return t; }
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

/* ================= the drone (main board and arms) =================
   Geometry from Espressif's own design files (hardware/ESP32_S2_Drone_V1_2): the PCB drawing gives a 100 × 100 mm panel
   and a 45 mm board; positions of parts are read off the assembly drawing (Assemble_ESP32-S2-Drone_V1.2_20200512.pdf). */
const MOT = [null,
  { n: 1, x: 42, z: -41.5, cw: false, prop: 'B', gpio: 5, pos: '右前 Front right' },
  { n: 2, x: 42, z: 41.5, cw: true, prop: 'A', gpio: 6, pos: '右後 Rear right' },
  { n: 3, x: -42, z: 41.5, cw: false, prop: 'B', gpio: 3, pos: '左後 Rear left' },
  { n: 4, x: -42, z: -41.5, cw: true, prop: 'A', gpio: 4, pos: '左前 Front left' }];
MOT.slice(1).forEach(m => { const L = Math.hypot(m.x, m.z); m.ux = m.x / L; m.uz = m.z / L; m.th = Math.atan2(-m.uz, m.ux); });
const H = 14;                                        /* legs: mat to underside of the board */
const PY = .6;                                       /* the panel lying on the mat */
const HX = 12.5, HZ = 6.3;                           /* the two 8-pin header rows (J3, J4): x = ±12.5, centred 6.3 mm behind the middle */
const BAT = { y: 7.5, z: 7 };                        /* battery centre on the drone, resting on the module */
const D = new THREE.Group(); scene.add(D);           /* the board; parts fitted to the drone follow it */
const DB = new THREE.Group(); D.add(DB);             /* board meshes, so they can be picked as one part */
const REF = {};
const sub = (o, k) => { o.traverse(c => { c.userData.sub = k; }); return o; };
(function buildBoard() {
  /* outline in (x, z): a 45 mm square with rounded corners and a tab under the module's antenna at the tail */
  const w = 22.5, d = 22.4, r = 3, tw = 9, tz = 29.5, P = [];
  const s = new THREE.Shape(), mv = (x, z) => s.moveTo(x, -z), ln = (x, z) => s.lineTo(x, -z), q = (cx, cz, x, z) => s.quadraticCurveTo(cx, -cz, x, -z);
  mv(-w + r, -d); ln(w - r, -d); q(w, -d, w, -d + r); ln(w, d - r); q(w, d, w - r, d);
  ln(tw, d); ln(tw, tz - 2); q(tw, tz, tw - 2, tz); ln(-tw + 2, tz); q(-tw, tz, -tw, tz - 2); ln(-tw, d);
  ln(-w + r, d); q(-w, d, -w, d - r); ln(-w, -d + r); q(-w, -d, -w + r, -d);
  const g = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); g.rotateX(-Math.PI / 2);
  mesh(g, [M.pcb, M.fr4], 0, 0, 0, DB);                                                              /* black solder mask, FR4 showing at the edges */
  /* arms: body corner to the C-shaped motor clip, which is part of the same board */
  MOT.slice(1).forEach(m => {
    const c = [Math.sign(m.x) * 19, Math.sign(m.z) * 19], e = [m.x - m.ux * 8, m.z - m.uz * 8];
    const L = Math.hypot(e[0] - c[0], e[1] - c[1]);
    const a = box(L, 1, 3.8, M.pcb, (c[0] + e[0]) / 2, .5, (c[1] + e[1]) / 2, DB); a.rotation.y = m.th;
    for (const sd of [-1, 1]) box(2.2, .1, 1.3, M.gold, m.x - m.ux * 11 + sd * -m.uz * .9, 1.05, m.z - m.uz * 11 + sd * m.ux * .9, DB).rotation.y = m.th;   /* motor pads */
    const t = label('M' + m.n, 7, 0, 40); t.position.set(m.x * .56 + (m.x > 0 ? 3.5 : -3.5), 1.06, m.z * .56); DB.add(t);
  });
  /* top side, positions from the assembly drawing */
  box(17, 1.6, 4.4, M.chip, 0, 1.8, -18.6, DB); box(15, .2, .8, M.gold, 0, 2.7, -19.6, DB);         /* J2 camera FPC socket, front edge */
  box(7.6, 4.4, 6, M.white, -17.4, 3.2, -8.5, DB); box(5, 2.6, .3, M.black, -17.4, 3.3, -5.4, DB);     /* J7 battery socket (PH 2.0) */
  box(5.6, 2.6, 7.6, M.silver, 20.4, 2.3, -7.8, DB);                                                  /* J1 micro USB, opening to the right */
  for (const z of [-3.4, 4.6]) { box(3.2, 1.6, 3.6, M.silver, -20.8, 1.8, z, DB); box(.9, .9, 1.4, M.black, -22.7, 1.8, z, DB); }   /* SW1, SW2, side-press */
  REF.mpu = sub(box(4, .9, 4, M.chip, 0, 1.45, -6.3, DB), 'mpu');                                     /* U7 MPU-6050 */
  sub(box(5, .9, 5, M.chip, 18, 1.45, 5.7, DB), 'board');                                             /* U3 CP2102N */
  /* J3, J4: 8-pin, 2.0 mm sockets for the header rows */
  for (const x of [-HX, HX]) { box(2.5, 4.3, 16.4, M.black, x, 3.15, HZ, DB); for (let i = 0; i < 8; i++) box(.9, .1, .9, M.gold, x, 5.31, HZ - 7 + i * 2, DB); }
  /* U6 ESP32-S2-WROVER on top, metal shield forward, PCB antenna over the tail tab; the battery rests on it */
  const mod = new THREE.Group(); DB.add(mod); REF.module = mod;
  box(18, .8, 31.2, M.chip, 0, 1.4, 13.9, mod); box(16, 2.4, 23, M.can, 0, 3, 10.3, mod);
  for (let i = 0; i < 7; i++) box(.45, .1, 4.6, M.gold, -6 + i * 2, 1.85, 26.2, mod);                  /* PCB antenna, meandered */
  for (let i = 0; i < 6; i++) box(2.45, .1, .45, M.gold, -5 + i * 2, 1.85, i % 2 ? 28.4 : 24, mod);
  for (const x of [-9.05, 9.05]) for (let i = 0; i < 18; i++) box(.4, .82, .8, M.gold, x, 1.4, -.6 + i * 1.27, mod);   /* castellated pads */
  const ml = new THREE.Mesh(new THREE.PlaneGeometry(15, 21.5), new THREE.MeshBasicMaterial({ map: canvasTex(600, 860, x => {
    x.fillStyle = '#c9ccd0'; x.fillRect(0, 0, 600, 860); x.fillStyle = '#3b3d40'; x.textAlign = 'center';
    x.font = '500 44px "IBM Plex Mono", monospace'; x.fillText('ESP32-S2-WROVER', 300, 360);
    x.font = '400 30px "IBM Plex Mono", monospace'; x.fillText('4MB FLASH · 2MB PSRAM', 300, 430); x.fillText('Wi-Fi 2.4 GHz', 300, 480);
    x.strokeStyle = '#3b3d40'; x.lineWidth = 3; x.strokeRect(40, 270, 520, 260);
  }) }));
  ml.rotation.x = -Math.PI / 2; ml.position.set(0, 4.22, 10.3); mod.add(ml);
  sub(mod, 'module');
  const fr = label('▲ FRONT', 11, 0, 44); fr.position.set(6.5, 1.06, -12.5); DB.add(fr);
  const ant = label('ANTENNA', 9, 0, 36, '#9a968d'); ant.position.set(0, 1.9, 29); ant.rotation.y = Math.PI; DB.add(ant);
})();
/* finer parts on the top side: silkscreen and surface-mount parts, placed after the assembly drawing */
(function detailTop() {
  const silk = new THREE.Mesh(new THREE.PlaneGeometry(45, 45).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, map: canvasTex(900, 900, x => {
    const P = (mx, mz) => [(mx + 22.5) * 20, (mz + 22.5) * 20];
    x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 5; x.lineCap = 'round';                    /* copper traces under the mask */
    [[[-12, -12], [-4, -12], [-4, -4], [0, -4]], [[14, -6], [6, -6], [6, 0]], [[-14, 2], [-10, 2], [-10, 9]], [[18, 5], [15, 5], [15, -2]],
     [[18, 15], [14, 15], [14, 10]], [[-18, 15], [-14, 17], [-10, 17]], [[16, -17], [9, -17], [6, -14]], [[-16, -17], [-9, -17], [-6, -14]]].forEach(l => {
      x.beginPath(); l.forEach((q, i) => { const [a, b] = P(...q); i ? x.lineTo(a, b) : x.moveTo(a, b); }); x.stroke(); });
    x.fillStyle = 'rgba(255,255,255,.08)'; for (let i = 0; i < 46; i++) { const [a, b] = P(-20 + (i * 7.3) % 40, -20 + (i * 11.7) % 40); x.beginPath(); x.arc(a, b, 5, 0, 7); x.fill(); }   /* vias */
    x.strokeStyle = '#e9e6dd'; x.fillStyle = '#e9e6dd'; x.lineWidth = 3;
    const rect = (mx, mz, w, d) => { const [a, b] = P(mx - w / 2, mz - d / 2); x.strokeRect(a, b, w * 20, d * 20); };
    rect(-HX, HZ, 3.2, 17.2); rect(HX, HZ, 3.2, 17.2); rect(0, -6.3, 5.4, 5.4); rect(-17.4, -8.5, 8.4, 6.8); rect(18, 5.7, 6, 6);
    const txt = (t, mx, mz, px, al) => { const [a, b] = P(mx, mz); x.font = `500 ${px}px "IBM Plex Mono", monospace`; x.textAlign = al || 'center'; x.textBaseline = 'middle'; x.fillText(t, a, b); };
    txt('J7', -17.4, -4, 24); txt('USB', 18, 1.2, 24); txt('SW1', -18.6, -3.4, 22, 'left'); txt('SW2', -18.6, 4.6, 22, 'left');
    txt('MPU', 0, -2.4, 22); txt('J4', -HX, -3, 22); txt('J3', HX, -3, 22); txt('J2', 0, -15.4, 22);
    txt('SDA0 GND ASDA B1', HX + 2.6, HZ, 16, 'left'); txt('CS0 CLK GND SCL1', -HX - 2.6, HZ, 16, 'right');
  }) }));
  silk.position.y = 1.015; DB.add(silk);
  const smd = (mx, mz, rot, cap) => { const g = new THREE.Group(); box(1, .45, .5, cap ? M.tan : M.smdK, 0, .22, 0, g); for (const s of [-.45, .45]) box(.18, .47, .52, M.tin, s, .23, 0, g); g.position.set(mx, 1, mz); g.rotation.y = rot ? Math.PI / 2 : 0; DB.add(g); };
  [[-3, -13.4, 1, 1], [-1.8, -13.4, 1, 1], [-4.2, -10.6, 0, 0], [3.2, -10.6, 0, 1], [6, -12.4, 1, 1], [9, -10.8, 1, 0], [-15, -1.5, 0, 0], [-15, 2.6, 0, 1],
   [15.6, -1.4, 0, 1], [17.4, -1.4, 0, 1], [16.2, 10.4, 1, 0], [14.6, 15.6, 0, 1], [-14.6, 15.6, 0, 0], [-15.4, 11.4, 1, 0], [10.8, -5.6, 0, 0], [-6.6, -4.4, 1, 1],
   [6.6, -4.4, 1, 1], [-9.6, -17.8, 0, 0], [9.6, -17.8, 0, 0], [-9.6, 18.4, 0, 1], [9.6, 18.4, 0, 1]].forEach(q => smd(q[0], q[1], q[2], q[3]));
  const sot = (mx, mz, pins) => { const g = new THREE.Group(); box(2.9, .9, 1.6, M.smdK, 0, .45, 0, g);
    pins.forEach(([px, pz]) => box(.4, .25, .6, M.tin, px, .13, pz, g)); g.position.set(mx, 1, mz); DB.add(g); return g; };
  [[-10.5, -8.9], [-6.5, -8.9], [7.4, -9.7]].forEach(([mx, mz]) => sot(mx, mz, [[-.95, -1], [0, -1], [.95, -1], [-.95, 1], [.95, 1]]));   /* U2, U4, U5 regulators */
  sot(13.2, -6.3, [[-.95, -1], [0, -1], [.95, -1], [-.95, 1], [0, 1], [.95, 1]]);                       /* U1 USB ESD */
  sot(-17.3, -.8, [[-.95, -1], [.95, -1], [0, 1]]);                                                     /* Q3 power path */
  /* Q4–Q7 motor MOSFETs, each with its diode */
  [[11.2, -16.9], [18.8, 12.4], [-19.2, 12.4], [-11.6, -16.9]].forEach(([mx, mz]) => {
    sot(mx, mz, [[-.95, -1], [.95, -1], [0, 1]]);
    const d = new THREE.Group(); box(1.7, .7, 1.25, M.smdK, 0, .35, 0, d); box(.3, .72, 1.27, M.tin, -.6, .36, 0, d); d.position.set(mx + Math.sign(mx) * 2.4, 1, mz + Math.sign(mz) * 2.4); DB.add(d);
  });
})();
/* LEDs from the assembly drawing: D8 red front right, D9 green rear right, D7 blue rear left, D6 white front left */
const LED = {};
[['r', 12.5, -21, 0xff3b2a], ['g', 12.5, 21.6, 0x46e070], ['b', -12.8, 21.6, 0x4a8cff]].forEach(([k, x, z, c]) => {
  const mat = new THREE.MeshBasicMaterial({ color: lin(0x3a3a36) });
  box(2, .8, 1.3, mat, x, 1.4, z, DB);
  const halo = new THREE.Mesh(new THREE.CircleGeometry(4.2, 24), new THREE.MeshBasicMaterial({ color: lin(c), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  halo.rotation.x = -Math.PI / 2; halo.position.set(x, 1.9, z); DB.add(halo);
  LED[k] = { mat, halo, on: lin(c), off: lin(0x3a3a36) };
});
box(2, .8, 1.3, new THREE.MeshBasicMaterial({ color: lin(0x55544f) }), -12.8, 1.4, -21, DB);         /* D6 white, not driven by the firmware */
function setLed(k, on) { const L = LED[k]; L.mat.color.copy(on ? L.on : L.off); L.halo.material.opacity = on ? .55 : 0; }

/* ================= parts ================= */
/* A part is a group with poses: [step, {w: [x,y,z], r: [rx,ry,rz]}] on the mat or [step, {l: ..., r: ...}] on the drone.
   The pose used at step s is the last one whose step is <= s. hide: true makes it invisible from that step. */
const parts = [], byKey = {};
function part(key, info, obj, poses) {
  const p = { key, info, obj, poses, att: false, t: 1, from: { p: new THREE.Vector3(), q: new THREE.Quaternion() }, vis: true };
  obj.traverse(o => { o.userData.part = p; if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = true; } });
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
function frameObj() {                        /* battery frame: the piece behind the antenna, with sockets J10, J11 on its parts side */
  const s = new THREE.Shape(), w = 15.25, d = 11.5, r = 2.5;
  s.moveTo(-w + r, -d); s.lineTo(w - r, -d); s.quadraticCurveTo(w, -d, w, -d + r); s.lineTo(w, d - r); s.quadraticCurveTo(w, d, w - r, d);
  s.lineTo(-w + r, d); s.quadraticCurveTo(-w, d, -w, d - r); s.lineTo(-w, -d + r); s.quadraticCurveTo(-w, -d, -w + r, -d);
  const hole = new THREE.Path(); hole.moveTo(-8.5, -9.5); hole.lineTo(8.5, -9.5); hole.lineTo(8.5, 9.5); hole.lineTo(-8.5, 9.5); hole.lineTo(-8.5, -9.5); s.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 1, bevelEnabled: false }); geo.rotateX(-Math.PI / 2);
  const g = new THREE.Group(); mesh(geo, M.pcb, 0, 0, 0, g);
  for (const x of [-HX, HX]) { box(2.5, 4.3, 16.4, M.black, x, 3.15, 0, g); for (let i = 0; i < 8; i++) box(.9, .1, .9, M.gold, x, 5.31, -7 + i * 2, g); }
  return g;
}
function camMountObj() {                     /* the small piece in front of the camera socket: a holder for a camera module (not in the kit) */
  const g = new THREE.Group();
  box(18.5, 1, 4, M.pcb, 0, .5, 12, g); box(7.6, 1, 6, M.pcb, 0, .5, 7, g); box(10, 1, 10, M.pcb, 0, .5, -1, g); box(8.5, 1, 9, M.pcb, 0, .5, -10.5, g);
  ringY(3.4, 3.0, .12, M.gold, 0, 1, -1, g);
  return g;
}
MOT.slice(1).forEach(m => {
  part('clip', 'clip', clipObj(), [[0, { l: [m.x, 0, m.z], r: [0, m.th, 0] }]]);     /* part of the arm: never comes off */
  const sx = Math.sign(m.x), zc = m.z < 0 ? -20.7 : 22.5;                            /* legs sit in the panel beside the board */
  part('leg', 'leg', legObj(), [
    [0, { w: [sx * 39.8, PY, zc + 7], r: [-Math.PI / 2, 0, 0] }],
    [1, { w: [sx * 62, .5, zc * 1.2 + 7], r: [-Math.PI / 2, 0, 0] }],
    [2, { l: [m.x, -H, m.z], r: [0, m.th, 0] }]]);
});
/* frame: lies behind the antenna in the panel, parts side up; flipped over onto the header pins */
part('frame', 'frame', frameObj(), [[0, { w: [0, PY, 39] }], [1, { w: [0, 0, 70] }], [5, { l: [0, 13.1, HZ], r: [Math.PI, 0, 0] }]]);
part('cammount', 'cammount', camMountObj(), [[0, { w: [0, PY, -36.5] }], [1, { w: [0, 0, -66] }]]);

/* --- rubber rings, motors --- */
const motorObjs = [];
MOT.slice(1).forEach((m, i) => {
  const rr = new THREE.Group(); ringY(4.6, 3.5, 4, M.rubber, 0, 0, 0, rr);
  part('ring', 'ring', rr, [[0, { w: [128, 0, -36 + i * 12] }], [2, { l: [m.x, -2, m.z] }]]);
  /* motor: can, shaft, a white mark on the end cap to show it turning, two leads to the pads */
  const g = new THREE.Group();
  cylY(3.5, 16, M.motor, 0, -1, 0, g, 28); cylY(3.55, 1.2, M.chip, 0, -8.4, 0, g, 28); cylY(2.4, .8, M.shaft, 0, 7.4, 0, g);
  cylY(3.57, .35, M.chip, 0, 3.6, 0, g, 28); cylY(1.25, .7, M.brass, 0, 7.9, 0, g, 16);              /* crimp seam, brass bushing */
  for (let k = 0; k < 4; k++) { const v = box(.5, 1.8, 1.6, M.black, Math.cos(k * Math.PI / 2 + .4) * 3.35, 5.2, Math.sin(k * Math.PI / 2 + .4) * 3.35, g); v.rotation.y = -(k * Math.PI / 2 + .4); }   /* vents */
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
  box(19, 6.2, 24, M.cell, 0, 0, 0, g); box(19.2, 1.2, 24.2, M.cellEdge, 0, -2.6, 0, g);
  box(12, .4, 3, M.white, 0, 3.2, 4, g);
  const bl = label('1S 3.7V 300mAh', 11, 0, 40, '#2b2a27'); bl.position.set(0, 3.42, 4); g.add(bl);
  /* lead: from the front face to the socket J7 at front left (battery-local; battery sits at (0, BAT.y, BAT.z)) */
  tube([[-3, 0, -12], [-6, .6, -15], [-12, .4, -16], [-17.4, -3.6, -12.6]], .55, M.wR, g);
  tube([[-1.5, 0, -12], [-5, -.2, -15.8], [-12.5, -.6, -16.8], [-16.4, -4.2, -12.6]], .55, M.wK, g);
  box(5.6, 3, 3.4, M.white, -17.4, -4.5, -11.9, g);
  part('battery', 'battery', g, [[0, { w: [100, 3.2, 52], r: [0, .3, 0] }], [5, { l: [0, BAT.y, BAT.z] }]]);
})();
/* 8-pin, 2.0 mm male headers: lower pins into J3/J4 on the board, upper pins into J10/J11 on the frame */
function headerObj() { const g = new THREE.Group(); box(2, 2.5, 16, M.black, 0, 1.25, 0, g); for (let i = 0; i < 8; i++) box(.5, 10, .5, M.gold, 0, .8, -7 + i * 2, g); return g; }
part('header', 'header', headerObj(), [[0, { w: [40, 1.3, 80], r: [0, 0, Math.PI / 2] }], [5, { l: [-HX, 5.3, HZ] }]]);
part('header', 'header', headerObj(), [[0, { w: [40, 1.3, 90], r: [0, 0, Math.PI / 2] }], [5, { l: [HX, 5.3, HZ] }]]);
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
  part('usb', 'usbcable', g, [[0, { w: [160, 2, -20], hide: true }], [6, { l: [27.5, 2.3, -7.8] }], [7, { w: [160, 2, -20], hide: true }]]);
})();

/* ---- balance markers (step 9) and the pitch rig (step 10) ---- */
const balG = new THREE.Group(); D.add(balG); balG.visible = false;
const cogBall = new THREE.Mesh(new THREE.SphereGeometry(1.6, 16, 12), new THREE.MeshBasicMaterial({ color: lin(0xff6b4f), depthTest: false })); cogBall.renderOrder = 5; balG.add(cogBall);
const plumb = new THREE.Mesh(new THREE.CylinderGeometry(.25, .25, 1, 6), new THREE.MeshBasicMaterial({ color: lin(0xff6b4f), transparent: true, opacity: .7 })); balG.add(plumb);
const ctrRing = new THREE.Mesh(new THREE.RingGeometry(2.2, 2.8, 32).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: .5, depthWrite: false })); balG.add(ctrRing);
const cogDot = new THREE.Mesh(new THREE.CircleGeometry(1.2, 20).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: lin(0xff6b4f), depthWrite: false })); balG.add(cogDot);
const thrustCols = [];
for (let n = 1; n <= 4; n++) { const c = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 1, 16), new THREE.MeshBasicMaterial({ color: lin(0x9fd3a6), transparent: true, opacity: .55, depthWrite: false })); c.position.set(MOT[n].x, 0, MOT[n].z); balG.add(c); thrustCols[n] = c; }
const clay = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 10), M.clay); clay.scale.set(1, .6, 1); clay.castShadow = true; D.add(clay); clay.visible = false;
clay.traverse(o => { o.userData.part = { key: 'clay', info: 'clay' }; });
const rig = new THREE.Group(); scene.add(rig); rig.visible = false;
(function () {
  const RY = 60;
  for (const sx of [-1, 1]) { box(8, RY + 2, 8, M.black, sx * 92, (RY + 2) / 2, 0, rig); box(24, 3, 24, M.black, sx * 92, 1.5, 0, rig); cylY(2.4, 4, M.silver, sx * 92, RY + 1, 0, rig).rotation.z = Math.PI / 2; }
  const rod = cylY(.9, 184, M.silver, 0, RY + .5, 0, rig); rod.rotation.z = Math.PI / 2;
})();
function updMarkers() {
  const show = step === 8; balG.visible = show;
  clay.visible = step >= 8 && bal.load > 0;
  if (bal.load) { const m = MOT[bal.load]; clay.position.set(m.x * .62, 1.7, m.z * .62); }
  rig.visible = step === 9;
  if (!show) return;
  const c = cog(), sh = shares(), cy = 7;
  cogBall.position.set(c.x, cy, c.z); plumb.position.set(c.x, (cy - H) / 2, c.z); plumb.scale.y = cy + H;
  ctrRing.position.set(0, -H + .06, 0); cogDot.position.set(c.x, -H + .08, c.z);
  for (let n = 1; n <= 4; n++) {
    const d = sh[n] - 1, h = 16 * (1 + d * 3), col = thrustCols[n];
    col.scale.y = h; col.position.y = 13 + h / 2;
    col.material.color.copy(lin(Math.abs(d) > .1 ? 0xff6b4f : Math.abs(d) > .04 ? 0xffb347 : 0x9fd3a6));
  }
}

/* ================= part info ================= */
const INFO = {
  board: ['主控板', 'ESP32-S2-Drone V1.2', '整片電路板就是機架，主板 45 × 45 mm。零件都在正面：前緣是鏡頭排線座，左前是電池插座，右邊是 USB，左邊兩顆按鍵，中間偏前是 MPU6050，後半部是 ESP32-S2-WROVER 模組，兩側是擴充用的 8 Pin 排母。', 'The board is the frame, 45 × 45 mm. All parts are on top: the camera socket at the front edge, the battery socket at front left, USB on the right, two buttons on the left, the MPU6050 just ahead of centre, the ESP32-S2-WROVER module over the rear half, and the 8-pin extension sockets on either side.'],
  module: ['ESP32-S2-WROVER 模組', 'ESP32-S2 module', '飛機的大腦：跑飛控程式、處理感測器、用 Wi-Fi 和手機連線。在主板正面後半部，電池就壓在它上面；金屬殼後面伸出機尾那一截是天線，不要壓、不要貼東西。', 'The brain: runs the flight controller, reads the sensors and talks to the phone over Wi-Fi. It sits on the rear half of the board with the battery resting on it; the stub past the metal can, over the tail, is the antenna, so keep weight and tape off it.'],
  mpu: ['MPU6050 六軸感測器', 'IMU', '三軸加速度計加三軸陀螺儀，讓飛機知道自己傾斜多少、轉多快。接 I2C0：SDA <code>GPIO11</code>、SCL <code>GPIO10</code>，中斷 <code>GPIO12</code>。', 'Three-axis accelerometer and gyroscope: how far the drone leans and how fast it turns. On I2C0: SDA GPIO11, SCL GPIO10, interrupt GPIO12.'],
  motor: ['716 空心杯馬達', 'Coreless motor', '直徑 7 mm、長 16 mm 的有刷直流馬達，由板上的 MOSFET 用 PWM 控制轉速。M1–M4 分別接 <code>GPIO5</code>、<code>6</code>、<code>3</code>、<code>4</code>。', 'Brushed DC motor, 7 mm × 16 mm, speed set by PWM through a MOSFET on the board. M1–M4 on GPIO5, 6, 3 and 4.'],
  ring: ['馬達橡膠圈', 'Rubber ring', '套在馬達外面再塞進馬達夾，吸收震動，也讓馬達卡緊不晃。震動太大，MPU6050 的讀數會很亂。', 'Goes round the motor inside the clip, damping vibration and holding it tight. Too much vibration and the MPU6050 readings turn to noise.'],
  propA: ['螺旋槳 A', '46 mm prop A', '這套件裡是紅色的兩支。葉片的斜向和 B 相反。', 'The two red ones in this kit. The blades lean the opposite way to B.'],
  propB: ['螺旋槳 B', '46 mm prop B', '這套件裡是黑色的兩支。葉片的斜向和 A 相反。', 'The two black ones in this kit. The blades lean the opposite way to A.'],
  battery: ['1S 鋰聚合物電池', '300 mAh LiPo', '一顆電芯，3.7 V，充飽 4.2 V。主板用 <code>GPIO2</code> 量電池電壓的一半（VBAT ÷ 2）。不要刺破、壓扁或放到完全沒電。', 'One cell, 3.7 V, 4.2 V when full. The board reads half the battery voltage on GPIO2. Never puncture, crush or run it flat.'],
  charger: ['1S 充電板', '1S charger', '只用來幫電池充電，不裝上飛機。充電時要有人看著。', 'Only for charging the cell; it does not fly. Stay with it while it charges.'],
  header: ['8 Pin 排針', '8-pin header', '間距 2.0 mm 的公排針。下端插進主板的排母 J3、J4，上端插進電池框的排母 J10、J11，把電池夾在中間；這兩排也是擴充接頭（I2C、SPI、蜂鳴器）。', '2.0 mm-pitch male headers. The lower ends go into sockets J3 and J4 on the board, the upper ends into J10 and J11 on the battery frame, holding the battery between; the same rows are the extension connector (I2C, SPI, buzzer).'],
  leg: ['腳架', 'Leg', '原本連在主板兩側，折下來直立插在機臂末端。四支高度一致，飛機放在桌上才會平。', 'Snapped off the sides of the panel and stood upright at the arm ends. Four equal legs keep the drone level on the table.'],
  clip: ['馬達夾', 'Motor clip', '機臂末端的 C 形環，和機臂是同一片板子，不用折下來。橡膠圈塞進去，再夾住馬達。', 'The C-shaped ring at the end of each arm, part of the same board, so nothing to snap off. The rubber ring goes in it and grips the motor.'],
  frame: ['電池框', 'Battery frame', '原本連在主板後方（天線後面），上面有兩排排母 J10、J11。折下來翻面，插到排針上，把電池壓在模組上。', 'Snapped off behind the antenna at the rear of the panel, with sockets J10 and J11 on it. Turn it over and press it onto the header pins to hold the battery down on the module.'],
  guard: ['保護罩', 'Guard', '選配。套在馬達夾外，擋住槳尖，撞到牆或手時保護槳和人。', 'Optional. Clips round the motor mount and rings the prop, protecting prop and people from bumps.'],
  clay: ['黏土', '3 g of clay', '練習用的負載，代表加裝的鏡頭或擴充板。放在哪一支機臂，那一側的馬達就要多出力。', 'A practice load standing in for a camera or an extension board. Whichever arm it sits on, the motors on that side work harder.'],
  cammount: ['鏡頭座', 'Camera mount', '原本連在主板前方的小板子，看起來是給接在 J2 排線座的鏡頭模組用的；基本套件沒有附鏡頭，折下來先收著。用途是依形狀推定的。', 'The small piece in front of the board, apparently a holder for a camera module on the J2 socket. The basic kit has no camera, so snap it off and keep it. Its purpose is inferred from its shape.'],
  usbcable: ['USB 線', 'USB cable', '接電腦燒錄韌體、看序列埠訊息。燒完拔掉再飛。', 'From the computer, for flashing firmware and reading the serial log. Unplug it before flying.']
};
/* picking the board: the module and the MPU-6050 are tagged as sub-parts */
function boardInfo(o) { return (o && o.userData.sub) || 'board'; }
DB.traverse(o => { o.userData.part = { key: 'board', info: 'board', isBoard: true }; if (o.isMesh) { o.castShadow = !(o.material.transparent); o.receiveShadow = true; } });

/* ================= steps ================= */
const STEPS = [
  { k: '零件', en: 'Parts', t: '認識零件', te: 'Meet the parts',
    p: '整套零件攤在切割墊上。點 3D 裡的零件，或點下面的名稱，看它叫什麼、做什麼。可以拖曳旋轉、雙指縮放，按「俯視」從正上方看，可以和官方組裝圖對照。',
    pe: 'The kit is laid out on the mat. Tap a part in 3D, or a name below, to see what it is and does. Drag to orbit, pinch to zoom, and press Top to look straight down and compare with the official assembly drawing.',
    li: [['主板中間那片就是飛機本身，四周的小零件都還連在它身上。', 'The middle of the panel is the drone itself; the small pieces round it are still attached.'],
         ['充電板只用來充電，不會裝上飛機。', 'The charger only charges; it never flies.']],
    cam: [[0, 0, 12], [0, 430, 300]] },
  { k: '折板', en: 'Snap', t: '分離 PCB', te: 'Snap the panel apart',
    p: '兩側四支腳架、天線後方的電池框和前方的鏡頭座，出廠時和主板連在同一片 100 × 100 mm 的電路板上。沿著連接點輕輕上下折，把它們分開；機臂末端的 C 形馬達夾是機臂的一部分，不用折。',
    pe: 'The four legs at the sides, the battery frame behind the antenna and the camera mount in front come joined to the board in one 100 × 100 mm panel. Bend gently up and down at each joint to free them; the C-shaped motor clips are part of the arms and stay on.',
    li: [['用手指壓住機臂根部再折，機臂很細，不要讓力氣傳到主板上。', 'Hold the arm near the joint while you bend; the arms are thin, so keep the force off the board.', 'warn'],
         ['用斜口鉗剪斷連接點比硬折安全。', 'Cutting the joints with side cutters is safer than forcing them.'],
         ['折下來的毛邊用砂紙磨平，免得刮手、刮破電線。', 'Sand the burrs smooth so they don’t cut fingers or wires.']],
    cam: [[0, 0, 8], [60, 340, 300]] },
  { k: '腳架', en: 'Legs', t: '安裝腳架', te: 'Fit the legs',
    p: '四支腳架直立插進機臂末端，再把橡膠圈塞進機臂末端的 C 形馬達夾。',
    pe: 'Stand the four legs upright in the arm ends, then press a rubber ring into the C-shaped clip at each arm end.',
    li: [['四支腳架要插到一樣深。開機時飛機要放平才能校正，腳一長一短，校正就是歪的。', 'Push all four legs in equally. The drone calibrates on power-up while sitting still, so an uneven leg means a tilted calibration.', 'warn'],
         ['橡膠圈要壓到底，等一下馬達才夾得緊。', 'Seat the rubber rings fully so the motors grip.']],
    cam: [[0, 10, 0], [140, 140, 235]] },
  { k: '馬達', en: 'Motors', t: '焊接電機', te: 'Solder the motors',
    p: '馬達從上往下穿過橡膠圈，兩條線沿著機臂拉到焊點焊好。對角的兩顆同一個方向轉：M1、M3 逆時針，M2、M4 順時針。',
    pe: 'Push each motor down through its rubber ring and run the two leads along the arm to the pads. Diagonal motors turn the same way: M1 and M3 counter-clockwise, M2 and M4 clockwise.',
    li: [['7 mm 空心杯馬達常用線色分轉向：紅＋藍－是順時針，白＋黑－是逆時針。這是常見慣例，請以手上的套件為準。', 'A common convention marks direction by colour: red + / blue − clockwise, white + / black − counter-clockwise. Check against the kit in your hands.'],
         ['有刷馬達正負接反就會反轉。焊之前先不裝槳，短暫通電看轉向，按下面的「試轉」看看應該怎麼轉。', 'A brushed motor reverses if its leads are swapped. With no props on, power it briefly and check; press Spin below to see which way each should turn.', 'warn'],
         ['烙鐵碰一下就好，別燙到馬達外殼和橡膠圈。', 'Touch and go with the iron; keep it off the motor can and the rubber ring.']],
    cam: [[0, 10, 0], [130, 140, 210]] },
  { k: '槳', en: 'Props', t: '安裝螺旋槳', te: 'Fit the propellers',
    p: '看每顆馬達上方的箭頭（橘色順時針、藍色逆時針），替它選 A 槳或 B 槳。四支都選好，按「試飛」看結果。',
    pe: 'Read the arrow over each motor (orange clockwise, blue counter-clockwise) and choose an A or a B prop for it. With all four chosen, press Test hover.',
    li: [['槳的葉片是斜的。湊近看：槳轉過去時，前緣要比後緣高，才會把空氣往下撥。', 'The blades are pitched. Look closely: as the prop turns, the leading edge must ride higher than the trailing edge to push air down.'],
         ['裝槳時用手指捏住馬達，不要把力氣壓在馬達軸上。', 'Hold the motor while pressing the prop on; don’t load the shaft.', 'warn']],
    cam: [[0, 12, 0], [0, 280, 200]] },
  { k: '電池', en: 'Battery', t: '安裝電池', te: 'Fit the battery',
    p: '兩排排針插進主板兩側的排母，電池平放在 ESP32 模組上，再把電池框翻面、對準排針壓下去，把電池夾住。最後把插頭插進左前方的白色插座。',
    pe: 'Push the two header rows into the sockets on either side of the board, lay the battery flat on the ESP32 module, then turn the frame over and press it onto the pins to clamp the battery. Plug the lead into the white socket at front left.',
    li: [['插頭有方向，紅線是正極。插不進去就翻面，不要硬塞。', 'The plug is keyed; red is positive. If it won’t go, turn it over rather than forcing it.', 'warn'],
         ['電線收好，不要碰到槳。', 'Tuck the lead away from the props.'],
         ['鋰電池不要刺破、壓扁、彎折，也不要放到完全沒電；充電時要有人看著。', 'Never puncture, crush or bend the cell or run it flat, and stay with it while it charges.', 'warn']],
    cam: [[0, 14, 0], [-110, 140, 170]] },
  { k: '開機', en: 'Power', t: '燒錄與開機', te: 'Flash and power up',
    p: '用 USB 線接電腦，在 ESP-IDF 裡把韌體燒進去：目標設成 esp32s2，就會自動選這塊板子。燒完拔掉 USB，把飛機放平，再接電看燈號。',
    pe: 'Connect USB and flash the firmware from ESP-IDF; setting the target to esp32s2 selects this board automatically. Unplug USB, set the drone down level and power it up, watching the lights.',
    li: [['<code>idf.py set-target esp32s2</code>，再 <code>idf.py flash</code>。', '<code>idf.py set-target esp32s2</code>, then <code>idf.py flash</code>.'],
         ['接電後先別動它：藍燈每 2 秒閃一下，是陀螺儀在找零點：最近 1024 筆讀數要夠穩定才算數，機身一動就得等。變成每 0.5 秒閃一下才算校正好。', 'Leave it alone after power-up: a blue flash every 2 s means the gyro is finding its zero: the last 1,024 readings must be steady enough, so any movement makes it wait. A flash every 0.5 s means it is calibrated.', 'warn']],
    cam: [[0, 12, 0], [160, 110, 100]] },
  { k: '試飛', en: 'Fly', t: '保護罩與起飛前', te: 'Guards and pre-flight',
    p: '第一次飛、在室內飛，建議裝上保護罩。照官方的起飛前檢查一項一項確認，全部勾完再試飛。',
    pe: 'For first flights and flying indoors, fit the guards. Work through the official pre-flight check and tick every item before the test hover.',
    li: [],
    cam: [[0, 14, 0], [150, 170, 260]] },
  { k: '重心', en: 'Balance', t: '重心與微調', te: 'Balance and trim',
    p: '飛控每秒幾百次讀 MPU6050，自動調四顆馬達把機身扶平，這就是回饋。所以重心偏了，飛機不會歪，而是偏重那一側的馬達要出比較多力。移動下面的電池和黏土，看四顆馬達的出力怎麼變。',
    pe: 'Hundreds of times a second the flight controller reads the MPU6050 and adjusts the four motors to hold the drone level: that is the feedback loop. So an off-centre weight does not tilt it; the motors on the heavy side work harder. Move the battery and the clay below and watch the four outputs change.',
    li: [['實機上看得到同一件事：懸停時在 cfclient 的飛行資料看「電機實際輸出 M1–M4」，四個數字差不多，重心就在中間。', 'You can see the same thing on the real drone: while it hovers, read the motor outputs M1–M4 under Flight Data in cfclient. If the four are close, the weight is centred.'],
         ['四顆出力差不多，飛機卻一直往同一邊飄，通常是感測器沒裝水平：用 cfclient 的 Roll Trim、Pitch Trim 修正，或放平重新校正。', 'If the outputs are even but it keeps drifting one way, the sensor is usually not level: correct it with Roll Trim and Pitch Trim in cfclient, or recalibrate on a level surface.'],
         ['電池要卡在電池框正中間；加裝鏡頭或擴充板之後，重心都要重新看一次。', 'Seat the battery in the middle of the frame, and check the balance again after adding a camera or an extension board.', 'warn']],
    cam: [[0, 16, 0], [70, 240, 190]] },
  { k: 'PID', en: 'PID', t: 'PID 調校', te: 'PID tuning',
    p: '回饋要調得好，靠的是 PID 三個參數。這裡把飛機固定在只能俯仰的支架上，讓它從水平轉到 20°，旁邊還有一股一直往下壓的力（像重心偏了）。調 P、I、D，按「測試」看曲線。',
    pe: 'How well the feedback works depends on three numbers, P, I and D. Here the drone is fixed in a rig that lets it pitch only; it is asked to go from level to 20°, against a steady push downward like an off-centre weight. Set P, I and D and press Run to see the curve.',
    li: [['P 看現在差多少：越大越快，太大會來回晃。', 'P acts on how far off it is now: more is faster, too much makes it oscillate.'],
         ['I 看累積差了多久：把一直補不回來的誤差消掉，太大會衝過頭、慢慢晃。', 'I acts on how long it has been off: it removes the error P alone leaves, but too much overshoots and sways slowly.'],
         ['D 看轉得多快：像煞車，讓它不要衝過頭；太大會對雜訊很敏感。', 'D acts on how fast it is turning: a brake against overshoot; too much makes it twitchy to noise.'],
         ['實機調整會晃、會超調，旁邊不要有人；cfclient 改的參數斷電就不見，確定後要寫回程式再燒錄。', 'A real drone shakes and overshoots while you tune, so keep people clear. Values changed in cfclient are lost at power-off; write the final ones into the code and flash again.', 'warn']],
    cam: [[0, 50, 0], [230, 95, 60]] },
  { k: '檢測', en: 'Checks', t: '檢測與驗證', te: 'Checks and tests',
    p: '組好、調好之後，每次飛之前和出問題的時候，都要有方法確認「它真的沒問題」。這一步有三個檢測：電池電壓、感測器讀數、硬體檢查。',
    pe: 'Once it is built and tuned, you need ways to confirm it really is fine, before each flight and whenever something goes wrong. This step has three checks: battery voltage, sensor readings and a hardware check.',
    li: [['感測器的即時讀數，在實機上用 cfclient 的即時圖表看；開機訊息用 USB 接電腦跑 <code>idf.py monitor</code> 看。', 'On the real drone, watch live sensor data in cfclient’s plots, and read the boot messages over USB with <code>idf.py monitor</code>.'],
         ['紅燈的 3.2 V 來自韌體原始碼；3.7 V／3.5 V 是一般經驗。感測器曲線是示意。', 'The 3.2 V red-light level comes from the firmware source; 3.7 V / 3.5 V is general practice. The sensor traces are illustrative.']],
    cam: [[0, 14, 0], [140, 170, 240]] }
];
/* where each step lives in the open-source project: [layer, what, where] — paths read at commit 9d5a4f8 (2026-10-26), docs pages from docs.espressif.com */
const GH = 'https://github.com/espressif/esp-drone/blob/9d5a4f85199ea056f40472b2248e10dcb6988b5c/', DOC = 'https://docs.espressif.com/projects/espressif-esp-drone/zh_CN/latest/';
const OS = [
  [['hw', '主要元件、腳位表', 'Components and pin table', DOC + 'hardware.html', '硬體參考 hardware'],
   ['hw', '主板原理圖與 PCB', 'Schematic and PCB', DOC + 'hardware.html', 'SCH_ / PCB_Mainboard_ESP32_S2_Drone_V1_2.pdf']],
  [['hw', '整片 PCB 就是機架，折下來的是同一片板', 'The PCB is the frame; the snapped pieces are the same panel', DOC + 'hardware.html', 'PCB_Mainboard_ESP32_S2_Drone_V1_2.pdf']],
  [['fw', '開機時讀 MPU6050 做校正，腳不平就校歪', 'Reads the MPU6050 to calibrate at power-up; uneven legs skew it', GH + 'components/core/crazyflie/hal/src/sensors_mpu6050_hm5883L_ms5611.c', 'sensors_mpu6050_hm5883L_ms5611.c']],
  [['hw', 'MOT_1–MOT_4 接 GPIO5、6、3、4', 'MOT_1–MOT_4 on GPIO5, 6, 3, 4', DOC + 'hardware.html', '硬體參考 hardware'],
   ['fw', '馬達 PWM 驅動', 'Motor PWM driver', GH + 'components/drivers/general/motors/motors.c', 'components/drivers/general/motors/motors.c'],
   ['cfg', '換 720 馬達：menuconfig → ESPDrone Config → motors config', 'For 720 motors: menuconfig → ESPDrone Config → motors config', GH + 'main/Kconfig.projbuild', 'main/Kconfig.projbuild']],
  [['fw', '把油門和 roll、pitch、yaw 分配給四顆馬達；馬達位置和轉向要和這裡一致', 'Mixes thrust, roll, pitch and yaw into the four motors; positions and spin must match it', GH + 'components/core/crazyflie/modules/src/power_distribution_stock.c', 'power_distribution_stock.c'],
   ['doc', '螺旋槳方向', 'Propeller directions', DOC + 'gettingstarted.html', '快速入門 getting started']],
  [['hw', 'ADC_7_BAT 在 GPIO2，量的是 VBAT ÷ 2', 'ADC_7_BAT on GPIO2 reads VBAT ÷ 2', DOC + 'hardware.html', '硬體參考 hardware'],
   ['fw', 'ADC 讀值', 'ADC reading', GH + 'components/drivers/general/adc/adc_esp32.c', 'components/drivers/general/adc/adc_esp32.c'],
   ['fw', '電源管理：PWRMGNT 任務監測電壓', 'Power management: the PWRMGNT task watches the voltage', GH + 'components/core/crazyflie/hal/src/pm_esplane.c', 'pm_esplane.c']],
  [['fw', '程式進入點', 'Program entry point', GH + 'main/main.c', 'main/main.c'],
   ['fw', 'SYSTEM 任務：初始化與自檢', 'SYSTEM task: start-up and self-test', GH + 'components/core/crazyflie/modules/src/system.c', 'modules/src/system.c'],
   ['fw', 'LED 驅動與燈號序列', 'LED driver and light sequences', GH + 'components/drivers/general/led/led_esp32.c', 'led_esp32.c · ledseq.c'],
   ['doc', '開發環境 ESP-IDF', 'ESP-IDF set-up', DOC + 'gettingstarted.html', '快速入門 getting started']],
  [['sw', 'ESP-Drone App（Android／iOS）連飛機的 Wi-Fi 熱點 ESP-DRONE_ 加 12 碼 MAC 位址', 'The ESP-Drone app (Android/iOS) joins the drone’s hotspot, ESP-DRONE_ followed by its 12-digit MAC address', DOC + 'gettingstarted.html', '快速入門 getting started'],
   ['net', 'Wi-Fi 收發：UDP 包著 CRTP 封包，飛機用 2390 埠、App 用 2399 埠', 'Wi-Fi link: CRTP packets inside UDP, port 2390 on the drone and 2399 on the app', GH + 'components/core/crazyflie/hal/src/wifilink.c', 'wifilink.c · wifi_esp32.c'],
   ['fw', '把搖桿指令換成目標姿態，並選角度或角速度模式', 'Turns stick commands into targets and picks angle or rate mode per axis', GH + 'components/core/crazyflie/modules/src/crtp_commander_rpyt.c', 'crtp_commander_rpyt.c']],
  [['sw', 'cfclient 飛行資料：電機實際輸出 M1–M4', 'cfclient Flight Data: motor outputs M1–M4', DOC + 'gettingstarted.html', '快速入門 getting started'],
   ['fw', '四顆馬達出力從這裡算出', 'Where the four motor outputs are computed', GH + 'components/core/crazyflie/modules/src/power_distribution_stock.c', 'power_distribution_stock.c']],
  [['fw', 'STABILIZER 任務：讀感測器 → 估姿態 → 控制 → 分配馬達，優先權最高', 'STABILIZER task: sensors → attitude estimate → control → motor mix, highest priority', GH + 'components/core/crazyflie/modules/src/stabilizer.c', 'modules/src/stabilizer.c'],
   ['fw', '串級 PID：外圈角度、內圈角速度', 'Cascaded PID: outer angle loop, inner rate loop', GH + 'components/core/crazyflie/modules/src/attitude_pid_controller.c', 'controller_pid.c · attitude_pid_controller.c · pid.c'],
   ['sw', 'cfclient 在線參數修改（PARAM 任務）', 'cfclient live parameters (PARAM task)', DOC + 'system.html', '飛控系統 system']],
  [['fw', 'MPU6050 驅動', 'MPU6050 driver', GH + 'components/drivers/i2c_devices/mpu6050/mpu6050.c', 'i2c_devices/mpu6050/mpu6050.c'],
   ['sw', 'cfclient 即時圖表（LOG 任務送出資料）', 'cfclient live plots (data sent by the LOG task)', DOC + 'system.html', '飛控系統 system'],
   ['sw', '序列埠開機訊息 idf.py monitor', 'Boot messages with idf.py monitor', DOC + 'gettingstarted.html', '快速入門 getting started']]
];
const OSL = { hw: ['硬體', 'HW'], fw: ['韌體', 'FW'], cfg: ['設定', 'CFG'], sw: ['軟體', 'SW'], net: ['通訊', 'NET'], doc: ['文件', 'DOC'] };
let osOpen = false;
function osHTML(i) {
  const r = OS[i]; if (!r || !r.length) return '';
  return `<details class="os"${osOpen ? ' open' : ''}><summary>開源對應 Open source<span>${r.length}</span></summary><ul>${r.map(q => `<li><i>${OSL[q[0]][0]}<small>${OSL[q[0]][1]}</small></i><span>${q[1]}<small>${q[2]}</small><a href="${q[3]}" target="_blank" rel="noopener">${q[4]}</a></span></li>`).join('')}</ul></details>`;
}
const HW = [
  ['第一次接電前，用三用電錶量電池座正負極之間沒有短路', 'Before the first power-up, a multimeter shows no short between battery + and −'],
  ['焊點亮、飽滿，沒有和旁邊的焊點黏在一起', 'Solder joints are shiny and full, with no bridge to the next pad'],
  ['槳沒有裂、沒有彎，四支都卡緊', 'No cracked or bent props, and all four are pressed on firmly'],
  ['馬達夾緊、橡膠圈壓到底，用手輕搖不會動', 'Motors are held firmly and the rings are seated: a gentle wiggle moves nothing'],
  ['四支腳一樣長，放在桌上不會晃', 'The four legs are even, so it sits on the table without rocking'],
  ['電池沒有鼓起、摸起來不燙', 'The battery is not swollen and not hot'],
  ['不裝槳通電，四顆馬達都會轉、轉向正確', 'Props off and powered, all four motors spin, each the right way'],
  ['USB 接電腦跑 idf.py monitor，開機訊息沒有一直重開', 'Over USB, idf.py monitor shows it boots without restarting over and over']
];
const IMU = {
  still: ['靜止正常', 'At rest', 'ok', '陀螺儀三軸都在 0 附近小小跳動，加速度 Z 大約 1 g（只有重力）：感測器正常、飛機放得穩。', 'All three gyro axes jitter just around 0 and acceleration Z sits near 1 g, gravity alone: the sensor is fine and the drone is still.'],
  bump: ['桌子被碰', 'Table bumped', 'warn', '突然一個尖峰，很快又回到 0：是外力，不是感測器壞了。如果發生在開機校正（藍燈慢閃）的時候，要放平重開。', 'A sudden spike that dies away fast: an outside knock, not a faulty sensor. If it happens during calibration (slow blue blink), set it level and power up again.'],
  loose: ['馬達鬆動', 'Loose motor', 'bad', '雜訊一直很大：機身在振動。常見原因是馬達沒夾緊、橡膠圈沒壓到底、槳裂了或不平衡。振動會讓飛控算錯姿態，飛起來會抖、會飄。', 'The noise stays large: the frame is vibrating. Usual causes are a loose motor, an unseated ring, or a cracked or unbalanced prop. Vibration spoils the attitude estimate, so it shakes and drifts in the air.'],
  drift: ['校正時被移動', 'Moved while calibrating', 'bad', '明明沒動，某一軸卻一直讀到同一個數字：零點沒校好，通常是開機校正時被移動了。上位機的水平會慢慢歪掉。放平、斷電重開，讓它重新校正。', 'It is still, yet one axis keeps reading the same value: the zero point is off, usually because it moved during calibration. The horizon on the ground station slowly tilts. Set it level, power off and on, and let it calibrate again.']
};
const CHECK = [
  ['機頭朝前、尾部天線朝向自己', 'Nose forward, tail antenna toward you'],
  ['放在水平面上，等機身穩定才接電', 'On a level surface; power up once it is still'],
  ['確認上位機畫面上的水平是平的', 'Check the ground station shows it level'],
  ['連線後機尾綠燈快速閃爍', 'Green at the tail blinks fast once connected'],
  ['機頭紅燈沒有亮（亮代表電量不足）', 'The red at the nose is off (on means low battery)'],
  ['周圍沒有人、沒有易碎物', 'Nobody and nothing fragile nearby', 'add'],
  ['輕推左手油門，飛機很快有反應', 'Nudge the left throttle: the drone responds at once'],
  ['輕推右手搖桿，方向控制正確', 'Nudge the right stick: it moves the right way']
];

/* ================= state ================= */
let step = 0, guardsOn = true, motorSpin = false, sel = null, tagTimer = 0;
const checks = CHECK.map(() => false);
const test = { on: false, t: 0, mode: '', k: null, wrong: [] };
const led = { mode: 'off', t: 0 };
let Dy = PY, DyFrom = PY, Dt = 1;
let camAnim = null, view = 'auto';
const bal = { x: 0, z: 0, load: 0 };                      /* battery offset (mm) and where 3 g of clay sits (0 = none, 1–4 = arm) */
const MB = 8.5, MR = 25, ML = 3;                          /* estimated grams: battery, rest of the drone, clay */
const pid = { P: 30, I: 0, D: 6, dist: true, run: null, ang: 0 };
const chk = { tab: 'v', v: 3.9, imu: 'still', hw: HW.map(() => false), buf: [], acc: 0, t: 0 };

function dTarget(s) { return s === 9 ? 60 : s >= 2 ? H : PY; }
function partTarget(p, s) {
  if (p.key === 'battery' && s >= 5) return { l: [bal.x, BAT.y, BAT.z + bal.z] };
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
  if (s >= 7 && led.mode === 'off') { led.mode = 'link'; led.t = 0; }
  if (s !== 9) { pid.run = null; pid.ang = 0; }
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
  $('#dots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { goStep(+b.dataset.s); toCard(); } });
}
function render() {
  const S = STEPS[step];
  $$('#dots button').forEach((b, i) => { b.classList.toggle('done', i < step); if (i === step) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current'); });
  $('#stepNo').textContent = `${step + 1} / ${STEPS.length}`;
  $('#card').innerHTML = `<h2><small>${String(step + 1).padStart(2, '0')} · ${S.te}</small>${S.t}</h2><p>${S.p}</p><p class="e">${S.pe}</p>` +
    (S.li.length ? '<ul>' + S.li.map(l => `<li${l[2] ? ' class="warn"' : ''}>${l[0]}<small>${l[1]}</small></li>`).join('') + '</ul>' : '') + osHTML(step);
  const od = $('#card details.os'); if (od) od.addEventListener('toggle', () => { osOpen = od.open; });
  $('#prevBtn').disabled = step === 0;
  const nx = STEPS[step + 1];
  $('#nextBtn').disabled = !nx;
  $('#nextBtn').innerHTML = nx ? `下一步 <small>${String(step + 2).padStart(2, '0')} ${nx.k}</small> →` : '最後一步<small>Last step</small>';
  $('#prevBtn').innerHTML = step ? `← 上一步<small>${String(step).padStart(2, '0')} ${STEPS[step - 1].k}</small>` : '← 上一步<small>Back</small>';
  renderTool();
}
function replayBtn() { return `<button class="sbtn" data-act="replay">重播這一步<small>Replay</small></button>`; }
function renderTool() {
  const T = $('#tool');
  if (step === 0) {
    const keys = ['board', 'module', 'mpu', 'motor', 'ring', 'propA', 'propB', 'clip', 'leg', 'frame', 'cammount', 'battery', 'header', 'charger', 'guard'];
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
      <h3 style="margin-top:14px">起飛前檢查 Pre-flight<span id="ckCount">${checks.filter(Boolean).length} / ${CHECK.length}</span></h3>
      ${CHECK.map((c, i) => `<label class="check"><input type="checkbox" data-ck="${i}" ${checks[i] ? 'checked' : ''}><span>${c[0]}${c[2] ? ' <i style="font:400 10px var(--mono);font-style:normal;color:var(--s-dim)">補充 added</i>' : ''}</span><small>${c[1]}</small></label>`).join('')}
      <div class="row"><button class="sbtn pri" id="flyBtn" data-act="hover" ${all && checks.every(Boolean) ? '' : 'disabled'}>試飛<small>Test hover</small></button></div>
      <p class="hint" id="flyHint" style="margin:8px 0 0;font-size:12.5px;color:var(--s-dim)"${all && checks.every(Boolean) ? ' hidden' : ''}>${flyHint(all)}</p>`;
    return;
  }
  if (step === 8) {
    T.innerHTML = `<h3>移動重量 Move the weight<button class="mini" data-act="bal0">置中 Reset</button></h3>
      <label class="sl"><span>電池前後 Fore–aft</span><input type="range" id="bz" min="-8" max="8" step="0.5" value="${bal.z}"><output id="bzO"></output></label>
      <label class="sl"><span>電池左右 Left–right</span><input type="range" id="bx" min="-5" max="5" step="0.5" value="${bal.x}"><output id="bxO"></output></label>
      <div class="chips" style="margin-top:8px"><span class="lab">3 g 黏土 Clay</span>${[0, 4, 1, 3, 2].map(n => `<button data-act="load" data-v="${n}" aria-pressed="${bal.load === n}">${n ? 'M' + n : '不放'}<small>${n ? '' : 'None'}</small></button>`).join('')}</div>
      <h3 style="margin-top:14px">懸停時的馬達出力 Motor output in hover<span>平均 = 100%</span></h3>
      <div class="bars" id="bars"></div><p class="fb" id="balFb"></p>`;
    updBal(); return;
  }
  if (step === 9) {
    T.innerHTML = `<h3>參數 Gains<span>示意 Illustrative</span></h3>
      ${['P', 'I', 'D'].map(k => `<label class="sl"><span>${k}<small>${{ P: '比例 Proportional', I: '積分 Integral', D: '微分 Derivative' }[k]}</small></span><input type="range" data-g="${k}" min="0" max="${{ P: 80, I: 60, D: 10 }[k]}" step="${k === 'D' ? .5 : 1}" value="${pid[k]}"><output>${pid[k]}</output></label>`).join('')}
      <div class="chips" style="margin-top:8px"><span class="lab">範例 Try</span>${PRESETS.map((q, i) => `<button data-act="preset" data-v="${i}">${q[0]}<small>${q[1]}</small></button>`).join('')}</div>
      <label class="check" style="border:0;padding-bottom:0"><input type="checkbox" id="dist" ${pid.dist ? 'checked' : ''}><span>加上往下壓的力（重心偏）</span><small>A steady push downward, like an off-centre weight</small></label>
      <div class="row"><button class="sbtn pri" data-act="pidrun">測試<small>Run</small></button></div>
      <canvas id="plot" class="plot" aria-label="俯仰角對時間的曲線 Pitch angle over time"></canvas>
      <p class="fb" id="pidFb">按「測試」看結果。Press Run.</p>`;
    drawPlot(); return;
  }
  if (step === 10) {
    const tabs = [['v', '電壓', 'Battery'], ['imu', '感測器', 'IMU'], ['hw', '硬體', 'Hardware']];
    let h = `<div class="chips" role="group" aria-label="檢測項目 Checks">${tabs.map(q => `<button data-act="ctab" data-v="${q[0]}" aria-pressed="${chk.tab === q[0]}">${q[1]}<small>${q[2]}</small></button>`).join('')}</div>`;
    if (chk.tab === 'v') h += `<h3 style="margin-top:14px">電池電壓 Battery voltage<span>單顆 1S</span></h3>
      <label class="sl"><span>靜置電壓 At rest</span><input type="range" id="vb" min="3.0" max="4.3" step="0.05" value="${chk.v}"><output id="vbO"></output></label>
      <div class="bars" id="vbar"></div><p class="fb" id="vFb"></p>
      <p class="hint" style="margin:8px 0 0;font-size:12.5px;color:var(--s-dim)">紅燈：韌體 <code>pm_esplane.h</code> 設定低於 3.2 V 持續 5 秒就亮、3.0 V 是極低電壓。3.7 V／3.5 V 的建議是單顆鋰電池的一般經驗，比韌體早一步降落。<br>Red light: the firmware (pm_esplane.h) turns it on after 5 s below 3.2 V, with 3.0 V as critically low. The 3.7 V / 3.5 V advice is general single-cell practice, landing before the firmware warns.</p>`;
    else if (chk.tab === 'imu') h += `<h3 style="margin-top:14px">MPU6050 即時讀數 Live readings<span>示意 Illustrative</span></h3>
      <div class="chips">${Object.keys(IMU).map(k => `<button data-act="imu" data-v="${k}" aria-pressed="${chk.imu === k}">${IMU[k][0]}<small>${IMU[k][1]}</small></button>`).join('')}</div>
      <canvas id="imuPlot" class="plot" aria-label="陀螺儀三軸讀數對時間 Gyro readings over time"></canvas>
      <p class="hint" id="imuRd" style="margin:4px 0 0;font:11px var(--mono);color:var(--s-dim)"></p>
      <p class="fb ${IMU[chk.imu][2]}" id="imuFb">${IMU[chk.imu][3]}<small>${IMU[chk.imu][4]}</small></p>`;
    else h += `<h3 style="margin-top:14px">硬體檢查 Hardware<span id="hwCount">${chk.hw.filter(Boolean).length} / ${HW.length}</span></h3>
      ${HW.map((c, i) => `<label class="check"><input type="checkbox" data-hw="${i}" ${chk.hw[i] ? 'checked' : ''}><span>${c[0]}</span><small>${c[1]}</small></label>`).join('')}
      <p class="fb" id="hwFb"></p>`;
    T.innerHTML = h;
    if (chk.tab === 'v') updV(); else if (chk.tab === 'hw') updHw(); else drawImu();
    return;
  }
  T.innerHTML = `<h3>動畫 Animation</h3><div class="row">${replayBtn()}</div>`;
}

/* ---- balance: shares of hover thrust ---- */
function cog() {
  const M = MB + MR + (bal.load ? ML : 0), L = bal.load ? MOT[bal.load] : null;
  return { x: (MB * bal.x + (L ? ML * L.x * .62 : 0)) / M, z: (MB * bal.z + (L ? ML * L.z * .62 : 0)) / M };
}
function shares() {                    /* each motor's thrust as a share of the average, so that the moments balance */
  const c = cog(), r = [];
  for (let n = 1; n <= 4; n++) { const m = MOT[n]; r[n] = 1 + Math.sign(m.x) * c.x / Math.abs(m.x) + Math.sign(m.z) * c.z / Math.abs(m.z); }
  return r;
}
function updBal() {
  const bzO = $('#bzO'), bxO = $('#bxO'); if (!bzO) return;
  bzO.textContent = (bal.z > 0 ? '後 ' : bal.z < 0 ? '前 ' : '') + Math.abs(bal.z) + ' mm'; bxO.textContent = (bal.x > 0 ? '右 ' : bal.x < 0 ? '左 ' : '') + Math.abs(bal.x) + ' mm';
  const sh = shares(), c = cog();
  let worst = 1, wd = 0;
  $('#bars').innerHTML = [4, 1, 3, 2].map(n => {
    const d = sh[n] - 1, cls = Math.abs(d) > .1 ? 'bad' : Math.abs(d) > .04 ? 'warn' : 'ok';
    if (Math.abs(d) > Math.abs(wd)) { wd = d; worst = n; }
    return `<div class="bar ${cls}"><b>M${n}</b><span><i style="width:${clamp(sh[n] / 1.4, 0, 1) * 100}%"></i><em style="left:${100 / 1.4}%"></em></span><output>${Math.round(sh[n] * 100)}%</output></div>`;
  }).join('');
  const dir = (Math.abs(c.z) < .15 ? '' : c.z < 0 ? '前' : '後') + (Math.abs(c.x) < .15 ? '' : c.x > 0 ? '右' : '左');
  const dirE = [Math.abs(c.z) < .15 ? '' : c.z < 0 ? 'forward' : 'back', Math.abs(c.x) < .15 ? '' : c.x > 0 ? 'right' : 'left'].filter(Boolean).join(' and ');
  const off = Math.hypot(c.x, c.z).toFixed(1);
  const fb = $('#balFb');
  if (Math.abs(wd) <= .04) { fb.className = 'fb ok'; fb.innerHTML = `重心在中心附近（偏 ${off} mm），四顆出力差不到 4%，飛控很輕鬆。<small>The centre of gravity is near the middle (${off} mm off); the four outputs are within 4%, an easy job for the controller.</small>`; }
  else {
    const hard = Math.abs(wd) > .1, mx = Math.max(sh[1], sh[2], sh[3], sh[4]), hi = [1, 2, 3, 4].filter(n => sh[n] >= mx - .01);
    const hiZ = hi.map(n => 'M' + n).join('、'), hiE = hi.map(n => 'M' + n).join(' and '), pc = Math.round(mx * 100);
    fb.className = 'fb ' + (hard ? 'bad' : 'warn');
    fb.innerHTML = `重心往${dir}偏 ${off} mm，${hiZ} 要出 ${pc}%。${hard ? '這側馬達先到上限，風一吹或轉彎就補不回來，電池也掉得快。' : '還飛得起來，但這側馬達比較累、比較熱。'}把電池或負載往反方向移，讓四根條一樣長。<small>The centre of gravity is ${off} mm ${dirE}; ${hiE} ${hi.length > 1 ? 'have' : 'has'} to give ${pc}%. ${hard ? 'The motors on that side reach its limit first, so a gust or a turn cannot be corrected, and the battery drains faster.' : 'It still flies, but those motors work harder and run hotter.'} Move the battery or the load the other way until the four bars match.</small>`;
  }
}

/* ---- PID: a single-axis pitch toy, not ESP-Drone's cascaded controller ---- */
const PRESETS = [['只有小 P', 'Small P', 8, 0, 4], ['P 太大', 'Too much P', 60, 0, 2], ['P + D', 'P and D', 30, 0, 6], ['P + I + D', 'All three', 40, 10, 8]];
const SP = 20, T_END = 4, T_STEP = .3;
function simPid(P, I, D, dist) {
  const dt = .002, out = []; let th = 0, w = 0, u = 0, integ = 0;
  if (dist) { /* start in balance against the push, as if it had been holding level */ integ = 0; }
  for (let k = 0; k <= T_END / dt; k++) {
    const t = k * dt, sp = t >= T_STEP ? SP : 0, e = sp - th;
    integ = clamp(integ + e * dt, -60, 60);
    const cmd = clamp(P * e + I * integ - D * w, -400, 400);
    u += (cmd - u) * dt / .05;
    w += (u - .8 * w + (dist ? -40 : 0)) * dt; th += w * dt;
    if (k % 5 === 0) out.push([t, th]);
  }
  return out;
}
function pidMetrics(d) {
  const after = d.filter(q => q[0] > T_STEP), tail = d.filter(q => q[0] > T_END - 1);
  const peak = Math.max(...after.map(q => q[1])), fin = tail.reduce((a, q) => a + q[1], 0) / tail.length;
  const swing = Math.max(...tail.map(q => q[1])) - Math.min(...tail.map(q => q[1]));
  const reach = after.find(q => q[1] >= SP * .9); return { peak, fin, swing, rise: reach ? reach[0] - T_STEP : null };
}
function pidText(m) {
  const f = v => v.toFixed(1);
  const head = `最高 ${f(m.peak)}°，最後停在 ${f(m.fin)}°（目標 ${SP}°）。`, headE = `Peak ${f(m.peak)}°, settles at ${f(m.fin)}° (target ${SP}°). `;
  if (m.swing > 2 || !isFinite(m.peak)) return ['bad', head + '一直來回晃：P 太大或 D 太小。官方建議的做法是把 P 加到開始晃，再退 5–10%。', headE + 'It keeps oscillating: too much P or too little D. The official method is to raise P until it oscillates, then back off 5–10%.'];
  if (Math.abs(m.fin - SP) > 1) return ['warn', head + `差了 ${f(SP - m.fin)}°：只靠 P 補不回一直存在的力。加一點 I，把累積的誤差消掉。`, headE + `It falls ${f(SP - m.fin)}° short: P alone cannot cancel a steady push. Add some I to remove the accumulated error.`];
  if (m.peak - SP > 4) return ['warn', head + `衝過頭 ${f(m.peak - SP)}°：加一點 D 當煞車，或把 I 減一點。`, headE + `It overshoots by ${f(m.peak - SP)}°: add a little D as a brake, or take some I away.`];
  if (m.rise == null || m.rise > 1.2) return ['warn', head + '到得太慢：加大 P。', headE + 'Too slow to get there: raise P.'];
  return ['ok', head + '快、準、不太晃，這組參數不錯。', headE + 'Fast, accurate and steady: a good set.'];
}
function drawPlot(upto) {
  const cv = $('#plot'); if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 360, Hh = cv.clientHeight || 150;
  cv.width = W * dpr; cv.height = Hh * dpr; const x = cv.getContext('2d'); x.scale(dpr, dpr);
  const pad = 26, X = t => pad + (W - pad - 6) * t / T_END, Y = a => Hh - 18 - (Hh - 30) * (a + 5) / 45;
  x.font = '10px "IBM Plex Mono", monospace'; x.fillStyle = '#9a968d'; x.strokeStyle = '#2e2d2a'; x.lineWidth = 1;
  for (const a of [0, 20, 40]) { x.beginPath(); x.moveTo(pad, Y(a)); x.lineTo(W - 6, Y(a)); x.stroke(); x.fillText(a + '°', 2, Y(a) + 3); }
  for (let t = 0; t <= T_END; t++) x.fillText(t + 's', X(t) - 6, Hh - 4);
  x.fillStyle = 'rgba(159,211,166,.12)'; x.fillRect(X(T_STEP), Y(SP + 1), X(T_END) - X(T_STEP), Y(SP - 1) - Y(SP + 1));
  x.setLineDash([4, 4]); x.strokeStyle = '#9a968d'; x.beginPath(); x.moveTo(X(0), Y(0)); x.lineTo(X(T_STEP), Y(0)); x.lineTo(X(T_STEP), Y(SP)); x.lineTo(X(T_END), Y(SP)); x.stroke(); x.setLineDash([]);
  const d = pid.run && pid.run.data; if (!d) return;
  x.strokeStyle = '#ffb347'; x.lineWidth = 2; x.beginPath(); let first = true;
  for (const [t, a] of d) { if (upto != null && t > upto) break; const yy = Y(clamp(a, -5, 40)); first ? x.moveTo(X(t), yy) : x.lineTo(X(t), yy); first = false; }
  x.stroke();
}
function runPid() {
  pid.run = { data: simPid(pid.P, pid.I, pid.D, pid.dist), t: 0 }; pid.run.m = pidMetrics(pid.run.data);
  const fb = $('#pidFb'); if (fb) { fb.className = 'fb'; fb.textContent = '測試中… Running'; }
}
function pidFrame(dt) {
  const r = pid.run; if (!r || r.t >= T_END) return;
  r.t = Math.min(T_END, r.t + dt * .8);                     /* a little slower than real time */
  const i = Math.min(r.data.length - 1, Math.floor(r.t / .01)); pid.ang = clamp(r.data[i][1], -60, 60);
  drawPlot(r.t);
  if (r.t >= T_END) { const [c, zh, en] = pidText(r.m); const fb = $('#pidFb'); if (fb) { fb.className = 'fb ' + c; fb.innerHTML = `${zh}<small>${en}</small>`; } }
}
/* ---- checks: battery, IMU, hardware ---- */
function vBand(v) {
  if (v >= 4.1) return ['ok', '滿電，可以飛。', 'Full: good to fly.'];
  if (v >= 3.7) return ['ok', '電量夠，可以飛。', 'Enough charge to fly.'];
  if (v >= 3.5) return ['warn', '偏低：這時候該降落了。馬達一出力電壓會再往下掉。', 'Getting low: time to land. The voltage sags further when the motors pull hard.'];
  if (v >= 3.2) return ['bad', '很低：韌體還沒亮紅燈，但已經該停了。', 'Very low: the firmware has not lit the red yet, but you should already have landed.'];
  return ['bad', '太低：立刻降落、充電。鋰電池放到太低會受損，甚至鼓起來。', 'Too low: land and charge now. Running a LiPo this low damages it and can make it swell.'];
}
function updV() {
  const o = $('#vbO'); if (!o) return;
  const v = chk.v, [c, zh, en] = vBand(v), pct = clamp((v - 3.0) / 1.2, 0, 1);
  o.textContent = v.toFixed(2) + ' V';
  $('#vbar').innerHTML = `<div class="bar ${c}"><b>VBAT</b><span><i style="width:${pct * 100}%"></i></span><output>${v.toFixed(2)} V</output></div><div class="bar"><b>GPIO2</b><span><i style="width:${pct * 100}%;opacity:.5"></i></span><output>${(v / 2).toFixed(2)} V</output></div>`;
  const fb = $('#vFb'); fb.className = 'fb ' + c;
  fb.innerHTML = `${zh}主板用 GPIO2 量電池：先分壓成一半再讀，所以 GPIO2 上是 ${(v / 2).toFixed(2)} V。${v < 3.2 ? '低於 3.2 V 超過 5 秒，韌體亮機頭紅燈。' : ''}<small>${en} The board measures the battery on GPIO2 through a divider that halves it, so GPIO2 sees ${(v / 2).toFixed(2)} V.${v < 3.2 ? ' Below 3.2 V for 5 s, the firmware lights the red at the nose.' : ''}</small>`;
}
function updHw() {
  const n = chk.hw.filter(Boolean).length, cnt = $('#hwCount'), fb = $('#hwFb'); if (cnt) cnt.textContent = `${n} / ${HW.length}`;
  if (!fb) return;
  if (n === HW.length) { fb.className = 'fb ok'; fb.innerHTML = '硬體都檢查過了，接著做第 8 步的起飛前檢查。<small>Hardware checked. Go on to the pre-flight check in step 8.</small>'; }
  else { fb.className = 'fb'; fb.innerHTML = `還有 ${HW.length - n} 項。第一次組好、摔過、換過零件之後，都要再查一次。<small>${HW.length - n} to go. Check again after the first build, after a crash and after replacing a part.</small>`; }
}
function gauss() { return (Math.random() + Math.random() + Math.random() - 1.5) * 1.15; }
function imuSample(t) {
  const k = chk.imu; let g = [gauss() * .35, gauss() * .35, gauss() * .35], az = 1 + gauss() * .01;
  if (k === 'bump') { const ph = t % 1.8; if (ph < .35) { const e = Math.exp(-ph * 14) * Math.sin(ph * 60); g = [g[0] + 38 * e, g[1] - 22 * e, g[2] + 9 * e]; az += .5 * e; } }
  if (k === 'loose') { g = g.map(q => q + gauss() * 14); az += gauss() * .28; }
  if (k === 'drift') { g[0] += 4.5; g[2] -= 1.5; }
  return [t, g[0], g[1], g[2], az];
}
function imuFrame(dt) {
  if (step !== 10) return;
  chk.t += dt; chk.acc += dt;
  while (chk.acc >= .01) { chk.acc -= .01; chk.buf.push(imuSample(chk.t - chk.acc)); }
  if (chk.buf.length > 300) chk.buf.splice(0, chk.buf.length - 300);
  if (chk.tab === 'imu') drawImu();
}
function drawImu() {
  const cv = $('#imuPlot'); if (!cv) return;
  const dpr = Math.min(2, window.devicePixelRatio || 1), W = cv.clientWidth || 360, Hh = cv.clientHeight || 150;
  if (cv.width !== W * dpr || cv.height !== Hh * dpr) { cv.width = W * dpr; cv.height = Hh * dpr; }
  const x = cv.getContext('2d'); x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W, Hh);
  const pad = 34, Y = a => Hh / 2 - (Hh / 2 - 10) * clamp(a, -50, 50) / 50, b = chk.buf, X = i => pad + (W - pad - 6) * i / 299;
  x.font = '10px "IBM Plex Mono", monospace'; x.fillStyle = '#9a968d'; x.strokeStyle = '#2e2d2a'; x.lineWidth = 1;
  for (const a of [-50, 0, 50]) { x.beginPath(); x.moveTo(pad, Y(a)); x.lineTo(W - 6, Y(a)); x.stroke(); x.fillText((a > 0 ? '+' : '') + a, 2, Y(a) + 3); }
  x.fillText('°/s', 2, 10);
  const off = 300 - b.length;
  [['#ff6b4f', 1], ['#9fd3a6', 2], ['#4a8cff', 3]].forEach(([c, j]) => { x.strokeStyle = c; x.lineWidth = 1.4; x.beginPath(); b.forEach((q, i) => { i ? x.lineTo(X(i + off), Y(q[j])) : x.moveTo(X(i + off), Y(q[j])); }); x.stroke(); });
  const rd = $('#imuRd');
  if (rd && b.length > 20) {
    const tail = b.slice(-100), avg = j => tail.reduce((s, q) => s + q[j], 0) / tail.length, sd = j => { const m = avg(j); return Math.sqrt(tail.reduce((s, q) => s + (q[j] - m) ** 2, 0) / tail.length); };
    const f = v => (v >= 0 ? '+' : '') + v.toFixed(1);
    rd.innerHTML = `<span style="color:#ff6b4f">gx ${f(avg(1))}</span> · <span style="color:#9fd3a6">gy ${f(avg(2))}</span> · <span style="color:#4a8cff">gz ${f(avg(3))}</span> °/s　抖動 noise ±${Math.max(sd(1), sd(2), sd(3)).toFixed(1)}　az ${avg(4).toFixed(2)} g`;
  }
}
function flyHint(all) {
  if (!all) return '還沒裝槳，回到第 5 步選槳。<br>No props yet; go back to step 5.';
  return '全部勾完才能試飛。<br>Tick every item to unlock the test hover.';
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
  if (act === 'bal0') { bal.x = bal.z = 0; bal.load = 0; renderTool(); return; }
  if (act === 'load') { bal.load = +b.dataset.v; $$('#tool [data-act="load"]').forEach(x => x.setAttribute('aria-pressed', String(x === b))); updBal(); return; }
  if (act === 'preset') { const q = PRESETS[+b.dataset.v]; pid.P = q[2]; pid.I = q[3]; pid.D = q[4]; renderTool(); runPid(); return; }
  if (act === 'pidrun') { runPid(); return; }
  if (act === 'ctab') { chk.tab = b.dataset.v; renderTool(); return; }
  if (act === 'imu') { chk.imu = b.dataset.v; renderTool(); return; }
  if (act === 'guard') { guardsOn = b.dataset.v === '1'; retarget(false); renderTool(); return; }
});
$('#tool').addEventListener('input', e => {
  const t = e.target;
  if (t.id === 'bz' || t.id === 'bx') { bal[t.id === 'bz' ? 'z' : 'x'] = +t.value; updBal(); return; }
  if (t.id === 'vb') { chk.v = +t.value; updV(); return; }
  if (t.dataset.g) { pid[t.dataset.g] = +t.value; t.nextElementSibling.textContent = t.value; }
});
$('#tool').addEventListener('change', e => {
  if (e.target.id === 'dist') { pid.dist = e.target.checked; return; }
  if (e.target.dataset.hw != null) { chk.hw[+e.target.dataset.hw] = e.target.checked; updHw(); return; }
  const c = e.target.closest('input[data-ck]'); if (!c) return;
  checks[+c.dataset.ck] = c.checked;            /* update in place so keyboard focus stays on the box */
  const all = [1, 2, 3, 4].every(n => slots[n].type), ready = all && checks.every(Boolean);
  const cnt = $('#ckCount'); if (cnt) cnt.textContent = `${checks.filter(Boolean).length} / ${CHECK.length}`;
  const fb = $('#flyBtn'); if (fb) fb.disabled = !ready;
  const fh = $('#flyHint'); if (fh) { fh.hidden = ready; fh.innerHTML = flyHint(all); }
});
/* on a phone the bench is pinned on top and the card scrolls under it: after a step change, bring the card's top back into view */
const narrow = window.matchMedia('(max-width: 860px), (max-height: 520px) and (pointer: coarse)');
function toCard() {
  if (!narrow.matches || app.classList.contains('full')) return;
  const top = $('#card').getBoundingClientRect().top, under = $('#top').offsetHeight + stage.offsetHeight + 8;
  if (top < under || top > window.innerHeight * .7) window.scrollBy({ top: top - under, behavior: 'smooth' });
}
$('#prevBtn').addEventListener('click', () => { goStep(step - 1); toCard(); });
$('#nextBtn').addEventListener('click', () => { goStep(step + 1); toCard(); });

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
    default: { const one = test.wrong.length === 1;
      return [`${ws} 裝反：${one ? '那一支' : '這兩支'}往上吹，那${one ? '一角' : '一側'}不但不升反而被往下壓，飛機一起飛就朝 ${ws} 那邊翻過去。`,
              `${ws} reversed: ${one ? 'that prop blows' : 'those props blow'} upward, so that ${one ? 'corner' : 'side'} is pushed down instead of lifted and the drone flips toward ${ws} on take-off.`, 'bad']; }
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
  if (pp.isBoard) { k = boardInfo(h.object); obj = REF[k] || DB; }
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
  if (window.__filmOn) return;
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
  if (window.__filmOn) { last = now; requestAnimationFrame(frame); return; }      /* the film is playing over the page */
  const dt = Math.min(.05, (now - last) / 1000); last = now;
  /* the board */
  if (!test.on) {
    if (Dt < 1) { Dt = Math.min(1, Dt + dt / 1.1); D.position.y = DyFrom + (dTarget(step) - DyFrom) * ease(Dt); }
    else D.position.y = dTarget(step);
  }
  updateTest(dt);
  pidFrame(dt); imuFrame(dt);
  if (!test.on) {
    D.rotation.set(step === 9 ? pid.ang * Math.PI / 180 : 0, 0, 0);
    if (step === 10 && chk.tab === 'imu' && chk.buf.length) {     /* show the shake the trace describes, scaled down */
      const q = chk.buf[chk.buf.length - 1], k = chk.imu === 'loose' ? .0016 : chk.imu === 'bump' ? .004 : 0;
      D.rotation.set(q[1] * k, q[3] * k * .5, q[2] * k);
    }
  }
  updMarkers();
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
    /* firmware ledseq.c: self-test passed = green 7 quick flashes; seq_alive = blue 50 ms every 2 s; seq_calibrated = blue 50 ms every 0.5 s
       (flashes drawn at 90 ms so they show on screen); link = green flash per packet; seq_lowbat = red steady */
    const fl = (t, per) => (t % per) < .09;
    if (led.mode === 'boot') { if (lt < 1.2) r = g = b = true; else if (lt < 2.6) g = ((lt - 1.2) % .2) < .1; else if (lt < 6) b = fl(lt - 2.6, 2); else b = fl(lt - 6, .5); }
    else if (led.mode === 'link') { b = fl(lt, .5); g = Math.random() < .35; }
    else if (led.mode === 'low') { r = true; b = fl(lt, .5); }
  }
  if (step === 10 && chk.v < 3.2) r = true;                 /* firmware PM_BAT_LOW_VOLTAGE 3.2 V (after 5 s below) */
  setLed('r', r); setLed('g', g); setLed('b', b);
  if (step === 6) { const st = $('#ledState'); if (st) { const s2 = led.mode === 'boot' ? (lt < 1.2 ? '燈全亮：開機 Power on' : lt < 2.6 ? '綠燈快閃：自檢通過 Self-test passed' : lt < 6 ? '藍燈每 2 秒閃：等校正，別動 Calibrating' : '藍燈每 0.5 秒閃：校正好了 Calibrated') : ledText(); if (st.textContent !== s2) st.textContent = s2; }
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
let s0 = 0; const hm = /^#s(\d+)$/.exec(location.hash); if (hm) s0 = clamp(+hm[1] - 1, 0, STEPS.length - 1);
D.position.y = dTarget(s0); step = s0; retarget(true); snapAll();
for (const p of parts) { const pose = partTarget(p, s0); targetWorld(pose, p.obj.position, p.obj.quaternion); }
flyCam(STEPS[s0].cam, true); render();
window.__drone = { goStep, setSlot, startTest, slots, get step() { return step; }, renderer, scene, cam, test, select };
resize(); spy(); requestAnimationFrame(frame);
})();
