/* The rover's 3D model for the film: the same geometry as ../index.html (keep the two in step when a part changes).
   buildRover(R, S) adds the car to scene S and returns its parts. Units are metres, y up, x forward. */
function buildRover(R, S) {
'use strict';
const V3 = THREE.Vector3;
const U_SH = { GND3: 'GND.1', GND1: 'GND.2', GND2: 'GND.3' };
const ux = (n, fb) => (typeof UNO_PINS !== 'undefined' && UNO_PINS[U_SH[n] || n]) ? UNO_PINS[U_SH[n] || n][0] : fb;
const UDIG = [['SCL', 18.796], ['SDA', 21.336], ['AREF', 23.876], ['GND3', 26.416], ['D13', 28.956], ['D12', 31.496], ['D11', 34.036], ['D10', 36.576], ['D9', 39.116], ['D8', 41.656], ['D7', 45.72], ['D6', 48.26], ['D5', 50.8], ['D4', 53.34], ['D3', 55.88], ['D2', 58.42], ['D1', 60.96], ['D0', 63.5]].map(([n, x]) => [n, ux(n, x)]);
const UPWR = [['NC', 27.94], ['IOREF', 30.48], ['RESET', 33.02], ['3V3', 35.56], ['5V', 38.1], ['GND1', 40.64], ['GND2', 43.18], ['VIN', 45.72], ['A0', 50.8], ['A1', 53.34], ['A2', 55.88], ['A3', 58.42], ['A4', 60.96], ['A5', 63.5]].map(([n, x]) => [n, ux(n, x)]);
const UPIN = {}; UDIG.forEach(([n, x]) => { UPIN[n] = [x, 50.8]; }); UPWR.forEach(([n, x]) => { UPIN[n] = [x, 2.54]; });
const PWMP = [3, 5, 6, 9, 10, 11];
function pinName(n) { if (/^GND/.test(n)) return 'GND'; if (n === '3V3') return '3.3V'; if (n === 'VIN') return 'Vin'; if (/^D\d+$/.test(n)) return (PWMP.includes(+n.slice(1)) ? '~' : '') + n.slice(1); return n; }
const LW = { kind: 'do', n: 3 };
const lineSig = () => { const ks = LW.n === 5 ? [0, 1, 2, 3, 4] : [1, 2, 3]; return ks.map(k => ({ bar: (LW.kind === 'do' ? 'D' : 'A') + (k + 1), uno: 'A' + k, k })); };
const SIGC = [0xf3f1ea, 0x9a9a9a, 0x8a5cc8, 0x2d6fd6, 0x2fa84f];
/* which pin goes where: [module, pin, en, UNO pin or breadboard row, colour, (label)] */
const WSUB = [
  { conns: [['L298N', '12V 端子', '12V terminal', 'VIN', 0xc93225], ['L298N', 'GND 端子', 'GND terminal', 'GND1', 0x222222]] },
  { conns: [['UNO', '5V', '5V', 'BB5', 0xd23a2a, '5V'], ['UNO', 'GND', 'GND', 'BBG', 0x222222, 'GND2']] },
  { conns: [['L298N', 'ENA', 'left speed', 'D5', 0x7d4cc2], ['L298N', 'IN1', 'left dir.', 'D7', 0xf08a24], ['L298N', 'IN2', 'left dir.', 'D8', 0xf2cf2a], ['L298N', 'IN3', 'right dir.', 'D4', 0x2fa84f], ['L298N', 'IN4', 'right dir.', 'D2', 0x2d6fd6], ['L298N', 'ENB', 'right speed', 'D6', 0x8a8a8a]] },
  { conns: [['HC-SR04', 'VCC', 'VCC', 'BB5', 0xd23a2a], ['HC-SR04', 'Trig', 'Trig', 'D11', 0x2fa84f], ['HC-SR04', 'Echo', 'Echo', 'D12', 0x2d6fd6], ['HC-SR04', 'GND', 'GND', 'BBG', 0x222222]] },
  { conns: [['SG90', '橘 訊號', 'orange, signal', 'D10', 0xf08a24], ['SG90', '紅 5V', 'red, 5V', 'BB5', 0xd23a2a], ['SG90', '棕 GND', 'brown, GND', 'BBG', 0x6b4226]] },
  { conns: [['LED', '長腳（經 220Ω）', 'anode via 220 Ω', 'D13', 0xd23a2a], ['LED', '短腳', 'cathode', 'GND3', 0x222222], ['蜂鳴器', '正極 +', 'plus', 'D3', 0xf2cf2a], ['蜂鳴器', '負極 −', 'minus', 'BBG', 0x222222]] },
  { line: true, conns: [['循線', '5V', '5V', 'BB5', 0xd23a2a], ['循線', 'GND', 'GND', 'BBG', 0x222222]] },
  { conns: [] }
];
function subConns(i) {
  const g = WSUB[i]; if (!g.line) return g.conns;
  return g.conns.concat(lineSig().map(q => ['循線', q.bar, q.bar, q.uno, SIGC[q.k]]));
}
const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, metalness: 0 }, o || {}));
const MAT = {
  acr: std(0xeaf6fa, { roughness: .08, transparent: true, opacity: .3 }),
  yel: std(0xf0bd2e, { roughness: .5 }), can: std(0xc6cacf, { metalness: .8, roughness: .28 }), cream: std(0xf1e8d2, { roughness: .5 }),
  dark: std(0x1c1c1e, { roughness: .75 }), tire: std(0x18181a, { roughness: .92, side: THREE.DoubleSide }), brass: std(0xc9a14a, { metalness: .85, roughness: .32 }),
  steel: std(0xb9bdc3, { metalness: .85, roughness: .3 }), teal: std(0x0c7c86, { roughness: .45 }), red: std(0xbf2a1f, { roughness: .45 }), blueT: std(0x2a64c7, { roughness: .5 }),
  sg: std(0x3561cf, { roughness: .35, transparent: true, opacity: .93 }), hc: std(0x1f4c9e, { roughness: .45 }), gold: std(0xd8b34e, { metalness: .8, roughness: .3 }),
  white: std(0xf6f4ef, { roughness: .5 }), cell: std(0x2c7fd8, { roughness: .35 }), chip: std(0x151517, { roughness: .4 }), wood: std(0xd8bd8c, { roughness: .85 }),
  kraft: std(0xd4b382, { roughness: .9 }), tape: std(0xc49a5e, { roughness: .6 }), board: std(0xfbfaf6, { roughness: .8 }), res: std(0xd9c49a, { roughness: .5 }), led: std(0xe0281c, { roughness: .2, transparent: true, opacity: .9, emissive: 0xff2a1a, emissiveIntensity: 0 }),
  buz: std(0x1c1c1e, { roughness: .6, emissive: 0xffc93c, emissiveIntensity: 0 }), grey: std(0x8f8b84, { roughness: .6 })
};
function mesh(geo, mat, x, y, z, p) { const m = new THREE.Mesh(geo, mat); m.position.set(x || 0, y || 0, z || 0); m.castShadow = true; m.receiveShadow = true; if (p) p.add(m); return m; }
const B = (w, h, d, mat, x, y, z, p) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z, p);
function C(r, h, mat, x, y, z, p, axis, seg) { const m = mesh(new THREE.CylinderGeometry(r, r, h, seg || 20), mat, x, y, z, p); if (axis === 'x') m.rotation.z = Math.PI / 2; else if (axis === 'z') m.rotation.x = Math.PI / 2; return m; }
function rrect(w, h, r) { const s = new THREE.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
function hole(s, x, y, r) { const h = new THREE.Path(); h.absarc(x, y, r, 0, Math.PI * 2, true); s.holes.push(h); }
function slot(s, x, y, w, h) { const p = new THREE.Path(); p.moveTo(x - w / 2, y - h / 2); p.lineTo(x - w / 2, y + h / 2); p.lineTo(x + w / 2, y + h / 2); p.lineTo(x + w / 2, y - h / 2); p.closePath(); s.holes.push(p); }
/* shape in plan (shape x → x, shape y → -z), thickness along y, centred */
function slab(shape, t, mat, p) { const g = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false, curveSegments: 8 }); g.rotateX(-Math.PI / 2); g.translate(0, -t / 2, 0); return mesh(g, mat, 0, 0, 0, p); }
/* shape in the XY plane, extruded along z, centred */
function prism(shape, d, mat, p) { const g = new THREE.ExtrudeGeometry(shape, { depth: d, bevelEnabled: false, curveSegments: 10 }); g.translate(0, 0, -d / 2); return mesh(g, mat, 0, 0, 0, p); }
function flatCircle(r, c) { const s = new THREE.Shape(), t = Math.acos(c / r); s.absarc(0, 0, r, t, Math.PI - t, false); s.absarc(0, 0, r, Math.PI + t, 2 * Math.PI - t, false); s.closePath(); return s; }
function canvasTex(w, h, draw) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = 4; return t; }
function wire(pts, color, parent, opt) {
  opt = opt || {};
  const cu = new THREE.CatmullRomCurve3(pts.map(p => new V3(p[0], p[1], p[2])));
  const g = new THREE.Group();
  const tm = mesh(new THREE.TubeGeometry(cu, Math.max(16, pts.length * 10), opt.r || .00075, 6), std(color, { roughness: .55 }), 0, 0, 0, g);
  tm.castShadow = false;
  if (opt.dupont !== false) for (const t of [0, 1]) {
    const pt = cu.getPoint(t), tg = cu.getTangent(t);
    const h = B(.0025, .0025, .011, MAT.dark, 0, 0, 0, g);
    h.quaternion.setFromUnitVectors(new V3(0, 0, 1), tg); h.position.copy(pt).addScaledVector(tg, t ? -.0045 : .0045);
  }
  parent.add(g); return g;
}

/* ---------- shared Arduino parts (projects/shared/arduino/parts3d.js), built in millimetres ---------- */
const KIT = Scene3D.kit();
S.environment = Scene3D.envMap(R);   /* metal parts need a soft studio reflection */
/* a part group in mm, held in a group scaled to metres */
function mmHolder(part, parent, x, y, z, ry) { const h = new THREE.Group(); h.scale.setScalar(.001); h.position.set(x, y, z); h.rotation.y = ry || 0; h.add(part.group || part); parent.add(h); return h; }
/* a point given in a part's own mm frame, in car coordinates (call while the car sits at its home pose) */
function toCar(obj, p) { const v = new V3(p.x, p.y, p.z); obj.updateWorldMatrix(true, false); obj.localToWorld(v); car.updateWorldMatrix(true, false); car.worldToLocal(v); return [v.x, v.y, v.z]; }
/* a shared jumper wire following a route given in metres; ends: 'pin' into a socket, 'sock' onto a pin, 'bare', 'none' */
function swire(pts, color, parent, ends, r) {
  const h = new THREE.Group(); h.scale.setScalar(.001); parent.add(h);
  h.add(KIT.build.wire({ pts: pts.map(q => [q[0] * 1000, q[1] * 1000, q[2] * 1000]), color, ends: ends || ['pin', 'pin'], r }).group);
  return h;
}

/* ---------- parts registry: each part knows its step and where it waits on the mat ---------- */
const car = new THREE.Group(); S.add(car);
const parts = [];
function tag(o, s, tray, rot) {
  const p = { o, s, home: o.position.clone(), homeQ: o.quaternion.clone(), tray: null, trayQ: null };
  if (tray) {
    const t = new V3(tray[0], tray[1], tray[2]);
    if (o.parent && o.parent !== car) t.sub(o.parent.position);
    p.tray = t; p.trayQ = new THREE.Quaternion().setFromEuler(new THREE.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0)).multiply(o.quaternion);
  }
  parts.push(p); return o;
}

/* plates: 250 × 115 × 3 mm, holes for standoffs, slots for the T-brackets, a wire slot */
const PL = .25, PW = .115, PT = .003;
const UNO_HOLES = [[13.97, 2.54], [15.24, 50.8], [66.04, 7.62], [66.04, 35.56]];
const POSTS = [[.112, .045], [.112, -.045], [0, .045], [0, -.045], [-.112, .045], [-.112, -.045]];
function plateShape(top) {
  const s = rrect(PL, PW, .014);
  for (const p of POSTS) hole(s, p[0], -p[1], .0017);
  if (!top) for (const sx of [1, -1]) for (const sz of [1, -1]) { slot(s, sx * .058, -sz * .0372, .02, .0032); slot(s, sx * .058, -sz * .0628, .02, .0032); }
  else { slot(s, .025, 0, .012, .03); for (const p of UNO_HOLES) hole(s, -.06 + (p[0] - 34.29) / 1000, (p[1] - 26.67) / 1000, .0016); slot(s, .1, 0, .013, .024); }
  hole(s, -.07, 0, .004); hole(s, .07, 0, .004);
  return s;
}
const plateBot = slab(plateShape(false), PT, MAT.acr, car); plateBot.position.y = .02; plateBot.castShadow = false;
const plateTop = slab(plateShape(true), PT, MAT.acr, car); plateTop.position.y = .053; plateTop.castShadow = false;

/* TT motor + wheel from the shared library; the wheel is taken off and fitted last (step 13) */
const motors = [], stubEnds = [];
const AX = new V3(0, 1, 0);
function makeMotor(sx, sz) {
  const m = KIT.build.mot({ x: 0, z: 0, rot: 0, stand: false });
  const th = sx > 0 ? 0 : Math.PI;   /* can toward the middle of the car; the shaft runs out both sides */
  const ax = new V3(.010, .036, 0).applyAxisAngle(AX, th);
  const h = mmHolder(m, car, sx * .088 - ax.x, .033 - ax.y, sz * .05 - ax.z, th);
  m.wheel.parent.remove(m.wheel); m.wheel.position.set(0, 0, 0);
  /* step 2: short leads soldered on the tabs, in the motor's own mm frame */
  const lead = new THREE.Group(); m.group.add(lead);
  const ends = {};
  for (const [k, col, dz] of [['A', 0xc93225, -1], ['B', 0x222222, 1]]) {
    const t = m.sockets[k], z0 = t.z, e = [t.x - 13, t.y - 3, z0 + dz * 1.5];
    const hl = KIT.build.wire({ pts: [[t.x, t.y, t.z], [t.x - 4, t.y + 6, z0], [t.x - 10, t.y + 3, z0 + dz], e], color: col, ends: ['bare', 'none'], r: .8 });
    lead.add(hl.group); ends[k] = e;
  }
  tag(lead, 2);
  stubEnds.push({ sx, sz, red: new V3(...toCar(m.group, { x: ends.A[0], y: ends.A[1], z: ends.A[2] })), blk: new V3(...toCar(m.group, { x: ends.B[0], y: ends.B[1], z: ends.B[2] })) });
  let shaft = null; m.group.traverse(o => { if (o.isMesh && o.material === KIT.M.white && o.geometry.parameters && o.geometry.parameters.height === 46) shaft = o; });
  motors.push({ h, m, sx, sz, shaft });
  return h;
}
/* T-brackets and screws, one set per motor */
function makeMount(sx, sz) {
  const g = new THREE.Group(); g.position.set(sx * .058, 0, sz * .05); car.add(g);
  for (const dz of [-.0128, .0128]) {
    B(.02, .028, .003, MAT.acr, 0, .0215 + .014, dz, g).castShadow = false;
    B(.012, .004, .003, MAT.acr, 0, .0195, dz, g).castShadow = false;
  }
  for (const dy of [.027, .039]) { C(.0014, .033, MAT.steel, 0, dy, 0, g, 'z', 10); C(.003, .0025, MAT.steel, 0, dy, .0155 * (sz > 0 ? 1 : -1) + sz * .002, g, 'z', 6); C(.0028, .002, MAT.steel, 0, dy, -sz * .0165, g, 'z', 16); }
  return g;
}
/* wheels: the shared wheel, axis z */
const wheels = [];
function makeWheel(sx, sz) {
  const mo = motors.find(q => q.sx === sx && q.sz === sz);
  const h = mmHolder(mo.m.wheel, car, sx * .088, .033, sz * .077, 0);
  wheels.push({ g: mo.m.wheel, side: sz });
  return h;
}
/* 2 × 18650 holder with its own slide switch at the rear end */
let BAT;
function makeBattery() { BAT = KIT.build.bat({ x: 0, z: 0, rot: 0 }); return mmHolder(BAT, car, 0, .0215, 0, 0); }
/* L298N from the shared library: motor outputs face the sides, logic header and power terminal face the UNO */
let DRV;
function makeL298() { DRV = KIT.build.drv({ x: 0, z: 0, rot: 0 }); return mmHolder(DRV, car, .0665, .0215, 0, -Math.PI / 2); }
/* Arduino UNO R4 WiFi from the shared library, on four short standoffs */
const UNO_X = -.06;
let UNOH;
function makeUNO() {
  const g = new THREE.Group(); g.position.set(UNO_X, .0605, 0); car.add(g);
  const u = KIT.build.uno();
  u.group.traverse(o => { if (o.isMesh && o.material === KIT.M.rubber && o.geometry.type === 'CylinderGeometry') o.visible = false; });   /* standoffs instead of the rubber feet */
  UNOH = mmHolder(u, g, -.06 - (-.0475) - UNO_X, -.002, 0, 0);
  for (const p of UNO_HOLES) C(.0024, .006, MAT.brass, (p[0] - 34.29) / 1000, -.003, -(p[1] - 26.67) / 1000, g, null, 6);
  return g;
}
/* SG90 body; the horn and the sonar sit on a pivot that turns */
function makeServo() {
  const g = new THREE.Group(); g.position.set(.1, .0545, 0); car.add(g);
  B(.0122, .0225, .0228, MAT.sg, 0, .01125, 0, g);
  B(.0122, .0025, .0322, MAT.sg, 0, .0165, 0, g);
  for (const z of [-.0141, .0141]) C(.001, .0028, MAT.steel, 0, .0172, z, g, null, 8);
  C(.006, .004, MAT.sg, 0, .0245, .0055, g, null, 20);
  C(.0024, .003, MAT.white, 0, .0275, 0, g, null, 14);
  return g;
}
const piv = new THREE.Group(); piv.position.set(.1, .0835, 0); car.add(piv);
function makeHorn() {
  const g = new THREE.Group(); piv.add(g);
  C(.0036, .0034, MAT.white, 0, 0, 0, g, null, 16);
  const s = new THREE.Shape(); s.moveTo(0, -.0036); s.lineTo(.0155, -.0018); s.absarc(.0155, 0, .0018, -Math.PI / 2, Math.PI / 2, false); s.lineTo(0, .0036); s.closePath();
  const a = slab(s, .0014, MAT.white, g); a.position.y = .001; a.rotation.y = Math.PI;
  return g;
}
function makeSonar() {
  const g = new THREE.Group(); piv.add(g);
  B(.016, .002, .026, MAT.dark, -.002, .003, 0, g);
  B(.002, .038, .046, MAT.dark, -.0015, .022, 0, g);
  const hc = KIT.build.hc({ x: 0, y: 0, z: 0, rot: 0 });   /* transducers toward +z, turned to look forward */
  mmHolder(hc, g, .0011, .0185, 0, Math.PI / 2);
  return g;
}
function makeLED() {
  const g = new THREE.Group(); g.position.set(.112, .0545, .045); car.add(g);
  C(.0025, .005, MAT.led, 0, .0085, 0, g, null, 16);
  const tip = mesh(new THREE.SphereGeometry(.0025, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), MAT.led, 0, .011, 0, g);
  C(.0029, .001, MAT.led, 0, .0062, 0, g, null, 16);
  for (const z of [-.0013, .0013]) B(.0005, .006, .0005, MAT.steel, 0, .003, z, g);
  C(.0009, .006, MAT.res, -.008, .0025, .0, g, 'x', 10);
  for (const x of [-.0055, -.0026]) C(.00095, .0006, MAT.dark, -.008 + x + .0041, .0025, 0, g, 'x', 10);
  g.userData.tip = tip;
  return g;
}
const sensLed = [];
const SENS_Z = [-.03, -.015, 0, .015, .03];
let sensGap = 15, sensAhead = .118;          /* sensor spacing (mm) and distance ahead of the axle (m) */
const barCh = []; let barPcb = null, barGroup = null;
function makeLineBar() {
  const g = new THREE.Group(); g.position.set(.118, .0122, 0); car.add(g); barGroup = g;
  barPcb = B(.014, .0016, .08, std(0x141416, { roughness: .5 }), 0, 0, 0, g);
  SENS_Z.forEach((z, i) => {
    const h = new THREE.Group(); h.position.z = z; g.add(h); barCh.push(h);
    B(.0058, .0068, .0102, MAT.chip, .001, -.0042, 0, h);
    C(.0021, .0012, std(0x3a6fd0, { roughness: .2 }), .001, -.0082, -.0025, h, null, 12);
    C(.0021, .0012, MAT.dark, .001, -.0082, .0025, h, null, 12);
    B(.004, .0032, .004, MAT.blueT, .0016, .0024, 0, h);
    const lm = std(0xff2a1a, { roughness: .3, emissive: 0xff2a1a, emissiveIntensity: 0 });
    B(.0018, .0009, .0012, lm, .0052, .0012, .004, h); sensLed.push(lm);
  });
  for (let i = 0; i < 12; i++) B(.006, .0007, .0007, MAT.gold, -.0098, .0004, (i - 5.5) * .00254, g);
  B(.0026, .0026, .031, MAT.dark, -.0074, .0013, 0, g);
  const lab = new THREE.Mesh(new THREE.PlaneGeometry(.0058, .031), new THREE.MeshStandardMaterial({ transparent: true, roughness: .7, map: canvasTex(174, 930, (x) => {
    x.fillStyle = '#fff'; x.font = '600 50px IBM Plex Mono, monospace'; x.textBaseline = 'middle';
    ['GND', '5V', 'D1', 'D2', 'D3', 'D4', 'D5', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((t, i) => x.fillText(t, 8, 465 + (i - 5.5) * .00254 / .031 * 930));
  }) }));
  lab.rotation.x = -Math.PI / 2; lab.position.set(-.0028, .00082, 0); g.add(lab);
  for (const z of [-.036, .036]) C(.0024, .0063, MAT.brass, -.002, .0039, z, g, null, 6);
  return g;
}
/* mini breadboard, 170 tie points: 17 columns, rows a–e and f–j */
const BBX = -.0025, BBY = .0545;   /* turned 90°: columns run across the car, rows f–j toward the front */
const bbPt = (c, r) => [BBX + (r < 5 ? -(.00381 + (4 - r) * .00254) : .00381 + (r - 5) * .00254), BBY + .0085, -(c - 9) * .00254];
function makeBB() {
  const g = new THREE.Group(); g.position.set(BBX, BBY, 0); g.rotation.y = Math.PI / 2; car.add(g);
  B(.047, .0085, .035, MAT.board, 0, .00425, 0, g);
  const tex = canvasTex(940, 700, (x, w, h) => {
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, w, h);
    const X = c => w / 2 + (c - 9) * 50.8, Y = r => h / 2 - (r < 5 ? -(76.2 + (4 - r) * 50.8) : 76.2 + (r - 5) * 50.8);
    x.fillStyle = '#e4dfd3'; x.fillRect(0, h / 2 - 22, w, 44);
    for (const [c, colr] of [[2, 'rgba(210,58,42,.22)'], [4, 'rgba(43,42,39,.16)']]) { x.fillStyle = colr; x.fillRect(X(c) - 22, Y(5) - 24, 44, Y(9) - Y(5) + 48); }
    for (let c = 1; c <= 17; c++) for (let r = 0; r < 10; r++) { x.fillStyle = '#3a3936'; x.fillRect(X(c) - 9, Y(r) - 9, 18, 18); }
    x.fillStyle = '#8b877e'; x.font = '26px IBM Plex Mono, monospace'; x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const c of [1, 5, 10, 15]) x.fillText(String(c), X(c), 20);
    'abcdefghij'.split('').forEach((t, r) => x.fillText(t, 16, Y(r)));
    x.font = '600 28px IBM Plex Mono, monospace'; x.fillStyle = '#d23a2a'; x.fillText('+5V', X(2), h - 18); x.fillStyle = '#2b2a27'; x.fillText('GND', X(4) + 6, h - 18);
  });
  const t = new THREE.Mesh(new THREE.PlaneGeometry(.047, .035), new THREE.MeshStandardMaterial({ map: tex, roughness: .8 })); t.rotation.x = -Math.PI / 2; t.position.y = .00855; g.add(t);
  return g;
}
function makeBuzzer() {
  const g = new THREE.Group(); g.position.set(.112, .0545, -.045); car.add(g);
  C(.006, .0085, MAT.buz, 0, .00425, 0, g, null, 24); C(.0012, .0003, MAT.white, 0, .0087, 0, g, null, 10);
  return g;
}

/* ---------- assemble, with each part's step and its spot on the mat ---------- */
tag(plateBot, 3, [-.02, .0015, -.205]);
tag(plateTop, 6, [-.02, .0046, -.205]);
const MOTOR_TRAY = { '1,-1': [.24, -.15], '1,1': [.34, -.15], '-1,-1': [.2, -.1], '-1,1': [.3, -.1] };
[[1, -1], [1, 1], [-1, -1], [-1, 1]].forEach(([sx, sz]) => {
  const m = makeMotor(sx, sz); const t = MOTOR_TRAY[sx + ',' + sz]; tag(m, 3, [t[0], .01125, t[1]]);
});
[[1, -1], [1, 1], [-1, -1], [-1, 1]].forEach(([sx, sz], i) => tag(makeMount(sx, sz), 3, [.375, -.0185, -.25 + i * .022]));
const battery = tag(makeBattery(), 4, [.37, 0, .07]);
const l298 = tag(makeL298(), 5, [.21, .0039, -.245]);
POSTS.forEach((p, i) => tag(C(.0028, .03, MAT.brass, p[0], .0215 + .015, p[1], car, null, 6), 6, [.355 + (i % 3) * .01, .015, -.035 + Math.floor(i / 3) * .012]));
const uno = tag(makeUNO(), 6, [.3, .0068, -.245]);
tag(makeServo(), 7, [.2, 0, -.04]);
tag(makeHorn(), 7, [.225, .0017, -.012]);
const sonar = tag(makeSonar(), 8, [.255, 0, -.04]);
const led = tag(makeLED(), 9, [.29, 0, -.02]);
tag(makeBuzzer(), 9, [.31, 0, -.045]);
tag(makeBB(), 9, [.2, -.0545, .1]);
tag(makeLineBar(), 10, [-.175, .009, 0]);
function layoutBar() {
  const k = sensGap / 15; barCh.forEach((h, i) => { h.position.z = SENS_Z[i] * k; }); barPcb.scale.z = k;
  const p = parts.find(q => q.o === barGroup); p.home.x = sensAhead; barGroup.position.x = sensAhead;
}
[[1, -1], [1, 1], [-1, -1], [-1, 1]].forEach(([sx, sz], i) => tag(makeWheel(sx, sz), 13, [.21 + (i % 2) * .08, .013, .03 + Math.floor(i / 2) * .075], [Math.PI / 2, 0, 0]));

/* step 5: motor extensions to the L298N terminals, battery to the power terminal */
const DRVP = {};   /* L298N sockets in car coordinates */
for (const k of ['OUT1', 'OUT2', 'OUT3', 'OUT4', 'V12', 'GND', 'V5', 'ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB']) DRVP[k] = toCar(DRV.group, DRV.sockets[k]);
const BATP = { P: toCar(BAT.group, BAT.sockets.P), N: toCar(BAT.group, BAT.sockets.N) };
(function () {
  const g5 = new THREE.Group(); car.add(g5);
  for (const e of stubEnds) {
    const [rk, bk] = e.sz < 0 ? ['OUT1', 'OUT2'] : ['OUT3', 'OUT4'];
    for (const [pt, col, k] of [[e.red, 0xc93225, rk], [e.blk, 0x222222, bk]]) {
      const o = DRVP[k];
      swire([[pt.x, pt.y, pt.z], [pt.x + e.sx * .006, .029, e.sz * .045], [o[0], .03, e.sz * .036], [o[0], o[1], o[2] + e.sz * .009], o], col, g5, ['none', 'bare'], .8);
    }
  }
  const v12 = DRVP.V12, gnd = DRVP.GND;
  swire([BATP.P, [-.047, .03, -.004], [-.048, .034, -.03], [0, .036, -.034], [.03, .032, -.02], [v12[0] - .009, v12[1], v12[2]], v12], 0xc93225, g5, ['bare', 'bare'], .9);
  swire([BATP.N, [-.047, .03, .004], [-.048, .034, .03], [0, .037, .034], [.03, .033, .0], [gnd[0] - .009, gnd[1], gnd[2]], gnd], 0x222222, g5, ['bare', 'bare'], .9);
  tag(g5, 5);
})();
/* step 11: wiring in eight sub-steps; every wire knows its two ends */
const L298_HDR = i => DRVP[['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'][i]];
const L298_T = { '12V': DRVP.V12, GND: DRVP.GND };
const SON = { GND: -.0038, Echo: -.0013, Trig: .0013, VCC: .0038 };
const BAR = i => [.1052, .0126, (i - 5.5) * .00254];
const BARI = n => ['GND', '5V', 'D1', 'D2', 'D3', 'D4', 'D5', 'A1', 'A2', 'A3', 'A4', 'A5'].indexOf(n);
const BBP = { BB5: [2, 5], BBG: [4, 5] };
const WG = [];     /* per sub-step: { g: Group, ends: [[aPos, aLabel, bPos, bLabel]] } */
const v3 = a => new V3(a[0], a[1], a[2]);
function bbHole(key, k) { const q = BBP[key]; return bbPt(q[0], q[1] + k); }
/* UNO header sockets in car coordinates, from the shared board */
const UPT = {}; for (const n in UPIN) { const h = holePos('U:' + (U_SH[n] || n)); if (h) UPT[n] = toCar(UNOH.children[0], h); }
const unoPt = n => UPT[n];
function routeTo(a, b, mids) { return [a].concat(mids).concat([[b[0], b[1] + .009, b[2]], b]); }
function buildSub(i) {
  const old = WG[i]; const g = old ? old.g : new THREE.Group(); if (!old) car.add(g);
  while (g.children.length) g.remove(g.children[0]);
  const ends = []; const bbUse = { BB5: 0, BBG: 0 };
  const W = (pts, col, al, bl, ek) => { swire(pts, col, g, ek || ['sock', 'pin']); ends.push([pts[0], al, pts[pts.length - 1], bl]); };
  const toPin = c => c[3] === 'BB5' || c[3] === 'BBG' ? bbHole(c[3], 1 + bbUse[c[3]]++) : unoPt(c[3]);
  const lab = c => /^BB/.test(c[3]) ? (c[3] === 'BB5' ? '麵包板 5V' : '麵包板 GND') : pinName(c[3]);
  if (i === 0) {
    const [c1, c2] = WSUB[0].conns, v = L298_T['12V'], gd = L298_T.GND;
    W([v, [v[0] - .009, v[1] + .002, v[2]], [.027, .048, -.008], [.025, .062, -.004], [0, .075, .006], [-.04, .08, .02], [unoPt('VIN')[0], .09, .0241], unoPt('VIN')], c1[4], 'L298N 12V', 'Vin', ['bare', 'pin']);
    W([gd, [gd[0] - .009, gd[1] + .002, gd[2]], [.027, .049, -.004], [.026, .063, .0], [0, .076, .01], [-.04, .081, .022], [unoPt('GND1')[0], .09, .0241], unoPt('GND1')], c2[4], 'L298N GND', 'GND', ['bare', 'pin']);
  } else if (i === 1) {
    for (const [c, k] of [[WSUB[1].conns[0], 0], [WSUB[1].conns[1], 0]]) { const a = unoPt(c[5]), b = bbHole(c[3], k);
      W([a, [a[0], .09, a[2]], [-.035, .085, .026], [b[0], .082, b[2]], b], c[4], pinName(c[5]), lab(c), ['pin', 'pin']); }
  } else if (i === 2) {
    WSUB[2].conns.forEach((c, k) => { const a = L298_HDR(k), b = unoPt(c[3]), zi = Math.min(a[2], .0135);
      W([a, [a[0], .049, a[2]], [.026, .05, zi], [.025, .064, zi * .8], [0, .079, -.006 + zi * .3], [b[0], .088, -.02], [b[0], .09, b[2]], b], c[4], c[1], pinName(c[3]), ['sock', 'pin']); });
  } else if (i === 3) {
    WSUB[3].conns.forEach(c => { const zz = SON[c[1]], a = [.092, .081, zz], b = toPin(c);
      if (/^BB/.test(c[3])) W([a, [.085, .082, zz], [.05, .085, .012], [b[0], .083, b[2]], b], c[4], 'HC-SR04 ' + c[1], lab(c), ['none', 'pin']);
      else W([a, [.085, .082, zz * 2], [.02, .088, zz * 3 - .006], [b[0] + .01, .09, -.022], [b[0], .09, b[2]], b], c[4], 'HC-SR04 ' + c[1], lab(c), ['none', 'pin']); });
  } else if (i === 4) {
    const st0 = [[.094, .062, -.009], [.094, .061, -.007], [.094, .06, -.005]];
    WSUB[4].conns.forEach((c, k) => { const a = st0[k], b = toPin(c);
      if (/^BB/.test(c[3])) W([a, [.082, .068, -.004], [.04, .076, .008], [b[0], .083, b[2]], b], c[4], 'SG90 ' + c[1].split(' ')[0], lab(c), ['none', 'pin']);
      else W([a, [.072, .07, -.012], [.01, .08, -.016], [-.05, .086, -.021], [b[0], .09, b[2]], b], c[4], 'SG90 ' + c[1].split(' ')[0], lab(c), ['none', 'pin']); });
  } else if (i === 5) {
    const [la, lk, bp, bm] = WSUB[5].conns;
    const up = q => [q[0], .09, q[2]];
    W([[.104, .0575, .045], [.09, .072, .05], [0, .082, .03], [-.05, .086, -.01], up(unoPt(la[3])), unoPt(la[3])], la[4], 'LED +', pinName(la[3]), ['none', 'pin']);
    W([[.1135, .0575, .0465], [.1, .072, .052], [0, .084, .034], [-.055, .087, -.008], up(unoPt(lk[3])), unoPt(lk[3])], lk[4], 'LED −', 'GND', ['none', 'pin']);
    W([[.107, .0585, -.045], [.1, .072, -.04], [.03, .08, -.03], [-.03, .085, -.026], up(unoPt(bp[3])), unoPt(bp[3])], bp[4], '蜂鳴器 +', pinName(bp[3]), ['none', 'pin']);
    const b = toPin(bm); W([[.117, .0585, -.045], [.115, .072, -.035], [.05, .08, 0], [b[0], .083, b[2]], b], bm[4], '蜂鳴器 −', lab(bm), ['none', 'pin']);
  } else if (i === 6) {
    const cs = subConns(6);
    cs.forEach((c, k) => { const a = BAR(BARI(c[1])), zo = (k - (cs.length - 1) / 2) * .0009, b = toPin(c);
      const pre = [a, [.085, .0115, a[2] * .6], [-.02, .012, zo + .002], [-.068, .013, zo], [-.07, .035, zo], [-.07, .0565, zo * .5], [-.07, .0578, .03 + zo * .4], [-.069, .072, .031 + zo * .4]];
      const post = /^BB/.test(c[3]) ? [[-.04, .082, .03], [-.012, .082, .022], [b[0], .083, b[2]], b] : [[b[0], .088, .03], [b[0], .09, b[2]], b];
      W(pre.concat(post), c[4], '循線 ' + c[1], lab(c), ['sock', 'pin']); });
  }
  WG[i] = { g, ends, p: old ? old.p : null };   /* keep the part record when the line wires are rebuilt */
  return g;
}
for (let i = 0; i < WSUB.length; i++) { const g = buildSub(i); tag(g, 11); WG[i].p = parts[parts.length - 1]; }
/* sonar pigtail rides on the pivot: GND, Echo, Trig, VCC from -z to +z */
const hs = new THREE.Group(); piv.add(hs);
[[SON.GND, 0x222222], [SON.Echo, 0x2d6fd6], [SON.Trig, 0x2fa84f], [SON.VCC, 0xd23a2a]].forEach(([zz, col]) => swire([[.0011, .0185, zz], [.0011, -.0005, zz], [-.005, -.0022, zz], [-.008, -.0025, zz]], col, hs, ['sock', 'none']));
tag(hs, 11); const hsPart = parts[parts.length - 1];

return { car, parts, KIT, MAT, BAT, DRV, plateBot, plateTop, battery, l298, uno, sonar, barGroup, sensLed, SENS_Z };
}
