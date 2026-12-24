/* ArduBot line racer: the page. 3D view, instruments, sliders, lap list and settings code.
   The physics and the on-board controller live in core.js; the courses in tracks.js. */
(function () {
'use strict';
const $ = s => document.querySelector(s), $$ = s => Array.from(document.querySelectorAll(s));
const R = Racer, TR = ARDUBOT_TRACKS, CAR = R.CAR;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
TR.forEach(R.prepTrack);

/* ================= 3D ================= */
const stage = $('#stage'), renderer = new THREE.WebGLRenderer({ canvas: $('#gl'), antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2)); renderer.outputEncoding = THREE.sRGBEncoding;
const lin = c => new THREE.Color(c).convertSRGBToLinear();                 /* colours are written as seen on screen */
const scene = new THREE.Scene(); scene.background = lin(0x0d0d0c);
const cam = new THREE.PerspectiveCamera(52, 1, .01, 80);
scene.add(new THREE.HemisphereLight(0xffffff, 0x55554f, .95));
const sun = new THREE.DirectionalLight(0xffffff, .75); sun.position.set(1.5, 4, 1); scene.add(sun);
const std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: lin(c), roughness: .7, metalness: 0 }, o || {}));
const M = {
  pcb: std(0x1f9a4f, { roughness: .55 }), silk: new THREE.MeshBasicMaterial({ color: lin(0xf4f4f0) }), black: std(0x161616, { roughness: .6 }),
  tyre: std(0x1b1b1b, { roughness: .95 }), gear: std(0xf1f0ea, { roughness: .6, flatShading: true }), hub: std(0xd4d4d0),
  steel: std(0xc2c5ca, { roughness: .38, metalness: .25 }), brass: std(0xc79a3a, { roughness: .4, metalness: .3 }), white: std(0xeeeeea),
  cell: std(0x2c7f88, { roughness: .5 }), gate: std(0xbdbab2, { roughness: .8 }),
  ledOff: std(0x5a2018), ledOn: new THREE.MeshBasicMaterial({ color: lin(0xff5a3c) })
};

/* the car, in millimetres: x forward, y up, z to the right */
function buildCar() {
  const g = new THREE.Group(), mm = new THREE.Group(); mm.scale.setScalar(.001); g.add(mm);
  const box = (lx, ly, lz, mat, x, y, z, p) => { const m = new THREE.Mesh(new THREE.BoxGeometry(lx, ly, lz), mat); m.position.set(x, y, z); (p || mm).add(m); return m; };
  const cylZ = (r, len, mat, x, y, z, seg, p) => { const geo = new THREE.CylinderGeometry(r, r, len, seg || 32); geo.rotateX(Math.PI / 2); const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); (p || mm).add(m); return m; };
  const Y0 = 4, YT = 5.6;                                   /* underside and top of the board */
  /* board outline: (forward, sideways) */
  const sh = new THREE.Shape(), a0 = Math.atan2(74.8, 40.4);
  sh.moveTo(-43, -34); sh.lineTo(-43, 34); sh.quadraticCurveTo(-43, 46, -31, 46); sh.lineTo(30, 46); sh.lineTo(36, 52); sh.lineTo(36, 72);
  sh.absarc(-3, 0, 85, a0, -a0, true);
  sh.lineTo(36, -52); sh.lineTo(30, -46); sh.lineTo(-31, -46); sh.quadraticCurveTo(-43, -46, -43, -34);
  const hole = new THREE.Path(), a1 = Math.atan2(43.3, 60);
  hole.moveTo(57, -43); hole.lineTo(57, 43); hole.absarc(-3, 0, 74, a1, -a1, true); hole.lineTo(57, -43); sh.holes.push(hole);
  const pg = new THREE.ExtrudeGeometry(sh, { depth: 1.6, bevelEnabled: false, curveSegments: 40 }); pg.rotateX(-Math.PI / 2);
  /* extrude maps (u, v, d) to (u, d, -v): forward stays x, depth becomes height */
  const pcb = new THREE.Mesh(pg, M.pcb); pcb.position.y = Y0; mm.add(pcb);
  /* silk: sensor dots and the name */
  const dot = (f, l, r) => { const m = new THREE.Mesh(new THREE.CircleGeometry(r || 1.7, 20), M.silk); m.rotation.x = -Math.PI / 2; m.position.set(f, YT + .06, l); mm.add(m); };
  CAR.irDeg.forEach(d => { const a = d * Math.PI / 180; dot(78 * Math.cos(a), 78 * Math.sin(a)); });
  dot(38.5, -70, 2); dot(38.5, 70, 2);
  const tc = document.createElement('canvas'); tc.width = 512; tc.height = 96; const tx = tc.getContext('2d');
  tx.fillStyle = '#f4f4f0'; tx.font = '500 64px "Noto Sans TC", "PingFang TC", sans-serif'; tx.textBaseline = 'middle'; tx.textAlign = 'center'; tx.fillText('龍華 ArduBot', 256, 50);
  const tt = new THREE.CanvasTexture(tc); tt.encoding = THREE.sRGBEncoding; tt.anisotropy = 4;
  const tg = new THREE.PlaneGeometry(46, 8.6); tg.rotateX(-Math.PI / 2); tg.rotateY(-Math.PI / 2);
  const name = new THREE.Mesh(tg, new THREE.MeshBasicMaterial({ map: tt, transparent: true })); name.position.set(26, YT + .06, -3); mm.add(name);
  /* expansion socket, chips, buzzer */
  box(21, 5.5, 54, M.black, 43, YT + 2.75, -1); box(2, 1.2, 40, M.brass, 54.5, YT + .8, -1); box(2, 1.2, 40, M.brass, 31.5, YT + .8, -1);
  box(7, 1.2, 7, M.black, 17, YT + .6, 0).rotation.y = Math.PI / 4; box(5, 1.2, 9, M.black, -5, YT + .6, 0); box(4, 1.4, 10, M.black, 19, YT + .7, -29);
  box(5, 3, 5, M.black, 18, YT + 1.5, -14);
  for (let i = 0; i < 6; i++) cylZ(.9, .4, M.brass, 15, YT + .1, 17 + i * 3.2, 10).rotation.x = Math.PI / 2;
  /* marker LEDs */
  const ledL = box(2, 1, 1.4, M.ledOff, 29, YT + .5, -41), ledR = box(2, 1, 1.4, M.ledOff, 29, YT + .5, 39);
  /* motors: flat-sided can, shaft across the car */
  const ms = new THREE.Shape(), mw = 13, mh = 9.5, rr = 6;
  ms.moveTo(-mw + rr, -mh); ms.lineTo(mw - rr, -mh); ms.quadraticCurveTo(mw, -mh, mw, -mh + rr); ms.lineTo(mw, mh - rr); ms.quadraticCurveTo(mw, mh, mw - rr, mh); ms.lineTo(-mw + rr, mh); ms.quadraticCurveTo(-mw, mh, -mw, mh - rr); ms.lineTo(-mw, -mh + rr); ms.quadraticCurveTo(-mw, -mh, -mw + rr, -mh);
  const AX = YT + mh + .4;                                   /* shaft height = wheel centre */
  for (const s of [-1, 1]) {
    const can = new THREE.Mesh(new THREE.ExtrudeGeometry(ms, { depth: 30, bevelEnabled: false, curveSegments: 8 }), M.steel);
    can.position.set(0, AX, s > 0 ? 17 : -47); mm.add(can);
    box(22, 16, 5, M.white, 0, AX, s * 14.5); cylZ(1, 12, M.steel, 0, AX, s * 53, 10); cylZ(3.6, 6, M.brass, 0, AX, s * 55, 12);
    box(3, 5, .6, M.brass, 9, AX, s * 11.5); box(3, 5, .6, M.brass, -9, AX, s * 11.5);
    for (const f of [-18, 18]) box(9, 13, 5, M.white, f, YT + 6.5, s * 47.5);
  }
  /* wheels: tyre, the white gear that drives it, hub */
  const wheels = [];
  for (const s of [-1, 1]) for (const f of [18, -18]) {
    const w = new THREE.Group(); w.position.set(f, CAR.wheelR * 1000, 0); mm.add(w);
    cylZ(14.5, 16, M.tyre, 0, 0, s * 64, 36, w); cylZ(13.4, 7, M.gear, 0, 0, s * 52.5, 44, w); cylZ(9.5, 16.6, M.hub, 0, 0, s * 64, 24, w); cylZ(1.3, 30, M.brass, 0, 0, s * 58, 10, w);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .4; cylZ(2.2, 7.4, M.pcb, 8 * Math.cos(a), 8 * Math.sin(a), s * 52.5, 10, w).material = M.hub; }
    wheels.push({ g: w, s });
  }
  /* battery holder and cell */
  box(21, 2, 78, M.black, -24.5, YT + 1, 0); box(21, 14, 2.5, M.black, -24.5, YT + 7, -38); box(21, 14, 2.5, M.black, -24.5, YT + 7, 38);
  box(2, 9, 78, M.black, -34, YT + 4.5, 0); box(2, 9, 78, M.black, -15, YT + 4.5, 0);
  cylZ(9, 65, M.cell, -24.5, YT + 11.2, 0, 28); cylZ(8.6, 66.2, M.steel, -24.5, YT + 11.2, 0, 20); cylZ(3, 67.6, M.steel, -24.5, YT + 11.2, .8, 12);
  /* switch, USB, buttons */
  box(5, 4, 14, M.steel, -40, YT + 2, -23); box(3, 3, 4, M.black, -43.5, YT + 2.2, -25);
  box(6.5, 2.8, 8.5, M.steel, -40, YT + 1.4, 0);
  for (const l of [-41, 41]) { box(5, 1.6, 5, M.steel, -37, YT + .8, l); box(2.6, .8, 2.6, M.white, -37, YT + 2, l); }
  /* sensors under the board */
  CAR.irDeg.forEach(d => { const a = d * Math.PI / 180; box(3, 1.4, 2.6, M.black, 78 * Math.cos(a), Y0 - .7, 78 * Math.sin(a)); });
  box(3, 1.4, 2.6, M.black, 38.5, Y0 - .7, -70); box(3, 1.4, 2.6, M.black, 38.5, Y0 - .7, 70);
  return { g, wheels, ledL, ledR };
}
const car = buildCar(); scene.add(car.g);
/* the ghost: the last counted run on this course, driven again beside the new one */
const GHOST = '#b9a2ff', gcar = buildCar(), ghostM = new Map();
gcar.g.traverse(o => { if (!o.material) return; let m = ghostM.get(o.material);
  if (!m) { m = o.material.clone(); m.transparent = true; m.opacity = .42; m.depthWrite = false; m.color.lerp(lin(GHOST), .65); ghostM.set(o.material, m); } o.material = m; });
gcar.g.visible = false; scene.add(gcar.g);

/* board and gates */
const boardC = document.createElement('canvas'), boardTex = new THREE.CanvasTexture(boardC);
boardTex.encoding = THREE.sRGBEncoding; boardTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
const board = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: boardTex })); board.rotation.x = -Math.PI / 2; scene.add(board);
const gates = new THREE.Group(); scene.add(gates);
function label(text) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#ece9e1'; x.font = '400 40px "IBM Plex Mono", monospace'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(text, 128, 34);
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false })); s.scale.set(.2, .05, 1); return s;
}
function gate(T, s, text) {
  const p = T.at(s), g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = -p.th; gates.add(g);
  for (const z of [-.21, .21]) { const m = new THREE.Mesh(new THREE.BoxGeometry(.02, .25, .02), M.gate); m.position.set(0, .125, z); g.add(m); }
  const bar = new THREE.Mesh(new THREE.BoxGeometry(.02, .02, .44), M.gate); bar.position.y = .26; g.add(bar);
  const l = label(text); l.position.y = .31; g.add(l);
}
function paintBoard(T) {
  const ppm = Math.min(640, 4096 / Math.max(T.bw, T.bh)); boardC.width = Math.round(T.bw * ppm); boardC.height = Math.round(T.bh * ppm);
  const x = boardC.getContext('2d'), bg = T.white ? '#151515' : '#ece8de', fg = T.white ? '#f3f1ea' : '#151515';
  x.fillStyle = bg; x.fillRect(0, 0, boardC.width, boardC.height);
  x.setTransform(ppm, 0, 0, ppm, boardC.width / 2, boardC.height / 2); x.strokeStyle = fg; x.lineWidth = R.TAPE; x.lineJoin = 'round'; x.lineCap = 'butt';
  x.beginPath(); for (let i = 0; i < T.n; i++) i ? x.lineTo(T.X[i], T.Z[i]) : x.moveTo(T.X[i], T.Z[i]); if (T.closed) x.closePath(); x.stroke();
  x.beginPath(); for (const m of T.markers) { x.moveTo(m.x1, m.z1); x.lineTo(m.x2, m.z2); } x.stroke();
  x.setTransform(1, 0, 0, 1, 0, 0);
  boardTex.needsUpdate = true; board.scale.set(T.bw, T.bh, 1);
  while (gates.children.length) gates.remove(gates.children[0]);
  gate(T, T.sStart, 'START'); gate(T, T.sGoal, 'GOAL');
}

/* ================= state ================= */
let ti = 0, T = TR[0], sim = R.Sim(T), view = 'chase', slow = 1, tuned = false, camTh = 0, prevState = 'ready';
const P = { kp: 4, kd: 0, base: 80, vb: 4.0 };
const ghosts = {}; let ghostOn = true, trace = [], ghostT = 0;   /* per course: the last counted run with its trace, one row every 10 ms: x, z, heading, distance along the line, error */
const runs = {};                                       /* per course: list of finished runs */
const best = {};
try { const b = JSON.parse(localStorage.getItem('ardubot.best') || '{}'); if (b && typeof b === 'object') Object.assign(best, b); } catch (e) {}
const saveBest = () => { try { localStorage.setItem('ardubot.best', JSON.stringify(best)); } catch (e) {} };

/* ================= ghost ================= */
const ghost = () => ghostOn ? ghosts[T.id] : null;
function record() { trace.push([sim.x, sim.z, sim.th, sim.pos, sim.e]); }
function ghostAt(g, t) {
  const f = clamp(t * 100, 0, g.trace.length - 1), i = Math.floor(f), a = g.trace[i], b = g.trace[Math.min(i + 1, g.trace.length - 1)], u = f - i;
  return { x: a[0] + (b[0] - a[0]) * u, z: a[1] + (b[1] - a[1]) * u, th: a[2] + (b[2] - a[2]) * u };
}
/* row (with fraction) at which the ghost was this far along the line */
function ghostRow(g, pos) {
  const q = g.trace; let a = 0, b = q.length - 1; if (pos <= q[0][3] || pos >= q[b][3]) return -1;
  while (b - a > 1) { const m = (a + b) >> 1; if (q[m][3] <= pos) a = m; else b = m; }
  return a + (pos - q[a][3]) / Math.max(1e-6, q[b][3] - q[a][3]);
}
const signed = (v, n) => { const a = Math.abs(v).toFixed(n); return (+a === 0 ? '±' : v < 0 ? '−' : '+') + a; };
function ghostLine(rec, g) {                                  /* one line for the display over the 3D view */
  if (!g) return '';
  if (rec) return rec.valid ? `比 #${g.n}　${signed(rec.t - g.t, 3)} s<br>偏離 ${signed(rec.dev - g.dev, 1)} mm` : '';
  if (sim.state === 'ready') return `幽靈 #${g.n}　${g.t.toFixed(3)} s`;
  if (sim.state !== 'run' || sim.tStart < 0 || sim.tGoal >= 0) return null;
  const k = ghostRow(g, sim.pos); return k < 0 ? null : `比 #${g.n}　${signed(sim.t - k / 100, 2)} s`;
}

/* ================= instruments ================= */
const mapC = $('#map'), mapX = mapC.getContext('2d'), baseL = document.createElement('canvas'), spdL = document.createElement('canvas');
let mapK = 1, mapOx = 0, mapOz = 0, mapW = 0, mapH = 0, lastIdx = -1;
const mp = (x, z) => [mapOx + x * mapK, mapOz + z * mapK];
function speedColor(v) {
  const t = clamp((v - .4) / 1.4, 0, 1), a = [74, 123, 208], b = [217, 211, 192], c = [226, 84, 59];
  const u = t < .5 ? t * 2 : (t - .5) * 2, p = t < .5 ? a : b, q = t < .5 ? b : c;
  return `rgb(${Math.round(p[0] + (q[0] - p[0]) * u)},${Math.round(p[1] + (q[1] - p[1]) * u)},${Math.round(p[2] + (q[2] - p[2]) * u)})`;
}
function layoutMap() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2), cw = mapC.clientWidth || 300, ch = clamp(Math.round(cw * (T.bh - .3) / (T.bw - .3)), 70, window.innerWidth <= 860 ? 150 : 210);
  mapC.style.height = ch + 'px'; mapW = Math.round(cw * dpr); mapH = Math.round(ch * dpr);
  for (const c of [mapC, baseL, spdL]) { c.width = mapW; c.height = mapH; }
  const pad = 10 * dpr; mapK = Math.min((mapW - 2 * pad) / (T.bw - .6), (mapH - 2 * pad) / (T.bh - .6)); mapOx = mapW / 2; mapOz = mapH / 2;
  const x = baseL.getContext('2d'); x.clearRect(0, 0, mapW, mapH); x.lineJoin = 'round';
  x.strokeStyle = '#4a4843'; x.lineWidth = 1.6 * dpr; x.beginPath();
  for (let i = 0; i < T.n; i++) { const q = mp(T.X[i], T.Z[i]); i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1]); } if (T.closed) x.closePath(); x.stroke();
  x.lineWidth = 1 * dpr;
  for (const m of T.markers) { const a = mp(m.x1, m.z1), b = mp(m.x2, m.z2); x.strokeStyle = m.kind === 'corner' ? '#6d6a63' : '#ece9e1'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); }
  x.fillStyle = '#ece9e1'; x.font = `${10 * dpr}px "IBM Plex Mono", monospace`; x.textAlign = 'center';
  for (const [s, t] of [[T.sStart, 'S'], [T.sGoal, 'G']]) { const p = T.at(s), q = mp(p.x - Math.sin(p.th) * .16, p.z + Math.cos(p.th) * .16); x.fillText(t, q[0], q[1] + 3 * dpr);
    if (!T.white) { const a = mp(p.x - Math.sin(p.th) * .08, p.z + Math.cos(p.th) * .08), b = mp(p.x + Math.sin(p.th) * .08, p.z - Math.cos(p.th) * .08); x.strokeStyle = '#ece9e1'; x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); } }
  clearSpeed();
}
function clearSpeed() { spdL.getContext('2d').clearRect(0, 0, mapW, mapH); lastIdx = -1; }
function paintSpeed() {
  if (sim.tStart < 0 || sim.state === 'ready') return;
  const dpr = Math.min(window.devicePixelRatio || 1, 2), x = spdL.getContext('2d'), n = T.n;
  if (lastIdx < 0) { lastIdx = sim.idx; return; }
  let steps = sim.idx - lastIdx; if (T.closed) { if (steps < -n / 2) steps += n; if (steps > n / 2) steps -= n; }
  if (steps <= 0 || steps > 60) { lastIdx = sim.idx; return; }
  x.lineWidth = 3.2 * dpr; x.lineCap = 'round'; x.strokeStyle = speedColor(Math.hypot(sim.vx, sim.vy));
  x.beginPath(); let q = mp(T.X[lastIdx], T.Z[lastIdx]); x.moveTo(q[0], q[1]);
  for (let k = 1; k <= steps; k++) { const i = (lastIdx + k) % n; q = mp(T.X[i], T.Z[i]); x.lineTo(q[0], q[1]); }
  x.stroke(); lastIdx = sim.idx;
}
function drawMap() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  mapX.clearRect(0, 0, mapW, mapH); mapX.drawImage(baseL, 0, 0); mapX.drawImage(spdL, 0, 0);
  const g = ghost();
  if (g) { const a = ghostAt(g, ghostT), b = mp(a.x, a.z); mapX.fillStyle = GHOST; mapX.beginPath(); mapX.arc(b[0], b[1], 3.4 * dpr, 0, 7); mapX.fill(); }
  const q = mp(sim.x, sim.z); mapX.fillStyle = '#fff'; mapX.beginPath(); mapX.arc(q[0], q[1], 3.4 * dpr, 0, 7); mapX.fill();
  mapX.strokeStyle = '#0d0d0c'; mapX.lineWidth = 1 * dpr; mapX.stroke();
}

/* error trace: the last three seconds */
const wvC = $('#wave'), wvX = wvC.getContext('2d'), WN = 750, wv = new Float32Array(WN), wf = new Uint8Array(WN), wp = new Float32Array(WN); let wh = 0, wcount = 0;
function layoutWave() { const dpr = Math.min(window.devicePixelRatio || 1, 2); wvC.width = Math.round((wvC.clientWidth || 300) * dpr); wvC.height = Math.round((wvC.clientHeight || 96) * dpr); }
function pushWave() { wv[wh] = sim.e; wp[wh] = sim.pos; wf[wh] = sim.cross ? 1 : sim.lost > 0 ? 2 : 0; wh = (wh + 1) % WN; if (wcount < WN) wcount++; }
function drawWave() {
  const w = wvC.width, h = wvC.height, dpr = Math.min(window.devicePixelRatio || 1, 2), x = wvX, y = e => h / 2 - e / 26 * (h / 2 - 4 * dpr);
  x.clearRect(0, 0, w, h);
  x.fillStyle = 'rgba(236,233,225,.06)'; x.fillRect(0, y(9.5), w, y(-9.5) - y(9.5));        /* the tape's own width */
  x.strokeStyle = '#3a3935'; x.lineWidth = 1; x.beginPath(); x.moveTo(0, h / 2); x.lineTo(w, h / 2); x.stroke();
  x.fillStyle = '#6d6a63'; x.font = `${9.5 * dpr}px "IBM Plex Mono", monospace`; x.textAlign = 'left';
  x.fillText('右 +19', 4 * dpr, y(19) + 3 * dpr); x.fillText('左 −19', 4 * dpr, y(-19) + 3 * dpr);
  if (!wcount) return;
  const g = ghost();
  if (g) {                                                                                  /* the ghost's error at the same places on the course */
    x.lineWidth = 1.2 * dpr; x.lineJoin = 'round'; x.strokeStyle = GHOST; x.beginPath(); let on = false;
    for (let k = 0; k < wcount; k++) { const r = ghostRow(g, wp[(wh - wcount + k + WN) % WN]); if (r < 0) { on = false; continue; }
      const i = Math.floor(r), e0 = g.trace[i][4], e = e0 + (g.trace[i + 1][4] - e0) * (r - i), px = w - (wcount - 1 - k) * (w / (WN - 1)); on ? x.lineTo(px, y(e)) : x.moveTo(px, y(e)); on = true; }
    x.stroke();
  }
  x.lineWidth = 1.5 * dpr; x.lineJoin = 'round'; x.strokeStyle = '#ff6b4f'; x.beginPath();
  for (let k = 0; k < wcount; k++) { const i = (wh - wcount + k + WN) % WN, px = w - (wcount - 1 - k) * (w / (WN - 1)); k ? x.lineTo(px, y(wv[i])) : x.moveTo(px, y(wv[i])); }
  x.stroke();
}
/* sensor cells */
const sens = $('#sens');
sens.innerHTML = ['IR-L', '', 'IR5', 'IR4', 'IR3', 'IR2', 'IR1', '', 'IR-R'].map(t => t ? `<div><i>0</i>${t}</div>` : '<div class="gap"></div>').join('');
const cells = $$('#sens i');
function drawSens() {
  const vals = [sim.sl, sim.ir[0], sim.ir[1], sim.ir[2], sim.ir[3], sim.ir[4], sim.sr];
  cells.forEach((c, i) => { const v = clamp(vals[i], 0, 1), g = Math.round(v * 236); c.style.background = `rgb(${g},${g},${Math.round(g * .96)})`; c.style.color = v > .5 ? '#141412' : '#8a867e'; c.textContent = Math.round(v * 99); });
  const bar = (el, out, p) => { const f = clamp(p / 255, -1, 1) * 50; el.style.left = (f >= 0 ? 50 : 50 + f) + '%'; el.style.width = Math.abs(f) + '%'; out.textContent = Math.round(p); };
  bar($('#bL'), $('#oL'), sim.pwmL); bar($('#bR'), $('#oR'), sim.pwmR);
  $('#eNow').textContent = (sim.lost > 0 ? '跟丟 lost' : sim.cross ? '交叉 crossing' : (sim.e >= 0 ? '+' : '−') + Math.abs(sim.e).toFixed(1) + ' mm');
}

/* ================= runs ================= */
const WHY = {
  ok: ['完成', 'Finished'], overrun: ['過了終點，但沒停在兩門之間', 'Past the goal, not stopped between the gates'], early: ['把別的白線當成終點標記，提早停車', 'Took other tape for the goal marker and stopped early'],
  lost: ['跟丟線', 'Lost the line'], out: ['衝出賽道', 'Off the course'], spin: ['甩尾打轉', 'Spun'], stall: ['停住不動，基礎速度太低', 'Stalled: base speed too low'], stop: ['中途停止', 'Stopped']
};
const HINT = {
  start: '先按<b>起跑</b>看波形。來回擺得厲害就加 Kd；彎道跟不上就加 Kp。',
  ok: '跑完了。波形還在擺就加一點 Kd；很穩的話，把基礎速度加 5 到 10 再試。',
  okfast: '跑完了，但有幾個彎已經在打滑。整圈用同一個速度大概就到這裡；再快要靠下一階段的二次走行。',
  lost: '跟丟線：彎道修得不夠快。加 Kp，或把基礎速度降一點。',
  out: '衝出賽道：速度超過這個彎的極限，或修正太慢。先降基礎速度，再加 Kp、Kd。',
  spin: '甩尾：修正太猛或速度太快。加 Kd 壓住擺動，或降基礎速度。',
  early: '車身擺動太大，側邊感測器掃到別的白線。加 Kd 讓車身穩下來。',
  overrun: '沒讀到終點標記就衝過頭了，通常是通過標記時車身還在擺。加 Kd。',
  stall: '基礎速度太低，馬達推不動車。往上加。',
  tuned: '途中動過滑桿的這一趟不列入成績，也沒有代碼。再跑一次。'
};
function setHint(k) { $('#hint').innerHTML = HINT[k] || ''; }
function code() { return R.encode(T.id, P); }
function fmtP(p) { return `Kp ${p.kp} · Kd ${p.kd} · ${p.base} · ${p.vb.toFixed(1)} V`; }
function renderLaps() {
  const L = runs[T.id] || [], b = best[T.id];
  $('#bestO').textContent = b ? `最佳 best ${b.t.toFixed(3)} s` : '';
  $('#laps').innerHTML = L.length ? '<tr class="h"><td></td><td>圈速 Lap</td><td>最大偏離 Max off</td><td></td></tr>' + L.slice(-6).reverse().map(r => {
    const isBest = r.valid && b && Math.abs(b.t - r.t) < 1e-6 && b.code === r.code;
    return `<tr class="${isBest ? 'best' : ''}"><td class="n">#${r.n}</td><td class="t${r.valid ? '' : ' bad'}">${r.valid ? r.t.toFixed(3) + ' s' : esc(WHY[r.why][0])}${r.valid ? '' : (r.timed ? ` (${r.t.toFixed(3)} s)` : '')}</td><td class="d">${r.valid ? r.dev.toFixed(1) + ' mm' : ''}</td><td class="c">${r.code ? `<button data-code="${esc(r.code)}" title="${esc(fmtP(r.p))}">${esc(r.code.replace(/^AB-[A-Z0-9]+-/, ''))}</button>` : ''}</td></tr>`;
  }).join('') : '<tr class="none"><td>還沒有成績。每一趟的結果和參數代碼會列在這裡，點代碼可以叫回那組參數。</td></tr>';
}
let nextGhost = null;                                   /* becomes the ghost when the next run is set up, so the finished picture stays put */
function finish() {
  const r = sim.result(); let why = r.valid ? 'ok' : (sim.why === 'goal' ? 'overrun' : sim.why || 'stop');
  if (!WHY[why]) why = 'stop';
  const L = runs[T.id] || (runs[T.id] = []), rec = { n: (L.length ? L[L.length - 1].n : 0) + 1, valid: r.valid && !tuned, timed: r.timed, t: r.time, dev: r.peak * 1000, why: tuned && r.valid ? 'ok' : why, p: Object.assign({}, P), code: tuned ? '' : code() };
  if (tuned && r.valid) { rec.valid = false; rec.why = 'stop'; }
  L.push(rec);
  const g = ghost(), said = ghostLine(rec, g); $('#hG').innerHTML = said || ''; if (rec.valid) nextGhost = Object.assign({ trace }, rec);
  if (rec.valid && (!best[T.id] || rec.t < best[T.id].t)) { best[T.id] = { t: rec.t, code: rec.code }; saveBest(); }
  const st = $('#hS'); st.className = 'st ' + (rec.valid ? 'good' : 'bad');
  st.textContent = tuned ? '途中調整，不列入 Tuned mid-run' : `${WHY[why][0]} ${WHY[why][1]}`;
  setHint(tuned ? 'tuned' : why === 'ok' ? (sim.slideT > .12 * r.time ? 'okfast' : 'ok') : why);
  renderLaps(); syncGo();
}
function syncGo() {
  const b = $('#goBtn'), running = sim.state === 'run' || sim.state === 'brake';
  b.classList.toggle('stop', running);
  b.innerHTML = running ? '停止<small>STOP</small>' : sim.state === 'ready' ? '起跑<small>START</small>' : '再跑<small>AGAIN</small>';
}
function resetRun() {
  if (nextGhost) { ghosts[T.id] = nextGhost; nextGhost = null; }
  sim.reset(P); trace = []; record(); ghostT = 0; syncGhost(); tuned = false; prevState = 'ready'; camTh = sim.th; wcount = 0; wh = 0; clearSpeed();
  const st = $('#hS'); st.className = 'st'; st.textContent = '準備 Ready'; syncGo();
}
function syncGhost() {
  const g = ghosts[T.id], b = $('#ghostBtn'); b.disabled = !g; b.setAttribute('aria-pressed', String(!!g && ghostOn));
  $('#hG').textContent = sim.state === 'ready' ? ghostLine(null, ghost()) || '' : '';
  $('#waveKey').hidden = !ghost(); if (g) $('#waveKeyN').textContent = `上一趟 #${g.n}　Kp ${g.p.kp} · Kd ${g.p.kd} · ${g.p.base}`;
}
$('#ghostBtn').addEventListener('click', () => { ghostOn = !ghostOn; syncGhost(); });
function press() {
  if (sim.state === 'ready') { sim.go(); prevState = 'run'; const st = $('#hS'); st.className = 'st'; st.textContent = '計時中 Running'; syncGo(); }
  else if (sim.state === 'run' || sim.state === 'brake') { resetRun(); }
  else { resetRun(); sim.go(); prevState = 'run'; $('#hS').textContent = '計時中 Running'; syncGo(); }
}
$('#goBtn').addEventListener('click', press);
document.addEventListener('keydown', e => { if (e.code === 'Space' && !/INPUT|TEXTAREA|BUTTON/.test(e.target.tagName)) { e.preventDefault(); press(); } });

/* sliders */
const SL = [['kp', v => v.toFixed(1)], ['kd', v => String(Math.round(v))], ['base', v => String(Math.round(v))], ['vb', v => v.toFixed(1) + ' V']];
function syncSliders() { for (const [k, f] of SL) { $('#' + k).value = P[k]; $('#' + k + 'O').textContent = f(P[k]); } $('#codeIn').value = code(); syncURL(); }
for (const [k, f] of SL) $('#' + k).addEventListener('input', e => {
  P[k] = +e.target.value; $('#' + k + 'O').textContent = f(P[k]); $('#codeIn').value = code(); syncURL();
  if (sim.state === 'run') { tuned = true; Object.assign(sim.p, P); } else if (sim.state === 'ready') { sim.reset(P); trace = []; record(); }
});
function syncURL() { try { const u = new URL(location.href); u.searchParams.set('c', code()); history.replaceState(null, '', u); } catch (e) {} }
function applyCode(str) {
  const d = R.decode(str); if (!d) return false;
  const i = TR.findIndex(t => t.id === d.id); if (i < 0) return false;
  Object.assign(P, d.p); if (i !== ti) setTrack(i, true); syncSliders(); resetRun(); setHint('start'); return true;
}
$('#codeCopy').addEventListener('click', async () => {
  const b = $('#codeCopy'), c = $('#codeIn'); let ok = false;
  try { await navigator.clipboard.writeText(c.value); ok = true; } catch (e) { c.select(); try { ok = document.execCommand('copy'); } catch (e2) {} }
  b.textContent = ok ? '已複製' : '請手動複製'; setTimeout(() => { b.textContent = '複製'; }, 1400);
});
$('#codeIn').addEventListener('change', e => { if (!applyCode(e.target.value)) e.target.value = code(); });
$('#codeApply').addEventListener('click', () => { const i = $('#codePaste'), ok = applyCode(i.value); i.value = ok ? '' : i.value; i.placeholder = ok ? '已套用 Applied' : '代碼格式不對 Not a valid code'; if (!ok) { i.value = ''; } });
$('#codePaste').addEventListener('keydown', e => { if (e.key === 'Enter') $('#codeApply').click(); });
$('#laps').addEventListener('click', e => { const b = e.target.closest('button[data-code]'); if (b) applyCode(b.dataset.code); });

/* courses */
$('#trackSel').innerHTML = TR.map((t, i) => `<button data-tr="${i}" aria-pressed="false">${esc(t.zh)}<small>${esc(t.en)}</small></button>`).join('');
$('#trackTable tbody').innerHTML = TR.map(t => { const ks = Array.from(t.K, Math.abs).sort((p, q) => p - q), k = ks[Math.floor(ks.length * .985)];   /* ignore the odd kink left by tracing */
  return `<tr><td>${esc(t.zh)}<small>${esc(t.en)} · ${t.white ? '白線黑底' : '黑線白底'}</small></td><td class="p">${t.L.toFixed(1)} m</td><td class="p">R ≈ ${Math.round(100 / k)} cm</td><td class="p">${t.cross.length / 2}</td></tr>`; }).join('');
function setTrack(i, quiet) {
  if (nextGhost) { ghosts[T.id] = nextGhost; nextGhost = null; }
  ti = i; T = TR[i]; sim = R.Sim(T); paintBoard(T); layoutMap();
  $$('#trackSel button').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.tr === i)));
  const n = T.src.split('|'); $('#trackNote').innerHTML = `${esc(n[0])}<br>${esc(n[1] || '')}`;
  $('#mapInfo').textContent = `${T.zh} · ${T.L.toFixed(1)} m`;
  if (!quiet) { syncSliders(); resetRun(); setHint('start'); }
  renderLaps();
}
$('#trackSel').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setTrack(+b.dataset.tr); });

/* view, slow motion, expand */
$('#viewSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; view = b.dataset.v; $$('#viewSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
$('#slowSeg').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; slow = +b.dataset.s; $$('#slowSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); });
const app = $('#app'); let fullx = null;
function setFull(on) {
  app.classList.toggle('full', on); document.body.classList.toggle('lock', on);
  if (on) { fullx = document.createElement('button'); fullx.className = 'fullx'; fullx.innerHTML = '收合<small>Close</small>'; fullx.addEventListener('click', () => setFull(false)); document.body.appendChild(fullx); }
  else if (fullx) { fullx.remove(); fullx = null; }
  requestAnimationFrame(resize);
}
$('#fullBtn').addEventListener('click', () => setFull(true));
document.addEventListener('keydown', e => { if (e.key === 'Escape' && app.classList.contains('full')) setFull(false); });

/* ================= frame ================= */
function resize() {
  const w = stage.clientWidth, h = stage.clientHeight; if (!w || !h) return;
  renderer.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix();
  layoutMap(); layoutWave();
  const top = $('#top'); document.documentElement.style.setProperty('--hdr', top.offsetHeight + 'px');
}
new ResizeObserver(resize).observe(stage); window.addEventListener('resize', resize);
const camP = new THREE.Vector3(), camL = new THREE.Vector3(); let camInit = false;
function placeCam(dt) {
  if (view === 'free') return;
  if (view === 'top') {
    const t = Math.tan(cam.fov * Math.PI / 360), hgt = Math.max(T.bh / (2 * t), T.bw / (2 * t * cam.aspect)) * 1.04;
    cam.up.set(0, 0, -1); cam.position.set(0, hgt, 0); cam.lookAt(0, 0, 0); camInit = false; return;
  }
  let d = sim.th - camTh; d = Math.atan2(Math.sin(d), Math.cos(d)); camTh += d * Math.min(1, dt * 7);
  const c = Math.cos(camTh), s = Math.sin(camTh);
  const tp = new THREE.Vector3(sim.x - c * .36, .2, sim.z - s * .36), tl = new THREE.Vector3(sim.x + c * .22, .01, sim.z + s * .22);
  if (!camInit) { camP.copy(tp); camL.copy(tl); camInit = true; } else { const k = Math.min(1, dt * 12); camP.lerp(tp, k); camL.lerp(tl, k); }
  cam.up.set(0, 1, 0); cam.position.copy(camP); cam.lookAt(camL);
}
let last = performance.now(), acc = 0, ledL = false, ledR = false;
function frame(now) {
  const dt = Math.min(.05, (now - last) / 1000); last = now; acc += dt * slow;
  let n = Math.floor(acc / R.DT); acc -= n * R.DT; if (n > 90) n = 90;
  for (let i = 0; i < n; i++) {
    sim.step(); if (sim.state !== 'ready') ghostT += R.DT;
    if ((sim.state === 'run' || sim.state === 'brake') && Math.round(sim.t * 1000) % 10 === 0) record();
    if (sim.state === 'run' || sim.state === 'brake') { if ((i & 3) === 0) pushWave(); if ((i & 7) === 0) paintSpeed(); }
  }
  if (sim.state !== prevState) { if (sim.state === 'done' || sim.state === 'out') finish(); prevState = sim.state; }
  /* 3D */
  car.g.position.set(sim.x, 0, sim.z); car.g.rotation.y = -sim.th;
  const g = ghost(), ga = g && ghostAt(g, ghostT);
  gcar.g.visible = !!g && Math.hypot(ga.x - sim.x, ga.z - sim.z) > .012;                    /* hidden while the two coincide */
  if (g) { gcar.g.position.set(ga.x, .001, ga.z); gcar.g.rotation.y = -ga.th; const s = ghostLine(null, g); if (s !== null && sim.state === 'run') $('#hG').textContent = s; }
  const half = CAR.track / 2;
  for (const w of car.wheels) w.g.rotation.z -= (sim.vx + (w.s < 0 ? 1 : -1) * sim.w * half) / CAR.wheelR * dt * slow;
  const fl = sim.flashL > 0, fr = sim.flashR > 0;
  if (fl !== ledL) { ledL = fl; car.ledL.material = fl ? M.ledOn : M.ledOff; } if (fr !== ledR) { ledR = fr; car.ledR.material = fr ? M.ledOn : M.ledOff; }
  placeCam(dt); renderer.render(scene, cam);
  /* instruments */
  $('#hT').textContent = sim.lapTime.toFixed(3);
  $('#hV').textContent = Math.hypot(sim.vx, sim.vy).toFixed(2) + ' m/s' + (sim.slide && sim.state === 'run' ? ' · 打滑 slip' : '');
  drawMap(); drawWave(); drawSens();
  requestAnimationFrame(frame);
}

/* contents bar: mark the section in view */
const links = $$('#toc a'), secs = links.map(a => document.getElementById(a.getAttribute('href').slice(1)));
function spy() { const y = window.scrollY + 140; let cur = 0; secs.forEach((s, i) => { if (s && s.offsetTop <= y) cur = i; }); links.forEach((a, i) => i === cur ? a.setAttribute('aria-current', 'location') : a.removeAttribute('aria-current')); }
window.addEventListener('scroll', spy, { passive: true });

/* start: settings from the address if there are any */
setTrack(0, true);
let fromURL = false; try { const c = new URL(location.href).searchParams.get('c'); if (c) fromURL = applyCode(c); } catch (e) {}
if (!fromURL) { syncSliders(); resetRun(); }
setHint('start'); resize(); spy(); requestAnimationFrame(frame);
window.__ardubot = { get sim() { return sim; }, P, press, setTrack, applyCode, cam, setView: v => { view = v; } };
})();
