/* UNO 自由組裝 · UNO Free Build (prototype)
   The student places parts on the breadboard, pulls jumper wires and writes a sketch.
   3D parts, the circuit and the interpreter all come from ../shared/arduino/.
   State is plain data (ST); the 3D scene is rebuilt from it by sync(). */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'uno-free-v1';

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
  ldr:    { name: '光敏電阻', two: true, min: 2, max: 8, legs: ['第一隻腳', '第二隻腳'], far: '光敏電阻的兩隻腳最多分開 3 格。' },
  btn:    { name: '按鈕', tip: '點溝旁邊的孔，按鈕會跨在溝上（e、f 兩排）。' },
  pot:    { name: '可變電阻', tip: '點中間腳（訊號）要插的孔；左右兩腳各隔一格。' },
  hc:     { name: '超音波 HC-SR04', tip: '點一個孔，四隻腳會插在同一排相鄰的四個孔。' },
};
const TOOL_ORDER = ['hand', 'wire', '|', 'led', 'res', 'buzzer', 'btn', 'pot', 'ldr', 'hc'];
const TOOL_NAME = { hand: '✋ 選取', wire: '╱ 導線' };

/* holes each part occupies: { pinName: holeId } (pin names are the ones circuit.js expects) */
function pinsOf(p) {
  switch (p.type) {
    case 'led': return { A: p.a, K: p.k };
    case 'res': case 'ldr': return { 1: p.a, 2: p.b };
    case 'buzzer': return { '+': p.a, '-': p.b };
    case 'btn': return { A1: 'e' + p.col, A2: 'f' + p.col, B1: 'e' + (p.col - 2), B2: 'f' + (p.col - 2) };
    case 'pot': return { A: p.row + (p.col + 2), W: p.row + p.col, B: p.row + (p.col - 2) };
    case 'hc': { const n = p.face < 0 ? ['GND', 'Echo', 'Trig', 'VCC'] : ['VCC', 'Trig', 'Echo', 'GND']; const o = {}; n.forEach((k, i) => o[k] = p.row + (p.col - i)); return o; }
  }
  return {};
}
const PIN_ZH = { A: '長腳＋', K: '短腳－', '+': '長腳＋', '-': '短腳－', 1: '腳 1', 2: '腳 2', A1: '左上', A2: '左下', B1: '右上', B2: '右下', W: '中間', VCC: 'VCC', Trig: 'Trig', Echo: 'Echo', GND: 'GND' };
function pinLabel(p, n) { if (p.type === 'pot') return { A: '一側', W: '中間', B: '另一側' }[n]; return PIN_ZH[n] || n; }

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
let ST = { n: 1, parts: [], wires: [], code: BLINK };
const T = { tool: 'hand', pend: null, sel: null, wireColor: null, ledColor: 'red', ohm: 220 };
const undoStack = [];
const snap = () => JSON.stringify(ST);
function pushUndo() { undoStack.push(snap()); if (undoStack.length > 60) undoStack.shift(); }
function save() { try { localStorage.setItem(KEY, snap()); } catch (e) {} }
function valid(o) { return o && Array.isArray(o.parts) && Array.isArray(o.wires) && typeof o.code === 'string'; }
function clean(o) {
  // keep only items whose holes exist, so a hand-edited link cannot break the page
  const ok = h => typeof h === 'string' && !!holePos(h);
  const parts = o.parts.filter(p => p && TYPES[p.type] && typeof p.id === 'string' && Object.values(pinsOf(p)).every(ok)).slice(0, 60);
  const wires = o.wires.filter(w => w && typeof w.id === 'string' && ok(w.from) && ok(w.to)).slice(0, 80)
    .map(w => ({ id: w.id, from: w.from, to: w.to, color: COLORS.includes(w.color) ? w.color : 'green' }));
  parts.forEach(p => { if (p.type === 'led' && !LED_COLORS.includes(p.color)) p.color = 'red'; if (p.type === 'res') p.ohm = OHMS.includes(p.ohm) ? p.ohm : 220; if (p.type === 'hc') p.face = p.face < 0 ? -1 : 1; });
  return { n: Math.max(1, o.n | 0, parts.length + wires.length + 1), parts, wires, code: o.code.slice(0, 20000) };
}
const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));

/* ---------- scene ---------- */
const hooks = {
  down(e) {   // while a sketch runs or not: pressing a button part with the finger or mouse holds it down
    if (T.tool !== 'hand') return false;
    const id = hitItem(e); const p = id && ST.parts.find(x => x.id === id);
    if (p && p.type === 'btn') { pressBtn(id, true); held3d = id; return true; }
    return false;
  },
  drag() {},
  up() { if (held3d) { pressBtn(held3d, false); held3d = null; } },
};
let held3d = null;
Scene3D.hooks = hooks;
const stage = $('#stage'), cv = $('#cv');
const S = Scene3D.init(cv, stage, { desk: true, uno: true, breadboard: true, lab: false });
const V = S.V;
S.usb.visible = true;
const built = new Map();     // id → { sig, obj, kind }

/* every hole a leg or a wire end can go into */
const HOLES = [];
(function () {
  const add = (id, set) => { const h = holePos(id); HOLES.push({ id, v: V(h.x, h.y, h.z), set }); };
  for (let c = 1; c <= 30; c++) for (const r of 'abcdefghij') add(r + c, 'bb');
  for (const k of ['T+', 'T-', 'B+', 'B-']) for (let c = 1; c <= 30; c++) if (c % 6) add(k + c, 'rail');
  for (const n of ['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6', 'D7', 'D8', 'D9', 'D10', 'D11', 'D12', 'D13', 'GND.1', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', '3V3', '5V', 'GND.2', 'GND.3', 'VIN']) add('U:' + n, 'uno');
})();
const holeV = id => { const h = holePos(id); return V(h.x, h.y, h.z); };
const fullName = id => { const h = holePos(id); return h.kind === 'uno' ? 'UNO ' + holeName(id) : holeName(id); };

function nearestHole(e, sets, usedOnly) {
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  let best = null, bd = e.pointerType === 'touch' ? 30 : 20;
  for (const h of HOLES) {
    if (!sets.includes(h.set) || usedOnly && !occupant(h.id)) continue;
    const p = S.project(h.v); if (!p.vis) continue;
    const d = Math.hypot(p.x - x, p.y - y);
    if (d < bd) { bd = d; best = h; }
  }
  return best ? best.id : null;
}
function occupant(hole) {
  for (const p of ST.parts) if (Object.values(pinsOf(p)).includes(hole)) return p.id;
  for (const w of ST.wires) if (w.from === hole || w.to === hole) return w.id;
  return null;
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
  if (hover && hover !== T.pend) list.push({ v: holeV(hover), color: occupant(hover) && T.tool !== 'hand' ? '#8b877e' : '#c8452e' });
  showRings(list);
}
const item = id => ST.parts.find(p => p.id === id) || ST.wires.find(w => w.id === id) || null;
const holesOfItem = it => it.from ? [it.from, it.to] : Object.values(pinsOf(it));

/* build or rebuild what changed */
function buildPart(p) {
  const B = S.build, q = pinsOf(p);
  switch (p.type) {
    case 'led': return B.led({ a: p.a, k: p.k, color: p.color });
    case 'res': return B.res({ a: p.a, b: p.b, ohm: p.ohm });
    case 'buzzer': return B.buzzer({ p: p.a, n: p.b });
    case 'ldr': return B.ldr({ a: p.a, b: p.b });
    case 'btn': return B.btn({ pa1: q.A1, pa2: q.A2, pb1: q.B1, pb2: q.B2 });
    case 'pot': return B.pot({ a: q.A, w: q.W, b: q.B });
    case 'hc': return B.hc({ cols: [p.col, p.col - 1, p.col - 2, p.col - 3], row: p.row, face: p.face });
  }
}
function dispose(o) { o.traverse(m => { if (m.geometry && m.geometry !== ringGeo) m.geometry.dispose(); }); }
function sync() {
  const want = new Map();
  for (const p of ST.parts) want.set(p.id, { sig: JSON.stringify(p), make: () => buildPart(p), kind: 'part' });
  ST.wires.forEach((w, i) => want.set(w.id, { sig: JSON.stringify(w), make: () => S.build.wire({ from: w.from, to: w.to, color: w.color, lift: (i % 4) * 4 }, {}), kind: 'wire' }));
  for (const [id, b] of built) if (!want.has(id) || want.get(id).sig !== b.sig) { S.partsGroup.remove(b.obj.group); dispose(b.obj.group); built.delete(id); }
  for (const [id, w] of want) if (!built.has(id)) {
    const obj = w.make(); obj.group.userData.item = id; S.partsGroup.add(obj.group);
    built.set(id, { sig: w.sig, obj, kind: w.kind });
  }
  if (T.sel && !item(T.sel)) T.sel = null;
  for (const id of [...pressed]) if (!item(id)) pressed.delete(id);
  rewire(); refreshRings(); renderSel(); renderCtl(); renderChecks(); save();
}

/* ---------- circuit and running ---------- */
const R = { hw: null, m: null, running: false, knob: .5, light: .8, dist: 20, ser: '', serDirty: false, noRes: false, last: performance.now() };
const pressed = new Set();
const keyOf = id => id.startsWith('P:') ? id : holePos(id).key;
function makeCircuit() {
  const old = R.hw ? R.hw.c.parts : [];
  const parts = ST.parts.map(p => {
    const o = old.find(x => x.id === p.id);
    return { id: p.id, type: p.type, pins: pinsOf(p), color: p.color, ohm: p.ohm, pressed: pressed.has(p.id), lastFall: o && o.lastFall !== undefined ? o.lastFall : -1 };
  });
  return Circuit.build(parts, ST.wires.map(w => ({ from: w.from, to: w.to })), keyOf);
}
const hwOpts = () => ({ usb: true, onSerial: s => { R.ser += s; if (R.ser.length > 12000) R.ser = R.ser.slice(-9000); R.serDirty = true; }, distance: () => R.dist, light: () => R.light, knob: () => R.knob });
function rewire() { if (R.hw) R.hw.c = makeCircuit(); else R.hw = new Circuit.HW(makeCircuit(), hwOpts()); }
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
  try { prog = Interp.compile(ST.code); }
  catch (e) {
    $('#cerr').hidden = false;
    $('#cerr').innerHTML = `第 ${e.line || '?'} 行：${esc(e.zh || e.message)}<br><small>Compilation error, line ${e.line || '?'}: ${esc(e.en || e.message)}${R.running ? '<br>上傳失敗，板子上還在跑上一支程式。' : ''}</small>`;
    return false;
  }
  R.hw = null; rewire();
  R.m = new Interp.Machine(prog, R.hw);
  R.running = true; R.ser = ''; R.serDirty = true; R.noRes = false;
  setState('執行中');
  initAudio();
  return true;
}
function stop() {
  R.m = null; R.running = false; R.hw = null; rewire(); setState('已停止'); setBuzz(false);
}

/* sound: the active buzzer's fixed tone */
let actx = null, gain = null, buzzing = false;
function initAudio() {
  if (actx) { if (actx.state === 'suspended') actx.resume(); return; }
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    const osc = actx.createOscillator(); osc.type = 'square'; osc.frequency.value = 2400;
    const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3800;
    gain = actx.createGain(); gain.gain.value = 0;
    osc.connect(f); f.connect(gain); gain.connect(actx.destination); osc.start();
  } catch (e) { actx = null; }
}
function setBuzz(on) {
  if (!gain) { buzzing = false; return; }
  if (on === buzzing) return; buzzing = on;
  const t = actx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(on ? .04 : 0, t, .004);
}

/* ---------- checks: what a teacher would point at ---------- */
function staticChecks() {
  const c = R.hw.c, out = [];
  if (c.net('U:5V') === c.net('U:GND') || c.net('U:3V3') === c.net('U:GND')) out.push('5V（或 3.3V）和 GND 直接接在一起了：這是短路，實體板子會斷電或發燙。');
  if (c.net('U:5V') === c.net('U:3V3')) out.push('5V 和 3.3V 接在一起了。');
  for (const p of ST.parts) {
    const q = pinsOf(p), n = TYPES[p.type].name;
    if (TYPES[p.type].two) { const [a, b] = Object.values(q); if (c.net(keyOf(a)) === c.net(keyOf(b))) out.push(`${n}（${holeName(a)}、${holeName(b)}）的兩隻腳插在相通的孔裡，等於沒有接。`); }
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
function runtimeChecks(out) {
  const msgs = [];
  for (const p of ST.parts) {
    const o = out[p.id] || {};
    if (p.type === 'led' && o.noRes) R.noRes = true;
    if (p.type === 'hc' && !o.powered && R.m) msgs.push('超音波沒有電：VCC 要接 5V、GND 要接 GND。');
  }
  if (R.noRes) msgs.push('有 LED 沒有串電阻就亮了：實體上 LED 或腳位會燒壞，請串一顆 220Ω。');
  if (R.hw.warn.has('short')) msgs.push('有兩支輸出腳接在一起，而且一高一低：這是短路。');
  for (const w of R.hw.warn) if (w.startsWith('nomode:')) msgs.push(`D${w.slice(7)} 沒有先 pinMode(${w.slice(7)}, OUTPUT) 就 digitalWrite 了。`);
  if (R.m && R.m.error) msgs.push(`第 ${R.m.error.line || '?'} 行執行錯誤：${R.m.error.zh}`);
  return msgs;
}

/* ---------- frame ---------- */
function frame(now) {
  const dt = Math.min(.1, (now - R.last) / 1000); R.last = now;
  if (R.m && R.running && !R.m.done) R.m.run(R.m.t + dt * 1e6, { maxSteps: 250000 });
  if (R.m && R.m.done && R.running) { R.running = false; setState(R.m.error ? '執行錯誤' : '程式結束'); }
  const out = R.hw.outputs(dt * 1e6);
  let buzz = false;
  for (const p of ST.parts) {
    const b = built.get(p.id); if (!b) continue; const o = out[p.id] || {}, ob = b.obj;
    if (p.type === 'led') { const br = o.on ? (o.b !== undefined ? o.b : 1) : 0; ob.mat.emissiveIntensity = 6 * br; ob.spr.material.opacity = br; ob.light.intensity = 2.2 * br; }
    else if (p.type === 'buzzer') {
      if (o.on) buzz = true;
      ob.waves.forEach((w, i) => { if (!o.on) { w.material.opacity = 0; return; } const ph = ((now / 600) + i / 3) % 1; w.scale.setScalar(1 + ph * 1.4); w.position.y = BB.h + 11.5 + ph * 6; w.material.opacity = .7 * (1 - ph); });
    }
    else if (p.type === 'ldr') ob.shade.material.opacity = (1 - R.light) * .75;
    else if (p.type === 'pot') ob.knob.rotation.y = -(R.knob - .5) * 1.5 * Math.PI;
  }
  setBuzz(buzz && !!R.m);
  S.ledON.emissiveIntensity = 2.2;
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
let pinsHtml = '';
function renderPins() {
  const hw = R.hw; let h = '';
  for (let p = 2; p <= 13; p++) {
    const m = hw.mode[p]; if (m === undefined) continue;
    const v = m === 1 ? (hw.pwm[p] !== undefined ? '~' + hw.pwm[p] : hw.out[p] ? 'HIGH' : 'LOW') : m === 3 ? 'servo' : (hw.level(hw.netOfPin(p)) === 0 ? 'LOW' : m === 2 || hw.level(hw.netOfPin(p)) === 1 ? 'HIGH' : '?');
    h += `<span class="${m === 1 && hw.out[p] ? 'hi' : ''}"><b>D${p}</b>${v}</span>`;
  }
  if (!h) h = '<span style="grid-column:1/-1;border:0;color:var(--ink-3)">程式用到的腳位會列在這裡。</span>';
  if (h !== pinsHtml) { pinsHtml = h; $('#pinsv').innerHTML = h; }
}

/* ---------- tools ---------- */
function hint(t, bad) { const el = $('#hint'); el.textContent = t; el.classList.toggle('bad', !!bad); }
function toolHint() {
  const t = T.tool;
  if (t === 'hand') return hint('點零件或線來選取。選下面的零件開始組裝。');
  if (t === 'wire') return hint(T.pend ? `導線：從 ${fullName(T.pend)} 出發，點另一端的孔。${narrow() ? '（右上角可切到麵包板）' : ''}` : '導線：點第一個孔（麵包板或 UNO 腳位）。');
  const ty = TYPES[t];
  if (ty.two) return hint(T.pend ? `${ty.name}：${ty.legs[0]}在 ${holeName(T.pend)}，再點${ty.legs[1]}的孔。` : `${ty.name}：點${ty.legs[0]}要插的孔。`);
  hint(`${ty.name}：${ty.tip}`);
}
function setTool(t) {
  T.tool = t; T.pend = null; hover = null; $('#hl').hidden = true;
  if (t !== 'hand') T.sel = null;
  // on a phone the whole desk is too small to hit one hole: go to the breadboard, seen from above
  if (t !== 'hand' && t !== 'wire' && narrow() && VIEW.area === 'all') setView('bb', true);
  if (t === 'wire' && narrow() && VIEW.area === 'all') setView('uno', true);
  document.querySelectorAll('#tools [data-tool]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tool === t)));
  toolHint(); refreshRings(); renderSel();
}
$('#tools').innerHTML = TOOL_ORDER.map(t => t === '|' ? '<i></i>' : `<button type="button" data-tool="${t}" aria-pressed="false">${TOOL_NAME[t] || TYPES[t].name}</button>`).join('');
$('#tools').addEventListener('click', e => { const b = e.target.closest('[data-tool]'); if (b) setTool(b.dataset.tool); });

const dist = (a, b) => { const p = holePos(a), q = holePos(b); return Math.hypot(p.x - q.x, p.z - q.z); };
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
  const busy = Object.values(pinsOf(p)).find(x => occupant(x));
  if (busy) return hint(`放不下：${holeName(busy)} 已經插了東西。`, true);
  pushUndo(); p.id = newId('p'); ST.parts.push(p); T.sel = null; sync(); toolHint();
}
function onTap(e) {
  const t = T.tool;
  if (t === 'hand') {
    let id = hitItem(e);
    if (!id) { const h = nearestHole(e, ['bb', 'rail', 'uno'], true); if (h) id = occupant(h); }
    T.sel = id || null; refreshRings(); renderSel();
    if (id) hint('已選取。右邊（手機在下面）可以改或刪除。'); else toolHint();
    return;
  }
  const ty = TYPES[t];
  const h = nearestHole(e, t === 'wire' ? ['bb', 'rail', 'uno'] : ty.two ? ['bb', 'rail'] : ['bb']);
  if (!h) return hint('沒有點到孔。放大一點，或按「俯視」再點。', true);
  if (!ty || ty.two) {
    if (T.pend === h) { T.pend = null; refreshRings(); return toolHint(); }
    if (occupant(h)) return hint(`${fullName(h)} 已經插了東西，一個孔只能插一隻腳。`, true);
    if (!T.pend) { T.pend = h; refreshRings(); return toolHint(); }
    const a = T.pend;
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
  if (held3d) return;
  if (moved < 8 && dtm < 600) onTap(e);
});
cv.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || e.buttons) return;
  const t = T.tool, ty = TYPES[t];
  const h = nearestHole(e, t === 'wire' || t === 'hand' ? ['bb', 'rail', 'uno'] : ty.two ? ['bb', 'rail'] : ['bb']);
  if (h === hover) return; hover = h;
  const el = $('#hl'); el.hidden = !h; if (h) el.textContent = fullName(h);
  refreshRings();
});
cv.addEventListener('pointerleave', () => { hover = null; $('#hl').hidden = true; refreshRings(); });

/* ---------- selected item ---------- */
function renderSel() {
  const el = $('#sel'), it = T.sel && item(T.sel);
  if (!it) {
    if (T.tool === 'wire') { el.innerHTML = `<b>導線顏色</b><div class="row" style="margin-top:6px"><button type="button" class="btn" data-wc="" aria-pressed="${!T.wireColor}">自動</button>${COLORS.map(c => `<button type="button" class="sw" data-wc="${c}" aria-pressed="${T.wireColor === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('')}</div><div class="pins">自動：接 5V 用紅色、接 GND 用黑色，其他輪流換色。</div>`; return; }
    if (T.tool === 'led') { el.innerHTML = `<b>LED 顏色</b><div class="row" style="margin-top:6px">${LED_COLORS.map(c => `<button type="button" class="sw" data-lc="${c}" aria-pressed="${T.ledColor === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('')}</div>`; return; }
    if (T.tool === 'res') { el.innerHTML = `<b>電阻阻值</b><div class="row" style="margin-top:6px">${OHMS.map(o => `<button type="button" class="btn" data-oh="${o}" aria-pressed="${T.ohm === o}">${ohmName(o)}</button>`).join('')}</div>`; return; }
    el.innerHTML = `<span style="color:var(--ink-3)">還沒選取。板子上有 ${ST.parts.length} 個零件、${ST.wires.length} 條線。</span>`; return;
  }
  let h = '';
  if (it.from) {
    h = `<b>導線</b><div class="pins">${esc(fullName(it.from))} ↔ ${esc(fullName(it.to))}</div><div class="row">${COLORS.map(c => `<button type="button" class="sw" data-set="color" data-v="${c}" aria-pressed="${it.color === c}" aria-label="${c}" style="background:${CSS_COL[c]}"></button>`).join('')}</div>`;
  } else {
    const q = pinsOf(it);
    h = `<b>${TYPES[it.type].name}${it.type === 'res' ? ' ' + ohmName(it.ohm) : ''}</b><div class="pins">${Object.keys(q).map(n => `${pinLabel(it, n)} ${holeName(q[n])}`).join(' · ')}</div><div class="row">`;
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
  const it = T.sel && item(T.sel); if (!it) return;
  if (b.dataset.act === 'del') return removeSel();
  pushUndo();
  if (b.dataset.set) it[b.dataset.set] = b.dataset.set === 'ohm' ? +b.dataset.v : b.dataset.v;
  if (b.dataset.act === 'flip') { if (it.type === 'led') [it.a, it.k] = [it.k, it.a]; else [it.a, it.b] = [it.b, it.a]; }
  if (b.dataset.act === 'face') it.face = -it.face;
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
  const sig = [has('pot'), has('ldr'), has('hc'), btns.map(b => b.id)].join();
  if (sig === ctlSig) return; ctlSig = sig;
  let h = '';
  if (btns.length) h += `<div class="row">${btns.map((b, i) => `<button type="button" class="btn hold" data-hold="${b.id}" aria-pressed="false">按住 按鈕${btns.length > 1 ? ' ' + (i + 1) + '（' + (b.col - 2) + '～' + b.col + ' 欄）' : ''}</button>`).join('')}</div><div class="pins" style="font:400 12px var(--mono);color:var(--ink-3)">也可以直接按 3D 裡的按鈕。</div>`;
  h += '<div class="ctl">';
  if (has('pot')) h += `<label for="cK">旋鈕</label><input id="cK" type="range" min="0" max="100" value="${Math.round(R.knob * 100)}"><output id="oK"></output>`;
  if (has('ldr')) h += `<label for="cL">光線</label><input id="cL" type="range" min="0" max="100" value="${Math.round(R.light * 100)}"><output id="oL"></output>`;
  if (has('hc')) h += `<label for="cD">障礙物距離</label><input id="cD" type="range" min="2" max="120" value="${R.dist}"><output id="oD"></output>`;
  h += '</div>';
  $('#ctl').innerHTML = h; $('#ctlBox').hidden = !(btns.length || has('pot') || has('ldr') || has('hc'));
  ctlOut();
}
function ctlOut() {
  const set = (id, t) => { const e = $(id); if (e) e.textContent = t; };
  set('#oK', Math.round(R.knob * 100) + '%'); set('#oL', R.light < .2 ? '暗' : R.light > .7 ? '亮' : '中'); set('#oD', R.dist + ' cm');
}
$('#ctl').addEventListener('input', e => {
  if (e.target.id === 'cK') R.knob = e.target.value / 100;
  if (e.target.id === 'cL') R.light = e.target.value / 100;
  if (e.target.id === 'cD') R.dist = +e.target.value;
  ctlOut();
});
$('#ctl').addEventListener('pointerdown', e => { const b = e.target.closest('[data-hold]'); if (!b) return; e.preventDefault(); pressBtn(b.dataset.hold, true); try { b.setPointerCapture(e.pointerId); } catch (err) {} });
for (const ev of ['pointerup', 'pointercancel']) $('#ctl').addEventListener(ev, e => { const b = e.target.closest('[data-hold]'); if (b) pressBtn(b.dataset.hold, false); });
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
};
$('#ex').insertAdjacentHTML('beforeend', Object.keys(EX).map(k => `<option value="${k}">${esc(EX[k].t)}</option>`).join(''));
function load(o, keepUndo) {
  if (!keepUndo) pushUndo();
  stop(); pressed.clear();
  ST = clean(o); T.sel = null; T.pend = null;
  code.value = ST.code; gutter(); $('#cerr').hidden = true;
  sync(); setTool('hand');
}
$('#ex').addEventListener('change', e => {
  const x = EX[e.target.value]; e.target.value = ''; if (!x) return;
  let n = 1;
  load({ n: 99, parts: x.parts.map(p => Object.assign({ id: 'p' + (n++) }, p)), wires: x.wires.map(w => Object.assign({ id: 'w' + (n++) }, w)), code: x.code });
  setState('未執行');
});
function undo() { const s = undoStack.pop(); if (!s) return hint('沒有可以復原的步驟。'); load(JSON.parse(s), true); }
$('#undo').addEventListener('click', undo);
$('#clear').addEventListener('click', () => { if (!ST.parts.length && !ST.wires.length) return; load({ n: 1, parts: [], wires: [], code: ST.code }); hint('已清空。按「復原」可以拿回來。'); });
$('#share').addEventListener('click', async () => {
  const url = location.href.split('#')[0] + '#c=' + b64e(snap());
  try { await navigator.clipboard.writeText(url); hint('連結已複製：貼給別人，打開就是這份接線和程式。'); }
  catch (e) { location.hash = 'c=' + b64e(snap()); hint('已把這份作品放進網址列，請複製網址。'); }
});

/* ---------- camera ---------- */
/* camera distance that fits a half-width w and half-depth d (mm) in the stage */
function fitR(w, d) { const r = stage.getBoundingClientRect(), a = r.width / Math.max(1, r.height), t = Math.tan(15 * Math.PI / 180); return Math.min(880, Math.max(70, w / (t * a), d / t * 1.25)); }
const AREA = { all: { c: V(-2, 6, 4), w: 100, d: 36 }, bb: { c: V(40, 8, 0), w: 46, d: 30 }, uno: { c: V(-47.5, 10, 0), w: 42, d: 30 } };
const VIEW = { area: 'all', top: false };
function setView(area, top) {
  if (area) VIEW.area = area; if (top !== undefined) VIEW.top = top;
  const A = AREA[VIEW.area];
  S.focus(A.c, fitR(A.w, A.d), 0, VIEW.top ? .13 : .72);
  document.querySelectorAll('#views [data-area]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.area === VIEW.area)));
  $('#vTop').setAttribute('aria-pressed', String(VIEW.top));
}
$('#views').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.area) setView(b.dataset.area); else setView(null, !VIEW.top); });
const narrow = () => stage.getBoundingClientRect().width < 640;
/* pin names over the UNO headers while the camera is on the UNO: from above the printed names cannot be seen */
const pinTags = HOLES.filter(h => h.set === 'uno').map((h, i) => {
  const el = document.createElement('div'); el.className = 'pt'; el.hidden = true;
  const n = holeName(h.id); el.textContent = n === 'GND' ? 'G' : n === '3.3V' ? '3V' : n === 'VIN' ? 'Vin' : n.replace(/^D/, '');
  stage.appendChild(el);
  const back = holePos(h.id).z < 0;      // the digital header is at the back: its names go above, the power header's below
  return { el, v: h.v, dy: (back ? -1 : 1) * (i % 2 ? 24 : 11) };
});
function placePinTags() {
  const on = VIEW.area === 'uno';
  for (const t of pinTags) {
    t.el.hidden = !on; if (!on) continue;
    const p = S.project(t.v); t.el.style.transform = `translate(${p.x}px, ${p.y + t.dy}px) translate(-50%, -50%)`;
  }
}
function layout() { document.getElementById('app').style.setProperty('--hh', $('#topbar').offsetHeight + 'px'); S.resize(); }
addEventListener('resize', layout);

/* ---------- start ---------- */
(function start() {
  let o = null;
  const m = /[#&]c=([\w-]+)/.exec(location.hash);
  if (m) { try { o = JSON.parse(b64d(m[1])); } catch (e) { o = null; } }
  if (!valid(o)) { try { o = JSON.parse(localStorage.getItem(KEY)); } catch (e) { o = null; } }
  if (valid(o)) ST = clean(o);
  code.value = ST.code; gutter();
  layout();
  setView('all', false);
  sync(); setTool('hand');
  if (!ST.parts.length && !ST.wires.length) hint('空的板子。選下面的零件開始，或從「載入範例」看一個接好的。');
  window.__free = { S, R, get ST() { return ST; }, T, HOLES, holeV, built };     // for testing from the console
  requestAnimationFrame(frame);
})();
})();
