// ===== 拓樸互鎖殼（筒形拱）：在「攤平」座標建立互鎖塊，再彎到圓筒上 =====
// 攤平座標：x = 弧長 s、y = 長向 v、z = 徑向 ζ；彎曲後：X 跨向、Y 向上、Z 長向（= -v）
// 需要 panelcore.js（PC）與 manifold（W）
const SC = {};
SC.derive = function (P) {
  const S = P.span, h = Math.min(P.rise, S / 2 - 1), R = (S * S / 4 + h * h) / (2 * h), beta = Math.asin(Math.min(1, S / (2 * R)));
  const W = 2 * R * beta, fw = Math.min(P.frame, (Math.PI / 2 - beta) * R - 0.5), betaE = beta + fw / R;
  const c = (R - P.t / 2) * Math.cos(betaE) - P.footH;                 // 圓心在 Y = -c
  const a = P.t / 2 * Math.tan(P.alpha * Math.PI / 180), vc = P.length / 2 - (a + P.gap + 0.05);   // A／B 兩件的分界
  const xin = (R - P.t / 2) * Math.sin(beta) - 1.5, xo = (R + P.t / 2) * Math.sin(betaE) + 3, ytop = R * Math.cos(beta + 0.5 * fw / R) - c;
  return { R, beta, betaE, W, fw, c, a, vc, xin, xo, ytop, h };
};
SC.flatP = (P, D) => ({ W: D.W, H: P.length, N: P.N, M: P.M, t: P.t, alpha: P.alpha, bulge: 0, gap: P.gap, pattern: 'checker', edgeType: 'straight', seed: 1, randomTilt: false, flips: [], hole: 'none', frame: D.fw });
SC.bend = (D) => v => { const th = v[0] / D.R, r = D.R + v[2], y = v[1]; v[0] = r * Math.sin(th); v[1] = r * Math.cos(th) - D.c; v[2] = -y; };
SC.flatBlock = (W, Q, E, i, j, K, tri, gap) => { const z = Q.t / 2, G = gap === undefined ? Q : { ...Q, gap }; return PC.toManifold(W, PC.loftMesh(PC.outline(G, E, i, j, -z, K), PC.outline(G, E, i, j, z, K), -z, z, 0, 0, 0, tri)); };

// 全部實體：blocks[]（彎曲後）、A（底座＋拱腳＋固定端拱）、B（可拆端拱＝鎖）、C（胎架）
SC.build = function (W, P0, tri) {
  const dish = P0.form === 'dish' ? SC.dishSetup(P0) : null, P = dish ? dish.P : P0;
  const D = SC.derive(P); if (dish) Object.assign(D, { xo: dish.xclip, ytop: dish.ybox, px: dish.xclip - Math.max(3, P.frame / 2), py: Math.max(3.4, P.footH / 2 + 1.5), pr: Math.min(2, P.frame / 2 - 1.2), dish });
  const Q = SC.flatP(P, D), E = PC.edges(Q), K = 12,
    _ = E.v[0].forEach((e, j) => { e.t = 0; E.v[Q.N][j].t = 0; }),   // 貼拱腳的側面不做斜面：邊排的塊才能沿長向滑入
    bend = SC.bend(D), M = W.Manifold, rl = P.refine || 1.5;
  const warp = m => m.refineToLength(rl).warp(bend);
  const blocks = [];
  for (let j = 0; j < Q.M; j++) for (let i = 0; i < Q.N; i++) {
    const L = PC.lock(Q, E, i, j), code = L.sides.join(',');
    const rot = [L.sides[1], L.sides[0], L.sides[3], L.sides[2]].join(',');
    blocks.push({ i, j, lock: L, sig: code < rot ? code : rot, solid: warp(SC.flatBlock(W, Q, E, i, j, K, tri)) });
  }
  const hp = []; for (let j = 0; j < Q.M; j++) for (let i = 0; i < Q.N; i++) hp.push(SC.flatBlock(W, Q, E, i, j, K, tri, -Math.max(P.gap, 0.02)));
  const hole = warp(M.union(hp).scale([1, 1, (Q.t + 1) / Q.t]));
  const H = P.length, fw = D.fw, box = (x0, x1, y0, y1, z0, z1) => M.cube([x1 - x0, y1 - y0, z1 - z0], false).translate([x0, y0, z0]);
  const ringA = warp(M.cube([D.W + 2 * fw, D.vc + H / 2 + fw, Q.t], true).translate([0, (D.vc - H / 2 - fw) / 2, 0]));
  const ringB = warp(M.cube([D.W + 2 * fw, H / 2 + fw - D.vc, Q.t], true).translate([0, (D.vc + H / 2 + fw) / 2, 0]));
  const zA1 = H / 2 + fw, zc = -D.vc, zB0 = -(H / 2 + fw), pr = D.pr || Math.min(2, D.ytop / 2 - 1.2), px = D.px || (D.xin + D.xo) / 2, py = D.py || D.ytop / 2;
  const both = f => [f(1), f(-1)];
  const plate = box(-D.xo, D.xo, -P.plate, 0, zB0, zA1);
  const abut = both(s => box(Math.min(s * D.xin, s * D.xo), Math.max(s * D.xin, s * D.xo), 0, D.ytop, zc, zA1));
  const foot = both(s => box(Math.min(s * D.xin, s * D.xo), Math.max(s * D.xin, s * D.xo), 0.2, D.ytop, zB0, zc - 0.15));
  const pegs = both(s => M.cylinder(7, pr, pr, 24, false).translate([s * px, py, zc - 1]));
  const holes = both(s => M.cylinder(7.2, pr + 0.2, pr + 0.2, 24, false).translate([s * px, py, zc - 0.1]));
  const biggest = m => m.decompose().reduce((a, b) => (b.volume() > a.volume() ? b : a));
  let A = biggest(M.union([ringA, plate, ...abut]).subtract(M.union([hole, ...holes])));
  let B = biggest(M.union([M.union([ringB, ...foot]).subtract(hole), ...pegs]));
  if (dish) {
    // 中央凹：把厚筒形拱的上表面削成「四邊拱起、中央下凹」；拱腹仍是筒形，所以塊照樣沿長向滑入
    const under = SC.under(W, dish.top, dish.xclip + 2, H / 2 + fw + 2, -P.plate - 1, 1.5);
    blocks.forEach(b => { b.solid = biggest(b.solid.intersect(under)); b.sig = 'd' + b.i + ',' + b.j; });
    A = biggest(A.intersect(under)); B = biggest(B.intersect(under));
  }
  // 胎架：貼著拱腹的薄拱殼＋兩腳，可沿長向抽出
  const Rc = D.R - Q.t / 2 - 0.4, len = H / 2 - zc, xl = D.xin - 0.4, cyl = r => M.cylinder(len, r, r, 96, false).translate([0, -D.c, zc]);
  const legs = both(s => box(Math.min(s * xl, s * (xl - 2.4)), Math.max(s * xl, s * (xl - 2.4)), 0.2, D.c + Rc, zc, H / 2));
  const C = M.union([cyl(Rc).subtract(cyl(Rc - 2.4)), ...legs]).intersect(cyl(Rc)).intersect(box(-xl, xl, 0.2, 999, zc - 1, H / 2 + 1));
  return { D, Q, E, blocks, A, B, C };
};
// ---------- 四邊拱中央凹（上凹下拱）----------
// 跨距、拱高量在拱腹（下表面）。上表面：Y = Ycen + sag·[(1-u²)v² + (1-v²)u²]，u、v 是平面上 -1..1 的位置：
// 四條邊各是一道拱（邊中點比中央高 sag），四個角與中央同高。中央殼厚 = P.t。
SC.dishSetup = function (P0) {
  const S = P0.span, h = Math.min(P0.rise, S / 2 - 1), Ri = (S * S / 4 + h * h) / (2 * h), beta = Math.asin(Math.min(1, S / (2 * Ri))), L = P0.length, sag = P0.sag || 0, tc = P0.t;
  const cl = w => Math.max(-1, Math.min(1, w)), a = w => 1 - w * w;
  let T = 30, c = 0, Ycen = 0;
  for (let it = 0; it < 6; it++) {
    const R = Ri + T / 2, fw = Math.min(P0.frame, (Math.PI / 2 - beta) * R - 0.5), betaE = beta + fw / R;
    c = Ri * Math.cos(betaE) - P0.footH; Ycen = Ri - c + tc;
    let need = tc + 1;
    for (let k = 0; k <= 60; k++) { const u = k / 60, x = u * S / 2, y = Ycen + sag * Math.max(a(u), u * u) + c; if (Math.atan2(x, y) <= beta + 1e-6) need = Math.max(need, Math.hypot(x, y) - Ri); }
    // 沿 θ = β 的徑向面一路到上表面
    need = Math.max(need, (Ycen + sag + c) / Math.cos(beta) - Ri);
    T = need + 1;
  }
  const R = Ri + T / 2, top = (x, z) => { const u = cl(x / (S / 2)), v = cl(z / (L / 2)); return Ycen + sag * (a(u) * v * v + a(v) * u * u); };
  const xclip = (Ycen + sag + c) * Math.tan(beta) + P0.frame, zb = x => Math.sqrt(Ri * Ri - x * x) - c;
  return { P: { ...P0, t: T, span: 2 * R * Math.sin(beta), rise: R * (1 - Math.cos(beta)) }, Ri, beta, T, c, Ycen, sag, tc, top, zb, xclip, ybox: Ycen + sag + 2, S, L };
};
// 高度場實體：平面 [-X1,X1]×[-Z1,Z1]、底 Y0、頂 f(x,z)
SC.under = function (W, f, X1, Z1, Y0, step) {
  const nx = Math.ceil(2 * X1 / step), nz = Math.ceil(2 * Z1 / step), V = [], T = [], id = (i, k, top) => (k * (nx + 1) + i) * 2 + (top ? 1 : 0);
  for (let k = 0; k <= nz; k++) for (let i = 0; i <= nx; i++) { const x = -X1 + 2 * X1 * i / nx, z = -Z1 + 2 * Z1 * k / nz; V.push(x, Y0, z, x, f(x, z), z); }
  for (let k = 0; k < nz; k++) for (let i = 0; i < nx; i++) {
    T.push(id(i, k, 1), id(i, k + 1, 1), id(i + 1, k + 1, 1), id(i, k, 1), id(i + 1, k + 1, 1), id(i + 1, k, 1));
    T.push(id(i, k, 0), id(i + 1, k + 1, 0), id(i, k + 1, 0), id(i, k, 0), id(i + 1, k, 0), id(i + 1, k + 1, 0));
  }
  const wall = (a0, a1, b0, b1) => T.push(a0, b1, a1, a0, b0, b1);   // a＝底、b＝頂
  for (let i = 0; i < nx; i++) { wall(id(i, 0, 0), id(i + 1, 0, 0), id(i, 0, 1), id(i + 1, 0, 1)); wall(id(i + 1, nz, 0), id(i, nz, 0), id(i + 1, nz, 1), id(i, nz, 1)); }
  for (let k = 0; k < nz; k++) { wall(id(0, k + 1, 0), id(0, k, 0), id(0, k + 1, 1), id(0, k, 1)); wall(id(nx, k, 0), id(nx, k + 1, 0), id(nx, k, 1), id(nx, k + 1, 1)); }
  let m = new W.Manifold(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) }));
  if (m.volume() < 0) { for (let q = 0; q < T.length; q += 3) { const t = T[q + 1]; T[q + 1] = T[q + 2]; T[q + 2] = t; } m = new W.Manifold(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(T) })); }
  return m;
};
// 簡化的推力線檢查：把殼切成沿跨向的條帶，每一條當成一道拱，載重＝自重（正比於該處殼厚）。
// 找一條留在殼厚內（上下各留 m）的索線；找得到就站得住，並回傳所需的最小水平推力（以這一條自重的倍數表示）。
SC.thrust = function (d, m) {
  const n = 80, half = d.S / 2, dx = d.S / n, strips = []; let force = 0;   // force：單側總推力（mm³，乘密度即質量力）
  const vs = [-1, -0.75, -0.5, -0.25, 0, 0.25, 0.5, 0.75, 1];
  vs.forEach(v => {
    const z = v * d.L / 2, xs = [], lo = [], hi = [], q = [];
    for (let k = 0; k <= n; k++) { const x = -half + k * dx; xs.push(x); const b = d.zb(x), t = d.top(x, z); lo.push(b + m); hi.push(t - m); q.push(t - b); }
    // g'' = -q，g(±half) = 0
    const g = new Array(n + 1).fill(0); let sl = 0; const W0 = q.reduce((s2, w) => s2 + w * dx, 0);
    for (let k = 1; k <= n; k++) { sl -= (q[k - 1] + q[k]) / 2 * dx; g[k] = g[k - 1] + sl * dx; }
    const lin = g[n] / n; for (let k = 0; k <= n; k++) g[k] -= lin * k;
    let best = null;
    const G = Math.max(...g, 1e-9);   // 從最深的索線（推力最小）往淺的找
    for (let e = 0; e <= 300 && !best; e++) { const kk = 120 / G * Math.pow(0.965, e); let a = -1e9, b = 1e9; for (let k = 0; k <= n; k++) { a = Math.max(a, lo[k] - kk * g[k]); b = Math.min(b, hi[k] - kk * g[k]); } if (a <= b) best = { kk, z0: (a + b) / 2 }; }
    const st = { v, z, ok: !!best, pts: [] };
    if (best) { st.ratio = 1 / best.kk / W0; st.pts = xs.map((x, k) => [x, best.z0 + best.kk * g[k], z]); force += (1 / best.kk) * (d.L / (vs.length - 1)) * (Math.abs(v) === 1 ? 0.5 : 1); }
    else st.pts = xs.map((x, k) => [x, (lo[k] + hi[k]) / 2, z]);
    strips.push(st);
  });
  return { strips, ok: strips.every(s2 => s2.ok), ratio: Math.max(...strips.map(s2 => s2.ratio || 0)), force };
};
if (typeof module !== 'undefined') module.exports = SC;
