// ===== 互鎖傘：一根柱子＋喇叭形傘面（互鎖塊）＋邊箍 =====
// 攤平座標：x = 角度（一整圈 = W）、y = 沿傘面母線的弧長、z = 殼的法向；彎曲後 Y 向上
// 受力想法：把傘面切成一瓣一瓣（像橘子瓣），每一瓣是一根從邊箍斜撐到柱頭的壓桿；邊箍受拉，把每一瓣往內推。
// 需要 panelcore.js（PC）與 manifold（W）
const UC = {};
UC.per = function (a) {
  const K = a.length; return ph => { const x = ((ph / (2 * Math.PI) % 1) + 1) % 1 * K, i = Math.floor(x) % K, f = x - Math.floor(x), p0 = a[(i + K - 1) % K], p1 = a[i], p2 = a[(i + 1) % K], p3 = a[(i + 2) % K];
    return 0.5 * (2 * p1 + (p2 - p0) * f + (2 * p0 - 5 * p1 + 4 * p2 - p3) * f * f + (3 * p1 - p0 - 3 * p2 + p3) * f * f * f); };
};
// P.irr：傘緣不規則。P.lr[k]、P.lh[k] 是第 k 個方向傘緣離柱心的距離與離柱頂的高度（八個方向，中間平滑補）
UC.derive = function (P) {
  const irr = !!(P.irr && P.lr && P.lh), avg = a => a.reduce((x, y) => x + y, 0) / a.length;
  const r0 = P.r0, R = Math.max(irr ? avg(P.lr) : P.R, r0 + 15), h = irr ? avg(P.lh) : P.h, p = P.flare, k = P.rim, n = 400, rs = [], ys = [], ss = [0];
  const F = u => (1 - k) * (1 - Math.pow(Math.max(0, 1 - u), p)) + k * u;
  const Rf = irr ? (f => ph => Math.max(r0 + 15, f(ph)))(UC.per(P.lr)) : () => R, Hf = irr ? UC.per(P.lh) : () => h;
  for (let q = 0; q <= n; q++) { const r = r0 + (R - r0) * q / n; rs.push(r); ys.push(P.stemH + h * F(q / n)); if (q) ss.push(ss[q - 1] + Math.hypot(rs[q] - rs[q - 1], ys[q] - ys[q - 1])); }
  const Hs = ss[n];
  // 平均母線：弧長 s → 徑向比例 u（每個方向共用同一個 u，所以每一圈在各方向的比例位置相同）
  const uOf = s => { const sc = Math.max(0, Math.min(Hs, s)); let lo = 0, hi = n; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (ss[m] <= sc) lo = m; else hi = m; } return (lo + (sc - ss[lo]) / (ss[lo + 1] - ss[lo])) / n; };
  const base = (ph, sc) => { const u = uOf(sc), Rr = Rf(ph); return [r0 + (Rr - r0) * u, P.stemH + Hf(ph) * F(u)]; };
  // 方向 ph、弧長 s 的點：r、y、母線切線（tr, ty）、三維位置 p 與曲面法線 nv（朝上側）；超出兩端沿切線直線延伸
  const at2 = (ph, s) => {
    const sc = Math.max(0, Math.min(Hs, s)), e = 0.25, a = base(ph, Math.max(0, sc - e)), b = base(ph, Math.min(Hs, sc + e)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, tr = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L;
    const c = base(ph, sc), ex = s - sc, r = c[0] + ex * tr, y = c[1] + ex * ty, cs = Math.cos(ph), sn = Math.sin(ph);
    let nv = [-ty * cs, tr, -ty * sn];
    if (irr) { const de = 0.01, c1 = base(ph + de, sc), c0 = base(ph - de, sc), dp = [(c1[0] * Math.cos(ph + de) - c0[0] * Math.cos(ph - de)), c1[1] - c0[1], (c1[0] * Math.sin(ph + de) - c0[0] * Math.sin(ph - de))], ds = [tr * cs, ty, tr * sn];
      let nn = [ds[1] * dp[2] - ds[2] * dp[1], ds[2] * dp[0] - ds[0] * dp[2], ds[0] * dp[1] - ds[1] * dp[0]]; const Ln = Math.hypot(...nn) || 1; nn = nn.map(v => v / Ln); if (nn[0] * nv[0] + nn[1] * nv[1] + nn[2] * nv[2] < 0) nn = nn.map(v => -v); nv = nn; }
    return { r, y, tr, ty, p: [r * cs, y, r * sn], nv };
  };
  const at = s => at2(0, s);   // 對稱時用；不規則時只當代表值
  const atMean = s => { const sc = Math.max(0, Math.min(Hs, s)), u = uOf(sc), e = 0.25, f = q => { const uu = uOf(q); return [r0 + (R - r0) * uu, P.stemH + h * F(uu)]; }, a = f(Math.max(0, sc - e)), b = f(Math.min(Hs, sc + e)), L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, c = f(sc), tr = (b[0] - a[0]) / L, ty = (b[1] - a[1]) / L; return { r: c[0] + (s - sc) * tr, y: c[1] + (s - sc) * ty, tr, ty }; };
  const Rref = (r0 + R) / 2, W = 2 * Math.PI * Rref, N = P.N - P.N % 2, M = P.M, rmid = []; for (let j = 0; j < M; j++) rmid.push(atMean((j + 0.5) * Hs / M).r);
  const rcol = Math.max(3, r0 - 2.5);
  return { irr, r0, R, Hs, at: irr ? atMean : at, at2, Rf, Hf, Rref, W, N, M, rmid, rcol, fwi: 6, fwo: P.hoop };
};
UC.build = function (W, P, tri, tie) {
  const D = UC.derive(P), M = W.Manifold, t = P.t, ta = Math.tan(P.alpha * Math.PI / 180), K = 12, rl = P.refine || 1.5;
  const Q = { W: D.W, H: D.Hs, N: D.N, M: D.M, t, alpha: P.alpha, bulge: 0, gap: P.gap, pattern: 'checker', edgeType: 'straight', seed: 1, randomTilt: false, flips: [], hole: 'none', frame: 0 };
  const E = PC.edges(Q); E.h.forEach(col => { col[Q.M].t = 0; });   // 貼邊箍的那一面不做斜面：邊箍才能從上面套下去
  let sgn = 1;
  const bend = v => { const m = D.at2(sgn * 2 * Math.PI * v[0] / D.W, v[1] + D.Hs / 2), z = v[2]; v[0] = m.p[0] + z * m.nv[0]; v[1] = m.p[1] + z * m.nv[1]; v[2] = m.p[2] + z * m.nv[2]; };
  const warp = m => m.refineToLength(rl).warp(bend);
  { const probe = M.cube([4, 4, 4], true).warp(bend); if (probe.volume() < 0) sgn = -1; }
  // 每一圈的左右側面：間隙與斜面依該圈半徑換算回攤平座標
  const ringQ = (j, gap) => ({ ...Q, gap: gap === undefined ? P.gap : gap, gapX: (gap === undefined ? P.gap : gap) * D.Rref / D.rmid[j], taX: ta * D.Rref / D.rmid[j] });
  const flat = (i, j, gap, hole) => { const G = ringQ(j, gap), z = t / 2, w = Q.W / Q.N, hh = Q.H / Q.M; return PC.toManifold(W, PC.loftMesh(PC.outline(G, E, i, j, -z, K), PC.outline(G, E, i, j, z, K), -z, z, hole || 0, -Q.W / 2 + (i + 0.5) * w, -Q.H / 2 + (j + 0.5) * hh, tri)); };
  const w = Q.W / Q.N, hh = Q.H / Q.M, holeR = j => P.perf > 0 ? Math.max(0, Math.min(P.perf * Math.min(w, hh * D.Rref / D.rmid[j]) / 2, Math.min(w, hh) / 2 - t / 2 * ta * D.Rref / D.rmid[j] - 2.2)) : 0;
  const blocks = [];
  for (let j = 0; j < Q.M; j++) for (let i = 0; i < Q.N; i++) { const L = PC.lock(Q, E, i, j); blocks.push({ i, j, lock: L, phi: sgn * 2 * Math.PI * ((i + 0.5) / Q.N - 0.5), sig: D.irr ? 'R' + (j + 1) + '-' + (i + 1) : 'R' + (j + 1) + ((i + j) % 2 ? 'b' : 'a'), solid: warp(flat(i, j, undefined, holeR(j))) }); }
  const hp = []; for (let j = 0; j < Q.M; j++) for (let i = 0; i < Q.N; i++) hp.push(flat(i, j, -Math.max(P.gap, 0.02)));
  const hole = M.union(hp.map(b => warp(b.scale([1, 1, (t + 1) / t]))));   // 先彎再聯集：一整圈在攤平座標會自己疊到自己
  // 一整圈的環（攤平的長條彎成圈；分兩半重疊一點再聯集，避免接縫）
  const ring = (y0, y1, z0, z1) => M.union([-1, 1].map(sd => warp(M.cube([D.W / 2 + 2, y1 - y0, z1 - z0], false).translate([sd < 0 ? -D.W / 2 - 1 : -1, y0, z0]))));
  const biggest = m => m.decompose().reduce((a, b) => (b.volume() > a.volume() ? b : a));
  const cylY = (r, y0, y1, seg) => M.cylinder(y1 - y0, r, r, seg || 64, false).rotate([-90, 0, 0]).translate([0, y0, 0]);
  const a = t / 2 * ta, m0 = D.at(0);
  // A：底盤＋柱子＋柱頭（接住最內圈的塊）；有拉線時柱子往上延伸成桅杆，頂端一個穿線孔
  const collar = ring(-D.Hs / 2 - D.fwi, -D.Hs / 2 + a + P.gap + 0.6, -t / 2, t / 2);
  let Abody;
  if (P.fair) {
    // 柱頭順滑過渡：細柱往上像喇叭一樣張開，接到柱頭下緣時的半徑與斜率都跟傘面底面接上
    // 每個方向各自一條曲線（Hermite）：起點在細柱上、切線朝上；終點在該方向的傘面底面上、切線等於傘面母線。所以側面輪廓從柱子到傘緣沒有折點。
    const so = -D.fwi + 2.5, end = ph => { const e = D.at2(ph, so), c = Math.cos(ph), sn = Math.sin(ph); return { p: [e.p[0] - t / 2 * e.nv[0], e.p[1] - t / 2 * e.nv[1], e.p[2] - t / 2 * e.nv[2]], T: [e.tr * c, e.ty, e.tr * sn] }; };
    let rtop = 0, y0 = 1e9; for (let q = 0; q < 48; q++) { const e = end(2 * Math.PI * q / 48); rtop = Math.max(rtop, Math.hypot(e.p[0], e.p[2])); y0 = Math.min(y0, e.p[1]); }
    const sr = Math.max(3.5, Math.min(P.stemR || 6, rtop - 1)), fh = Math.min(y0 - 4, 2.2 * (rtop - sr) / Math.max(0.15, m0.tr / m0.ty)), yb = y0 - fh, circ = []; for (let q = 0; q < 96; q++) circ.push([Math.cos(2 * Math.PI * q / 96), Math.sin(2 * Math.PI * q / 96)]);
    let horn = M.extrude([circ], 1, 30).warp(v => { const ph = Math.atan2(-v[1], v[0]), u = v[2], e = end(ph), P0 = [sr * Math.cos(ph), yb, sr * Math.sin(ph)], L = Math.hypot(e.p[0] - P0[0], e.p[1] - P0[1], e.p[2] - P0[2]), u2 = u * u, u3 = u2 * u, h00 = 2 * u3 - 3 * u2 + 1, h10 = u3 - 2 * u2 + u, h01 = -2 * u3 + 3 * u2, h11 = u3 - u2, C = k => h00 * P0[k] + h10 * (k === 1 ? L : 0) + h01 * e.p[k] + h11 * L * e.T[k]; v[0] = C(0); v[1] = C(1); v[2] = C(2); });
    if (horn.volume() < 0) throw new Error('horn orientation');
    Abody = M.union([cylY(P.baseR, -P.plate, 0, 96), cylY(sr, 0, yb + 0.01, 96), horn, cylY(D.rcol, y0 - 0.5, m0.y - D.fwi * m0.ty * 0.5), collar]);
  } else Abody = M.union([cylY(P.baseR, -P.plate, 0, 96), cylY(D.rcol, 0, m0.y - D.fwi * m0.ty * 0.5), collar]);
  let mastY = 0;
  if (tie) { let top = 0; for (let q = 0; q < 48; q++) top = Math.max(top, D.at2(2 * Math.PI * q / 48, D.Hs).y); mastY = top + 16; Abody = M.union([Abody, P.fair ? M.union([M.cylinder(mastY - m0.y + D.fwi, Math.min(5.5, D.rcol - 1), 2.8, 48, false).rotate([-90, 0, 0]).translate([0, m0.y - D.fwi, 0]), M.sphere(2.8, 32).translate([0, mastY, 0])]) : cylY(3, m0.y - D.fwi, mastY + 3, 32)]).subtract(M.cylinder(12, 0.9, 0.9, 16, true).rotate([0, 90, 0]).rotate([0, -tie.phi * 180 / Math.PI, 0]).translate([0, mastY, 0])); }
  const A = biggest(Abody.subtract(hole));
  // B：邊箍（受拉），從上面套在最外圈的塊外面；有拉線時在拉線方向多一個穿線的耳
  let Bbody = ring(D.Hs / 2 - P.gap - 0.6, D.Hs / 2 + D.fwo, -t / 2, t / 2), ear = null;
  if (P.fair) { // 圓鼻斷面：貼著塊的那一面保持全厚，往外收成半橢圓，傘緣看起來是一道圓邊而不是一條直帶
    const ya = D.Hs / 2 - P.gap - 0.6, yc = D.Hs / 2 + 1.2, ye = D.Hs / 2 + D.fwo, pr = [[ya, -t / 2], [yc, -t / 2]], nq = 14; for (let q = 1; q < nq; q++) { const a = -Math.PI / 2 + Math.PI * q / nq; pr.push([yc + (ye - yc) * Math.cos(a), t / 2 * Math.sin(a)]); } pr.push([yc, t / 2], [ya, t / 2]);
    Bbody = M.union([-1, 1].map(sd => warp(M.extrude([pr], D.W / 2 + 2, 0).transform([0, 1, 0, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 0, 0, 1]).translate([sd < 0 ? -D.W / 2 - 1 : -1, 0, 0])))); }
  if (tie) { const e = D.at2(tie.phi, D.Hs + D.fwo), c = Math.cos(tie.phi), sn = Math.sin(tie.phi), deg = -tie.phi * 180 / Math.PI; ear = [e.p[0] + c * 2.5, e.p[1], e.p[2] + sn * 2.5];
    Bbody = M.union([Bbody, P.fair ? M.cylinder(5, 4, 4, 40, true).rotate([-90, 0, 0]).translate(ear) : M.cube([8, 5, 7], true).rotate([0, deg, 0]).translate(ear)]).subtract(M.cylinder(14, 0.9, 0.9, 16, true).rotate([0, deg, 0]).translate([ear[0] + c * 0.8, ear[1], ear[2] + sn * 0.8])); }
  const B = biggest(Bbody.subtract(hole));
  // C：胎架（兩半），組裝時撐住塊，完成後往兩側抽出
  const cz1 = -t / 2 - 0.4, cz0 = cz1 - 2.4, yu = m0.y + cz0 * m0.tr;
  const cen = M.union([ring(-D.Hs / 2 + 1.5, D.Hs / 2 - 1, cz0, cz1), cylY(D.r0 + t + 1, 0.2, yu + 1.5).subtract(cylY(D.at(-D.fwi).r + t / 2 * m0.ty + 0.6, -1, yu + 3))]).subtract(M.union([hole, A]));
  // 對稱時分兩半；不規則時分四片，各自沿自己的方向抽出（傘面各方向高低不同，半片橫著抽會卡到）
  const big = 400, C = D.irr ? [0, 1, 2, 3].map(q => biggest(cen.intersect(M.cube([big, big, big], false).translate([0.2, -10, 0.2]).rotate([0, 90 * q, 0])))) : [1, -1].map(sd => biggest(cen.intersect(M.cube([big, big, big], true).translate([sd * (big / 2 + 0.2), big / 2 - 10, 0]))));
  const Cdir = C.map(c => { const q = c.boundingBox(), x = (q.min[0] + q.max[0]) / 2, z = (q.min[2] + q.max[2]) / 2, L = Math.hypot(x, z) || 1; return [x / L, 0, z / L]; });
  return { D, Q, E, blocks, A, B, C, Cdir, tie: tie ? { ...tie, mastY, ear } : null };
};
// 簡化的推力線檢查（橘子瓣模型）：每一瓣只靠沿母線的壓力傳力，環向拉力全部由邊箍負擔。
// 單位：每弧度。V(r) = 這個半徑以外的重量；水平推力 H 沿整瓣不變；推力線斜率 dy/dr = V / H。
// 不規則時每個方向各算一次，得到每個方向「推力線留得在殼裡」的推力範圍 [Hmin, Hmax]；
// 邊箍是一個自由的環，各方向推它的力要互相抵消：在各自的範圍內找一組推力，使合力為零。找不到就是不平衡，差的那一份由拉線補。
UC.lune = function (P, D, ph, m) {
  const n = 120, t = P.t; let V = D.fwo * t * (D.at2(ph, D.Hs).r + D.fwo / 2);
  const rr = [], lo = [], hi = [], G = [0]; let prev = null;
  for (let q = 0; q <= n; q++) { const s = D.Hs * (1 - q / n), a = D.at2(ph, s), c = Math.max(0.2, a.tr); rr.push(a.r); lo.push(a.y - (t / 2 - m) / c); hi.push(a.y + (t / 2 - m) / c);
    if (prev) { const ds = Math.hypot(prev.r - a.r, prev.y - a.y), dr = prev.r - a.r; V += t * (prev.r + a.r) / 2 * ds * (1 - (P.perf > 0 ? 0.25 * P.perf * P.perf : 0)); G.push(G[q - 1] + (prev.V + V) / 2 * dr); } prev = { r: a.r, y: a.y, V }; }
  // y(r) = y0 − kk·G：可行的 kk（= 1/H）範圍
  const feas = kk => { let aa = -1e9, bb = 1e9; for (let q = 0; q <= n; q++) { aa = Math.max(aa, lo[q] + kk * G[q]); bb = Math.min(bb, hi[q] + kk * G[q]); } return aa <= bb ? (aa + bb) / 2 : null; };
  let kmax = null, kmin = null;
  for (let e = 0; e <= 420; e++) { const kk = 200 / (G[n] || 1) * Math.pow(0.97, e), ok = feas(kk) !== null; if (ok && kmax === null) kmax = kk; if (ok) kmin = kk; else if (kmax !== null) break; }
  const line = kk => { const y0 = feas(kk); return rr.map((r, q) => [r, y0 === null ? (lo[q] + hi[q]) / 2 : y0 - kk * G[q]]); };
  return { ok: kmax !== null, Hmin: kmax ? 1 / kmax : 0, Hmax: kmin ? 1 / kmin : 0, W: V, line, rr, lo, hi };
};
UC.thrust = function (P, D, m, useTie) {
  const nd = D.irr ? 32 : 1, L = []; for (let q = 0; q < nd; q++) L.push({ ph: 2 * Math.PI * q / nd, ...UC.lune(P, D, 2 * Math.PI * q / nd, m) });
  const ok = L.every(l => l.ok), dphi = 2 * Math.PI / nd, bad = L.filter(l => !l.ok).map(l => l.ph);
  let H = L.map(l => l.Hmin), res = [0, 0];
  if (ok && nd > 1) { for (let it = 0; it < 400; it++) { let fx = 0, fz = 0; L.forEach((l, q) => { fx += H[q] * Math.cos(l.ph); fz += H[q] * Math.sin(l.ph); }); res = [fx * dphi, fz * dphi]; if (Math.hypot(fx, fz) * dphi < 1e-6) break; L.forEach((l, q) => { H[q] = Math.max(l.Hmin, Math.min(l.Hmax, H[q] - 2 / nd * (fx * Math.cos(l.ph) + fz * Math.sin(l.ph)))); }); } }
  const weight = L.reduce((a, l) => a + l.W, 0) * dphi * (nd === 1 ? 1 : 1), tension = H.reduce((a, b) => a + b, 0) / nd;
  const resid = Math.hypot(res[0], res[1]), balanced = ok && (nd === 1 || resid < 0.02 * tension * 2 * Math.PI);
  // 拉線：綁在合力指向的那一邊（推得最兇的方向），把邊箍往柱頂拉回來
  const tiePhi = Math.atan2(res[1], res[0]);
  const lines = (nd === 1 ? [0] : [0, 8, 16, 24]).map(q => ({ ph: L[q].ph, ok: L[q].ok, pts: L[q].line(1 / Math.max(H[q], 1e-9)) }));
  return { ok, balanced: balanced || (ok && !!useTie), needTie: ok && !balanced, bad, weight: nd === 1 ? 2 * Math.PI * L[0].W : weight, tension, resid, tiePhi, lines, pts: lines[0].pts };
};
// ---------- 花瓣殼：整片列印的薄殼，傘緣不規則、可以一邊長一邊短 ----------
// P.pr[k]、P.ph[k]：第 k 個方向（共 K 個，等角）傘緣離柱心的距離與離柱頂的高度；中間用週期性的平滑曲線補
UC.periodic = UC.per; UC._periodicOld = function (a) {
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
