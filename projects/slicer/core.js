/* 切片核心：切層 → 接成輪廓 → 外牆、頂底層、填充、支撐 → 噴頭移動清單。瀏覽器與 Node 共用。 */
(function (root) {
"use strict";
const CL = typeof ClipperLib !== "undefined" ? ClipperLib : require("clipper-lib");
const SC = 1000;              // Clipper 用整數，1 單位 = 0.001 mm
const GAP = 1.0;              // 模型破面造成的缺口，小於這個距離就補起來 (mm)
const SPEED = 50, TRAVEL = 150; // 擠料與空跑速度 mm/s
const FIL = 1.75, PLA = 1.24;   // 線材直徑 mm、PLA 密度 g/cm³
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

/* 平面 z 與每個三角形求交：每個被切到的三角形給一段線 */
function sliceAt(tris, z) {
  const zc = z + 1e-5, segs = [];
  for (let i = 0; i < tris.length; i++) {
    const t = tris[i], v = [[t[0], t[1], t[2]], [t[3], t[4], t[5]], [t[6], t[7], t[8]]], e = [];
    for (let k = 0; k < 3; k++) {
      const A = v[k], B = v[(k + 1) % 3];
      if ((A[2] - zc) * (B[2] - zc) < 0) {
        const u = (zc - A[2]) / (B[2] - A[2]);
        e.push({ A, B, t: u, P: [A[0] + u * (B[0] - A[0]), A[1] + u * (B[1] - A[1])] });
      }
    }
    if (e.length === 2) {
      /* 依三角形的朝外方向決定線段方向：外圈逆時針、洞順時針，重疊的物件才不會被當成洞 */
      const nx = (v[1][1] - v[0][1]) * (v[2][2] - v[0][2]) - (v[1][2] - v[0][2]) * (v[2][1] - v[0][1]);
      const ny = (v[1][2] - v[0][2]) * (v[2][0] - v[0][0]) - (v[1][0] - v[0][0]) * (v[2][2] - v[0][2]);
      const dx = e[1].P[0] - e[0].P[0], dy = e[1].P[1] - e[0].P[1];
      if (nx * dy - ny * dx < 0) e.reverse();
      segs.push({ tri: i, e });
    }
  }
  return segs;
}

/* 線段首尾相接成封閉輪廓；接不起來的缺口就近補上 */
function chainLoops(segs) {
  const key = p => Math.round(p[0] * 500) + "," + Math.round(p[1] * 500);
  const ends = new Map();
  segs.forEach((s, i) => { for (let e = 0; e < 2; e++) { const k = key(s.e[e].P); if (!ends.has(k)) ends.set(k, []); ends.get(k).push({ i, e }); } });
  const used = new Uint8Array(segs.length), loops = [], open = [];
  for (let i = 0; i < segs.length; i++) {
    if (used[i]) continue; used[i] = 1;
    const pts = [segs[i].e[0].P, segs[i].e[1].P];
    const grow = fwd => {
      for (;;) {
        const tip = fwd ? pts[pts.length - 1] : pts[0];
        const cs = (ends.get(key(tip)) || []).filter(c => !used[c.i]);
        const c = cs.find(c => c.e === (fwd ? 0 : 1)) || cs[0];
        if (!c) break; used[c.i] = 1;
        const o = segs[c.i].e[1 - c.e].P; if (fwd) pts.push(o); else pts.unshift(o);
      }
    };
    grow(true);
    if (pts.length > 3 && key(pts[0]) === key(pts[pts.length - 1])) { pts.pop(); loops.push(pts); }
    else { grow(false); open.push(pts); }
  }
  let repaired = 0;
  while (open.length) {
    let a = open.pop();
    for (let guard = 0; guard < 500; guard++) {
      const tip = a[a.length - 1]; let best = -1, bd = GAP, rev = false;
      open.forEach((b, j) => { const d0 = dist(tip, b[0]), d1 = dist(tip, b[b.length - 1]); if (d0 < bd) { bd = d0; best = j; rev = false; } if (d1 < bd) { bd = d1; best = j; rev = true; } });
      if (best < 0 || dist(tip, a[0]) <= bd) break;
      const b = open.splice(best, 1)[0]; a = a.concat(rev ? b.slice().reverse() : b);
    }
    if (a.length >= 3 && dist(a[0], a[a.length - 1]) < GAP * 3) { loops.push(a); repaired++; }
  }
  return { loops, repaired };
}

/* ---------- 多邊形運算（Clipper，整數座標） ---------- */
const toPath = pts => pts.map(p => ({ X: Math.round(p[0] * SC), Y: Math.round(p[1] * SC) }));
const fromPath = p => p.map(q => [q.X / SC, q.Y / SC]);
function region(loops) {      // 輪廓 → 實心區域（依方向：逆時針是實心、順時針是洞，重疊的地方合併）
  let p = CL.Clipper.SimplifyPolygons(loops.map(toPath), CL.PolyFillType.pftNonZero);
  p = CL.Clipper.CleanPolygons(p, 0.01 * SC);
  return p.filter(q => q.length >= 3);
}
function offset(paths, d) {
  if (!paths.length) return [];
  const co = new CL.ClipperOffset(2, 0.02 * SC), out = new CL.Paths();
  co.AddPaths(paths, CL.JoinType.jtRound, CL.EndType.etClosedPolygon);
  co.Execute(out, d * SC);
  return out;
}
function op(type, a, b) {
  if (!a.length && type !== CL.ClipType.ctUnion) return [];
  const c = new CL.Clipper(), out = new CL.Paths();
  if (a.length) c.AddPaths(a, CL.PolyType.ptSubject, true);
  if (b && b.length) c.AddPaths(b, CL.PolyType.ptClip, true);
  c.Execute(type, out, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero);
  return out;
}
const union = (a, b) => op(CL.ClipType.ctUnion, a, b || []);
const diff = (a, b) => b && b.length ? op(CL.ClipType.ctDifference, a, b) : a;
const inter = (a, b) => b && b.length ? op(CL.ClipType.ctIntersection, a, b) : [];
const tidy = p => CL.Clipper.CleanPolygons(p, 0.05 * SC).filter(q => q.length >= 3 && Math.abs(CL.Clipper.Area(q)) > 0.05 * SC * SC);
const dropTiny = (p, a) => { const keep = p.filter(q => CL.Clipper.Area(q) > a * SC * SC); return keep.length ? p.filter(q => CL.Clipper.Area(q) > a * SC * SC || CL.Clipper.Area(q) < 0) : []; };
const opening = (p, r) => offset(offset(p, -r), r);

function hatch(reg, angleDeg, s) {
  const th = angleDeg * Math.PI / 180, dx = Math.cos(th), dy = Math.sin(th), nx = -dy, ny = dx;
  let n0 = 1e18, n1 = -1e18, d0 = 1e18, d1 = -1e18;
  for (const p of reg) for (const q of p) { const x = q.X / SC, y = q.Y / SC, n = x * nx + y * ny, d = x * dx + y * dy; n0 = Math.min(n0, n); n1 = Math.max(n1, n); d0 = Math.min(d0, d); d1 = Math.max(d1, d); }
  if (n0 > n1) return [];
  const lines = [];
  for (let c = Math.ceil(n0 / s) * s; c <= n1; c += s)
    lines.push(toPath([[dx * (d0 - 1) + nx * c, dy * (d0 - 1) + ny * c], [dx * (d1 + 1) + nx * c, dy * (d1 + 1) + ny * c]]));
  if (!lines.length) return [];
  const c = new CL.Clipper(), tree = new CL.PolyTree();
  c.AddPaths(lines, CL.PolyType.ptSubject, false);
  c.AddPaths(reg, CL.PolyType.ptClip, true);
  c.Execute(CL.ClipType.ctIntersection, tree, CL.PolyFillType.pftNonZero, CL.PolyFillType.pftNonZero);
  return CL.Clipper.OpenPathsFromPolyTree(tree).map(fromPath).filter(p => p.length >= 2 && dist(p[0], p[p.length - 1]) > 0.05);
}

/* ---------- 懸空：這一層比下一層多伸出去超過一個層高（45°）的部分 ---------- */
function overhangs(R, h) {
  const O = [[]];
  for (let k = 1; k < R.length; k++) O.push(R[k].length ? dropTiny(tidy(opening(diff(R[k], offset(R[k - 1], h)), 0.3)), 1.5) : []);
  return O;
}

/* 一般支撐：懸空區域往正下方一路長，碰到模型就停（和模型留 0.4 mm 間隙，頂端空一層好拆） */
function supportNormal(R, O) {
  const n = R.length, S = new Array(n).fill(null).map(() => []);
  let cur = [];
  for (let j = n - 3; j >= 0; j--) {
    cur = tidy(diff(union(cur, O[j + 2]), offset(R[j], 0.4)));
    S[j] = cur;
  }
  return S;
}

/* 樹狀支撐（簡化版）：從懸空處撒下樹枝尖端，往下時彼此靠攏、合併變粗，碰到模型或平台就停 */
function supportTree(R, O, h) {
  const n = R.length, S = new Array(n).fill(null).map(() => []), step = h * 0.8, GRID = 3;
  let nodes = [];
  const circle = (x, y, r) => { const p = []; for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; p.push({ X: Math.round((x + r * Math.cos(a)) * SC), Y: Math.round((y + r * Math.sin(a)) * SC) }); } return p; };
  for (let j = n - 3; j >= 0; j--) {
    /* 新的尖端 */
    const ov = O[j + 2];
    if (ov.length) {
      let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
      for (const p of ov) for (const q of p) { x0 = Math.min(x0, q.X); x1 = Math.max(x1, q.X); y0 = Math.min(y0, q.Y); y1 = Math.max(y1, q.Y); }
      const tips = [];
      for (let x = Math.ceil(x0 / SC / GRID) * GRID; x <= x1 / SC; x += GRID)
        for (let y = Math.ceil(y0 / SC / GRID) * GRID; y <= y1 / SC; y += GRID) {
          const pt = { X: Math.round(x * SC), Y: Math.round(y * SC) };
          let inside = 0; for (const p of ov) inside += CL.Clipper.PointInPolygon(pt, p) !== 0 ? (CL.Clipper.Orientation(p) ? 1 : -1) : 0;
          if (inside > 0) tips.push([x, y]);
        }
      if (!tips.length) for (const p of ov) if (CL.Clipper.Orientation(p)) { let sx = 0, sy = 0; for (const q of p) { sx += q.X; sy += q.Y; } const c = { X: Math.round(sx / p.length), Y: Math.round(sy / p.length) }; const q = CL.Clipper.PointInPolygon(c, p) ? c : p[0]; tips.push([q.X / SC, q.Y / SC]); }
      for (const t of tips) nodes.push({ x: t[0], y: t[1], w: 1, age: 0 });
    }
    if (!nodes.length) continue;
    /* 往鄰近的樹枝靠攏 */
    const moved = nodes.map(a => {
      let sx = 0, sy = 0, sw = 0;
      for (const b of nodes) { const d = Math.hypot(a.x - b.x, a.y - b.y); if (d < 18) { const w = b.w / (1 + d); sx += b.x * w; sy += b.y * w; sw += w; } }
      let dx = sx / sw - a.x, dy = sy / sw - a.y; const L = Math.hypot(dx, dy);
      if (L > step) { dx *= step / L; dy *= step / L; }
      return { x: a.x + dx, y: a.y + dy, w: a.w, age: a.age + 1 };
    });
    /* 靠得夠近就合併 */
    const rad = a => Math.min(6, 0.5 + 0.45 * Math.sqrt(a.w) + a.age * 0.004);
    nodes = [];
    for (const a of moved) {
      const b = nodes.find(b => Math.hypot(a.x - b.x, a.y - b.y) < Math.max(0.6, (rad(a) + rad(b)) * 0.45));
      if (b) { const W = a.w + b.w; b.x = (a.x * a.w + b.x * b.w) / W; b.y = (a.y * a.w + b.y * b.w) / W; b.w = W; b.age = Math.max(a.age, b.age); }
      else nodes.push(a);
    }
    /* 正下方是模型：樹枝落在模型上，停止 */
    const model = R[j];
    if (model.length) nodes = nodes.filter(a => {
      const pt = { X: Math.round(a.x * SC), Y: Math.round(a.y * SC) };
      let inside = 0; for (const p of model) if (CL.Clipper.PointInPolygon(pt, p) !== 0) inside += CL.Clipper.Orientation(p) ? 1 : -1;
      return inside <= 0;
    });
    if (nodes.length) S[j] = tidy(diff(union(nodes.map(a => circle(a.x, a.y, rad(a)))), offset(model, 0.4)));
  }
  return S;
}

/* 頂底實心層：這一層上面（或下面）幾層不是模型的地方，要全部填滿 */
function skinOf(R, k, top, bottom) {
  const me = R[k]; if (!me.length) return [];
  let cover = me;
  for (let i = 1; i <= top && cover.length; i++) cover = k + i < R.length ? inter(cover, R[k + i]) : [];
  let skin = diff(me, cover);
  let under = me;
  for (let i = 1; i <= bottom && under.length; i++) under = k - i >= 0 ? inter(under, R[k - i]) : [];
  return union(skin, diff(me, under));
}

/* 一層的路徑規劃
   o = {walls 外牆圈數, w 線寬, density 0–1, pattern lines|grid|concentric, layer 第幾層, h 層高,
        skin 頂底實心區域, support 支撐區域, tree 樹狀支撐 true/false} */
function plan(base, o) {
  const items = [], w = o.w;
  for (let i = 0; i < o.walls; i++)
    for (const p of offset(base, -(w / 2 + i * w))) if (p.length >= 3) items.push({ type: i ? "inner" : "outer", pts: fromPath(p), closed: true });
  const inner = offset(base, -(o.walls * w + w * 0.25));
  const skinR = o.skin && o.skin.length && inner.length ? inter(inner, o.skin) : [];
  const sparse = skinR.length ? diff(inner, offset(skinR, w * 0.5)) : inner;
  for (const p of hatch(skinR, o.layer % 2 ? 135 : 45, w)) items.push({ type: "skin", pts: p, closed: false });
  if (o.density > 0 && sparse.length) {
    const s = w / o.density;
    if (o.pattern === "concentric") {
      for (let j = 0; j < 400; j++) {
        const r = offset(sparse, -(w * 0.25 + j * s)); if (!r.length) break;
        for (const p of r) if (p.length >= 3) items.push({ type: "infill", pts: fromPath(p), closed: true });
      }
    } else {
      const angs = o.pattern === "grid" ? [45, 135] : [o.layer % 2 ? 135 : 45], sp = o.pattern === "grid" ? 2 * s : s;
      for (const a of angs) for (const p of hatch(sparse, a, sp)) items.push({ type: "infill", pts: p, closed: false });
    }
  }
  if (o.support && o.support.length) {
    if (o.tree) { for (const p of offset(o.support, -w / 2)) if (p.length >= 3) items.push({ type: "support", pts: fromPath(p), closed: true }); }
    else for (const p of hatch(o.support, 0, 2.5)) items.push({ type: "support", pts: p, closed: false });
  }
  /* 排順序：外牆 → 內牆 → 頂底 → 填充 → 支撐，每一類都挑離噴頭最近的下一條 */
  const moves = []; let pos = null, ext = 0, travel = 0, sup = 0;
  const go = (t, a, b) => { const len = dist(a, b); if (len < 1e-6) return; moves.push({ t, a, b, len }); if (t === "travel") travel += len; else { ext += len; if (t === "support") sup += len; } };
  for (const type of ["outer", "inner", "skin", "infill", "support"]) {
    const pool = items.filter(it => it.type === type);
    while (pool.length) {
      let bi = 0, bj = 0, bd = 1e18;
      if (pos) pool.forEach((it, i) => {
        if (it.closed) it.pts.forEach((p, j) => { const d = dist(pos, p); if (d < bd) { bd = d; bi = i; bj = j; } });
        else { const d0 = dist(pos, it.pts[0]), d1 = dist(pos, it.pts[it.pts.length - 1]); if (d0 < bd) { bd = d0; bi = i; bj = 0; } if (d1 < bd) { bd = d1; bi = i; bj = 1; } }
      });
      const it = pool.splice(bi, 1)[0]; let pts;
      if (it.closed) { pts = it.pts.slice(bj).concat(it.pts.slice(0, bj)); pts.push(pts[0]); }
      else pts = bj ? it.pts.slice().reverse() : it.pts;
      if (pos) go("travel", pos, pts[0]);
      for (let i = 1; i < pts.length; i++) go(type, pts[i - 1], pts[i]);
      pos = pts[pts.length - 1];
    }
  }
  let acc = 0; for (const m of moves) { m.t0 = acc; acc += m.len / (m.t === "travel" ? TRAVEL : SPEED); m.t1 = acc; }
  const area = Math.PI * FIL * FIL / 4;
  return { moves, ext, sup, travel, time: acc, grams: ext * w * o.h * PLA / 1000, ePerMm: w * o.h / area, filArea: area, outline: base.map(fromPath) };
}

/* 點 (x, y) 在不在區域裡（逆時針算 +1、洞算 −1） */
function inside(reg, x, y) {
  const pt = { X: Math.round(x * SC), Y: Math.round(y * SC) }; let n = 0;
  for (const p of reg) if (CL.Clipper.PointInPolygon(pt, p) !== 0) n += CL.Clipper.Orientation(p) ? 1 : -1;
  return n > 0;
}

const api = { inside, sliceAt, chainLoops, region, overhangs, supportNormal, supportTree, skinOf, plan, fromPath, SPEED, TRAVEL, FIL };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.SlicerCore = api;
})(typeof self !== "undefined" ? self : this);
