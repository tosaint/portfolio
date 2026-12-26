/* UNO 自由組裝 · UNO Free Build (prototype)
   The student places parts on the breadboard, pulls jumper wires and writes a sketch.
   3D parts, the circuit and the interpreter all come from ../shared/arduino/.
   State is plain data (ST); the 3D scene is rebuilt from it by sync(). */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'uno-free-v1';
const MAX_PARTS = 60, MAX_WIRES = 80;

/* ---------- what can be placed ---------- */
const COLORS = ['red', 'black', 'yellow', 'green', 'blue', 'orange', 'purple', 'white'];
const CSS_COL = { red: '#d8281f', black: '#1c1c1c', yellow: '#f1c21b', green: '#1d9b45', blue: '#2457d6', orange: '#f08a1c', purple: '#7e4cc4', white: '#eeeeee' };
const LED_COLORS = ['red', 'green', 'yellow', 'blue', 'white'];
const OHMS = [220, 1000, 10000];
const ohmName = o => o >= 1000 ? o / 1000 + 'kΩ' : o + 'Ω';
/* two: the part has two legs, the student taps one hole for each. min/max = allowed distance between the holes, mm */
const TYPES = {
  led:    { name: 'LED', two: true, min: 2, max: 8, legs: ['長腳（＋）', '短腳（－）'], far: 'LED 的兩隻腳最多分開 3 格。' },
  res:    { name: '電阻', two: true, min: 5, max: 26, legs: ['第一隻腳', '第二隻腳'], far: '電阻的兩隻腳要分開 2 到 10 格。' },
  buzzer: { name: '有源蜂鳴器', two: true, min: 7, max: 8.2, legs: ['長腳（＋）', '短腳（－）'], far: '蜂鳴器兩腳相距 7.6 mm：同一欄跨過中間的溝（e 和 f），或同一排隔 3 格。' },
  pbuz:   { name: '無源蜂鳴器', two: true, min: 7, max: 8.2, legs: ['第一隻腳', '第二隻腳'], far: '蜂鳴器兩腳相距 7.6 mm：同一欄跨過中間的溝（e 和 f），或同一排隔 3 格。' },
  ldr:    { name: '光敏電阻', two: true, min: 2, max: 8, legs: ['第一隻腳', '第二隻腳'], far: '光敏電阻的兩隻腳最多分開 3 格。' },
  btn:    { name: '按鈕', tip: '點溝旁邊的孔，按鈕會跨在溝上（e、f 兩排）。' },
  pot:    { name: '可變電阻', tip: '點中間腳（訊號）要插的孔；左右兩腳各隔一格。' },
  hc:     { name: '超音波 HC-SR04', tip: '點一個孔，四隻腳會插在同一排相鄰的四個孔。' },
  /* desk: the part stands on the desk beside the boards and is wired through its own sockets */
  servo:  { name: '伺服 SG90', desk: true, max: 2, socks: ['SIG', 'VCC', 'GND'] },
  drv:    { name: 'L298N 驅動板', desk: true, max: 1, socks: ['OUT1', 'OUT2', 'OUT3', 'OUT4', 'V12', 'GND', 'V5', 'ENA', 'IN1', 'IN2', 'IN3', 'IN4', 'ENB'] },
  mot:    { name: 'TT 馬達', desk: true, max: 2, socks: ['A', 'B'] },
  bat:    { name: '電池盒', desk: true, max: 1, socks: ['P', 'N'] },
  ir:     { name: '循線感測器', desk: true, max: 1, socks: ['VCC', 'GND', 'DO', 'AO'], norot: true },
};
const SOCK_ZH = { servo: { SIG: '訊號（橘）', VCC: '5V（紅）', GND: 'GND（咖啡）' }, drv: { V12: '+12V', V5: '5V' }, mot: { A: '接點 A', B: '接點 B' }, bat: { P: '＋（紅）', N: '－（黑）' } };
const SOCK_TAG = { servo: { SIG: '訊號', VCC: '5V', GND: 'G' }, drv: { V12: '12V', V5: '5V', GND: 'G' }, bat: { P: '＋', N: '－' }, ir: { GND: 'G' } };
/* screw terminals and solder tabs take stripped wire, and a screw terminal can hold two wires */
const isBare = h => /^P:\w+\.(OUT\d|V12|GND|V5|A|B|P|N)$/.test(h) && ['drv', 'mot', 'bat'].includes(sockType(h));
const sockCap = h => /\.(OUT\d|V12|GND|V5)$/.test(h) && sockType(h) === 'drv' ? 2 : 1;
const TOOL_ORDER = ['hand', 'wire', '|', 'led', 'res', 'buzzer', 'pbuz', 'btn', 'pot', 'ldr', 'hc', '|', 'servo', 'drv', 'mot', 'bat', 'ir'];
const TOOL_NAME = { hand: '✋ 選取', wire: '╱ 導線' };

/* ---------- boards ----------
   uno: the UNO R4 WiFi beside the breadboard, wired through its headers.
   pico: a Raspberry Pi Pico pushed into the breadboard, USB toward column 1; its legs sit in rows c and h of columns 1–20,
   so each pin is reached through the same column's a, b (or i, j). Row c carries pins 1–20, row h pins 40–21. */
const BOARDS = { uno: 'Arduino UNO R4 WiFi', pico: 'Raspberry Pi Pico', esp32: 'ESP32-DevKitC' };
const PICO = {
  top: ['GP0', 'GP1', 'GND', 'GP2', 'GP3', 'GP4', 'GP5', 'GND', 'GP6', 'GP7', 'GP8', 'GP9', 'GND', 'GP10', 'GP11', 'GP12', 'GP13', 'GND', 'GP14', 'GP15'],
  bot: ['VBUS', 'VSYS', 'GND', '3V3_EN', '3V3', 'ADC_VREF', 'GP28', 'GND', 'GP27', 'GP26', 'RUN', 'GP22', 'GND', 'GP21', 'GP20', 'GP19', 'GP18', 'GND', 'GP17', 'GP16'],
};
const isPico = () => ST.board === 'pico';
const isEsp = () => ST.board === 'esp32';
/* esp32: an ESP32-DevKitC V4 with female headers, lying where the UNO lies and wired from above like it.
   (Its rows are 25.4 mm apart: on one breadboard it would leave holes free on one side only.)
   Header order from Espressif's user guide; pin 1 of each header is at the antenna end. */
const ESP = {
  J2: ['3V3', 'EN', 'VP', 'VN', 'IO34', 'IO35', 'IO32', 'IO33', 'IO25', 'IO26', 'IO27', 'IO14', 'IO12', 'GND.1', 'IO13', 'D2', 'D3', 'CMD', '5V'],
  J3: ['GND.2', 'IO23', 'IO22', 'TX', 'RX', 'IO21', 'GND.3', 'IO19', 'IO18', 'IO5', 'IO17', 'IO16', 'IO4', 'IO0', 'IO2', 'IO15', 'D1', 'D0', 'CLK'],
  cx: -45, L: 52, W: 27.94, row: 12.7,
};
const UNO_HOLES = ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'GND.1', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', '3V3', '5V', 'GND.2', 'GND.3', 'VIN'];
const boardHoles = b => b === 'uno' ? UNO_HOLES : b === 'esp32' ? ESP.J2.concat(ESP.J3) : [];
const gpKey = n => n <= 19 ? Circuit.pinKey(n) : 'U:D' + n;
/* the net an ESP32 header pin belongs to; the flash pins and EN get a net of their own, so they connect to nothing */
function espKey(name) {
  if (/^GND/.test(name)) return 'U:GND'; if (name === '5V' || name === '3V3') return 'U:' + name;
  const m = /^IO(\d+)$/.exec(name); if (m) return gpKey(+m[1]);
  const alias = { VP: 36, VN: 39, TX: 1, RX: 3 }[name];
  return alias !== undefined ? gpKey(alias) : 'X:' + name;
}
const bbHole = h => /^([a-j])(\d+)$/.exec(h);
/* the Pico pin a breadboard hole is joined to, or null */
function picoPinAt(h) { const m = bbHole(h); if (!m || +m[2] > 20) return null; return ('abcde'.includes(m[1]) ? PICO.top : PICO.bot)[+m[2] - 1]; }
/* holes the Pico's legs fill or its board covers */
const coveredBy = (board, h) => { if (board !== 'pico') return false; const m = bbHole(h); return !!m && +m[2] <= 20 && 'cdefgh'.includes(m[1]); };
/* the net a Pico pin belongs to in the circuit model; null for pins the model does not drive (RUN, 3V3_EN, ADC_VREF) */
function picoKey(name) {
  if (name === 'GND') return 'U:GND'; if (name === 'VBUS' || name === 'VSYS') return 'U:5V'; if (name === '3V3') return 'U:3V3';
  const m = /^GP(\d+)$/.exec(name); return m ? gpKey(+m[1]) : null;
}

/* holes each part occupies: { pinName: holeId } (pin names are the ones circuit.js expects) */
function pinsOf(p) {
  switch (p.type) {
    case 'led': return { A: p.a, K: p.k };
    case 'res': case 'ldr': return { 1: p.a, 2: p.b };
    case 'buzzer': case 'pbuz': return { '+': p.a, '-': p.b };
    case 'btn': return { A1: 'e' + p.col, A2: 'f' + p.col, B1: 'e' + (p.col - 2), B2: 'f' + (p.col - 2) };
    case 'pot': return { A: p.row + (p.col + 2), W: p.row + p.col, B: p.row + (p.col - 2) };
    case 'hc': { const n = p.face < 0 ? ['GND', 'Echo', 'Trig', 'VCC'] : ['VCC', 'Trig', 'Echo', 'GND']; const o = {}; n.forEach((k, i) => o[k] = p.row + (p.col - i)); return o; }
  }
  const o = {}; for (const n of TYPES[p.type].socks || []) o[n] = 'P:' + p.id + '.' + n;
  return o;
}
const PIN_ZH = { A: '長腳＋', K: '短腳－', '+': '長腳＋', '-': '短腳－', 1: '腳 1', 2: '腳 2', A1: '左上', A2: '左下', B1: '右上', B2: '右下', W: '中間', VCC: 'VCC', Trig: 'Trig', Echo: 'Echo', GND: 'GND' };
function pinLabel(p, n) { if (p.type === 'pot') return { A: '一側', W: '中間', B: '另一側' }[n]; return PIN_ZH[n] || n; }
function sockType(h) { const m = /^P:(\w+)\./.exec(h); const p = m && ST.parts.find(x => x.id === m[1]); return p ? p.type : null; }

/* ---------- state ---------- */
const BLINK = `void setup() {
  pinMode(7, OUTPUT);
}

void loop() {
  digitalWrite(7, HIGH);
  delay(500);
  digitalWrite(7, LOW);
  delay(500);
}
`;
let ST = { board: 'uno', n: 1, parts: [], wires: [], code: BLINK };
const T = { tool: 'hand', pend: null, sel: null, wireColor: null, ledColor: 'red', ohm: 220 };
const undoStack = [];
const snap = () => JSON.stringify(ST);
/* withCode: the step being undone also replaced the sketch (an example, a link). Ordinary wiring steps leave the sketch
   alone when undone, so undoing a wire never throws away code typed since. */
function pushUndo(withCode) { undoStack.push({ s: snap(), code: !!withCode }); if (undoStack.length > 60) undoStack.shift(); }
function save() { try { localStorage.setItem(KEY, snap()); } catch (e) {} }
function valid(o) { return o && Array.isArray(o.parts) && Array.isArray(o.wires) && typeof o.code === 'string'; }
function clean(o) {
  // keep only items whose holes exist, so a hand-edited link cannot break the page
  const ok = h => typeof h === 'string' && (/^U:[\w.]+$/.test(h) ? UNO_HOLES.concat(ESP.J2, ESP.J3).includes(h.slice(2)) : !!holePos(h));
  const num = v => typeof v === 'number' && isFinite(v);
  const board = BOARDS[o.board] ? o.board : 'uno';
  const seen = {};
  const ids = new Set(), fresh = id => typeof id === 'string' && /^\w+$/.test(id) && !ids.has(id) && !!ids.add(id);
  const parts = o.parts.filter(p => {
    if (!p || !TYPES[p.type] || !fresh(p.id)) return false;
    const ty = TYPES[p.type];
    if (ty.desk) { if (!num(p.x) || !num(p.z) || !deskFree(p.x, p.z, board)) return false; seen[p.type] = (seen[p.type] || 0) + 1; return seen[p.type] <= ty.max; }
    const hs = Object.values(pinsOf(p)); if (!hs.every(ok) || hs.some(h => h.startsWith('U:'))) return false;
    if (ty.two) { const d = dist(hs[0], hs[1]); if (d < ty.min || d > ty.max) return false; }
    return true;
  }).slice(0, MAX_PARTS);
  const okEnd = h => { if (ok(h)) return true; const m = /^P:(\w+)\.(\w+)$/.exec(String(h)); const q = m && parts.find(x => x.id === m[1]); return !!(q && (TYPES[q.type].socks || []).includes(m[2])); };
  const wires = o.wires.filter(w => w && fresh(w.id) && okEnd(w.from) && okEnd(w.to) && w.from !== w.to).slice(0, MAX_WIRES)
    .map(w => ({ id: w.id, from: w.from, to: w.to, color: COLORS.includes(w.color) ? w.color : 'green' }));
  parts.forEach(p => { if (p.type === 'led' && !LED_COLORS.includes(p.color)) p.color = 'red'; if (p.type === 'res') p.ohm = OHMS.includes(p.ohm) ? p.ohm : 220; if (p.type === 'hc') p.face = p.face < 0 ? -1 : 1; if (TYPES[p.type].desk) p.rot = ((p.rot | 0) % 4 + 4) % 4; });
  const bad = h => coveredBy(board, h) || h.startsWith('U:') && !boardHoles(board).includes(h.slice(2));
  // one leg per hole, as when building by hand; whatever comes second is dropped
  const used = new Set(), take = hs => { const h2 = hs.filter(h => !h.startsWith('P:')); if (h2.some(h => bad(h) || used.has(h))) return false; h2.forEach(h => used.add(h)); return true; };
  const parts2 = parts.filter(p => TYPES[p.type].desk || take(Object.values(pinsOf(p))));
  const wires2 = wires.filter(w => take([w.from, w.to]));
  // new ids must never repeat one already in use, whatever n the data claims
  let n = Math.max(1, o.n | 0); for (const id of ids) { const m = /(\d+)$/.exec(id); if (m) n = Math.max(n, +m[1] + 1); }
  return { board, n, parts: parts2, wires: wires2, code: o.code.slice(0, 20000) };
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

/* ---------- scene ---------- */
const hooks = {
  down(e) {
    if (T.tool !== 'hand') return false;
    const id = hitItem(e); const p = id && ST.parts.find(x => x.id === id);
    if (!p) return false;
    if (id === T.sel) return startMove(p, e);        // the selected part: drag it to move
    if (p.type === 'btn') { pressBtn(id, true); held3d = id; return true; }   // pressing a button part holds it down
    return false;
  },
  drag(e) { if (MV) dragMove(e); },
  up() { if (held3d) { pressBtn(held3d, false); held3d = null; } if (MV) endMove(); },
};
let held3d = null, MV = null;
Scene3D.hooks = hooks;
const stage = $('#stage'), cv = $('#cv');
const S = Scene3D.init(cv, stage, { desk: true, uno: true, breadboard: true, lab: false });
const V = S.V;
S.usb.visible = true;
const built = new Map();     // id → { sig, obj, kind }

/* Raspberry Pi Pico on the breadboard. A plain model from the published dimensions (51 × 21 mm, 40 pins at 2.54 mm,
   rows 17.78 mm apart), not yet checked against a real board. */
function buildPico() {
  const g = new THREE.Group(), M = S.M, L = 51, Wd = 21, cx = (colX(1) + colX(20)) / 2, y = BB.h + 2.5;
  for (const r of ['c', 'h']) { S.box(50.8, 2.5, 2.54, M.header, cx, BB.h + 1.25, rowZ(r), g); }
  const k = 20, tex = S.canvasTex(L * k, Wd * k, c => {
    c.fillStyle = '#0d7a3e'; c.fillRect(0, 0, L * k, Wd * k);
    const X = x => (x - (cx - L / 2)) * k;
    for (let i = 1; i <= 20; i++) for (const top of [true, false]) {
      const px = X(colX(i)), py = top ? 0 : Wd * k;
      c.fillStyle = '#d7b35a'; c.fillRect(px - .85 * k, top ? 0 : py - 2.1 * k, 1.7 * k, 2.1 * k);
      c.fillStyle = '#17120a'; c.beginPath(); c.arc(px, top ? 1.3 * k : py - 1.3 * k, .5 * k, 0, 7); c.fill();
    }
    c.fillStyle = '#0a0a0a'; for (const [mx, mz] of [[2, 4.8], [2, 16.2], [49, 4.8], [49, 16.2]]) { c.beginPath(); c.arc(mx * k, mz * k, 1.05 * k, 0, 7); c.fill(); }
    c.fillStyle = '#eef3ea'; c.font = `600 ${1.5 * k}px "IBM Plex Mono", monospace`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('Raspberry Pi Pico', 17 * k, 15.6 * k);
    c.font = `500 ${1.05 * k}px "IBM Plex Mono", monospace`; c.fillText('BOOTSEL', 37.6 * k, 4.2 * k); c.fillText('LED', 45.6 * k, 6.4 * k); c.fillText('1', X(colX(1)) - 0 * k, 3.4 * k); c.fillText('USB', 47 * k, 15.4 * k);
  }, 8);
  const side = new THREE.MeshStandardMaterial({ color: 0x0b5c30, roughness: .6 });
  const pcb = new THREE.Mesh(new THREE.BoxGeometry(L, 1, Wd), [side, side, new THREE.MeshStandardMaterial({ map: tex, roughness: .55 }), side, side, side]);
  pcb.position.set(cx, y + .5, 0); pcb.castShadow = true; pcb.receiveShadow = true; g.add(pcb);
  const x0 = cx - L / 2;                                      // the far end; USB is at x0 + L, toward column 1
  S.box(7, .9, 7, M.chip, x0 + 24, y + 1.45, 0, g);           // RP2040
  S.box(5, .8, 4, M.chip, x0 + 34.5, y + 1.4, 3.2, g);        // flash
  S.box(3, .7, 3, M.chip, x0 + 13, y + 1.35, -2.5, g);        // regulator
  S.box(4.4, 1.6, 3.4, M.white, x0 + 37.6, y + 1.8, -1.4, g); S.cyl(.9, .5, M.chip, 14, g).position.set(x0 + 37.6, y + 2.8, -1.4);     // BOOTSEL
  for (const [x, z] of [[18, 5], [30, -5.5], [20, -5], [29, 6]]) S.box(1.6, .6, .8, M.smdCap, x0 + x, y + 1.3, z, g).castShadow = false;
  const led = new THREE.MeshStandardMaterial({ color: 0x1d9a3a, emissive: 0x37ff6a, emissiveIntensity: 0 });
  S.box(1.6, .7, .9, led, x0 + 45.6, y + 1.35, -4.6, g).castShadow = false;
  S.box(5.6, 2.6, 7.6, M.metal, x0 + L - 1.6, y + 2.3, 0, g);                                        // micro-USB socket
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: .6 });
  S.box(6, 1.9, 6.8, M.metal, x0 + L + 2.2, y + 2.3, 0, g); S.box(14, 6, 10.5, dark, x0 + L + 12, y + 2.3, 0, g);     // plug
  const cv3 = new THREE.CatmullRomCurve3([V(x0 + L + 19, y + 2.3, 0), V(x0 + L + 45, 4, 6), V(x0 + L + 85, 1.8, 40), V(x0 + L + 110, 1.8, 120)]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cv3, 60, 1.8, 10, false), dark); cable.castShadow = true; g.add(cable);
  S.linearize(g);
  return { group: g, led };
}
const pico = buildPico(); pico.group.visible = false; S.root.add(pico.group);
/* ESP32-DevKitC V4 with female headers. A plain model: header positions follow the 2.54 mm grid and the 25.4 mm row spacing,
   the rest (board length, parts on it) is drawn from memory and not checked against a real board. */
function buildEsp() {
  const g = new THREE.Group(), M = S.M, y = UNO.y0, t = UNO.t, top = y + t, cx = ESP.cx, L = ESP.L, x0 = cx - L / 2 + 1.5;
  const black = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: .6 });
  const pcb = S.box(L, t, ESP.W, black, x0 + L / 2 - 1.5, y + t / 2, 0, g); pcb.receiveShadow = true;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) S.cyl(1.6, y, M.metal, 12, g).position.set(cx + sx * (L / 2 - 3.5) , y / 2, sz * 9);        // feet
  const hTex = S.canvasTex(19 * 24, 24, c => { c.fillStyle = '#141416'; c.fillRect(0, 0, 19 * 24, 24); c.fillStyle = '#050505'; for (let i = 0; i < 19; i++) c.fillRect(i * 24 + 7, 7, 10, 10); c.strokeStyle = '#3a3a3e'; c.lineWidth = 1; for (let i = 1; i < 19; i++) { c.beginPath(); c.moveTo(i * 24, 0); c.lineTo(i * 24, 24); c.stroke(); } }, 8);
  const hTop = new THREE.MeshStandardMaterial({ map: hTex, roughness: .7 });
  for (const z of [-ESP.row, ESP.row]) { const h = new THREE.Mesh(new THREE.BoxGeometry(19 * 2.54, 8.5, 2.54), [M.header, M.header, hTop, M.header, M.header, M.header]); h.position.set(cx, top + 4.25, z); h.castShadow = true; g.add(h); }
  // module at the antenna end (+x): shield can, then the bare antenna strip
  const mx = cx + L / 2 - 14;
  S.box(25.5, .8, 18, new THREE.MeshStandardMaterial({ color: 0x101114, roughness: .55 }), mx, top + .4, 0, g);
  S.box(17.6, 2.6, 15.8, M.metal, mx - 3.4, top + 2.1, 0, g);
  const ant = S.canvasTex(140, 360, c => { c.fillStyle = '#101114'; c.fillRect(0, 0, 140, 360); c.strokeStyle = '#c9a440'; c.lineWidth = 9; c.beginPath(); c.moveTo(20, 340); for (let i = 0; i < 6; i++) { c.lineTo(20, 290 - i * 50); c.lineTo(110, 290 - i * 50); c.lineTo(110, 265 - i * 50); c.lineTo(20, 265 - i * 50); } c.stroke(); }, 4);
  const am = new THREE.Mesh(new THREE.PlaneGeometry(6.2, 17), new THREE.MeshStandardMaterial({ map: ant, roughness: .5 })); am.rotation.x = -Math.PI / 2; am.position.set(mx + 9.2, top + .82, 0); g.add(am);
  // USB end (−x): socket, EN and BOOT buttons, USB-serial chip, regulator, power LED
  const ux = cx - L / 2 + 1.5;
  S.box(5.6, 2.6, 7.6, M.metal, ux + 1.6, top + 1.3, 0, g);
  for (const z of [-8, 8]) { S.box(4, 1.6, 3, M.metal, ux + 3.4, top + .8, z, g); S.cyl(.8, .6, M.chip, 12, g).position.set(ux + 3.4, top + 1.9, z); }
  S.box(5, .9, 5, M.chip, ux + 13, top + .45, 2.5, g); S.box(6.5, 1.6, 3.5, M.chip, ux + 12, top + .8, -5, g);
  for (const [x, z] of [[19, -3], [19, 4], [8, 5.5], [22, 0]]) S.box(1.6, .6, .8, M.smdCap, ux + x, top + .3, z, g).castShadow = false;
  const led = new THREE.MeshStandardMaterial({ color: 0xc8281e, emissive: 0xff3b25, emissiveIntensity: 2.5 });
  S.box(1.6, .7, .9, led, ux + 8, top + .35, -6, g).castShadow = false;
  const dark = new THREE.MeshStandardMaterial({ color: 0x3a3b3f, roughness: .6 });
  S.box(6, 1.9, 6.8, M.metal, ux - 2.2, top + 1.3, 0, g); S.box(14, 6, 10.5, dark, ux - 12, top + 1.3, 0, g);
  const cv3 = new THREE.CatmullRomCurve3([V(ux - 19, top + 1.3, 0), V(ux - 45, 2.5, 4), V(ux - 80, 1.8, 30), V(ux - 105, 1.8, 110)]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(cv3, 60, 1.8, 10, false), dark); cable.castShadow = true; g.add(cable);
  S.linearize(g);
  return { group: g };
}
const esp = buildEsp(); esp.group.visible = false; S.root.add(esp.group);
function applyBoard() {
  const b = ST.board;
  S.uno.visible = b === 'uno'; S.usb.visible = b === 'uno'; pico.group.visible = b === 'pico'; esp.group.visible = b === 'esp32';
  boardPins(); buildHoles();
  const sel = $('#board'); if (sel) sel.value = b;
  const ub = document.querySelector('#views [data-area="uno"]'); if (ub) { ub.hidden = b === 'pico'; ub.textContent = b === 'esp32' ? 'ESP32' : 'UNO'; }
}

/* every hole a leg or a wire end can go into */
const HOLES = [];
const UNO_PINS0 = Object.assign({}, UNO_PINS);
/* the shared library looks header pins up in UNO_PINS (board mm from the UNO's corner); with the ESP32 on the desk
   that table holds the ESP32's sockets instead, so wires and hole positions come out of the same library code */
function boardPins() {
  for (const k of Object.keys(UNO_PINS)) delete UNO_PINS[k];
  if (!isEsp()) return void Object.assign(UNO_PINS, UNO_PINS0);
  for (const [names, z] of [[ESP.J2, -ESP.row], [ESP.J3, ESP.row]]) names.forEach((n, i) => { UNO_PINS[n] = [ESP.cx + 22.86 - i * 2.54 - UNO.x0, UNO.d / 2 - z]; });
}
function buildHoles() {
  HOLES.length = 0;
  const add = (id, set) => { const h = holePos(id); HOLES.push({ id, v: V(h.x, h.y, h.z), set }); };
  for (let c = 1; c <= 30; c++) for (const r of 'abcdefghij') add(r + c, 'bb');
  for (const k of ['T+', 'T-', 'B+', 'B-']) for (let c = 1; c <= 30; c++) if (c % 6) add(k + c, 'rail');
  for (const n of boardHoles(ST.board)) add('U:' + n, 'uno');
}
const sockOf = id => { const m = /^P:(\w+)\.(\w+)$/.exec(id); const b = m && built.get(m[1]); return b && b.obj.sockets ? b.obj.sockets[m[2]] : null; };
const holeV = id => { if (id.startsWith('P:')) { const k = sockOf(id); return k ? V(k.x, k.y, k.z) : V(0, 0, 0); } const h = holePos(id); return V(h.x, h.y, h.z); };
const sockName = (type, n) => (SOCK_ZH[type] && SOCK_ZH[type][n]) || n;
const fullName = id => {
  if (id.startsWith('P:')) { const t = sockType(id); return t ? TYPES[t].name + ' ' + sockName(t, id.split('.')[1]) : id; }
  const h = holePos(id); if (h.kind === 'uno') return isEsp() ? 'ESP32 ' + id.slice(2).replace(/\.\d$/, '') : 'UNO ' + holeName(id);
  const pin = isPico() && picoPinAt(id); return pin ? `${holeName(id)}（Pico ${pin}）` : holeName(id);
};
function sockHoles() {
  const out = [];
  for (const p of ST.parts) if (TYPES[p.type].desk) for (const n of TYPES[p.type].socks) { const id = 'P:' + p.id + '.' + n; if (sockOf(id)) out.push({ id, v: holeV(id), set: 'sock' }); }
  return out;
}
const ALLSETS = ['bb', 'rail', 'uno', 'sock'];

function nearestHole(e, sets, usedOnly) {
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bd = e.pointerType === 'touch' ? 30 : 20;
  for (const h of sets.includes('sock') ? HOLES.concat(sockHoles()) : HOLES) {
    if (!sets.includes(h.set) || usedOnly && !occupant(h.id)) continue;
    if (isPico() && coveredBy('pico', h.id)) continue;
    const p = S.project(h.v); if (!p.vis) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = h; }
  }
  return best ? best.id : null;
}
function occupant(hole, skip) {
  if (!hole.startsWith('P:')) for (const p of ST.parts) if (p.id !== skip && !TYPES[p.type].desk && Object.values(pinsOf(p)).includes(hole)) return p.id;
  for (const w of ST.wires) if (w.from === hole || w.to === hole) return w.id;
  return null;
}
/* a hole a new leg cannot go into: under the Pico, or already holding a leg */
const blocked = (h, skip) => coveredBy(ST.board, h) || !!occupant(h, skip);
/* can one more wire end go in here? */
function isFull(hole) {
  if (!hole.startsWith('P:')) return !!occupant(hole);
  return ST.wires.filter(w => w.from === hole || w.to === hole).length >= sockCap(hole);
}
function hitItem(e) {
  const hits = S.ray(e).intersectObjects(S.partsGroup.children, true);
  for (const h of hits) { if (h.object.isSprite || !h.object.visible) continue; for (let o = h.object; o; o = o.parent) if (o.userData && o.userData.item) return o.userData.item; }
  return null;
}

/* rings on the board: hover, first hole of a pair, the legs of the selected item */
const ringGeo = new THREE.RingGeometry(1.0, 1.75, 24);
const rings = [];
function showRings(list) {
  while (rings.length < list.length) {
    const m = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, opacity: .95, depthTest: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 6; S.root.add(m); rings.push(m);
  }
  rings.forEach((m, i) => {
    const it = list[i]; m.visible = !!it; if (!it) return;
    m.position.copy(it.v); m.position.y += .12; m.material.color.set(it.color || '#c8452e').convertSRGBToLinear();
  });
}
let hover = null;
function refreshRings() {
  const list = [];
  if (T.sel) { const it = item(T.sel); if (it) for (const h of holesOfItem(it)) list.push({ v: holeV(h), color: '#2457d6' }); }
  if (T.pend) list.push({ v: holeV(T.pend), color: '#c8452e' });
  if (MV && MV.holes) for (const h of MV.holes) list.push({ v: holeV(h), color: MV.ok ? '#1d9b45' : '#8b877e' });
  if (hover && hover !== T.pend) list.push({ v: holeV(hover), color: isFull(hover) && T.tool !== 'hand' ? '#8b877e' : '#c8452e' });
  showRings(list);
}
const item = id => ST.parts.find(p => p.id === id) || ST.wires.find(w => w.id === id) || null;
const holesOfItem = it => it.from ? [it.from, it.to] : Object.values(pinsOf(it)).filter(h => !h.startsWith('P:') || sockOf(h));

/* build or rebuild what changed */
function buildPart(p) {
  const B = S.build, q = pinsOf(p);
  switch (p.type) {
    case 'led': return B.led({ a: p.a, k: p.k, color: p.color });
    case 'res': return B.res({ a: p.a, b: p.b, ohm: p.ohm });
    case 'buzzer': case 'pbuz': return B.buzzer({ p: p.a, n: p.b });
    case 'ldr': return B.ldr({ a: p.a, b: p.b });
    case 'btn': return B.btn({ pa1: q.A1, pa2: q.A2, pb1: q.B1, pb2: q.B2 });
    case 'pot': return B.pot({ a: q.A, w: q.W, b: q.B });
    case 'hc': return B.hc({ cols: [p.col, p.col - 1, p.col - 2, p.col - 3], row: p.row, face: p.face });
  }
  const rot = -(p.rot || 0) * Math.PI / 2;
  if (p.type === 'servo') { const c = V(2, 0, 52).applyAxisAngle(V(0, 1, 0), rot); return B.servo({ x: p.x, z: p.z, rot, cx: p.x + c.x, cz: p.z + c.z }); }
  if (p.type === 'drv') { const o = B.drv({ x: p.x, z: p.z, rot }); o.jumperA.visible = p.ja !== false; o.jumperB.visible = p.jb !== false; return o; }
  if (p.type === 'mot') return B.mot({ x: p.x, z: p.z, rot });
  if (p.type === 'ir') return B.ir({ x: p.x, z: p.z, card: true });
  if (p.type === 'bat') { const o = B.bat({ x: p.x, z: p.z, rot }); o.knob.position.x = p.on === false ? -31.5 : -34.5; return o; }
}
function dispose(o) { o.traverse(m => { if (m.geometry && m.geometry !== ringGeo) m.geometry.dispose(); }); }
function sync() {
  // a wire is dropped when the part it was screwed to is gone
  ST.wires = ST.wires.filter(w => [w.from, w.to].every(h => !h.startsWith('P:') || sockType(h)));
  const want = new Map(), psig = {};
  for (const p of ST.parts) { psig[p.id] = JSON.stringify(p); want.set(p.id, { sig: psig[p.id], make: () => buildPart(p), kind: 'part' }); }
  const ref = h => h.startsWith('P:') ? psig[h.slice(2).split('.')[0]] : '';
  const objs = () => { const o = {}; for (const [id, b] of built) if (b.kind === 'part') o[id] = b.obj; return o; };
  ST.wires.forEach((w, i) => want.set(w.id, { sig: JSON.stringify(w) + i % 4 + ST.board + ref(w.from) + ref(w.to), kind: 'wire',
    make: () => { const bare = isBare(w.from) && isBare(w.to); return S.build.wire(Object.assign({ from: w.from, to: w.to, color: w.color }, bare ? { bare: true, bend: [0, 10, 0] } : { lift: (i % 4) * 4 }), objs()); } }));
  for (const [id, b] of built) if (!want.has(id) || want.get(id).sig !== b.sig) { S.partsGroup.remove(b.obj.group); dispose(b.obj.group); built.delete(id); }
  for (const kind of ['part', 'wire']) for (const [id, w] of want) if (w.kind === kind && !built.has(id)) {
    const obj = w.make(); obj.group.userData.item = id; S.partsGroup.add(obj.group);
    built.set(id, { sig: w.sig, obj, kind: w.kind, motV: 0 });
  }
  if (T.sel && !item(T.sel)) T.sel = null;
  for (const id of [...pressed]) if (!item(id)) pressed.delete(id);
  rewire(); refreshRings(); renderSel(); renderCtl(); renderChecks(); save();
  if (typeof VIEW !== 'undefined' && VIEW.area.startsWith('p:')) { if (areaOf(VIEW.area)) makeTags(); else setView('all'); }
}

/* ---------- circuit and running ---------- */
const R = { hw: null, m: null, running: false, knob: .5, light: .8, dist: 20, floor: 0, ser: '', serDirty: false, last: performance.now() };
const pressed = new Set();
const keyOf = id => /^[PX]:/.test(id) ? id : id.startsWith('U:') ? (isEsp() ? espKey(id.slice(2)) : id.replace(/\.\d$/, '')) : holePos(id).key;
function makeCircuit() {
  const old = R.hw ? R.hw.c.parts : [];
  const parts = ST.parts.map(p => {
    const o = old.find(x => x.id === p.id);
    return { id: p.id, type: p.type, pins: pinsOf(p), color: p.color, ohm: p.ohm, pressed: pressed.has(p.id), lastFall: o && o.lastFall !== undefined ? o.lastFall : -1 };
  });
  const wires = ST.wires.map(w => ({ from: w.from, to: w.to }));
  if (ST.board === 'uno') return Circuit.build(parts, wires, keyOf);
  // the Pico's legs: each joins its breadboard strip to the pin's net
  if (isPico()) for (let i = 0; i < 20; i++) for (const [r, names] of [['c', PICO.top], ['h', PICO.bot]]) { const k = picoKey(names[i]); if (k) wires.push({ from: r + (i + 1), to: k }); }
  let c = Circuit.build(parts, wires, keyOf);
  // the shared model only calls a line sensor powered from its 5 V net; on these boards the module runs from 3V3
  const asWired = parts.map(p => Object.assign({}, p));      // the analog copy below reads the pins as they are wired
  let again = false;
  for (const p of parts) if (p.type === 'ir' && c.net(keyOf(p.pins.VCC)) === c.net('U:3V3')) { p.pins = Object.assign({}, p.pins, { VCC: 'U:5V' }); again = true; }
  if (again) c = Circuit.build(parts, wires, keyOf);
  // the shared model measures analog inputs against its 5 V net; these boards' ADCs are referenced to 3.3 V,
  // so analog readings use a second copy of the nets in which 3V3 stands on that net and the 5 V pin does not
  c.analog = Circuit.build(asWired, wires, id => { const k = keyOf(id); return k === 'U:3V3' ? 'U:5V' : k === 'U:5V' ? 'X:VBUS' : k; });
  return c;
}
class FreeHW extends Circuit.HW {
  /* the shared model only looks at pins 0–19 when it asks which pins sit on a net; GPIO numbers go up to 39 */
  pinsOnNet(n) { const out = []; for (let p = 0; p < 40; p++) if (this.c.net(Circuit.pinKey(p)) === n) out.push(p); return out; }
  /* tone(): a square wave on the pin, heard only through a passive buzzer */
  tone(p, f, d) { this.tones = this.tones || {}; const now = R.m ? R.m.t : this.t; this.mode[p] = 1; this.out[p] = 0; delete this.pwm[p]; this.tones[p] = { f: Math.max(31, Math.min(8000, +f || 0)), until: d > 0 ? now + d * 1000 : Infinity }; }
  noTone(p) { if (this.tones) delete this.tones[p]; }
  toneOn(n) { if (!this.tones) return 0; const now = R.m ? R.m.t : this.t; for (const p of this.pinsOnNet(n)) { const t = this.tones[p]; if (t && now < t.until) return t.f; } return 0; }
  analogRead(p) {
    const c = this.c; if (!c.analog) return super.analogRead(p);
    this.c = c.analog; let v; try { v = super.analogRead(p); } finally { this.c = c; }
    return isEsp() ? Math.round(v * 4095 / 1023) : v;          // the ESP32's ADC is 12-bit
  }
}
/* on the Pico the analog inputs are GP26–28 and the on-board LED is GP25; names in strings and comments are left alone */
const picoSource = src => src.replace(/"(?:\\.|[^"\\\n])*"|\/\/[^\n]*|\/\*[\s\S]*?\*\/|\b(A0|A1|A2|LED_BUILTIN)\b/g, (m, w) => w ? { A0: '26', A1: '27', A2: '28', LED_BUILTIN: '25' }[w] : m);
const first = t => ST.parts.find(p => p.type === t);
const hwOpts = () => ({ usb: true, onSerial: s => { R.ser += s; if (R.ser.length > 12000) R.ser = R.ser.slice(-9000); R.serDirty = true; }, distance: () => R.dist, light: () => R.light, knob: () => R.knob, floor: () => R.floor,
  battery: () => { const b = first('bat'); return !!b && b.on !== false; }, enaJumper: () => { const d = first('drv'); return !d || d.ja !== false; }, enbJumper: () => { const d = first('drv'); return !d || d.jb !== false; } });
function rewire() {
  if (R.hw) R.hw.c = makeCircuit(); else R.hw = new FreeHW(makeCircuit(), hwOpts());
  // a servo added while the sketch runs: follow whatever its signal pin was last told
  for (const p of ST.parts) if (p.type === 'servo' && !R.hw.servo[p.id]) R.hw.servo[p.id] = { angle: 0, target: 0, pin: -1 };
}
function pressBtn(id, on) {
  if (on) pressed.add(id); else pressed.delete(id);
  const b = built.get(id); if (b) b.obj.cap.position.y = b.obj.capY - (on ? .9 : 0);
  rewire();
  document.querySelectorAll('[data-hold]').forEach(el => el.setAttribute('aria-pressed', String(pressed.has(el.dataset.hold))));
}
function setState(t) { $('#runState').textContent = t; }
function upload() {
  ST.code = $('#code').value; save();
  $('#cerr').hidden = true;
  let prog;
  try { prog = Interp.compile(isPico() ? picoSource(ST.code) : ST.code); }
  catch (e) {
    $('#cerr').hidden = false;
    $('#cerr').innerHTML = `第 ${e.line || '?'} 行：${esc(e.zh || e.message)}<br><small>Compilation error, line ${e.line || '?'}: ${esc(e.en || e.message)}${R.running ? '<br>上傳失敗，板子上還在跑上一支程式。' : ''}</small>`;
    return false;
  }
  R.hw = null; rewire();
  R.m = new Interp.Machine(prog, R.hw);
  R.running = true; R.ser = ''; R.serDirty = true; SEEN.noRes = SEEN.pbuz = SEEN.short = -1e9;
  setState('執行中');
  initAudio();
  return true;
}
function stop() {
  R.m = null; R.running = false; R.hw = null; rewire(); setState('已停止'); setBuzz(false); setTone(0);
}

/* sound: the active buzzer's fixed tone */
let actx = null, gain = null, buzzing = false, osc2 = null, gain2 = null, toneF = 0;
function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = actx.createOscillator(); osc.type = 'square'; osc.frequency.value = 2400;
    const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3800;
    gain = actx.createGain(); gain.gain.value = 0;
    osc.connect(f); f.connect(gain); gain.connect(actx.destination); osc.start();
    osc2 = actx.createOscillator(); osc2.type = 'square'; gain2 = actx.createGain(); gain2.gain.value = 0; osc2.connect(gain2); gain2.connect(actx.destination); osc2.start();
  } catch (e) { actx = null; }
}
function setBuzz(on) {
  if (!gain) { buzzing = false; return; }
  if (on === buzzing) return; buzzing = on;
  const t = actx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(on ? .04 : 0, t, .004);
}

function setTone(f) {
  if (!gain2 || f === toneF) { if (!gain2) toneF = 0; return; }
  toneF = f; const t = actx.currentTime;
  if (f) osc2.frequency.setValueAtTime(f, t);
  gain2.gain.cancelScheduledValues(t); gain2.gain.setTargetAtTime(f ? .035 : 0, t, .004);
}

/* ---------- checks: what a teacher would point at ---------- */
function staticChecks() {
  const c = R.hw.c, out = [];
  if (c.net('U:5V') === c.net('U:GND') || c.net('U:3V3') === c.net('U:GND')) out.push('5V（或 3.3V）和 GND 直接接在一起了：這是短路，實體板子會斷電或發燙。');
  if (c.net('U:5V') === c.net('U:3V3')) out.push('5V 和 3.3V 接在一起了。');
  for (const p of ST.parts) {
    const q = pinsOf(p), n = TYPES[p.type].name;
    if (TYPES[p.type].two) { const [a, b] = Object.values(q); if (c.net(keyOf(a)) === c.net(keyOf(b))) out.push(`${n}（${holeName(a)}、${holeName(b)}）的兩隻腳插在相通的孔裡，等於沒有接。`); }
    if (ST.board !== 'uno') {
      // a part fed from 5 V answers with 5 V; these boards' pins take 3.3 V at most
      const bn = isEsp() ? 'ESP32' : 'Pico', on5 = h => c.net(keyOf(h)) === c.net('U:5V'), toPin = h => (c.members.get(c.net(keyOf(h))) || []).some(k => /^U:[DA]\d+$/.test(k));
      if (p.type === 'hc' && on5(q.VCC) && toPin(q.Echo)) out.push(`超音波用 5V 供電時，Echo 也是 5V，但 ${bn} 的腳位只能接 3.3V：實體要用兩顆電阻分壓，不能直接接。`);
      if (p.type === 'ir' && on5(q.VCC) && (toPin(q.DO) || toPin(q.AO))) out.push(`循線感測器接 5V 時輸出也是 5V，${bn} 的腳位只能接 3.3V：VCC 請改接 3V3。`);
      if (p.type === 'pot' && (on5(q.A) || on5(q.B)) && toPin(q.W)) out.push(`可變電阻接了 5V，中間腳會超過 3.3V：${bn} 上請改接 3V3。`);
    }
    if (p.type === 'pot' && new Set(Object.values(q).map(h => c.net(keyOf(h)))).size < 3) out.push('可變電阻的三隻腳要插在三個不相通的地方。');
  }
  return out;
}
let lastMsgs = '';
function renderChecks(extra) {
  const list = staticChecks().concat(extra || []);
  const html = list.map(m => `<li>${esc(m)}</li>`).join('');
  if (html === lastMsgs) return; lastMsgs = html;
  $('#msgs').innerHTML = html;
}
/* some faults only show for part of a cycle (a blinking LED, a toggling pin): keep the warning up for a moment after
   the fault was last seen, so it neither flickers nor stays after the wiring has been fixed */
const SEEN = { noRes: -1e9, pbuz: -1e9, short: -1e9 };
const lately = k => performance.now() - SEEN[k] < 1500;
function runtimeChecks(out) {
  const msgs = [], now = performance.now();
  if (R.hw.warn.has('short')) { SEEN.short = now; R.hw.warn.delete('short'); }
  for (const p of ST.parts) {
    const o = out[p.id] || {};
    if (p.type === 'led' && o.noRes) SEEN.noRes = now;
    if (p.type === 'hc' && !o.powered && R.m) msgs.push('超音波沒有電：VCC 要接 5V、GND 要接 GND。');
    if (p.type === 'ir' && !o.powered && R.m) msgs.push('循線感測器沒有電：VCC 要接 5V、GND 要接 GND。');
    if (p.type === 'drv' && R.m) {
      if (!o.power) msgs.push('L298N 沒有電：電池 ＋ 接 +12V、－ 接 GND，電池盒開關要打開。');
      else if (!o.ref) msgs.push('L298N 的 GND 還要和板子的 GND 接在一起（共地），腳位的訊號才看得懂。');
    }
  }
  if (lately('pbuz')) msgs.push('無源蜂鳴器接到一直是 HIGH 的腳位只會「答」一聲：要用 tone(腳位, 頻率) 才會響。');
  if (lately('noRes')) msgs.push('有 LED 沒有串電阻就亮了：實體上 LED 或腳位會燒壞，請串一顆 220Ω。');
  if (lately('short')) msgs.push('有兩支輸出腳接在一起，而且一高一低：這是短路。');
  for (const w of R.hw.warn) if (w.startsWith('nomode:')) msgs.push(`${PRE()}${w.slice(7)} 沒有先 pinMode(${w.slice(7)}, OUTPUT) 就 digitalWrite 了。`);
  if (isEsp()) for (let p = 34; p <= 39; p++) if (R.hw.mode[p] === 1) msgs.push(`IO${p} 只能當輸入（IO34～39 沒有輸出功能）。`);
  if (R.m && R.m.error) msgs.push(`第 ${R.m.error.line || '?'} 行執行錯誤：${R.m.error.zh}`);
  return msgs;
}

/* ---------- frame ---------- */
function frame(now) {
  const dt = Math.min(.1, (now - R.last) / 1000); R.last = now;
  if (R.m && R.running && !R.m.done) R.m.run(R.m.t + dt * 1e6, { maxSteps: 250000 });
  if (R.m && R.m.done && R.running) { R.running = false; setState(R.m.error ? '執行錯誤' : '程式結束'); }
  const out = R.hw.outputs(dt * 1e6);
  let buzz = false, toneNow = 0;
  for (const p of ST.parts) {
    const b = built.get(p.id); if (!b) continue; const o = out[p.id] || {}, ob = b.obj;
    if (p.type === 'led') { const br = o.on ? (o.b !== undefined ? o.b : 1) : 0; ob.mat.emissiveIntensity = 6 * br; ob.spr.material.opacity = br; ob.light.intensity = 2.2 * br; }
    else if (p.type === 'buzzer') {
      const hw = R.hw, c = hw.c, on = o.on || (!!R.m && hw.sideLow(c.net(keyOf(p.b))) && !!hw.toneOn(c.net(keyOf(p.a))));   // tone() on its pin drives it too
      if (on) buzz = true;
      ob.waves.forEach((w, i) => { if (!on) { w.material.opacity = 0; return; } const ph = ((now / 600) + i / 3) % 1; w.scale.setScalar(1 + ph * 1.4); w.position.y = BB.h + 11.5 + ph * 6; w.material.opacity = .7 * (1 - ph); });
    }
    else if (p.type === 'pbuz') {
      // either way round: one leg on a pin that is playing a tone, the other leg held low
      const hw = R.hw, c = hw.c, a = c.net(keyOf(p.a)), z = c.net(keyOf(p.b));
      const f = R.m ? (hw.sideLow(z) && hw.toneOn(a)) || (hw.sideLow(a) && hw.toneOn(z)) || 0 : 0;
      if (f) toneNow = f;
      if (!f && R.m && ((hw.sideLow(z) && hw.level(a) === 1) || (hw.sideLow(a) && hw.level(z) === 1))) SEEN.pbuz = performance.now();
      ob.waves.forEach((w, i) => { if (!f) { w.material.opacity = 0; return; } const ph = ((now / 400) + i / 3) % 1; w.scale.setScalar(1 + ph * 1.4); w.position.y = BB.h + 11.5 + ph * 6; w.material.opacity = .7 * (1 - ph); });
    }
    else if (p.type === 'ir') { if (ob.card) ob.card.position.z = -22 * R.floor; }
    else if (p.type === 'ldr') ob.shade.material.opacity = (1 - R.light) * .75;
    else if (p.type === 'pot') ob.knob.rotation.y = -(R.knob - .5) * 1.5 * Math.PI;
    else if (p.type === 'servo') ob.horn.rotation.y = Math.PI / 2 - (o.angle || 0) * Math.PI / 180;
    else if (p.type === 'drv') ob.pled.emissiveIntensity = o.power ? 3 : 0;
    else if (p.type === 'mot') {
      const tgt = (o.v || 0) * (o.drv ? .73 : 1);      // through the L298N about 2 V of the battery's 7.4 V is lost
      b.motV += (tgt - b.motV) * (1 - Math.exp(-dt / .12));
      ob.turn(-b.motV * 200 / 60 * 2 * Math.PI * dt);
    }
  }
  setBuzz(buzz && !!R.m); setTone(toneNow);
  S.ledON.emissiveIntensity = 2.2;
  pico.led.emissiveIntensity = isPico() && R.hw.mode[25] === 1 && R.hw.out[25] ? 3 : 0;
  if (S.ledL) S.ledL.emissiveIntensity = R.hw.mode[13] === 1 && R.hw.out[13] ? 2.2 : 0;
  if (S.ledTX) S.ledTX.emissiveIntensity = R.m && R.hw.t - R.hw.txFlash < 60000 && R.hw.txFlash ? 2.2 : 0;
  if (R.m) R.hw.t = R.m.t;
  renderChecks(runtimeChecks(out));
  if (R.serDirty) { R.serDirty = false; const el = $('#ser'); el.textContent = R.ser; el.scrollTop = el.scrollHeight; }
  renderPins();
  S.render(dt);
  placePinTags();
  if (hover) { const p = S.project(holeV(hover)); const el = $('#hl'); el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, calc(-100% - 12px))`; }
  requestAnimationFrame(frame);
}
const PRE = () => isPico() ? 'GP' : isEsp() ? 'IO' : 'D';
let pinsHtml = '';
function renderPins() {
  const hw = R.hw; let h = '';
  const un = ST.board === 'uno';
  for (let p = 0; p <= (un ? 19 : 39); p++) {
    const m = hw.mode[p]; if (m === undefined) continue;
    const v = m === 1 ? (hw.pwm[p] !== undefined ? '~' + hw.pwm[p] : hw.out[p] ? 'HIGH' : 'LOW') : m === 3 ? 'servo' : (hw.level(hw.netOfPin(p)) === 0 ? 'LOW' : m === 2 || hw.level(hw.netOfPin(p)) === 1 ? 'HIGH' : '?');
    h += `<span class="${m === 1 && hw.out[p] ? 'hi' : ''}"><b>${un && p >= 14 ? 'A' + (p - 14) : PRE() + p}</b>${v}</span>`;
  }
  if (!h) h = '<span style="grid-column:1/-1;border:0;color:var(--ink-3)">程式用到的腳位會列在這裡。</span>';
  if (h !== pinsHtml) { pinsHtml = h; $('#pinsv').innerHTML = h; }
}

/* ---------- tools ---------- */
function hint(t, bad) { const el = $('#hint'); el.textContent = t; el.classList.toggle('bad', !!bad); }
function toolHint() {
  const t = T.tool;
  if (t === 'hand') return hint('點零件或線來選取。選下面的零件開始組裝。');
  if (t === 'wire') return hint(T.pend ? `導線：從 ${fullName(T.pend)} 出發，點另一端的孔。${narrow() && !isPico() ? '（右上角可切到麵包板）' : ''}` : isPico() ? '導線：點第一個孔。Pico 的每隻腳和同一欄的 a、b（或 i、j）相通。' : `導線：點第一個孔（麵包板或 ${isEsp() ? 'ESP32' : 'UNO'} 腳位）。`);
  const ty = TYPES[t];
  if (ty.desk) return hint(`${ty.name}：點桌面上空的地方放下。放好後用「導線」接它的接點。`);
  if (ty.two) return hint(T.pend ? `${ty.name}：${ty.legs[0]}在 ${fullName(T.pend)}，再點${ty.legs[1]}的孔。` : `${ty.name}：點${ty.legs[0]}要插的孔。`);
  hint(`${ty.name}：${ty.tip}`);
}
function setTool(t) {
  T.tool = t; T.pend = null; hover = null; $('#hl').hidden = true;
  if (t !== 'hand') T.sel = null;
  // on a phone the whole desk is too small to hit one hole: go to the breadboard, seen from above
  if (TYPES[t] && TYPES[t].desk) { if (VIEW.area !== 'desk') setView('desk'); }
  else if (t !== 'hand' && t !== 'wire' && narrow() && VIEW.area !== 'bb') setView('bb', true);
  if (t === 'wire' && narrow() && VIEW.area === 'all') setView(isPico() ? 'bb' : 'uno', true);
  document.querySelectorAll('#tools [data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
  toolHint(); refreshRings(); renderSel();
}
$('#tools').innerHTML = TOOL_ORDER.map(t => t === '|' ? '<i></i>' : `<button type="button" data-tool="${t}" aria-pressed="false">${TOOL_NAME[t] || TYPES[t].name}</button>`).join('');
$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });

function dist(a, b) { const p = holePos(a), q = holePos(b); return Math.hypot(p.x - q.x, p.z - q.z); }
const newId = pre => pre + (ST.n++);
function autoColor(a, b) {
  if (T.wireColor) return T.wireColor;
  const k = [keyOf(a), keyOf(b)];
  if (k.includes('U:5V') || k.includes('U:3V3') || k.some(x => /^R:[TB]\+/.test(x))) return 'red';
  if (k.includes('U:GND') || k.some(x => /^R:[TB]-/.test(x))) return 'black';
  const pool = ['green', 'yellow', 'blue', 'orange', 'purple', 'white'];
  return pool[ST.wires.length % pool.length];
}
function place(t, h) {
  // single-tap parts: work out the holes from the tapped one, and nudge it to fit on the board
  const m = /^([a-j])(\d+)$/.exec(h); if (!m) return hint('這個零件要插在麵包板中間的孔。', true);
  let row = m[1], col = +m[2], p;
  if (t === 'btn') p = { type: 'btn', col: Math.max(3, col) };
  else if (t === 'pot') p = { type: 'pot', row, col: Math.min(28, Math.max(3, col)) };
  else p = { type: 'hc', row, col: Math.min(30, Math.max(4, col + 1)), face: 'abcde'.includes(row) ? -1 : 1 };
  const busy = Object.values(pinsOf(p)).find(x => blocked(x));
  if (busy) return hint(coveredBy(ST.board, busy) ? `放不下：${holeName(busy)} 被 Pico 蓋住了，往右邊（21 欄以後）放。` : `放不下：${holeName(busy)} 已經插了東西。`, true);
  if (ST.parts.length >= MAX_PARTS) return hint(`零件最多 ${MAX_PARTS} 個。`, true);
  pushUndo(); p.id = newId('p'); ST.parts.push(p); T.sel = null; sync(); toolHint();
}
/* where a tap meets the desk */
function deskPoint(e) { const r = S.ray(e).ray; if (r.direction.y > -1e-4) return null; const k = -r.origin.y / r.direction.y; return V(r.origin.x + r.direction.x * k, 0, r.origin.z + r.direction.z * k); }
function deskFree(x, z, board) {      // on the mat, clear of the board, its USB cable and the breadboard
  if (x < -250 || x > 290 || z < -240 || z > 160) return false;
  if ((board || ST.board) === 'pico' && x > 100 && x < 225 && z > -20 && z < 135) return false;      // the Pico's cable runs off to the right
  return !(x > -150 && x < 110 && z > -55 && z < 55);
}
function placeDesk(t, e) {
  const ty = TYPES[t], pt = deskPoint(e);
  if (ST.parts.filter(p => p.type === t).length >= ty.max) return hint(`${ty.name}最多放 ${ty.max} 個。`, true);
  if (!pt || !deskFree(pt.x, pt.z)) return hint('這裡放不下：請點板子和麵包板旁邊空的桌面。', true);
  if (ST.parts.length >= MAX_PARTS) return hint(`零件最多 ${MAX_PARTS} 個。`, true);
  pushUndo(); const p = { id: newId('p'), type: t, x: Math.round(pt.x), z: Math.round(pt.z), rot: 0 };
  if (t === 'bat') p.on = true;
  ST.parts.push(p); sync(); T.tool = 'hand'; setTool('hand'); T.sel = p.id; refreshRings(); renderSel();
  hint(`${ty.name}放好了。可以拖著移動、轉方向；用「導線」接它的接點。`);
}
function onTap(e) {
  const t = T.tool;
  if (t === 'hand') {
    let id = hitItem(e);
    if (!id) { const h = nearestHole(e, ALLSETS, true); if (h) id = occupant(h); }
    T.sel = id || null; refreshRings(); renderSel();
    if (id) hint(item(id).from ? '已選取這條線。' : '已選取。再拖一次可以移動；下面的卡片可以改或刪除。'); else toolHint();
    return;
  }
  const ty = TYPES[t];
  if (ty && ty.desk) return placeDesk(t, e);
  const h = nearestHole(e, t === 'wire' ? ALLSETS : ty.two ? ['bb', 'rail'] : ['bb']);
  if (!h) return hint(isPico() ? '沒有點到可以插的孔。被 Pico 蓋住的孔不能插；放大一點再點。' : '沒有點到孔。放大一點，或按「俯視」再點。', true);
  if (!ty || ty.two) {
    if (T.pend === h) { T.pend = null; refreshRings(); return toolHint(); }
    if (isFull(h)) return hint(h.startsWith('P:') ? `${fullName(h)} 已經接滿了。` : `${fullName(h)} 已經插了東西，一個孔只能插一隻腳。`, true);
    if (!T.pend) { T.pend = h; refreshRings(); return toolHint(); }
    const a = T.pend;
    if (t === 'wire' ? ST.wires.length >= MAX_WIRES : ST.parts.length >= MAX_PARTS) return hint(t === 'wire' ? `導線最多 ${MAX_WIRES} 條。` : `零件最多 ${MAX_PARTS} 個。`, true);
    if (t === 'wire') { pushUndo(); ST.wires.push({ id: newId('w'), from: a, to: h, color: autoColor(a, h) }); }
    else {
      const d = dist(a, h);
      if (d < ty.min || d > ty.max) return hint(ty.far, true);
      pushUndo();
      const p = { id: newId('p'), type: t, a, b: h };
      if (t === 'led') { p.k = h; delete p.b; p.color = T.ledColor; }
      if (t === 'res') p.ohm = T.ohm;
      ST.parts.push(p);
    }
    T.pend = null; sync(); toolHint();
    return;
  }
  place(t, h);
}
/* a tap is a press that did not move; drags stay with the orbit camera */
let downAt = null;
cv.addEventListener('pointerdown', e => { downAt = { x: e.clientX, y: e.clientY, t: performance.now(), id: e.pointerId }; });
cv.addEventListener('pointerup', e => {
  if (!downAt || downAt.id !== e.pointerId) return;
  const moved = Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y), dtm = performance.now() - downAt.t; downAt = null;
  if (moved < 8 && dtm < 600) onTap(e);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons) return;
  const t = T.tool, ty = TYPES[t];
  const h = ty && ty.desk ? null : nearestHole(e, t === 'wire' || t === 'hand' ? ALLSETS : ty.two ? ['bb', 'rail'] : ['bb']);
  if (h === hover) return; hover = h;
  const el = $('#hl'); el.hidden = !h; if (h) el.textContent = fullName(h);
  refreshRings();
});
cv.addEventListener('pointerleave', () => { hover = null; $('#hl').hidden = true; refreshRings(); });

/* ---------- moving the selected part by dragging ---------- */
const ROWS10 = 'abcdefghij';
function shifted(p, dc, dr) {      // the same part, dc columns and dr rows over; null when it leaves the board
  const sh = h => { const m = /^([a-j])(\d+)$/.exec(h); if (!m) return null; const r = ROWS10.indexOf(m[1]) + dr, c = +m[2] + dc; return r < 0 || r > 9 || c < 1 || c > 30 ? null : ROWS10[r] + c; };
  const q = Object.assign({}, p);
  if (p.type === 'btn') { q.col = p.col + dc; if (q.col < 3 || q.col > 30) return null; return q; }
  if (p.type === 'pot' || p.type === 'hc') { const h = sh(p.row + p.col); if (!h) return null; q.row = h[0]; q.col = +h.slice(1); return Object.values(pinsOf(q)).every(x => /^[a-j]\d+$/.test(x) && +x.slice(1) >= 1 && +x.slice(1) <= 30) ? q : null; }
  for (const k of ['a', 'b', 'k']) if (p[k]) { q[k] = sh(p[k]); if (!q[k]) return null; }
  const [a, b] = Object.values(pinsOf(q)), d = dist(a, b), ty = TYPES[p.type];
  return d < ty.min || d > ty.max ? null : q;
}
function startMove(p, e) {
  const b = built.get(p.id); if (!b) return false;
  if (TYPES[p.type].desk) { const pt = deskPoint(e); if (!pt) return false; MV = { p, b, base: b.obj.group.position.clone(), desk: true, off: V(p.x - pt.x, 0, p.z - pt.z), x: p.x, z: p.z, ok: true }; return true; }
  const legs = Object.values(pinsOf(p));
  if (legs.some(h => !/^[a-j]\d+$/.test(h))) { hint('有腳插在電源軌的零件不能拖：請刪掉重放。', true); return false; }
  const g = nearestHole(e, ['bb']) || legs[0];
  MV = { p, b, base: b.obj.group.position.clone(), grab: g, q: null, holes: null, ok: false };
  return true;
}
function dragMove(e) {
  const m = MV;
  if (m.desk) {
    const pt = deskPoint(e); if (!pt) return;
    m.x = Math.round(pt.x + m.off.x); m.z = Math.round(pt.z + m.off.z); m.ok = deskFree(m.x, m.z);
    m.b.obj.group.position.set(m.base.x + m.x - m.p.x, m.base.y, m.base.z + m.z - m.p.z);
    return hint(m.ok ? '放開就放在這裡。' : '這裡放不下。', !m.ok);
  }
  const h = nearestHole(e, ['bb']); if (!h) return;
  const dc = +h.slice(1) - +m.grab.slice(1), dr = ROWS10.indexOf(h[0]) - ROWS10.indexOf(m.grab[0]);
  const q = shifted(m.p, dc, dr);
  m.q = q; m.holes = q ? Object.values(pinsOf(q)) : null;
  m.ok = !!q && m.holes.every(x => !blocked(x, m.p.id));
  if (q) { const a = holeV(Object.values(pinsOf(m.p))[0]), c = holeV(m.holes[0]); m.b.obj.group.position.set(m.base.x + c.x - a.x, m.base.y, m.base.z + c.z - a.z); }
  refreshRings();
  hint(m.ok ? `放開就移到 ${m.holes.map(holeName).join('、')}。` : '這裡放不下。', !m.ok);
}
function endMove() {
  const m = MV; MV = null;
  m.b.obj.group.position.copy(m.base);
  const moved = m.desk ? (m.x !== m.p.x || m.z !== m.p.z) : !!m.q && JSON.stringify(m.q) !== JSON.stringify(m.p);
  if (moved && m.ok) { pushUndo(); if (m.desk) { m.p.x = m.x; m.p.z = m.z; } else Object.assign(m.p, m.q); sync(); hint(m.desk ? '移好了，接在上面的線跟著走。' : '移好了。原本插在舊位置的線不會跟著走。'); }
  else { refreshRings(); if (moved) hint('放不下，已放回原位。', true); }
}

/* ---------- selected item ---------- */
function renderSel() {
  const el = $('#sel'), it = T.sel && item(T.sel);
  const zoom = () => { const ds = ST.parts.filter(p => TYPES[p.type].desk); return ds.length ? `<div class="pins" style="margin-top:8px">放大去接線：</div><div class="row">${ds.map(p => `<button type="button" class="btn" data-zoom="${p.id}">${TYPES[p.type].name}</button>`).join('')}</div>` : ''; };
  if (!it) {
    if (T.tool === 'wire') { el.innerHTML = `<b>導線顏色</b><div class="row" style="margin-top:6px"><button type="button" class="btn" data-wc="" aria-pressed="${!T.wireColor}">自動</button>${COLORS.map(c => `<button type="button" class="sw" data-wc="${c}" aria-pressed="${T.wireColor === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('')}</div><div class="pins">自動：接 5V 用紅色、接 GND 用黑色，其他輪流換色。</div>${zoom()}`; return; }
    if (T.tool === 'led') { el.innerHTML = `<b>LED 顏色</b><div class="row" style="margin-top:6px">${LED_COLORS.map(c => `<button type="button" class="sw" data-lc="${c}" aria-pressed="${T.ledColor === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('')}</div>`; return; }
    if (T.tool === 'res') { el.innerHTML = `<b>電阻阻值</b><div class="row" style="margin-top:6px">${OHMS.map(o => `<button type="button" class="btn" data-oh="${o}" aria-pressed="${T.ohm === o}">${ohmName(o)}</button>`).join('')}</div>`; return; }
    el.innerHTML = `<span style="color:var(--ink-3)">還沒選取。板子上有 ${ST.parts.length} 個零件、${ST.wires.length} 條線。</span>`; return;
  }
  let h = '';
  if (it.from) {
    h = `<b>導線</b><div class="pins">${esc(fullName(it.from))} ↔ ${esc(fullName(it.to))}</div><div class="row">${COLORS.map(c => `<button type="button" class="sw" data-set="color" data-v="${c}" aria-pressed="${it.color === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('')}</div>`;
  } else if (TYPES[it.type].desk) {
    const other = n => { const id = 'P:' + it.id + '.' + n; return ST.wires.filter(w => w.from === id || w.to === id).map(w => fullName(w.from === id ? w.to : w.from)); };
    h = `<b>${TYPES[it.type].name}</b><div class="pins">${TYPES[it.type].socks.map(n => { const o = other(n); return `${esc(sockName(it.type, n))} ${o.length ? '→ ' + esc(o.join('、')) : '<span style="opacity:.55">未接</span>'}`; }).join('<br>')}</div><div class="row">`;
    h += (TYPES[it.type].norot ? '' : '<button type="button" class="btn" data-act="rot">轉 90°</button>') + '<button type="button" class="btn" data-zoom="' + it.id + '">放大這裡</button>';
    if (it.type === 'bat') h += `<button type="button" class="btn" data-act="pw" aria-pressed="${it.on !== false}">開關：${it.on !== false ? '開' : '關'}</button>`;
    if (it.type === 'drv') h += `<button type="button" class="btn" data-act="ja" aria-pressed="${it.ja !== false}">ENA 跳帽：${it.ja !== false ? '插著' : '拔掉'}</button><button type="button" class="btn" data-act="jb" aria-pressed="${it.jb !== false}">ENB 跳帽：${it.jb !== false ? '插著' : '拔掉'}</button>`;
    h += '</div>';
    if (it.type === 'drv') h += '<div class="pins" style="margin-top:6px">跳帽插著＝全速；要用 analogWrite 調速，先把那一邊的跳帽拔掉，再把 ENA／ENB 接到有 ~ 的腳位。</div>';
  } else {
    const q = pinsOf(it);
    h = `<b>${TYPES[it.type].name}${it.type === 'res' ? ' ' + ohmName(it.ohm) : ''}</b><div class="pins">${Object.keys(q).map(n => `${pinLabel(it, n)} ${esc(fullName(q[n]))}`).join(' · ')}</div><div class="row">`;
    if (it.type === 'led') h += LED_COLORS.map(c => `<button type="button" class="sw" data-set="color" data-v="${c}" aria-pressed="${it.color === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('') + '<button type="button" class="btn" data-act="flip">長短腳對調</button>';
    if (it.type === 'res') h += OHMS.map(o => `<button type="button" class="btn" data-set="ohm" data-v="${o}" aria-pressed="${it.ohm === o}">${ohmName(o)}</button>`).join('');
    if (it.type === 'buzzer') h += '<button type="button" class="btn" data-act="flip">正負對調</button>';
    if (it.type === 'hc') h += '<button type="button" class="btn" data-act="face">轉 180°（換面）</button>';
    h += '</div>';
  }
  el.innerHTML = h + '<div class="row" style="margin-top:8px"><button type="button" class="btn del" data-act="del">刪除</button></div>';
}
function removeSel() {
  if (!T.sel) return; pushUndo();
  ST.parts = ST.parts.filter(p => p.id !== T.sel); ST.wires = ST.wires.filter(w => w.id !== T.sel);
  T.sel = null; sync(); toolHint();
}
$('#sel').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.wc !== undefined) { T.wireColor = b.dataset.wc || null; return renderSel(); }
  if (b.dataset.lc) { T.ledColor = b.dataset.lc; return renderSel(); }
  if (b.dataset.oh) { T.ohm = +b.dataset.oh; return renderSel(); }
  if (b.dataset.zoom) return setView('p:' + b.dataset.zoom, true);
  const it = T.sel && item(T.sel); if (!it) return;
  if (b.dataset.act === 'del') return removeSel();
  const before = snap();
  if (b.dataset.set) it[b.dataset.set] = b.dataset.set === 'ohm' ? +b.dataset.v : b.dataset.v;
  if (b.dataset.act === 'flip') { if (it.type === 'led') [it.a, it.k] = [it.k, it.a]; else [it.a, it.b] = [it.b, it.a]; }
  if (b.dataset.act === 'face') it.face = -it.face;
  if (b.dataset.act === 'rot') it.rot = ((it.rot || 0) + 1) % 4;
  if (b.dataset.act === 'pw') it.on = it.on === false;
  if (b.dataset.act === 'ja') it.ja = it.ja === false;
  if (b.dataset.act === 'jb') it.jb = it.jb === false;
  if (snap() === before) return;
  undoStack.push({ s: before, code: false }); if (undoStack.length > 60) undoStack.shift();
  sync();
});
addEventListener('keydown', e => {
  if (/^(TEXTAREA|INPUT|SELECT)$/.test(e.target.tagName)) return;
  if ((e.key === 'Delete' || e.key === 'Backspace') && T.sel) { e.preventDefault(); removeSel(); }
  if (e.key === 'Escape') { if (T.pend) { T.pend = null; refreshRings(); toolHint(); } else setTool('hand'); }
  if ((e.ctrlKey || e.metaKey) && e.key === 'z') { e.preventDefault(); undo(); }
});

/* ---------- inputs the student operates while it runs ---------- */
let ctlSig = '';
function renderCtl() {
  const has = t => ST.parts.some(p => p.type === t), btns = ST.parts.filter(p => p.type === 'btn');
  const bat = first('bat');
  const sig = [has('pot'), has('ldr'), has('hc'), has('ir'), btns.map(b => b.id), bat ? bat.on !== false : 'x'].join();
  if (sig === ctlSig) return; ctlSig = sig;
  let h = '';
  if (btns.length) h += `<div class="row">${btns.map((b, i) => `<button type="button" class="btn hold" data-hold="${b.id}" aria-pressed="false">按住 按鈕${btns.length > 1 ? ' ' + (i + 1) + '（' + (b.col - 2) + '～' + b.col + ' 欄）' : ''}</button>`).join('')}</div><div class="pins" style="font:400 12px var(--mono);color:var(--ink-3)">沒選取它的時候，也可以直接按 3D 裡的按鈕。</div>`;
  if (bat) h += `<div class="row" style="margin-top:6px"><button type="button" class="btn" id="cBat" aria-pressed="${bat.on !== false}">電池盒開關：${bat.on !== false ? '開' : '關'}</button></div>`;
  h += '<div class="ctl">';
  if (has('pot')) h += `<label for="cK">旋鈕</label><input id="cK" type="range" min="0" max="100" value="${Math.round(R.knob * 100)}"><output id="oK"></output>`;
  if (has('ldr')) h += `<label for="cL">光線</label><input id="cL" type="range" min="0" max="100" value="${Math.round(R.light * 100)}"><output id="oL"></output>`;
  if (has('hc')) h += `<label for="cD">障礙物距離</label><input id="cD" type="range" min="2" max="120" value="${R.dist}"><output id="oD"></output>`;
  if (has('ir')) h += `<label for="cF">地面（白 → 黑線）</label><input id="cF" type="range" min="0" max="100" value="${Math.round(R.floor * 100)}"><output id="oF"></output>`;
  h += '</div>';
  $('#ctl').innerHTML = h; $('#ctlBox').hidden = !(btns.length || bat || has('pot') || has('ldr') || has('hc') || has('ir'));
  ctlOut();
}
function ctlOut() {
  const set = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  set('#oK', Math.round(R.knob * 100) + '%'); set('#oL', R.light < .2 ? '暗' : R.light > .7 ? '亮' : '中'); set('#oD', R.dist + ' cm'); set('#oF', R.floor > .5 ? '黑線' : '白地');
}
$('#ctl').addEventListener('click', e => { if (e.target.id !== 'cBat') return; const b = first('bat'); if (!b) return; pushUndo(); b.on = b.on === false; sync(); });
$('#ctl').addEventListener('input', e => {
  if (e.target.id === 'cK') R.knob = e.target.value / 100;
  if (e.target.id === 'cL') R.light = e.target.value / 100;
  if (e.target.id === 'cD') R.dist = +e.target.value;
  if (e.target.id === 'cF') R.floor = e.target.value / 100;
  ctlOut();
});
$('#ctl').addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (!b) return; e.preventDefault(); pressBtn(b.dataset.hold, true); try { b.setPointerCapture(e.pointerId); } catch (err) {} });
// released anywhere, or the window loses focus: let go (a 3D press is released by the scene's own handler)
const letGo = () => { for (const id of [...pressed]) if (id !== held3d) pressBtn(id, false); };
for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, letGo);
$('#ctl').addEventListener('keydown', e => { const b = e.target.closest('[data-hold]'); if (b && (e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); pressBtn(b.dataset.hold, true); } });
$('#ctl').addEventListener('keyup', e => { const b = e.target.closest('[data-hold]'); if (b && (e.key === ' ' || e.key === 'Enter')) pressBtn(b.dataset.hold, false); });

/* ---------- code editor ---------- */
const code = $('#code'), gut = $('#gut');
function gutter() { const n = code.value.split('\n').length; let s = ''; for (let i = 1; i <= n; i++) s += i + '\n'; gut.textContent = s; gut.scrollTop = code.scrollTop; }
code.addEventListener('input', () => { ST.code = code.value; gutter(); save(); });
code.addEventListener('scroll', () => { gut.scrollTop = code.scrollTop; });
code.addEventListener('keydown', e => {
  if (e.key !== 'Tab') return; e.preventDefault();
  const s = code.selectionStart; code.setRangeText('  ', s, code.selectionEnd, 'end'); code.dispatchEvent(new Event('input'));
});
$('#run').addEventListener('click', upload);
$('#stop').addEventListener('click', stop);
$('#serClr').addEventListener('click', () => { R.ser = ''; R.serDirty = true; });

/* ---------- examples, undo, clear, share ---------- */
const W = (from, to, color) => ({ from, to, color });
const EX = {
  blink: { t: 'LED 閃爍（D7）', parts: [{ type: 'led', a: 'c27', k: 'c26', color: 'red' }, { type: 'res', a: 'e26', b: 'f26', ohm: 220 }], wires: [W('U:D7', 'a27', 'green'), W('U:GND.1', 'j26', 'black')], code: BLINK },
  button: { t: '按鈕控制 LED（D2 → D7）', parts: [{ type: 'led', a: 'c27', k: 'c26', color: 'red' }, { type: 'res', a: 'e26', b: 'f26', ohm: 220 }, { type: 'btn', col: 8 }],
    wires: [W('U:D7', 'a27', 'green'), W('U:GND.1', 'j26', 'black'), W('U:D2', 'a8', 'yellow'), W('U:GND.2', 'a6', 'black')],
    code: `void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int b = digitalRead(2);   // 沒按是 1，按下是 0
  Serial.println(b);
  if (b == LOW) {
    digitalWrite(7, HIGH);
  } else {
    digitalWrite(7, LOW);
  }
  delay(100);
}
` },
  knob: { t: '旋鈕調光（A1 → D6）', parts: [{ type: 'led', a: 'c27', k: 'c26', color: 'yellow' }, { type: 'res', a: 'e26', b: 'f26', ohm: 220 }, { type: 'pot', row: 'h', col: 19 }],
    wires: [W('U:D6', 'a27', 'green'), W('U:GND.1', 'j26', 'black'), W('U:GND.2', 'j21', 'black'), W('U:A1', 'j19', 'blue'), W('U:5V', 'j17', 'red')],
    code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  int k = analogRead(A1);            // 0 ~ 1023
  int b = map(k, 0, 1023, 0, 255);   // 換成 0 ~ 255
  analogWrite(6, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(" B=");
  Serial.println(b);
  delay(100);
}
` },
  sonic: { t: '超音波量距離（Trig D10、Echo D9）', parts: [{ type: 'hc', row: 'a', col: 16, face: -1 }],
    wires: [W('U:5V', 'e13', 'red'), W('U:D10', 'e14', 'yellow'), W('U:D9', 'e15', 'blue'), W('U:GND.2', 'e16', 'black')],
    code: `const int trigPin = 10;
const int echoPin = 9;

void setup() {
  pinMode(trigPin, OUTPUT);
  pinMode(echoPin, INPUT);
  Serial.begin(9600);
}

void loop() {
  digitalWrite(trigPin, LOW);
  delayMicroseconds(2);
  digitalWrite(trigPin, HIGH);
  delayMicroseconds(10);
  digitalWrite(trigPin, LOW);
  long t = pulseIn(echoPin, HIGH);
  float cm = t * 0.0343 / 2;
  Serial.print(cm);
  Serial.println(" cm");
  delay(300);
}
` },
  pblink: { board: 'pico', t: 'Pico：LED 閃爍（GP15）', parts: [{ type: 'led', a: 'b20', k: 'b21', color: 'green' }, { type: 'res', a: 'e21', b: 'f21', ohm: 220 }], wires: [W('j21', 'j18', 'black')],
    code: `void setup() {
  pinMode(15, OUTPUT);
  pinMode(LED_BUILTIN, OUTPUT);   // 板子上的小綠燈（GP25）
}

void loop() {
  digitalWrite(15, HIGH);
  digitalWrite(LED_BUILTIN, LOW);
  delay(500);
  digitalWrite(15, LOW);
  digitalWrite(LED_BUILTIN, HIGH);
  delay(500);
}
` },
  pbutton: { board: 'pico', t: 'Pico：按鈕控制 LED（GP14 → GP15）', parts: [{ type: 'led', a: 'b20', k: 'b21', color: 'green' }, { type: 'res', a: 'e21', b: 'f21', ohm: 220 }, { type: 'btn', col: 26 }],
    wires: [W('j21', 'j18', 'black'), W('a26', 'a19', 'yellow'), W('j24', 'i18', 'black')],
    code: `void setup() {
  pinMode(14, INPUT_PULLUP);
  pinMode(15, OUTPUT);
  Serial.begin(9600);
}

void loop() {
  int b = digitalRead(14);   // 沒按是 1，按下是 0
  Serial.println(b);
  digitalWrite(15, b == LOW ? HIGH : LOW);
  delay(100);
}
` },
  pknob: { board: 'pico', t: 'Pico：旋鈕調光（GP26 → GP15）', parts: [{ type: 'led', a: 'b20', k: 'b21', color: 'green' }, { type: 'res', a: 'e21', b: 'f21', ohm: 220 }, { type: 'pot', row: 'i', col: 27 }],
    wires: [W('j21', 'j18', 'black'), W('j5', 'j25', 'red'), W('j10', 'j27', 'blue'), W('j8', 'j29', 'black')],
    code: `void setup() {
  Serial.begin(9600);
}

void loop() {
  int k = analogRead(A0);            // Pico 的 A0 就是 GP26
  int b = map(k, 0, 1023, 0, 255);
  analogWrite(15, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(" B=");
  Serial.println(b);
  delay(100);
}
` },
  eblink: { board: 'esp32', t: 'ESP32：LED 閃爍（IO23）', parts: [{ type: 'led', a: 'c27', k: 'c26', color: 'blue' }, { type: 'res', a: 'e26', b: 'f26', ohm: 220 }], wires: [W('U:IO23', 'a27', 'green'), W('U:GND.2', 'j26', 'black')],
    code: `void setup() {
  pinMode(23, OUTPUT);
}

void loop() {
  digitalWrite(23, HIGH);
  delay(500);
  digitalWrite(23, LOW);
  delay(500);
}
` },
  ebutton: { board: 'esp32', t: 'ESP32：按鈕控制 LED（IO22 → IO23）', parts: [{ type: 'led', a: 'c27', k: 'c26', color: 'blue' }, { type: 'res', a: 'e26', b: 'f26', ohm: 220 }, { type: 'btn', col: 8 }],
    wires: [W('U:IO23', 'a27', 'green'), W('U:GND.2', 'j26', 'black'), W('U:IO22', 'a8', 'yellow'), W('U:GND.3', 'a6', 'black')],
    code: `void setup() {
  pinMode(22, INPUT_PULLUP);
  pinMode(23, OUTPUT);
  Serial.begin(115200);
}

void loop() {
  int b = digitalRead(22);   // 沒按是 1，按下是 0
  Serial.println(b);
  digitalWrite(23, b == LOW ? HIGH : LOW);
  delay(100);
}
` },
  eknob: { board: 'esp32', t: 'ESP32：旋鈕調光（IO34 → IO23）', parts: [{ type: 'led', a: 'c27', k: 'c26', color: 'blue' }, { type: 'res', a: 'e26', b: 'f26', ohm: 220 }, { type: 'pot', row: 'h', col: 19 }],
    wires: [W('U:IO23', 'a27', 'green'), W('U:GND.2', 'j26', 'black'), W('U:GND.1', 'j21', 'black'), W('U:IO34', 'j19', 'blue'), W('U:3V3', 'j17', 'red')],
    code: `void setup() {
  Serial.begin(115200);
}

void loop() {
  int k = analogRead(34);            // ESP32 是 0 ~ 4095
  int b = map(k, 0, 4095, 0, 255);
  analogWrite(23, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(" B=");
  Serial.println(b);
  delay(100);
}
` },
  melody: { t: '無源蜂鳴器：Do Re Mi（D8）', parts: [{ type: 'pbuz', a: 'e22', b: 'f22' }], wires: [W('U:D8', 'a22', 'green'), W('U:GND.1', 'j22', 'black')],
    code: `int notes[] = {262, 294, 330, 349, 392, 440, 494, 523};

void setup() {
}

void loop() {
  for (int i = 0; i < 8; i++) {
    tone(8, notes[i]);
    delay(300);
    noTone(8);
    delay(50);
  }
  delay(1000);
}
` },
  line: { t: '循線感測器讀值（AO → A0、DO → D2）', parts: [{ id: 'ir', type: 'ir', x: 140, z: -75, rot: 0 }],
    wires: [W('U:5V', 'P:ir.VCC', 'red'), W('U:GND.2', 'P:ir.GND', 'black'), W('U:D2', 'P:ir.DO', 'yellow'), W('U:A0', 'P:ir.AO', 'blue')],
    code: `void setup() {
  pinMode(2, INPUT);
  Serial.begin(9600);
}

void loop() {
  int a = analogRead(A0);    // 白地數字小，黑線數字大
  int d = digitalRead(2);    // 黑線是 1
  Serial.print("A=");
  Serial.print(a);
  Serial.print(" D=");
  Serial.println(d);
  delay(200);
}
` },
  servo: { t: '伺服來回掃（D3）', parts: [{ id: 'sv', type: 'servo', x: 128, z: -70, rot: 0 }],
    wires: [W('U:D3', 'P:sv.SIG', 'orange'), W('U:5V', 'P:sv.VCC', 'red'), W('U:GND.2', 'P:sv.GND', 'black')],
    code: `#include <Servo.h>

Servo myServo;

void setup() {
  myServo.attach(3);
}

void loop() {
  myServo.write(0);
  delay(800);
  myServo.write(90);
  delay(800);
  myServo.write(180);
  delay(800);
}
` },
  motor: { t: 'L298N＋TT 馬達（ENA D11、IN1 D6、IN2 D5）', parts: [{ id: 'drv', type: 'drv', x: 150, z: -5, rot: 1, ja: false }, { id: 'mot', type: 'mot', x: 215, z: -85, rot: 0 }, { id: 'bat', type: 'bat', x: 200, z: 75, rot: 0, on: true }],
    wires: [W('P:mot.A', 'P:drv.OUT1', 'red'), W('P:mot.B', 'P:drv.OUT2', 'black'), W('P:bat.P', 'P:drv.V12', 'red'), W('P:bat.N', 'P:drv.GND', 'black'), W('U:GND.3', 'P:drv.GND', 'blue'),
      W('U:D11', 'P:drv.ENA', 'orange'), W('U:D6', 'P:drv.IN1', 'white'), W('U:D5', 'P:drv.IN2', 'purple')],
    code: `const int ENA = 11;
const int IN1 = 6;
const int IN2 = 5;

void setup() {
  pinMode(ENA, OUTPUT);
  pinMode(IN1, OUTPUT);
  pinMode(IN2, OUTPUT);
}

void loop() {
  digitalWrite(IN1, HIGH);   // 正轉
  digitalWrite(IN2, LOW);
  analogWrite(ENA, 200);
  delay(2000);

  analogWrite(ENA, 0);       // 停
  delay(1000);

  digitalWrite(IN1, LOW);    // 反轉，慢一點
  digitalWrite(IN2, HIGH);
  analogWrite(ENA, 120);
  delay(2000);

  analogWrite(ENA, 0);
  delay(1000);
}
` },
};
$('#ex').insertAdjacentHTML('beforeend', Object.keys(EX).map(k => `<option value="${k}">${esc(EX[k].t)}</option>`).join(''));
function load(o, keepUndo) {
  if (!keepUndo) pushUndo(o.code !== ST.code);
  stop(); pressed.clear();
  ST = clean(o); T.sel = null; T.pend = null; applyBoard();
  code.value = ST.code; gutter(); $('#cerr').hidden = true;
  sync(); setTool('hand');
}
$('#ex').addEventListener('change', e => {
  const x = EX[e.target.value]; e.target.value = ''; if (!x) return;
  let n = 1;
  load({ board: x.board || 'uno', n: 99, parts: x.parts.map(p => Object.assign({ id: 'p' + (n++) }, p)), wires: x.wires.map(w => Object.assign({ id: 'w' + (n++) }, w)), code: x.code });
  setView(x.parts.some(p => TYPES[p.type].desk) ? 'desk' : 'all');
  setState('未執行'); hint('已載入範例。原本的接線和程式按「復原」拿得回來。');
});
function undo() {
  const u = undoStack.pop(); if (!u) return hint('沒有可以復原的步驟。');
  const o = JSON.parse(u.s); if (!u.code) o.code = ST.code;
  load(o, true); hint(u.code ? '已復原，程式也回到那時候的版本。' : '已復原。');
}
$('#undo').addEventListener('click', undo);
$('#clear').addEventListener('click', () => { if (!ST.parts.length && !ST.wires.length) return; load({ board: ST.board, n: 1, parts: [], wires: [], code: ST.code }); hint('已清空。按「復原」可以拿回來。'); });
$('#share').addEventListener('click', async () => {
  const url = location.href.split('#')[0] + '#c=' + b64e(snap());
  try { await navigator.clipboard.writeText(url); hint('連結已複製：貼給別人，打開就是這份接線和程式。'); }
  catch (e) { location.hash = 'c=' + b64e(snap()); hint('已把這份作品放進網址列，請複製網址。'); }
});

/* ---------- switching boards ---------- */
function setBoard(b) {
  if (b === ST.board || !BOARDS[b]) return;
  pushUndo(); stop();
  const before = ST.parts.length + ST.wires.length;
  ST = clean(Object.assign({}, ST, { board: b }));
  const gone = before - ST.parts.length - ST.wires.length;
  applyBoard(); T.sel = null; T.pend = null; sync(); setTool('hand'); setView('all');
  hint(`換成 ${BOARDS[b]}。${gone ? `有 ${gone} 個零件或線接在換掉的板子上，已拿掉（可以復原）。` : ''}${b === 'pico' ? 'Pico 插在麵包板 1～20 欄，每隻腳和同一欄的 a、b 或 i、j 相通。' : b === 'esp32' ? '程式裡的腳位寫 IO 的號碼，例如 IO23 寫 23。' : ''}`);
}
$('#board').addEventListener('change', e => setBoard(e.target.value));

/* ---------- camera ---------- */
/* camera distance that fits a half-width w and half-depth d (mm) in the stage */
function fitR(w, d) { const r = stage.getBoundingClientRect(), a = r.width / Math.max(1, r.height), t = Math.tan(15 * Math.PI / 180); return Math.min(880, Math.max(70, w / (t * a), d / t * 1.25)); }
const AREA = { all: { c: V(-2, 6, 4), w: 100, d: 36 }, bb: { c: V(40, 8, 0), w: 46, d: 30 }, uno: { c: V(-47.5, 10, 0), w: 42, d: 30 }, desk: { c: V(45, 6, -5), w: 215, d: 125 } };
function areaOf(a) {
  if (isPico()) { if (a === 'uno') return null; if (a === 'all') return { c: V(52, 6, 2), w: 72, d: 36 }; }
  if (isEsp() && a === 'uno') return { c: V(ESP.cx, 10, 0), w: 36, d: 24 };
  if (AREA[a]) return AREA[a];
  const p = ST.parts.find(x => 'p:' + x.id === a); if (!p) return null;
  const b = built.get(p.id), ks = b && b.obj.sockets ? Object.values(b.obj.sockets) : [];
  // centre between the body and its sockets, so the servo's plug at the end of its lead is in view too
  let x0 = p.x, x1 = p.x, z0 = p.z, z1 = p.z; for (const k of ks) { x0 = Math.min(x0, k.x); x1 = Math.max(x1, k.x); z0 = Math.min(z0, k.z); z1 = Math.max(z1, k.z); }
  return { c: V((x0 + x1) / 2, 10, (z0 + z1) / 2), w: Math.max(24, (x1 - x0) / 2 + 8), d: Math.max(16, (z1 - z0) / 2 + 3) };
}
const VIEW = { area: 'all', top: false };
function setView(area, top) {
  if (area) VIEW.area = area; if (top !== undefined) VIEW.top = top;
  let A = areaOf(VIEW.area); if (!A) { VIEW.area = 'all'; A = areaOf('all'); }
  makeTags();
  S.focus(A.c, fitR(A.w, A.d), 0, VIEW.top ? .13 : .72);
  document.querySelectorAll('#views [data-area]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.area === VIEW.area)));
  $('#vTop').setAttribute('aria-pressed', String(VIEW.top));
}
$('#views').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.area) setView(b.dataset.area); else setView(null, !VIEW.top); });
const narrow = () => stage.getBoundingClientRect().width < 640;
/* pin names over the UNO headers while the camera is on the UNO: from above the printed names cannot be seen */
let pinTags = [];
function makeTags() {
  for (const t of pinTags) t.el.remove(); pinTags = [];
  const tag = (text, id, dy) => { const el = document.createElement('div'); el.className = id.startsWith('P:') ? 'pt s' : 'pt'; el.textContent = text; stage.appendChild(el); pinTags.push({ el, id, dy }); };
  if (VIEW.area === 'uno') HOLES.filter(h => h.set === 'uno').forEach((h, i) => {
    const n = isEsp() ? h.id.slice(2).replace(/\.\d$/, '') : holeName(h.id), back = holePos(h.id).z < 0;      // the header at the back has its names above, the one in front below
    tag(n === 'GND' ? 'G' : n === '3.3V' ? '3V' : n === 'VIN' ? 'Vin' : isEsp() ? n.replace(/^IO/, '') : n.replace(/^D/, ''), h.id, (back ? -1 : 1) * (i % 2 ? 24 : 11));
  });
  if (isPico() && (VIEW.area === 'bb' || VIEW.area === 'all')) for (let i = 0; i < 20; i++) for (const [r, names, sg] of [['c', PICO.top, 1], ['h', PICO.bot, -1]]) {      // names sit on the Pico itself, so the holes beside it stay in view
    const n = names[i], t = n === 'GND' ? 'G' : n === 'VBUS' ? '5V' : n === 'VSYS' ? 'Vs' : n === '3V3' ? '3V' : n === '3V3_EN' ? 'EN' : n === 'ADC_VREF' ? 'Rf' : n === 'RUN' ? 'Rn' : n.replace('GP', '');
    tag(t, r + (i + 1), sg * (i % 2 ? 22 : 10));
  }
  const p = ST.parts.find(x => 'p:' + x.id === VIEW.area);
  if (p) TYPES[p.type].socks.forEach((n, i) => tag((SOCK_TAG[p.type] && SOCK_TAG[p.type][n]) || n, 'P:' + p.id + '.' + n, i % 2 ? -26 : -13));
}
function placePinTags() {
  for (const t of pinTags) {
    const v = holeV(t.id), p = S.project(v); let dx = 0, dy = t.dy;
    const k = t.id.startsWith('P:') && sockOf(t.id);
    if (k) {
      // push the name outward, the way the terminal faces; header pins point up, so they borrow the edge they stand on
      let w = V(k.dir.x, 0, k.dir.z);
      if (w.lengthSq() < .04) { const b = built.get(t.id.slice(2).split('.')[0]), e = b && b.obj.sockets.V12; w = e ? V(e.dir.x, 0, e.dir.z) : V(0, 0, 1); }
      const q = S.project(v.clone().addScaledVector(w.normalize(), 10)), ax = q.x - p.x, ay = q.y - p.y;
      if (Math.abs(ax) > Math.abs(ay)) { dx = Math.sign(ax) * (t.el.offsetWidth / 2 + 9); dy = 0; } else dy = Math.sign(ay || -1) * Math.abs(t.dy);
    }
    t.el.style.transform = `translate(${p.x + dx}px, ${p.y + dy}px) translate(-50%, -50%)`;
  }
}
function layout() { document.getElementById('app').style.setProperty('--hh', $('#topbar').offsetHeight + 'px'); S.resize(); }
addEventListener('resize', layout);

/* ---------- start ---------- */
(function start() {
  let o = null, mine = null, fromLink = false;
  try { mine = JSON.parse(localStorage.getItem(KEY)); } catch (e) { mine = null; }
  const m = /[#&]c=([\w-]+)/.exec(location.hash);
  if (m) { try { o = JSON.parse(b64d(m[1])); } catch (e) { o = null; } fromLink = valid(o); }
  if (fromLink) {
    // the link is opened once: without this, every reload would bring the link back over whatever was built since
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    // and what this browser had saved goes on the undo stack instead of being overwritten without a trace
    if (valid(mine)) { const keep = JSON.stringify(clean(mine)); if (keep !== JSON.stringify(clean(JSON.parse(JSON.stringify(o))))) undoStack.push({ s: keep, code: true }); }
  } else o = mine;
  if (valid(o)) ST = clean(o);
  code.value = ST.code; gutter(); applyBoard();
  layout();
  setView('all', false);
  sync(); setTool('hand');
  if (fromLink) hint(undoStack.length ? '已打開連結裡的作品。你原本存在這台的作品，按「復原」拿得回來。' : '已打開連結裡的作品。');
  else if (!ST.parts.length && !ST.wires.length) hint('空的板子。選下面的零件開始，或從「載入範例」看一個接好的。');
  window.__free = { S, R, get ST() { return ST; }, T, HOLES, holeV, built, pico, esp };     // for testing from the console
  requestAnimationFrame(frame);
})();
})();
