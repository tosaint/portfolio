/* 30-second film of the ESP-Drone build. Same engine as Work 017's film (../../uno-rover/film/). Every frame is worked out from the time t alone, so it can be played, scrubbed or filmed.
   Two layouts share the shots: portrait (designed at 1080 × 1920) and landscape (1920 × 1080). */
window.Film = function (cv, hudCv, buildDrone, opt) {
'use strict';
opt = opt || {};
const V3 = THREE.Vector3;
const R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance', preserveDrawingBuffer: !!opt.rec });
R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.outputEncoding = THREE.sRGBEncoding; R.setPixelRatio(1); R.setClearColor(0, 0); R.autoClear = false;
const S = new THREE.Scene(), cam = new THREE.PerspectiveCamera(36, 1, .02, 30);
const hemi = new THREE.HemisphereLight(0xffffff, 0xbfb39d, .62); S.add(hemi);
const sun = new THREE.DirectionalLight(0xfff6e8, 1.05); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .002; S.add(sun); S.add(sun.target);
function shadowBox(cx, cz, half, h, lean = 1) { sun.position.set(cx + .9 * h * lean, 1.8 * h, cz + .6 * h * lean); sun.target.position.set(cx, 0, cz); Object.assign(sun.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: .05, far: 4 * h }); sun.shadow.camera.updateProjectionMatrix(); }
const { car, parts, blur, DB, M: MATS, setLed } = buildDrone(S);
/* a plain studio for the metal parts to reflect */
{ const pm = new THREE.PMREMGenerator(R), e = new THREE.Scene(); e.background = new THREE.Color(.42, .41, .39); const lamp = (x, y, z, w, h, k) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k * .97), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); e.add(m); };
  lamp(0, 5, 0, 7, 4, 3.2); lamp(6, 1.5, 2, 3, 5, 1.6); lamp(-5, 1, -4, 3, 5, 1.1); lamp(0, -5, 0, 8, 8, .16); S.environment = pm.fromScene(e, .03).texture; for (const k in MATS) if (MATS[k].isMeshStandardMaterial) MATS[k].envMapIntensity = /prop/.test(k) ? .25 : .75; }
const DUR = 30;
let W = 1080, H = 1920, LAND = false, u = 1, px = 1, asp = .5625;      // u: text scale, px: line-weight scale
car.updateMatrixWorld(true);

/* ---------- parts for the film: one entry per component, reparented to a flat group ---------- */
const film = [];           // {o, name, kind, home, homeQ, line}
for (const { o, name, kind, m } of parts) { car.attach(o); film.push({ o, name, kind, m, home: o.position.clone(), homeQ: o.quaternion.clone() }); }
const of = k => film.filter(p => p.kind === k);
const pBoard = of('board')[0], pLeg = of('leg'), pRing = of('ring'), pMot = of('motor'), pProp = of('prop'), pHdr = of('header'), pBat = of('battery')[0], pFrm = of('frame')[0];
const pHero = pProp.find(p => p.m.n === 4);          // the A propeller at front left
for (const b of blur) car.attach(b.o);
for (const p of pProp) p.homeA = new THREE.Euler().setFromQuaternion(p.homeQ, 'YXZ').y;
const nParts = film.length;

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
    A.xyz *= .9993; B.xyz *= .9993; float ww = abs(w); 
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
    if (g.type === 'PlaneGeometry' || g.type === 'CircleGeometry') return;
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
for (const p of film) { p.line = bake(p.o); LG.add(p.line); p.off = new V3(); p.style = 'line'; p.show = true; }
/* occluders: main boards without their arms, held close to the lens */
const occR = new THREE.Group(), occL = new THREE.Group(); S.add(occR); S.add(occL);
{ const c = DB.clone(true); c.position.set(0, 0, 0); c.quaternion.identity(); const arms = []; c.traverse(o => { if (o.userData.arm && !(o.parent && o.parent.userData.arm)) arms.push(o); }); arms.forEach(o => o.parent.remove(o)); occR.add(c); const l = bake(c); occL.add(l); l.fill.material.uniforms.uFade = { value: 0 }; }
/* guides for the exploded view */
const guideMat = lineMat(), guide = (() => { const ig = new THREE.InstancedBufferGeometry(); ig.setAttribute('position', new THREE.Float32BufferAttribute([0, -1, 0, 1, -1, 0, 1, 1, 0, 0, 1, 0], 3)); ig.setIndex([0, 1, 2, 0, 2, 3]); const N = 400; for (const k of ['a', 'b', 'n1', 'n2']) ig.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(N * 3), 3)); ig.setAttribute('w', new THREE.InstancedBufferAttribute(new Float32Array(N).fill(1.1), 1)); const m = new THREE.Mesh(ig, guideMat); m.frustumCulled = false; m.renderOrder = 4; S.add(m); return m; })();

/* ---------- maths ---------- */
const cl = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x)), pr = (t, a, b) => cl((t - a) / (b - a)), mix = (a, b, k) => a + (b - a) * k;
const eIO = k => k < .5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2, eO = k => 1 - Math.pow(1 - k, 3), eO5 = k => 1 - Math.pow(1 - k, 5), eI = k => k * k * k, eS = k => k * k * (3 - 2 * k), eSS = k => k * k * k * (k * (k * 6 - 15) + 10);
const hash = i => { const x = Math.sin(i * 127.1 + 11.7) * 43758.5453; return x - Math.floor(x); };
const D2 = Math.PI / 180;

/* ---------- layers (for growth and the end explosion) ---------- */
const LV = { leg: 0, board: 1, ring: 2, motor: 3, header: 4, battery: 5, prop: 7, frame: 8 };
const GROW = { leg: 0, board: 1, ring: 2, motor: 3, header: 4, battery: 5, frame: 6, prop: 7 };
const EXK = 1, EXY = { leg: -.075, board: -.02, ring: .02, motor: .075, prop: .15, header: .055, battery: .115, frame: .19 };

/* ---------- timeline ---------- */
const T = { grow0: .25, growStep: .27, boom: 2.6, sweep0: 2.72, sweep1: 3.5, occ1: 4.0, asm: 4.2, cmp: 11.45, run: 18.45, occ2: 22.55, ex0: 22.95, back0: 24.75, back1: 26.15, fade0: 26.05, fade1: 26.85, hot0: 26.75, hot1: 27.1 };
const ORD = []; const put = (p, t, d, slow) => { p.t0 = t; p.d = d; p.land = t + d; p.slow = slow; ORD.push(p); };
put(pBoard, 3.98, 1.0, 1);
pLeg.forEach((p, i) => put(p, 4.95 + i * .1, .46)); pRing.forEach((p, i) => put(p, 5.5 + i * .08, .42)); pMot.forEach((p, i) => put(p, 5.95 + i * .16, .5));
put(pHero, 7.15, 1.95, 1);
pProp.filter(p => p !== pHero).forEach((p, i) => put(p, 8.95 + i * .13, .44));
pHdr.forEach((p, i) => put(p, 9.36 + i * .09, .4)); put(pBat, 9.62, .5); put(pFrm, 10.05, 1.05, 1);
ORD.sort((a, b) => a.land - b.land); ORD.forEach((p, i) => { p.no = i + 1; });
/* where each part flies in from, relative to home */
const FROM = p => { const i = film.indexOf(p), h = p.home, a = Math.atan2(h.z, h.x) + (hash(i) - .5) * 1.6, r = .34 + .16 * hash(i + 40); return new V3(Math.cos(a) * r, -.05 + .34 * hash(i + 80), Math.sin(a) * r); };
film.forEach((p, i) => { p.from = FROM(p); p.spin = new THREE.Quaternion().setFromEuler(new THREE.Euler((hash(i + 3) - .5) * 3, (hash(i + 7) - .5) * 3, (hash(i + 13) - .5) * 2.4));
  const d = new V3(); const bx = new THREE.Box3().setFromObject(p.o); bx.getCenter(d); p.c = d.clone(); d.sub(new V3(0, .036, 0)); d.y *= 2.2; if (d.length() < .01) d.set(0, 1, 0); p.boom = d.normalize().multiplyScalar(.055 + .06 * hash(i + 21)).add(new V3(0, 0, 0)); });
pBoard.from.set(-.30, .02, .16); pBat.from.set(-.06, .34, .1); pFrm.from.set(-.04, .3, 0); pFrm.spin.setFromEuler(new THREE.Euler(0, 0, Math.PI * .98)); pHdr.forEach(p => p.from.set(0, .3, 0));
pMot.forEach(p => { p.from.y = .3; p.from.x *= .5; p.from.z *= .5; }); pRing.forEach(p => { p.from.y = .26; }); pLeg.forEach(p => { p.from.y = -.12; });
/* ---------- flight: spin up, lift, hover ---------- */
const FL = { spin: T.run + .35, lift: T.run + 1.15 };
const grid = (() => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'); x.strokeStyle = '#121212'; for (let i = 0; i <= 40; i++) { const q = 2 + i * 25.5; x.globalAlpha = i % 5 ? .16 : .42; x.lineWidth = i % 5 ? 1 : 1.6; x.beginPath(); x.moveTo(q, 0); x.lineTo(q, 1024); x.moveTo(0, q); x.lineTo(1024, q); x.stroke(); } x.globalAlpha = 1; x.globalCompositeOperation = 'destination-in'; const g = x.createRadialGradient(512, 512, 90, 512, 512, 510); g.addColorStop(0, '#000'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(0, 0, 1024, 1024); const t = new THREE.CanvasTexture(c); t.anisotropy = 8; const m = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.y = -.0012; m.renderOrder = -1; S.add(m); return m; })();
const shMat = new THREE.ShadowMaterial({ opacity: .22, depthWrite: false }), sh = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), shMat); sh.rotation.x = -Math.PI / 2; sh.position.y = -.0006; sh.receiveShadow = true; S.add(sh);
const spinAng = t => { const k = Math.max(0, t - FL.spin); return k < 1 ? 21 * k * k : 21 + 42 * (k - 1); };       // radians: slow enough on film to read as turning
const spinV = t => cl((t - FL.spin) / 1);
function flight(t) { const k = t - FL.lift; if (k <= 0) return { y: 0, p: 0, r: 0, w: 0 }; const up = eSS(cl(k / 1.5)), h = cl((k - .3) / 1); return { y: .2 * up + .006 * h * Math.sin(k * 2.6), p: .035 * h * Math.sin(k * 2.1 + .5), r: .045 * h * Math.sin(k * 1.7), w: .3 * eS(cl((k - .5) / 2.6)) }; }

/* ---------- camera ---------- */
const FIN = { az: -24, el: -36, dist: .475, f: 48, sy: .2, tx: 0, ty: .036, tz: 0, roll: 0 };
const TOP = () => LAND ? 90 : 180;                  // seen from above, the car points right in landscape and up in portrait
const cs = (az, el, dist, f, sy, tx = 0, ty = .05, tz = 0, roll = 0) => ({ az, el, dist, f, sy, tx, ty, tz, roll });
const cm = (a, b, k) => { const o = {}; for (const q in a) o[q] = mix(a[q], b[q], k); return o; };
function track(keys, t) { if (t <= keys[0][0]) return keys[0][1]; for (let i = 1; i < keys.length; i++) if (t <= keys[i][0]) { const k = pr(t, keys[i - 1][0], keys[i][0]); return cm(keys[i - 1][1], keys[i][1], (keys[i][2] || eSS)(k)); } return keys[keys.length - 1][1]; }
function camAt(t) {
  if (t < T.occ1) return track([[0, cs(38, 20, .60, 34, .2, 0, .02)], [2.45, cs(62, 27, .73, 34, .2, 0, .035), eS], [2.62, cs(63, 27, .715, 34, .2, 0, .035), eO], [3.35, cs(72, 22, .58, 38, .2, 0, .045), eO], [4.05, cs(80, 9, .13, 46, .1, .0, .05), eI]], t);
  if (t < 11.2) return track([[4.0, cs(28, -34, .50, 46, .2, -.02, .01)], [5.1, cs(40, -30, .52, 42, .2, 0, .025), eS], [6.5, cs(62, 6, .58, 38, .2, 0, .035), eS], [7.5, cs(30, 20, .54, 36, .2, .02, .045), eS], [8.6, cs(18, 24, .52, 36, .2, .02, .045), eS], [9.6, cs(46, 30, .60, 34, .2, 0, .035), eS], [10.4, cs(66, 24, .54, 34, .2, 0, .04), eS], [11.2, cs(90, 3, .74, 30, .2, 0, .035), eIO]], t);
  if (t < T.run) return track([[11.2, cs(90, 3, .74, 30, .2, 0, .035)], [13.45, cs(90, 3, .725, 30, .2, 0, .035), eS], [13.8, cs(44, 10, .30, 40, .15, .02, .045), eI], [14.15, cs(0, 3, .74, 30, .2, 0, .035), eO], [15.9, cs(0, 3, .725, 30, .2, 0, .035), eS], [16.3, cs(75, 48, .33, 40, .15, 0, .045), eI], [16.7, cs(TOP(), 89.4, .74, 30, .2, 0, .03), eO], [18.45, cs(TOP(), 89.4, .72, 30, .2, 0, .03), eS]], t);
  if (t < T.occ2) { const c = flight(t), k = eIO(pr(t, T.run + .05, T.run + 1.35)), k2 = eS(pr(t, T.run + 1.2, T.occ2 + .1)); return cs(mix(TOP(), LAND ? 52 : 142, k) - 62 * k2 * (LAND ? .6 : 1), mix(89.4, 17, k) - 24 * k2, mix(.72, .70, k) - .02 * k2, mix(30, 36, k), .2 - .03 * k, 0, mix(.03, .035, k) + c.y * .82, 0); }
  return track([[T.occ2, cs(LAND ? 112 : 180, 78, .80, 34, .2, 0, .06)], [T.ex0 + .1, cs(LAND ? 114 : 172, 66, .84, 34, .18, 0, .06), eS], [24.3, cs(128, 20, .92, 34, .17, 0, .085), eIO], [24.8, cs(118, 13, .88, 35, .17, 0, .085), eS], [26.0, cs(44, -16, .58, 42, .18, 0, .045), eS], [27.1, FIN, eO], [30, FIN]], t);
}
/* landscape: closer, centred, and shifted left while the big caption is up. [time, distance factor, vertical shift, horizontal shift] */
const LK = [[0, .5, .02, 0], [2.6, .52, .02, 0], [4.05, .56, .02, 0], [4.1, .52, .06, 0], [6.8, .52, .04, 0], [7.3, .55, .02, -.32], [8.55, .55, .02, -.32], [9.1, .52, .02, 0], [11.2, .46, .02, 0], [13.6, .46, .02, 0], [14.15, .46, .02, 0], [16.05, .46, .02, 0], [16.6, .52, .02, 0], [18.45, .52, .02, 0], [20, .56, .04, 0], [22.5, .55, .02, 0], [22.6, .6, -.02, 0], [24.3, .66, -.04, 0], [25.0, .66, -.04, 0], [26.2, .62, .06, 0], [27.1, .60, .10, 0], [30, .60, .10, 0]];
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
  curT = t;   const M = { mode: 'mix', split: null, ground: 0, hud: null }; U.uFade.value = 0; guide.visible = false; occR.visible = occL.visible = false; grid.visible = sh.visible = false; for (const b of blur) b.o.visible = false; for (const q of [MATS.propA, MATS.propB]) { q.opacity = 1; q.transparent = false; } for (const q of ['r', 'g', 'b']) setLed(q, false);
  car.position.set(0, 0, 0); car.rotation.set(0, 0, 0); car.updateMatrixWorld(true);
  for (const p of film) { p.show = true; p.style = 'line'; p.hot = 0; p.a = 1; p.gr = 1; setPart(p, vt.set(0, 0, 0)); }
  setCam(camAt(t));
  if (t < T.occ1) {
    for (const p of film) { const g = T.grow0 + GROW[p.kind] * T.growStep, k = pr(t, g, g + .42); p.show = k > 0; p.a = cl(k * 2.2); p.gr = eO(k); vt.set(0, (1 - eO5(k)) * .035, 0);
      if (t > T.boom) { const b = eO5(pr(t, T.boom, T.boom + 1.1)) + .22 * pr(t, T.boom, T.occ1); vt.copy(p.boom).multiplyScalar(b); const qq = p.homeQ.clone().slerp(p.spin.clone().multiply(p.homeQ), .10 * b); setPart(p, vt, qq); } else setPart(p, vt); }
    if (t > T.sweep0) { const k = eIO(pr(t, T.sweep0, T.sweep1)); M.split = k >= 1 ? null : { x: k * W, glow: 1 }; if (k >= 1) M.mode = 'real'; }
  } else if (t < 11.2) {
    for (const p of film) {
      const k = pr(t, p.t0, p.t0 + p.d); p.show = t > p.t0 - .0;
      if (k >= 1) { p.style = 'real'; const f = 1 - pr(t, p.land, p.land + .28); p.hot = f; p.flash = f > 0; continue; }
      p.style = 'line'; p.a = cl(k * 6);
      if (p === pHero) { /* fly to the lens, hold, then drop on its motor */
        const inK = eO5(pr(t, p.t0, p.t0 + .62)), outK = eI(pr(t, p.land - .42, p.land));
        cam.getWorldDirection(vt); const hold = cam.position.clone().addScaledVector(vt, LAND ? .165 * Math.max(1, 1.5 / asp) : .28 * Math.max(1, .5625 / asp)); const cc = new V3();
        const ax = new V3().setFromMatrixColumn(cam.matrixWorld, 0), ay = new V3().setFromMatrixColumn(cam.matrixWorld, 1).multiplyScalar(.62).addScaledVector(cam.getWorldDirection(new V3()), -.78).normalize(), az = ax.clone().cross(ay).normalize();
        const qh = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(ax, ay, az)); qh.multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), .95 - (t - p.t0) * .75));
        const ph = hold.clone().sub(cc.clone().applyQuaternion(qh)); const ps = p.home.clone().add(new V3(.1, .5, .28));
        const pp = ps.clone().lerp(ph, inK), qq = p.spin.clone().multiply(p.homeQ).slerp(qh, inK); pp.lerp(p.home, outK); qq.slerp(p.homeQ, eO(pr(t, p.land - .42, p.land - .05)));
        p.o.position.copy(pp); p.o.quaternion.copy(qq); p.style = inK > .985 && t > p.t0 + .72 ? 'real' : 'line'; if (p.style === 'real') { p.hot = 1 - pr(t, p.t0 + .72, p.t0 + 1.0); p.flash = p.hot > 0; } else p.flash = false; p.a = 1; continue; }
      const sl = p.slow ? eIO(k) : eI(k) * .35 + eS(k) * .65; vt.copy(p.from).multiplyScalar(1 - (p === pFrm ? eO(cl(k * 1.35)) * .84 + eI(k) * .16 : sl));
      const qq = p.spin.clone().multiply(p.homeQ).slerp(p.homeQ, p === pFrm ? eIO(cl(k * 1.3)) : eO(k)); setPart(p, vt, qq); }
    M.occ = 1;
  } else if (t < T.run) { M.mode = 'split';
    let u;
    const K = [[11.2, 1.02], [11.4, 1.02], [12.05, .34], [12.95, .66], [13.45, .5], [14.2, .5], [15.0, .3], [15.8, .68], [16.4, .5], [16.8, .5], [17.5, .3], [18.05, .42], [18.42, -.02]].map(([a, b]) => [a, LAND && b > 0 && b < 1 ? .5 + (b - .5) * .62 : b]); u = K[0][1]; for (let i = 1; i < K.length; i++) if (t >= K[i - 1][0]) u = mix(K[i - 1][1], K[i][1], eIO(pr(t, K[i - 1][0], K[i][0])));
    M.split = { x: u * W, left: 'real', bar: 1 }; if (t > 18.0) M.flip = 1;
    M.cmp = t < 13.62 ? 0 : t < 16.1 ? 1 : 2;
  } else if (t < T.occ2) { M.mode = 'real'; const c = flight(t), a = spinAng(t), v = spinV(t); car.position.y = c.y; car.rotation.set(c.r, c.w, c.p); M.ground = 1; grid.visible = sh.visible = true;
    const g = eS(pr(t, T.run, T.run + .7)); grid.material.opacity = g; shMat.opacity = (.26 - .5 * c.y) * g; shadowBox(0, 0, .42, .8, .3);
    for (const p of pProp) p.o.quaternion.copy(p.homeQ).multiply(new THREE.Quaternion().setFromAxisAngle(new V3(0, 1, 0), (p.m.cw ? -1 : 1) * a));
    const f = eS(cl((v - .35) / .65)); for (const b of blur) { b.o.visible = f > 0; b.o.material.opacity = f; b.o.rotation.y = pProp.find(p => p.m === b.m).homeA + (b.m.cw ? -1 : 1) * a; }
    if (f > 0) for (const q of [MATS.propA, MATS.propB]) { q.transparent = true; q.opacity = 1 - .62 * f; }
    setLed('b', t > FL.spin - .25 && (t * 2) % 1 < .3); setLed('g', t > FL.spin && (t * 7) % 1 < .5);
  } else { const e = t < T.back0 ? eIO(pr(t, T.ex0, T.ex0 + 1.25)) : 1; const dots = [];
    for (const p of film) { const lv = LV[p.kind] / 10; const b = 1 - eIO(pr(t, T.back0 + lv * .45, T.back0 + .75 + lv * .65)); const k = e * b; vt.set(0, EXY[p.kind] * EXK * k, 0); setPart(p, vt);
      if (k > .02 && p.kind !== 'board' && p.kind !== 'ring') dots.push([p.c, p.c.clone().add(vt)]); }
    const f = eS(pr(t, T.fade0, T.fade1)); U.uFade.value = f; pHero.hot = eS(pr(t, T.hot0, T.hot1)); pHero.keep = 1;
    const A = guide.geometry.attributes; let n = 0; for (const [h, c] of dots) { const L = h.distanceTo(c), N = Math.floor(L / .008); for (let i = 0; i < N && n < 400; i++) { vt.copy(h).lerp(c, i / N); vt2.copy(h).lerp(c, (i + .5) / N); A.a.setXYZ(n, vt.x, vt.y, vt.z); A.b.setXYZ(n, vt2.x, vt2.y, vt2.z); n++; } } A.a.needsUpdate = A.b.needsUpdate = true; guide.geometry.instanceCount = n; guide.visible = n > 0; guideMat.uniforms.uA.value = .5;
    M.end = 1; }
  /* occluders */
  for (const [g, tc, d, sgn] of [[occR, 4.03, .30, 1], [occL, T.occ2, .30, -1]]) { const k = (t - tc) / d; if (Math.abs(k) < 1) { g.visible = true; const x = sgn * (k * .095 + Math.sign(k) * k * k * .045); vt.set(x, .003 + x * .25, -Math.min(.055, .021 / (Math.tan(cam.fov * D2 / 2) * cam.aspect))); g.position.copy(vt).applyMatrix4(cam.matrixWorld); g.quaternion.copy(cam.quaternion).multiply(new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2 - .12, 0, .28 * sgn + k * .25, 'ZXY'))); } }
  return M;
}
/* ---------- draw ---------- */
const g2 = hudCv.getContext('2d');
function pass(style) { // style: null = each part's own, or 'real' / 'line'
  for (const p of film) { const s = style || p.style; const r = s === 'real';
    p.o.visible = p.show && r; const L = p.line; const pl = false; L.visible = !!(p.show && (!r || pl || (p.flash && !style))); if (L.visible) { p.o.updateMatrixWorld(true); L.matrixAutoUpdate = false; L.matrix.copy(p.o.matrixWorld); L.matrixWorldNeedsUpdate = true; if (L.fill) L.fill.visible = !r; L.lines.material.uniforms.uHot.value = r || p.keep ? p.hot : 0; L.lines.material.uniforms.uA.value = r ? Math.max(p.flash && !style ? p.hot : 0, pl ? .42 : 0) : p.a; L.lines.material.uniforms.uW.value = p.keep ? 1 + .5 * p.hot : r ? 1.35 : 1; if (L.lines.geometry.instanceCount !== undefined) L.lines.geometry.instanceCount = L.n; }
 }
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
  [['螺旋槳', [.084, .049, .084], [.084, .092, .084], 11.95], ['馬達', [-.084, .018, .084], [-.03, -.022, .084], 12.4], ['腳架', [.084, .004, .084], [.084, -.032, .084], 12.8]],
  [['電池', [.02, .052, 0], [.02, .096, 0], 14.65], ['ESP32-S2', [.0, .034, .012], [.0, -.022, .012], 15.15]],
  [['USB', [.0156, .032, .047], [.0156, .032, .118], 17.0], ['天線', [-.054, .032, 0], [-.105, .032, 0], 17.35]] ];
function hud(t, M) {
  const G = LAND ? { x: 96 * u, top: 96 * u, low: H - 96 * u } : { x: 72 * u, top: 262 / 1920 * H, low: Math.min(H - 110 * u, 1408 / 1920 * H) };
  const x0 = G.x, y0 = G.top; g2.textBaseline = 'alphabetic'; g2.textAlign = 'left';
  g2.fillStyle = HOT; g2.fillRect(x0, y0, 30 * u, 30 * u); F(800, 42, 'condensed'); txt('TOSAINT', x0 + 44 * u, y0 + 30 * u);
  { const a = 1 - pr(t, 22.6, 23.0); if (a > 0) { F(500, 26); txt('ESP-Drone 組裝', x0, y0 + 76 * u, a * .8); } }
  if (t >= T.asm + .1 && t < 11.3) {
    const a = pr(t, 4.35, 4.6) * (1 - pr(t, 11.05, 11.3)) * (1 - pr(t, pHero.t0 + .3, pHero.t0 + .55) * (1 - pr(t, pHero.land - .25, pHero.land)));
    let cur = null; for (const p of ORD) if (t >= p.land - .06) cur = p;
    F(800, 76, 'extra-condensed'); const s = String(cur ? cur.no : 0).padStart(2, '0'); txt(s, x0, G.low, a); const w = g2.measureText(s).width;
    F(600, 34, 'condensed'); txt('/' + nParts, x0 + w + 8 * u, G.low, a * .55); F(700, 32); txt(cur ? cur.name : '', x0, G.low - 88 * u, a);
  }
  if (M.mode === 'split' && t < 18.3) {
    const a = pr(t, 11.6, 11.9) * (1 - pr(t, 18.0, 18.3)), f = M.cmp === 0 ? 1 : M.cmp === 1 ? pr(t, 13.75, 14.05) : pr(t, 16.25, 16.55);
    F(900, 54); txt(['側面', '正面', '俯視'][M.cmp], x0, G.low, a * f); F(500, 28); txt('實色 ｜ 線稿', x0 + 132 * u, G.low - 2 * u, a * .7);
    for (const [lab, p, l, t0] of CP[M.cmp]) { const end = [13.45, 15.95, 18.0][M.cmp], k = pr(t, t0, t0 + .18) * (1 - pr(t, end - .12, end)); if (k > 0) cross(p, l, k, lab); }
  }
  { const a = pr(t, pHero.t0 + .72, pHero.t0 + .9) * (1 - pr(t, pHero.land - .42, pHero.land - .25));
    if (a > 0) { const k = eO(pr(t, pHero.t0 + .72, pHero.t0 + 1.05)), d = 26 * (1 - k) * u; g2.fillStyle = HOT; g2.globalAlpha = a;
      if (LAND) { const x = W * .665, y = H * .5; g2.fillRect(x, y - 150 * u, 96 * u * k, 9 * u); F(900, 168); txt('螺旋槳', x - 8 * u, y + 40 * u + d, a); F(800, 58, 'condensed'); txt('46 mm · A', x, y + 124 * u + d, a); }
      else { const y = Math.min(1108 / 1920 * H, H - 520 * u); g2.fillRect(W / 2 - 48 * u * k, y, 96 * u * k, 9 * u); g2.globalAlpha = 1; g2.textAlign = 'center'; F(900, 148); txt('螺旋槳', W / 2, y + 154 * u + d, a); F(800, 50, 'condensed'); txt('46 mm · A', W / 2, y + 224 * u + d, a); g2.textAlign = 'left'; } g2.globalAlpha = 1; } }
  if (M.end) { const a = eS(pr(t, 26.75, 27.15)); if (a > 0) { const y = LAND ? H - 84 * u : 1420 / 1920 * H; g2.fillStyle = HOT; g2.globalAlpha = a; g2.fillRect(W / 2 - 1.5 * u, y - 102 * u, 3 * u, 44 * a * u); g2.globalAlpha = 1; g2.textAlign = 'center'; F(700, 34, 'normal');
    const line = 'ESP-Drone 組裝　Assembly　2026'; if (g2.measureText(line).width < W * .92) txt(line, W / 2, y, a); else { txt('ESP-Drone 組裝', W / 2, y, a); F(600, 28, 'normal'); txt('Assembly　2026', W / 2, y + 44 * u, a); } g2.textAlign = 'left'; } }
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
return { DUR, size, draw, events: () => ({ T, grow: [0, 1, 2, 3, 4, 5, 6, 7].map(i => T.grow0 + i * T.growStep), parts: ORD.map(p => [p.kind, +p.t0.toFixed(3), +p.land.toFixed(3), p.slow ? 1 : 0]), cross: CP.flat().map(c => c[3]), flight: FL }),
  jpeg(t, q) { draw(t); const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d'), g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#ecebe6'); g.addColorStop(1, '#d6d3ca'); c.fillStyle = g; c.fillRect(0, 0, W, H); c.drawImage(cv, 0, 0); c.drawImage(hudCv, 0, 0); return o.toDataURL('image/jpeg', q || .94); } };
};
