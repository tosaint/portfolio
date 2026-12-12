/* ================= Arduino 3D 零件庫 · shared parts for tosaint.com =================
   UNO R4 WiFi, 400-hole breadboard (numbered like the class boards: column 1 on the right
   when row a is at the back), HC-SR04, LED, resistor, buzzer, button, photoresistor,
   potentiometer, SG90, L298N, TT motor, 2×18650 holder and jumper wires. Units are millimetres.
   Needs three.js r128 (global THREE). See README.md in this folder.
   Pages with their own scene can call Scene3D.kit() instead of init() and add the parts themselves. */
const P = 2.54;
const BB = { cx: 40, cz: 0, w: 82.5, d: 54.6, h: 8.5 };
const UNO = { cx: -47.5, cz: 0, w: 68.58, d: 53.34, y0: 2.0, t: 1.6 };
UNO.x0 = UNO.cx - UNO.w / 2; UNO.top = UNO.y0 + UNO.t; UNO.htop = UNO.top + 8.5;
const ROWS = 'abcdefghij';
const RAIL_SKIP = new Set([30, 24, 18, 12, 6]);
const colX = c => BB.cx + (15.5 - c) * P;   // column 1 at the right when row a is at the back, as printed on the class breadboards
const rowZ = r => { const i = ROWS.indexOf(r); return BB.cz + (i < 5 ? -(5.5 - i) * P : (i - 3.5) * P); };
const RAILZ = { 'T+': -9 * P, 'T-': -8 * P, 'B+': 8 * P, 'B-': 9 * P };
const uzb = yb => UNO.cz + UNO.d / 2 - yb;          // board y (from front edge) → world z
const uxb = xb => UNO.x0 + xb;
const mil = m => m * 0.0254;
/* UNO R4 WiFi header pins, board mm (x from USB edge, y from power-header edge) */
const UNO_PINS = {};
['D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'GND.1', 'AREF', 'SDA', 'SCL'].forEach((n, i) => UNO_PINS[n] = [mil(1740 - i * 100), mil(2000)]);
['D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'D1', 'D0'].forEach((n, i) => UNO_PINS[n] = [mil(1900 + i * 100), mil(2000)]);
['NC', 'IOREF', 'RESET', '3V3', '5V', 'GND.2', 'GND.3', 'VIN'].forEach((n, i) => UNO_PINS[n] = [mil(1040 + i * 100), mil(100)]);
['A0', 'A1', 'A2', 'A3', 'A4', 'A5'].forEach((n, i) => UNO_PINS[n] = [mil(2000 + i * 100), mil(100)]);
const UNO_LABEL = { 'GND.1': 'GND', 'GND.2': 'GND', 'GND.3': 'GND', D3: '~3', D5: '~5', D6: '~6', D9: '~9', D10: '~10', D11: '~11', '3V3': '3.3V' };

function holePos(id) {
  let m = /^([a-j])(\d+)$/.exec(id);
  if (m) return { x: colX(+m[2]), y: BB.h, z: rowZ(m[1]), key: 'S:' + (ROWS.indexOf(m[1]) < 5 ? 'T' : 'B') + m[2], kind: 'bb' };
  m = /^([TB][+-])(\d+)$/.exec(id);
  if (m) return { x: colX(+m[2]), y: BB.h, z: BB.cz + RAILZ[m[1]], key: 'R:' + m[1], kind: 'rail' };
  m = /^U:(.+)$/.exec(id);
  if (m && UNO_PINS[m[1]]) { const [xb, yb] = UNO_PINS[m[1]]; return { x: uxb(xb), y: UNO.htop, z: uzb(yb), key: 'U:' + m[1].replace(/\.\d$/, ''), kind: 'uno' }; }
  return null;
}
function holeName(id) {
  let m = /^([a-j])(\d+)$/.exec(id); if (m) return m[1] + m[2];
  m = /^([TB])([+-])(\d+)$/.exec(id); if (m) return (m[2] === '+' ? '＋' : '－') + ' 軌（近 ' + m[3] + ' 欄）';
  m = /^U:(.+)$/.exec(id); if (m) return UNO_LABEL[m[1]] || m[1];
  return id;
}

const Scene3D = (function () {
const S = {};
let renderer, scene, camera, root, stageEl, W = 1, H = 1;
const DEG = Math.PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

/* ---------- materials ---------- */
const M = {};
function mats() {
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .6, metalness: 0 }, o));
  M.black = std(0x1b1b1d, { roughness: .55 });
  M.header = std(0x141416, { roughness: .7 });
  M.metal = std(0xd8dadc, { metalness: 1, roughness: .28 });
  M.gold = std(0xd7b35a, { metalness: 1, roughness: .3 });
  M.tin = std(0xb9bcc0, { metalness: .9, roughness: .35 });
  M.chip = std(0x202022, { roughness: .45 });
  M.bbSide = std(0xeeece6, { roughness: .85 });
  M.pcbSide = std(0x142a6e, { roughness: .6 });
  M.usPcb = std(0x1f5aa8, { roughness: .55 });
  M.usSide = std(0x174a8c, { roughness: .6 });
  M.rubber = std(0x101010, { roughness: .95 });
  M.white = std(0xf2f0ea, { roughness: .5 });
  M.servo = std(0x2f6fd0, { roughness: .3, transparent: true, opacity: .9 });
  M.servoDark = std(0x1d4f9e, { roughness: .4 });
  M.horn = std(0xf4f2ee, { roughness: .45 });
  M.stick = std(0xd9b88a, { roughness: .85 });
  M.cableGrey = std(0x8d8f94, { roughness: .7 });
  M.smdCap = std(0xa58a63, { roughness: .6 });
  M.smdRes = std(0x16161a, { roughness: .5 });
  M.card = std(0xf6f4ef, { roughness: .9, side: THREE.DoubleSide });
  M.wood = std(0xc9a87a, { roughness: .8 });
}

/* ---------- canvas textures ---------- */
function canvasTex(w, h, draw, aniso = 8) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d'); draw(g, w, h);
  const t = new THREE.CanvasTexture(c); t.encoding = THREE.sRGBEncoding; t.anisotropy = aniso;
  return t;
}
const SANS = '"Noto Sans TC","Helvetica Neue",Arial,sans-serif';
const MONO = '"IBM Plex Mono",Menlo,monospace';

function breadboardTexture() {
  const s = 24, Wp = Math.round(BB.w * s), Hp = Math.round(BB.d * s);
  return canvasTex(Wp, Hp, (g) => {
    g.fillStyle = '#f3f1ea'; g.fillRect(0, 0, Wp, Hp);
    const X = x => (x - (BB.cx - BB.w / 2)) * s, Z = z => (z - (BB.cz - BB.d / 2)) * s;
    // trench
    g.fillStyle = '#d9d5cb'; g.fillRect(X(colX(1) - 3), Z(BB.cz - 1.25), X(colX(30) + 3) - X(colX(1) - 3), 2.5 * s);
    g.fillStyle = 'rgba(0,0,0,.06)'; g.fillRect(X(colX(1) - 3), Z(BB.cz - 1.25), X(colX(30) + 3) - X(colX(1) - 3), .5 * s);
    const hole = (x, z) => {
      const hs = 1.05 * s; const px = X(x) - hs / 2, pz = Z(z) - hs / 2;
      g.fillStyle = '#c9c5bb'; g.fillRect(px - 2, pz - 2, hs + 4, hs + 4);
      g.fillStyle = '#26241f'; g.fillRect(px, pz, hs, hs);
      g.fillStyle = '#4a463e'; g.fillRect(px, pz, hs, hs * .25);
    };
    for (let c = 1; c <= 30; c++) for (const r of ROWS) hole(colX(c), rowZ(r));
    for (const k in RAILZ) for (let c = 1; c <= 30; c++) if (!RAIL_SKIP.has(c)) hole(colX(c), BB.cz + RAILZ[k]);
    // rail lines
    const line = (z, col) => { g.strokeStyle = col; g.lineWidth = .45 * s; g.beginPath(); g.moveTo(X(colX(1) - 1), Z(z)); g.lineTo(X(colX(30) + 1), Z(z)); g.stroke(); };
    line(BB.cz - 9.85 * P, '#d8483b'); line(BB.cz - 7.15 * P, '#3d6fd0');
    line(BB.cz + 7.15 * P, '#d8483b'); line(BB.cz + 9.85 * P, '#3d6fd0');
    // labels
    g.fillStyle = '#8a857a'; g.font = `500 ${1.5 * s}px ${MONO}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let c = 1; c <= 30; c++) if (c === 1 || c % 5 === 0) { g.fillText(String(c), X(colX(c)), Z(rowZ('a') - 1.75)); g.fillText(String(c), X(colX(c)), Z(rowZ('j') + 1.75)); }
    g.font = `500 ${1.45 * s}px ${MONO}`;
    for (const r of ROWS) { g.fillText(r, X(colX(1) - 2.3), Z(rowZ(r))); g.fillText(r, X(colX(30) + 2.3), Z(rowZ(r))); }
    g.font = `600 ${2.2 * s}px ${MONO}`;
    const sign = (t, z, col) => { g.fillStyle = col; g.fillText(t, X(colX(1) - 2.4), Z(z)); g.fillText(t, X(colX(30) + 2.4), Z(z)); };
    sign('+', BB.cz + RAILZ['T+'], '#d8483b'); sign('−', BB.cz + RAILZ['T-'], '#3d6fd0');
    sign('+', BB.cz + RAILZ['B+'], '#d8483b'); sign('−', BB.cz + RAILZ['B-'], '#3d6fd0');
  });
}

function unoTexture() {
  const s = 30, Wp = Math.round(UNO.w * s), Hp = Math.round(UNO.d * s);
  return canvasTex(Wp, Hp, (g) => {
    const X = xb => xb * s, Y = yb => (UNO.d - yb) * s;   // canvas top = back edge
    const grad = g.createLinearGradient(0, 0, Wp, Hp); grad.addColorStop(0, '#20409c'); grad.addColorStop(1, '#19347f');
    g.fillStyle = grad; g.fillRect(0, 0, Wp, Hp);
    // traces
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.strokeStyle = 'rgba(120,150,235,.20)'; g.lineWidth = .32 * s; g.lineCap = 'round'; g.lineJoin = 'round';
    for (let i = 0; i < 70; i++) {
      let x = rnd() * UNO.w, y = 4 + rnd() * (UNO.d - 8);
      g.beginPath(); g.moveTo(X(x), Y(y));
      for (let k = 0; k < 3; k++) { if (k % 2) y += (rnd() - .5) * 18; else x += (rnd() - .5) * 26; x = Math.max(2, Math.min(UNO.w - 2, x)); y = Math.max(4, Math.min(UNO.d - 4, y)); g.lineTo(X(x), Y(y)); }
      g.stroke();
    }
    g.fillStyle = 'rgba(120,150,235,.25)';
    for (let i = 0; i < 160; i++) { g.beginPath(); g.arc(X(3 + rnd() * (UNO.w - 6)), Y(5 + rnd() * (UNO.d - 10)), .28 * s, 0, 7); g.fill(); }
    // mounting holes
    for (const [x, y] of [[13.97, 2.54], [15.24, 50.8], [66.04, 7.62], [66.04, 35.56]]) {
      g.fillStyle = '#cfb46a'; g.beginPath(); g.arc(X(x), Y(y), 2.2 * s, 0, 7); g.fill();
      g.fillStyle = '#ebe4d6'; g.beginPath(); g.arc(X(x), Y(y), 1.6 * s, 0, 7); g.fill();
    }
    // header silk
    g.strokeStyle = '#f2f5f4'; g.fillStyle = '#f2f5f4'; g.lineWidth = .22 * s;
    const box = (x1, x2, y) => g.strokeRect(X(x1) - 1.5 * s, Y(y) - 1.6 * s, X(x2) - X(x1) + 3 * s, 3.2 * s);
    box(mil(840), mil(1740), 50.8); box(mil(1900), mil(2600), 50.8); box(mil(1040), mil(1740), 2.54); box(mil(2000), mil(2500), 2.54);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    const vtext = (t, x, y, size, up) => { g.save(); g.translate(X(x), Y(y)); g.rotate(-Math.PI / 2); g.font = `600 ${size * s}px ${MONO}`; g.textAlign = up ? 'left' : 'right'; g.fillText(t, 0, 0); g.restore(); };
    for (const n in UNO_PINS) {
      const [x, y] = UNO_PINS[n]; const lab = (UNO_LABEL[n] || n).replace(/^D(\d+)$/, '$1');
      if (y > 20) vtext(lab, x, y - 2.0, 1.15, false); else vtext(lab, x, y + 2.0, 1.15, true);
    }
    // white label bands, as printed on the board
    const band = (t, x1, x2, y) => { g.fillStyle = '#f2f5f4'; g.fillRect(X(x1), Y(y) - .95 * s, X(x2) - X(x1), 1.9 * s); g.fillStyle = '#19347f'; g.font = `700 ${1.35 * s}px ${MONO}`; g.textAlign = 'center'; g.fillText(t, (X(x1) + X(x2)) / 2, Y(y) + .05 * s); g.fillStyle = '#f2f5f4'; };
    band('DIGITAL (PWM~)', 51, 65.5, 43.3); band('POWER', 30.5, 39, 10.4); band('ANALOG IN', 49.5, 61, 10.4);
    g.beginPath(); g.moveTo(X(mil(840)), Y(41.9)); g.lineTo(X(51), Y(41.9)); g.stroke();
    // model name in boxes, as on the board (no maker's logo)
    g.lineWidth = .28 * s; g.font = `700 ${2.2 * s}px ${MONO}`; g.textAlign = 'center';
    g.strokeRect(X(33), Y(34.8), 6.2 * s, 2.9 * s); g.fillText('UNO', X(36.1), Y(33.3));
    g.fillRect(X(39.2), Y(34.8), 4.6 * s, 2.9 * s); g.fillStyle = '#19347f'; g.fillText('R4', X(41.5), Y(33.3)); g.fillStyle = '#f2f5f4';
    g.strokeRect(X(33), Y(31.6), 8.2 * s, 2.9 * s); g.fillText('WIFI', X(37.1), Y(30.1));
    g.font = `600 ${1.0 * s}px ${MONO}`; g.textAlign = 'left';
    g.fillText('L', X(28.6), Y(45.0)); g.fillText('TX', X(27.6), Y(41.2)); g.fillText('RX', X(27.6), Y(39.2)); g.fillText('ON', X(62.4), Y(39.0));
    g.textAlign = 'center'; g.fillText('RESET', X(7.2), Y(45.6)); g.fillText('SPI', X(60.2), Y(31.5));
    vtext('OFF', 17.96, 5.0, .95, true); vtext('GND', 20.5, 5.0, .95, true); vtext('VRTC', 23.04, 5.0, .95, true);
  });
}

function hcsr04Texture(back) {
  const s = 20, Wp = 45 * s, Hp = 20 * s;
  return canvasTex(Wp, Hp, (g) => {
    g.fillStyle = '#1f5aa8'; g.fillRect(0, 0, Wp, Hp);
    g.strokeStyle = 'rgba(150,190,240,.25)'; g.lineWidth = .3 * s;
    for (let i = 0; i < 14; i++) { g.beginPath(); g.moveTo((4 + i * 2.8) * s, 3 * s); g.lineTo((4 + i * 2.8) * s, (6 + (i % 4) * 2) * s); g.lineTo((8 + i * 2.2) * s, (12 + (i % 3)) * s); g.stroke(); }
    g.fillStyle = '#eef3fb'; g.textAlign = 'center'; g.textBaseline = 'middle';
    const labs = ['VCC', 'Trig', 'Echo', 'Gnd'];
    const order = back ? labs.slice().reverse() : labs;
    g.font = `600 ${1.25 * s}px ${MONO}`;
    order.forEach((t, i) => { const x = 22.5 + (i - 1.5) * P; g.save(); g.translate(x * s, 15.6 * s); g.rotate(-Math.PI / 2); g.fillText(t, 0, 0); g.restore(); });
    if (back) { g.font = `700 ${2.2 * s}px ${SANS}`; g.fillText('HC-SR04', 22.5 * s, 4 * s); }
    else { g.font = `700 ${1.6 * s}px ${SANS}`; g.fillText('T', 4.5 * s, 3 * s); g.fillText('R', 40.5 * s, 3 * s); }
    g.fillStyle = '#d7b35a';
    for (const [x, y] of [[2, 2], [43, 2], [2, 18], [43, 18]]) { g.beginPath(); g.arc(x * s, y * s, .9 * s, 0, 7); g.fill(); }
  });
}
function meshTexture() {
  return canvasTex(256, 256, (g) => {
    g.fillStyle = '#7b7d80'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = '#2c2d30';
    for (let y = 0; y < 256; y += 9) for (let x = (y / 9) % 2 ? 4 : 0; x < 256; x += 9) { g.beginPath(); g.arc(x, y, 3.2, 0, 7); g.fill(); }
    const r = g.createRadialGradient(128, 128, 60, 128, 128, 128); r.addColorStop(0, 'rgba(255,255,255,0)'); r.addColorStop(1, 'rgba(255,255,255,.25)');
    g.fillStyle = r; g.fillRect(0, 0, 256, 256);
  }, 4);
}
function headerTopTexture() {
  return canvasTex(64, 64, (g) => {
    g.fillStyle = '#18181a'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#050505'; g.fillRect(18, 18, 28, 28);
    g.fillStyle = '#2a2a2d'; g.fillRect(18, 18, 28, 5);
  }, 4);
}
function matTexture() {
  // A2 cutting mat, 600 × 450 mm at 4 px/mm: 1 cm grid, 5 cm lines a little stronger
  return canvasTex(2400, 1800, (g) => {
    g.fillStyle = '#3d6b55'; g.fillRect(0, 0, 2400, 1800);
    for (let x = 0; x <= 2400; x += 40) { g.fillStyle = x % 200 === 0 ? 'rgba(225,238,228,.26)' : 'rgba(225,238,228,.09)'; g.fillRect(x - 1, 0, 2, 1800); }
    for (let y = 0; y <= 1800; y += 40) { g.fillStyle = y % 200 === 0 ? 'rgba(225,238,228,.26)' : 'rgba(225,238,228,.09)'; g.fillRect(0, y - 1, 2400, 2); }
    g.fillStyle = 'rgba(225,238,228,.45)'; g.font = `500 22px ${MONO}`;
    for (let x = 200; x < 2400; x += 200) g.fillText(String(x / 40), x + 4, 24);
  }, 8);
}
function rulerTexture() {
  return canvasTex(4096, 128, (g) => {
    g.fillStyle = '#f1d65a'; g.fillRect(0, 0, 4096, 128);
    g.fillStyle = '#222'; g.textAlign = 'center'; g.font = `600 30px ${MONO}`;
    for (let mm = 0; mm <= 1000; mm++) {
      const x = mm * 4.096; const L = mm % 10 === 0 ? 46 : mm % 5 === 0 ? 30 : 16;
      g.fillRect(x - .6, 0, 1.4, L);
      if (mm % 50 === 0 && mm > 0) g.fillText(String(mm / 10), x, 86);
    }
    g.font = `600 22px ${MONO}`; g.fillText('cm', 40, 96);
  }, 8);
}

/* ---------- colours: hex values are sRGB, the renderer works in linear ---------- */
function linearize(root) {
  root.traverse(o => {
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (m.userData.lin) continue; m.userData.lin = true;
      if (m.color) m.color.convertSRGBToLinear();
      if (m.emissive) m.emissive.convertSRGBToLinear();
    }
    if (o.isLight && !o.userData.lin) { o.userData.lin = true; o.color.convertSRGBToLinear(); }
  });
  return root;
}
/* ---------- small helpers ---------- */
function box(w, h, d, mat, x = 0, y = 0, z = 0, parent) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = true; m.receiveShadow = true;
  if (parent) parent.add(m); return m;
}
function cyl(r, h, mat, seg = 24, parent) { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.castShadow = true; m.receiveShadow = true; if (parent) parent.add(m); return m; }
function stick(a, b, r, mat, parent) {
  const d = b.clone().sub(a), L = d.length();
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, L, 6), mat);
  m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize()); m.castShadow = true;
  if (parent) parent.add(m); return m;
}

/* ---------- female header ---------- */
let headerTex;
function headerLabelTex(labels) {
  const n = labels.length, cw = 64;
  return canvasTex(n * cw, 213, (g) => {
    g.fillStyle = '#141416'; g.fillRect(0, 0, n * cw, 213);
    labels.forEach((t, i) => {
      if (!t) return;
      const box = t === 'GND';
      g.save(); g.translate(i * cw + cw / 2, 200); g.rotate(-Math.PI / 2);
      g.font = `700 ${t.length > 4 ? 30 : 36}px ${MONO}`; g.textAlign = 'left'; g.textBaseline = 'middle';
      if (box) { g.fillStyle = '#f2f5f4'; g.fillRect(-4, -20, g.measureText(t).width + 8, 40); g.fillStyle = '#141416'; } else g.fillStyle = '#f2f5f4';
      g.fillText(t, 0, 2); g.restore();
    });
  }, 8);
}
function femaleHeader(n, parent, x, z, labels) {
  if (labels) for (const sgn of [1, -1]) {
    // both long faces carry the pin names; the far face reads in the opposite order
    const pl = new THREE.Mesh(new THREE.PlaneGeometry(n * P, 8.5), new THREE.MeshStandardMaterial({ map: headerLabelTex(sgn > 0 ? labels : labels.slice().reverse()), roughness: .7 }));
    pl.position.set(x, UNO.top + 4.25, z + sgn * (P / 2 + .02)); if (sgn < 0) pl.rotation.y = Math.PI; parent.add(pl);
  }
  const rotY = 0;
  const t = headerTex.clone(); t.needsUpdate = true; t.wrapS = THREE.RepeatWrapping; t.repeat.set(n, 1);
  const top = new THREE.MeshStandardMaterial({ map: t, roughness: .7 });
  const m = new THREE.Mesh(new THREE.BoxGeometry(n * P, 8.5, P), [M.header, M.header, top, M.header, M.header, M.header]);
  m.position.set(x, UNO.top + 4.25, z); m.rotation.y = rotY; m.castShadow = true; m.receiveShadow = true; parent.add(m); return m;
}

/* ---------- UNO R4 WiFi ---------- */
function buildUno() {
  const g = new THREE.Group(); g.name = 'uno';
  const sh = new THREE.Shape();
  const pts = [[0, 0], [66.04, 0], [68.58, 2.54], [68.58, 50.8], [66.04, 53.34], [0, 53.34]];
  sh.moveTo(pts[0][0], pts[0][1]); pts.slice(1).forEach(p => sh.lineTo(p[0], p[1])); sh.lineTo(0, 0);
  for (const [x, y] of [[13.97, 2.54], [15.24, 50.8], [66.04, 7.62], [66.04, 35.56]]) { const h = new THREE.Path(); h.absarc(x, y, 1.6, 0, Math.PI * 2, true); sh.holes.push(h); }
  const ex = new THREE.ExtrudeGeometry(sh, { depth: UNO.t, bevelEnabled: false, curveSegments: 16 });
  ex.rotateX(-Math.PI / 2);
  const side = new THREE.Mesh(ex, M.pcbSide); side.position.set(UNO.x0, UNO.y0, UNO.cz + UNO.d / 2); side.castShadow = true; side.receiveShadow = true; g.add(side);
  const tg = new THREE.ShapeGeometry(sh, 16);
  const pos = tg.attributes.position, uv = tg.attributes.uv;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / UNO.w, pos.getY(i) / UNO.d);
  tg.rotateX(-Math.PI / 2);
  const topMat = new THREE.MeshStandardMaterial({ map: unoTexture(), roughness: .42, metalness: .05 });
  const top = new THREE.Mesh(tg, topMat); top.position.set(UNO.x0, UNO.top + .01, UNO.cz + UNO.d / 2); top.receiveShadow = true; g.add(top);
  const X = uxb, Z = uzb, T = UNO.top;
  // headers
  femaleHeader(10, g, X(mil(1290)), Z(50.8), ['SCL', 'SDA', 'AREF', 'GND', '13', '12', '~11', '~10', '~9', '8']);
  femaleHeader(8, g, X(mil(2250)), Z(50.8), ['7', '~6', '~5', '4', '~3', '2', '1←TX', '0→RX']);
  femaleHeader(8, g, X(mil(1390)), Z(2.54), ['', 'IOREF', 'RESET', '3.3V', '5V', 'GND', 'GND', 'Vin']);
  femaleHeader(6, g, X(mil(2250)), Z(2.54), ['A0', 'A1', 'A2', 'A3', 'A4', 'A5']);
  // USB-C
  const usb = box(7.6, 3.3, 9.0, M.metal, X(2.6), T + 1.65, Z(41.5), g);
  box(.6, 2.2, 7.6, M.black, X(-1.05), T + 1.65, Z(41.5), g); void usb;
  // barrel jack
  box(14, 11, 9, M.black, X(5.8), T + 5.5, Z(8.3), g);
  const bj = cyl(2.8, 1.2, M.rubber, 24, g); bj.rotation.z = Math.PI / 2; bj.position.set(X(-1.25), T + 6.3, Z(8.3));
  const bjp = cyl(1.0, 1.4, M.metal, 12, g); bjp.rotation.z = Math.PI / 2; bjp.position.set(X(-1.4), T + 6.3, Z(8.3));
  // reset button
  box(4.2, 1.4, 3.2, M.tin, X(7.2), T + .7, Z(49.2), g);
  cyl(1.0, 1.0, M.black, 16, g).position.set(X(7.2), T + 1.7, Z(49.2));
  // ESP32-S3-MINI-1
  const esp = new THREE.Group(); g.add(esp);
  box(20.5, .8, 15.4, new THREE.MeshStandardMaterial({ color: 0x15171a, roughness: .5 }), X(15.6), T + .4, Z(24), esp);
  const espTop = canvasTex(308, 308, (c) => {
    c.fillStyle = '#c9cbce'; c.fillRect(0, 0, 308, 308);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 308; i += 3) c.fillRect(0, i, 308, 1);
    c.fillStyle = '#4a4c50'; c.font = `600 22px ${MONO}`; c.textAlign = 'left';
    c.fillText('ESP32-S3-MINI-1', 22, 70); c.font = `500 18px ${MONO}`; c.fillText('Wi-Fi · BLE 5', 22, 104);
  }, 4);
  const shieldTop = new THREE.MeshStandardMaterial({ map: espTop, metalness: .85, roughness: .35 });
  const shM = M.metal;
  const shield = new THREE.Mesh(new THREE.BoxGeometry(15.0, 1.7, 15.0), [shM, shM, shieldTop, shM, shM, shM]);
  shield.position.set(X(18.2), T + 1.65, Z(24)); shield.castShadow = true; esp.add(shield);
  const ant = canvasTex(308, 100, (c) => { c.fillStyle = '#15171a'; c.fillRect(0, 0, 308, 100); c.strokeStyle = '#3a3d42'; c.lineWidth = 5; c.beginPath(); c.moveTo(20, 80); for (let i = 0; i < 9; i++) { c.lineTo(30 + i * 30, 20); c.lineTo(45 + i * 30, 20); c.lineTo(45 + i * 30, 80); c.lineTo(60 + i * 30, 80); } c.stroke(); });
  const antM = new THREE.Mesh(new THREE.PlaneGeometry(14.6, 4.6), new THREE.MeshStandardMaterial({ map: ant, roughness: .5 }));
  antM.rotation.x = -Math.PI / 2; antM.rotation.z = Math.PI / 2; antM.position.set(X(8), T + .82, Z(24)); esp.add(antM);
  // RA4M1 (LQFP64), upper right
  const RX0 = 50.5, RY0 = 36.6;
  box(10, 1.4, 10, M.chip, X(RX0), T + .7, Z(RY0), g);
  const dot = cyl(.5, .1, M.cableGrey, 12, g); dot.position.set(X(RX0 - 3.9), T + 1.45, Z(RY0 + 3.9));
  const ra = canvasTex(200, 200, (c) => { c.fillStyle = '#202022'; c.fillRect(0, 0, 200, 200); c.fillStyle = '#8a8b8f'; c.font = `600 24px ${MONO}`; c.textAlign = 'center'; c.fillText('R7FA4M1', 100, 78); c.fillText('AB3CFM', 100, 108); c.fillText('422AZ00', 100, 138); }, 4);
  const raTop = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 9.6), new THREE.MeshStandardMaterial({ map: ra, roughness: .5 })); raTop.rotation.x = -Math.PI / 2; raTop.position.set(X(RX0), T + 1.41, Z(RY0)); g.add(raTop);
  for (let i = 0; i < 16; i++) for (const sd of [0, 1, 2, 3]) {
    const o = -4.5 + i * .6;
    const pin = box(sd < 2 ? .25 : 1.0, .2, sd < 2 ? 1.0 : .25, M.tin, 0, T + .15, 0, g); pin.castShadow = false;
    if (sd === 0) pin.position.set(X(RX0 + o), T + .15, Z(RY0 - 5.5)); if (sd === 1) pin.position.set(X(RX0 + o), T + .15, Z(RY0 + 5.5));
    if (sd === 2) pin.position.set(X(RX0 - 5.5), T + .15, Z(RY0 + o)); if (sd === 3) pin.position.set(X(RX0 + 5.5), T + .15, Z(RY0 + o));
  }
  // smaller parts
  box(4.6, 1.0, 3.2, M.chip, X(27.5), T + .5, Z(36.2), g);                 // level shifter by TX/RX
  box(3.2, 1.0, 3.2, M.chip, X(31.5), T + .5, Z(23.5), g);                 // buck converter
  box(4.2, 2.6, 4.2, new THREE.MeshStandardMaterial({ color: 0x6f7175, roughness: .6 }), X(33.6), T + 1.3, Z(19.3), g);   // inductor
  box(6.5, 1.6, 3.6, M.chip, X(30.5), T + .8, Z(12.6), g);                 // regulator
  for (let i = 0; i < 4; i++) box(1.9, 1.2, 1.2, M.smdCap, X(35.2), T + .6, Z(22.6 + i * 1.6), g).castShadow = false;
  box(3.4, 1.0, 1.8, new THREE.MeshStandardMaterial({ color: 0xb8923a, metalness: .7, roughness: .4 }), X(13.4), T + .5, Z(36.6), g);   // crystal
  // 2 × 3 header beside the reset button, and the 3-pin OFF / GND / VRTC header
  box(7.62, 2.5, 5.08, M.header, X(19.6), T + 1.25, Z(44.4), g);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(.64, 6, .64, M.gold, X(17.06 + i * P), T + 3, Z(43.13 + j * P), g).castShadow = false;
  box(7.62, 2.5, 2.54, M.header, X(20.5), T + 1.25, Z(2.6), g);
  for (let i = 0; i < 3; i++) box(.64, 6, .64, M.gold, X(17.96 + i * P), T + 3, Z(2.6), g).castShadow = false;
  // LED matrix 12 × 8
  const mg = new THREE.BoxGeometry(.75, .45, 1.15);
  const ledMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .35 });
  const mat = new THREE.InstancedMesh(mg, ledMat, 96);
  const dm = new THREE.Object3D(), col = new THREE.Color();
  for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) {
    dm.position.set(X(36.4 + c * 1.9 + (r % 2) * .5), T + .3, Z(12.2 + r * 1.9)); dm.rotation.y = Math.PI / 4; dm.updateMatrix(); mat.setMatrixAt(r * 12 + c, dm.matrix);
    mat.setColorAt(r * 12 + c, col.set(0xd9d2bf).convertSRGBToLinear());
  }
  dm.rotation.y = 0; mat.castShadow = false; g.add(mat); S.matrix = mat;
  // status LEDs
  const sled = (x, y, c) => { const m = new THREE.MeshStandardMaterial({ color: 0xf3efe2, emissive: c, emissiveIntensity: 0, roughness: .3 }); box(1.6, .7, .8, m, X(x), T + .35, Z(y), g).castShadow = false; return m; };
  S.ledL = sled(31.2, 45.0, 0xffa21f); S.ledTX = sled(31.2, 41.2, 0xffc93d); S.ledRX = sled(31.2, 39.2, 0xffc93d); S.ledON = sled(60.6, 39.0, 0x39e36b);
  // ICSP
  const icsp = new THREE.Group(); g.add(icsp);
  box(5.08, 2.5, 7.62, M.header, X(64.6), T + 1.25, Z(27.9), icsp);
  for (let i = 0; i < 2; i++) for (let j = 0; j < 3; j++) box(.64, 6, .64, M.gold, X(63.33 + i * P), T + 3, Z(25.36 + j * P), icsp);
  // Qwiic
  box(4.8, 3.2, 6.2, M.white, X(64.4), T + 1.6, Z(13.2), g);
  // passives scattered
  let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const busy = [[-3, 12, 34, 48], [3, 27, 15, 33], [43, 58, 29.5, 44.5], [33, 61, 9, 28], [0, 15, 2, 14], [59, 69, 8, 34], [24, 47, 27.5, 47.5], [14, 25, 40, 48], [26, 37, 9, 27], [50, 67, 42, 45], [0, 70, 47, 54], [8, 66, 0, 12]];
  const smd = new THREE.InstancedMesh(new THREE.BoxGeometry(1.0, .45, .5), M.smdCap, 70);
  const smr = new THREE.InstancedMesh(new THREE.BoxGeometry(.9, .3, .45), M.smdRes, 70);
  let ic = 0, ir = 0;
  for (let k = 0; k < 600 && (ic < 48 || ir < 48); k++) {
    const x = 3 + rnd() * 63, y = 6 + rnd() * 41;
    if (busy.some(b => x > b[0] && x < b[1] && y > b[2] && y < b[3])) continue;
    dm.position.set(X(x), T + .25, Z(y)); dm.rotation.y = rnd() < .5 ? 0 : Math.PI / 2; dm.updateMatrix();
    if (rnd() < .5 && ic < 48) smd.setMatrixAt(ic++, dm.matrix); else if (ir < 48) smr.setMatrixAt(ir++, dm.matrix);
  }
  smd.count = ic; smr.count = ir; g.add(smd); g.add(smr);
  // rubber feet
  for (const [x, y] of [[13.97, 2.54], [15.24, 50.8], [66.04, 7.62], [66.04, 35.56]]) { const f = cyl(2.6, 2, M.rubber, 16, g); f.position.set(X(x), 1, Z(y)); }
  return g;
}

/* ---------- breadboard ---------- */
function buildBreadboard() {
  const g = new THREE.Group(); g.name = 'bb';
  const bodyM = M.bbSide.clone();
  const body = box(BB.w, BB.h, BB.d, bodyM, BB.cx, BB.h / 2, BB.cz, g);
  const topM = new THREE.MeshStandardMaterial({ map: breadboardTexture(), roughness: .82 });
  const top = new THREE.Mesh(new THREE.PlaneGeometry(BB.w, BB.d), topM);
  // the metal clips under the holes: one per half-column, one along each rail (shown by S.bbXray)
  const strips = new THREE.Group(); strips.visible = false; g.add(strips);
  const stripM = new THREE.MeshStandardMaterial({ color: 0x8d939b, metalness: .7, roughness: .35 });
  const bar = (x1, x2, z1, z2, key) => { const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1) + 1.6, 1.4, Math.abs(z2 - z1) + 1.6), stripM); m.position.set((x1 + x2) / 2, BB.h - 1.6, (z1 + z2) / 2); m.userData.key = key; strips.add(m); };
  for (let c = 1; c <= 30; c++) { bar(colX(c), colX(c), rowZ('a'), rowZ('e'), 'S:T' + c); bar(colX(c), colX(c), rowZ('f'), rowZ('j'), 'S:B' + c); }
  for (const k in RAILZ) bar(colX(1), colX(30), BB.cz + RAILZ[k], BB.cz + RAILZ[k], 'R:' + k);
  g.userData.xr = { body, bodyM, topM, strips, stripM, hiM: new THREE.MeshStandardMaterial({ color: 0xe0442c, emissive: 0xe0442c, emissiveIntensity: 1.2, metalness: .1, roughness: .5 }) };
  top.rotation.x = -Math.PI / 2; top.position.set(BB.cx, BB.h + .02, BB.cz); top.receiveShadow = true; g.add(top);
  const tr = box(colX(30) - colX(1) + 4, .6, 2.4, new THREE.MeshStandardMaterial({ color: 0xd3cfc4, roughness: .9 }), BB.cx, BB.h - .25, BB.cz, g); tr.castShadow = false;
  return g;
}

/* ---------- parts ---------- */
function legs(parent, list, top) { for (const p of list) stick(V(p.x, BB.h - .2, p.z), V(p.x, top, p.z), .3, M.tin, parent); }

function buildHC(spec) {
  const g = new THREE.Group();
  const free = !spec.cols;           // no breadboard: placed by { x, y, z, rot }, transducers look toward +z before rot
  const face = free ? 1 : spec.face || -1;      // −1: transducers look toward −z (away from the viewer)
  const cols = spec.cols, row = spec.row;
  const cx = free ? spec.x || 0 : (colX(cols[0]) + colX(cols[3])) / 2, z = free ? spec.z || 0 : rowZ(row);
  const inner = new THREE.Group(); g.add(inner);
  if (free) { g.position.set(cx, spec.y || 0, z); g.rotation.y = spec.rot || 0; }
  else { g.position.set(cx, BB.h, z); g.rotation.y = face < 0 ? Math.PI : 0; }
  box(4 * P, 2.5, 2.5, M.header, 0, 1.25, 0, inner);
  for (let i = 0; i < 4; i++) { const pin = box(.64, 5.5, .64, M.gold, (i - 1.5) * P, 2.75, 0, inner); pin.castShadow = false; }
  const front = new THREE.MeshStandardMaterial({ map: hcsr04Texture(false), roughness: .5 });
  const back = new THREE.MeshStandardMaterial({ map: hcsr04Texture(true), roughness: .5 });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(45, 20, 1.6), [M.usSide, M.usSide, M.usSide, M.usSide, front, back]);
  pcb.position.set(0, 12.5, 0); pcb.castShadow = true; inner.add(pcb);
  const capMat = new THREE.MeshStandardMaterial({ map: meshTexture(), roughness: .8 });
  for (const sx of [-13.2, 13.2]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(8, 8, 12, 40, 1, true), M.metal); tr.rotation.x = Math.PI / 2; tr.position.set(sx, 12.6, 6.8); tr.castShadow = true; inner.add(tr);
    const cap = new THREE.Mesh(new THREE.CircleGeometry(7.6, 40), capMat); cap.position.set(sx, 12.6, 12.75); inner.add(cap);
    const rim = new THREE.Mesh(new THREE.RingGeometry(7.6, 8, 40), M.metal); rim.position.set(sx, 12.6, 12.8); inner.add(rim);
  }
  const xt = box(10.5, 3.6, 3.8, M.metal, 0, 19.6, 2.7, inner); void xt;
  for (const [x, w] of [[-9, 5], [0, 6], [9, 5]]) box(w, 4, .9, M.chip, x, 13, -1.25, inner);
  const pins = {};
  const names = face < 0 ? ['GND', 'Echo', 'Trig', 'VCC'] : ['VCC', 'Trig', 'Echo', 'GND'];
  if (free) {   /* pin tips (bottom ends) in the part's own frame, before x/y/z/rot */
    names.forEach((n, i) => pins[n] = { x: (i - 1.5) * P, y: 0, z: 0 });
    return { group: g, pins, face: 1 };
  }
  names.forEach((n, i) => pins[n] = row + cols[i]);
  // world position of the transducer face, for the distance
  const faceZ = z + face * (0.8 + 12);
  return { group: g, pins, faceZ, cx, sy: BB.h + 12.6 };
}

function buildBuzzer(spec) {
  const g = new THREE.Group();
  const a = holePos(spec.p), b = holePos(spec.n);
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2;
  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: .4 });
  const body = cyl(6, 9.5, bodyMat, 40, g); body.position.set(cx, BB.h + 1.2 + 4.75, cz);
  const topTex = canvasTex(256, 256, (c) => {
    c.fillStyle = '#161618'; c.fillRect(0, 0, 256, 256);
    c.fillStyle = '#050505'; c.beginPath(); c.arc(128, 128, 22, 0, 7); c.fill();
    c.fillStyle = '#e8e4da'; c.font = `700 52px ${SANS}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const ang = Math.atan2(a.z - cz, a.x - cx);
    c.fillText('+', 128 + Math.cos(ang) * 70, 128 + Math.sin(ang) * 70);
  }, 4);
  const top = new THREE.Mesh(new THREE.CircleGeometry(6, 40), new THREE.MeshStandardMaterial({ map: topTex, roughness: .45 }));
  top.rotation.x = -Math.PI / 2; top.position.set(cx, BB.h + 1.2 + 9.51, cz); g.add(top);
  legs(g, [a, b], BB.h + 1.3);
  const waves = [];
  for (let i = 0; i < 3; i++) {
    const w = new THREE.Mesh(new THREE.TorusGeometry(7, .25, 6, 48), new THREE.MeshBasicMaterial({ color: 0xc8452e, transparent: true, opacity: 0, depthWrite: false }));
    w.rotation.x = Math.PI / 2; w.position.set(cx, BB.h + 11.5, cz); g.add(w); waves.push(w);
  }
  return { group: g, pins: { '+': spec.p, '-': spec.n }, waves, top: V(cx, BB.h + 11, cz) };
}

const LED_COL = { red: [0xd62a1e, 0xff3b25], green: [0x1d9a3a, 0x37ff6a], yellow: [0xe0b416, 0xffe14a], blue: [0x2156d6, 0x4b8bff], white: [0xe8e8e8, 0xffffff] };
let glowTex;
function buildLED(spec) {
  const g = new THREE.Group();
  const a = holePos(spec.a), k = holePos(spec.k);
  const cx = (a.x + k.x) / 2, cz = (a.z + k.z) / 2, y0 = BB.h + 3.2;
  const [c0, c1] = LED_COL[spec.color || 'red'];
  const mat = new THREE.MeshPhysicalMaterial({ color: c0, roughness: .25, transparent: true, opacity: spec.clear ? .64 : .9, emissive: c1, emissiveIntensity: 0, clearcoat: .6, depthWrite: !spec.clear });
  // flange with the flat that marks the cathode (short leg) side, as on a real 5 mm LED
  const fa = Math.atan2(-(k.z - a.z), k.x - a.x), f0 = Math.acos(2.5 / 2.95);
  const fs = new THREE.Shape(); fs.absarc(0, 0, 2.95, fa + f0, fa + Math.PI * 2 - f0, false); fs.closePath();
  const fg = new THREE.ExtrudeGeometry(fs, { depth: 1.0, bevelEnabled: false, curveSegments: 24 }); fg.rotateX(-Math.PI / 2);
  const fl = new THREE.Mesh(fg, mat); fl.castShadow = true; fl.position.set(cx, y0, cz); g.add(fl);
  const bd = cyl(2.5, 4.6, mat, 32, g); bd.position.set(cx, y0 + 1 + 2.3, cz);
  const dome = new THREE.Mesh(new THREE.SphereGeometry(2.5, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), mat); dome.position.set(cx, y0 + 5.6, cz); dome.castShadow = true; g.add(dome);
  // on the breadboard the legs vanish into the holes; standing free (spec.clear) they show their real lengths: the anode about 3 mm longer
  const ya = spec.clear ? y0 - 9 : BB.h - .2, yk = spec.clear ? y0 - 5.5 : BB.h - .2;
  stick(V(a.x, ya, a.z), V(a.x, y0 + 1, a.z), .25, M.tin, g);
  stick(V(k.x, yk, k.z), V(k.x, y0 + 1, k.z), .25, M.tin, g);
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color: c1, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
  spr.scale.set(34, 34, 1); spr.position.set(cx, y0 + 4.5, cz); spr.renderOrder = 6; g.add(spr);
  const light = new THREE.PointLight(c1, 0, 60, 2); light.position.set(cx, y0 + 6, cz); g.add(light);
  // inside the epoxy: the anode post (small), the cathode anvil (large) with its reflector cup, the chip, and the gold bond wire
  const ux = k.x - a.x, uz = k.z - a.z, ul = Math.hypot(ux, uz) || 1, s = ul / 2;
  const ins = new THREE.Group(); ins.position.set(cx, 0, cz); ins.rotation.y = -Math.atan2(uz / ul, ux / ul); g.add(ins);
  const fm = new THREE.MeshStandardMaterial({ color: 0xc9ccd0, metalness: .85, roughness: .3 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xe0b44a, metalness: .9, roughness: .25 });
  box(.5, 3.6, .3, fm, -s, y0 + 1 + 1.8 - 1, 0, ins);                                         // anode post
  box(.75, .3, .3, fm, -s + .2, y0 + 3.45, 0, ins);
  box(.5, 2.4, .3, fm, s, y0 + 1.2, 0, ins);                                                 // cathode lead up to the anvil
  const anv = new THREE.Shape(); anv.moveTo(s + .25, 0); anv.lineTo(s + .25, 1.9); anv.lineTo(-.55, 1.9); anv.lineTo(-.55, 1.2); anv.lineTo(s - .25, 0); anv.closePath();
  const ag = new THREE.ExtrudeGeometry(anv, { depth: .3, bevelEnabled: false }); ag.translate(0, 0, -.15);
  const am = new THREE.Mesh(ag, fm); am.position.y = y0 + 2.4; ins.add(am);                  // the anvil, a wide flag
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(.75, .45, .55, 20, 1, true), fm); cup.position.set(.25, y0 + 4.58, 0); ins.add(cup);
  const cupB = cyl(.45, .08, fm, 20, ins); cupB.position.set(.25, y0 + 4.34, 0);
  const chip = box(.38, .22, .38, new THREE.MeshStandardMaterial({ color: 0x3a3a3e, emissive: c1, emissiveIntensity: 0, roughness: .4 }), .25, y0 + 4.5, 0, ins);
  const wire = new THREE.Mesh(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(-s + .3, y0 + 3.6, 0), V(-.5, y0 + 6.0, 0), V(.25, y0 + 4.62, 0)), 24, .045, 6, false), gold); ins.add(wire);
  const at = (lx, ly) => { const c = Math.cos(ins.rotation.y), sn = Math.sin(ins.rotation.y); return V(cx + lx * c, ly, cz - lx * sn); };
  const anat = { lens: V(cx, y0 + 8.1, cz), case: at(-2.5, y0 + 3.4), chip: at(.25, y0 + 4.6), cup: at(.95, y0 + 4.6), wire: at(-.45, y0 + 5.5), anvil: at(s - .3, y0 + 3.4), post: at(-s, y0 + 2.6), flat: at(2.5, y0 + .5), legA: V(a.x, ya + .6, a.z), legK: V(k.x, yk + .6, k.z) };
  return { group: g, pins: { A: spec.a, K: spec.k }, anat, mat, spr, light, chip, top: V(cx, y0 + 8, cz) };
}
const BAND = { 0: 0x111111, 1: 0x7a4a22, 2: 0xd42a1e, 3: 0xf0821e, 4: 0xf0d21e, 5: 0x2c9a3c, 6: 0x2a5bd7, 7: 0x8a3fc0, 8: 0x8a8a8a, 9: 0xf5f5f5 };
function buildRes(spec) {
  const g = new THREE.Group();
  const a = holePos(spec.a), b = holePos(spec.b);
  const pa = V(a.x, BB.h, a.z), pb = V(b.x, BB.h, b.z);
  const mid = pa.clone().add(pb).multiplyScalar(.5); const y = BB.h + 2.0; mid.y = y;
  const dir = pb.clone().sub(pa).setY(0).normalize();
  const bodyL = 6.0;
  const body = new THREE.Group(); g.add(body); body.position.copy(mid); body.quaternion.setFromUnitVectors(V(0, 1, 0), dir);
  const bm = new THREE.MeshStandardMaterial({ color: 0xd9c49b, roughness: .55 });
  cyl(1.0, bodyL - 1.6, bm, 20, body);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(1.2, 20, 12), bm); e.scale.set(1, 1.05, 1); e.position.y = s * (bodyL / 2 - .9); e.castShadow = true; body.add(e); }
  const ohm = spec.ohm || 220; const dig = String(ohm); const bands = [+dig[0], +(dig[1] || 0), Math.max(0, dig.length - 2)];
  const bandMat = n => new THREE.MeshStandardMaterial({ color: BAND[n], roughness: .5 });
  [-1.95, -1.0, -.05].forEach((yy, i) => { const r = cyl(1.04, .55, bandMat(bands[i]), 20, body); r.position.y = yy; });
  const gb = cyl(1.04, .55, new THREE.MeshStandardMaterial({ color: 0xc9a440, metalness: .8, roughness: .35 }), 20, body); gb.position.y = 1.75;
  const e1 = mid.clone().addScaledVector(dir, -bodyL / 2 + .2), e2 = mid.clone().addScaledVector(dir, bodyL / 2 - .2);
  for (const [e, p] of [[e1, pa], [e2, pb]]) {
    const over = V(p.x, y, p.z);
    if (e.distanceTo(over) > .3) stick(e, over, .28, M.tin, g);
    stick(over, V(p.x, BB.h - .2, p.z), .28, M.tin, g);
  }
  return { group: g, pins: { 1: spec.a, 2: spec.b }, top: V(mid.x, y + 3, mid.z) };
}

function buildServo(spec) {
  const g = new THREE.Group();
  const body = new THREE.Group(); g.add(body);
  body.position.set(spec.x, 0, spec.z); body.rotation.y = spec.rot || 0;
  box(22.8, 22.7, 12.2, M.servo, 0, 11.35, 0, body);
  box(32.4, 2.4, 12.2, M.servo, 0, 15.9, 0, body);
  for (const sx of [-14.2, 14.2]) { const h = cyl(1.0, 2.6, M.rubber, 12, body); h.position.set(sx, 15.9, 0); }
  const bump = cyl(6.1, 4.2, M.servo, 36, body); bump.position.set(-5.3, 22.7 + 2.1, 0);
  const bump2 = cyl(2.6, 2.4, M.servo, 20, body); bump2.position.set(1.4, 22.7 + 1.2, 0);
  const lab = canvasTex(456, 120, (c) => { c.fillStyle = '#e9eef8'; c.fillRect(0, 0, 456, 120); c.fillStyle = '#1d4f9e'; c.font = `700 46px ${SANS}`; c.textAlign = 'center'; c.fillText('SG90', 228, 62); c.font = `500 22px ${MONO}`; c.fillText('9g MICRO SERVO', 228, 98); }, 4);
  const lb = new THREE.Mesh(new THREE.PlaneGeometry(20, 5.2), new THREE.MeshStandardMaterial({ map: lab, roughness: .6 })); lb.position.set(0, 9, 6.12); body.add(lb);
  const shaft = cyl(2.3, 3.2, M.horn, 18, body); shaft.position.set(-5.3, 22.7 + 4.2 + 1.6, 0);
  const horn = new THREE.Group(); horn.position.set(-5.3, 22.7 + 4.2 + 3.2, 0); body.add(horn);
  cyl(3.6, 2.2, M.horn, 24, horn).position.y = 1.1;
  const armS = new THREE.Shape(); armS.moveTo(0, -3.2); armS.lineTo(17, -1.6); armS.absarc(17, 0, 1.6, -Math.PI / 2, Math.PI / 2, false); armS.lineTo(0, 3.2); armS.lineTo(-17, 1.6); armS.absarc(-17, 0, 1.6, Math.PI / 2, Math.PI * 1.5, false); armS.lineTo(0, -3.2);
  const armG = new THREE.ExtrudeGeometry(armS, { depth: 1.5, bevelEnabled: false }); armG.rotateX(-Math.PI / 2);
  const arm = new THREE.Mesh(armG, M.horn); arm.position.y = .6; arm.castShadow = true; horn.add(arm);
  const gate = box(76, 2.0, 9.5, M.stick, 0, 0, 0); gate.position.set(36, 3.2, 0); gate.visible = false; horn.add(gate);
  horn.rotation.y = Math.PI / 2;
  // pigtail: brown / red / orange to the 3-pin connector
  const con = new THREE.Group(); g.add(con);
  con.position.set(spec.cx, 1.35, spec.cz);
  box(14, 2.6, 7.62, M.black, 0, 0, 0, con);
  for (let i = 0; i < 3; i++) { const h = box(.4, 1.1, 1.1, M.rubber, -7.0, 0, (i - 1) * P, con); h.castShadow = false; }
  const exitL = V(spec.x, 6, spec.z).add(V(11.4, 0, 0).applyAxisAngle(V(0, 1, 0), spec.rot || 0));
  const cols = [0x6b3b1d, 0xc8281e, 0xf08a1c];
  for (let i = 0; i < 3; i++) {
    const off = (i - 1) * 1.2;
    const p0 = exitL.clone().add(V(0, off, 0));
    const p3 = V(spec.cx + 7, 1.35, spec.cz + (i - 1) * P);
    const mid1 = p0.clone().add(V(14, -3, 6)), mid2 = p3.clone().add(V(22, 0, 0));
    const c = new THREE.CatmullRomCurve3([p0, mid1, V((p0.x + p3.x) / 2 + 18, 1.2, (p0.z + p3.z) / 2), mid2, p3]);
    const t = new THREE.Mesh(new THREE.TubeGeometry(c, 60, .55, 6, false), new THREE.MeshStandardMaterial({ color: cols[i], roughness: .55 })); t.castShadow = true; g.add(t);
  }
  const sock = n => ({ x: spec.cx - 7, y: 1.35, z: spec.cz + n * P, dir: V(-1, 0, 0) });
  return { group: g, horn, gate, angle: 0, target: 0, sockets: { GND: sock(-1), VCC: sock(0), SIG: sock(1) }, top: V(spec.x, 36, spec.z) };
}


/* ---------- 6 × 6 tactile button straddling the groove ---------- */
function buildButton(spec) {
  const g = new THREE.Group();
  const hs = [spec.pa1, spec.pa2, spec.pb1, spec.pb2].map(holePos);
  const cx = hs.reduce((a, h) => a + h.x, 0) / 4, cz = hs.reduce((a, h) => a + h.z, 0) / 4;
  box(6.2, 3.4, 6.2, M.chip, cx, BB.h + 1.9, cz, g);
  box(6.0, .3, 6.0, M.metal, cx, BB.h + 3.7, cz, g);
  for (const [dx, dz] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) cyl(.55, .4, M.chip, 10, g).position.set(cx + dx, BB.h + 3.9, cz + dz);
  const cap = cyl(1.75, 1.6, new THREE.MeshStandardMaterial({ color: 0x2b2b2e, roughness: .4 }), 20, g); cap.position.set(cx, BB.h + 4.6, cz);
  for (const h of hs) { stick(V(h.x, BB.h - .2, h.z), V(h.x + Math.sign(cx - h.x) * .8, BB.h + 1.2, h.z + Math.sign(cz - h.z) * .3), .3, M.tin, g); }
  return { group: g, cap, capY: BB.h + 4.6, pins: { A1: spec.pa1, A2: spec.pa2, B1: spec.pb1, B2: spec.pb2 }, top: V(cx, BB.h + 8, cz) };
}
/* ---------- photoresistor (LDR) and rotary potentiometer ---------- */
function buildLDR(spec) {
  const g = new THREE.Group();
  const a = holePos(spec.a), b = holePos(spec.b);
  const cx = (a.x + b.x) / 2, cz = (a.z + b.z) / 2, y = BB.h + 6;
  const tex = canvasTex(256, 256, (c) => {
    c.fillStyle = '#e9dfc9'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
    c.strokeStyle = '#c4532b'; c.lineWidth = 16; c.beginPath(); c.moveTo(60, 50);
    for (let i = 0; i < 5; i++) { c.lineTo(196, 50 + i * 32); c.lineTo(60, 66 + i * 32); }
    c.stroke(); c.fillStyle = '#b7b9bd'; c.fillRect(30, 20, 196, 20); c.fillRect(30, 216, 196, 20);
  }, 4);
  const body = cyl(2.6, 2.2, new THREE.MeshPhysicalMaterial({ color: 0xf2ead8, roughness: .2, clearcoat: .8, transparent: true, opacity: .95 }), 28, g);
  body.position.set(cx, y, cz);
  const top = new THREE.Mesh(new THREE.CircleGeometry(2.55, 28), new THREE.MeshStandardMaterial({ map: tex, roughness: .3 }));
  top.rotation.x = -Math.PI / 2; top.position.set(cx, y + 1.12, cz); g.add(top);
  for (const h of [a, b]) stick(V(h.x, BB.h - .2, h.z), V(cx + (h.x - cx) * .3, y - 1, cz + (h.z - cz) * .3), .25, M.tin, g);
  const shade = new THREE.Mesh(new THREE.SphereGeometry(5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0x1b1b1b, transparent: true, opacity: 0, depthWrite: false }));
  shade.position.set(cx, y + 1, cz); g.add(shade);
  return { group: g, shade, pins: { 1: spec.a, 2: spec.b }, top: V(cx, y + 6, cz) };
}
function buildPot(spec) {
  const g = new THREE.Group();
  const hs = [spec.a, spec.w, spec.b].map(holePos);
  const cx = hs[1].x, cz = hs[1].z;
  box(11, 6, 9.5, new THREE.MeshStandardMaterial({ color: 0x2c63b8, roughness: .45 }), cx, BB.h + 4.2, cz, g);
  cyl(3.4, 2.4, M.metal, 20, g).position.set(cx, BB.h + 8.4, cz);
  const knob = new THREE.Group(); knob.position.set(cx, BB.h + 9.6, cz); g.add(knob);
  const kn = cyl(6, 7, new THREE.MeshStandardMaterial({ color: 0x1d1d20, roughness: .5 }), 28, knob); kn.position.y = 3.5;
  for (let i = 0; i < 20; i++) { const a = i / 20 * Math.PI * 2; const r = box(.6, 6.4, .9, M.chip, Math.cos(a) * 6, 3.5, Math.sin(a) * 6, knob); r.rotation.y = -a; r.castShadow = false; }
  box(1, .3, 4.6, M.white, 0, 7.05, -2.7, knob);
  for (const h of hs) { stick(V(h.x, BB.h - .2, h.z), V(h.x, BB.h + 1.5, h.z), .35, M.tin, g); }
  return { group: g, knob, pins: { A: spec.a, W: spec.w, B: spec.b }, top: V(cx, BB.h + 20, cz) };
}
/* ---------- L298N, TT gear motor, battery holder ---------- */
function xf(spec) {
  const pos = V(spec.x, 0, spec.z), rot = spec.rot || 0, ax = V(0, 1, 0);
  return { p: (x, y, z) => V(x, y, z).applyAxisAngle(ax, rot).add(pos), d: (x, y, z) => V(x, y, z).applyAxisAngle(ax, rot) };
}
function l298nTexture() {
  const s = 24, Wp = 43 * s, Hp = 43 * s;
  return canvasTex(Wp, Hp, (g) => {
    const X = x => (x + 21.5) * s, Z = z => (z + 21.5) * s;
    g.fillStyle = '#a3181f'; g.fillRect(0, 0, Wp, Hp);
    let seed = 5; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    g.strokeStyle = 'rgba(255,150,140,.22)'; g.lineWidth = .7 * s; g.lineCap = 'round';
    for (let i = 0; i < 22; i++) { g.beginPath(); let x = -19 + rnd() * 38, z = -19 + rnd() * 38; g.moveTo(X(x), Z(z)); x += (rnd() - .5) * 20; g.lineTo(X(x), Z(z)); z += (rnd() - .5) * 20; g.lineTo(X(x), Z(z)); g.stroke(); }
    for (const [x, z] of [[-18.5, -18.5], [18.5, -18.5], [-18.5, 18.5], [18.5, 18.5]]) { g.fillStyle = '#d8b85e'; g.beginPath(); g.arc(X(x), Z(z), 2.1 * s, 0, 7); g.fill(); g.fillStyle = '#ebe4d6'; g.beginPath(); g.arc(X(x), Z(z), 1.5 * s, 0, 7); g.fill(); }
    g.fillStyle = '#f6efe6'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `700 ${1.55 * s}px ${MONO}`;
    g.fillText('OUT1', X(-12.2), Z(-10.0)); g.fillText('OUT2', X(-12.2), Z(-2.2));
    g.fillText('OUT4', X(12.2), Z(-10.0)); g.fillText('OUT3', X(12.2), Z(-2.2));
    g.font = `700 ${1.3 * s}px ${MONO}`;
    g.fillText('+12V', X(-13.6), Z(12.2)); g.fillText('GND', X(-8.5), Z(12.2)); g.fillText('+5V', X(-3.4), Z(12.2));
    ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].forEach((t, i) => { g.save(); g.translate(X(3 + i * P), Z(12.4)); g.rotate(-Math.PI / 2); g.fillText(t, 0, 0); g.restore(); });
    g.font = `700 ${2.2 * s}px ${SANS}`; g.fillText('L298N', X(9.5), Z(5.5));
    g.font = `500 ${1.1 * s}px ${MONO}`; g.fillText('5V-EN', X(-8.5), Z(7.6)); g.fillText('PWR', X(-16.5), Z(5.4));
  });
}
function buildL298N(spec) {
  const g = new THREE.Group(); const T = xf(spec);
  const inner = new THREE.Group(); g.add(inner); inner.position.set(spec.x, 0, spec.z); inner.rotation.y = spec.rot || 0;
  const y0 = 2.0, yt = y0 + 1.6;
  const red = new THREE.MeshStandardMaterial({ color: 0xb2262b, roughness: .55 });
  box(43, 1.6, 43, red, 0, y0 + .8, 0, inner);
  const top = new THREE.Mesh(new THREE.PlaneGeometry(43, 43), new THREE.MeshStandardMaterial({ map: l298nTexture(), roughness: .45 }));
  top.rotation.x = -Math.PI / 2; top.position.set(0, yt + .01, 0); inner.add(top);
  for (const [x, z] of [[-18.5, -18.5], [18.5, -18.5], [-18.5, 18.5], [18.5, 18.5]]) { const f = cyl(2.2, 2, M.rubber, 12, inner); f.position.set(x, 1, z); }
  // heat sink: a U-shaped bracket whose fins rise above it and run back; the L298N is screwed to its front face
  const al = new THREE.MeshStandardMaterial({ color: 0x18181a, metalness: .6, roughness: .45 });
  box(23, 24, 2, al, 0, yt + 12, -10.5, inner);
  for (const sx of [-11.5, 11.5]) box(1.4, 24, 9, al, sx, yt + 12, -6.6, inner);
  for (let i = 0; i < 6; i++) {
    const fx = -10.6 + i * 4.24;
    box(1.1, 27, 8, al, fx, yt + 13.5, -15.2, inner);
    const tip = box(1.1, 3.5, 2.2, al, fx, yt + 28.6, -11.9, inner); tip.castShadow = false;
  }
  box(20, 20, 3.4, M.chip, 0, yt + 11, -7.8, inner);
  const chipT = canvasTex(400, 400, (c) => {
    c.fillStyle = '#c9cbce'; c.fillRect(0, 0, 400, 190);
    c.fillStyle = 'rgba(255,255,255,.35)'; for (let i = 0; i < 190; i += 4) c.fillRect(0, i, 400, 1);
    c.fillStyle = '#8d8f93'; c.beginPath(); c.arc(200, 105, 34, 0, 7); c.fill();
    c.strokeStyle = '#55575b'; c.lineWidth = 8; c.beginPath(); c.moveTo(176, 105); c.lineTo(224, 105); c.moveTo(200, 81); c.lineTo(200, 129); c.stroke();
    c.fillStyle = '#1e1e20'; c.fillRect(0, 190, 400, 210);
    c.fillStyle = '#9a9b9f'; c.font = `600 50px ${MONO}`; c.textAlign = 'center'; c.fillText('L298N', 200, 285); c.font = `500 30px ${MONO}`; c.fillText('BW882612', 200, 330);
  }, 4);
  const cf = new THREE.Mesh(new THREE.PlaneGeometry(19.6, 19.6), new THREE.MeshStandardMaterial({ map: chipT, roughness: .45, metalness: .2 })); cf.position.set(0, yt + 11, -6.08); inner.add(cf);
  for (let i = 0; i < 15; i++) {
    const lx = -8.4 + i * 1.2, lz = i % 2 ? -1.6 : -3.4;
    stick(V(lx, yt + 2.2, -6.3), V(lx, yt + 1.6, lz), .25, M.tin, inner); stick(V(lx, yt + 1.6, lz), V(lx, yt - .2, lz), .25, M.tin, inner);
  }
  // diodes along both edges
  for (const sx of [-18.6, 18.6]) for (let i = 0; i < 4; i++) box(2.6, 1.1, 1.5, M.chip, sx, yt + .55, -16.5 + i * 3.1, inner).castShadow = false;
  // 220 µF capacitors, 78M05 regulator, power LED
  const capM = new THREE.MeshStandardMaterial({ color: 0xa9abaf, metalness: .55, roughness: .35 });
  const capT = canvasTex(256, 256, (c) => {
    c.fillStyle = '#c3c5c8'; c.beginPath(); c.arc(128, 128, 128, 0, 7); c.fill();
    c.fillStyle = '#1b1b1d'; c.beginPath(); c.moveTo(178, 0); c.lineTo(256, 0); c.lineTo(256, 256); c.lineTo(178, 256); c.fill();
    c.fillStyle = '#1b1b1d'; c.font = `700 52px ${SANS}`; c.textAlign = 'center'; c.fillText('220', 96, 92); c.fillText('35V', 96, 150); c.fillText('VT', 96, 206);
  }, 4);
  for (const [x, z] of [[-11.5, 4.5], [11.5, 8.5]]) {
    const c = cyl(3.2, 8.5, capM, 28, inner); c.position.set(x, yt + 4.25, z);
    const tp = new THREE.Mesh(new THREE.CircleGeometry(3.2, 28), new THREE.MeshStandardMaterial({ map: capT, roughness: .4, metalness: .3 })); tp.rotation.x = -Math.PI / 2; tp.position.set(x, yt + 8.52, z); inner.add(tp);
    box(6.6, 1.2, 6.6, M.chip, x, yt + .6, z, inner);
  }
  box(6.5, 2.3, 6, M.chip, 0, yt + 1.15, 3.2, inner);
  const pled = new THREE.MeshStandardMaterial({ color: 0xffd0c8, emissive: 0xff3020, emissiveIntensity: 0, roughness: .3 });
  box(1.6, .7, .8, pled, -4.5, yt + .35, 9.4, inner);
  // blue screw terminals; openings face outward
  const blue = new THREE.MeshStandardMaterial({ color: 0x1d5cc4, roughness: .5 });
  const term = (n, cx, cz, along, face) => {
    // along: 'x' or 'z' axis for the row; face: outward unit vector (local)
    const L = n * 5.08, w = 8, h = 10;
    const b = along === 'x' ? box(L, h, w, blue, cx, yt + h / 2, cz, inner) : box(w, h, L, blue, cx, yt + h / 2, cz, inner); void b;
    const out = [];
    for (let i = 0; i < n; i++) {
      const o = (i - (n - 1) / 2) * 5.08;
      const px = along === 'x' ? cx + o : cx, pz = along === 'z' ? cz + o : cz;
      const scr = cyl(1.6, .8, M.metal, 16, inner); scr.position.set(px, yt + h + .2, pz);
      const sl = box(2.6, .3, .45, M.chip, px, yt + h + .62, pz, inner); sl.castShadow = false;
      const hole = box(face[0] ? .4 : 3.2, 3.2, face[2] ? .4 : 3.2, M.rubber, px + face[0] * w / 2, yt + 3.4, pz + face[2] * w / 2, inner); hole.castShadow = false;
      out.push({ lp: [px + face[0] * w / 2, yt + 3.4, pz + face[2] * w / 2], face });
    }
    return out;
  };
  const outA = term(2, -17.5, -6.1, 'z', [-1, 0, 0]);
  const outB = term(2, 17.5, -6.1, 'z', [1, 0, 0]);
  const pw = term(3, -8.5, 17.0, 'x', [0, 0, 1]);
  // 5V-EN jumper beside the power terminal
  box(2.5, 2.5, 5.1, M.header, -8.5, yt + 1.25, 9.6, inner);
  // logic header: ENA IN1 IN2 IN3 IN4 ENB, plus 5V pins behind ENA and ENB for the jumpers
  box(6 * P, 2.5, P, M.header, 3 + 2.5 * P, yt + 1.25, 17.6, inner);
  box(P, 2.5, P, M.header, 3, yt + 1.25, 17.6 - P, inner); box(P, 2.5, P, M.header, 3 + 5 * P, yt + 1.25, 17.6 - P, inner);
  for (let i = 0; i < 6; i++) { const pn = box(.64, 8.4, .64, M.gold, 3 + i * P, yt + 4.2, 17.6, inner); pn.castShadow = false; }
  for (const i of [0, 5]) { const pn = box(.64, 8.4, .64, M.gold, 3 + i * P, yt + 4.2, 17.6 - P, inner); pn.castShadow = false; }
  const jm = new THREE.MeshStandardMaterial({ color: 0x151517, roughness: .5 });
  const jA = box(2.4, 6, 5.0, jm, 3, yt + 5.8, 17.6 - P / 2, inner);
  const jB = box(2.4, 6, 5.0, jm, 3 + 5 * P, yt + 5.8, 17.6 - P / 2, inner);
  const sockets = {};
  const sk = (name, lp, ld, kind) => { sockets[name] = { x: 0, y: 0, z: 0, dir: T.d(...ld).normalize(), kind }; const w = T.p(...lp); sockets[name].x = w.x; sockets[name].y = w.y; sockets[name].z = w.z; };
  sk('OUT1', outA[0].lp, [-1, 0, 0]); sk('OUT2', outA[1].lp, [-1, 0, 0]); sk('OUT3', outB[0].lp, [1, 0, 0]); sk('OUT4', outB[1].lp, [1, 0, 0]);
  sk('V12', pw[0].lp, [0, 0, 1]); sk('GND', pw[1].lp, [0, 0, 1]); sk('V5', pw[2].lp, [0, 0, 1]);
  ['ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'].forEach((n, i) => sk(n, [3 + i * P, yt + 2.5, 17.6], [0, 1, 0]));
  // named places on the board, for labels: { x, y, z } in world coordinates
  const spot = (x, y, z) => { const w = T.p(x, y, z); return { x: w.x, y: w.y, z: w.z }; };
  const spots = { chip: spot(0, yt + 16, -6), sink: spot(0, yt + 30, -15), reg: spot(0, yt + 2.5, 3.2), led: spot(-4.5, yt + 1, 9.4), jumper: spot(3, yt + 9, 17.6 - P / 2), cap: spot(-11.5, yt + 9, 4.5) };
  return { group: g, sockets, spots, jumperA: jA, jumperB: jB, pled, top: T.p(0, 34, 0) };
}
function wheelTexture() {
  return canvasTex(512, 512, (c) => {
    c.fillStyle = '#f2c230'; c.beginPath(); c.arc(256, 256, 256, 0, 7); c.fill();
    c.fillStyle = '#7a5d12';
    for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; c.beginPath(); c.ellipse(256 + Math.cos(a) * 150, 256 + Math.sin(a) * 150, 52, 40, a, 0, 7); c.fill(); }
    c.fillStyle = '#d9a91c'; c.beginPath(); c.arc(256, 256, 46, 0, 7); c.fill();
    c.fillStyle = '#ffffff'; c.fillRect(250, 236, 12, 40);
    c.fillStyle = '#c8452e'; c.beginPath(); c.arc(256, 70, 18, 0, 7); c.fill();
  }, 4);
}
/* TT gear motor: the same model as the teardown simulator (projects/tt-motor/sim.html), in its measurements.
   A clear amber case in two halves with screw tubes, locating pins and corner posts; inside it the 8T motor pinion,
   26T crown gear, 9/36, 16/28 and 14/30 pairs on two axles (1:48.75), all meshing and turning; a flat-sided 130 motor.
   Local frame of this part: the output shaft runs along z through (10, hs); the motor points to −x.
   turn(a) advances the output shaft by a radians and the whole train with it. */
const TT = { Z: { m: 8, crown: 26, cp: 9, g36: 36, p16: 16, g28: 28, p14: 14, out: 30 }, CD: 11.15, XB: 11.18, L: 37.2, W: 11.15, H: 9.4, WALL: 1 };
TT.XA = TT.XB + TT.CD; TT.MA = 2 * TT.CD / (TT.Z.cp + TT.Z.g36); TT.MB = 2 * TT.CD / (TT.Z.p16 + TT.Z.g28); TT.MC = .5; TT.RC = TT.MC * TT.Z.crown / 2;
TT.RATIO = (TT.Z.crown / TT.Z.m) * (TT.Z.g36 / TT.Z.cp) * (TT.Z.g28 / TT.Z.p16) * (TT.Z.out / TT.Z.p14);
let ttKit = null;
function ttParts() {
  if (ttKit) return ttKit;
  const { Z, XA, XB, L, W, H, WALL, MA, MB, MC } = TT, PI = Math.PI;
  const std = (c, o = {}) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55, metalness: .02 }, o));
  const mat = {
    m: std(0xc9a06f), c: std(0x93b2c0), g36: std(0xa6a77a), g28: std(0xb98f7b), out: std(0xf6f3ec),
    steel: std(0xb9c0c7, { roughness: .35, metalness: .55 }), can: std(0xa9b0b7, { roughness: .4, metalness: .6 }), cap: std(0x2a2d31, { roughness: .7 }),
    brass: std(0xc9a24a, { roughness: .4, metalness: .6 }),
    shell: std(0xd99a00, { roughness: .3, side: THREE.DoubleSide, transparent: true, opacity: .26, depthWrite: false }),
  };
  const ex = (shape, depth) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false, curveSegments: 20 });
  const hole = (shape, x, y, r) => { const p = new THREE.Path(); p.absarc(x, y, r, 0, PI * 2, true); shape.holes.push(p); };
  const disc = r => { const sh = new THREE.Shape(); sh.absarc(0, 0, r, 0, PI * 2, false); return sh; };
  const ring = (ro, ri) => { const sh = disc(ro); hole(sh, 0, 0, ri); return sh; };
  function gearShape(z, m, bore, extra) {                    // involute profile, 20° pressure angle
    const r = m * z / 2, pa = 20 * PI / 180, rb = r * Math.cos(pa), ra = r + .9 * m, rf = r - 1.15 * m;
    const half = .92 * PI / (2 * z) + (Math.tan(pa) - pa);
    const tA = Math.sqrt(Math.max(ra * ra / (rb * rb) - 1, 0)), t0 = rf > rb ? Math.sqrt(rf * rf / (rb * rb) - 1) : 0, N = 4, fl = [];
    for (let i = 0; i <= N; i++) { const t = t0 + (tA - t0) * i / N; fl.push([rb * Math.sqrt(1 + t * t), Math.max(half - (t - Math.atan(t)), .004)]); }
    const pts = [], pitch = 2 * PI / z, P = (rad, a) => pts.push(new THREE.Vector2(rad * Math.cos(a), rad * Math.sin(a)));
    for (let k = 0; k < z; k++) { const c = k * pitch; P(rf, c - fl[0][1]); for (let i = 0; i <= N; i++) P(fl[i][0], c - fl[i][1]); for (let i = N; i >= 0; i--) P(fl[i][0], c + fl[i][1]); P(rf, c + fl[0][1]); P(rf, c + pitch / 2); }
    const shape = new THREE.Shape(pts);
    if (bore) hole(shape, 0, 0, bore);
    if (extra) for (let k = 0; k < extra.n; k++) { const a = k * 2 * PI / extra.n; hole(shape, extra.r * Math.cos(a), extra.r * Math.sin(a), extra.rad); }
    return shape;
  }
  const G = {};                                              // geometries, built once and shared by every motor
  G.g36 = ex(gearShape(Z.g36, MA, 2.9, { n: 6, r: 6.4, rad: 1.25 }), 1.8); G.p16 = ex(gearShape(Z.p16, MB, 2.9), 4.2);
  G.g28 = ex(gearShape(Z.g28, MB, 1.05, { n: 5, r: 5.25, rad: .8 }), 1.8); G.p14 = ex(gearShape(Z.p14, MB, 1.05), 2.8);
  G.out = ex(gearShape(Z.out, MB, 2.6, { n: 5, r: 5.3, rad: 1 }), 2); G.cp = ex(gearShape(Z.cp, MA, 1.05), 3.5); G.pin = ex(gearShape(Z.m, MC, 0), 4.6);
  { const d = disc(7.4); hole(d, 0, 0, 1.05); for (let k = 0; k < 4; k++) { const a = k * PI / 2 + PI / 4; hole(d, 3.9 * Math.cos(a), 3.9 * Math.sin(a), .75); } G.crownDisk = ex(d, 1.8);
    const tp = new THREE.Shape([new THREE.Vector2(-.42, 0), new THREE.Vector2(.42, 0), new THREE.Vector2(.2, 1.05), new THREE.Vector2(-.2, 1.05)]);
    G.crownTooth = new THREE.ExtrudeGeometry(tp, { depth: 2, bevelEnabled: false });
    G.crownTooth.applyMatrix4(new THREE.Matrix4().makeBasis(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(1, 0, 0))); G.crownTooth.translate(5.3, 0, -2.6); }
  { const a0 = Math.asin(1.85 / 2.7), sh = new THREE.Shape(); sh.absarc(0, 0, 2.7, -a0, a0, false); sh.absarc(0, 0, 2.7, PI - a0, PI + a0, false); hole(sh, 0, 0, 1); G.shaft = ex(sh, 35.8); }
  const canShape = k => { const a1 = Math.acos(7.4 / 10), sh = new THREE.Shape(); sh.absarc(0, 0, 10 * k, a1, PI - a1, false); sh.absarc(0, 0, 10 * k, PI + a1, 2 * PI - a1, false); return sh; };
  G.can = ex(canShape(1), 25); G.cap = ex(canShape(.97), 2.2);
  // case
  const outline = (inset, xEnd) => { const x0 = inset, w = W - inset, rc = 5 - inset, sh = new THREE.Shape(); sh.moveTo(xEnd, -w); sh.lineTo(x0 + rc, -w); sh.absarc(x0 + rc, -w + rc, rc, -PI / 2, PI, true); sh.lineTo(x0, w - rc); sh.absarc(x0 + rc, w - rc, rc, PI, PI / 2, true); sh.lineTo(xEnd, w); sh.lineTo(xEnd, -w); return sh; };
  const D = H - WALL, RN = 3.5, WX0 = L + 1.9, WX1 = L + 4.7, CRL = 11;
  const plate = top => { const sh = outline(0, L); hole(sh, XB, 0, 2.75); hole(sh, XA, 0, 1); hole(sh, 35.2, 7.65, 1.5); hole(sh, 35.2, -7.65, 1.5); if (top) { hole(sh, 33.33, 9.65, 1); hole(sh, 33.33, -9.65, 1); } return sh; };
  G.plateTop = ex(plate(true), WALL); G.plateBot = ex(plate(false), WALL);
  G.wall = ex(new THREE.Shape(outline(0, L).getPoints(10).concat(outline(WALL, L).getPoints(10).reverse())), D);
  const V2 = a => a.map(p => new THREE.Vector2(p[0], p[1]));
  const partition = sg => { const p = [[0, -W], [sg * H, -W], [sg * H, W], [0, W], [0, RN]]; for (let i = 1; i < 16; i++) { const t = i * PI / 16; p.push([sg * RN * Math.sin(t), RN * Math.cos(t)]); } p.push([0, -RN]); return new THREE.Shape(V2(p)); };
  const cradle = (sg, win) => { const f = 8.4, R = 10.2, fl = 7.4 * 1.02, p1 = Math.asin(fl / R), arc = (a0, a1, sy) => { const a = []; for (let i = 0; i <= 10; i++) { const t = a0 + (a1 - a0) * i / 10; a.push([sg * R * Math.sin(t), sy * R * Math.cos(t)]); } return a; };
    if (!win) return [new THREE.Shape(V2([[0, W]].concat(arc(0, p1, 1), arc(p1, 0, -1), [[0, -W], [sg * f, -W], [sg * f, W]])))];
    return [new THREE.Shape(V2([[0, W]].concat(arc(0, p1, 1), [[sg * fl, 2], [sg * f, 2], [sg * f, W]]))), new THREE.Shape(V2([[0, -W]].concat(arc(0, p1, -1), [[sg * fl, -2], [sg * f, -2], [sg * f, -W]])))]; };
  G.part = [1, -1].map(sg => ex(partition(sg), WALL));
  G.cradle = [1, -1].map(sg => ({ a: cradle(sg, false).map(sh => ex(sh, WX0 - L)), w: cradle(sg, true).map(sh => ex(sh, WX1 - WX0)), b: cradle(sg, false).map(sh => ex(sh, L + CRL - WX1)) }));
  G.boss = ex(ring(3.2, 2.75), .8); G.tube = ex(ring(2, 1.5), D); G.pinTube = ex(ring(1.45, 1), D); G.pinPost = ex(disc(1.45), D); G.locPin = ex(disc(1), 2.5);
  G.post = ex(disc(1.4), D); G.postPin = ex(disc(.9), 2.5); G.postTube = ex(ring(1.4, 1), D); G.pinBoss = ex(ring(1.9, 1), 1.5);
  { const base = -PI / 2, ro = 3.8, ri = 2.75, a = Math.asin(.6 / ro), b2 = Math.asin(.6 / ri), sh = new THREE.Shape(); sh.absarc(0, 0, ro, base + a, base + 2 * PI - a, false); sh.absarc(0, 0, ri, base + 2 * PI - b2, base + b2, true); G.collar = ex(sh, 2.4); }
  { const tab = new THREE.Shape(); tab.moveTo(-5, -2.5); tab.lineTo(0, -2.5); tab.lineTo(0, 2.5); tab.lineTo(-5, 2.5); tab.lineTo(-5, -2.5); hole(tab, -2.5, 0, 1.25); G.ear = ex(tab, 1.25); }
  G.screw = new THREE.CylinderGeometry(1.4, 1.4, 2 * H - .6, 12); G.screw.rotateX(PI / 2);
  G.head = new THREE.CylinderGeometry(2.5, 2.5, 1, 16); G.head.rotateX(PI / 2);
  return (ttKit = { G, mat, WX0, WX1, D });
}
function buildMotor(spec) {
  const g = new THREE.Group(); const T = xf(spec);
  const inner = new THREE.Group(); g.add(inner); inner.position.set(spec.x, 0, spec.z); inner.rotation.y = spec.rot || 0;
  const { Z, XA, XB, L, W, H, RC } = TT, { G, mat, WX0, WX1, D } = ttParts(), PI = Math.PI, hs = 36;
  if (spec.stand !== false) box(40, hs - W, 24, M.wood, 2, (hs - W) / 2, 0, inner);       /* stand: false for a motor bolted to a chassis */
  // the teardown's frame (x from the rounded end toward the motor, z along the gear axes), turned half a turn so the motor points to −x
  const mech = new THREE.Group(); mech.position.set(10 + XB, hs, 0); mech.rotation.z = PI; inner.add(mech);
  const put = (geom, m, x = 0, y = 0, z = 0, parent = mech) => { const me = new THREE.Mesh(geom, m); me.position.set(x, y, z); me.castShadow = m !== mat.shell; parent.add(me); return me; };
  const alongX = (geom, x0, m, parent = mech) => { const me = new THREE.Mesh(geom, m); me.rotation.y = PI / 2; me.position.x = x0; me.castShadow = m !== mat.shell; parent.add(me); return me; };
  const cylZ = (r, zA, zB, m, parent) => { const ge = new THREE.CylinderGeometry(r, r, zB - zA, 20); ge.rotateX(PI / 2); return put(ge, m, 0, 0, (zA + zB) / 2, parent); };
  const cylX = (r, xA, xB, m, parent) => { const ge = new THREE.CylinderGeometry(r, r, xB - xA, 20); ge.rotateZ(PI / 2); return put(ge, m, (xA + xB) / 2, 0, 0, parent); };
  // gear train
  const crown = new THREE.Group(); crown.position.x = XA; mech.add(crown);
  put(G.crownDisk, mat.c, 0, 0, -4.4, crown); for (let k = 0; k < Z.crown; k++) put(G.crownTooth, mat.c, 0, 0, 0, crown).rotation.z = k * 2 * PI / Z.crown;
  put(G.cp, mat.c, 0, 0, -2.6, crown); cylZ(2.2, -6.8, -4.4, mat.c, crown);
  const g36 = new THREE.Group(); g36.position.x = XB; mech.add(g36); put(G.g36, mat.g36, 0, 0, -1.2, g36); put(G.p16, mat.g36, 0, 0, .6, g36);
  const g28 = new THREE.Group(); g28.position.x = XA; mech.add(g28); put(G.g28, mat.g28, 0, 0, 3, g28); put(G.p14, mat.g28, 0, 0, 4.8, g28);
  const out = new THREE.Group(); out.position.x = XB; mech.add(out); put(G.out, mat.out, 0, 0, 5.6, out); put(G.shaft, mat.out, 0, 0, -17.9, out);
  cylZ(1, -H, H, mat.steel, mech).position.x = XA;
  // motor: can, end cap, bearing, shaft and pinion
  alongX(G.can, L, mat.can); alongX(G.cap, L + 25, mat.cap); cylX(3, L - 1.4, L, mat.can, mech); cylX(2.4, L + 27.2, L + 28.4, mat.brass, mech);
  cylX(1, 26.2, L - 1.4, mat.steel, mech);
  const pinG = new THREE.Group(); pinG.rotation.y = PI / 2; pinG.position.x = XA + RC - 2.3; mech.add(pinG); const pinion = put(G.pin, mat.m, 0, 0, 0, pinG);
  // case: two halves
  put(G.plateBot, mat.shell, 0, 0, -H); put(G.plateTop, mat.shell, 0, 0, D); put(G.wall, mat.shell, 0, 0, -D); put(G.wall, mat.shell, 0, 0, 0);
  [0, 1].forEach(i => { alongX(G.part[i], L - TT.WALL, mat.shell); G.cradle[i].a.forEach(q => alongX(q, L, mat.shell)); G.cradle[i].w.forEach(q => alongX(q, WX0, mat.shell)); G.cradle[i].b.forEach(q => alongX(q, WX1, mat.shell)); });
  put(G.boss, mat.shell, XB, 0, H); put(G.boss, mat.shell, XB, 0, -H - .8); put(G.ear, mat.shell, 0, 0, -1.25); put(G.ear, mat.shell);
  for (const sg of [1, -1]) {
    put(G.tube, mat.shell, 35.2, sg * 7.65, -D); put(G.tube, mat.shell, 35.2, sg * 7.65, 0); put(G.pinTube, mat.shell, 33.33, sg * 9.65, 0); put(G.pinPost, mat.shell, 33.33, sg * 9.65, -D);
    put(G.locPin, mat.shell, 33.33, sg * 9.65, 0); put(G.post, mat.shell, 2.74, sg * 8.41, -D); put(G.postPin, mat.shell, 2.74, sg * 8.41, 0); put(G.postTube, mat.shell, 2.74, sg * 8.41, 0);
    put(G.screw, mat.steel, 35.2, sg * 7.65, .2); put(G.head, mat.steel, 35.2, sg * 7.65, H + .5);
  }
  put(G.collar, mat.shell, XB, 0, -D); put(G.pinBoss, mat.shell, XA, 0, -D);
  mech.traverse(o => { if (o.material === mat.shell) o.renderOrder = 2; });
  // terminals, where the wires land
  for (const z of [-4.5, 4.5]) { box(4.4, 3.2, .5, M.gold, -45.4, hs + 4.6, z, inner); box(1.2, 1.2, .56, M.header, -46.4, hs + 4.6, z, inner).castShadow = false; }
  // wheel on the D shaft
  const wheel = new THREE.Group(); wheel.position.set(10, hs, 25.5); inner.add(wheel);
  const tyre = cyl(32.5, 26, new THREE.MeshStandardMaterial({ color: 0x1c1c1e, roughness: .9 }), 48, wheel); tyre.rotation.x = Math.PI / 2;
  const wt = wheelTexture();
  for (const zz of [13.05, -13.05]) {
    const face = new THREE.Mesh(new THREE.CircleGeometry(26, 48), new THREE.MeshStandardMaterial({ map: wt, roughness: .5 }));
    face.position.z = zz; if (zz < 0) face.rotation.y = Math.PI; wheel.add(face);
  }
  const hub = cyl(5.2, 2.4, new THREE.MeshStandardMaterial({ color: 0xf1c93a, roughness: .5 }), 24, wheel); hub.rotation.x = Math.PI / 2; hub.position.z = -14.1;
  for (let i = 0; i < 24; i++) { const a = i / 24 * Math.PI * 2; const tr = box(3.2, 1.0, 26.4, M.rubber, Math.cos(a) * 32.6, Math.sin(a) * 32.6, 0, wheel); tr.rotation.z = a; tr.castShadow = false; }
  // kinematics: each pair phased so a tooth meets a gap
  let thM = 0, out0 = null;
  const pose = () => {
    const thC = thM * Z.m / Z.crown + PI / Z.crown, th36 = 2 * PI + PI / Z.g36 - (thC - PI) * Z.cp / Z.g36, th28 = PI + PI / Z.g28 - th36 * Z.p16 / Z.g28, thO = 2 * PI + PI / Z.out - (th28 - PI) * Z.p14 / Z.out;
    pinion.rotation.z = thM; crown.rotation.z = thC; g36.rotation.z = th36; g28.rotation.z = th28; out.rotation.z = thO;
    if (out0 === null) out0 = thO; wheel.rotation.z = thO - out0;
  };
  pose();
  const sockets = {};
  for (const [n, z] of [['A', -4.5], ['B', 4.5]]) { const w = T.p(-47.2, hs + 5.5, z); sockets[n] = { x: w.x, y: w.y, z: w.z, dir: T.d(-.6, .8, 0).normalize() }; }
  return { group: g, wheel, sockets, spin: 0, axle: T.p(10, hs, 0), top: T.p(10, hs + 40, 25.5), turn(a) { thM -= a * TT.RATIO; pose(); } };
}
/* L293D, 16-pin DIP across the groove: pins 1–8 along row1 from column c0, pins 9–16 back along the other row.
   spec: { c0: column of pin 1 (the notch end), dir, row1 }. */
const L293_PINS = ['EN1', 'IN1', 'OUT1', 'GND1', 'GND2', 'OUT2', 'IN2', 'VCC2', 'EN2', 'IN3', 'OUT3', 'GND3', 'GND4', 'OUT4', 'IN4', 'VCC1'];
function buildL293D(spec) {
  // row1: the row of pins 1–8 ('e' or 'f'); dir: +1 if the pin numbers count up the columns, −1 if down.
  // Seen from above, a DIP's pins run anticlockwise from pin 1, so row1 and dir together fix which end the notch is at.
  const g = new THREE.Group(), c0 = spec.c0 || 3, d = spec.dir || 1, r1 = spec.row1 || 'e', r2 = r1 === 'e' ? 'f' : 'e', pins = {};
  L293_PINS.forEach((n, i) => { pins[n] = i < 8 ? r1 + (c0 + d * i) : r2 + (c0 + d * (15 - i)); });
  const x1 = colX(c0), x8 = colX(c0 + 7 * d), cx = (x1 + x8) / 2, cz = (rowZ('e') + rowZ('f')) / 2, len = Math.abs(x8 - x1) + 2.6, wid = 6.35, hgt = 3.3, y0 = BB.h + 1.1;
  const tex = canvasTex(512, 160, c => {
    c.fillStyle = '#1d1d1f'; c.fillRect(0, 0, 512, 160);
    c.fillStyle = '#d9d6cf'; c.font = `600 54px ${SANS}`; c.textAlign = 'center'; c.fillText('L293D', 256, 78);
    c.font = `400 28px ${SANS}`; c.fillStyle = '#9b988f'; c.fillText('ST  2416', 256, 124);
  });
  const sgn = Math.sign(x8 - x1) || 1;                          // +1 if the pin numbers run toward +x
  // moulded epoxy body: two halves meeting at the parting line, edges rounded by the bevel;
  // the upper half has the half-round notch cut right through it at the pin-1 end
  const bodyM = new THREE.MeshStandardMaterial({ color: 0x1d1d1f, roughness: .62 });
  const bv = .22, hLo = 1.35, hUp = hgt - hLo, nr = 1.05, hl = len / 2 - bv, hw = wid / 2 - bv;
  const half = (h, notched) => {
    const sh = new THREE.Shape();
    sh.moveTo(-hl, -hw); sh.lineTo(hl, -hw); sh.lineTo(hl, hw); sh.lineTo(-hl, hw);
    if (notched) { sh.lineTo(-hl, nr + bv); sh.absarc(-hl, 0, nr + bv, Math.PI / 2, -Math.PI / 2, true); }
    sh.lineTo(-hl, -hw);
    const geo = new THREE.ExtrudeGeometry(sh, { depth: h - 2 * bv, bevelEnabled: true, bevelThickness: bv, bevelSize: bv, bevelSegments: 3, curveSegments: 28 });
    geo.rotateX(-Math.PI / 2);                                  // extrusion now runs up +y
    if (sgn < 0) geo.rotateY(Math.PI);                          // notch end follows pin 1
    return geo;
  };
  const lo = new THREE.Mesh(half(hLo, false), bodyM); lo.position.set(cx, y0 + bv, cz); lo.castShadow = true; g.add(lo);
  const up = new THREE.Mesh(half(hUp, true), bodyM); up.position.set(cx, y0 + hLo + bv, cz); up.castShadow = true; g.add(up);
  const yTop = y0 + hgt;
  // marking, kept clear of the notch
  const top = new THREE.Mesh(new THREE.PlaneGeometry(len - 4.2, wid - 1.4), new THREE.MeshStandardMaterial({ map: tex, roughness: .62 }));
  top.rotation.x = -Math.PI / 2; if (sgn < 0) top.rotation.z = Math.PI; top.position.set(cx + sgn * 1.2, yTop + .01, cz); g.add(top);   // reads the right way from the pin-1 side
  // pin-1 dimple and the ejector mark at the far end: shallow pits with a rim
  const pit = (x, z, r, col) => {
    const rim = new THREE.Mesh(new THREE.RingGeometry(r, r + .12, 24), new THREE.MeshStandardMaterial({ color: 0x0f0f10, roughness: .9 }));
    rim.rotation.x = -Math.PI / 2; rim.position.set(x, yTop + .02, z); g.add(rim);
    const f = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshStandardMaterial({ color: col, roughness: .35 }));
    f.rotation.x = -Math.PI / 2; f.position.set(x, yTop + .015, z); g.add(f);
  };
  pit(x1 + sgn * .35, cz + Math.sign(rowZ(r1) - cz) * 1.75, .55, 0x4a4a50);
  pit(x8 + sgn * .6, cz, .75, 0x222225);
  // sixteen legs: a flat shoulder out of the parting line, a wide bent section, then the narrow tip into the hole
  const legM = M.tin, yp = y0 + hLo;
  for (const n of L293_PINS) {
    const h = holePos(pins[n]), side = Math.sign(h.z - cz), zo = h.z;
    const zi = cz + side * (wid / 2 - .2);
    box(.9, .25, Math.abs(zo - zi) + .12, legM, h.x, yp, (zi + zo) / 2 - side * .06, g).castShadow = false;   // shoulder
    const wy0 = BB.h + 1.0, wy1 = yp - .1;
    box(1.5, wy1 - wy0, .25, legM, h.x, (wy0 + wy1) / 2, zo, g).castShadow = false;                              // wide part
    box(1.0, .5, .25, legM, h.x, wy0 - .25, zo, g).castShadow = false;                                          // narrowing step
    box(.5, wy0 - .5 - (BB.h - .4), .25, legM, h.x, (wy0 - .5 + BB.h - .4) / 2, zo, g).castShadow = false;      // tip
  }
  return { group: g, pins, top: V(cx, y0 + hgt + 8, cz) };
}
/* TCRT5000 line-tracking module, free-standing at the origin: board flat, header at −x, the sensor pair under the +x end looking down */
function buildIR(spec) {
  spec = spec || {};
  const g = new THREE.Group(); g.position.set(spec.x || 0, spec.y || 0, spec.z || 0); g.rotation.y = spec.rot || 0;
  const Lb = 32, Wb = 14, T = 1.6, y0 = 9;                       // board sits y0 above the floor, as when mounted on standoffs
  const topTex = canvasTex(640, 280, c => {
    c.fillStyle = '#1b4f9c'; c.fillRect(0, 0, 640, 280);
    c.strokeStyle = 'rgba(255,255,255,.16)'; c.lineWidth = 3;
    for (const [x1, y1, x2, y2] of [[70, 60, 250, 60], [70, 110, 200, 110], [70, 160, 250, 160], [70, 210, 300, 210], [330, 90, 470, 90], [330, 190, 470, 190]]) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
    c.fillStyle = '#eef2f8'; c.font = `600 22px ${SANS}`; c.textAlign = 'left'; c.textBaseline = 'middle';
    ['VCC', 'GND', 'DO', 'AO'].forEach((t, i) => c.fillText(t, 62, 52 + i * 59));
    c.font = `600 20px ${SANS}`; c.textAlign = 'center'; c.fillText('TCRT5000', 470, 250);
    c.fillStyle = '#c9ccd2'; c.beginPath(); c.arc(590, 140, 34, 0, 7); c.fill();
  });
  const sideM = new THREE.MeshStandardMaterial({ color: 0x174a8c, roughness: .6 });
  const topM = new THREE.MeshStandardMaterial({ map: topTex, roughness: .5 });
  const botM = new THREE.MeshStandardMaterial({ color: 0x1b4f9c, roughness: .55 });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(Lb, T, Wb), [sideM, sideM, topM, botM, sideM, sideM]); pcb.position.set(0, y0 + T / 2, 0); pcb.castShadow = true; g.add(pcb);
  const yt = y0 + T;
  // mounting hole (a dark disc) near the sensor end
  const hole = new THREE.Mesh(new THREE.CircleGeometry(1.55, 24), new THREE.MeshStandardMaterial({ color: 0x0e0e10, roughness: .9 })); hole.rotation.x = -Math.PI / 2; hole.position.set(13.5, yt + .02, 0); g.add(hole);
  // trimmer: blue block with a brass cross-slot screw
  const trimM = new THREE.MeshStandardMaterial({ color: 0x2a63c8, roughness: .35 });
  box(6.6, 4.8, 6.6, trimM, 2.5, yt + 2.4, -1.6, g);
  const scr = cyl(1.9, .5, M.gold, 20, g); scr.position.set(2.5, yt + 5.0, -1.6);
  box(3.2, .12, .5, M.chip, 2.5, yt + 5.3, -1.6, g).castShadow = false; box(.5, .12, 3.2, M.chip, 2.5, yt + 5.3, -1.6, g).castShadow = false;
  // LM393 comparator, SO-8
  box(5, 1.5, 3.9, M.chip, -6, yt + .75, -2.2, g);
  for (let i = 0; i < 4; i++) for (const sz of [-1, 1]) box(.42, .2, 1.1, M.tin, -7.9 + i * 1.27, yt + .1, -2.2 + sz * 2.4, g).castShadow = false;
  // two indicator LEDs and a few passives
  const ledOn = new THREE.MeshStandardMaterial({ color: 0xff4a36, emissive: 0xff2a14, emissiveIntensity: .9, roughness: .4 });
  const ledSig = new THREE.MeshStandardMaterial({ color: 0x5cff7a, emissive: 0x24d84a, emissiveIntensity: .5, roughness: .4 });
  box(1.6, .7, .8, ledOn, -2, yt + .35, 4.6, g).castShadow = false; box(1.6, .7, .8, ledSig, 2.2, yt + .35, 4.6, g).castShadow = false;
  for (const [x, z, m] of [[-6.5, 4.6, M.smdRes], [-9.5, 2.2, M.smdRes], [6.5, 4.6, M.smdRes], [8.4, 1.2, M.smdCap], [-2.5, 1.6, M.smdCap]]) box(1.6, .55, .8, m, x, yt + .28, z, g).castShadow = false;
  // right-angle four-pin header at −x
  const P4 = ['VCC', 'GND', 'DO', 'AO'], sockets = {};
  box(2.5, 2.5, 4 * P, M.header, -Lb / 2 + 1.6, yt + 1.25, 0, g);
  P4.forEach((n, i) => {
    const z = (i - 1.5) * P;
    box(.64, 3.2, .64, M.gold, -Lb / 2 + 1.6, yt + 2.3, z, g).castShadow = false;
    box(7.2, .64, .64, M.gold, -Lb / 2 - 1.7, yt + 3.6, z, g).castShadow = false;
    sockets[n] = { x: (spec.x || 0) - Lb / 2 - 5.3, y: (spec.y || 0) + yt + 3.6, z: (spec.z || 0) + z, dir: V(-1, 0, 0) };
  });
  // TCRT5000 under the +x end: black holder, a pale-blue emitter and a black receiver, both looking down
  const hold = new THREE.MeshStandardMaterial({ color: 0x101012, roughness: .5 });
  box(5.8, 6.2, 10.2, hold, 10.2, y0 - 3.1, 0, g);
  box(.6, 1.2, 10.2, hold, 10.2, y0 - 6.7, 0, g).castShadow = false;                       // the wall between the two
  const emM = new THREE.MeshStandardMaterial({ color: 0x9fc4ee, roughness: .15, transparent: true, opacity: .85 });
  const rcM = new THREE.MeshStandardMaterial({ color: 0x08080a, roughness: .12 });
  for (const [z, m] of [[-2.6, emM], [2.6, rcM]]) {
    const b = cyl(1.9, 2.2, m, 24, g); b.position.set(10.2, y0 - 6.6, z);
    const d = new THREE.Mesh(new THREE.SphereGeometry(1.9, 24, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m); d.position.set(10.2, y0 - 7.7, z); g.add(d);
  }
  for (const z of [-3.9, -1.3, 1.3, 3.9]) { const l = box(.5, .5, .5, M.tin, 10.2, yt + .2, z, g); l.castShadow = false; }   // solder ends on top
  // optional floor card: white, with a black tape strip that slides under the sensor (card.position.z)
  let card = null;
  if (spec.card) {
    card = new THREE.Group(); g.add(card);
    const cw = box(46, .6, 70, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .9 }), 10.2, .3, 0, card); cw.castShadow = false;
    const tp = box(46, .12, 18, new THREE.MeshStandardMaterial({ color: 0x121214, roughness: .7 }), 10.2, .66, 22, card); tp.castShadow = false;
  }
  return { group: g, sockets, card, top: V(spec.x || 0, yt + 10, spec.z || 0), eye: V((spec.x || 0) + 10.2, y0 - 9, spec.z || 0) };
}
function buildBattery(spec) {
  const g = new THREE.Group(); const T = xf(spec);
  const inner = new THREE.Group(); g.add(inner); inner.position.set(spec.x, 0, spec.z); inner.rotation.y = spec.rot || 0;
  const bk = new THREE.MeshStandardMaterial({ color: 0x1a1a1c, roughness: .6 });
  box(77, 3, 41, bk, 0, 1.5, 0, inner);
  box(77, 14, 2, bk, 0, 7, -19.5, inner); box(77, 14, 2, bk, 0, 7, 19.5, inner); box(2, 14, 41, bk, -37.5, 7, 0, inner); box(2, 14, 41, bk, 37.5, 7, 0, inner);
  box(1.5, 14, 41, bk, 0, 7, 0, inner);
  const wrap = [new THREE.MeshStandardMaterial({ color: 0x2c6fd1, roughness: .35 }), new THREE.MeshStandardMaterial({ color: 0x2c6fd1, roughness: .35 })];
  for (let i = 0; i < 2; i++) {
    const cz = (i - .5) * 19.5;
    const c = cyl(9.25, 65, wrap[i], 32, inner); c.rotation.z = Math.PI / 2; c.position.set(0, 12, cz);
    const cap = cyl(4, 2, M.metal, 16, inner); cap.rotation.z = Math.PI / 2; cap.position.set(i ? 33.5 : -33.5, 12, cz);
  }
  const lab = canvasTex(512, 128, (c) => { c.fillStyle = '#2c6fd1'; c.fillRect(0, 0, 512, 128); c.fillStyle = '#eef3fb'; c.font = `700 52px ${SANS}`; c.fillText('18650  3.7V', 40, 82); }, 4);
  for (let i = 0; i < 2; i++) { const l = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), new THREE.MeshStandardMaterial({ map: lab, roughness: .4 })); l.rotation.x = -Math.PI / 2; l.position.set(0, 21.3, (i - .5) * 19.5); inner.add(l); }
  // slide switch on the end wall
  box(10, 6, 5, M.header, -33, 15, 0, inner);
  const knob = box(3.2, 3, 3, M.white, -34.5, 19, 0, inner);
  const sockets = {};
  for (const [n, z] of [['P', -4], ['N', 4]]) { const w = T.p(-38.5, 6, z); sockets[n] = { x: w.x, y: w.y, z: w.z, dir: T.d(-1, .25, 0).normalize() }; }
  return { group: g, sockets, knob, top: T.p(0, 30, 0) };
}

/* ---------- jumper wires ---------- */
const WIRE_COL = { cyan: 0x4fb8d6, red: 0xd8281f, black: 0x1c1c1c, blue: 0x2457d6, green: 0x1d9b45, yellow: 0xf1c21b, pink: 0xf25aa7, purple: 0x7e4cc4, orange: 0xf08a1c, brown: 0x6e3d1e, white: 0xeeeeee, grey: 0x8a8a8a };
function endpointOf(id, parts) {
  const m = /^P:(\w+)\.(\w+)$/.exec(id);
  if (m) { const p = parts[m[1]]; const s = p && p.sockets && p.sockets[m[2]]; if (s) return { p: V(s.x, s.y, s.z), dir: s.dir.clone(), key: 'P:' + m[1] + '.' + m[2], kind: 'sock' }; return null; }
  const h = holePos(id); if (!h) return null;
  return { p: V(h.x, h.y, h.z), dir: V(0, 1, 0), key: h.key, kind: h.kind };
}
/* explicit route: w.pts = [[x,y,z], …] in mm, first and last points are the two ends;
   w.ends = [kindA, kindB], each 'pin' (into a female header), 'sock' (onto a male pin), 'bare' (stripped end) or 'none' (plain cut, where another wire carries on) */
function routeEnd(p, q, kind) { const P0 = V(...p); return { p: P0, dir: V(...q).sub(P0).normalize(), key: '', kind: ['sock', 'bare', 'none'].includes(kind) ? kind : 'pin' }; }
function buildRouteWire(w) {
  const pts = w.pts, ends = w.ends || ['pin', 'pin'], n = pts.length;
  const A = routeEnd(pts[0], pts[1], ends[0]), B = routeEnd(pts[n - 1], pts[n - 2], ends[1]);
  const g = new THREE.Group(), HL = 14, color = WIRE_COL[w.color] || w.color;
  const wm = new THREE.MeshStandardMaterial({ color, roughness: .45, emissive: color, emissiveIntensity: 0 });
  const end = (E) => {
    const hg = new THREE.Group(); g.add(hg);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), E.dir);
    if (E.kind === 'none') return hg;
    if (E.kind === 'bare') { const cu = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 4, 8), new THREE.MeshStandardMaterial({ color: 0xc8823c, metalness: .9, roughness: .35 })); cu.position.copy(E.p).addScaledVector(E.dir, .5); cu.quaternion.copy(q); hg.add(cu); return hg; }
    const hb = new THREE.Mesh(new THREE.BoxGeometry(2.5, HL, 2.5), M.black); hb.castShadow = true; hb.position.copy(E.p).addScaledVector(E.dir, HL / 2); hb.quaternion.copy(q); hg.add(hb);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 2.2, 10), wm); neck.position.copy(E.p).addScaledVector(E.dir, HL + 1.1); neck.quaternion.copy(q); hg.add(neck);
    if (E.kind === 'pin') { const pin = new THREE.Mesh(new THREE.BoxGeometry(.64, 6, .64), M.gold); pin.position.copy(E.p).addScaledVector(E.dir, -2.5); pin.quaternion.copy(q); hg.add(pin); }
    return hg;
  };
  const hA = end(A), hB = end(B);
  const off = E => E.kind === 'none' ? 0 : E.kind === 'bare' ? 2.4 : HL + 2;
  const s0 = A.p.clone().addScaledVector(A.dir, off(A)), e0 = B.p.clone().addScaledVector(B.dir, off(B));
  /* drop route points that sit inside either housing */
  const mid = pts.slice(1, n - 1).map(q => V(...q)).filter(q => q.distanceTo(A.p) > off(A) + 3 && q.distanceTo(B.p) > off(B) + 3);
  const lead = Math.min(10, s0.distanceTo(e0) / 4);
  const ctrl = [s0, ...(A.kind === 'none' ? [] : [s0.clone().addScaledVector(A.dir, lead)]), ...mid, ...(B.kind === 'none' ? [] : [e0.clone().addScaledVector(B.dir, lead)]), e0];
  const curve = new THREE.CatmullRomCurve3(ctrl, false, 'centripetal');
  const tg = new THREE.TubeGeometry(curve, Math.max(48, ctrl.length * 16), w.r || .72, 8, false);
  const tube = new THREE.Mesh(tg, wm); tube.castShadow = true; g.add(tube);
  return { group: g, tube, hA, hB, mat: wm, curve, A, B, full: tg.index.count, color, mid: curve.getPoint(.5) };
}
function buildWire(w, parts) {
  if (w.pts) return buildRouteWire(w);
  const A = endpointOf(w.from, parts), B = endpointOf(w.to, parts);
  if (!A || !B) throw new Error('bad wire ' + w.from + ' ' + w.to);
  const g = new THREE.Group();
  const HL = 14;
  const color = WIRE_COL[w.color] || w.color;
  const wm = new THREE.MeshStandardMaterial({ color, roughness: .45, emissive: color, emissiveIntensity: 0 });
  const housing = (E) => {
    const hg = new THREE.Group(); g.add(hg);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), E.dir);
    const hb = new THREE.Mesh(new THREE.BoxGeometry(2.5, HL, 2.5), M.black); hb.castShadow = true;
    hb.position.copy(E.p).addScaledVector(E.dir, HL / 2 + (E.kind === 'sock' ? 0 : .05)); hb.quaternion.copy(q); hg.add(hb);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(.95, .95, 2.2, 10), wm); neck.position.copy(E.p).addScaledVector(E.dir, HL + 1.1); neck.quaternion.copy(q); hg.add(neck);
    if (E.kind === 'sock') { const pin = new THREE.Mesh(new THREE.BoxGeometry(.64, 4, .64), M.gold); pin.position.copy(E.p).addScaledVector(E.dir, -1); pin.quaternion.copy(q); hg.add(pin); }
    return hg;
  };
  const bareEnd = (E) => {
    // stripped copper going into a screw terminal or soldered to a tab
    const hg = new THREE.Group(); g.add(hg);
    const q = new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), E.dir);
    const cu = new THREE.Mesh(new THREE.CylinderGeometry(.42, .42, 4, 8), new THREE.MeshStandardMaterial({ color: 0xc8823c, metalness: .9, roughness: .35 }));
    cu.position.copy(E.p).addScaledVector(E.dir, .5); cu.quaternion.copy(q); hg.add(cu);
    return hg;
  };
  if (w.flat) {
    // a pre-bent jumper lying flat on the breadboard: two short legs into the holes, the wire along the surface
    const y = BB.h + .9, lin = (a, b) => new THREE.LineCurve3(a, b), cp = new THREE.CurvePath();
    // via: holes the wire bends over, so it runs along the rows and columns instead of cutting across
    const pts = [V(A.p.x, y, A.p.z)].concat((w.via || []).map(h => { const p = holePos(h); return V(p.x, y, p.z); }), [V(B.p.x, y, B.p.z)]);
    cp.add(lin(V(A.p.x, BB.h + .1, A.p.z), pts[0]));
    for (let i = 1; i < pts.length; i++) cp.add(lin(pts[i - 1], pts[i]));
    cp.add(lin(pts[pts.length - 1], V(B.p.x, BB.h + .1, B.p.z)));
    const tg = new THREE.TubeGeometry(cp, 48 + 24 * (w.via || []).length, .62, 8, false);
    const tube = new THREE.Mesh(tg, wm); tube.castShadow = true; g.add(tube);
    const hA = new THREE.Group(), hB = new THREE.Group(); g.add(hA); g.add(hB);
    for (const [E, h] of [[A, hA], [B, hB]]) { const leg = cyl(.3, 2.4, M.tin, 8, h); leg.position.set(E.p.x, BB.h - .4, E.p.z); }
    return { group: g, tube, hA, hB, mat: wm, curve: cp, A, B, full: tg.index.count, color, mid: cp.getPoint(.5) };
  }
  const bare = !!w.bare, HB = bare ? 2.4 : HL;
  const hA = bare ? bareEnd(A) : housing(A), hB = bare ? bareEnd(B) : housing(B);
  const s0 = A.p.clone().addScaledVector(A.dir, HB + (bare ? 0 : 2)), e0 = B.p.clone().addScaledVector(B.dir, HB + (bare ? 0 : 2));
  const dist = s0.distanceTo(e0);
  const k = Math.min(bare ? 34 : 70, Math.max(6, dist * .42)) + (w.lift || 0);
  const k1 = A.kind === 'sock' ? Math.min(k, 26) : k, k2 = B.kind === 'sock' ? Math.min(k, 26) : k;
  const curve = new THREE.CubicBezierCurve3(s0, s0.clone().addScaledVector(A.dir, k1).add(w.bend ? V(...w.bend) : V(0, 0, 0)), e0.clone().addScaledVector(B.dir, k2).add(w.bend ? V(...w.bend) : V(0, 0, 0)), e0);
  const seg = 72, rad = 8;
  const tg = new THREE.TubeGeometry(curve, seg, bare ? .62 : .72, rad, false);
  const tube = new THREE.Mesh(tg, wm); tube.castShadow = true; g.add(tube);
  return { group: g, tube, hA, hB, mat: wm, curve, A, B, full: tg.index.count, color, mid: curve.getPoint(.5) };
}
function setWireGrow(wo, f) {
  f = Math.max(0, Math.min(1, f));
  const per = 8 * 6;   // radial segments × 6 indices
  wo.tube.geometry.setDrawRange(0, Math.round(f * wo.full / per) * per);
  wo.hB.visible = f >= .999; wo.hA.visible = f > 0;
  wo.tube.visible = f > 0;
}

/* ---------- desk, obstacle, ruler, USB cable ---------- */
function buildDesk() {
  const g = new THREE.Group();
  const desk = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000), new THREE.MeshStandardMaterial({ color: 0xe7dfcf, roughness: .95 }));
  desk.rotation.x = -Math.PI / 2; desk.position.y = -1.6; desk.receiveShadow = true; g.add(desk);
  const mt = matTexture();
  const matM = new THREE.Mesh(new THREE.BoxGeometry(600, 1.4, 450), [M.rubber, M.rubber, new THREE.MeshStandardMaterial({ map: mt, roughness: .9 }), M.rubber, M.rubber, M.rubber]);
  matM.position.set(20, -.72, -40); matM.receiveShadow = true; g.add(matM);
  return g;
}
function buildObstacle() {
  const g = new THREE.Group();
  const card = new THREE.Mesh(new THREE.BoxGeometry(100, 72, 2), M.card); card.position.set(0, 36 + 6, 0); card.castShadow = true; card.receiveShadow = true; g.add(card);
  const ct = canvasTex(600, 450, (c) => { c.fillStyle = '#f6f4ef'; c.fillRect(0, 0, 600, 450); c.strokeStyle = '#c8452e'; c.lineWidth = 6; c.strokeRect(20, 20, 560, 410); c.fillStyle = '#8b877e'; c.font = `500 34px ${SANS}`; c.textAlign = 'center'; c.fillText('擋板 · 拖曳移動', 300, 210); c.font = `500 26px ${MONO}`; c.fillText('drag to move', 300, 256); }, 4);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(96, 68), new THREE.MeshStandardMaterial({ map: ct, roughness: .9 })); face.position.set(0, 42, 1.05); g.add(face);
  const base = box(116, 6, 22, M.wood, 0, 3, 0, g); void base;
  g.userData.pick = card;
  return g;
}
function buildRuler() {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1000, 16), new THREE.MeshStandardMaterial({ map: rulerTexture(), roughness: .6 }));
  m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI / 2; m.receiveShadow = true;
  return m;
}
function buildUSB() {
  const g = new THREE.Group();
  const X = uxb, Z = uzb, T = UNO.top;
  const plug = box(16, 6.2, 11.5, new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: .6 }), X(-12.8), T + 1.65, Z(41.5), g); void plug;
  box(6.6, 2.4, 8.2, M.metal, X(-3.6), T + 1.65, Z(41.5), g);
  const c = new THREE.CatmullRomCurve3([V(X(-20.5), T + 1.65, Z(41.5)), V(X(-45), 2.5, Z(45)), V(X(-80), 1.6, Z(70)), V(X(-110), 1.6, Z(140))]);
  const t = new THREE.Mesh(new THREE.TubeGeometry(c, 60, 2.0, 10, false), new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: .6 })); t.castShadow = true; g.add(t);
  return g;
}

/* ---------- orbit camera ---------- */
const orb = { target: V(-2, 6, 6), r: 340, th: 0, ph: 0.76, tTarget: null, tR: null, tTh: null, tPh: null };
function placeCamera() {
  const sp = Math.sin(orb.ph);
  camera.position.set(orb.target.x + orb.r * sp * Math.sin(orb.th), orb.target.y + orb.r * Math.cos(orb.ph), orb.target.z + orb.r * sp * Math.cos(orb.th));
  camera.lookAt(orb.target);
}
S.focus = function (t, r, th, ph) { orb.tTarget = t ? t.clone() : null; orb.tR = r || null; orb.tTh = th !== undefined && th !== null ? th : null; orb.tPh = ph || null; };
function easeOrbit(dt) {
  const k = 1 - Math.pow(.0025, dt);
  if (orb.tTarget) { orb.target.lerp(orb.tTarget, k); if (orb.target.distanceTo(orb.tTarget) < .05) orb.tTarget = null; }
  if (orb.tR) { orb.r += (orb.tR - orb.r) * k; if (Math.abs(orb.tR - orb.r) < .1) orb.tR = null; }
  if (orb.tTh !== null) { let d = orb.tTh - orb.th; d = Math.atan2(Math.sin(d), Math.cos(d)); orb.th += d * k; if (Math.abs(d) < .002) orb.tTh = null; }
  if (orb.tPh) { orb.ph += (orb.tPh - orb.ph) * k; if (Math.abs(orb.tPh - orb.ph) < .002) orb.tPh = null; }
}
function bindOrbit(el, hooks) {
  const pts = new Map(); let last = null, lastD = 0, dragHook = null;
  const stop = () => { orb.tTarget = orb.tR = orb.tPh = null; orb.tTh = null; };
  el.addEventListener('pointerdown', e => {
    el.setPointerCapture(e.pointerId); pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.size === 1 && hooks.down) { dragHook = hooks.down(e); if (dragHook) return; }
    stop(); last = { x: e.clientX, y: e.clientY, btn: e.button };
    if (pts.size === 2) { const [a, b] = [...pts.values()]; lastD = Math.hypot(a.x - b.x, a.y - b.y); }
  });
  el.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) { if (hooks.hover) hooks.hover(e); return; }
    const pp = pts.get(e.pointerId); pp.x = e.clientX; pp.y = e.clientY;
    if (dragHook) { hooks.drag(e); return; }
    if (pts.size === 2) {
      const [a, b] = [...pts.values()]; const d = Math.hypot(a.x - b.x, a.y - b.y);
      if (lastD) orb.r = Math.max(60, Math.min(900, orb.r * lastD / d)); lastD = d;
      const cx = (a.x + b.x) / 2, cy = (a.y + b.y) / 2;
      if (last && last.cx !== undefined) pan(cx - last.cx, cy - last.cy);
      last = { cx, cy }; return;
    }
    if (!last || last.x === undefined) { last = { x: e.clientX, y: e.clientY, btn: 0 }; return; }
    const dx = e.clientX - last.x, dy = e.clientY - last.y;
    if (last.btn === 2 || e.shiftKey) pan(dx, dy);
    else { orb.th -= dx * .0065; orb.ph = Math.max(.12, Math.min(1.5, orb.ph - dy * .0055)); }
    last.x = e.clientX; last.y = e.clientY;
  });
  const up = e => { pts.delete(e.pointerId); if (dragHook && hooks.up) hooks.up(e); dragHook = null; last = null; lastD = 0; };
  el.addEventListener('pointerup', up); el.addEventListener('pointercancel', up);
  el.addEventListener('contextmenu', e => e.preventDefault());
  el.addEventListener('wheel', e => { e.preventDefault(); stop(); orb.r = Math.max(60, Math.min(900, orb.r * Math.exp(e.deltaY * .0012))); }, { passive: false });
  function pan(dx, dy) {
    const s = orb.r * .0016;
    const right = V(Math.cos(orb.th), 0, -Math.sin(orb.th)), fwd = V(-Math.sin(orb.th), 0, -Math.cos(orb.th));
    orb.target.addScaledVector(right, -dx * s).addScaledVector(fwd, dy * s);
  }
}

/* ---------- init ---------- */
let kitReady = false;
function ensureKit() {
  if (kitReady) return; kitReady = true;
  mats();
  headerTex = headerTopTexture();
  glowTex = canvasTex(128, 128, (c) => { const r = c.createRadialGradient(64, 64, 0, 64, 64, 64); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(.25, 'rgba(255,255,255,.5)'); r.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = r; c.fillRect(0, 0, 128, 128); }, 1);
}
/* the soft studio environment the metal parts need; pass your renderer */
function envMap(r) {
  const pm = new THREE.PMREMGenerator(r);
  const env = new THREE.Scene();
  const eb = new THREE.Mesh(new THREE.BoxGeometry(10, 10, 10), new THREE.MeshBasicMaterial({ color: 0x9a968c, side: THREE.BackSide })); env.add(eb);
  const lp = (x, y, z, w, h, c) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); env.add(m); };
  lp(0, 4.9, 0, 6, 6, 0xffffff); lp(-4.9, 2, 1, 3, 4, 0xfff2dc); lp(4.9, 1, -1, 3, 3, 0xdfe8ff); lp(0, -4.9, 0, 10, 10, 0x6b655b);
  return pm.fromScene(env, .02).texture;
}
/* parts only, for a page that has its own renderer and scene: Scene3D.kit().build.mot({ … }) */
/* breadboard x-ray: see the metal clips through the plastic; bbHighlight(key) lights the clip of one hole's group */
S.bbXray = function (on) {
  const x = S.bb && S.bb.userData.xr; if (!x || x.on === !!on) return; x.on = !!on;
  if (!x.hiM.userData.lin) { x.hiM.userData.lin = true; x.hiM.color.convertSRGBToLinear(); x.hiM.emissive.convertSRGBToLinear(); }
  x.topM.transparent = !!on; x.topM.opacity = on ? .25 : 1; x.topM.depthWrite = !on; x.topM.needsUpdate = true;
  x.body.visible = !on;                   // the plastic block goes; the printed top stays as a faint sheet over the clips
  x.strips.visible = !!on;
  if (!on) S.bbHighlight(null);
};
S.bbHighlight = function (key) {
  const x = S.bb && S.bb.userData.xr; if (!x) return;
  x.strips.children.forEach(m => { m.material = m.userData.key === key ? x.hiM : x.stripM; });
};
S.ttCase = function (solid) {          // TT motors: opaque yellow case, or see-through to the gears
  const m = ttParts().mat.shell; m.transparent = !solid; m.opacity = solid ? 1 : .26; m.depthWrite = !!solid; m.needsUpdate = true;
};
S.kit = function () { ensureKit(); S.M = M; S.box = box; S.cyl = cyl; S.canvasTex = canvasTex; S.linearize = linearize; return S; };
S.envMap = envMap;
S.init = function (canvas, stage, opts) {
  opts = Object.assign({ desk: true, uno: true, breadboard: true, lab: true }, opts || {});
  stageEl = stage;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: false });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  scene = new THREE.Scene(); scene.background = new THREE.Color(0xebe4d6);
  scene.fog = new THREE.Fog(0xebe4d6, 900, 2200);
  camera = new THREE.PerspectiveCamera(30, 1, 2, 6000);
  kitReady = false; ensureKit();
  // environment for metals
  scene.environment = envMap(renderer);
  scene.add(new THREE.HemisphereLight(0xfffaf0, 0xb9ad98, .55));
  const sun = new THREE.DirectionalLight(0xffffff, 1.35); sun.position.set(-160, 420, 260); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); const sc = sun.shadow.camera; sc.left = -260; sc.right = 260; sc.top = 260; sc.bottom = -260; sc.near = 50; sc.far = 1200; sun.shadow.bias = -.0012; sun.shadow.normalBias = .5;
  scene.add(sun);
  root = new THREE.Group(); scene.add(root);
  if (opts.desk) root.add(buildDesk());
  if (opts.uno) { S.uno = buildUno(); root.add(S.uno); } else S.uno = new THREE.Group();
  if (opts.breadboard) { S.bb = buildBreadboard(); root.add(S.bb); }
  S.usb = buildUSB(); S.usb.visible = false; if (opts.uno) root.add(S.usb);
  S.ruler = buildRuler(); S.ruler.visible = false; if (opts.lab) root.add(S.ruler);
  S.obstacle = buildObstacle(); S.obstacle.visible = false; if (opts.lab) root.add(S.obstacle);
  S.root = root;
  S.partsGroup = new THREE.Group(); root.add(S.partsGroup);
  S.markers = new THREE.Group(); root.add(S.markers);
  S.pings = [];
  for (let i = 0; i < 6; i++) {
    const back = i >= 3;
    const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 6, 0, Math.PI * 2, 0, back ? .2 : .27), new THREE.MeshBasicMaterial({ color: back ? 0xc8452e : 0x2d6fd6, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
    m.visible = false; m.renderOrder = 4; root.add(m); S.pings.push(m);
  }
  linearize(scene);
  bindOrbit(canvas, S.hooks || {});
  S.resize(); placeCamera();
  S.scene = scene; S.renderer = renderer; S.camera = camera; S.M = M;
  S.box = box; S.cyl = cyl; S.canvasTex = canvasTex; S.linearize = linearize;
  return S;
};
S.resize = function () {
  const r = stageEl.getBoundingClientRect(); W = Math.max(1, r.width); H = Math.max(1, r.height);
  renderer.setSize(W, H, false); camera.aspect = W / H; camera.updateProjectionMatrix();
};
S.render = function (dt) { easeOrbit(dt); placeCamera(); renderer.render(scene, camera); };
S.project = function (v) { const p = v.clone().project(camera); return { x: (p.x + 1) / 2 * W, y: (1 - p.y) / 2 * H, vis: p.z < 1 && p.z > -1 }; };
S.ray = function (e) {
  const r = stageEl.getBoundingClientRect();
  const nd = new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  const rc = new THREE.Raycaster(); rc.setFromCamera(nd, camera); return rc;
};
S.orb = orb; S.V = V;
const lin = f => (...a) => { const o = f(...a); linearize(o.group); return o; };
S.build = { uno: () => ({ group: linearize(buildUno()) }), hc: lin(buildHC), buzzer: lin(buildBuzzer), led: lin(buildLED), res: lin(buildRes), servo: lin(buildServo), btn: lin(buildButton), ldr: lin(buildLDR), pot: lin(buildPot), drv: lin(buildL298N), l293: lin(buildL293D), mot: lin(buildMotor), bat: lin(buildBattery), wire: lin(buildWire), ir: lin(buildIR), bb: () => ({ group: linearize(buildBreadboard()) }) };
S.setWireGrow = setWireGrow;
S.marker = function (pos, color = 0xc8452e) {
  const m = new THREE.Mesh(new THREE.RingGeometry(1.25, 2.1, 28), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .95, depthTest: false }));
  m.rotation.x = -Math.PI / 2; m.position.copy(pos).add(V(0, .08, 0)); m.renderOrder = 5; S.markers.add(m); return m;
};
S.clearMarkers = function () { while (S.markers.children.length) { const m = S.markers.children.pop(); m.geometry.dispose(); m.material.dispose(); } };
return S;
})();
