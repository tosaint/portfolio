/* ArduBot line-racer simulator core: track geometry, sensors, car physics and the on-board PD controller.
   No DOM and no three.js here, so the same file runs in the page and in Node for testing.
   Units: metres, seconds, radians. Plan view: x to the right, z downwards; heading th = 0 looks along +x,
   and a positive turn rate turns the car to its right. */
(function (root) {
'use strict';
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---- the car, measured from photographs (battery holder as the scale); see the page's "assumptions" section ---- */
const CAR = {
  mass: .18,            /* kg, with one 18650 cell */
  track: .128,          /* m between left and right wheel centres */
  wheelR: .0145,        /* m */
  inertia: .18 * .045 * .045,
  irR: .078,            /* front sensors sit on an arc of this radius around the drive centre */
  irDeg: [-14, -7, 0, 7, 14],   /* IR5 … IR1, left to right */
  sideF: .0385, sideL: .070,    /* IR-L / IR-R: forward and sideways offsets */
  nose: .082,
  vn: 3.0,              /* no-load speed at 4.0 V, m/s */
  Vn: 4.0,
  Fs: 2.2,              /* stall drive force of one side at 4.0 V, N */
  Froll: .03,           /* rolling loss of one side, N */
  mu: 1.0,              /* tyre grip */
  spot: .004            /* radius of the patch of floor one sensor sees, m */
};
const TAPE = .019, HALF = TAPE / 2, G = 9.81;
const IRX = CAR.irDeg.map(d => CAR.irR * Math.sin(d * Math.PI / 180));   /* sideways position of each front sensor */
const IRF = CAR.irDeg.map(d => CAR.irR * Math.cos(d * Math.PI / 180));
const MK_IN = .045, MK_OUT = .095;      /* a marker strip runs from 45 to 95 mm beside the line */

/* ---- track ---- */
function prepTrack(T) {
  if (T._ready) return T;
  const n = T.pts.length / 2, X = new Float64Array(n), Z = new Float64Array(n);
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
  for (let i = 0; i < n; i++) { X[i] = T.pts[2 * i] / 1000; Z[i] = T.pts[2 * i + 1] / 1000; x0 = Math.min(x0, X[i]); x1 = Math.max(x1, X[i]); z0 = Math.min(z0, Z[i]); z1 = Math.max(z1, Z[i]); }
  const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  for (let i = 0; i < n; i++) { X[i] -= cx; Z[i] -= cz; }
  T.n = n; T.X = X; T.Z = Z; T.L = T.len / 1000; T.ds = T.L / (T.closed ? n : n - 1);
  T.bw = (x1 - x0) + .6; T.bh = (z1 - z0) + .6;                      /* board: the course plus 30 cm all round */
  T.at = s => {                                                       /* point and heading at distance s along the line */
    let f = s / T.ds; if (T.closed) f = ((f % n) + n) % n; else f = clamp(f, 0, n - 1.001);
    const i = Math.floor(f), j = T.closed ? (i + 1) % n : Math.min(i + 1, n - 1), t = f - i;
    const dx = X[j] - X[i], dz = Z[j] - Z[i];
    return { x: X[i] + dx * t, z: Z[i] + dz * t, th: Math.atan2(dz, dx) };
  };
  /* curvature, 1/m, smoothed over about 10 cm */
  const K = new Float32Array(n), k = 3;
  for (let i = 0; i < n; i++) {
    const a = T.at((i - k) * T.ds), b = T.at((i + k) * T.ds); let d = b.th - a.th; while (d > Math.PI) d -= 2 * Math.PI; while (d < -Math.PI) d += 2 * Math.PI;
    K[i] = d / (2 * k * T.ds);
  }
  T.K = K;
  /* gates and where the car waits */
  if (T.closed) { T.sStart = 0; T.sGoal = T.L - 1; T.sCar = T.L - .2; T.lap = T.L - 1; }
  else { T.sStart = .3; T.sGoal = T.L - .3; T.sCar = .12; T.lap = T.L - .6; }
  /* tape: the line itself plus the marker strips, all as short segments in a grid */
  const segs = [];
  const m = T.closed ? n : n - 1;
  for (let i = 0; i < m; i++) { const j = (i + 1) % n; segs.push([X[i], Z[i], X[j], Z[j], 0]); }
  const strip = (s, side, kind) => { const p = T.at(s), rx = -Math.sin(p.th) * side, rz = Math.cos(p.th) * side;
    return { s, side, kind, x1: p.x + rx * MK_IN, z1: p.z + rz * MK_IN, x2: p.x + rx * MK_OUT, z2: p.z + rz * MK_OUT }; };
  const far = (M) => {                                                /* a strip must not touch another part of the course */
    for (const f of [0, .5, 1]) { const px = M.x1 + (M.x2 - M.x1) * f, pz = M.z1 + (M.z2 - M.z1) * f;
      for (let i = 0; i < n; i++) { let ds = Math.abs(i * T.ds - M.s); if (T.closed) ds = Math.min(ds, T.L - ds); if (ds < .25) continue;
        if (Math.hypot(X[i] - px, Z[i] - pz) < .04) return false; } }
    return true; };
  T.markers = [];
  if (T.white) {
    T.markers.push(strip(T.sStart, 1, 'start'), strip(T.sGoal, 1, 'goal'));
    for (const c of T.cm) { const M = strip(c / 1000, -1, 'corner'); if (far(M)) T.markers.push(M); }
  }
  for (const M of T.markers) segs.push([M.x1, M.z1, M.x2, M.z2, 1]);
  const C = .06, grid = new Map(), key = (a, b) => a * 4096 + b;
  segs.forEach((s, i) => {
    const a0 = Math.floor((Math.min(s[0], s[2]) - .02) / C), a1 = Math.floor((Math.max(s[0], s[2]) + .02) / C), b0 = Math.floor((Math.min(s[1], s[3]) - .02) / C), b1 = Math.floor((Math.max(s[1], s[3]) + .02) / C);
    for (let a = a0; a <= a1; a++) for (let b = b0; b <= b1; b++) { const k2 = key(a + 2048, b + 2048); let g = grid.get(k2); if (!g) grid.set(k2, g = []); g.push(i); }
  });
  /* how much of a sensor's patch lies on tape, 0 to 1 */
  T.tape = (px, pz) => {
    const g = grid.get(key(Math.floor(px / C) + 2048, Math.floor(pz / C) + 2048)); if (!g) return 0;
    let best = 1e9;
    for (let q = 0; q < g.length; q++) { const s = segs[g[q]], dx = s[2] - s[0], dz = s[3] - s[1], l2 = dx * dx + dz * dz;
      let t = l2 ? ((px - s[0]) * dx + (pz - s[1]) * dz) / l2 : 0; t = t < 0 ? 0 : t > 1 ? 1 : t;
      const ex = px - s[0] - dx * t, ez = pz - s[1] - dz * t, d = ex * ex + ez * ez; if (d < best) best = d; }
    return clamp((HALF + CAR.spot - Math.sqrt(best)) / (2 * CAR.spot), 0, 1);
  };
  T._ready = true; return T;
}

/* ---- one run ---- */
const DT = .001, TC = .002;                       /* physics step, control period */
function Sim(T) {
  prepTrack(T);
  const S = { T, p: { kp: 6, kd: 60, base: 90, vb: 4.0 } };
  let seed = 1; const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296 - .5;
  S.reset = (p) => {
    if (p) S.p = Object.assign({}, S.p, p);
    const c = T.at(T.sCar); seed = 12345;
    Object.assign(S, {
      x: c.x, z: c.z, th: c.th, vx: 0, vy: 0, w: 0, t: 0, tc: 0,
      state: 'ready',                 /* ready → run → brake → done | out */
      idx: Math.round(T.sCar / T.ds) % T.n, prog: T.closed ? -.2 : T.sCar, off: 0,
      e: 0, lastE: 0, dF: 0, turn: 0, turnF: 0, pwmL: 0, pwmR: 0,
      ir: [0, 0, 0, 0, 0], sl: 0, sr: 0, cross: false, lost: 0, crossD: 1, pendR: -1, pendL: -1, wR: -1, wL: -1, pR: false, pL: false, nR: 0, nL: 0, flashL: 0, flashR: 0,
      tStart: -1, tGoal: -1, lapTime: 0, dist: 0, vmax: 0, why: '', slide: 0, slideT: 0, outT: 0, still: 0,
      pos: T.closed ? -.2 : T.sCar, dev: 0, peak: 0      /* for display only: distance along the line, and sideways distance from it, both measured to the line itself */
    });
    S.sense();
  };
  /* start from a clean state: while the car waits, the idle sensor readings use up random numbers, and a run must not depend on how long it waited */
  S.go = () => { if (S.state === 'ready') { S.reset(); S.state = 'run'; } };
  S.sense = () => {
    const c = Math.cos(S.th), s = Math.sin(S.th);
    for (let i = 0; i < 5; i++) S.ir[i] = clamp(T.tape(S.x + c * IRF[i] - s * IRX[i], S.z + s * IRF[i] + c * IRX[i]) + rnd() * .03, 0, 1);
    S.sl = T.tape(S.x + c * CAR.sideF + s * CAR.sideL, S.z + s * CAR.sideF - c * CAR.sideL);
    S.sr = T.tape(S.x + c * CAR.sideF - s * CAR.sideL, S.z + s * CAR.sideF + c * CAR.sideL);
  };
  /* the program on the car */
  function control() {
    S.sense();
    const v = S.ir; let sum = 0, acc = 0; for (let i = 0; i < 5; i++) { sum += v[i]; acc += v[i] * IRX[i]; }
    let e;
    if (sum > 2.7) { S.cross = true; S.crossD = 0; e = S.lastE; S.lost = 0; }                    /* wider than one tape: a crossing, hold the wheel */
    else if (sum < .25) { S.cross = false; S.lost += TC; e = S.lastE >= 0 ? 24 : -24; }        /* nothing: keep turning the way the line went */
    else { S.cross = false; S.lost = 0; e = acc / sum * 1000; }                                  /* mm, + = line is to the right */
    const d = e - S.lastE; S.dF = S.dF * .6 + d * .4; S.lastE = e; S.e = e;
    if (S.state === 'run') {
      const ramp = S.tStart < 0 ? 1 : Math.min(1, .35 + (S.t - S.t0) * 3);
      S.turn = S.p.kp * e + S.p.kd * S.dF;
      const b = S.p.base * ramp;
      S.pwmL = clamp(b + S.turn, -255, 255); S.pwmR = clamp(b - S.turn, -255, 255);
      /* side markers: a strip only counts if no crossing shows up within 5 cm either side of it */
      const hi = .55;
      const onLine = sum >= .25 && sum <= 2.7 && Math.abs(e) < 12;           /* only trust the side sensors while the front is on the line */
      S.turnF += (S.turn - S.turnF) * .05;                                    /* start and goal strips lie on straights: ignore the right sensor while steering hard */
      /* a strip is 19 mm of tape crossed squarely: the sensor must stay on it for 12 to 45 mm of travel */
      const r = S.sr > hi, l = S.sl > hi;
      if (r && !S.pR) S.wR = S.crossD > .05 && onLine && Math.abs(S.turnF) < 22 ? 0 : -1;
      if (!r && S.pR && S.wR >= .012 && S.wR <= .045) S.pendR = 0;
      if (l && !S.pL) S.wL = S.crossD > .05 && onLine ? 0 : -1;
      if (!l && S.pL && S.wL >= .012 && S.wL <= .045) S.pendL = 0;
      S.pR = r; S.pL = l;
      if (S.cross) { S.pendR = S.pendL = -1; }
      if (S.pendR > .05) { S.pendR = -1; S.nR++; S.flashR = .15; if (S.nR >= 2) { S.state = 'brake'; S.why = S.tGoal >= 0 || S.prog + CAR.sideF > T.sGoal - .05 ? 'goal' : 'early'; } }
      if (S.pendL > .05) { S.pendL = -1; S.nL++; S.flashL = .15; }
      if (S.lost > .35) { S.state = 'brake'; S.why = T.closed || S.tGoal < 0 ? 'lost' : 'goal'; }
    } else { S.pwmL = S.pwmR = 0; S.turn = 0; }
  }
  function physics() {
    const C = CAR, vb = S.p.vb, half = C.track / 2, lim = C.mu * C.mass * G / 2;
    const vL = S.vx + S.w * half, vR = S.vx - S.w * half;
    let FL = C.Fs * (S.pwmL / 255 * vb / C.Vn - vL / C.vn) - C.Froll * Math.sign(vL);
    let FR = C.Fs * (S.pwmR / 255 * vb / C.Vn - vR / C.vn) - C.Froll * Math.sign(vR);
    FL = clamp(FL, -lim, lim); FR = clamp(FR, -lim, lim);
    const ax = (FL + FR) / C.mass, ug = C.mu * G;
    const latMax = ug * Math.sqrt(Math.max(.15, 1 - (ax / ug) * (ax / ug)));
    const need = S.vx * S.w - S.vy / .005, ay = clamp(need, -latMax, latMax);
    S.slide = Math.abs(need) > latMax ? 1 : 0; if (S.slide && S.state === 'run') S.slideT += DT;
    S.vx += (ax + S.w * S.vy) * DT; S.vy += (ay - S.w * S.vx) * DT;
    S.w += ((FL - FR) * half - .0004 * S.w) / C.inertia * DT;
    if (S.state !== 'run' && Math.abs(S.vx) < .02 && S.pwmL === 0) { S.vx = 0; S.vy *= .9; S.w *= .9; }
    const c = Math.cos(S.th), s = Math.sin(S.th);
    S.x += (S.vx * c - S.vy * s) * DT; S.z += (S.vx * s + S.vy * c) * DT; S.th += S.w * DT;
    S.dist += Math.abs(S.vx) * DT; const dd = Math.abs(S.vx) * DT; S.crossD += dd; if (S.pendR >= 0) S.pendR += dd; if (S.pendL >= 0) S.pendL += dd; if (S.pR && S.wR >= 0) S.wR += dd; if (S.pL && S.wL >= 0) S.wL += dd;
  }
  function progress() {
    /* nearest point of the line, looking only a little way either side of where the car was */
    let bi = S.idx, bd = 1e9; const n = T.n;
    for (let k = -4; k <= 12; k++) { let i = S.idx + k; if (T.closed) i = ((i % n) + n) % n; else if (i < 0 || i >= n) continue;
      const d = (T.X[i] - S.x) * (T.X[i] - S.x) + (T.Z[i] - S.z) * (T.Z[i] - S.z); if (d < bd) { bd = d; bi = i; } }
    let step = bi - S.idx; if (T.closed) { if (step > n / 2) step -= n; if (step < -n / 2) step += n; }
    S.idx = bi; S.prog += step * T.ds; S.off = Math.sqrt(bd);
    /* the points are 20 mm apart, so measure to the two stretches of line that meet here; driving and judging still use S.off */
    let dd = bd, frac = 0;
    for (let k = -1; k <= 1; k += 2) { let j = bi + k; if (T.closed) j = (j + n) % n; else if (j < 0 || j >= n) continue;
      const ax = T.X[j] - T.X[bi], az = T.Z[j] - T.Z[bi], px = S.x - T.X[bi], pz = S.z - T.Z[bi], u = clamp((px * ax + pz * az) / (ax * ax + az * az || 1), 0, 1);
      const q = (px - u * ax) * (px - u * ax) + (pz - u * az) * (pz - u * az); if (q < dd) { dd = q; frac = u * k; } }
    S.dev = Math.sqrt(dd); S.pos = S.prog + frac * T.ds;
    const nose = S.prog + CAR.nose;
    if (S.tStart < 0 && nose >= (T.closed ? 0 : T.sStart)) { S.tStart = S.t; }
    if (S.tStart >= 0 && S.tGoal < 0 && nose >= (T.closed ? T.sGoal : T.sGoal)) { S.tGoal = S.t; S.lapTime = S.tGoal - S.tStart; }
    if (S.tStart >= 0 && S.tGoal < 0 && S.state === 'run' && S.dev > S.peak) S.peak = S.dev;
    if (S.tStart >= 0 && S.tGoal < 0 && (S.state === 'run' || S.state === 'brake')) S.lapTime = S.t - S.tStart;
    if (S.state === 'run') {
      let da = S.th - T.at(S.idx * T.ds).th; da = Math.atan2(Math.sin(da), Math.cos(da));
      if (Math.abs(da) > 1.4) { S.state = 'out'; S.why = 'spin'; S.pwmL = S.pwmR = 0; }
      if (S.off > .12) { S.outT += DT; if (S.outT > .25) { S.state = 'out'; S.why = 'out'; S.pwmL = S.pwmR = 0; } } else S.outT = 0;
      if (S.t - S.t0 > 1 && Math.abs(S.vx) < .03) { S.still += DT; if (S.still > 1.5) { S.state = 'out'; S.why = 'stall'; } } else S.still = 0;
      if (S.tGoal >= 0 && (!T.closed || S.prog > T.sGoal + .9)) { S.state = 'brake'; S.why = T.closed ? 'overrun' : 'goal'; }
    }
    if ((S.state === 'brake' || S.state === 'out') && Math.abs(S.vx) < .02 && Math.abs(S.w) < .3) { if (S.state === 'brake') S.state = 'done'; S.vx = 0; }
  }
  S.step = () => {                                   /* advance 1 ms */
    if (S.state === 'ready' || S.state === 'done') { S.tc += DT; if (S.tc >= .05) { S.tc = 0; S.sense(); const v = S.ir; let sum = 0, acc = 0; for (let i = 0; i < 5; i++) { sum += v[i]; acc += v[i] * IRX[i]; } S.e = sum > .25 ? acc / sum * 1000 : 0; } return; }
    if (S.t0 === undefined || S.t === 0) S.t0 = 0;
    S.tc += DT; if (S.tc >= TC - 1e-9) { S.tc = 0; if (S.state === 'run' || S.state === 'brake') control(); if (S.state === 'brake') { S.pwmL = S.pwmR = 0; } }
    physics(); S.t += DT; progress();
    if (S.flashL > 0) S.flashL -= DT; if (S.flashR > 0) S.flashR -= DT;
    const sp = Math.hypot(S.vx, S.vy); if (sp > S.vmax) S.vmax = sp;
  };
  /* a finished, valid lap: timed through both gates and stopped inside the start–goal area (closed courses) */
  S.result = () => {
    const timed = S.tGoal >= 0;
    const stopOK = !T.closed || (S.why === 'goal' && S.prog < T.L - .05);
    return { timed, valid: timed && stopOK && S.state === 'done', time: timed ? S.tGoal - S.tStart : 0, peak: S.peak, why: S.why, vmax: S.vmax, avg: timed ? T.lap / (S.tGoal - S.tStart) : 0 };
  };
  S.reset();
  return S;
}

/* ---- settings code: AB-<track>-<Kp×10>-<Kd>-<base>-<V×10>, e.g. AB-MM20-60-60-90-40 ---- */
function encode(id, p) { return ['AB', id.toUpperCase(), Math.round(p.kp * 10), Math.round(p.kd), Math.round(p.base), Math.round(p.vb * 10)].join('-'); }
function decode(str) {
  const m = /^\s*AB-([A-Z0-9]+)-(\d{1,3})-(\d{1,3})-(\d{1,3})-(\d{2})\s*$/i.exec(str || ''); if (!m) return null;
  return { id: m[1].toLowerCase(), p: { kp: clamp(+m[2] / 10, 0, 20), kd: clamp(+m[3], 0, 300), base: clamp(+m[4], 0, 255), vb: clamp(+m[5] / 10, 3.5, 4.2) } };
}

const api = { CAR, TAPE, IRX, IRF, MK_IN, MK_OUT, DT, TC, prepTrack, Sim, encode, decode };
if (typeof module !== 'undefined') module.exports = api; else root.Racer = api;
})(typeof self !== 'undefined' ? self : this);
