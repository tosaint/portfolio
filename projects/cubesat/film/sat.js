/* 衛星 3D 模型，和 ../index.html 同一份程式；由 build 產生，改零件時兩邊一起更新 */
window.buildSatellite = function () {
const CSTEPS = ['C1', 'C2', 'C3', 'C4', 'C5'].map(id => ({ id }));
/* ---------- 材質與貼圖 ---------- */
const T3 = THREE, V = T3.Vector3;
const box = (w, h, d, m) => new T3.Mesh(new T3.BoxGeometry(w, h, d), m);
const cyl = (r, h, m, s = 20, r2) => new T3.Mesh(new T3.CylinderGeometry(r2 ?? r, r, h, s), m);
const std = (c, me = .1, ro = .6, o) => new T3.MeshStandardMaterial(Object.assign({ color: c, metalness: me, roughness: ro }, o || {}));
function canvasTex(w, h, draw, rep) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 4; if (rep) { t.wrapS = t.wrapT = T3.RepeatWrapping; t.repeat.set(rep[0], rep[1]); } return t; }
const TX = {
  perf: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#b07a44'; x.fillRect(0, 0, w, h); for (let i = 6; i < w; i += 12.8) for (let j = 6; j < h; j += 12.8) { x.fillStyle = '#d8a463'; x.beginPath(); x.arc(i, j, 4.2, 0, 7); x.fill(); x.fillStyle = '#4a2f15'; x.beginPath(); x.arc(i, j, 1.6, 0, 7); x.fill(); } }),
  mat: canvasTex(512, 512, (x, w, h) => { x.fillStyle = '#2f5b4b'; x.fillRect(0, 0, w, h); x.strokeStyle = 'rgba(230,240,220,.18)'; x.lineWidth = 1; for (let i = 0; i <= w; i += 32) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } x.strokeStyle = 'rgba(230,240,220,.35)'; x.lineWidth = 1.5; for (let i = 0; i <= w; i += 160) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, h); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(w, i); x.stroke(); } }, [2, 2]),
  panel: canvasTex(256, 256, (x, w, h) => { x.fillStyle = '#121316'; x.fillRect(0, 0, w, h); const cw = (w - 28) / 3, ch = (h - 34) / 4; for (let i = 0; i < 3; i++) for (let j = 0; j < 4; j++) { const X = 12 + i * (cw + 2), Y = 14 + j * (ch + 2); const g = x.createLinearGradient(X, Y, X + cw, Y + ch); g.addColorStop(0, '#26335e'); g.addColorStop(1, '#141c3c'); x.fillStyle = g; x.fillRect(X, Y, cw, ch); x.fillStyle = 'rgba(200,210,235,.22)'; for (let k = 4; k < ch; k += 5) x.fillRect(X, Y + k, cw, .8); x.fillStyle = '#c7c9cf'; x.fillRect(X + cw / 2 - 1, Y, 2, ch); } x.fillStyle = '#c9a14a'; x.fillRect(w - 34, h - 12, 10, 6); x.fillRect(24, h - 12, 10, 6); }),
  tape: canvasTex(256, 32, (x, w, h) => { x.fillStyle = '#f0c12f'; x.fillRect(0, 0, w, h); x.fillStyle = '#1b1b1b'; for (let i = 0; i < w; i += 3.2) { const k = Math.round(i / 3.2); x.fillRect(i, 0, .8, k % 10 === 0 ? 14 : k % 5 === 0 ? 9 : 5); } x.font = '9px sans-serif'; for (let i = 1; i < 8; i++) x.fillText(String(i), i * 32 - 3, 26); }),
  oled: canvasTex(256, 128, (x, w, h) => { x.fillStyle = '#04070a'; x.fillRect(0, 0, w, h); x.fillStyle = '#8fe3ff'; x.font = '18px monospace'; x.fillText('FS-1  #142', 10, 28); x.fillText('RSSI -71 dBm', 10, 56); x.fillText('SNR   9.5 dB', 10, 82); x.fillText('VBAT  3.92 V', 10, 108); }),
  screen: canvasTex(512, 320, (x, w, h) => { x.fillStyle = '#f3f1ec'; x.fillRect(0, 0, w, h); x.fillStyle = '#2b2a27'; x.font = '22px sans-serif'; x.fillText('FS-1 壢方衛星 地面站', 24, 40); x.strokeStyle = '#d9d5cc'; x.strokeRect(24, 60, 220, 120); x.strokeStyle = '#c8452e'; x.lineWidth = 2; x.beginPath(); for (let i = 0; i <= 220; i += 4) { const y = 120 - 40 * Math.sin(i / 30) + (i > 140 ? 20 : 0); i ? x.lineTo(24 + i, y) : x.moveTo(24, y); } x.stroke(); x.fillStyle = '#5f5b54'; x.font = '16px monospace'; ['VBAT 3.92 V', 'I    +184 mA', 'YAW  12.4 °/s', 'PKT  142 / 142'].forEach((s, i) => x.fillText(s, 270, 84 + i * 28)); x.fillStyle = '#8a8d91'; x.fillRect(24, 200, 464, 90); x.fillStyle = '#ebe4d6'; x.fillRect(30, 206, 140, 78); }),
  ldr: canvasTex(64, 64, (x, w, h) => { x.fillStyle = '#e2c98f'; x.fillRect(0, 0, w, h); x.strokeStyle = '#b5332a'; x.lineWidth = 5; x.beginPath(); for (let i = 0; i < 6; i++) { x.moveTo(10, 8 + i * 9.5); x.lineTo(54, 8 + i * 9.5); } x.stroke(); })
};
const M = {
  print: std(0x8b8f95, 0, .85), printD: std(0x5c6066, 0, .85), perf: std(0xffffff, 0, .7, { map: TX.perf }), mat: std(0xffffff, 0, .95, { map: TX.mat }),
  blk: std(0x1b1c1f, .1, .55), dk: std(0x33363c, .3, .5), gold: std(0xd6ac48, .7, .3), silver: std(0xb9c0c8, .65, .3), brass: std(0xc9a85a, .75, .32), cu: std(0xc77a43, .7, .35),
  navy: std(0x1d2a52, .05, .5), teal: std(0x0f7f86, .05, .45), blue: std(0x2257b5, .05, .5), purple: std(0x5b3a91, .05, .5), red: std(0xb42b2b, .05, .5), green: std(0x2f6b3a, .05, .55),
  cell: std(0x2d63b8, .1, .45), white: std(0xece9e2, .05, .6), term: std(0x2a7f4a, .05, .6), termB: std(0x2b62b0, .05, .6), pot: std(0x2a63c4, .05, .5),
  panel: std(0xffffff, .3, .2, { map: TX.panel }), tape: std(0xffffff, .5, .35, { map: TX.tape, side: T3.DoubleSide }), oled: new T3.MeshBasicMaterial({ map: TX.oled }), screen: new T3.MeshBasicMaterial({ map: TX.screen }),
  ldr: std(0xffffff, 0, .4, { map: TX.ldr }), glass: std(0x2a3f7a, .4, .08), nich: std(0xc0392b, .4, .4), line: std(0xf5f5f0, 0, .5), lap: std(0xa9adb3, .5, .4), wR: std(0xc0392b, 0, .6), wK: std(0x222222, 0, .6), wY: std(0xe0b62e, 0, .6), wG: std(0x3f8a55, 0, .6)
};
const add = (o, m, x, y, z) => { m.position.set(x, y, z); o.add(m); return m; };

/* ---------- 模組 ---------- */
function perf(o) { add(o, box(.82, .016, .82, M.perf), 0, .008, 0); for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(o, cyl(.026, .018, M.brass, 12), sx * .36, .008, sz * .36); }
function brd(o, w, d, m, x, z, y = .016, t = .012) { add(o, box(w, t, d, m), x, y + t / 2, z); return y + t; }
function chip(o, w, d, x, z, y) { add(o, box(w * .9, .004, d + .02, M.silver), x, y + .002, z); add(o, box(w, .01, d, M.blk), x, y + .007, z); }
function hdr(o, len, x, z, y, rotY) { const g = new T3.Group(); add(g, box(len, .03, .025, M.blk), 0, .015, 0); add(g, box(len * .96, .006, .008, M.gold), 0, .033, 0); g.position.set(x, y, z); if (rotY) g.rotation.y = Math.PI / 2; o.add(g); }
function termBlock(o, x, z, y, m = M.term, n = 2, rot) { const g = new T3.Group(); add(g, box(.05 * n, .055, .07, m), 0, .0275, 0); for (let i = 0; i < n; i++) add(g, cyl(.014, .006, M.silver, 10), (i - (n - 1) / 2) * .05, .058, 0); g.position.set(x, y, z); if (rot) g.rotation.y = Math.PI / 2; o.add(g); }
const SLOT = { cam: .12, adcs: .24, bat: .22, eps: .19, obc: .17 };
const ORDER = ['cam', 'adcs', 'bat', 'eps', 'obc'];
function onBB(o, bb, cols, k, c, r) { const m = makeModule(k), p0 = m.userData.pins[MOD[k].rows[0][0]], h = holeLocal(cols, c, r).add(bb.position); m.position.set(h.x - p0[0], bb.position.y, h.z - p0[1]); o.add(m); return m; }
function makePart(id, yAbs, h, ref, S) {
  const o = new T3.Group();
  const tray = (d = .8) => add(o, box(.8, .02, d, M.print), 0, .01, 0);
  const half = (z = 0) => { const b = makeBB(30); b.position.set(0, .105, z); o.add(b); return b; };
  switch (id) {
    case 'cam': {
      add(o, box(.8, .025, .8, M.print), 0, .0125, 0); add(o, box(.3, .07, .04, M.print), 0, .06, .13); add(o, box(.3, .07, .04, M.print), 0, .06, -.13);
      const x = makeModule('xiao'); x.rotation.x = Math.PI; x.position.set(0, .1, 0); o.add(x);
      break; }
    case 'adcs': {
      tray();
      const mb = makeBB(17, true); mb.position.set(-.16, .105, -.2); o.add(mb); onBB(o, mb, 17, 'drv', 5, 'a');
      const icm = makeModule('icm'); icm.position.set(.26, .05, .26); o.add(icm); for (const sx of [-1, 1]) add(o, cyl(.012, .04, M.brass, 6), .26 + sx * .1, .04, .26);
      add(o, box(.16, .04, .16, M.printD), .2, .04, -.15); add(o, cyl(.05, .1, M.silver, 20), .2, .11, -.15); add(o, box(.1, .05, .1, M.gold), .2, .185, -.15);
      const fw = cyl(.15, .025, M.brass, 32); add(o, fw, .2, .222, -.15); const mk = box(.04, .027, .03, M.blk); mk.position.x = .11; fw.add(mk); ref.wheels.push(fw);
      const coil = cyl(.04, .36, M.cu, 20); coil.rotation.z = Math.PI / 2; add(o, coil, -.12, .06, .25); const th = cyl(.016, .46, M.silver, 10); th.rotation.z = Math.PI / 2; add(o, th, -.12, .06, .25);
      break; }
    case 'bat': {
      tray(); add(o, box(.72, .02, .22, M.blk), 0, .03, 0);
      for (const s of [-1, 1]) { add(o, box(.02, .2, .22, M.blk), s * .35, .12, 0); add(o, box(.006, .05, .05, M.silver), s * .337, .13, 0); }
      const c = cyl(.09, .64, M.cell, 32); c.rotation.z = Math.PI / 2; add(o, c, 0, .13, 0);
      for (const s of [-1, 1]) { const e = cyl(.07, .01, M.silver, 24); e.rotation.z = Math.PI / 2; add(o, e, s * .325, .13, 0); }
      for (const x of [-.18, .18]) { add(o, box(.03, .006, .2, M.blk), x, .223, 0); for (const s of [-1, 1]) add(o, box(.03, .2, .006, M.blk), x, .124, s * .115); }
      break; }
    case 'eps': {
      tray(); const b = half(); onBB(o, b, 30, 'ina', 2, 'a'); onBB(o, b, 30, 'mt', 2, 'c'); onBB(o, b, 30, 'mt', 16, 'c'); onBB(o, b, 30, 'cn', 22, 'a');
      break; }
    case 'obc': {
      tray(); const b = half(); onBB(o, b, 30, 'nano', 2, 'c');
      if (S && S.has('lora')) { const l = onBB(o, b, 30, 'lora', 19, 'a'); l.userData.lora = 1; const f = onBB(o, b, 30, 'fet', 20, 'j'); f.rotation.y = Math.PI; const p0 = f.userData.pins.SIG, hh = holeLocal(30, 20, 'j'); f.position.set(hh.x + p0[0], .105, hh.z + p0[1]); }
      break; }
  }
  return o;
}
function buildSat(S, opt = {}) {
  const g = new T3.Group(), h = 1, ref = { ants: [], wheels: [], parts: {}, ex: [], rods: null, line: null };
  const tag = (o, id) => { o.userData.baseY = o.position.y; ref.parts[id] = o; g.add(o); return o; };
  const fr = new T3.Group();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(fr, box(.085, h + .135, .085, M.print), sx * .4575, 0, sz * .4575);
  for (const y of [-h / 2 + .02, h / 2 - .02]) for (const s of [-1, 1]) { add(fr, box(.83, .04, .035, M.print), 0, y, s * .475); add(fr, box(.035, .04, .83, M.print), s * .475, y, 0); }
  for (const [sx, sz] of [[1, 1], [-1, -1]]) { add(fr, box(.11, .05, .06, M.blk), sx * .39, -h / 2 - .035, sz * .4575); const lv = box(.1, .006, .03, M.silver); lv.rotation.z = -.25 * sx; add(fr, lv, sx * .37, -h / 2 - .068, sz * .4575); }
  tag(fr, 'frame');
  let y = -h / 2 + .025, i = 0; const ys = [];
  for (const id of ORDER) { if (!S.has(id)) continue; const o = makePart(id, y, h, ref, S); o.position.y = y; tag(o, id); if (id === 'obc' && S.has('lora')) ref.parts.lora = o; ref.ex.push({ o, base: o.position.clone(), off: new V(0, i * .3, 0) }); ys.push([id, y]); y += SLOT[id]; i++; }
  const rg = new T3.Group(); g.add(rg); ref.rods = rg;
  const boards = ys.filter(a => a[0] !== 'cam');
  /* 各層托盤靠導軌內側的卡榫固定，不用螺桿 */
  const cam = ys.find(a => a[0] === 'cam'), obc = ys.find(a => a[0] === 'obc');
  if (cam && obc) { const L = obc[1] + .12 - (cam[1] + .06); [M.wR, M.wK, M.wY, M.wG, M.wR, M.wK].forEach((mm, j) => add(rg, cyl(.006, L, mm, 6), .385, cam[1] + .06 + L / 2, -.08 + j * .03)); }
  if (obc && S.has('lora') && S.has('ant')) { const L = h / 2 + .03 - (obc[1] + .15); add(rg, cyl(.009, L, M.blk, 8), .2, obc[1] + .15 + L / 2, -.3); }
  if (S.has('ant')) {
    const a = new T3.Group(); add(a, box(.8, .03, .8, M.print), 0, h / 2 + .035, 0); add(a, box(.12, .04, .08, M.white), 0, h / 2 + .07, 0);
    const mf = box(.14, .012, .12, M.green); add(a, mf, .22, h / 2 + .056, .24); add(a, box(.04, .01, .04, M.blk), .22, h / 2 + .066, .24);
    add(a, box(.1, .008, .008, M.nich), .3, h / 2 + .06, 0);
    for (const s of [1, -1]) { const pv = new T3.Group(); pv.position.set(s * .53, h / 2 + .045, 0); const t = box(.81, .004, .12, M.tape); t.position.x = s * .405; pv.add(t); a.add(pv); ref.ants.push({ pv, s }); }
    const ln = new T3.Group(); for (const s of [-1, 1]) { add(ln, box(1.1, .006, .006, M.line), 0, h / 2 - .35, s * .53); add(ln, box(.006, .006, 1.07, M.line), s * .545, h / 2 - .35, 0); } a.add(ln); ref.line = ln;
    tag(a, 'ant'); ref.ex.push({ o: a, base: a.position.clone(), off: new V(0, i * .3 + .15, 0) });
  }
  if (S.has('sp')) {
    const sp = new T3.Group();
    for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const m = x ? box(.012, .82, .82, M.panel) : box(.82, .82, .012, M.panel); m.position.set(x * .508, -.02, z * .508);
      const l = cyl(.028, .02, M.ldr, 16); if (x) l.rotation.z = Math.PI / 2; else l.rotation.x = Math.PI / 2; l.position.set(x * .012, .44, z * .012); m.add(l);
      sp.add(m); ref.ex.push({ o: m, base: m.position.clone(), off: new V(x * .5, 0, z * .5) });
    }
    tag(sp, 'sp');
  }
  if (opt.gs && S.has('gs')) {
    const gs = new T3.Group(); gs.position.set(2.1, -.585, .35);
    add(gs, box(.56, .06, .32, M.printD), 0, .03, 0); add(gs, box(.5, .016, .25, M.blk), 0, .068, 0); add(gs, box(.24, .006, .13, M.oled), -.08, .079, 0);
    add(gs, box(.07, .03, .09, M.silver), .24, .09, 0); add(gs, cyl(.02, .06, M.gold, 12), -.22, .1, -.08);
    add(gs, cyl(.025, .85, M.blk, 16, .016), -.22, .55, -.08);
    const lap = new T3.Group(); lap.position.set(2.1, -.585, -.75); add(lap, box(1.1, .03, .72, M.lap), 0, .015, 0); add(lap, box(.95, .004, .4, M.dk), 0, .032, -.08);
    const scr = new T3.Group(); scr.position.set(0, .03, -.36); scr.rotation.x = -.22; add(scr, box(1.1, .7, .02, M.lap), 0, .35, 0); add(scr, box(1.02, .62, .002, M.screen), 0, .35, .011); lap.add(scr);
    const curve = new T3.CatmullRomCurve3([new V(2.37, -.495, .35), new V(2.6, -.575, .1), new V(2.62, -.575, -.4), new V(2.66, -.56, -.75)]);
    gs.add(lap); lap.position.sub(gs.position); const cable = new T3.Mesh(new T3.TubeGeometry(curve, 30, .012, 6), M.wK); cable.position.sub(gs.position); gs.add(cable);
    tag(gs, 'gs');
  }
  g.userData.ref = ref; return g;
}
function setDeploy(ref, fa) { for (const { pv, s } of ref.ants) pv.rotation.z = -s * (1 - fa) * Math.PI / 2; if (ref.line) ref.line.visible = fa < .02; }
function dispose(o) { o.traverse(c => { if (c.geometry) c.geometry.dispose(); }); }

/* ---------- FlatSat：麵包板、真實尺寸模組、杜邦線 ---------- */
const P = .0254;                                  // 2.54 mm in scene units (1 = 10 cm)
const WC = { pwr: 0xd6302b, v5: 0xe8711f, gnd: 0x1e1e1e, sda: 0xe6bc2f, scl: 0x2f9e57, tx: 0x2f6fd6, rx: 0xf2f2f2, sck: 0x7b4bc4, mosi: 0x8a5a2b, miso: 0x8c8f96, cs: 0xd87fb0, ctl: 0x23a7b5, ana: 0xc9a24a, mot: 0x5b7ea8 };
const WCN = { pwr: '紅 3.3 V', v5: '橘紅 5 V', gnd: '黑 GND', sda: '黃 SDA', scl: '綠 SCL', tx: '藍 TX', rx: '白 RX', sck: '紫 SCK', mosi: '棕 MOSI', miso: '灰 MISO', cs: '粉 NSS', ctl: '青 控制', ana: '金 類比', mot: '藍灰 馬達' };
function silk(w, d, base, draw) { const k = 1000, c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(d * k); const x = c.getContext('2d'); x.fillStyle = base; x.fillRect(0, 0, c.width, c.height); x.save(); x.translate(c.width / 2, c.height / 2); x.scale(k, k); draw(x); x.restore(); const t = new T3.CanvasTexture(c); t.encoding = T3.sRGBEncoding; t.anisotropy = 8; return t; }
function txt(x, s, px, pz, size = .016, rot = 0, col = '#fff', al = 'center') { x.save(); x.translate(px, pz); x.rotate(rot); x.fillStyle = col; x.font = `600 ${size}px "IBM Plex Mono", monospace`; x.textAlign = al; x.textBaseline = 'middle'; x.fillText(s, 0, 0); x.restore(); }
function boardMesh(w, d, t, hex, draw) { const side = std(hex, .05, .55), top = new T3.MeshStandardMaterial({ map: silk(w, d, '#' + hex.toString(16).padStart(6, '0'), draw), metalness: .05, roughness: .55 }); return new T3.Mesh(new T3.BoxGeometry(w, t, d), [side, side, top, side, side, side]); }

/* 模組規格：pins 的 [名稱, x, z] 以模組中心為原點；row 為插在麵包板的排 */
const MOD = {
  nano: { zh: 'Arduino Nano ESP32', w: .45, d: .18, c: 0x0f7f86, rows: [['D13', '3V3', 'B0', 'A0', 'A1', 'A2', 'A3', 'A4', 'A5', 'A6', 'A7', 'VBUS', 'B1', 'GND', 'VIN'], ['D12', 'D11', 'D10', 'D9', 'D8', 'D7', 'D6', 'D5', 'D4', 'D3', 'D2', 'GND', 'RST', 'D0', 'D1']], rz: .0762 },
  xiao: { zh: 'XIAO ESP32S3 Sense', w: .21, d: .178, c: 0x1d2a52, rows: [['D0', 'D1', 'D2', 'D3', 'D4', 'D5', 'D6'], ['5V', 'GND', '3V3', 'D10', 'D9', 'D8', 'D7']], rz: .0762 },
  icm: { zh: 'ICM-20948', w: .25, d: .2, c: 0x5b3a91, rows: [['VIN', 'GND', 'SCL', 'SDA', 'AD0', 'INT']], rz: .088 },
  ina: { zh: 'INA219', w: .25, d: .22, c: 0x5b3a91, rows: [['VCC', 'GND', 'SCL', 'SDA', 'VIN-', 'VIN+']], rz: .098 },
  lora: { zh: 'SX1262 LoRa', w: .3, d: .25, c: 0x2257b5, rows: [['3V3', 'GND', 'SCK', 'MISO', 'MOSI', 'NSS', 'RST', 'BUSY', 'DIO1']], rz: .113 },
  drv: { zh: 'DRV8833', w: .22, d: .2, c: 0xb42b2b, rows: [['VM', 'GND', 'SLP', 'AIN1', 'AIN2', 'BIN1', 'BIN2']], rz: .088 },
  fet: { zh: 'MOSFET', w: .25, d: .2, c: 0x2257b5, rows: [['SIG', 'VCC', 'GND']], rz: .088 },
  mt: { zh: 'MT3608', w: .37, d: .17, c: 0x2257b5, rows: [['IN+', 'OUT+'], ['IN-', 'OUT-']], rz: .0762 },
  cn: { zh: 'CN3791 MPPT', w: .3, d: .2, c: 0x2257b5, rows: [['SOL+', 'SOL-', 'BAT+', 'BAT-']], rz: .088 }
};
function pinsOf(k) { const m = MOD[k], out = {}; if (k === 'mt') return { 'IN+': [-.1651, -.0762], 'OUT+': [.1651, -.0762], 'IN-': [-.1651, .0762], 'OUT-': [.1651, .0762] }; m.rows.forEach((row, ri) => { const z = m.rows.length === 2 ? (ri ? m.rz : -m.rz) : m.rz; row.forEach((n, i) => { const key = out[n] ? n + '#2' : n; out[key] = [(i - (row.length - 1) / 2) * P, z]; }); }); return out; }
function makeModule(k) {
  const m = MOD[k], g = new T3.Group(), pins = pinsOf(k), t = .016, by = .025 + t / 2;
  const b = boardMesh(m.w, m.d, t, m.c, x => {
    for (const [n, [px, pz]] of Object.entries(pins)) { x.fillStyle = '#d9b45a'; x.beginPath(); x.arc(px, pz, .007, 0, 7); x.fill(); const lab = n.replace('#2', ''); txt(x, lab, px, pz + (pz > 0 ? -.022 : .022), .011, -Math.PI / 2, '#fff', pz > 0 ? 'left' : 'right'); }
    txt(x, m.zh, 0, 0, .018, 0, 'rgba(255,255,255,.75)');
  });
  b.position.y = by; g.add(b);
  if (k !== 'mt') for (const row of m.rows) { const z = pins[row[0]][1]; add(g, box(row.length * P, .025, .025, M.blk), 0, .0125, z); }
  for (const [, [px, pz]] of Object.entries(pins)) { add(g, box(.006, .06, .006, M.gold), px, .0, pz); add(g, box(.006, .03, .006, M.gold), px, by + .02, pz); }
  const top = by + t / 2;
  switch (k) {
    case 'nano': add(g, box(.2, .02, .15, M.silver), .04, top + .01, 0); add(g, box(.075, .03, .09, M.silver), -.205, top + .015, 0); add(g, box(.03, .012, .03, M.blk), -.12, top + .006, .04); add(g, box(.012, .006, .012, new T3.MeshBasicMaterial({ color: 0x7fff9a })), -.1, top + .003, -.05); break;
    case 'xiao': add(g, box(.12, .022, .11, M.silver), .02, top + .011, 0); add(g, box(.07, .03, .085, M.silver), -.09, top + .015, 0); { const s = box(.2, .012, .17, M.navy); s.position.set(0, top + .045, 0); g.add(s); add(g, box(.085, .014, .085, M.blk), .03, top + .058, 0); add(g, cyl(.03, .03, M.blk, 24), .03, top + .08, 0); add(g, cyl(.02, .004, M.glass, 24), .03, top + .096, 0); add(g, box(.1, .01, .09, M.silver), -.05, top + .056, 0); } break;
    case 'icm': chip(g, .05, .05, 0, -.02, top - .016); break;
    case 'ina': add(g, box(.07, .012, .035, M.blk), -.03, top + .006, -.02); termBlock(g, 0, -.07, top, M.termB, 2); break;
    case 'lora': add(g, box(.17, .025, .16, M.silver), 0, top + .0125, -.03); add(g, cyl(.012, .012, M.gold, 10), .12, top + .006, -.09); break;
    case 'drv': chip(g, .06, .05, 0, -.03, top - .016); for (let i = 0; i < 4; i++) add(g, box(.02, .004, .02, M.gold), (i - 1.5) * P, top + .002, -.085); break;
    case 'fet': termBlock(g, .06, -.06, top, M.term, 2); add(g, box(.04, .03, .015, M.blk), -.06, top + .015, -.04); break;
    case 'cn': add(g, box(.09, .05, .09, M.blk), -.06, top + .025, -.02); chip(g, .06, .06, .06, -.02, top - .016); break;
    case 'mt': add(g, box(.06, .06, .06, M.pot), -.06, top + .03, 0); add(g, cyl(.014, .01, M.brass, 10), -.06, top + .065, 0); add(g, box(.05, .035, .05, M.blk), .06, top + .0175, 0); break;
  }
  g.userData.pins = pins; g.userData.k = k; return g;
}

/* 麵包板：830 孔（63 行）或 400 孔（30 行） */
const ROWS = 'abcdefghij';
function bbRowZ(r) { if (typeof r === 'string' && r.length > 1) return { 'T+': -.2159, 'T-': -.1905, 'B-': .1905, 'B+': .2159 }[r]; const i = ROWS.indexOf(r); return i < 5 ? (i - 4) * P - .0381 : (i - 5) * P + .0381; }
function makeBB(cols, mini) {
  const w = cols * P + .05, d = mini ? .35 : .55, g = new T3.Group();
  const tex = silk(w, d, '#f3f2ee', x => {
    for (let c = 1; c <= cols; c++) { const px = (c - (cols + 1) / 2) * P; for (const r of ROWS) { x.fillStyle = '#4a4a46'; x.fillRect(px - .0045, bbRowZ(r) - .0045, .009, .009); } if (c % 5 === 0 || c === 1) { txt(x, String(c), px, -(mini ? .15 : .135), .011, 0, '#888'); txt(x, String(c), px, mini ? .15 : .135, .011, 0, '#888'); } }
    if (!mini) for (const r of ['T+', 'T-', 'B-', 'B+']) { const z = bbRowZ(r); for (let c = 2; c < cols; c++) if (c % 6) { x.fillStyle = '#4a4a46'; x.fillRect((c - (cols + 1) / 2) * P - .0045, z - .0045, .009, .009); } }
    if (!mini) { x.fillStyle = '#d6302b'; x.fillRect(-w / 2 + .02, -.236, w - .04, .003); x.fillRect(-w / 2 + .02, .236, w - .04, .003);
    x.fillStyle = '#2f6fd6'; x.fillRect(-w / 2 + .02, -.17, w - .04, .003); x.fillRect(-w / 2 + .02, .17, w - .04, .003); }
    for (const r of ROWS) { txt(x, r, -w / 2 + .014, bbRowZ(r), .011, 0, '#888'); }
    x.fillStyle = '#e2e0da'; x.fillRect(-w / 2, -.008, w, .016);
  });
  const side = std(0xf3f2ee, 0, .7), top = new T3.MeshStandardMaterial({ map: tex, roughness: .7 });
  add(g, new T3.Mesh(new T3.BoxGeometry(w, .085, d), [side, side, top, side, side, side]), 0, -.0425, 0);
  g.userData.cols = cols; return g;
}
const holeLocal = (cols, c, r) => new V((c - (cols + 1) / 2) * P, 0, bbRowZ(r));

/* 小元件 */
function ldr() { const g = new T3.Group(); const d = cyl(.026, .012, M.ldr, 20); d.rotation.x = Math.PI / 2; d.position.set(0, .07, 0); g.add(d); for (const s of [-1, 1]) add(g, cyl(.003, .07, M.silver, 6), s * P, .035, 0); return g; }
function resistor(L) { const g = new T3.Group(); const b = cyl(.012, .06, std(0xd9c29a, 0, .6), 12); b.rotation.z = Math.PI / 2; add(g, b, 0, .03, 0); [0xa0522d, 0x1e1e1e, 0xe8711f].forEach((c, i) => { const r = cyl(.0125, .006, std(c, 0, .6), 12); r.rotation.z = Math.PI / 2; add(g, r, -.018 + i * .012, .03, 0); }); for (const s of [-1, 1]) { const l = cyl(.003, L / 2, M.silver, 6); l.rotation.z = Math.PI / 2; add(g, l, s * (L / 4 + .015), .03, 0); add(g, cyl(.003, .03, M.silver, 6), s * L / 2, .015, 0); } return g; }
function wire(a, b, col, lift = 1) {
  const d = a.distanceTo(b), h = .04 + Math.min(.35, d * .28) * lift, m = a.clone().lerp(b, .5); m.y += h;
  const curve = new T3.CatmullRomCurve3([a.clone(), a.clone().add(new V(0, .025, 0)), m, b.clone().add(new V(0, .025, 0)), b.clone()]);
  const mat = new T3.MeshStandardMaterial({ color: col, roughness: .5, transparent: true, opacity: 1 });
  const g = new T3.Group(); g.add(new T3.Mesh(new T3.TubeGeometry(curve, 40, .0065, 6), mat));
  for (const p of [a, b]) { const t = box(.009, .02, .009, M.silver); t.position.copy(p).add(new V(0, .006, 0)); g.add(t); const s = box(.014, .022, .014, mat); s.position.copy(p).add(new V(0, .028, 0)); g.add(s); }
  g.userData.mat = mat; return g;
}

/* FlatSat 佈局：BB-A（主控與感測器）在後、BB-B（相機、通訊、致動器）在前 */
const FS = { A: { x: 0, z: -.33 }, B: { x: 0, z: .33 } };
const PLACE = [
  ['nano', 'A', 2, 'c', 'F2'], ['icm', 'A', 21, 'a', 'F3'], ['ina', 'A', 33, 'a', 'F3'],
  ['xiao', 'B', 3, 'c', 'F5'], ['lora', 'B', 14, 'a', 'F6'], ['drv', 'B', 28, 'a', 'F7'], ['fet', 'B', 40, 'a', 'F8']
];
const LDRS = [['A0', 40], ['A1', 45], ['A3', 50], ['A6', 55]];
/* 接線：[步驟, 起點, 終點, 顏色, 說明]；端點為 [板, 行, 排] 或 [模組, 腳名, 插孔排] */
const WIRES = [
  ['F1', ['A', 62, 'T+'], ['B', 62, 'T+'], 'pwr', '3.3 V 電源軌 A → B'], ['F1', ['A', 61, 'T-'], ['B', 61, 'T-'], 'gnd', 'GND 電源軌 A → B'],
  ['F1', ['A', 63, 'T+'], ['A', 63, 'B+'], 'pwr', 'A 板上下 3.3 V 相連'], ['F1', ['A', 60, 'T-'], ['A', 60, 'B-'], 'gnd', 'A 板上下 GND 相連'], ['F1', ['B', 60, 'T-'], ['B', 60, 'B-'], 'gnd', 'B 板上下 GND 相連'],
  ['F2', ['nano', '3V3', 'a'], ['A', 3, 'T+'], 'pwr', 'Nano 3V3 → 3.3 V 軌'], ['F2', ['nano', 'GND', 'a'], ['A', 15, 'T-'], 'gnd', 'Nano GND → GND 軌'], ['F2', ['nano', 'VBUS', 'b'], ['B', 13, 'B+'], 'v5', 'Nano VBUS（USB 5 V）→ B 板 5 V 軌'],
  ['F3', ['icm', 'VIN', 'e'], ['A', 29, 'T+'], 'pwr', 'ICM-20948 VIN → 3.3 V'], ['F3', ['icm', 'GND', 'e'], ['A', 30, 'T-'], 'gnd', 'ICM-20948 GND'], ['F3', ['nano', 'A4', 'a'], ['icm', 'SDA', 'e'], 'sda', 'A4（SDA）→ ICM SDA'], ['F3', ['nano', 'A5', 'b'], ['icm', 'SCL', 'e'], 'scl', 'A5（SCL）→ ICM SCL'],
  ['F3', ['ina', 'VCC', 'e'], ['A', 42, 'T+'], 'pwr', 'INA219 VCC → 3.3 V'], ['F3', ['ina', 'GND', 'e'], ['A', 43, 'T-'], 'gnd', 'INA219 GND'], ['F3', ['icm', 'SDA', 'c'], ['ina', 'SDA', 'c'], 'sda', 'SDA 串到 INA219'], ['F3', ['icm', 'SCL', 'd'], ['ina', 'SCL', 'd'], 'scl', 'SCL 串到 INA219'],
  ['F4', ['nano', 'A0', 'b'], ['A', 40, 'f'], 'ana', 'A0 ← +X 面光敏電阻'], ['F4', ['nano', 'A1', 'a'], ['A', 45, 'f'], 'ana', 'A1 ← −X 面'], ['F4', ['nano', 'A3', 'b'], ['A', 50, 'f'], 'ana', 'A3 ← +Y 面'], ['F4', ['nano', 'A6', 'a'], ['A', 55, 'f'], 'ana', 'A6 ← −Y 面（不用 A2）'],
  ['F5', ['xiao', '5V', 'i'], ['B', 2, 'B+'], 'v5', 'XIAO 5V ← 5 V 軌'], ['F5', ['xiao', 'GND', 'j'], ['B', 5, 'B-'], 'gnd', 'XIAO GND'], ['F5', ['xiao', 'D6', 'a'], ['nano', 'D0', 'i'], 'tx', 'XIAO D6（TX）→ Nano D0（RX）'], ['F5', ['xiao', 'D7', 'h'], ['nano', 'D1', 'j'], 'rx', 'XIAO D7（RX）← Nano D1（TX）'],
  ['F6', ['lora', '3V3', 'e'], ['B', 11, 'T+'], 'pwr', 'LoRa 3V3'], ['F6', ['lora', 'GND', 'e'], ['B', 12, 'T-'], 'gnd', 'LoRa GND'], ['F6', ['lora', 'SCK', 'e'], ['nano', 'D13', 'b'], 'sck', 'SCK → D13'], ['F6', ['lora', 'MISO', 'e'], ['nano', 'D12', 'h'], 'miso', 'MISO → D12'], ['F6', ['lora', 'MOSI', 'e'], ['nano', 'D11', 'h'], 'mosi', 'MOSI → D11'], ['F6', ['lora', 'NSS', 'e'], ['nano', 'D10', 'h'], 'cs', 'NSS → D10'], ['F6', ['lora', 'RST', 'e'], ['nano', 'D9', 'i'], 'ctl', 'RESET → D9'], ['F6', ['lora', 'BUSY', 'e'], ['nano', 'D8', 'i'], 'ctl', 'BUSY → D8'], ['F6', ['lora', 'DIO1', 'e'], ['nano', 'D7', 'i'], 'ctl', 'DIO1 → D7'],
  ['F7', ['drv', 'VM', 'e'], ['B', 28, 'B+'], 'v5', 'DRV8833 VM ← 5 V'], ['F7', ['drv', 'GND', 'e'], ['B', 25, 'T-'], 'gnd', 'DRV8833 GND'], ['F7', ['drv', 'SLP', 'e'], ['B', 26, 'T+'], 'pwr', 'SLP 接 3.3 V（啟用）'], ['F7', ['drv', 'AIN1', 'e'], ['nano', 'D5', 'j'], 'ctl', 'AIN1 → D5（飛輪）'], ['F7', ['drv', 'AIN2', 'e'], ['nano', 'D6', 'j'], 'ctl', 'AIN2 → D6（飛輪）'], ['F7', ['drv', 'BIN1', 'e'], ['nano', 'D3', 'j'], 'ctl', 'BIN1 → D3（線圈）'], ['F7', ['drv', 'BIN2', 'e'], ['nano', 'D4', 'j'], 'ctl', 'BIN2 → D4（線圈）'],
  ['F8', ['fet', 'SIG', 'e'], ['nano', 'D2', 'j'], 'ctl', 'MOSFET SIG → D2'], ['F8', ['fet', 'VCC', 'e'], ['B', 47, 'T+'], 'pwr', 'MOSFET VCC → 3.3 V'], ['F8', ['fet', 'GND', 'e'], ['B', 48, 'T-'], 'gnd', 'MOSFET GND']
];
const FSTEPS = [
 { id: 'F1', zh: '框架與背板匯流排', en: 'Frame and backplane bus', parts: [['1U 框架', 'PETG 列印'], ['背板', '24 條匯流排線'], ['托盤 ×5']],
   how: ['先立起框架，在背面裝一塊背板當匯流排：24 條直線，每條代表一個訊號，例如 3.3 V、GND、SDA。之後每一層的模組都把腳接到背板上同名的那一條，就像真衛星的 PC/104 堆疊接頭。托盤沿導軌內側的卡槽插入，五個位置固定，安裝順序不限。', 'Stand up the frame and fit a backplane at the back as the bus: 24 lines, each one signal — 3.3 V, GND, SDA and so on. Every layer then wires its pins to the line of the same name, as a flight satellite’s PC/104 stack connector does. Trays slide into slots along the rails at five fixed heights, in any order.'],
   ok: ['用三用電表確認背板每一條線上下相通，相鄰兩條之間不通。', 'With a meter, check each bus line connects top to bottom and no two neighbours touch.'],
   warn: ['背板每一條線都要貼標籤。接錯一條，整顆衛星都會出問題，而且很難找。', 'Label every bus line. One wrong wire upsets the whole satellite and is hard to find.'],
   real: ['真衛星用 PC/104 堆疊接頭：每一層電路板同一個位置的腳，都是同一個訊號。', 'Flight CubeSats use the PC/104 stack connector: the same pin position carries the same signal on every board.'] },
 { id: 'F2', zh: '主控層', en: 'Flight computer layer', parts: [['Arduino Nano ESP32'], ['170 孔迷你麵包板'], ['USB-C 線', '接筆電']],
   how: ['主控托盤插在第四格，Nano 跨在迷你麵包板中間的溝槽上。3V3、GND 接到背板。初階用 USB 從筆電供電：VBUS 在 USB 供電時會輸出 5 V，接到背板的 5V 線給其他層用。第三格是電源層，先空著，留給第二階段。', 'The flight-computer tray goes in the fourth slot, the Nano straddling a mini breadboard. 3V3 and GND go to the bus. At this stage USB from the laptop powers everything: VBUS gives 5 V while on USB and feeds the bus 5V line. The third slot, for power, stays empty until stage two.'],
   ok: ['上傳 Blink，D13 旁邊的內建 LED 會閃；量背板 3V3 線約 3.3 V、5V 線約 5 V。', 'Upload Blink and the LED by D13 flashes; the bus reads about 3.3 V on 3V3 and 5 V on 5V.'],
   warn: ['所有訊號腳都只能接 3.3 V。B0、B1 和 A2 是開機用的特殊腳，這裡都不接。', 'Signal pins take 3.3 V only. B0, B1 and A2 are boot-time strapping pins and stay unused.'],
   real: ['真衛星的飛行電腦也是先在桌上連著除錯器測，最後才鎖進框架。', 'A flight computer is tested on the bench with a debugger long before it is bolted in.'] },
 { id: 'F3', zh: 'I2C 感測器', en: 'I2C sensors', parts: [['ICM-20948', '姿態層'], ['INA219', '主控層'], ['M2 銅柱']],
   how: ['ICM-20948 用銅柱架在姿態層的角落，INA219 架在主控層。Nano 的 A4（SDA，黃）、A5（SCL，綠）接到背板，兩個感測器再各自把 SDA、SCL 接到背板同一條線，電源接 3.3 V。', 'The ICM-20948 stands on spacers in a corner of the attitude layer, the INA219 on the computer layer. The Nano’s A4 (SDA, yellow) and A5 (SCL, green) go to the bus, and both sensors connect their SDA and SCL to the same lines, powered from 3.3 V.'],
   ok: ['跑 I2C 掃描，看到 0x40（INA219）和 0x68 或 0x69（ICM-20948）。', 'An I2C scan finds 0x40 (INA219) and 0x68 or 0x69 (ICM-20948).'],
   warn: ['SDA 和 SCL 接反就掃不到。I2C 線拉得越長越容易出錯，跨層的線盡量短。有些 ICM-20948 模組要用 AD0 決定位址，以絲印為準。', 'Swap SDA and SCL and the scan finds nothing. Long I2C runs cause errors, so keep cross-layer wires short. Some ICM-20948 boards set their address with AD0 — follow the silkscreen.'],
   real: ['真衛星常用 I2C 或 CAN 匯流排接感測器，並加上備援線路。', 'Flight satellites also hang sensors on I2C or CAN, with redundant lines.'] },
 { id: 'F4', zh: '四面太陽感測器', en: 'Sun sensors on four faces', parts: [['光敏電阻 ×4'], ['10 kΩ 電阻 ×4'], ['小洞洞板 ×4']],
   how: ['四面各裝一塊小板：光敏電阻和 10 kΩ 電阻組成分壓。每塊三條線——3.3 V、GND、輸出——接到背板，輸出分別是 A0、A1、A3、A6。', 'A small board on each face: a photoresistor and a 10 kΩ resistor as a divider. Three wires each — 3.3 V, GND, output — go to the bus, the outputs on A0, A1, A3 and A6.'],
   ok: ['用手電筒輪流照四面，Serial Monitor 的四個讀值跟著變。', 'Shine a torch on each face in turn and the four readings follow.'],
   warn: ['不要用 A2：它是 ESP32-S3 的 GPIO3，開機用的特殊腳，分壓電路會在開機時拉住它。A6 屬於 ADC2，主控不開 Wi-Fi 才能正常讀。', 'Not A2: it is the ESP32-S3’s GPIO3, a strapping pin the divider would hold at boot. A6 is on ADC2, which reads correctly only with Wi-Fi off.'],
   real: ['真衛星的粗太陽感測器也是幾顆光電元件分布在各面。', 'Coarse sun sensors on flight satellites are the same idea: light sensors spread over the faces.'] },
 { id: 'F5', zh: '相機層', en: 'Camera layer', parts: [['XIAO ESP32S3 Sense'], ['列印鏡頭座']],
   how: ['XIAO 翻過來朝下裝在最底層，鏡頭穿過托盤的孔對著地面。5V、GND 接背板；D6（TX，藍）接背板的 TX 線，再到 Nano 的 D0；D7（RX，白）接 RX 線，再到 Nano 的 D1。', 'The XIAO goes face down in the bottom layer, its lens through the tray’s hole. 5V and GND go to the bus; D6 (TX, blue) to the TX line and on to the Nano’s D0; D7 (RX, white) to the RX line and on to D1.'],
   ok: ['XIAO 開機後送出「CAM OK」，Nano 用 Serial0 收得到。', 'The XIAO sends “CAM OK” at boot and the Nano receives it on Serial0.'],
   warn: ['TX 要接對方的 RX，交叉接。裝進最底層前，先單獨用 USB 確認相機畫面正常。', 'TX goes to the other side’s RX — crossed. Check the camera picture over USB before it goes into the bottom layer.'],
   real: ['真衛星的酬載和主控之間也是用序列匯流排傳資料。', 'Flight payloads talk to the flight computer over a serial bus too.'] },
 { id: 'F6', zh: '通訊層', en: 'Radio layer', parts: [['SX1262 LoRa'], ['170 孔迷你麵包板'], ['天線']],
   how: ['LoRa 插在最上層的迷你麵包板。SPI 四條線：SCK（紫）、MISO（灰）、MOSI（棕）、NSS（粉），加上 RESET、BUSY、DIO1 三條控制線（青），都接到背板，再由背板接到 Nano 的 D13 到 D7。', 'The LoRa radio sits on the top layer’s mini breadboard. Four SPI lines — SCK (purple), MISO (grey), MOSI (brown), NSS (pink) — and three control lines, RESET, BUSY and DIO1 (teal), all go to the bus and on to the Nano’s D13 to D7.'],
   ok: ['用 RadioLib 初始化成功，地面站收到第一包。', 'RadioLib initialises and the ground station hears the first packet.'],
   warn: ['先接天線再發射。D13 同時是內建 LED，SPI 傳輸時會閃，這是正常的。腳位名稱以你買的板子絲印為準。', 'Fit the antenna before transmitting. D13 is also the built-in LED and flickers during SPI traffic — normal. Follow your board’s silkscreen for pin names.'],
   real: ['真衛星的無線電同樣用 SPI 接主控，並有獨立的看門狗。', 'Flight radios also hang off the flight computer on SPI, with their own watchdog.'] },
 { id: 'F7', zh: '姿態致動器', en: 'Attitude actuators', parts: [['DRV8833'], ['N20 馬達＋飛輪'], ['磁力矩線圈']],
   how: ['DRV8833 插在姿態層的迷你麵包板，VM 接背板 5V，SLP 接 3.3 V 讓晶片啟用。AIN1、AIN2 經背板到 D5、D6（飛輪）；BIN1、BIN2 到 D3、D4（線圈）。九軸感測器放在對角，離馬達和線圈越遠越好。', 'The DRV8833 sits on the attitude layer’s mini breadboard, VM on the bus 5V and SLP on 3.3 V to enable it. AIN1 and AIN2 run through the bus to D5 and D6 (wheel); BIN1 and BIN2 to D3 and D4 (coil). The IMU sits in the far corner, as far from the motor and coil as possible.'],
   ok: ['改變 D5 的 PWM，飛輪轉速跟著變；線圈通電時指南針會偏。', 'Change the PWM on D5 and the wheel speed follows; energise the coil and a compass swings.'],
   warn: ['馬達一定從 5V 線取電，不能接 3.3 V。馬達啟動時電壓會往下掉，必要時在 VM 旁加一顆電容。', 'Power the motor from the 5V line, never 3.3 V. Its start-up current pulls the voltage down; add a capacitor by VM if needed.'],
   real: ['真衛星的反作用輪有專用驅動器和轉速回授。', 'Flight reaction wheels have dedicated drivers and speed feedback.'] },
 { id: 'F8', zh: '燒斷電路', en: 'Burn-wire switch', parts: [['MOSFET 模組', 'logic-level'], ['LED', '代替電熱絲']],
   how: ['MOSFET 模組和 LoRa 同層，SIG 經背板接 D2，VCC、GND 接背板。初階先在輸出端接一顆 LED 代替電熱絲，第二階段改用電池供電後才接上真的電熱絲。', 'The MOSFET module shares the radio layer; SIG runs through the bus to D2, VCC and GND to the bus. For now an LED stands in for the heater wire; the real wire goes on in stage two, on battery power.'],
   ok: ['程式讓 D2 輸出 HIGH 三秒，LED 亮三秒後熄滅。', 'Drive D2 HIGH for three seconds: the LED lights for three seconds and goes out.'],
   warn: ['要選 logic-level 的 MOSFET 模組（例如 AO3400 或 D4184）；常見的 IRF520 模組在 3.3 V 下打不開。USB 給不了電熱絲需要的電流，所以初階只接 LED。', 'Pick a logic-level MOSFET module (AO3400 or D4184, say); the common IRF520 module will not switch on at 3.3 V. USB cannot supply a heater wire, so the LED stays in for now.'],
   real: ['真衛星的燒斷電路通常有兩道開關串聯，避免誤觸發。', 'Flight burn circuits usually put two switches in series so one fault cannot fire them.'] }
];
const WNET = w => { const c = w[3], l = w[4]; if ({ pwr: 1 }[c]) return '3V3'; if (c === 'v5') return '5V'; if (c === 'gnd') return 'GND'; const m = { sda: 'SDA', scl: 'SCL', tx: 'TX', rx: 'RX', sck: 'SCK', miso: 'MISO', mosi: 'MOSI', cs: 'NSS' }[c]; if (m) return m; if (c === 'ana') return (l.match(/A\d/) || ['A0'])[0]; for (const k of ['RESET', 'BUSY', 'DIO1', 'AIN1', 'AIN2', 'BIN1', 'BIN2', 'SIG']) if (l.includes(k)) return k === 'RESET' ? 'RST' : k; return 'MOT'; };

function buildFlat(n) {
  const g = new T3.Group(), ref = { wires: [], mods: {}, parts: {}, wheels: [], ants: [] }, upto = FSTEPS.slice(0, n).map(s => s.id);
  const BB = {}; for (const [k, p] of Object.entries(FS)) { const b = makeBB(63); b.position.set(p.x, 0, p.z); g.add(b); BB[k] = b; }
  const holeW = (k, c, r) => holeLocal(63, c, r).add(BB[k].position);
  const mpos = {};
  for (const [k, bb, c, r, st] of PLACE) { if (!upto.includes(st)) continue; const m = makeModule(k), pins = m.userData.pins, first = MOD[k].rows[0][0], nn = MOD[k].rows[0].length; const h = holeW(bb, c, r); const p0 = pins[first]; m.position.set(h.x - p0[0], 0, h.z - p0[1]); g.add(m); ref.mods[k] = m; ref.parts[st] = ref.parts[st] || new T3.Group(); mpos[k] = { bb, c, r, n: nn, m }; m.userData.step = st; }
  const pinHole = (k, name, row) => { const s = mpos[k], m = MOD[k]; let ri = 0, i = m.rows[0].indexOf(name); if (m.rows.length > 1 && (i < 0 || (name === 'GND' && k === 'nano' && ['i', 'j', 'h'].includes(row)))) { ri = 1; i = m.rows[1].indexOf(name); } const baseRow = ri ? (s.r === 'c' ? 'g' : 'h') : s.r; return holeW(s.bb, s.c + i, row || baseRow); };
  const end = e => e.length === 3 && FS[e[0]] ? holeW(e[0], e[1], e[2]) : mpos[e[0]] ? pinHole(e[0], e[1], e[2]) : null;
  if (upto.includes('F4')) LDRS.forEach(([pin, c]) => { const l = ldr(); l.position.copy(holeW('A', c, 'h')).add(new V(P / 2, 0, 0)); l.rotation.y = 0; g.add(l); const r1 = resistor(3 * P); r1.position.copy(holeW('A', c, 'g')).add(new V(-1.5 * P, 0, 0)); g.add(r1);
    for (const [a, b2, col] of [[holeW('A', c + 1, 'j'), holeW('A', c + 1, 'B+'), 'pwr'], [holeW('A', c - 3, 'f'), holeW('A', c - 3, 'B-'), 'gnd']]) { const w = wire(a, b2, WC[col], .3); g.add(w); ref.wires.push({ g: w, st: 'F4', col, zh: '', net: col === 'pwr' ? '3V3' : 'GND' }); } });
  if (upto.includes('F3')) { const pnl = new T3.Group(); pnl.position.set(1.12, 0, -.45); add(pnl, box(.36, .014, .36, M.panel), 0, .09, 0); pnl.children[0].rotation.x = -.5; add(pnl, box(.04, .09, .04, M.printD), 0, .045, .1); g.add(pnl);
    const ln = (a, b2, col) => { const w = wire(a, b2, WC[col], .6); g.add(w); ref.wires.push({ g: w, st: 'F3', col, zh: '', net: col === 'pwr' ? 'PANEL' : 'GND' }); };
    if (mpos.ina) { ln(new V(1.0, .1, -.4), pinHole('ina', 'VIN+', 'e'), 'pwr'); ln(new V(1.05, .1, -.38), holeW('A', 46, 'T-'), 'gnd'); const r = resistor(4 * P); r.position.copy(holeW('A', 37, 'c')).add(new V(2 * P, 0, 0)); g.add(r); ln(holeW('A', 41, 'b'), holeW('A', 41, 'T-'), 'gnd'); } }
  if (upto.includes('F7')) { const st = new T3.Group(); st.position.set(1.1, 0, .32); add(st, box(.18, .1, .18, M.printD), 0, .05, 0); add(st, cyl(.05, .1, M.silver, 20), 0, .15, 0); add(st, box(.1, .05, .1, M.gold), 0, .225, 0); const fw = cyl(.16, .025, M.brass, 32); add(st, fw, 0, .265, 0); const mk = box(.04, .027, .03, M.blk); mk.position.x = .12; fw.add(mk); ref.wheels.push(fw); g.add(st);
    const co = new T3.Group(); co.position.set(1.1, 0, .7); const c1 = cyl(.045, .4, M.cu, 20); c1.rotation.z = Math.PI / 2; add(co, c1, 0, .06, 0); const th = cyl(.018, .52, M.silver, 10); th.rotation.z = Math.PI / 2; add(co, th, 0, .06, 0); g.add(co);
    const dm = mpos.drv; if (dm) { const o = dm.m.position; [[new V(o.x - .04, .06, o.z - .085), new V(1.05, .12, .32), 'mot'], [new V(o.x - .013, .06, o.z - .085), new V(1.15, .12, .32), 'mot'], [new V(o.x + .013, .06, o.z - .085), new V(.9, .08, .7), 'cu'], [new V(o.x + .04, .06, o.z - .085), new V(1.3, .08, .7), 'cu']].forEach(([a, b2, k]) => { const w = wire(a, b2, k === 'cu' ? 0xc77a43 : WC.mot, .5); g.add(w); ref.wires.push({ g: w, st: 'F7', col: 'mot', zh: '', net: 'MOT' }); }); } }
  if (upto.includes('F8')) { const fm = mpos.fet; if (fm) { const o = fm.m.position; const led = new T3.Group(); led.position.set(o.x + .2, 0, o.z - .15); add(led, cyl(.025, .05, new T3.MeshStandardMaterial({ color: 0xff5a4a, emissive: 0x551111, transparent: true, opacity: .9 }), 16), 0, .06, 0); g.add(led); } }
  const usb = new T3.CatmullRomCurve3([new V(-.85, .07, -.33), new V(-1.1, .05, -.3), new V(-1.35, .01, -.2), new V(-1.6, .01, 0)]); if (upto.includes('F2')) g.add(new T3.Mesh(new T3.TubeGeometry(usb, 30, .014, 8), M.wK));
  WIRES.forEach((w, i) => { if (!upto.includes(w[0])) return; const a = end(w[1]), b2 = end(w[2]); if (!a || !b2) return; const m = wire(a, b2, WC[w[3]], 1); g.add(m); ref.wires.push({ g: m, st: w[0], col: w[3], zh: w[4], i, net: WNET(w) }); });
  g.userData.ref = ref; return g;
}
function lightWires(ref, step, only) {
  for (const w of ref.wires) { const on = only != null ? w.net === only : w.st === step; w.g.userData.mat.opacity = only != null ? (on ? 1 : .12) : (on ? 1 : .45); w.g.userData.mat.emissive = new T3.Color(on && only != null ? 0x333333 : 0); }
}

/* ---------- 分層 1U：托盤、背板匯流排（教室版 PC/104） ---------- */
const BUS = ['3V3', '5V', 'VIN', 'GND', 'SDA', 'SCL', 'TX', 'RX', 'SCK', 'MISO', 'MOSI', 'NSS', 'RST', 'BUSY', 'DIO1', 'AIN1', 'AIN2', 'BIN1', 'BIN2', 'SIG', 'A0', 'A1', 'A3', 'A6'];
const NETC = { '3V3': 'pwr', '5V': 'v5', VIN: 'v5', GND: 'gnd', SDA: 'sda', SCL: 'scl', TX: 'tx', RX: 'rx', SCK: 'sck', MISO: 'miso', MOSI: 'mosi', NSS: 'cs', RST: 'ctl', BUSY: 'ctl', DIO1: 'ctl', AIN1: 'ctl', AIN2: 'ctl', BIN1: 'ctl', BIN2: 'ctl', SIG: 'ctl', A0: 'ana', A1: 'ana', A3: 'ana', A6: 'ana' };
const NETZH = { '3V3': '3.3 V 電源', '5V': '5 V 電源', VIN: '7 V（Nano VIN）', GND: '接地', SDA: 'I2C 資料', SCL: 'I2C 時脈', TX: '相機 → 主控', RX: '主控 → 相機', SCK: 'SPI 時脈', MISO: 'SPI 資料入', MOSI: 'SPI 資料出', NSS: 'SPI 選擇', RST: 'LoRa 重置', BUSY: 'LoRa 忙碌', DIO1: 'LoRa 中斷', AIN1: '飛輪 A1', AIN2: '飛輪 A2', BIN1: '線圈 B1', BIN2: '線圈 B2', SIG: '燒斷開關', A0: '+X 太陽', A1: '−X 太陽', A3: '+Y 太陽', A6: '−Y 太陽' };
/* 每條網路連到哪些腳：[模組, 腳, 步驟] */
const NETS = {
  '3V3': [['nano', '3V3', 'F2'], ['icm', 'VIN', 'F3'], ['ina', 'VCC', 'F3'], ['sun0', 'VCC', 'F4'], ['sun1', 'VCC', 'F4'], ['sun2', 'VCC', 'F4'], ['sun3', 'VCC', 'F4'], ['lora', '3V3', 'F6'], ['drv', 'SLP', 'F7'], ['fet', 'VCC', 'F8']],
  '5V': [['nano', 'VBUS', 'F2', 1], ['xiao', '5V', 'F5'], ['drv', 'VM', 'F7'], ['mtB', 'OUT+', 'C1']],
  VIN: [['nano', 'VIN', 'C1'], ['mtA', 'OUT+', 'C1']],
  GND: [['nano', 'GND', 'F2'], ['icm', 'GND', 'F3'], ['ina', 'GND', 'F3'], ['sun0', 'GND', 'F4'], ['sun1', 'GND', 'F4'], ['sun2', 'GND', 'F4'], ['sun3', 'GND', 'F4'], ['xiao', 'GND', 'F5'], ['lora', 'GND', 'F6'], ['drv', 'GND', 'F7'], ['fet', 'GND', 'F8'], ['mtA', 'OUT-', 'C1'], ['mtB', 'OUT-', 'C1']],
  SDA: [['nano', 'A4', 'F3'], ['icm', 'SDA', 'F3'], ['ina', 'SDA', 'F3']], SCL: [['nano', 'A5', 'F3'], ['icm', 'SCL', 'F3'], ['ina', 'SCL', 'F3']],
  A0: [['nano', 'A0', 'F4'], ['sun0', 'OUT', 'F4']], A1: [['nano', 'A1', 'F4'], ['sun1', 'OUT', 'F4']], A3: [['nano', 'A3', 'F4'], ['sun2', 'OUT', 'F4']], A6: [['nano', 'A6', 'F4'], ['sun3', 'OUT', 'F4']],
  TX: [['xiao', 'D6', 'F5'], ['nano', 'D0', 'F5']], RX: [['xiao', 'D7', 'F5'], ['nano', 'D1', 'F5']],
  SCK: [['lora', 'SCK', 'F6'], ['nano', 'D13', 'F6']], MISO: [['lora', 'MISO', 'F6'], ['nano', 'D12', 'F6']], MOSI: [['lora', 'MOSI', 'F6'], ['nano', 'D11', 'F6']], NSS: [['lora', 'NSS', 'F6'], ['nano', 'D10', 'F6']], RST: [['lora', 'RST', 'F6'], ['nano', 'D9', 'F6']], BUSY: [['lora', 'BUSY', 'F6'], ['nano', 'D8', 'F6']], DIO1: [['lora', 'DIO1', 'F6'], ['nano', 'D7', 'F6']],
  AIN1: [['drv', 'AIN1', 'F7'], ['nano', 'D5', 'F7']], AIN2: [['drv', 'AIN2', 'F7'], ['nano', 'D6', 'F7']], BIN1: [['drv', 'BIN1', 'F7'], ['nano', 'D3', 'F7']], BIN2: [['drv', 'BIN2', 'F7'], ['nano', 'D4', 'F7']],
  SIG: [['fet', 'SIG', 'F8'], ['nano', 'D2', 'F8']]
};
const MODZH = { nano: 'Nano', icm: 'ICM', ina: 'INA219', xiao: 'XIAO', lora: 'LoRa', drv: 'DRV8833', fet: 'MOSFET', mtA: 'MT3608 A', mtB: 'MT3608 B', sun0: '+X 太陽板', sun1: '−X 太陽板', sun2: '+Y 太陽板', sun3: '−Y 太陽板' };
const MODSTEP = { nano: 'F2', icm: 'F3', ina: 'F3', sun: 'F4', xiao: 'F5', lora: 'F6', drv: 'F7', fet: 'F8', pwr: 'C1', sw: 'C2', ant: 'C3', sp: 'C4', gs: 'C5' };
const LY = { cam: -.445, adcs: -.32, pwr: -.08, obc: .16, lora: .32 };
const LORDER = ['cam', 'adcs', 'pwr', 'obc', 'lora'];
const busX = j => (j - (BUS.length - 1) / 2) * P;

function buildLayered(o) {
  const stage = o.stage, done = new Set(), g = new T3.Group(), h = 1;
  const allF = FSTEPS.map(s => s.id), allC = CSTEPS.map(s => s.id);
  (stage === 1 ? allF.slice(0, o.k) : allF.concat(allC.slice(0, o.k))).forEach(s => done.add(s));
  const ref = { ants: [], wheels: [], parts: {}, wires: [], ex: [], stepObjs: {}, line: null };
  const tag = (o, p) => (o.userData.part = p, o);
  const own = (st, obj) => { (ref.stepObjs[st] = ref.stepObjs[st] || []).push(obj); return obj; };
  const gap = o.explode ? .3 : 0, LYo = {}; LORDER.forEach((k, i) => LYo[k] = LY[k] + i * gap);
  const top = LYo.lora + .2, bot = -h / 2;
  /* 框架 */
  const fr = new T3.Group();
  const H = o.explode ? top - bot + .1 : h;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) add(fr, box(.085, H + .135, .085, M.print), sx * .4575, bot + H / 2, sz * .4575);
  for (const y of [bot + .02, bot + H - .02]) for (const s of [-1, 1]) { add(fr, box(.83, .04, .035, M.print), 0, y, s * .475); add(fr, box(.035, .04, .83, M.print), s * .475, y, 0); }
  for (const k of LORDER) for (const sx of [-1, 1]) add(fr, box(.03, .02, .5, M.printD), sx * .4, LYo[k] - .02, 0);
  tag(fr, 'frame'); g.add(fr); own('F1', fr);
  if (done.has('C2')) for (const [sx, sz] of [[1, 1], [-1, -1]]) { const sw = tag(new T3.Group(), 'sw'); add(sw, box(.11, .05, .06, M.blk), sx * .39, bot - .035, sz * .4575); const lv = box(.1, .006, .03, M.silver); lv.rotation.z = -.25 * sx; add(sw, lv, sx * .37, bot - .068, sz * .4575); g.add(sw); own('C2', sw); }
  /* 背板匯流排 */
  const bpH = top - bot - .04, bpW = BUS.length * P + .05;
  const bpTex = silk(bpW, .12, '#efe9d8', x => { BUS.forEach((n, j) => txt(x, n, busX(j), 0, .0085, -Math.PI / 2, '#3a3a36')); });
  const bp = tag(new T3.Group(), 'bus'); const board = new T3.Mesh(new T3.BoxGeometry(bpW, bpH, .014), std(0xefe9d8, 0, .7)); board.position.set(0, bot + .02 + bpH / 2, -.385); bp.add(board);
  const lab = new T3.Mesh(new T3.PlaneGeometry(bpW, .12), new T3.MeshBasicMaterial({ map: bpTex })); lab.position.set(0, bot + .02 + bpH - .06, -.3775); bp.add(lab);
  BUS.forEach((n, j) => { const c = WC[NETC[n]]; add(bp, box(.006, bpH - .14, .004, std(c, .2, .5)), busX(j), bot + .02 + (bpH - .14) / 2, -.376); });
  g.add(bp); own('F1', bp);
  const busPt = (n, y) => new V(busX(BUS.indexOf(n)), y, -.374);
  /* 托盤 */
  const tray = (k, st, hole) => { const t = new T3.Group(); const tb = new T3.Group(); tag(tb, 'frame'); t.add(tb); t.position.y = LYo[k]; add(tb, box(.78, .02, .78, hole ? M.printD : M.print), 0, -.01, 0); if (hole) add(tb, cyl(.05, .022, M.blk, 20), 0, -.01, 0); g.add(t); own(st, t); return t; };
  const mini = (t, x, z) => { const b = tag(makeBB(17, true), 'bb'); b.position.set(x, .085, z); t.add(b); return b; };
  const PIN = {};   // 模組名 → (腳, 插孔排) → 世界座標
  const placeBB = (name, t, bb, k, c, r, rot, st) => { const m = tag(makeModule(k), k), p0 = m.userData.pins[MOD[k].rows[0][0]], hh = holeLocal(17, c, r).add(bb.position); if (rot) { m.rotation.y = Math.PI; m.position.set(hh.x + p0[0], bb.position.y, hh.z + p0[1]); } else m.position.set(hh.x - p0[0], bb.position.y, hh.z - p0[1]); t.add(m); own(st, m);
    PIN[name] = (pin, row) => { let ri = 0, i = MOD[k].rows[0].indexOf(pin); if (i < 0 || (pin === 'GND' && k === 'nano' && 'hij'.includes(row))) { ri = 1; i = MOD[k].rows[1].indexOf(pin); } const col = rot ? c - i : c + i; const rr = row || (ri ? 'h' : (r === 'a' ? 'b' : r === 'j' ? 'i' : 'a')); return holeLocal(17, col, rr).add(bb.position).add(t.position).setY(t.position.y + .085); }; return m; };
  const placeFree = (name, t, k, x, y, z, st, flip) => { const m = tag(makeModule(k), k); m.position.set(x, y, z); if (flip) m.rotation.x = Math.PI; t.add(m); own(st, m); const pins = m.userData.pins;
    PIN[name] = pin => { const p = pins[pin]; if (!p) return null; return new V(x + p[0], t.position.y + y + (flip ? -.0 + .07 : .07), z + (flip ? -p[1] : p[1])); }; return m; };
  /* 相機層 */
  if (done.has('F5')) { const t = tray('cam', 'F5', true); for (const s of [-1, 1]) tag(add(t, box(.3, .07, .04, M.print), 0, .035, s * .13), 'xiao'); placeFree('xiao', t, 'xiao', 0, .1, 0, 'F5', true); }
  /* 姿態層 */
  if (done.has('F3') || done.has('F7')) {
    const t = tray('adcs', done.has('F7') ? 'F7' : 'F3');
    if (done.has('F3')) { placeFree('icm', t, 'icm', .24, .05, .24, 'F3'); for (const sx of [-1, 1]) own('F3', tag(add(t, cyl(.012, .04, M.brass, 6), .24 + sx * .1, .02, .24), 'icm')); }
    if (done.has('F7')) { const bb = mini(t, -.16, -.12); own('F7', bb); placeBB('drv', t, bb, 'drv', 5, 'a', false, 'F7');
      const mg = tag(new T3.Group(), 'wheel'); add(mg, box(.16, .04, .16, M.printD), .2, .02, -.12); add(mg, cyl(.05, .1, M.silver, 20), .2, .09, -.12); add(mg, box(.1, .05, .1, M.gold), .2, .165, -.12);
      const fw = cyl(.15, .025, M.brass, 32); add(mg, fw, .2, .2, -.12); const mk = box(.04, .027, .03, M.blk); mk.position.x = .11; fw.add(mk); ref.wheels.push(fw);
      const coil = cyl(.04, .34, M.cu, 20); coil.rotation.z = Math.PI / 2; add(mg, tag(coil, 'coil'), -.14, .05, .26); const th = cyl(.016, .44, M.silver, 10); th.rotation.z = Math.PI / 2; add(mg, tag(th, 'coil'), -.14, .05, .26); t.add(mg); own('F7', mg); }
  }
  /* 電源層（進階） */
  if (done.has('C1')) { const t = tray('pwr', 'C1');
    const bh = tag(new T3.Group(), 'bat'); add(bh, box(.72, .02, .22, M.blk), 0, .01, .17); for (const s of [-1, 1]) add(bh, box(.02, .2, .22, M.blk), s * .35, .1, .17); const c = cyl(.09, .64, M.cell, 32); c.rotation.z = Math.PI / 2; add(bh, c, 0, .11, .17); for (const x of [-.18, .18]) add(bh, box(.03, .006, .2, M.blk), x, .205, .17); t.add(bh); own('C1', bh);
    placeFree('cn', t, 'cn', -.25, .03, -.18, 'C1'); placeFree('mtA', t, 'mt', .12, .03, -.27, 'C1'); placeFree('mtB', t, 'mt', .12, .03, -.07, 'C1'); }
  /* 主控層 */
  if (done.has('F2')) { const t = tray('obc', 'F2'); const bb = mini(t, -.12, -.17); own('F2', bb); placeBB('nano', t, bb, 'nano', 2, 'c', false, 'F2');
    if (done.has('F3')) { placeFree('ina', t, 'ina', .2, .05, .2, 'F3'); for (const sx of [-1, 1]) own('F3', tag(add(t, cyl(.012, .04, M.brass, 6), .2 + sx * .1, .02, .2), 'ina')); } }
  /* 通訊層 */
  if (done.has('F6') || done.has('F8')) { const t = tray('lora', done.has('F6') ? 'F6' : 'F8'); const bb = mini(t, -.08, .1); own(done.has('F6') ? 'F6' : 'F8', bb);
    if (done.has('F6')) { placeBB('lora', t, bb, 'lora', 2, 'a', false, 'F6'); const an = cyl(.006, .25, M.blk, 6); an.rotation.z = Math.PI / 2; own('F6', add(t, tag(an, 'lora'), .25, .2, -.2)); }
    if (done.has('F8')) placeBB('fet', t, bb, 'fet', 16, 'j', true, 'F8'); }
  /* 四面的太陽感測小板 */
  if (done.has('F4')) [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([x, z], i) => { const s = tag(new T3.Group(), 'sun'); const y = LYo.obc + .02; s.position.set(x * .53, y, z * .53); if (x) s.rotation.y = Math.PI / 2; add(s, box(.16, .1, .012, M.green), 0, 0, 0); const l = cyl(.026, .012, M.ldr, 20); l.rotation.x = Math.PI / 2; add(s, l, -.03, .01, (x || z) * .0); add(s, box(.03, .012, .01, std(0xd9c29a, 0, .6)), .04, -.02, 0); if (!(done.has('C4'))) { g.add(s); own('F4', s); }
    const dir = x ? new V(-x, 0, 0) : new V(0, 0, -z); PIN['sun' + i] = pin => s.position.clone().add(dir.clone().multiplyScalar(.01)).add(new V(0, { VCC: -.03, GND: -.04, OUT: -.05 }[pin], 0)); });
  /* 接線：每一支腳拉到背板同名的匯流排線 */
  for (const [net, ends] of Object.entries(NETS)) for (const [mod, pin, st, usbOnly] of ends) {
    if (!done.has(st) || !PIN[mod]) continue; if (usbOnly && stage === 2) continue;
    const a = PIN[mod](pin); if (!a) continue; const b = busPt(net, Math.max(a.y + .03, bot + .06));
    const w = tag(wire(a, b, WC[NETC[net]], .25), 'wire'); g.add(w); ref.wires.push({ g: w, st, net, mod, pin });
  }
  /* 頂板與捲尺天線（進階） */
  if (done.has('C3')) {
    const a = new T3.Group(); const yT = bot + H; tag(add(a, box(.8, .03, .8, M.print), 0, yT + .035, 0), 'top'); tag(add(a, box(.12, .04, .08, M.white), 0, yT + .07, 0), 'top');
    tag(add(a, box(.1, .008, .008, M.nich), .3, yT + .06, 0), 'burn');
    for (const s of [1, -1]) { const pv = tag(new T3.Group(), 'ant'); pv.position.set(s * .53, yT + .045, 0); const t = box(.81, .004, .12, M.tape); t.position.x = s * .405; pv.add(t); a.add(pv); ref.ants.push({ pv, s }); }
    const ln = tag(new T3.Group(), 'burn'); for (const s of [-1, 1]) { add(ln, box(1.1, .006, .006, M.line), 0, yT - .35, s * .53); add(ln, box(.006, .006, 1.07, M.line), s * .545, yT - .35, 0); } a.add(ln); ref.line = ln;
    g.add(a); own('C3', a); ref.parts.ant = a;
  }
  if (done.has('C4')) { const sp = tag(new T3.Group(), 'panel'); for (const [x, z] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const m = x ? box(.012, .82, .82, M.panel) : box(.82, .82, .012, M.panel); m.position.set(x * .508, -.02, z * .508); const l = cyl(.028, .02, M.ldr, 16); if (x) l.rotation.z = Math.PI / 2; else l.rotation.x = Math.PI / 2; l.position.set(x * .012, .44, z * .012); m.add(l); sp.add(m); } sp.visible = !o.xray; g.add(sp); own('C4', sp); ref.parts.sp = sp; }
  if (done.has('C5') && o.gs) { const gs = tag(new T3.Group(), 'gs'); gs.position.set(2.1, -.585, .35); add(gs, box(.56, .06, .32, M.printD), 0, .03, 0); add(gs, box(.5, .016, .25, M.blk), 0, .068, 0); add(gs, box(.24, .006, .13, M.oled), -.08, .079, 0); add(gs, cyl(.025, .85, M.blk, 16, .016), -.22, .55, -.08);
    const lap = new T3.Group(); lap.position.set(0, 0, -1.1); add(lap, box(1.1, .03, .72, M.lap), 0, .015, 0); const scr = new T3.Group(); scr.position.set(0, .03, -.36); scr.rotation.x = -.22; add(scr, box(1.1, .7, .02, M.lap), 0, .35, 0); add(scr, box(1.02, .62, .002, M.screen), 0, .35, .011); lap.add(scr); gs.add(lap); g.add(gs); own('C5', gs); }
  if (stage === 1 && done.has('F2')) { const usb = new T3.CatmullRomCurve3([new V(-.4, LYo.obc + .1, -.17), new V(-.7, LYo.obc + .05, -.1), new V(-1.1, -.55, .1), new V(-1.6, -.58, .3)]); own('F2', g.add(tag(new T3.Mesh(new T3.TubeGeometry(usb, 30, .014, 8), M.wK), 'usb')) && g.children[g.children.length - 1]); }
  g.userData.ref = ref; return g;
}

const g = buildLayered({ stage: 2, k: CSTEPS.length, explode: false, xray: false, gs: false });
return { g, ref: g.userData.ref, M, setDeploy };
};
