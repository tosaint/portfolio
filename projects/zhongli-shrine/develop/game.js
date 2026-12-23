// 顯影：找到當年攝影師站的位置（初版，三張照片）
//
// 眼前是 3D 的 1939 年神社，手上是一張半透明的老照片。走動、轉頭、調焦距，讓模型和照片疊合；
// 疊得越準，照片越清楚，完全對上就「顯影」。玩法是找視點，和神社尋寶（../hunt/）的找東西不同。
//
// 場景、地面高度、黑松、輪廓線、掃描檔與搖桿操作抄自 ../hunt/game.js（那裡沒有匯出），兩邊各改各的。
// 神社模型直接 import 導覽的 ../app/shrine-proc.js，不複製、不修改；?v= 要和 ../app/main.js 裡寫的一樣。
// 座標：three.js 世界座標 = (平面 X, 高度, -平面 Y)，單位公尺。
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js';
import { buildShrine, LV, GATE_Y, TORII2_Y, WAIST, KOMA_POS, KOMA_PED, HORSE, setOnAsset, treeOK, approachPts } from '../app/shrine-proc.js?v=20261104t';
import { SHOTS, CREDIT, STORE_KEY } from './shots.js?v=1';

const SHRINE = new URL('../app/', import.meta.url).href;
const $ = id => document.getElementById(id);
const host = $('stage');
const phone = matchMedia('(pointer: coarse)').matches || innerWidth < 900;
const rad = THREE.MathUtils.degToRad, deg = THREE.MathUtils.radToDeg, clamp = THREE.MathUtils.clamp;

/* ---------- 進度：只存在這台裝置的瀏覽器，不送出任何資料 ---------- */
const store = {
  read() { try { return JSON.parse(localStorage.getItem(STORE_KEY)) || {}; } catch (e) { return {}; } },
  write(v) { try { localStorage.setItem(STORE_KEY, JSON.stringify(v)); } catch (e) {} }
};
const saved = store.read();
const done = new Set((saved.done || []).filter(id => SHOTS.some(s => s.id === id)));
let helped = !!saved.helped;
const save = () => store.write({ done: [...done], helped });

/* ---------- 場景（同神社尋寶）---------- */
const renderer = new THREE.WebGLRenderer({ antialias: true });
const maxDPR = Math.min(devicePixelRatio, phone ? 1.75 : 1.25), minDPR = Math.min(maxDPR, 1);
renderer.setPixelRatio(maxDPR);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.shadowMap.enabled = true;            // 場景是靜態的：陰影只在載入後、換關時算一次
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;
renderer.localClippingEnabled = true;         // 銅馬掃描切掉今日台座；鎮座祭的關卡藏起神門
host.append(renderer.domElement);

const HORIZON = 0xe9ede6;
const scene = new THREE.Scene();
scene.background = new THREE.Color(HORIZON);
scene.fog = new THREE.Fog(HORIZON, 140, 520);
scene.add(new THREE.HemisphereLight(0xf4f7ff, 0x8a7d62, 1.3));
const sun = new THREE.DirectionalLight(0xffe9c8, 2.9);
sun.position.set(-55, 70, 40);
sun.castShadow = true;
sun.shadow.mapSize.set(phone ? 1024 : 2048, phone ? 1024 : 2048);
Object.assign(sun.shadow.camera, { left: -70, right: 70, top: 70, bottom: -70, near: 1, far: 260 });
sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
sun.target.position.set(0, 0, 25);
scene.add(sun, sun.target);

const camera = new THREE.PerspectiveCamera(60, 1, 0.15, 1600);
camera.rotation.order = 'YXZ';

{
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { a: { value: new THREE.Color(HORIZON) }, b: { value: new THREE.Color(0x9fc1dc) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: 'uniform vec3 a; uniform vec3 b; varying float h; void main(){ gl_FragColor = vec4(mix(a, b, smoothstep(0.02, 0.55, h)), 1.0); }'
  }));
  sky.renderOrder = -10; scene.add(sky);
}
{
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const x = c.getContext('2d'); x.fillStyle = '#98a174'; x.fillRect(0, 0, 256, 256);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 2600; i++) { x.fillStyle = ['#8c9668', '#a4ab80', '#909a6c', '#aab088'][i & 3]; x.fillRect(rnd() * 256, rnd() * 256, 1 + rnd() * 3, 1 + rnd() * 3); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(140, 140); t.anisotropy = 4;
  const g = new THREE.Mesh(new THREE.PlaneGeometry(1400, 1400).rotateX(-Math.PI / 2), new THREE.MeshLambertMaterial({ map: t }));
  g.position.set(-60, -0.06, 20); g.receiveShadow = true; scene.add(g);
}

/* ---------- 地面高度（同神社尋寶）---------- */
const IN = GATE_Y + 28.2;
function groundAt(x, z) {
  const y = -z, ax = Math.abs(x);
  let h = 0;
  if ((ax < WAIST && y > TORII2_Y - 0.4 && y < GATE_Y - 10.5) || (ax < 16 && y > GATE_Y - 11 && y < 30)) h = LV.T1;
  if (ax < 13.1 && y > GATE_Y && y < -1.0 + IN) h = LV.T2;
  if (ax < 6.1 && y > -3.7 + IN && y < 14.0 + IN) h = LV.T3;
  if (ax < 7.0 && Math.abs(y - (-6.7 + IN)) < 3.3) h = LV.T2 + 1.0;
  if (ax < 2.3 && Math.abs(y - (-0.8 + IN)) < 2.9) h = LV.T2 + 1.0;
  if (ax < 2.7 && Math.abs(y - (6.65 + IN)) < 2.5) h = LV.T3 + 1.9;
  return h;
}

/* ---------- 藏起神門：一個「盒子裡不畫」的裁切，套在神社所有材質與輪廓線上 ----------
   六個平面一直掛著（不重編著色程式），不藏的時候把盒子移到地底下。 */
const gatePlanes = [0, 1, 2, 3, 4, 5].map(() => new THREE.Plane());
let gateBox = null;
function hideGate(on) {
  const b = on ? gateBox : new THREE.Box3(new THREE.Vector3(0, -900, 0), new THREE.Vector3(1, -899, 1));
  gatePlanes[0].set(new THREE.Vector3(1, 0, 0), -b.max.x); gatePlanes[1].set(new THREE.Vector3(-1, 0, 0), b.min.x);
  gatePlanes[2].set(new THREE.Vector3(0, 1, 0), -b.max.y); gatePlanes[3].set(new THREE.Vector3(0, -1, 0), b.min.y);
  gatePlanes[4].set(new THREE.Vector3(0, 0, 1), -b.max.z); gatePlanes[5].set(new THREE.Vector3(0, 0, -1), b.min.z);
  renderer.shadowMap.needsUpdate = true;
}
const clipGate = m => { m.clippingPlanes = gatePlanes; m.clipIntersection = true; m.clipShadows = true; };

/* ---------- 黑松、輪廓線、掃描（抄自神社尋寶）---------- */
function buildPines() {
  let r = 20261104; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const trunk = new THREE.CylinderGeometry(0.016, 0.03, 0.66, 5, 1, true); trunk.translate(0, 0.33, 0);
  const crown = variant => {
    const parts = [];
    const tiers = variant ? [[0.5, 0.28, 0.1, 0.05], [0.66, 0.22, -0.08, 0.02], [0.8, 0.17, 0.06, -0.04], [0.93, 0.11, 0, 0]]
                          : [[0.58, 0.24, -0.12, 0.04], [0.74, 0.2, 0.1, -0.05], [0.9, 0.13, -0.02, 0.03]];
    tiers.forEach(([y, w, dx, dz]) => { const g = new THREE.IcosahedronGeometry(1, 0); g.scale(w, w * 0.38, w * 0.85); g.translate(dx, y, dz); parts.push(g); });
    return mergeGeometries(parts);
  };
  const crowns = [crown(0), crown(1)];
  const trunkMat = new THREE.MeshLambertMaterial({ color: 0x5b4a3b }), leafMat = new THREE.MeshLambertMaterial({ color: 0x34492f, flatShading: true });
  const trees = [];
  const add = (x, y, h) => { if (treeOK(x, y)) trees.push([x, y, h]); };
  const P = approachPts(), seg = [0]; for (let i = 1; i < P.length; i++) seg.push(seg[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const Ltot = seg[seg.length - 1];
  for (const sd of [-1, 1]) for (let d = 6 + rnd() * 4; d < Ltot; d += 8 + rnd() * 4) {
    const f = d / Ltot; if (f > 0.55 && rnd() < (f - 0.55) / 0.33) continue;
    let i = seg.findIndex(v => v >= d); i = Math.max(1, i);
    const [ax, ay] = P[i - 1], [bx, by] = P[i], l = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / l, ny = (bx - ax) / l, o = 8 + rnd() * 2.2;
    add(ax + nx * o * sd, ay + ny * o * sd, 10 + rnd() * 4);
  }
  const ring = (x0, x1, y0, y1, n) => { for (let k = 0; k < n; k++) {
    const x = x0 + rnd() * (x1 - x0), y = y0 + rnd() * (y1 - y0), dist = Math.min(Math.abs(Math.abs(x) - 16), Math.abs(y - 30));
    add(x, y, dist < 5 && rnd() < 0.5 ? 2.5 + rnd() * 2.5 : 8 + rnd() * 6);
  } };
  ring(-34, 34, 31.5, 50, 70); ring(-32, -17.5, -12, 31, 26); ring(17.5, 32, 2, 31, 20);
  [[56, -46, 9], [57, -55, 12], [55, -60, 4], [-11, -33, 11], [-12, -40, 3.5], [-23, -77, 9], [23.5, -79, 4], [-22, -60, 11]]
    .forEach(([x, y, h]) => add(x, y, h * (0.9 + rnd() * 0.2)));
  const groups = [[], []]; trees.forEach((t, i) => groups[i % 2].push(t));
  const m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e = new THREE.Euler();
  const trunkIM = new THREE.InstancedMesh(trunk, trunkMat, trees.length);
  let n = 0;
  groups.forEach((g, gi) => {
    const im = new THREE.InstancedMesh(crowns[gi], leafMat, g.length);
    g.forEach(([x, y, h], k) => {
      e.set((rnd() - 0.5) * 0.18, rnd() * Math.PI * 2, (rnd() - 0.5) * 0.18); q4.setFromEuler(e);
      const sxz = h * (0.75 + rnd() * 0.35);
      m4.compose(new THREE.Vector3(x, -0.05, -y), q4, new THREE.Vector3(sxz, h, sxz));
      im.setMatrixAt(k, m4); trunkIM.setMatrixAt(n++, m4);
    });
    im.castShadow = true; im.frustumCulled = false; scene.add(im);
  });
  trunkIM.castShadow = true; trunkIM.frustumCulled = false; scene.add(trunkIM);
  renderer.shadowMap.needsUpdate = true;
}
function buildEdges() {
  const edges = [];
  shrine.group.children.forEach(m => { if (!/gravel|path/.test(m.name)) edges.push(new THREE.EdgesGeometry(m.geometry, 28)); });
  const n = edges.reduce((s, g) => s + g.attributes.position.array.length, 0), pos = new Float32Array(n);
  let o = 0; edges.forEach(g => { pos.set(g.attributes.position.array, o); o += g.attributes.position.array.length; g.dispose(); });
  const lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const mat = new THREE.LineBasicMaterial({ color: 0x2b2118, transparent: true, opacity: 0.4 }); clipGate(mat);
  scene.add(new THREE.LineSegments(lg, mat));
}
const gltf = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const flat = color => new THREE.MeshLambertMaterial({ color, side: THREE.DoubleSide });
const fixNormals = m => { if (!m.geometry.attributes.normal) m.geometry.computeVertexNormals(); };
function loadHorse() {
  gltf.load(SHRINE + 'assets/horse-scan-2.glb', g => {
    const scan = g.scene, HOOF = 1.0, base = LV.T1 + HORSE.ped;
    scan.rotation.y = -Math.PI / 2;
    scan.position.set(HORSE.q[0], base - HOOF, -HORSE.q[1]);
    const clip = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -(base - 0.03))];
    scan.traverse(m => { if (m.isMesh) { fixNormals(m); m.material = flat(0x6f5a3c); m.material.clippingPlanes = clip; m.castShadow = true; } });
    scene.add(scan); renderer.shadowMap.needsUpdate = true;
  }, undefined, e => console.warn('銅馬掃描載入失敗', e));
}
function loadKomainu() {
  gltf.load(SHRINE + 'assets/komainu-scan-2.glb', g => {
    g.scene.traverse(m => { if (m.isMesh) { fixNormals(m); m.material = flat(0xd3cfc4); m.castShadow = true; } });
    KOMA_POS.forEach(([x, y], i) => {
      const k = i ? g.scene : g.scene.clone();
      k.position.set(x, LV.T1 + KOMA_PED, -y);
      if (!i) k.scale.x = -1;
      k.rotation.y = i ? -Math.PI / 2 : Math.PI / 2;
      scene.add(k);
    });
    renderer.shadowMap.needsUpdate = true;
  }, undefined, e => console.warn('狛犬掃描載入失敗', e));
}

/* ---------- 鏡頭：上下視角（度）↔ 相當於 35mm 相機的焦距（mm）---------- */
const FOV_WIDE = 53, FOV_TELE = 10.2;                       // 約 24mm ～ 135mm
const mmOf = fov => 12 / Math.tan(rad(fov) / 2);
const sliderToFov = v => FOV_WIDE * Math.pow(FOV_TELE / FOV_WIDE, v / 1000);
const fovToSlider = f => 1000 * Math.log(f / FOV_WIDE) / Math.log(FOV_TELE / FOV_WIDE);

/* ---------- 玩家 ---------- */
const WALK = 3.2, RUN = 8.5;
const player = { x: 0, z: 0, y: 0, yaw: 0, pitch: 0, fov: 30, eye: 1.6 };
const bounds = { x0: -60, x1: 70, z0: -40, z1: 135 };

/* ---------- 關卡與計分 ---------- */
let shot = null, shotIdx = 0, anchors = [], tYaw = 0, tPitch = 0;
let err = 9, shown = 9, hold = 0, state = 'load';          // load → intro → play → lock → result
let THR = 0.09;                                             // 十個參考點的平均偏差（畫面半高為 1）低於這個值就算對上；各關可用 tol 另訂
const v3 = new THREE.Vector3();

function setupShot(i) {
  shotIdx = i; shot = SHOTS[i]; THR = shot.tol || 0.09;
  const eye = new THREE.Vector3(...shot.eye), tgt = new THREE.Vector3(...shot.target);
  const f = tgt.clone().sub(eye).normalize();
  tYaw = Math.atan2(-f.x, -f.z); tPitch = Math.asin(f.y);
  const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f);
  const th = Math.tan(rad(shot.fov) / 2);
  anchors = [];
  for (const d of [shot.near, shot.far]) for (const [sx, sy] of [[0, 0], [-0.7, -0.7], [0.7, -0.7], [0.7, 0.7], [-0.7, 0.7]])
    anchors.push({ sx, sy, p: eye.clone().addScaledVector(f, d).addScaledVector(r, sx * d * th * shot.aspect).addScaledVector(u, sy * d * th) });
  // 相機高度：照攝影師當年的高度（離地多高），這一版先幫玩家固定
  player.eye = Math.max(0.8, shot.eye[1] - groundAt(shot.eye[0], shot.eye[2]));
  const s = shot.start;
  player.x = s.pos[0]; player.z = s.pos[1]; player.yaw = s.look[0]; player.pitch = s.look[1];
  player.fov = s.fov || shot.fov; player.y = groundAt(player.x, player.z);
  hideGate(!!shot.noGate);
  err = shown = 9; hold = 0; lastBlur = lastPct = -1; $('photo').style.opacity = '';
  // 介面
  const im = $('photo'); im.removeAttribute('src'); im.src = shot.photo; im.alt = '老照片：' + shot.title;
  $('frame').style.aspectRatio = String(shot.aspect);
  $('frame').classList.remove('locked');
  $('lvBtn').textContent = `${i + 1}/${SHOTS.length}`;
  $('taskK').textContent = shot.lesson; $('taskT').textContent = shot.goal;
  $('lensRow').hidden = shot.lockLens;
  $('lens').value = Math.round(fovToSlider(player.fov));
  $('hintChip').hidden = true;
  showLens(); resize();
}
function showLens() {
  const mm = Math.round(mmOf(player.fov));
  $('lensMm').textContent = `${mm} mm`;
  $('lensFix').textContent = shot.lockLens ? `鏡頭 ${mm} mm（已裝好）` : '';
}
// 目前鏡頭看出去，十個參考點落在照片框裡的哪裡；和答案差多少（以畫面半高為 1）
function score() {
  camera.updateMatrixWorld(); const inv = camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const th = Math.tan(rad(player.fov) / 2);
  let s = 0;
  for (const a of anchors) {
    v3.copy(a.p).applyMatrix4(inv);
    if (v3.z > -0.5) { s += 2; continue; }
    const nx = v3.x / -v3.z / th, ny = v3.y / -v3.z / th;          // nx 已含長寬比（半高為 1）
    s += Math.min(2, Math.hypot(nx - a.sx * shot.aspect, ny - a.sy));
  }
  return s / anchors.length;
}

/* ---------- 操作（同神社尋寶：左下搖桿、其餘拖曳轉頭；望遠時轉頭自動放慢）---------- */
const pad = $('pad'), stick = $('stick'), knob = $('knob');
const input = { mx: 0, my: 0, run: false, keys: new Set() };
let stickId = null, lookId = null, sx = 0, sy = 0, lx = 0, ly = 0;
const STICK_R = 46;
function stickHome() { stick.style.left = ''; stick.style.top = ''; stick.classList.remove('live'); knob.style.transform = ''; input.mx = input.my = 0; }
pad.addEventListener('pointerdown', e => {
  if (state !== 'play') return;
  const r = pad.getBoundingClientRect(), px = e.clientX - r.left, py = e.clientY - r.top;
  if (e.pointerType !== 'mouse' && stickId === null && px < r.width * 0.5 && py > r.height * 0.55) {
    stickId = e.pointerId; sx = px; sy = py;
    stick.style.left = px + 'px'; stick.style.top = py + 'px'; stick.classList.add('live');
  } else if (lookId === null) { lookId = e.pointerId; lx = e.clientX; ly = e.clientY; }
  else return;
  pad.setPointerCapture(e.pointerId); e.preventDefault();
});
pad.addEventListener('pointermove', e => {
  if (e.pointerId === stickId) {
    const r = pad.getBoundingClientRect();
    let dx = e.clientX - r.left - sx, dy = e.clientY - r.top - sy; const d = Math.hypot(dx, dy);
    if (d > STICK_R) { dx *= STICK_R / d; dy *= STICK_R / d; }
    knob.style.transform = `translate(${dx}px, ${dy}px)`;
    input.mx = dx / STICK_R; input.my = -dy / STICK_R;
  } else if (e.pointerId === lookId) {
    const k = (e.pointerType === 'mouse' ? 0.0032 : 0.0052) * clamp(camera.fov / 62, 0.3, 1);
    player.yaw -= (e.clientX - lx) * k; player.pitch = clamp(player.pitch - (e.clientY - ly) * k * 0.8, -1.1, 1.2);
    lx = e.clientX; ly = e.clientY;
  }
});
const padUp = e => { if (e.pointerId === stickId) { stickId = null; stickHome(); } if (e.pointerId === lookId) lookId = null; };
pad.addEventListener('pointerup', padUp); pad.addEventListener('pointercancel', padUp);
pad.addEventListener('contextmenu', e => e.preventDefault());
pad.addEventListener('wheel', e => {                         // 桌機：滾輪調焦距（鏡頭沒固定的關卡）
  if (state !== 'play' || shot.lockLens) return;
  e.preventDefault(); setFov(player.fov * Math.exp(e.deltaY * 0.0012));
}, { passive: false });
const KEYS = { KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', KeyD: 'r', ArrowLeft: 'tl', ArrowRight: 'tr', ShiftLeft: 'run', ShiftRight: 'run' };
addEventListener('keydown', e => { if (state === 'play' && KEYS[e.code]) { input.keys.add(KEYS[e.code]); e.preventDefault(); } });
addEventListener('keyup', e => { if (KEYS[e.code]) input.keys.delete(KEYS[e.code]); });
addEventListener('blur', () => { input.keys.clear(); });
$('runBtn').onclick = () => { input.run = !input.run; $('runBtn').setAttribute('aria-pressed', input.run); };
function setFov(f) { player.fov = clamp(f, FOV_TELE, FOV_WIDE); $('lens').value = Math.round(fovToSlider(player.fov)); showLens(); applyFov(); }
$('lens').addEventListener('input', e => { player.fov = sliderToFov(+e.target.value); showLens(); applyFov(); });

// 老照片的濃淡：濃 → 淡 → 關（只看現場）
const DENSITY = [['濃', 0.55], ['淡', 0.3], ['關', 0]];
let density = 0;
$('photoBtn').onclick = () => { density = (density + 1) % DENSITY.length; $('photoBtn').querySelector('b').textContent = DENSITY[density][0]; lastBlur = -1; };

function move(dt) {
  const K = input.keys;
  let mx = input.mx + (K.has('r') ? 1 : 0) - (K.has('l') ? 1 : 0), my = input.my + (K.has('f') ? 1 : 0) - (K.has('b') ? 1 : 0);
  const turn = 1.9 * clamp(camera.fov / 62, 0.3, 1);
  if (K.has('tl')) player.yaw += turn * dt; if (K.has('tr')) player.yaw -= turn * dt;
  const m = Math.hypot(mx, my); if (m > 1) { mx /= m; my /= m; }
  if (m > 0.05) {
    const v = (input.run || K.has('run') ? RUN : WALK) * dt, s = Math.sin(player.yaw), c = Math.cos(player.yaw);
    player.x = clamp(player.x + (-s * my + c * mx) * v, bounds.x0, bounds.x1);
    player.z = clamp(player.z + (-c * my - s * mx) * v, bounds.z0, bounds.z1);
  }
  player.y += (groundAt(player.x, player.z) - player.y) * Math.min(1, dt * 9);
}
function placeCamera() {
  camera.position.set(player.x, player.y + player.eye, player.z);
  camera.rotation.set(player.pitch, player.yaw, 0);
}

/* ---------- 版面：照片框置中，3D 鋪滿整個畫面；框內的視角就是「鏡頭」的視角 ---------- */
let W = 1, H = 1, frameH = 1;
function resize() {
  W = host.clientWidth || 1; H = host.clientHeight || 1;
  renderer.setSize(W, H, false);
  camera.aspect = W / H;
  const a = shot ? shot.aspect : 1.5, fw = Math.min(W, (H - (H < 520 ? 170 : 300)) * a, 760);   // 上下留位置給題目與滑桿
  frameH = Math.max(120, fw / a);
  $('frame').style.width = frameH * a + 'px';
  document.documentElement.style.setProperty('--fh', frameH + 'px');
  applyFov();
}
function applyFov() {
  camera.fov = deg(2 * Math.atan(Math.tan(rad(player.fov) / 2) * H / frameH));
  camera.updateProjectionMatrix();
}
new ResizeObserver(resize).observe(host);

/* ---------- 顯影：偏差 → 照片的清晰度與進度條 ---------- */
let lastBlur = -1, lastPct = -1;
function develop() {
  const pct = Math.round(clamp(1 - (shown - THR) / (0.85 - THR), 0, 1) * 100);
  const blur = state === 'play' ? Math.round(clamp((shown - THR) * 12, 0, 4)) : 0;
  if (blur !== lastBlur) {
    lastBlur = blur;
    const im = $('photo');
    im.style.filter = blur ? `blur(${blur}px)` : 'none';
    im.style.opacity = state === 'play' ? DENSITY[density][1] : '';
  }
  if (pct !== lastPct) { lastPct = pct; $('meterBar').style.width = pct + '%'; $('meterNum').textContent = pct + '%'; }
}

/* ---------- 提示：把「差在哪裡」換成一句話 ---------- */
function hintText() {
  const dx = player.x - shot.eye[0], dz = player.z - shot.eye[2];
  const s = Math.sin(tYaw), c = Math.cos(tYaw);
  const side = c * dx - s * dz, ahead = -s * dx - c * dz;       // 以攝影師的面向為準：右為正、前為正
  let dyaw = player.yaw - tYaw; dyaw = Math.atan2(Math.sin(dyaw), Math.cos(dyaw));
  if (Math.abs(dyaw) > 0.6) return `先把鏡頭轉向${shot.subjectName}`;
  if (Math.abs(ahead) > 5 && Math.abs(ahead) > Math.abs(side) * 1.5) return ahead > 0 ? '站得太近了，往後退' : '站得太遠了，往前走';
  if (Math.abs(side) > 1.2) return side > 0 ? '往左邊移一點' : '往右邊移一點';
  if (!shot.lockLens && Math.abs(Math.log(player.fov / shot.fov)) > 0.12) return player.fov > shot.fov ? '鏡頭再拉近（望遠）一點' : '鏡頭再拉遠（廣角）一點';
  if (Math.abs(ahead) > 2.5) return ahead > 0 ? '再退後一點點' : '再往前一點點';
  return '位置差不多了：轉動鏡頭，把輪廓疊上去';
}
let hintT = 0;
$('hintBtn').onclick = () => { if (state !== 'play') return; $('hintChip').textContent = hintText(); $('hintChip').hidden = false; clearTimeout(hintT); hintT = setTimeout(() => { $('hintChip').hidden = true; }, 4200); };

/* ---------- 對上了：鏡頭滑到答案的位置，照片顯影 ---------- */
let lockT = 0, lockFrom = null;
function startLock() {
  state = 'lock'; lockT = 0; stickId = lookId = null; stickHome(); input.keys.clear();
  let y0 = player.yaw; const d = Math.atan2(Math.sin(tYaw - y0), Math.cos(tYaw - y0));
  lockFrom = { x: player.x, z: player.z, y: player.y, eye: player.eye, yaw: y0, dyaw: d, pitch: player.pitch, fov: player.fov };
  $('frame').classList.add('locked'); $('hintChip').hidden = true; $('lensRow').hidden = true;
  document.body.classList.add('flash'); setTimeout(() => document.body.classList.remove('flash'), 420);
  lastBlur = -1;
}
function stepLock(dt) {
  lockT = Math.min(1, lockT + dt / 0.9);
  const e = lockT * lockT * (3 - 2 * lockT), L = lockFrom, mix = (a, b) => a + (b - a) * e;
  player.x = mix(L.x, shot.eye[0]); player.z = mix(L.z, shot.eye[2]);
  const camY = mix(L.y + L.eye, shot.eye[1]);
  player.y = groundAt(player.x, player.z); player.eye = camY - player.y;
  player.yaw = L.yaw + L.dyaw * e; player.pitch = mix(L.pitch, tPitch); player.fov = mix(L.fov, shot.fov);
  applyFov();
  if (lockT >= 1) { state = 'result'; done.add(shot.id); save(); setTimeout(showResult, 900); }
}
function showResult() {
  const [sx0, sz0] = shot.subject, dist = Math.hypot(shot.eye[0] - sx0, shot.eye[2] - sz0);
  const high = shot.eye[1] - groundAt(shot.eye[0], shot.eye[2]);
  $('resNo').textContent = `顯影 · ${String(shotIdx + 1).padStart(2, '0')}/${SHOTS.length}`;
  $('resName').textContent = shot.title;
  $('resImg').src = shot.photo; $('resImg').alt = '老照片：' + shot.title;
  $('resFacts').innerHTML = [
    ['離' + shot.subjectName, `約 ${Math.round(dist)} 公尺`],
    ['鏡頭', `約 ${Math.round(mmOf(shot.fov))} mm`],
    ['相機離地', `約 ${high.toFixed(1)} 公尺`]
  ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('');
  $('resLearn').textContent = shot.learned;
  $('resNote').textContent = (shot.estimated ? '這張的站位是依鳥居與拜殿的比例估算的，還沒有做過正式的照片反求。' : '站位是用老照片和 3D 模型反推的。')
    + (shot.noGate ? '鎮座祭這天的照片裡看不到神門（推測是後來增建），所以這一關把神門收起來了。' : '')
    + (shot.high ? '這張看起來是從高處往下拍的，所以這一關的相機一直架在高處。' : '');
  $('resNext').textContent = nextTodo() < 0 ? '三張都顯影了 →' : '下一張 →';
  $('result').showModal();
}
const nextTodo = () => { for (let k = 1; k <= SHOTS.length; k++) { const j = (shotIdx + k) % SHOTS.length; if (!done.has(SHOTS[j].id)) return j; } return -1; };
$('resNext').onclick = () => {
  $('result').close();
  const j = nextTodo();
  if (j < 0) { $('finale').showModal(); return; }
  openIntro(j);
};
$('fadeNext').onclick = () => $('resNext').onclick();
$('resStay').onclick = () => { $('result').close(); };          // 留在原地，拖滑桿比對照片與模型
$('fade').addEventListener('input', e => { $('photo').style.opacity = 1 - e.target.value / 100; });

/* ---------- 開場說明、相簿、結尾 ---------- */
function openIntro(i) {
  setupShot(i); state = 'intro'; placeCamera();
  $('fadeRow').hidden = true; $('fade').value = 0;
  $('introNo').textContent = `第 ${i + 1} 張 · ${shot.lesson}`;
  $('introName').textContent = shot.title;
  $('introImg').src = shot.photo; $('introImg').alt = '老照片：' + shot.title;
  $('introText').textContent = shot.intro;
  $('introKeys').hidden = helped;
  $('intro').showModal();
}
$('introOk').onclick = () => { $('intro').close(); };
$('intro').addEventListener('close', () => { if (state === 'intro') { state = 'play'; helped = true; save(); lastBlur = -1; } });
$('result').addEventListener('close', () => { if (state === 'result') $('fadeRow').hidden = false; });   // 按「留在這裡」或 Esc：出現照片↔模型滑桿
function renderAlbum() {
  $('albumList').innerHTML = SHOTS.map((s, i) =>
    `<li><button type="button" data-i="${i}"><img src="${s.photo}" alt="" loading="lazy"><span><b>${s.title}</b><i>${s.lesson}${done.has(s.id) ? ' · 已顯影' : ''}</i></span></button></li>`).join('');
}
$('lvBtn').onclick = () => { stickHome(); input.keys.clear(); renderAlbum(); $('album').showModal(); };
$('albumList').addEventListener('click', e => { const b = e.target.closest('[data-i]'); if (b) { $('album').close(); openIntro(+b.dataset.i); } });
$('albumClose').onclick = () => $('album').close();
$('helpBtn').onclick = () => { if (state !== 'play') return; state = 'intro'; $('introKeys').hidden = false; $('intro').showModal(); };
$('finaleAgain').onclick = () => { $('finale').close(); openIntro(0); };
[$('album'), $('finale')].forEach(d => d.addEventListener('click', e => { if (e.target === d) d.close(); }));
$('creditTxt').textContent = CREDIT;

/* ---------- 主迴圈 ---------- */
let last = performance.now(), slow = 0, scoreT = 0;
function frame(now) {
  const dt = Math.min(0.12, (now - last) / 1000), tick = now - last; last = now;
  if (state === 'load' || document.hidden) return;
  if (state === 'play') {
    move(dt); placeCamera();
    if (now - scoreT > 50) {
      scoreT = now; err = score();
      hold = err < THR ? hold + 1 : 0;
      if (hold >= 12) startLock();                           // 連續對上約 0.6 秒
    }
    shown += (err - shown) * Math.min(1, dt * 8);
    slow = tick > 34 ? slow + 1 : Math.max(0, slow - 1);
    if (slow > 40 && renderer.getPixelRatio() > minDPR) { renderer.setPixelRatio(Math.max(minDPR, renderer.getPixelRatio() - 0.25)); slow = 0; }
  } else if (state === 'lock') { stepLock(dt); placeCamera(); shown += (0 - shown) * Math.min(1, dt * 6); }
  else placeCamera();
  develop();
  renderer.render(scene, camera);
}

/* ---------- 載入 ---------- */
let shrine;
const later = f => (window.requestIdleCallback || (g => setTimeout(g, 60)))(f);
try {
  setOnAsset(() => {});
  shrine = buildShrine();
  shrine.group.traverse(m => { if (m.isMesh) { m.castShadow = true; m.receiveShadow = true; } });
  shrine.mats.forEach(clipGate);
  // 神門的範圍：從內苑地面以上整座收起來（留下台基）
  gateBox = shrine.boxes.get('N').clone(); gateBox.min.y = LV.T2 + 0.02; gateBox.expandByVector(new THREE.Vector3(0.6, 1, 0.6)); gateBox.min.y = LV.T2 + 0.02;
  scene.add(shrine.group);
  resize();
  renderer.setAnimationLoop(frame);
  requestAnimationFrame(() => requestAnimationFrame(() => { later(buildEdges); later(buildPines); later(loadHorse); later(loadKomainu); }));
  $('gload').remove();
  document.body.classList.add('ready');
  const first = SHOTS.findIndex(s => !done.has(s.id));
  openIntro(first < 0 ? 0 : first);
} catch (e) {
  console.error(e);
  $('gload').textContent = '載入失敗，請重新整理';
}

// 測試用（Playwright）：直接擺位置、讀偏差
window.__dev = { player, SHOTS, get state() { return state; }, set state(v) { state = v; }, get err() { return err; }, score, placeCamera, applyFov, setupShot, openIntro, hintText, camera, renderer, scene, groundAt,
  goto(o) { Object.assign(player, o); player.y = groundAt(player.x, player.z); placeCamera(); applyFov(); renderer.render(scene, camera); return score(); } };
