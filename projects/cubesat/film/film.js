/* 壢方衛星 AiCubeSat 作品動畫，30 秒。所有動作、鏡頭、文字都由時間 t 推導。
   同一份分鏡給三個版本用：直式（IG）、橫式（YouTube）、網頁（依視窗形狀即時構圖）。
   Film(canvas, hud, build, opt) → { DUR, size(w, h, dpr), draw(t), events() } */
window.Film = function (cv, hud, build, opt) {
'use strict';
const INK = 0x121212, ORG = 0xff4d1f, PAPER = 0xf4f3ef;
/* 虛擬畫布：直式寬固定 1080，橫式高固定 1080 */
let W = 1080, H = 1920, SC = 1, wide = false, PX = 1;
const ren = new THREE.WebGLRenderer({ canvas: cv, antialias: true, preserveDrawingBuffer: !!opt.rec, powerPreference: 'high-performance' });
ren.outputEncoding = THREE.sRGBEncoding; ren.autoClear = false;
const X = hud.getContext('2d');
const scene = new THREE.Scene();
{ const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#ecebe6'); gr.addColorStop(1, '#d6d3ca'); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const tx = new THREE.CanvasTexture(c); tx.encoding = THREE.sRGBEncoding; scene.background = tx; }
scene.add(new THREE.HemisphereLight(0xffffff, 0xcfcbc0, .75));
const dl = new THREE.DirectionalLight(0xffffff, .85); dl.position.set(2.5, 4, 3); scene.add(dl);
const dl2 = new THREE.DirectionalLight(0xffffff, .35); dl2.position.set(-3, -1, -2); scene.add(dl2);
const cam = new THREE.PerspectiveCamera(40, W / H, .02, 60);
const built = build(), sat = built.g, ref = built.ref, M = built.M, setDeploy = built.setDeploy;
setDeploy(ref, 0); if (ref.line) ref.line.visible = false; sat.updateMatrixWorld(true); scene.add(sat);
const kids = sat.children.slice();

/* 線稿材質 */
const BASE = new THREE.MeshBasicMaterial({ color: PAPER, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true });
const BASEO = new THREE.MeshBasicMaterial({ color: ORG, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, transparent: true, opacity: 0 });
const LINE = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .92 }), GRID = new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: .45 });
const LINEO = new THREE.LineBasicMaterial({ color: ORG, transparent: true });

/* 構件：pivot group at the piece's center */
const PDEF = [
  ['框架', 'FRAME', [0]], ['分離開關', 'SWITCHES', [1, 2]], ['背板匯流排', 'BACKPLANE', [3]],
  ['相機層', 'CAMERA', [4]], ['姿態層', 'ATTITUDE', [5]], ['電源層', 'POWER', [6]], ['主控層', 'COMPUTER', [7]], ['通訊層', 'RADIO', [8]],
  ['頂板與捲尺天線', 'ANTENNA', [79]],
];
const layerIdx = [4, 5, 6, 7, 8], lyC = layerIdx.map(i => new THREE.Box3().setFromObject(kids[i]).getCenter(new THREE.Vector3()).y);
for (let i = 9; i <= 78; i++) { const c = new THREE.Box3().setFromObject(kids[i]).getCenter(new THREE.Vector3()).y; let best = 0; lyC.forEach((y, j) => { if (Math.abs(y - c) < Math.abs(lyC[best] - c)) best = j; }); PDEF[3 + best][2].push(i); }
const PIECES = [];
function mkPiece(name, en, objs) {
  const b = new THREE.Box3(); objs.forEach(o => b.expandByObject(o)); const c = b.getCenter(new THREE.Vector3());
  const pv = new THREE.Group(); pv.position.copy(c); sat.add(pv);
  for (const o of objs) { o.updateMatrixWorld(true); const wm = o.matrixWorld.clone(); pv.updateMatrixWorld(true); const inv = new THREE.Matrix4().copy(pv.matrixWorld).invert(); o.parent.remove(o); pv.add(o); o.matrix.copy(inv.multiply(wm)); o.matrix.decompose(o.position, o.quaternion, o.scale); }
  const p = { name, en, pv, home: c.clone(), box: b.clone(), size: b.getSize(new THREE.Vector3()), meshes: [] }; pv.traverse(m => { if (m.isMesh) p.meshes.push(m); });
  PIECES.push(p); return p;
}
for (const [n, e, ix] of PDEF) mkPiece(n, e, ix.map(i => kids[i]));
{ const sp = kids[80]; const pans = sp.children.slice(); pans.forEach((m, i) => mkPiece('太陽能板', 'SOLAR PANEL', [m])); }
const HERO = PIECES[8], NP = PIECES.length;
/* 散開位置（固定亂數） */
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
for (const p of PIECES) {
  const d = p.home.clone(); d.y *= .6; if (d.length() < .1) d.set(rnd() - .5, .3, rnd() - .5); d.normalize();
  d.x += (rnd() - .5) * .8; d.z += (rnd() - .5) * .8 - .35; d.y += (rnd() - .2) * .7; d.normalize();
  p.scat = p.home.clone().addScaledVector(d, .75 + rnd() * .75);
  p.sq = new THREE.Quaternion().setFromEuler(new THREE.Euler((rnd() - .5) * 2.4, (rnd() - .5) * 2.4, (rnd() - .5) * 2.4));
}
PIECES[0].scat.set(.2, -.1, -.4); PIECES[0].sq.setFromEuler(new THREE.Euler(.5, .7, .2));

/* 組裝段的起飛位置：全部讓到衛星後方與兩側，不擋住各層 */
PIECES.forEach((p, i) => { p.scat2 = p.scat.clone(); if (i > 0 && p.scat2.z > -.5) p.scat2.z = -.5 - .3 * (i % 3); });
PIECES[9].scat2.set(1.5, .1, -1.0); PIECES[10].scat2.set(-1.25, .75, -1.1); PIECES[11].scat2.set(-1.45, -.35, -.9); PIECES[12].scat2.set(1.15, 1.05, -1.2);
/* ---------- 時間工具 ---------- */
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), sm = x => (x = cl(x), x * x * (3 - 2 * x)), eo = x => 1 - (1 - cl(x)) ** 3, eio = x => (x = cl(x), x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2);
const seg = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const V3 = (x, y, z) => new THREE.Vector3(x, y, z), vmix = (a, b, k) => a.clone().lerp(b, k);
const EV = []; const ev = (t, type, o) => EV.push(Object.assign({ t, type }, o || {}));
function sph(r, az, el, c = V3(0, 0, 0)) { return V3(c.x + r * Math.cos(el) * Math.sin(az), c.y + r * Math.sin(el), c.z + r * Math.cos(el) * Math.cos(az)); }
function arcPos(a, b, c, k) { /* 繞中心 c 的球面弧插值 */ const A = a.clone().sub(c), B = b.clone().sub(c), ra = A.length(), rb = B.length(); const q = new THREE.Quaternion().setFromUnitVectors(A.clone().normalize(), B.clone().normalize()); const qi = new THREE.Quaternion().slerp(q, k); return A.normalize().applyQuaternion(qi).multiplyScalar(mix(ra, rb, k)).add(c); }

/* ---------- 時間表 ---------- */
const T = { grow0: .15, grow1: 2.3, boom: 2.45, sweep0: 2.5, sweep1: 3.3, wipe1: 3.55, asm0: 3.85, dep0: 11.0, cmp0: 13.0, end0: 21.0, fin: 27.6, dur: 30 };
const GROW = PIECES.map((p, i) => T.grow0 + i / (NP - 1) * (T.grow1 - T.grow0));
const ASM = []; /* [飛起, 落定] */
{ let s = 4.15; ASM[0] = [s, s + .95]; s += .9;
  for (let i = 1; i < 8; i++) { ASM[i] = [s, s + .42]; s += .3; }
  ASM[8] = [s + .1, 9.55]; /* hero: fly to camera, hold, land */
  s = 9.5; for (let i = 9; i < NP - 1; i++) { ASM[i] = [s, s + .38]; s += .22; }
  ASM[NP - 1] = [s + .05, 10.85]; }
const HERO_T = { arrive: ASM[8][0] + .55, leave: 9.0 };
/* 事件 */
GROW.forEach((t, i) => ev(t, 'grow', { i }));
ev(T.boom, 'boom'); ev(T.sweep0, 'sweep'); ev(T.wipe1 + .1, 'wipe');
ASM.forEach(([a, b], i) => ev(b, 'land', { i, big: i === 0 || i === 8 || i === NP - 1 }));
ev(HERO_T.arrive, 'heroHold'); ev(11.35, 'burn'); ev(11.55, 'deploy');
ev(T.cmp0 - .2, 'wipe'); [13.1, 15.9, 18.6].forEach((t, i) => ev(t, 'angle', { i }));
[15.4, 18.1].forEach(t => ev(t, 'relay'));
[0, 1, 2].forEach(a => [0, 1, 2].forEach(k => ev([13.1, 15.9, 18.6][a] + .55 + k * .38, 'mark')));
const LIFT = [1, 2, 3, 4, 5, 6, 7, 8]; /* 拉開的層 */
ev(22.0, 'apart'); ev(24.4, 'together'); ev(T.fin - .2, 'bell');

/* 鏡頭 */
const C0 = V3(0, .02, 0);
const asmCam = k => sph(mix(5.1, 4.7, k), mix(.62, .2, k), mix(.36, .24, k), V3(0, .08, 0));
function camAt(t) {
  let p, tg = C0.clone(), f = 38;
  if (t < T.boom + .15) { const k = t / (T.boom + .15); p = sph(5.4 - .3 * k, .55 + .25 * k, .3, V3(0, .05, 0)); tg = V3(0, .02, 0); }
  else if (t < T.asm0) { const k = eio(seg(t, T.boom + .15, T.asm0 + .1)); const a = sph(5.1, .8, .3, V3(0, .05, 0)), b = V3(.25, .3, .9); p = vmix(a, b, k); tg = vmix(V3(0, .02, 0), V3(-.3, .1, -1.2), k); f = mix(38, 52, k); }
  else if (t < T.dep0) { /* 斜上方，看進層與層之間 */ const k = seg(t, T.asm0, T.dep0); p = asmCam(k); tg = V3(0, .08, 0); f = 42; }
  else if (t < T.cmp0 - .2) { const k = eio(seg(t, T.dep0 - .1, 12.4)); p = vmix(asmCam(1), sph(6.9, .22, .3, V3(0, .1, 0)), k); tg = vmix(V3(0, .08, 0), V3(0, .15, 0), k); f = mix(42, 40, k); }
  else if (t < T.end0) { /* 對照：側面 → 正面 → 俯視，前後接力 */
    const side = sph(5.4, Math.PI / 2, 0, V3(0, 0, 0)), front = sph(5.4, 0, 0), top = V3(0, 5.4, .001);
    if (t < 15.3) { p = side.clone(); }
    else if (t < 15.9) { const k = eio(seg(t, 15.3, 15.9)); p = arcPos(side, front, C0, k); p.multiplyScalar(1 - .55 * Math.sin(k * Math.PI)); }
    else if (t < 18.0) p = front.clone().multiplyScalar(1 - .02 * seg(t, 15.9, 18));
    else if (t < 18.6) { const k = eio(seg(t, 18.0, 18.6)); p = arcPos(front, top, C0, k); p.multiplyScalar(1 - .5 * Math.sin(k * Math.PI)); }
    else p = top.clone().multiplyScalar(1 - .02 * seg(t, 18.6, 21));
    f = 30;
  }
  else { /* 結尾：俯視 → 斜上方 → 滑到下方仰望 */
    const top = V3(0, 5.3, .001), obl = sph(5.3, .7, .6, V3(0, .2, 0)), FN = { r: 7.9, az: .42, el: .4, f: 40, ty: .3 }, low = sph(FN.r, FN.az, FN.el, V3(0, .1, 0));
    if (t < 22.2) { const k = eio(seg(t, T.end0, 22.2)); p = arcPos(top, obl, C0, k); f = mix(30, 40, k); tg = V3(0, mix(0, .25, k), 0); }
    else if (t < 24.4) { p = obl.clone(); f = 40; tg = V3(0, .25 + .35 * sm(seg(t, 22.2, 24)), 0); p.y += .35 * sm(seg(t, 22.2, 24)); p.addScaledVector(p.clone().sub(tg).normalize(), .6 * sm(seg(t, 22.2, 24))); }
    else { const k = seg(t, 24.4, 27.4), e = 1 - (1 - cl(k)) ** 2.6; const o2 = obl.clone(); o2.y += .35; p = arcPos(o2, low, V3(0, .3, 0), e); tg = vmix(V3(0, .6, 0), V3(0, FN.ty == null ? .14 : FN.ty, 0), e); f = mix(40, FN.f, e);
      if (t > 27.4) { const d = t - 27.4; p = arcPos(low, sph(FN.r, FN.az - .02, FN.el - .01, V3(0, .1, 0)), V3(0, .1, 0), cl(d / 3) * .3); } }
  }
  return { p, tg, f };
}

/* ---------- 合併：每層的小零件併成幾個大網格，手機才跑得動 ---------- */
const NODES = [];
function mergeNode(root, meshes, flags) {
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert(), by = new Map(), base = [], edge = [], wire = [], grid = [], m4 = new THREE.Matrix4(), nm = new THREE.Matrix3(), v = new THREE.Vector3();
  const pushP = (arr, pts) => { for (const p of pts) { v.copy(p).applyMatrix4(m4); arr.push(v.x, v.y, v.z); } };
  for (const m of meshes) {
    let on = true; for (let o = m; o && o !== sat; o = o.parent) if (!o.visible) on = false; if (!on) continue;
    m4.multiplyMatrices(inv, m.matrixWorld); nm.getNormalMatrix(m4);
    const g0 = m.geometry, tube = g0.type === 'TubeGeometry', g = g0.index ? g0.toNonIndexed() : g0, P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv;
    const groups = Array.isArray(m.material) ? g0.groups : [{ start: 0, count: P.count, materialIndex: 0 }], mats = Array.isArray(m.material) ? m.material : [m.material];
    for (const gr of groups) { const mat = mats[gr.materialIndex] || mats[0]; if (!by.has(mat)) by.set(mat, { p: [], n: [], u: [] }); const o = by.get(mat);
      for (let i = gr.start; i < Math.min(P.count, gr.start + gr.count); i++) { v.fromBufferAttribute(P, i).applyMatrix4(m4); o.p.push(v.x, v.y, v.z); if (!tube) base.push(v.x, v.y, v.z); v.fromBufferAttribute(N, i).applyMatrix3(nm).normalize(); o.n.push(v.x, v.y, v.z); o.u.push(U ? U.getX(i) : 0, U ? U.getY(i) : 0); } }
    if (tube) { const q = g0.parameters.path.getPoints(24), a = []; for (let i = 1; i < q.length; i++) a.push(q[i - 1], q[i]); pushP(wire, a); }
    else { const e = new THREE.EdgesGeometry(g0, 28).attributes.position, a = []; for (let i = 0; i < e.count; i++) a.push(new THREE.Vector3().fromBufferAttribute(e, i)); pushP(edge, a); }
    if (m.material === M.panel) { const b = g0.parameters, th = Math.min(b.width, b.depth) / 2 + .001, a = [];
      for (const s of [-1, 1]) for (let i = 1; i < 4; i++) { const u = -.41 + i * .205; if (b.width < .1) a.push([s * th, -.41, u], [s * th, .41, u], [s * th, u, -.41], [s * th, u, .41]); else a.push([-.41, u, s * th], [.41, u, s * th], [u, -.41, s * th], [u, .41, s * th]); }
      pushP(grid, a.map(p => new THREE.Vector3(...p))); }
  }
  const geo = (p, n, u) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); if (n) { g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); } return g; };
  const solid = new THREE.Group(), line = new THREE.Group(), flash = new THREE.Group();
  for (const [mat, o] of by) solid.add(new THREE.Mesh(geo(o.p, o.n, o.u), mat));
  const bm = new THREE.Mesh(geo(base), BASE), eg = geo(edge), el = new THREE.LineSegments(eg, LINE); bm.renderOrder = 1; line.add(bm, el);
  if (wire.length) line.add(new THREE.LineSegments(geo(wire), LINE)); if (grid.length) line.add(new THREE.LineSegments(geo(grid), GRID));
  flash.add(new THREE.LineSegments(eg, LINEO)); for (const g of [line, flash]) g.children.forEach(c => { if (c.isLineSegments) c.renderOrder = 2; });
  return Object.assign({ solid, line, flash, bm, el }, flags);
}
for (const p of PIECES) {
  const rest = [], burn = [], ants = new Map();
  for (const m of p.meshes) { let a = null, b = false; for (let o = m; o && o !== p.pv; o = o.parent) { if (ref.ants.some(x => x.pv === o)) a = o; if (o.userData.part === 'burn') b = true; } a ? ants.set(a, (ants.get(a) || []).concat(m)) : b ? burn.push(m) : rest.push(m); }
  const out = []; const mk = (root, ms, fl) => { if (ms.length) { root.updateMatrixWorld(true); out.push([root, mergeNode(root, ms, Object.assign({ p }, fl))]); } };
  mk(p.pv, rest, {}); mk(p.pv, burn, { burn: 1 }); for (const [root, ms] of ants) mk(root, ms, { ant: 1 });
  for (const m of p.meshes) m.parent.remove(m);
  for (const [root, n] of out) { root.add(n.solid, n.line, n.flash); NODES.push(n); }
}

/* ---------- 遮擋轉場用的前景構件 ---------- */
function mkWiper(i) { const g = new THREE.Group(); for (const n of NODES) if (n.p === PIECES[i]) g.add(n.solid.clone(true)); g.visible = false; scene.add(g); return g; }
const WIPE1 = mkWiper(9), WIPE2 = mkWiper(2);
function wiper(g, t, t0, dur) {
  const k = seg(t, t0, t0 + dur); g.visible = k > 0 && k < 1; if (!g.visible) return;
  const fw = new THREE.Vector3(); cam.getWorldDirection(fw); const rt = new THREE.Vector3().crossVectors(fw, cam.up).normalize(), rng = wide ? .85 : .75;
  g.position.copy(cam.position).addScaledVector(fw, .28).addScaledVector(rt, mix(rng, -rng, k)); g.quaternion.copy(cam.quaternion); g.rotateY(Math.PI / 2); g.scale.setScalar(.9);
}

/* ---------- 鏡頭構圖 ---------- */
let OX = 0;
function applyCam(c, t) {
  cam.position.copy(c.p); const k = wide ? mix(.7, .61, sm(seg(t, 24.4, 27))) : H / 1920;
  cam.fov = 2 * Math.atan(Math.tan(c.f * Math.PI / 360) * k) * 180 / Math.PI; cam.aspect = W / H;
  /* 橫式：有文字的段落把主體往右讓，結尾回到正中 */
  const full = wide ? Math.min(230, (W - 1080) * .28) : 0;
  OX = full * sm(seg(t, T.asm0 - .02, T.asm0)) * (1 - eio(seg(t, T.end0, 23)));
  const py = wide ? mix(30, 66, sm(seg(t, 24.4, 27))) : H * 210 / 1920;
  cam.setViewOffset(W, H, -OX, py, W, H); cam.updateProjectionMatrix(); cam.lookAt(c.tg); cam.updateMatrixWorld(true);
}

/* ---------- 狀態 ---------- */
function pieceState(p, i, t) {
  /* 回傳 {pos, quat, sy, mode, flash, vis} */
  let pos = p.home.clone(), q = new THREE.Quaternion(), sy = 1, mode = 0, flash = 0, vis = true;
  if (t < T.boom) { const k = seg(t, GROW[i], GROW[i] + .3); vis = k > 0; sy = .001 + eo(k) * .999; pos.y -= (1 - eo(k)) * .06; }
  else if (t < T.asm0) { const k = eo(seg(t, T.boom, T.boom + 1.25)); pos = vmix(p.home, p.scat, k); q.slerp(p.sq, k); mode = t < T.sweep1 ? -1 : 1; /* 掃光：左材質、右線稿 */
    const dr = .35 * seg(t, T.boom + 1.2, T.asm0); pos.addScaledVector(p.scat.clone().sub(p.home).normalize(), dr); }
  else if (t < T.dep0) { const [a, b] = ASM[i];
    if (i === 8) { const ca = camAt(t); const fw = ca.tg.clone().sub(ca.p).normalize(); const hold = ca.p.clone().addScaledVector(fw, wide ? 4.3 : 4.0); { const rt = new THREE.Vector3().crossVectors(fw, V3(0, 1, 0)).normalize(), up = new THREE.Vector3().crossVectors(rt, fw); hold.addScaledVector(up, wide ? .5 : .6); }
      const toC = ca.p.clone().sub(hold).normalize(); toC.lerp(V3(0, 1, 0), .35).normalize(); const qh = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), toC).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, .6, 0)));
      if (t < HERO_T.arrive) { const k = eio(seg(t, a, HERO_T.arrive)); pos = vmix(p.scat2, hold, k); q.copy(p.sq).slerp(qh, k); }
      else if (t < HERO_T.leave) { pos = hold; q.copy(qh); const w = (t - HERO_T.arrive); q.multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, w * .18, 0))); mode = t > HERO_T.arrive + .35 ? 1 : 0; flash = mode && t < HERO_T.arrive + .6; }
      else { const k = eio(seg(t, HERO_T.leave, b)); const qh2 = qh.clone().multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(0, (HERO_T.leave - HERO_T.arrive) * .18, 0))); pos = vmix(hold, p.home, k); q.copy(qh2).slerp(new THREE.Quaternion(), k); mode = 1; flash = t > b - .02 && t < b + .22; if (t >= b) flash = t < b + .22; }
      if (t >= b) { pos = p.home.clone(); q = new THREE.Quaternion(); }
    } else {
      const k = eio(seg(t, a, b)); pos = vmix(p.scat2, p.home, k); q.copy(p.sq).slerp(new THREE.Quaternion(), k);
      mode = t >= b ? 1 : 0; flash = t >= b && t < b + .22;
    }
  }
  else if (t < T.end0) { mode = 1; }
  else { mode = 1;
    /* 拉開：層按順序往上 */
    const L = LIFT.indexOf(i), up = L < 0 ? 0 : (L + 1) * .105;
    const ka = eio(seg(t, 22.0 + (L < 0 ? 0 : L * .13), 23.3 + (L < 0 ? 0 : L * .13))), kb = eio(seg(t, 24.4 + (L < 0 ? 0 : (7 - L) * .1), 25.5 + (L < 0 ? 0 : (7 - L) * .1)));
    const k = ka; pos.y += up * k;
    if (i >= 9) { const d = p.home.clone(); d.y = 0; d.normalize(); const ko = eio(seg(t, 22.0, 23.2)), kp = eio(seg(t, 24.3 + (i - 9) * .12, 25.7 + (i - 9) * .12)), th = kp * Math.PI / 2, hh = p.home.y - pos.y * 0 + .41;
      const hinge = p.home.clone(); hinge.y -= .41; hinge.addScaledVector(d, mix(.55 * ko, .06, kp)); const u = V3(0, Math.cos(th), 0).addScaledVector(d, Math.sin(th));
      pos = hinge.addScaledVector(u, .41); q.setFromUnitVectors(V3(0, 1, 0), u); }
    p.lift = (i >= 9 ? eio(seg(t, 22.0, 23.2)) : k) * (1 - sm(seg(t, 24.2, 24.8)));
    if (t > 26.1) mode = 0;
  }
  return { pos, q, sy, mode, flash, vis };
}

function setState(t) {
  const org = t > T.fin; BASEO.opacity = .22 * sm(seg(t, T.fin, T.fin + .5)); BASE.opacity = 1 - sm(seg(t, 26.2, 27.2));
  for (const n of NODES) if (n.ant) { n.bm.material = org ? BASEO : BASE; n.el.material = org ? LINEO : LINE; }
  setDeploy(ref, t < 11.55 ? 0 : t < T.end0 ? 1.06 * eo(seg(t, 11.55, 11.95)) - .06 * sm(seg(t, 11.95, 12.3)) : 1); if (ref.line) ref.line.visible = false;
  PIECES.forEach((p, i) => { p.lift = 0; const s = pieceState(p, i, t); p.pv.visible = s.vis; p.pv.position.copy(s.pos); p.pv.quaternion.copy(s.q); p.pv.scale.set(1, s.sy, 1); p.st = s; });
  sat.updateMatrixWorld(true);
}
/* force：null 依各件狀態，1 全部材質，0 全部線稿 */
function show(force, t) { for (const n of NODES) { const mode = force == null ? n.p.st.mode : force; n.solid.visible = !!mode; n.line.visible = !mode; n.flash.visible = !!mode && (!!n.p.st.flash || (!!n.burn && t > 11.3 && t < 11.6)); } }

/* ---------- 2D 疊字 ---------- */
const EN = "'Archivo'", ZH = "'Noto Sans TC','Noto Sans CJK TC',sans-serif";
const enF = (w, s) => `${w} condensed ${s}px ${EN},${ZH}`, zhF = (w, s) => `${w} ${s}px ${ZH}`;
const py = v => wide ? v : v * H / 1920;           /* 直式的高度位置依畫面比例縮放 */
function brand(a) {
  const x = wide ? 84 : 72, y = wide ? 84 : py(262); X.save(); X.fillStyle = '#ff4d1f'; X.fillRect(x, y, 30, 30);
  X.fillStyle = '#121212'; X.font = enF(800, 46); X.textBaseline = 'middle'; X.fillText('TOSAINT', x + 44, y + 17);
  X.globalAlpha = a; X.font = zhF(500, 26); X.fillText('壢方衛星　AiCubeSat', x, y + 68); X.restore();
}
function info(n, zh, l2, a) { if (a <= 0) return; X.save(); X.globalAlpha = a; X.fillStyle = '#121212'; X.textBaseline = 'alphabetic';
  const x = wide ? 84 : 72, y = wide ? 934 : py(1388); X.font = enF(700, 50); X.fillText(n, x, y); const w = X.measureText(n).width;
  X.font = zhF(700, 34); X.fillText(zh, x + w + 22, y - 2); X.font = zhF(500, 24); X.fillStyle = 'rgba(18,18,18,.62)'; X.fillText(l2, x, y + 42); X.restore(); }
function proj(v) { const p = v.clone().project(cam); return [(p.x + 1) / 2 * W, (1 - p.y) / 2 * H]; }
function marks(t, ang, t0) {
  const pts = [[V3(.5, -.57, .5), V3(.5, .57, -.5), V3(.53, -.43, -.41)], [V3(-.5, -.57, .5), V3(.5, .57, .5), V3(.41, -.43, .53)], [V3(-.5, .57, .5), V3(.5, .57, -.5), V3(.5, .57, .5)]][ang];
  X.save(); X.strokeStyle = X.fillStyle = '#ff4d1f'; X.lineWidth = 2.5;
  pts.forEach((v, k) => { const a = sm(seg(t, t0 + .55 + k * .38, t0 + .75 + k * .38)) * (1 - sm(seg(t, t0 + 2.1, t0 + 2.3))); if (a <= 0) return; const [x, y] = proj(v); X.globalAlpha = a; const r = 16 + 10 * (1 - a);
    X.beginPath(); X.moveTo(x - r, y); X.lineTo(x + r, y); X.moveTo(x, y - r); X.lineTo(x, y + r); X.stroke(); X.beginPath(); X.arc(x, y, 5, 0, 7); X.stroke();
    X.font = zhF(700, 21); X.textBaseline = 'middle'; X.fillText('對位 ' + String(ang * 3 + k + 1).padStart(2, '0'), x + 22, y - 18); });
  X.restore();
}

/* ---------- 一格 ---------- */
function split(xpx, fnL, fnR) { /* 左右兩種樣子各畫一半 */
  const x = Math.round(Math.max(0, Math.min(W, xpx)) * SC), w = Math.ceil(W * SC) + 1, h = Math.ceil(H * SC) + 1; ren.setScissorTest(true);
  if (x > 0) { fnL(); ren.setScissor(0, 0, x, h); ren.render(scene, cam); }
  if (x < Math.floor(W * SC)) { fnR(); ren.setScissor(x, 0, w - x, h); ren.render(scene, cam); }
  ren.setScissorTest(false);
}
const CUT_S = new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), CUT_L = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
function draw(t) {
  t = Math.max(0, Math.min(T.dur, t));
  applyCam(camAt(t), t); setState(t);
  ren.setScissorTest(false); ren.clear(); ren.clippingPlanes = [];
  wiper(WIPE1, t, T.asm0 - .25, .5); wiper(WIPE2, t, T.cmp0 - .25, .5);
  const sweepX = t < T.sweep0 ? 0 : t < T.sweep1 ? eio(seg(t, T.sweep0, T.sweep1)) * 1.3 - .15 : 2; let divX = null;
  if (t >= T.cmp0 - .2 && t < T.end0 + .4) {
    const A = [[13.0, 15.3, .82, .46], [15.9, 18.0, .3, .56], [18.6, 21.0, .7, .44]]; let x = 1;
    for (const [a, b, x0, x1] of A) if (t >= a - .3 && t < b + .6) x = mix(x0, x1, eio(seg(t, a + .15, b - .2)));
    if (t >= 15.3 && t < 15.9) x = mix(.46, .3, eio(seg(t, 15.3, 15.9))); if (t >= 18.0 && t < 18.6) x = mix(.56, .7, eio(seg(t, 18.0, 18.6)));
    if (t >= T.end0) x = mix(.44, 1, eio(seg(t, T.end0, T.end0 + .4))); if (t < T.cmp0) x = mix(1, .82, eio(seg(t, T.cmp0 - .2, T.cmp0 + .2)));
    const rel = f => wide ? W / 2 + OX + (f - .5) * 870 : f * W; divX = x > .82 ? mix(rel(.82), W, (x - .82) / .18) : rel(x);
    const hid = t < 15.6 ? PIECES[9] : t < 18.3 ? PIECES[11] : null;   /* 線稿那半拿掉正對鏡頭的太陽能板 */
    split(divX, () => show(1, t), () => { show(0, t); if (hid) hid.pv.visible = false; }); if (hid) hid.pv.visible = true;
  } else if (t >= T.boom && t < T.sweep1) split(sweepX * W, () => show(1, t), () => show(0, t));
  else if (t > 24.9 && t <= 26.1) { /* 由上往下轉成線稿 */
    const y = mix(1.75, -.95, sm(seg(t, 24.9, 26.1))); CUT_S.constant = y; CUT_L.constant = -y;
    ren.clippingPlanes = [CUT_S]; show(1, t); ren.render(scene, cam); const bg = scene.background; scene.background = null;
    ren.clippingPlanes = [CUT_L]; show(0, t); ren.render(scene, cam); scene.background = bg; ren.clippingPlanes = [];
  } else { show(null, t); ren.render(scene, cam); }

  X.setTransform(PX, 0, 0, PX, 0, 0); X.clearRect(0, 0, W, H);
  if (sweepX > -.2 && sweepX < 1.2 && t >= T.sweep0) { const x = sweepX * W, g = X.createLinearGradient(x - 160, 0, x + 40, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.8, 'rgba(255,255,255,.55)'); g.addColorStop(1, 'rgba(255,255,255,0)'); X.fillStyle = g; X.fillRect(x - 160, 0, 200, H); }
  if (divX != null && divX < W - 2) { X.fillStyle = '#ff4d1f'; X.fillRect(divX - 1.5, 0, 3, H); }
  if (t > 22 && t < 24.8) { X.save(); X.strokeStyle = 'rgba(18,18,18,.35)'; X.fillStyle = 'rgba(18,18,18,.4)'; X.lineWidth = 1.5;
    for (const p of PIECES) { if (!(p.lift > .02)) continue; X.globalAlpha = Math.min(1, p.lift * 2); const a = proj(p.pv.position), b = proj(p.home); X.setLineDash([7, 9]); X.beginPath(); X.moveTo(a[0], a[1]); X.lineTo(b[0], b[1]); X.stroke(); X.setLineDash([]); X.beginPath(); X.arc(b[0], b[1], 3, 0, 7); X.fill(); }
    X.restore(); }
  brand(1 - sm(seg(t, 25.2, 25.9)));
  if (t >= T.asm0 && t < T.dep0 + .3) { let n = 0; ASM.forEach(([a], i) => { if (t >= a + .1) n = i + 1; });
    const a = sm(seg(t, T.asm0 + .2, T.asm0 + .5)) * (1 - sm(seg(t, T.dep0, T.dep0 + .3))) * (1 - sm(seg(t, HERO_T.arrive + .1, HERO_T.arrive + .3)) * (1 - sm(seg(t, HERO_T.leave + .1, HERO_T.leave + .3))));
    if (n > 0) info(String(n).padStart(2, '0') + '/' + NP, PIECES[n - 1].name, 'LAYER BY LAYER · 1U 10 × 10 × 10 cm', a); }
  if (t >= T.dep0 + .3 && t < T.cmp0 - .3) info('T+30', '捲尺天線展開', 'BURN WIRE · TAPE-MEASURE ANTENNA', sm(seg(t, T.dep0 + .3, T.dep0 + .6)) * (1 - sm(seg(t, T.cmp0 - .6, T.cmp0 - .3))));
  if (t >= T.cmp0 && t < T.end0) { const ai = t < 15.6 ? 0 : t < 18.3 ? 1 : 2;
    info('2026', ['側面', '正面', '俯視'][ai] + '　材質 ｜ 線稿', ['SIDE', 'FRONT', 'TOP'][ai] + ' · MATERIAL | LINE', sm(seg(t, T.cmp0 + .1, T.cmp0 + .4)) * (1 - sm(seg(t, T.end0 - .3, T.end0)))); marks(t, ai, [13.1, 15.9, 18.6][ai]); }
  { const a = sm(seg(t, HERO_T.arrive + .25, HERO_T.arrive + .55)) * (1 - sm(seg(t, HERO_T.leave - .15, HERO_T.leave + .1)));   /* 主角大字 */
    if (a > 0) { X.save(); X.globalAlpha = a; X.fillStyle = '#ff4d1f'; X.textBaseline = 'alphabetic'; const x = wide ? 84 : W / 2, y = wide ? 860 : py(1300); X.textAlign = wide ? 'left' : 'center'; X.fillRect(wide ? x : x - 34, y - 132, 68, 5);
      X.fillStyle = '#121212'; X.font = zhF(900, 112); X.fillText('捲尺天線', wide ? x - 6 : x, y); X.font = enF(700, 34); X.fillText('TAPE-MEASURE ANTENNA', x, y + 52); X.restore(); } }
  { const a = sm(seg(t, 26.9, 27.6)); if (a > 0) { const y = wide ? 1002 : py(1432); X.save(); X.globalAlpha = a; X.fillStyle = '#ff4d1f'; X.fillRect(W / 2 - 1.5, y - 94, 3, 44 * a);
    X.fillStyle = '#121212'; X.textAlign = 'center'; X.textBaseline = 'alphabetic'; X.font = zhF(700, 34); X.fillText('壢方衛星　AiCubeSat　2026', W / 2, y); X.restore(); } }
}
function size(w, h, dpr) {
  wide = w >= h; if (wide) { H = 1080; W = 1080 * w / h; SC = h / 1080; } else { W = 1080; H = 1080 * h / w; SC = w / 1080; }
  ren.setPixelRatio(dpr); ren.setSize(w, h, false); const hd = Math.max(dpr, Math.min(window.devicePixelRatio || 1, 2)); hud.width = Math.round(w * hd); hud.height = Math.round(h * hd); PX = SC * hd;
}
return { DUR: T.dur, size, draw, events: () => EV.slice().sort((a, b) => a.t - b.t), info: () => ren.info.render };
};
