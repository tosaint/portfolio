/* 30-second film of the rover. Every frame is worked out from the time t alone, so it can be played, scrubbed or filmed.
   Two layouts share the shots: portrait (designed at 1080 × 1920) and landscape (1920 × 1080). */
window.Film = function (cv, hudCv, buildRover, opt) {
'use strict';
opt = opt || {};
const V3 = THREE.Vector3;
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.rec });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputEncoding = THREE.sRGBEncoding; R.setPixelRatio(1); R.setClearColor(0, 0); R.autoClear = false;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .02, 30);
const hemi = new THREE.HemisphereLight(0xffffff, 0xbfb39d, .62); S.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e8, 1.05); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .002; S.add(sun); S.add(sun.target);
function shadowBox(cx, cz, half, h) { sun.position.set(cx + .9 * h, 1.8 * h, cz + .6 * h); sun.target.position.set(cx, 0, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: .05, far: 4 * h }); sun.shadow.camera.updateProjectionMatrix(); }
const { car, parts, KIT, MAT, DRV, plateBot, plateTop, battery, l298, uno, sonar, barGroup, sensLed, SENS_Z } = buildRover(R, S);
KIT.linearize(car);
const DUR = 30;
let W = 1080, H = 1920, LAND = false, u = 1, px = 1, asp = .5625;      // u: text scale, px: line-weight scale
car.updateMatrixWorld(true);
for (const j of [DRV.jumperA, DRV.jumperB]) j.visible = false;
MAT.acr.opacity = .42; MAT.acr.color.setHex(0xa9cfdc);

/* ---------- parts for the film: one entry per component, reparented to a flat group ---------- */
const film = [];           // {o, name, kind, home, homeQ, box, line}
function add(o, name, kind) { car.attach(o); film.push({ o, name, kind, home: o.position.clone(), homeQ: o.quaternion.clone() }); return film[film.length - 1]; }
const P3 = parts.filter(p => p.s === 3), P6 = parts.filter(p => p.s === 6), P7 = parts.filter(p => p.s === 7), P9 = parts.filter(p => p.s === 9), P11 = parts.filter(p => p.s === 11), P13 = parts.filter(p => p.s === 13);
const pBot = add(plateBot, '底板', 'bot');
const pMot = P3.slice(1, 5).map(p => add(p.o, 'TT 減速馬達', 'mot'));
const pMnt = P3.slice(5, 9).map(p => add(p.o, 'T 型支架', 'mnt'));
const pBat = add(battery, '18650 電池盒', 'bat');
const pDrv = add(l298, 'L298N', 'drv');
const pPost = P6.slice(1, 7).map(p => add(p.o, '30 mm 銅柱', 'post'));
const pTop = add(plateTop, '上層板', 'top');
const pUno = add(uno, 'UNO R4 WiFi', 'uno');
const pSrv = add(P7[0].o, 'SG90 伺服', 'srv');
const pHorn = add(P7[1].o, '舵角', 'horn');
const pSon = add(sonar, 'HC-SR04 超音波', 'son');
const pLed = add(P9[0].o, 'LED', 'led'), pBuz = add(P9[1].o, '蜂鳴器', 'buz'), pBB = add(P9[2].o, '迷你麵包板', 'bb');
const pBar = add(barGroup, '循線感測器', 'bar');
const pWhl = P13.map(p => add(p.o, '輪子', 'whl'));
const nParts = film.length;
const wireGroups = [parts.find(p => p.s === 5 && p.o !== l298).o].concat(P11.map(p => p.o));
const pWire = wireGroups.map(o => { const q = add(o, '接線', 'wire'); return q; });

/* ---------- line style: pale fill + hard edges + silhouettes, baked per part ---------- */
const BGA = [0xec, 0xeb, 0xe6], BGB = [0xd6, 0xd3, 0xca];
const U = { uFade: { value: 0 }, uRes: { value: new THREE.Vector2(W, H) }, uPx: { value: 1 } };
const fillMat = () => new THREE.ShaderMaterial({ polygonOffset: true, polygonOffsetFactor: 1.2, polygonOffsetUnits: 2, side: THREE.DoubleSide, uniforms: { uFade: U.uFade, uRes: U.uRes, uFlash: { value: 0 } },
  vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }',
  fragmentShader: `uniform float uFade; uniform vec2 uRes; varying vec3 vN; void main(){ float y = 1. - gl_FragCoord.y / uRes.y; vec3 bg = mix(vec3(236.,235.,230.), vec3(214.,211.,202.), y) / 255.; float s = .955 + .045 * abs(normalize(vN).z); gl_FragColor = vec4(mix(vec3(.957,.953,.937) * s, bg, uFade), 1.); }` });
const lineMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide,
  uniforms: { uRes: U.uRes, uPx: U.uPx, uHot: { value: 0 }, uA: { value: 1 }, uW: { value: 1 } },
  vertexShader: `attribute vec3 a, b, n1, n2; attribute float w; uniform vec2 uRes; uniform float uW, uPx; varying float vA;
  void main(){ vec4 A = modelViewMatrix * vec4(a,1.), B = modelViewMatrix * vec4(b,1.); bool show = true;
    if (w < 0.) { vec3 v = -normalize(((A + B) * .5).xyz); float d1 = dot(normalize(normalMatrix * n1), v), d2 = dot(normalize(normalMatrix * n2), v); show = d1 * d2 <= 0.; }
    float nr = -.006; if (A.z > nr && B.z > nr) show = false;
    if (A.z > nr) A = mix(A, B, (A.z - nr) / (A.z - B.z)); if (B.z > nr) B = mix(B, A, (B.z - nr) / (B.z - A.z));
    A.xyz *= .9984; B.xyz *= .9984; float ww = abs(w); 
    vec4 ca = projectionMatrix * A, cb = projectionMatrix * B; vec2 sa = ca.xy / ca.w * uRes * .5, sb = cb.xy / cb.w * uRes * .5; vec2 d = sb - sa; float L = length(d); d = L > .001 ? d / L : vec2(1., 0.);
    vec4 c = position.x < .5 ? ca : cb; float px = max(1.1, ww * uW * uPx); vec2 off = (vec2(-d.y, d.x) * position.y + d * (position.x < .5 ? -1. : 1.) * .35) * px * .5; c.xy += off / (uRes * .5) * c.w;
    vA = min(1., .42 + .3 * ww); gl_Position = show ? c : vec4(2., 2., 2., 1.); }`,
  fragmentShader: 'uniform float uHot, uA; varying float vA; void main(){ vec3 ink = vec3(18.,18.,18.)/255., hot = vec3(255.,77.,31.)/255.; gl_FragColor = vec4(mix(ink, hot, uHot), mix(vA, 1., uHot) * uA); }' });
const _m = new THREE.Matrix4();
function bake(root) {
  root.updateMatrixWorld(true); const inv = root.matrixWorld.clone().invert(); const fp = [], fn = [], seg = [];
  const v = new V3(), box = new THREE.Box3(), sz = new V3();
  root.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; let vis = true; for (let q = o; q && q !== root; q = q.parent) if (!q.visible) vis = false; if (!vis) return;
    _m.multiplyMatrices(inv, o.matrixWorld); let g = o.geometry;
    if (g.type === 'TubeGeometry') { const pa = g.parameters.path, n = 26; let pr = null; for (let i = 0; i <= n; i++) { const q = pa.getPoint(i / n).applyMatrix4(_m); if (pr) seg.push([pr, q, null, null, 1.6]); pr = q; } return; }
    if (g.type === 'PlaneGeometry') return;
    g = g.index ? g.toNonIndexed() : g; const pos = g.attributes.position, N = pos.count; if (!g.attributes.normal) g.computeVertexNormals();
    const P = []; box.makeEmpty(); for (let i = 0; i < N; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(_m); P.push(v.clone()); box.expandByPoint(v); }
    box.getSize(sz); const big = Math.max(sz.x, sz.y, sz.z), mid = sz.x + sz.y + sz.z - big - Math.min(sz.x, sz.y, sz.z);
    const wt = big > .02 ? 2.3 : big > .009 ? 1.6 : 1.05; const skip = big < .0022 || (mid < .0009 && big < .006);
    const E = new Map(), key = p => Math.round(p.x * 2e5) + ',' + Math.round(p.y * 2e5) + ',' + Math.round(p.z * 2e5);
    const e1 = new V3(), e2 = new V3();
    for (let i = 0; i < N; i += 3) { const T = [P[i], P[i + 1], P[i + 2]]; const n = e1.subVectors(T[1], T[0]).cross(e2.subVectors(T[2], T[0])).clone(); if (n.lengthSq() < 1e-22) continue; n.normalize();
      for (const p of T) { fp.push(p.x, p.y, p.z); fn.push(n.x, n.y, n.z); }
      if (skip) continue; const K = T.map(key);
      for (let k = 0; k < 3; k++) { const x = K[k], y = K[(k + 1) % 3]; if (x === y) continue; const kk = x < y ? x + '|' + y : y + '|' + x; const h = E.get(kk); if (h) { if (!h[3]) h[3] = n; } else E.set(kk, [T[k], T[(k + 1) % 3], n, null]); } }
    for (const [a, b, n1, n2] of E.values()) { if (!n2) { seg.push([a, b, null, null, wt]); continue; } const d = n1.dot(n2); if (d > .9995) continue; if (d < .82) seg.push([a, b, null, null, wt]); else if (big > .004) seg.push([a, b, n1, n2, -wt * 1.05]); }
  });
  const g = new THREE.Group();
  if (fp.length) { const fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(fp, 3)); fg.setAttribute('normal', new THREE.Float32BufferAttribute(fn, 3)); const m = new THREE.Mesh(fg, fillMat()); m.frustumCulled = false; g.add(m); g.fill = m; }
  const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]);
  const f = (i, d) => { const A = new Float32Array(seg.length * 3); seg.forEach((s, k) => { const q = s[i] || d; A[k * 3] = q.x; A[k * 3 + 1] = q.y; A[k * 3 + 2] = q.z; }); return new THREE.InstancedBufferAttribute(A, 3); };
  const z = new V3(0, 0, 1); ig.setAttribute('a', f(0, z)); ig.setAttribute('b', f(1, z)); ig.setAttribute('n1', f(2, z)); ig.setAttribute('n2', f(3, z)); ig.setAttribute('w', new THREE.InstancedBufferAttribute(new Float32Array(seg.map(s => s[4])), 1)); ig.instanceCount = seg.length;
  const lm = new THREE.Mesh(ig, lineMat()); lm.frustumCulled = false; lm.renderOrder = 5; g.add(lm); g.lines = lm; g.n = seg.length; return g;
}
function copyLine(L) { const g = new THREE.Group(); if (L.fill) { const m = new THREE.Mesh(L.fill.geometry, fillMat()); m.frustumCulled = false; g.add(m); g.fill = m; } const l = new THREE.Mesh(L.lines.geometry, lineMat()); l.frustumCulled = false; l.renderOrder = 5; g.add(l); g.lines = l; g.n = L.n; return g; }
const LG = new THREE.Group(); S.add(LG);
const shared = {};
for (const p of film) { p.line = shared[p.kind] ? copyLine(shared[p.kind]) : bake(p.o); if (p.kind === 'mot' || p.kind === 'whl') shared[p.kind] = p.line; LG.add(p.line); p.off = new V3(); p.q = p.homeQ.clone(); p.style = 'line'; p.show = true; p.grow = 1;
  p.tubes = []; if (p.kind === 'wire') p.o.traverse(o => { if (o.isMesh) { const n = o.geometry.index ? o.geometry.index.count : o.geometry.attributes.position.count; p.tubes.push([o, n, o.geometry.type === 'TubeGeometry']); } }); }
/* occluders: UNO clones held close to the lens */
const occR = new THREE.Group(), occL = new THREE.Group(); S.add(occR); S.add(occL);
{ const c = uno.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); occR.add(c); const l = pUno.line.clone(); l.children.forEach((m, i) => { m.material = pUno.line.children[i].material.clone(); m.material.uniforms.uRes = U.uRes; if (m.material.uniforms.uPx) m.material.uniforms.uPx = U.uPx; if (m.material.uniforms.uFade) m.material.uniforms.uFade = { value: 0 }; }); occL.add(l); }
/* guides for the exploded view */
const guideMat = lineMat(), guide = (() => { const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]); const N = 400; for (const k of ['a', 'b', 'n1', 'n2']) ig.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); ig.setAttribute('w', new THREE.InstancedBufferAttribute(new Float32Array(N).fill(1.1), 1)); const m = new THREE.Mesh(ig, guideMat); m.frustumCulled = false; m.renderOrder = 4; S.add(m); return m; })();

/* ---------- maths ---------- */
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const eIO = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eO = k => 1 - Math.pow(1 - k, 3), eO5 = k => 1 - Math.pow(1 - k, 5), eI = k => k * k * k, eS = k => k * k * (3 - 2 * k), eSS = k => k * k * k * (k * (k * 6 - 15) + 10);
const hash = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const D2 = Math.PI / 180;

/* ---------- layers (for growth and the end explosion) ---------- */
const LV = { whl: 0, bot: 1, bar: 0, mot: 2, mnt: 2, bat: 3, drv: 3, post: 4, top: 5, uno: 6, bb: 6, led: 6, buz: 6, srv: 7, horn: 8, son: 9, wire: 10 };
const GROW = { bar: 0, bot: 0, mnt: 1, mot: 1, whl: 2, bat: 3, drv: 3, post: 4, top: 5, uno: 6, bb: 6, led: 6, buz: 6, srv: 7, horn: 7, son: 8, wire: 8 };
const EXK = .82, EXY = { whl: -.055, bar: -.10, bot: -.02, mot: .012, mnt: .035, bat: .06, drv: .06, post: .085, top: .115, uno: .15, bb: .15, led: .15, buz: .15, srv: .185, horn: .215, son: .24, wire: 0 };

/* ---------- timeline ---------- */
const T = { grow0: .25, growStep: .235, boom: 2.6, sweep0: 2.72, sweep1: 3.5, occ1: 4.0, asm: 4.2, cmp: 11.45, run: 18.45, occ2: 22.55, ex0: 22.95, back0: 24.75, back1: 26.15, fade0: 26.05, fade1: 26.85, hot0: 26.75, hot1: 27.1 };
const ORD = []; const put = (p, t, d, slow) => { p.t0 = t; p.d = d; p.land = t + d; p.slow = slow; ORD.push(p); };
put(pBot, 3.98, 1.0, 1);
pMnt.forEach((p, i) => put(p, 4.95 + i * .07, .42)); pMot.forEach((p, i) => put(p, 5.1 + i * .12, .46));
put(pBat, 5.72, .46); put(pDrv, 5.9, .46); pPost.forEach((p, i) => put(p, 6.02 + i * .05, .4)); put(pTop, 6.35, .5); put(pUno, 6.6, .5); put(pSrv, 6.85, .42); put(pHorn, 7.0, .4);
put(pSon, 7.15, 1.95, 1);
put(pLed, 8.95, .36); put(pBuz, 9.05, .36); put(pBB, 9.12, .42); put(pBar, 9.25, .42);
put(pWhl[0], 9.75, .4); put(pWhl[1], 9.89, .4); put(pWhl[2], 10.03, .4); put(pWhl[3], 10.1, 1.0, 1);
const WIRE0 = 9.3, WIRE1 = 10.1;
ORD.sort((a, b) => a.land - b.land); ORD.forEach((p, i) => { p.no = i + 1; });
/* where each part flies in from, relative to home */
const FROM = p => { const i = film.indexOf(p), h = p.home, a = Math.atan2(h.z, h.x) + (hash(i) - .5) * 1.6, r = .34 + .16 * hash(i + 40); return new V3(Math.cos(a) * r, -.05 + .34 * hash(i + 80), Math.sin(a) * r); };
film.forEach((p, i) => { p.from = FROM(p); p.spin = new THREE.Quaternion().setFromEuler(new THREE.Euler((hash(i + 3) - .5) * 3, (hash(i + 7) - .5) * 3, (hash(i + 13) - .5) * 2.4));
  const d = new V3(); const bx = new THREE.Box3().setFromObject(p.o); bx.getCenter(d); p.c = d.clone(); d.sub(new V3(0, .045, 0)); d.y *= 1.5; if (d.length() < .01) d.set(0, 1, 0); p.boom = d.normalize().multiplyScalar(.055 + .06 * hash(i + 21)).add(new V3(0, 0, 0)); });
pBot.from.set(.0, -.02, .0); pBot.from.set(-.30, .02, .16); pTop.from.set(0, .3, 0);
/* hero pose: held in front of the lens */
/* ---------- track for the drive ---------- */
const TR = []; { let x = CARL(), z = 0, th = 0; const ds = .002; x = -.7; for (let i = 0; i < 2200; i++) { const s = -.7 + i * ds; const k = s > .2 ? Math.sin((s - .2) * 2 * Math.PI / 1.25) * Math.min(1, (s - .2) / .25) : 0; th = .82 * k; TR.push([x, z, th]); x += Math.cos(th) * ds; z += Math.sin(th) * ds; } }
function CARL() { return 0; }
const trAt = s => TR[cl(Math.round((s + .7) / .002), 0, TR.length - 1)];
const LEAD = .118, TRAC = []; { let cx = 0, cz = 0; for (let i = 0; i <= 1200; i++) { const s = LEAD + i * .002, p = trAt(s); const dx = p[0] - cx, dz = p[1] - cz, L = Math.hypot(dx, dz); cx = p[0] - dx / L * LEAD; cz = p[1] - dz / L * LEAD; TRAC.push([cx, cz, Math.atan2(-dz, dx)]); } }
const tape = (() => { const pos = [], idx = []; const hw = .009; TR.forEach(([x, z, th], i) => { const nx = -Math.sin(th) * hw, nz = Math.cos(th) * hw; pos.push(x + nx, .0004, z + nz, x - nx, .0004, z - nz); if (i) { const k = i * 2; idx.push(k - 2, k, k - 1, k - 1, k, k + 1); } }); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: new THREE.Color(0x121212).convertSRGBToLinear(), side: THREE.DoubleSide })); m.frustumCulled = false; S.add(m); return m; })();
const shMat = new THREE.ShadowMaterial({ opacity: .22 }), sh = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), shMat); sh.rotation.x = -Math.PI / 2; sh.receiveShadow = true; S.add(sh);
const runS = t => { const k = t - (T.run + .55); if (k <= 0) return 0; const v = .47; return k < .8 ? v * k * k / 1.6 : v * (k - .4); };

/* ---------- camera ---------- */
const FIN = { az: 17, el: -31, dist: .425, f: 48, sy: .2, tx: 0, ty: .058, tz: -.013, roll: 0 };
const TOP = () => LAND ? 90 : 180;                  // seen from above, the car points right in landscape and up in portrait
const cs = (az, el, dist, f, sy, tx = 0, ty = .05, tz = 0, roll = 0) => ({ az, el, dist, f, sy, tx, ty, tz, roll });
const cm = (a, b, k) => { const o = {}; for (const q in a) o[q] = mix(a[q], b[q], k); return o; };
function track(keys, t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const k = pr(t, keys[i - 1][0], keys[i][0]); return cm(keys[i - 1][1], keys[i][1], (keys[i][2] || eSS)(k)); } return keys[keys.length - 1][1]; }
function camAt(t) {
  if (t < T.occ1) return track([[0, cs(38, 14, .62, 34, .2, 0, .025)], [2.45, cs(62, 20, .70, 34, .2, 0, .05), eS], [2.62, cs(63, 20, .685, 34, .2, 0, .05), eO], [3.35, cs(72, 16, .60, 38, .2, 0, .06), eO], [4.05, cs(80, 8, .13, 46, .1, .0, .07), eI]], t);
  if (t < 11.2) return track([[4.0, cs(28, -34, .46, 46, .2, -.05, .02)], [5.1, cs(40, -28, .54, 42, .2, 0, .035), eS], [6.5, cs(62, -10, .60, 38, .2, 0, .05), eS], [7.5, cs(30, 9, .56, 36, .2, .03, .06), eS], [8.6, cs(24, 11, .54, 36, .2, .03, .06), eS], [9.6, cs(46, 24, .66, 34, .2, 0, .045), eS], [10.35, cs(72, 10, .60, 34, .2, 0, .045), eS], [11.2, cs(90, 2, .66, 30, .2, 0, .05), eIO]], t);
  if (t < T.run) return track([[11.2, cs(90, 2, .66, 30, .2, 0, .05)], [13.45, cs(90, 2, .645, 30, .2, 0, .05), eS], [13.8, cs(44, 9, .33, 40, .15, .02, .06), eI], [14.15, cs(0, 2, .56, 30, .2, 0, .058), eO], [15.9, cs(0, 2, .545, 30, .2, 0, .058), eS], [16.3, cs(75, 48, .33, 40, .15, 0, .06), eI], [16.7, cs(TOP(), 89.4, .84, 30, .2, 0, .04), eO], [18.45, cs(TOP(), 89.4, .82, 30, .2, 0, .04), eS]], t);
  if (t < T.occ2) { const c = carPose(t); const k = eIO(pr(t, T.run + .35, T.run + 1.9)), k2 = eS(pr(t, T.run + 1.7, T.occ2 + .1)); const hd = -c.th / D2; const o = cs(mix(TOP(), 228, k) + hd * .5 * k + mix(0, 62, k2), mix(89.4, 30, k) - 14 * k2, mix(.82, .86, k) - .06 * k2, mix(30, 36, k), .2 - .04 * k, 0, mix(.04, .035, k), 0); const r = Math.atan2(0, 1); o.tx = c.x + Math.cos(c.th) * .03 * k; o.tz = c.z - Math.sin(c.th) * .03 * k; return o; }
  return track([[T.occ2, cs(LAND ? 112 : 180, 78, .86, 34, .2, 0, .07)], [T.ex0 + .1, cs(LAND ? 114 : 172, 66, .92, 34, .18, 0, .08), eS], [24.3, cs(128, 22, 1.02, 34, .17, 0, .125), eIO], [24.8, cs(118, 14, .98, 35, .17, 0, .12), eS], [26.1, cs(62, -14, .62, 42, .18, .005, .07), eS], [27.1, FIN, eO], [30, FIN]], t);
}
function carPose(t) { const s = runS(t); if (s <= 0) return { x: 0, z: 0, th: 0, s: 0 }; const p = TRAC[cl(Math.round(s / .002), 0, TRAC.length - 1)]; return { x: p[0], z: p[1], th: p[2], s }; }
/* landscape: closer, centred, and shifted left while the big caption is up. [time, distance factor, vertical shift, horizontal shift] */
const LK = [[0, .5, .02, 0], [2.6, .52, .02, 0], [4.05, .56, .02, 0], [4.1, .52, .06, 0], [6.8, .52, .04, 0], [7.3, .55, .02, -.32], [8.55, .55, .02, -.32], [9.1, .52, .02, 0], [11.2, .5, .02, 0], [13.6, .5, .02, 0], [14.15, .62, .03, 0], [16.05, .62, .03, 0], [16.6, .52, .02, 0], [18.45, .52, .02, 0], [20, .56, .04, 0], [22.5, .55, .02, 0], [22.6, .6, -.02, 0], [24.3, .66, -.04, 0], [25.0, .66, -.04, 0], [26.2, .62, .06, 0], [27.1, .655, .11, 0], [30, .655, .11, 0]];
let curT = 0;
function frameFit(c, t) {
  if (!LAND) return { dist: c.dist * 1.42 * Math.max(1, .5625 / asp), sx: 0 };
  let i = 1; while (i < LK.length - 1 && t > LK[i][0]) i++; const a = LK[i - 1], b = LK[i], k = eS(pr(t, a[0], b[0])), g = Math.max(1, Math.pow(1.7778 / asp, .85));
  return { dist: c.dist * 1.42 * mix(a[1], b[1], k) * g, sy: mix(a[2], b[2], k), sx: mix(a[3], b[3], k) };
}
let lastCam = null;
function setCam(c) {
  c = Object.assign({}, c, frameFit(c, curT)); const a = c.az * D2, e = c.el * D2; cam.fov = c.f; cam.aspect = W / H; cam.near = .006; cam.far = 8; cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] -= c.sy; cam.projectionMatrix.elements[8] -= c.sx; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
  cam.position.set(c.tx + c.dist * Math.cos(e) * Math.cos(a), c.ty + c.dist * Math.sin(e), c.tz + c.dist * Math.cos(e) * Math.sin(a)); cam.up.set(0, 1, 0); cam.lookAt(c.tx, c.ty, c.tz); cam.updateMatrixWorld(true); lastCam = c;
}
const proj = v => { const q = v.clone().project(cam); return [(q.x + 1) / 2 * W, (1 - q.y) / 2 * H]; };

/* ---------- state from t ---------- */
const q0 = new THREE.Quaternion(), qI = new THREE.Quaternion(), vt = new V3(), vt2 = new V3();
function setPart(p, off, q) { p.o.position.copy(p.home).add(off); p.o.quaternion.copy(q || p.homeQ); }
function state(t) {
  curT = t;   const M = { mode: 'mix', split: null, ground: 0, hud: null }; U.uFade.value = 0; guide.visible = false; occR.visible = occL.visible = false; tape.visible = sh.visible = false;
  car.position.set(0, 0, 0); car.rotation.set(0, 0, 0); car.updateMatrixWorld(true);
  for (const p of film) { p.show = true; p.style = 'line'; p.hot = 0; p.a = 1; p.gr = 1; setPart(p, vt.set(0, 0, 0)); }
  setCam(camAt(t));
  if (t < T.occ1) {
    for (const p of film) { const g = T.grow0 + GROW[p.kind] * T.growStep, k = pr(t, g, g + .42); p.show = k > 0; p.a = cl(k * 2.2); p.gr = eO(k); vt.set(0, (1 - eO5(k)) * .035, 0); if (p.kind === 'whl') vt.set(0, 0, Math.sign(p.home.z) * (1 - eO5(k)) * .05);
      if (t > T.boom) { const b = eO5(pr(t, T.boom, T.boom + 1.1)) + .22 * pr(t, T.boom, T.occ1); vt.copy(p.boom).multiplyScalar(b * (p.kind === 'wire' ? 0 : 1)); q0.slerpQuaternions ? 0 : 0; const qq = p.homeQ.clone().slerp(p.spin.clone().multiply(p.homeQ), .10 * b); setPart(p, vt, qq); if (p.kind === 'wire') { p.a = 1 - pr(t, T.boom, T.boom + .15); p.show = p.a > 0; } } else setPart(p, vt); }
    if (t > T.sweep0) { const k = eIO(pr(t, T.sweep0, T.sweep1)); M.split = k >= 1 ? null : { x: k * W, glow: 1 }; if (k >= 1) M.mode = 'real'; }
  } else if (t < 11.2) {
    for (const p of film) { if (p.kind === 'wire') { const i = pWire.indexOf(p), k = eS(pr(t, WIRE0 + i * .06, WIRE0 + i * .06 + .42)); p.show = k > 0; p.style = 'real'; p.gr = k; continue; }
      const k = pr(t, p.t0, p.t0 + p.d); p.show = t > p.t0 - .0;
      if (k >= 1) { p.style = 'real'; const f = 1 - pr(t, p.land, p.land + .28); p.hot = f; p.flash = f > 0; continue; }
      p.style = 'line'; p.a = cl(k * 6);
      if (p === pSon) { /* fly to the lens, hold, then drop on the horn */
        const inK = eO5(pr(t, p.t0, p.t0 + .62)), outK = eI(pr(t, p.land - .42, p.land));
        cam.getWorldDirection(vt); const hold = cam.position.clone().addScaledVector(vt, LAND ? .125 * Math.max(1, 1.5 / asp) : .2 * Math.max(1, .5625 / asp)); const cc = new V3(.013, .0185, 0);
        const qh = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(cam.getWorldDirection(new V3()).negate(), new V3().setFromMatrixColumn(cam.matrixWorld, 1), new V3().setFromMatrixColumn(cam.matrixWorld, 0).negate())); const wob = (t - p.t0 - .9) * .22; qh.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), wob - .12));
        const ph = hold.clone().sub(cc.clone().applyQuaternion(qh)); const ps = p.home.clone().add(new V3(.1, .5, .28));
        const pp = ps.clone().lerp(ph, inK), qq = p.spin.clone().multiply(p.homeQ).slerp(qh, inK); pp.lerp(p.home, outK); qq.slerp(p.homeQ, eO(pr(t, p.land - .42, p.land - .05)));
        p.o.position.copy(pp); p.o.quaternion.copy(qq); p.style = inK > .985 && t > p.t0 + .72 ? 'real' : 'line'; if (p.style === 'real') { p.hot = 1 - pr(t, p.t0 + .72, p.t0 + 1.0); p.flash = p.hot > 0; } else p.flash = false; p.a = 1; continue; }
      const sl = p.slow ? eIO(k) : eI(k) * .35 + eS(k) * .65; vt.copy(p.from).multiplyScalar(1 - sl); if (p.kind === 'whl') { vt.set(0, 0, Math.sign(p.home.z) * .3 * (1 - (p.slow ? eO(cl(k * 1.35)) * .82 + eI(k) * .18 : sl))); }
      const qq = p.spin.clone().multiply(p.homeQ).slerp(p.homeQ, p.kind === 'whl' ? 1 : eO(k)); setPart(p, vt, qq); }
    M.occ = 1;
  } else if (t < T.run) { M.mode = 'split';
    let u;
    const K = [[11.2, 1.02], [11.4, 1.02], [12.05, .34], [12.95, .66], [13.45, .5], [14.2, .5], [15.0, .3], [15.8, .68], [16.4, .5], [16.8, .5], [17.5, .3], [18.05, .42], [18.42, -.02]].map(([a, b]) => [a, LAND && b > 0 && b < 1 ? .5 + (b - .5) * .62 : b]); u = K[0][1]; for (let i = 1; i < K.length; i++) if (t >= K[i - 1][0]) u = mix(K[i - 1][1], K[i][1], eIO(pr(t, K[i - 1][0], K[i][0])));
    M.split = { x: u * W, left: 'real', bar: 1 }; if (t > 18.0) M.flip = 1;
    M.cmp = t < 13.62 ? 0 : t < 16.1 ? 1 : 2;
  } else if (t < T.occ2) { M.mode = 'real'; const c = carPose(t); car.position.set(c.x, 0, c.z); car.rotation.y = c.th; pWhl.forEach(p => { p.o.quaternion.copy(p.homeQ).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 0, 1), -c.s / .0325)); });
    M.ground = 1; tape.visible = sh.visible = true; const g = eO(pr(t, T.run, T.run + .75)); tape.geometry.setDrawRange(0, Math.floor(mix(120, 2199, g)) * 6); shMat.opacity = .24 * pr(t, T.run, T.run + .5); shadowBox(c.x, c.z, .3, .8);
    car.updateMatrixWorld(true); sensLed.forEach((m, i) => { const w = car.localToWorld(new V3(.118, 0, SENS_Z[i])); let d = 9; const j = Math.round((c.s + LEAD + .7) / .002); for (let k = Math.max(0, j - 60); k < j + 60 && k < TR.length; k++) d = Math.min(d, Math.hypot(TR[k][0] - w.x, TR[k][1] - w.z)); m.emissiveIntensity = d < .0105 ? 2.4 : 0; });
  } else { const e = t < T.back0 ? eIO(pr(t, T.ex0, T.ex0 + 1.25)) : 1; const dots = [];
    for (const p of film) { const lv = LV[p.kind] / 10; const b = 1 - eIO(pr(t, T.back0 + lv * .45, T.back0 + .75 + lv * .65)); const k = e * b; vt.set(0, EXY[p.kind] * EXK * k, 0); if (p.kind === 'whl') vt.z = Math.sign(p.home.z) * .045 * k; setPart(p, vt);
      if (p.kind === 'wire') { p.a = t < T.back0 ? 1 - pr(t, T.ex0, T.ex0 + .2) : pr(t, T.back1 - .1, T.back1 + .3); p.show = p.a > 0; }
      if (k > .02 && ['top', 'uno', 'drv', 'bat', 'srv', 'son', 'bar', 'bb'].includes(p.kind)) dots.push([p.c, p.c.clone().add(vt)]); }
    const f = eS(pr(t, T.fade0, T.fade1)); U.uFade.value = f; pSon.hot = eS(pr(t, T.hot0, T.hot1)); pSon.keep = 1;
    const A = guide.geometry.attributes; let n = 0; for (const [h, c] of dots) { const L = h.distanceTo(c), N = Math.floor(L / .008); for (let i = 0; i < N && n < 400; i++) { vt.copy(h).lerp(c, i / N); vt2.copy(h).lerp(c, (i + .5) / N); A.a.setXYZ(n, vt.x, vt.y, vt.z); A.b.setXYZ(n, vt2.x, vt2.y, vt2.z); n++; } } A.a.needsUpdate = A.b.needsUpdate = true; guide.geometry.instanceCount = n; guide.visible = n > 0; guideMat.uniforms.uA.value = .5;
    M.end = 1; }
  /* occluders */
  for (const [g, tc, d, sgn] of [[occR, 4.03, .30, 1], [occL, T.occ2, .30, -1]]) { const k = (t - tc) / d; if (Math.abs(k) < 1) { g.visible = true; const x = sgn * (k * .075 + Math.sign(k) * k * k * .03); vt.set(x, .003 + x * .25, -Math.min(.055, .021 / (Math.tan(cam.fov * D2 / 2) * cam.aspect))); g.position.copy(vt).applyMatrix4(cam.matrixWorld); g.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .12, 0, .28 * sgn + k * .25, 'ZXY'))); } }
  return M;
}
/* ---------- draw ---------- */
const g2 = hudCv.getContext('2d');
function pass(style) { // style: null = each part's own, or 'real' / 'line'
  for (const p of film) { const s = style || p.style; const r = s === 'real';
    p.o.visible = p.show && r; const L = p.line; const pl = r && (p.kind === 'bot' || p.kind === 'top' || p.kind === 'mnt'); L.visible = !!(p.show && (!r || pl || (p.flash && !style))); if (L.visible) { p.o.updateMatrixWorld(true); L.matrixAutoUpdate = false; L.matrix.copy(p.o.matrixWorld); L.matrixWorldNeedsUpdate = true; if (L.fill) L.fill.visible = !r; L.lines.material.uniforms.uHot.value = r || p.keep ? p.hot : 0; L.lines.material.uniforms.uA.value = r ? Math.max(p.flash && !style ? p.hot : 0, pl ? .42 : 0) : p.a; L.lines.material.uniforms.uW.value = p.keep ? 1 + .5 * p.hot : r ? 1.35 : 1; if (L.lines.geometry.instanceCount !== undefined) L.lines.geometry.instanceCount = p.kind === 'wire' && p.gr < 1 ? Math.floor(L.n * p.gr) : L.n; }
    if (p.kind === 'wire') for (const [m, n, tube] of p.tubes) { if (tube) m.geometry.setDrawRange(0, p.gr < 1 ? Math.floor(n * p.gr / 3) * 3 : Infinity); else m.visible = p.gr >= .999; } }
  R.render(S, cam);
}
const FONT = 'ArchivoV, Archivo, "Noto Sans CJK TC", "Noto Sans TC", "PingFang TC", sans-serif';
const F = (w, s, st) => { g2.font = `${w} ${Math.round(s * u * 10) / 10}px ${FONT}`; g2.fontStretch = st || 'condensed'; };
const INK = '#121212', HOT = '#ff4d1f';
function txt(s, x, y, a, c) { g2.globalAlpha = a === undefined ? 1 : a; g2.fillStyle = c || INK; g2.fillText(s, x, y); g2.globalAlpha = 1; }
/* alignment marks: a cross on the part, a thin leader and its name. The label sits at a second point in the car's own space. */
function cross(p, l, a, lab) {
  const [x, y] = proj(new V3(...p)), [lx, ly] = proj(new V3(...l)), dx = lx - x, dy = ly - y, L = Math.hypot(dx, dy) || 1, q = 15 * u;
  g2.globalAlpha = a; g2.strokeStyle = HOT; g2.lineWidth = 3 * u; g2.beginPath(); g2.moveTo(x - q, y); g2.lineTo(x + q, y); g2.moveTo(x, y - q); g2.lineTo(x, y + q); g2.stroke();
  g2.strokeStyle = INK; g2.lineWidth = Math.max(1, 1.6 * u); g2.beginPath(); g2.moveTo(x + dx / L * q * 1.35, y + dy / L * q * 1.35); g2.lineTo(lx, ly); g2.stroke();
  F(700, 30); const w = g2.measureText(lab).width, hz = Math.abs(dx) > Math.abs(dy), tx = hz ? lx + Math.sign(dx) * (w / 2 + 12 * u) : lx, ty = hz ? ly : ly + Math.sign(dy) * 24 * u, k = ty / H;
  g2.fillStyle = `rgb(${[0, 1, 2].map(i => Math.round(BGA[i] + (BGB[i] - BGA[i]) * k))})`; g2.fillRect(tx - w / 2 - 8 * u, ty - 21 * u, w + 16 * u, 42 * u);
  g2.fillStyle = INK; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText(lab, tx, ty + 2 * u); g2.textAlign = 'left'; g2.textBaseline = 'alphabetic'; g2.globalAlpha = 1;
}
const CP = [
  [['後輪軸', [-.088, .033, .085], [-.088, -.02, .085], 11.95], ['前輪軸', [.088, .033, .085], [.088, -.02, .085], 12.4], ['超音波', [.112, .118, 0], [.112, .147, 0], 12.8]],
  [['探頭', [.12, .112, -.013], [.12, .14, -.013], 14.65], ['循線感測器', [.128, .008, 0], [.128, -.014, 0], 15.15]],
  [['USB-C', [-.098, .07, -.012], [-.165, .07, -.012], 17.0], ['超音波', [.108, .12, 0], [.147, .12, 0], 17.35]] ];
function hud(t, M) {
  const G = LAND ? { x: 96 * u, top: 96 * u, low: H - 96 * u } : { x: 72 * u, top: 262 / 1920 * H, low: Math.min(H - 110 * u, 1408 / 1920 * H) };
  const x0 = G.x, y0 = G.top; g2.textBaseline = 'alphabetic'; g2.textAlign = 'left';
  g2.fillStyle = HOT; g2.fillRect(x0, y0, 30 * u, 30 * u); F(800, 42, 'condensed'); txt('TOSAINT', x0 + 44 * u, y0 + 30 * u);
  { const a = 1 - pr(t, 22.6, 23.0); if (a > 0) { F(500, 26); txt('Arduino 循線避障車', x0, y0 + 76 * u, a * .8); } }
  if (t >= T.asm + .1 && t < 11.3) {
    const a = pr(t, 4.35, 4.6) * (1 - pr(t, 11.05, 11.3)) * (1 - pr(t, pSon.t0 + .3, pSon.t0 + .55) * (1 - pr(t, pSon.land - .25, pSon.land)));
    let cur = null; for (const p of ORD) if (t >= p.land - .06) cur = p; const wiring = t > 9.72 && t < pWhl[0].land - .06;
    F(800, 76, 'extra-condensed'); const s = String(cur ? cur.no : 0).padStart(2, '0'); txt(s, x0, G.low, a); const w = g2.measureText(s).width;
    F(600, 34, 'condensed'); txt('/' + nParts, x0 + w + 8 * u, G.low, a * .55); F(700, 32); txt(cur ? (wiring ? '接線' : cur.name) : '', x0, G.low - 88 * u, a);
  }
  if (M.mode === 'split' && t < 18.3) {
    const a = pr(t, 11.6, 11.9) * (1 - pr(t, 18.0, 18.3)), f = M.cmp === 0 ? 1 : M.cmp === 1 ? pr(t, 13.75, 14.05) : pr(t, 16.25, 16.55);
    F(900, 54); txt(['側面', '正面', '俯視'][M.cmp], x0, G.low, a * f); F(500, 28); txt('實色 ｜ 線稿', x0 + 132 * u, G.low - 2 * u, a * .7);
    for (const [lab, p, l, t0] of CP[M.cmp]) { const end = [13.45, 15.95, 18.0][M.cmp], k = pr(t, t0, t0 + .18) * (1 - pr(t, end - .12, end)); if (k > 0) cross(p, l, k, lab); }
  }
  { const a = pr(t, pSon.t0 + .72, pSon.t0 + .9) * (1 - pr(t, pSon.land - .42, pSon.land - .25));
    if (a > 0) { const k = eO(pr(t, pSon.t0 + .72, pSon.t0 + 1.05)), d = 26 * (1 - k) * u; g2.fillStyle = HOT; g2.globalAlpha = a;
      if (LAND) { const x = W * .665, y = H * .5; g2.fillRect(x, y - 150 * u, 96 * u * k, 9 * u); F(900, 168); txt('超音波', x - 8 * u, y + 40 * u + d, a); F(800, 58, 'condensed'); txt('HC-SR04', x, y + 124 * u + d, a); }
      else { const y = Math.min(1108 / 1920 * H, H - 520 * u); g2.fillRect(W / 2 - 48 * u * k, y, 96 * u * k, 9 * u); g2.globalAlpha = 1; g2.textAlign = 'center'; F(900, 148); txt('超音波', W / 2, y + 154 * u + d, a); F(800, 50, 'condensed'); txt('HC-SR04', W / 2, y + 224 * u + d, a); g2.textAlign = 'left'; } g2.globalAlpha = 1; } }
  if (M.end) { const a = eS(pr(t, 26.75, 27.15)); if (a > 0) { const y = LAND ? H - 84 * u : 1420 / 1920 * H; g2.fillStyle = HOT; g2.globalAlpha = a; g2.fillRect(W / 2 - 1.5 * u, y - 102 * u, 3 * u, 44 * a * u); g2.globalAlpha = 1; g2.textAlign = 'center'; F(700, 34, 'normal');
    const line = 'Arduino 循線避障車　Line and Obstacle Rover　2026'; if (g2.measureText(line).width < W * .92) txt(line, W / 2, y, a); else { txt('Arduino 循線避障車', W / 2, y, a); F(600, 28, 'normal'); txt('Line and Obstacle Rover　2026', W / 2, y + 44 * u, a); } g2.textAlign = 'left'; } }
}
function draw(t) {
  t = cl(t, 0, DUR); const M = state(t); if (!M.ground) shadowBox(0, 0, .3, .8);
  R.setScissorTest(false); R.clear(true, true, true); g2.clearRect(0, 0, W, H);
  const sp = M.split;
  if (sp) { const x = Math.round(cl(sp.x, 0, W)), l = M.flip ? 'line' : 'real', r = M.flip ? 'real' : 'line'; R.setScissorTest(true);
    if (x > 0) { R.setScissor(0, 0, x, H); pass(l); } if (x < W) { R.setScissor(x, 0, W - x, H); pass(r); } R.setScissorTest(false); }
  else pass(M.mode === 'real' ? 'real' : null);
  if (sp && sp.glow) { const w = 150 * u, gg = g2.createLinearGradient(sp.x - w, 0, sp.x + 10 * u, 0); gg.addColorStop(0, 'rgba(255,252,240,0)'); gg.addColorStop(.92, 'rgba(255,252,240,.75)'); gg.addColorStop(1, 'rgba(255,252,240,0)'); g2.fillStyle = gg; g2.fillRect(sp.x - w, 0, w + 10 * u, H); }
  if (sp && sp.bar && sp.x > 0 && sp.x < W) { g2.fillStyle = HOT; const a = LAND ? .13 : .208, b = LAND ? .87 : .656; g2.fillRect(sp.x - 2 * u, a * H, 4 * u, (b - a) * H); }
  hud(t, M);
}
function size(w, h, dpr) {
  W = Math.max(2, Math.round(w * dpr)); H = Math.max(2, Math.round(h * dpr)); asp = W / H; LAND = asp >= 1;
  u = LAND ? Math.max(Math.min(W / 1920, H / 1080), Math.min(.62 * dpr, H / 620)) : Math.max(Math.min(W / 1080, H / 1500), Math.min(.44 * dpr, W / 900)); px = LAND ? H / 1080 : W / 1080;
  R.setSize(W, H, false); hudCv.width = W; hudCv.height = H; U.uRes.value.set(W, H); U.uPx.value = Math.max(.55, px);
}
return { DUR, size, draw, events: () => ({ T, grow: [0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => T.grow0 + i * T.growStep), parts: ORD.map(p => [p.kind, +p.t0.toFixed(3), +p.land.toFixed(3), p.slow ? 1 : 0]), wires: [WIRE0, WIRE1], cross: CP.flat().map(c => c[3]), runStart: T.run + .55 }),
  jpeg(t, q) { draw(t); const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d'), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ecebe6'); g.addColorStop(1, '#d6d3ca'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.drawImage(cv, 0, 0); c.drawImage(hudCv, 0, 0); return o.toDataURL('image/jpeg', q || .94); } };
};
