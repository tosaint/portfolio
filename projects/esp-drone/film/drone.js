/* The ESP32-S2-Drone V1.2 for the film: the same geometry as ../js/app.js (keep the two in step when a part changes).
   Built in millimetres as there, then turned so the nose points to +x and scaled by K. buildDrone(S) adds it to scene S. */
function buildDrone(S) {
'use strict';
const K = .002, lin = c => new THREE.Color(c).convertSRGBToLinear();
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
const D = new THREE.Group();           /* the board; parts fitted to the drone follow it */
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
    const a = box(L, 1, 3.8, M.pcb, (c[0] + e[0]) / 2, .5, (c[1] + e[1]) / 2, DB); a.rotation.y = m.th; a.userData.arm = 1;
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
function headerObj() { const g = new THREE.Group(); box(2, 2.5, 16, M.black, 0, 1.25, 0, g); for (let i = 0; i < 8; i++) box(.5, 10, .5, M.gold, 0, .8, -7 + i * 2, g); return g; }
function motorObj(m) {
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
  g.userData.rot = rot; return g;
}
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

function batteryObj() {
  const g = new THREE.Group();
  box(19, 6.2, 24, M.cell, 0, 0, 0, g); box(19.2, 1.2, 24.2, M.cellEdge, 0, -2.6, 0, g);
  box(12, .4, 3, M.white, 0, 3.2, 4, g);
  const bl = label('1S 3.7V 300mAh', 11, 0, 40, '#2b2a27'); bl.position.set(0, 3.42, 4); g.add(bl);
  /* lead: from the front face to the socket J7 at front left (battery-local; battery sits at (0, BAT.y, BAT.z)) */
  tube([[-3, 0, -12], [-6, .6, -15], [-12, .4, -16], [-17.4, -3.6, -12.6]], .55, M.wR, g);
  tube([[-1.5, 0, -12], [-5, -.2, -15.8], [-12.5, -.6, -16.8], [-16.4, -4.2, -12.6]], .55, M.wK, g);
  box(5.6, 3, 3.4, M.white, -17.4, -4.5, -11.9, g);
  return g;
}
/* one entry per kit part, already in place on the drone */
const parts = [], put = (kind, name, o, x, y, z, rx, ry, m) => { o.position.set(x, y, z); o.rotation.set(rx || 0, ry || 0, 0); D.add(o); parts.push({ kind, name, o, m }); };
MOT.slice(1).forEach(m => { const c = clipObj(); c.position.set(m.x, 0, m.z); c.rotation.y = m.th; c.traverse(o => { o.userData.arm = 1; }); DB.add(c); });
parts.push({ kind: 'board', name: '主控板', o: DB });
MOT.slice(1).forEach(m => put('leg', '腳架', legObj(), m.x, -H, m.z, 0, m.th, m));
MOT.slice(1).forEach(m => { const r = new THREE.Group(); ringY(4.6, 3.5, 4, M.rubber, 0, 0, 0, r); put('ring', '橡膠圈', r, m.x, -2, m.z, 0, 0, m); });
MOT.slice(1).forEach(m => put('motor', '716 空心杯馬達', motorObj(m), m.x, 0, m.z, 0, 0, m));
MOT.slice(1).forEach(m => { const o = propObj(m.prop), d = o.userData.disc; d.parent.remove(d); put('prop', '螺旋槳 ' + m.prop, o, m.x, 10.3, m.z, 0, [0, .5, -.75, .7, .15][m.n], m); });
for (const x of [-HX, HX]) put('header', '8 Pin 排針', headerObj(), x, 5.3, HZ);
put('battery', '300 mAh 電池', batteryObj(), 0, BAT.y, BAT.z);
put('frame', '電池框', frameObj(), 0, 13.1, HZ, Math.PI);
/* motion-blur discs for the flight: two soft smears trailing the blades */
const blur = MOT.slice(1).map(m => {
  const t = canvasTex(256, 256, x => { const im = x.createImageData(256, 256), c = m.prop === 'A' ? [229, 72, 42] : [27, 27, 27];
    for (let j = 0; j < 256; j++) for (let i = 0; i < 256; i++) { const dx = (i - 127.5) / 127.5, dy = (j - 127.5) / 127.5, r = Math.hypot(dx, dy), a = Math.atan2(dy, dx); let k = ((m.cw ? a : -a) / Math.PI + 2) % 1;
      const q = (j * 256 + i) * 4; im.data[q] = c[0]; im.data[q + 1] = c[1]; im.data[q + 2] = c[2]; im.data[q + 3] = r > 1 || r < .1 ? 0 : 255 * (.16 + .30 * k * k) * Math.min(1, (1 - r) * 14); }
    x.putImageData(im, 0, 0); });
  const o = new THREE.Mesh(new THREE.CircleGeometry(23, 64).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, side: THREE.DoubleSide }));
  o.position.set(m.x, 10.6, m.z); o.visible = false; o.renderOrder = 6; D.add(o); return { o, m };
});
/* millimetres → film units: scale every geometry and offset once, so no object carries a scale */
const seen = new Set();
D.traverse(o => { o.position.multiplyScalar(K); if (o.isMesh) { o.castShadow = !o.material.transparent; o.receiveShadow = !o.material.transparent; if (!seen.has(o.geometry)) { seen.add(o.geometry); o.geometry.scale(K, K, K);
  if (o.geometry.type === 'TubeGeometry') { const p = o.geometry.parameters.path; o.geometry.parameters.path = { getPoint: t => p.getPoint(t).multiplyScalar(K) }; } } } });
D.position.set(0, H * K, 0); D.rotation.y = -Math.PI / 2;
const car = new THREE.Group(); S.add(car); car.add(D); car.updateMatrixWorld(true);
return { car, parts, blur, DB, M, K, setLed };
}
