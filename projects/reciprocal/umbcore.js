// ===== 互鎖傘：一根柱子＋喇叭形傘面（互鎖塊）＋邊箍 =====
// 攤平座標：x = 角度（一整圈 = W）、y = 沿傘面母線的弧長、z = 殼的法向；彎曲後 Y 向上
// 受力想法：把傘面切成一瓣一瓣（像橘子瓣），每一瓣是一根從邊箍斜撐到柱頭的壓桿；邊箍受拉，把每一瓣往內推。
// 需要 panelcore.js（PC）與 manifold（W）
const UC = {};
UC.derive = function (P) {
  const r0 = P.r0, R = Math.max(P.R, r0 + 15), h = P.h, p = P.flare, k = P.rim, n = 400, rs = [], ys = [], ss = [0];
  const Yf = r => { const u = (r - r0) / (R - r0); return P.stemH + h * ((1 - k) * (1 - Math.pow(Math.max(0, 1 - u), p)) + k * u); };
  for (let q = 0; q <= n; q++) { const r = r0 + (R - r0) * q / n; rs.push(r); ys.push(Yf(r)); if (q) ss.push(ss[q - 1] + Math.hypot(rs[q] - rs[q - 1], ys[q] - ys[q - 1])); }
  const Hs = ss[n];
  // 母線上弧長 s 的點、切線（往外）、法線（朝上側）；超出兩端沿切線直線延伸
  const at = s => {
    let q = 0; const sc = Math.max(0, Math.min(Hs, s)); let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] <= sc) lo = m; else hi = m; } q = lo;
    const f = (sc - ss[q]) / (ss[q + 1] - ss[q]), q0 = Math.max(0, Math.min(n - 2, s <= 0 ? 0 : s >= Hs ? n - 2 : q)), L = Math.hypot(rs[q0 + 2] - rs[q0], ys[q0 + 2] - ys[q0]);
    const tr = (rs[q0 + 2] - rs[q0]) / L, ty = (ys[q0 + 2] - ys[q0]) / L, ex = s - sc;
    return { r: rs[q] + f * (rs[q + 1] - rs[q]) + ex * tr, y: ys[q] + f * (ys[q + 1] - ys[q]) + ex * ty, tr, ty };
  };
  const Rref = (r0 + R) / 2, W = 2 * Math.PI * Rref, N = P.N - P.N % 2, M = P.M, rmid = []; for (let j = 0; j < M; j++) rmid.push(at((j + 0.5) * Hs / M).r);
  const rcol = Math.max(3, r0 - 2.5);
  return { r0, R, Hs, at, Rref, W, N, M, rmid, rcol, Yf, fwi: 6, fwo: P.hoop, ss, rs, ys };
};
UC.build = function (W, P, tri) {
  const D = UC.derive(P), M = W.Manifold, t = P.t, ta = Math.tan(P.alpha * Math.PI / 180), K = 12, rl = P.refine || 1.5;
  const Q = { W: D.W, H: D.Hs, N: D.N, M: D.M, t, alpha: P.alpha, bulge: 0, gap: P.gap, pattern: 'checker', edgeType: 'straight', seed: 1, randomTilt: false, flips: [], hole: 'none', frame: 0 };
  const E = PC.edges(Q); E.h.forEach(col => { col[Q.M].t = 0; });   // 貼邊箍的那一面不做斜面：邊箍才能從上面套下去
  let sgn = 1;
  const bend = v => { const th = sgn * 2 * Math.PI * v[0] / D.W, m = D.at(v[1] + D.Hs / 2), r = m.r - v[2] * m.ty, y = m.y + v[2] * m.tr; v[0] = r * Math.cos(th); v[1] = y; v[2] = r * Math.sin(th); };
  const warp = m => m.refineToLength(rl).warp(bend);
  { const probe = M.cube([4, 4, 4], true).warp(bend); if (probe.volume() < 0) sgn = -1; }
  // 每一圈的左右側面：間隙與斜面依該圈半徑換算回攤平座標
  const ringQ = (j, gap) => ({ ...Q, gap: gap === undefined ? P.gap : gap, gapX: (gap === undefined ? P.gap : gap) * D.Rref / D.rmid[j], taX: ta * D.Rref / D.rmid[j] });
  const flat = (i, j, gap, hole) => { const G = ringQ(j, gap), z = t / 2, w = Q.W / Q.N, hh = Q.H / Q.M; return PC.toManifold(W, PC.loftMesh(PC.outline(G, E, i, j, -z, K), PC.outline(G, E, i, j, z, K), -z, z, hole || 0, -Q.W / 2 + (i + 0.5) * w, -Q.H / 2 + (j + 0.5) * hh, tri)); };
  const w = Q.W / Q.N, hh = Q.H / Q.M, holeR = j => P.perf > 0 ? Math.max(0, Math.min(P.perf * Math.min(w, hh * D.Rref / D.rmid[j]) / 2, Math.min(w, hh) / 2 - t / 2 * ta * D.Rref / D.rmid[j] - 2.2)) : 0;
  const blocks = [];
  for (let j = 0; j < Q.M; j++) for (let i = 0; i < Q.N; i++) { const L = PC.lock(Q, E, i, j); blocks.push({ i, j, lock: L, sig: 'R' + (j + 1) + ((i + j) % 2 ? 'b' : 'a'), solid: warp(flat(i, j, undefined, holeR(j))) }); }
  const hp = []; for (let j = 0; j < Q.M; j++) for (let i = 0; i < Q.N; i++) hp.push(flat(i, j, -Math.max(P.gap, 0.02)));
  const hole = M.union(hp.map(b => warp(b.scale([1, 1, (t + 1) / t]))));   // 先彎再聯集：一整圈在攤平座標會自己疊到自己
  // 一整圈的環（攤平的長條彎成圈；分兩半重疊一點再聯集，避免接縫）
  const ring = (y0, y1, z0, z1) => M.union([-1, 1].map(sd => warp(M.cube([D.W / 2 + 2, y1 - y0, z1 - z0], false).translate([sd < 0 ? -D.W / 2 - 1 : -1, y0, z0]))));
  const biggest = m => m.decompose().reduce((a, b) => (b.volume() > a.volume() ? b : a));
  const cylY = (r, y0, y1, seg) => M.cylinder(y1 - y0, r, r, seg || 64, false).rotate([-90, 0, 0]).translate([0, y0, 0]);
  const a = t / 2 * ta, m0 = D.at(0);
  // A：底盤＋柱子＋柱頭（接住最內圈的塊）
  const collar = ring(-D.Hs / 2 - D.fwi, -D.Hs / 2 + a + P.gap + 0.6, -t / 2, t / 2);
  const A = biggest(M.union([cylY(P.baseR, -P.plate, 0, 96), cylY(D.rcol, 0, m0.y - D.fwi * m0.ty * 0.5), collar]).subtract(hole));
  // B：邊箍（受拉），從上面套在最外圈的塊外面
  const B = biggest(ring(D.Hs / 2 - P.gap - 0.6, D.Hs / 2 + D.fwo, -t / 2, t / 2).subtract(hole));
  // C：胎架（兩半），組裝時撐住塊，完成後往兩側抽出
  const cz1 = -t / 2 - 0.4, cz0 = cz1 - 2.4, yu = m0.y + cz0 * m0.tr;
  const cen = M.union([ring(-D.Hs / 2 + 1.5, D.Hs / 2 - 1, cz0, cz1), cylY(D.r0 + t + 1, 0.2, yu + 1.5).subtract(cylY(D.at(-D.fwi).r + t / 2 * m0.ty + 0.6, -1, yu + 3))]).subtract(M.union([hole, A]));
  const big = 400, C = [1, -1].map(sd => biggest(cen.intersect(M.cube([big, big, big], true).translate([sd * (big / 2 + 0.2), big / 2 - 10, 0]))));
  return { D, Q, E, blocks, A, B, C };
};
// 簡化的推力線檢查（橘子瓣模型）：每一瓣只靠沿母線的壓力傳力，環向拉力全部由邊箍負擔。
// 單位：每弧度。V(r) = 這個半徑以外的重量；水平推力 H 沿整瓣不變；推力線斜率 dy/dr = V / H。
UC.thrust = function (P, D, m) {
  const n = 160, pts = [], t = P.t; let V = D.fwo * t * (D.R + D.fwo / 2);   // 邊箍的重量（體積／弧度）
  const rr = [], lo = [], hi = [], G = [0]; let prev = null;
  for (let q = 0; q <= n; q++) { const s = D.Hs * (1 - q / n), a = D.at(s), c = Math.max(0.2, a.tr); rr.push(a.r); lo.push(a.y - (t / 2 - m) / c); hi.push(a.y + (t / 2 - m) / c);
    if (prev) { const ds = prev.s - s, dr = prev.r - a.r; V += t * (prev.r + a.r) / 2 * ds * (1 - (P.perf > 0 ? 0.25 * P.perf * P.perf : 0)); G.push(G[q - 1] + (prev.V + V) / 2 * dr); } prev = { s, r: a.r, V }; }
  const Wt = V; let best = null;
  // y(r) = yrim − G/H：從推力最小（線最陡）往大的找
  for (let e = 0; e <= 400 && !best; e++) { const kk = 200 / (G[n] || 1) * Math.pow(0.97, e); let aa = -1e9, bb = 1e9; for (let q = 0; q <= n; q++) { aa = Math.max(aa, lo[q] + kk * G[q]); bb = Math.min(bb, hi[q] + kk * G[q]); } if (aa <= bb) best = { kk, y0: (aa + bb) / 2 }; }
  for (let q = 0; q <= n; q++) pts.push([rr[q], best ? best.y0 - best.kk * G[q] : (lo[q] + hi[q]) / 2]);
  // 整圈重量 = 2π·Wt；邊箍拉力 = H（每弧度的水平推力）
  return { ok: !!best, pts, weight: 2 * Math.PI * Wt, tension: best ? 1 / best.kk : 0, ratio: best ? (1 / best.kk) / (2 * Math.PI * Wt) : 0 };
};
// ---------- 花瓣殼：整片列印的薄殼，傘緣不規則、可以一邊長一邊短 ----------
// P.pr[k]、P.ph[k]：第 k 個方向（共 K 個，等角）傘緣離柱心的距離與離柱頂的高度；中間用週期性的平滑曲線補
UC.periodic = function (a) {
  const K = a.length; return ph => { const x = ((ph / (2 * Math.PI) % 1) + 1) % 1 * K, i = Math.floor(x) % K, f = x - Math.floor(x), p0 = a[(i + K - 1) % K], p1 = a[i], p2 = a[(i + 1) % K], p3 = a[(i + 2) % K];
    return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
};
UC.petalSurf = function (P) {
  const Rf = UC.periodic(P.pr), Hf = UC.periodic(P.ph), r0 = P.r0, p = P.flare, k = P.rim;
  const f = u => (1 - k) * (1 - Math.pow(Math.max(0, 1 - u), p)) + k * u;
  const at = (ph, u) => { const R = Math.max(r0 + 8, Rf(ph)), r = r0 + (R - r0) * u; return [r * Math.cos(ph), P.stemH + Hf(ph) * f(u), r * Math.sin(ph)]; };
  const nrm = (ph, u) => { const e = 1e-3, a = at(ph, Math.min(1, u + e)), b = at(ph, Math.max(0, u - e)), c = at(ph + e, u), d = at(ph - e, u), du = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dp = [c[0] - d[0], c[1] - d[1], c[2] - d[2]];
    let n = [du[1] * dp[2] - du[2] * dp[1], du[2] * dp[0] - du[0] * dp[2], du[0] * dp[1] - du[1] * dp[0]]; const L = Math.hypot(...n) || 1; n = n.map(v => v / L); return n[1] < 0 ? n.map(v => -v) : n; };
  return { at, nrm, Rf, Hf };
};
UC.centroid = function (man) {
  const g = man.getMesh(), np = g.numProp, V = g.vertProperties, T = g.triVerts; let vol = 0, cx = 0, cy = 0, cz = 0;
  for (let q = 0; q < T.length; q += 3) { const a = T[q] * np, b = T[q + 1] * np, c = T[q + 2] * np, v = (V[a] * (V[b + 1] * V[c + 2] - V[b + 2] * V[c + 1]) - V[a + 1] * (V[b] * V[c + 2] - V[b + 2] * V[c]) + V[a + 2] * (V[b] * V[c + 1] - V[b + 1] * V[c])) / 6;
    vol += v; cx += v * (V[a] + V[b] + V[c]) / 4; cy += v * (V[a + 1] + V[b + 1] + V[c + 1]) / 4; cz += v * (V[a + 2] + V[b + 2] + V[c + 2]) / 4; }
  return { vol, c: [cx / vol, cy / vol, cz / vol] };
};
UC.buildPetal = function (W, P) {
  const M = W.Manifold, G = UC.petalSurf(P), t = P.pt, nphi = 120, nu = 44, V = [], T = [], id = (i, j, top) => ((((i % nphi) + nphi) % nphi) * (nu + 1) + j) * 2 + (top ? 1 : 0);
  for (let i = 0; i < nphi; i++) for (let j = 0; j <= nu; j++) { const ph = 2 * Math.PI * i / nphi, u = j / nu, a = G.at(ph, u), n = G.nrm(ph, u); V.push(a[0] - n[0] * t, a[1] - n[1] * t, a[2] - n[2] * t, a[0], a[1], a[2]); }
  for (let i = 0; i < nphi; i++) {
    for (let j = 0; j < nu; j++) { T.push(id(i, j, 1), id(i, j + 1, 1), id(i + 1, j + 1, 1), id(i, j, 1), id(i + 1, j + 1, 1), id(i + 1, j, 1)); T.push(id(i, j, 0), id(i + 1, j + 1, 0), id(i, j + 1, 0), id(i, j, 0), id(i + 1, j, 0), id(i + 1, j + 1, 0)); }
    T.push(id(i, nu, 0), id(i + 1, nu, 0), id(i + 1, nu, 1), id(i, nu, 0), id(i + 1, nu, 1), id(i, nu, 1));   // 傘緣
    T.push(id(i + 1, 0, 0), id(i, 0, 0), id(i, 0, 1), id(i + 1, 0, 0), id(i, 0, 1), id(i + 1, 0, 1));         // 柱頭內緣
  }
  const mkm = tt => new M(new W.Mesh({ numProp: 3, vertProperties: new Float32Array(V), triVerts: new Uint32Array(tt) }));
  let shell = mkm(T); if (shell.volume() < 0) { const T2 = T.slice(); for (let q = 0; q < T2.length; q += 3) { const x = T2[q + 1]; T2[q + 1] = T2[q + 2]; T2[q + 2] = x; } shell = mkm(T2); }
  // 開孔：沿母線一圈一圈交錯排，越往傘緣孔越大；離柱頭與傘緣留邊
  const holes = [], cyl = (h, r) => M.cylinder(h, r, r, 10, true);
  if (P.h0 > 0 || P.h1 > 0) {
    let u = 0.16, ring = 0;
    while (u < 0.97) {
      const rh = P.h0 + (P.h1 - P.h0) * u, step = Math.max(2 * rh + P.hgap, 2.2); let per = 0, q = G.at(0, u), Lu = 0; { const a = G.at(0, Math.max(0, u - 0.01)), b = G.at(0, Math.min(1, u + 0.01)); Lu = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]) / 0.02; }
      for (let i = 1; i <= 90; i++) { const p2 = G.at(2 * Math.PI * i / 90, u); per += Math.hypot(p2[0] - q[0], p2[1] - q[1], p2[2] - q[2]); q = p2; }
      const cnt = Math.max(4, Math.floor(per / step));
      if (rh >= 0.5) for (let c = 0; c < cnt; c++) { const ph = 2 * Math.PI * (c + (ring % 2) * 0.5) / cnt, a = G.at(ph, u), Lr = (G.Rf(ph) - P.r0); if ((1 - u) * Math.hypot(Lr, G.Hf(ph)) < rh + 1.6) continue;
        const n = G.nrm(ph, u), be = Math.acos(Math.max(-1, Math.min(1, n[2]))) * 180 / Math.PI, az = Math.atan2(n[1], n[0]) * 180 / Math.PI;
        holes.push(cyl(t + 6, rh).rotate([0, be, az]).translate([a[0] - n[0] * t / 2, a[1] - n[1] * t / 2, a[2] - n[2] * t / 2])); }
      u += step * 0.87 / Math.max(Lu, 1); ring++;
    }
  }
  if (holes.length) shell = shell.subtract(M.union(holes));
  const cylY = (r, y0, y1, seg) => M.cylinder(y1 - y0, r, r, seg || 72, false).rotate([-90, 0, 0]).translate([0, y0, 0]);
  const rc = Math.max(3, P.r0 - 2.4), biggest = m => m.decompose().reduce((a, b) => (b.volume() > a.volume() ? b : a));
  // 傘面＋套筒（套在柱頂）；柱子＋底盤
  const canopy = biggest(M.union([shell, cylY(P.r0 + t + 0.8, P.stemH - 12, P.stemH + 0.8)]).subtract(cylY(rc + 0.15, P.stemH - 13, P.stemH + 60)));
  const column = M.union([cylY(P.baseR, -P.plate, 0, 96), cylY(rc, 0, P.stemH - 0.4)]);
  const cg = UC.centroid(M.union([canopy, column])), cc = UC.centroid(canopy);
  return { G, canopy, column, nholes: holes.length, rc, com: cg.c, vol: cg.vol, ccom: cc.c, cvol: cc.vol };
};
if (typeof module !== 'undefined') module.exports = UC;
