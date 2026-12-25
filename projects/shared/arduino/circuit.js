/* ================= 電路 Circuit: nets from the real holes, and the hardware the sketch talks to ================= */
const Circuit = (function () {
'use strict';
const pinKey = p => p >= 14 && p <= 19 ? 'U:A' + (p - 14) : 'U:D' + p;

/* parts: [{id, type, pins:{name: holeId|'P:id.SOCK'}}], wires: [{from,to,loose}] */
function build(parts, wires, keyOf) {
  const par = new Map();
  const find = k => { if (!par.has(k)) par.set(k, k); let r = k; while (par.get(r) !== r) r = par.get(r); let x = k; while (par.get(x) !== r) { const n = par.get(x); par.set(x, r); x = n; } return r; };
  const union = (a, b) => { const ra = find(a), rb = find(b); if (ra !== rb) par.set(ra, rb); };
  ['U:5V', 'U:GND', 'U:3V3'].forEach(find);
  for (let p = 0; p < 20; p++) find(pinKey(p));
  for (const w of wires) if (!w.loose) union(keyOf(w.from), keyOf(w.to));
  const pk = {};
  for (const p of parts) { pk[p.id] = {}; for (const n in p.pins) { pk[p.id][n] = keyOf(p.pins[n]); find(pk[p.id][n]); } }
  for (const p of parts) if (p.type === 'btn') { const k = pk[p.id]; union(k.A1, k.A2); union(k.B1, k.B2); if (p.pressed) union(k.A1, k.B1); }
  const members = new Map();
  for (const k of par.keys()) { const r = find(k); if (!members.has(r)) members.set(r, []); members.get(r).push(k); }
  const net = k => find(k);
  const has = (k, m) => members.get(find(k)).includes(m);
  const res = parts.filter(p => p.type === 'res').map(p => [net(pk[p.id][1]), net(pk[p.id][2])]);
  return { find, net, has, members, pk, res, parts, wires, keyOf };
}

class HW {
  constructor(circ, opts) {
    this.c = circ; this.o = opts || {};
    this.t = 0; this.mode = {}; this.out = {}; this.hiMark = {}; this.pwm = {};
    this.trig = {}; this.serialOn = false; this.baud = 0; this.txFlash = 0;
    this.servoAtt = {}; this.servo = {}; this.servoCmd = {}; this.ping = null; this.echo = null;
    this.warn = new Set();
    for (const p of circ.parts) if (p.type === 'servo') this.servo[p.id] = { angle: p.angle0 || 0, target: p.angle0 || 0, pin: -1 };
    for (const p of circ.parts) if (p.type === 'hc') p.lastFall = -1;
  }
  powered() { return !!this.o.usb; }
  netOfPin(p) { return this.c.net(pinKey(p)); }
  pinsOnNet(n) { const out = []; for (let p = 0; p < 20; p++) if (this.c.net(pinKey(p)) === n) out.push(p); return out; }
  /* level of a net at time t: 1, 0, or null (floating) */
  level(n, t = this.t) {
    const m = this.c.members.get(n) || [n];
    if (!this.powered()) return null;
    if (m.includes('U:GND')) return 0;
    if (m.includes('U:5V') || m.includes('U:3V3')) return 1;
    let v = null;
    for (const k of m) {
      const mm = /^U:(D|A)(\d+)$/.exec(k);
      if (mm) { const p = mm[1] === 'A' ? 14 + +mm[2] : +mm[2]; if (this.mode[p] === 1) { const o = this.out[p] ? 1 : 0; if (v === null) v = o; else if (v !== o) this.warn.add('short'); } }
    }
    if (v !== null) return v;
    for (const p of this.c.parts) if (p.type === 'hc' && this.c.net(this.c.pk[p.id].Echo) === n && this.hcPowered(p)) {
      return this.echo && this.echo.id === p.id && t >= this.echo.s && t < this.echo.e ? 1 : 0;
    }
    // line sensor DO: HIGH over the black line, LOW over the white floor
    for (const p of this.c.parts) if (p.type === 'ir' && this.c.net(this.c.pk[p.id].DO) === n && this.irPowered(p)) return this.irBlack(p) > .5 ? 1 : 0;
    return null;
  }
  isGnd(n) { return (this.c.members.get(n) || []).includes('U:GND'); }
  isSink(n) { const l = this.level(n); return l === 0; }
  irPowered(p) { const k = this.c.pk[p.id]; return this.powered() && this.c.has(k.VCC, 'U:5V') && this.c.has(k.GND, 'U:GND'); }
  irBlack(p) { return Math.max(0, Math.min(1, this.o.floor ? this.o.floor(p) : 0)); }      // 0 white floor … 1 black line; the sensor is passed so a page can give each one its own floor
  hcPowered(p) { const k = this.c.pk[p.id]; return this.powered() && this.c.has(k.VCC, 'U:5V') && this.c.has(k.GND, 'U:GND'); }
  /* --- sketch API --- */
  serialBegin(b) { this.serialOn = true; this.baud = b; }
  serialWrite(s) { this.txFlash = this.t; if (this.o.onSerial) this.o.onSerial(s, this.t); }
  serialCost(s) { return s.length * 10; }
  pinMode(p, m) { this.mode[p] = m === 1 ? 1 : m === 2 ? 2 : 0; if (m === 1 && this.out[p] === undefined) this.out[p] = 0; }
  digitalWrite(p, v) {
    delete this.pwm[p];
    if (this.mode[p] !== 1) { this.mode[p] = this.mode[p] || 0; if (v) this.warn.add('nomode:' + p); }
    const prev = this.out[p] || 0; this.out[p] = v;
    if (v && !prev) { this.hiMark[p] = this.t; this.trig[p] = { rise: this.t, fall: null }; }
    if (!v && prev) { if (this.trig[p]) this.trig[p].fall = this.t; this.loMark = this.t; }
  }
  digitalRead(p) {
    const n = this.netOfPin(p); const l = this.level(n);
    if (l !== null) return l;
    if (this.mode[p] === 2) return 1;
    return Math.random() < .5 ? 0 : 1;       // floating input
  }
  /* analog input: one node, fed by resistors / a photoresistor to 5V or GND, or a potentiometer's wiper */
  analogRead(p) {
    const n = this.netOfPin(p), m = this.c.members.get(n) || [];
    if (!this.powered()) return 0;
    if (m.includes('U:5V')) return 1023;
    if (m.includes('U:GND')) return 0;
    const volt = net => { const mm = this.c.members.get(net) || []; return mm.includes('U:5V') ? 5 : mm.includes('U:GND') ? 0 : null; };
    const noise = () => Math.round((Math.random() - .5) * 4);
    // line sensor AO: little light comes back from black, so the reading is high (about 930); white reads low (about 90)
    for (const q of this.c.parts) if (q.type === 'ir' && this.c.net(this.c.pk[q.id].AO) === n && this.irPowered(q)) return Math.max(0, Math.min(1023, Math.round(90 + 840 * this.irBlack(q)) + noise() * 3));
    for (const q of this.c.parts) if (q.type === 'pot') {
      const k = this.c.pk[q.id];
      if (this.c.net(k.W) === n) {
        const va = volt(this.c.net(k.A)), vb = volt(this.c.net(k.B));
        if (va !== null && vb !== null) { const f = this.o.knob ? this.o.knob() : .5; return Math.max(0, Math.min(1023, Math.round((va + (vb - va) * f) / 5 * 1023) + noise())); }
      }
    }
    let G = 0, GV = 0;
    for (const q of this.c.parts) if (q.type === 'res' || q.type === 'ldr') {
      const k = this.c.pk[q.id]; const a = this.c.net(k[1]), b = this.c.net(k[2]);
      const o = a === n ? b : b === n ? a : null; if (o === null) continue;
      const v = volt(o); if (v === null) continue;
      let R = q.ohm || 220;
      if (q.type === 'ldr') { const L = Math.max(0, Math.min(1, this.o.light ? this.o.light() : .7)); R = 1000 * Math.pow(100, 1 - L); }
      G += 1 / R; GV += v / R;
    }
    if (G > 0) return Math.max(0, Math.min(1023, Math.round(GV / G / 5 * 1023) + noise()));
    return 200 + Math.floor(Math.random() * 300);     // floating input wanders
  }
  analogWrite(p, v) {
    this.mode[p] = 1;
    const prev = this.out[p] || 0; this.out[p] = v > 0 ? 1 : 0; this.pwm[p] = v;
    if (this.out[p] && !prev) this.hiMark[p] = this.t;
  }
  duty(p) { if (this.mode[p] !== 1) return 0; return this.pwm[p] !== undefined ? this.pwm[p] / 255 : (this.out[p] ? 1 : 0); }
  netDuty(n) {
    const m = this.c.members.get(n) || [];
    if (!this.powered()) return 0;
    if (m.includes('U:GND')) return 0;
    if (m.includes('U:5V')) return 1;
    let d = 0; for (const p of this.pinsOnNet(n)) d = Math.max(d, this.duty(p));
    return d;
  }
  pulseIn(pin, lv, timeout) {
    const t = this.t, n = this.netOfPin(pin);
    timeout = Math.max(1, timeout || 1000000);
    const hc = this.c.parts.find(p => p.type === 'hc' && this.c.net(this.c.pk[p.id].Echo) === n);
    const nothing = { wait: timeout, ret: 0, why: 'none' };
    if (!hc || !this.hcPowered(hc)) { nothing.why = hc ? 'power' : 'echo'; return nothing; }
    if (lv !== 1) return nothing;
    const trigNet = this.c.net(this.c.pk[hc.id].Trig);
    let fall = null;
    for (const p of this.pinsOnNet(trigNet)) { const tr = this.trig[p]; if (tr && tr.fall !== null && tr.fall - tr.rise >= 9.5 && tr.fall > hc.lastFall) fall = Math.max(fall || 0, tr.fall); }
    if (fall === null) { nothing.why = 'trig'; return nothing; }
    hc.lastFall = fall;
    const start = fall + 460;
    const dist = this.o.distance ? this.o.distance() : null;   // cm or null
    let dur, hit = true;
    if (dist === null || dist > 400) { dur = 38000 + Math.random() * 300; hit = false; }
    else if (dist < 2) dur = 80 + Math.random() * 120;
    else dur = 2 * dist / 0.0343 * (1 + (Math.random() - .5) * .006);
    const w0 = Math.max(0, start - t);
    this.echo = { id: hc.id, s: start, e: start + dur };
    this.ping = { t0: fall + 230, tof: hit ? dur : 0, dist: hit ? dist : null, hc: hc.id };
    if (w0 + dur > timeout) return { wait: timeout, ret: 0, why: 'timeout' };
    return { wait: w0 + dur, ret: Math.round(dur), why: 'ok', dur, dist };
  }
  servoAttach(sv) { this.servoAtt[sv.name] = sv.pin; this.mode[sv.pin] = 3; }
  servoDetach(sv) { delete this.servoAtt[sv.name]; }
  servoWrite(sv) {
    this.servoCmd[sv.pin] = sv.angle;
    for (const p of this.c.parts) if (p.type === 'servo') {
      const k = this.c.pk[p.id];
      if (this.c.net(k.SIG) === this.netOfPin(sv.pin) && this.powered() && this.c.has(k.VCC, 'U:5V') && this.c.has(k.GND, 'U:GND')) this.servo[p.id].target = sv.angle;
    }
  }
  /* --- evaluated each frame --- */
  sideHigh(n) {
    if (this.level(n) === 1) return 'direct';
    for (const [a, b] of this.c.res) { if (a === n && this.level(b) === 1) return 'res'; if (b === n && this.level(a) === 1) return 'res'; }
    return null;
  }
  sideLow(n) {
    if (this.isGnd(n) || this.level(n) === 0 && this.pinsOnNet(n).some(p => this.mode[p] === 1)) return 'direct';
    for (const [a, b] of this.c.res) { const o = a === n ? b : b === n ? a : null; if (o !== null && (this.isGnd(o) || this.level(o) === 0 && this.pinsOnNet(o).some(p => this.mode[p] === 1))) return 'res'; }
    return null;
  }
  outputs(dtUs) {
    const r = {};
    for (const p of this.c.parts) {
      const k = this.c.pk[p.id];
      if (p.type === 'led') {
        const hi = this.sideHigh(this.c.net(k.A)), lo = this.sideLow(this.c.net(k.K));
        let duty = 1;
        if (hi) { const an = this.c.net(k.A); if (hi === 'direct') duty = this.netDuty(an); else for (const [a, b] of this.c.res) { const o = a === an ? b : b === an ? a : null; if (o !== null && this.level(o) === 1) duty = this.netDuty(o); } }
        r[p.id] = { on: !!(hi && lo), noRes: hi === 'direct' && lo === 'direct', b: hi && lo ? Math.max(.04, duty) : 0, kn: this.c.net(k.K), shared: hi === 'res' || lo === 'res', color: p.color };
      } else if (p.type === 'buzzer') {
        const hi = this.sideHigh(this.c.net(k['+'])), lo = this.sideLow(this.c.net(k['-']));
        r[p.id] = { on: !!(hi && lo) };
      } else if (p.type === 'servo') {
        const s = this.servo[p.id];
        const step = 600 * dtUs / 1e6;
        if (Math.abs(s.target - s.angle) <= step) s.angle = s.target; else s.angle += Math.sign(s.target - s.angle) * step;
        r[p.id] = { angle: s.angle, target: s.target };
      } else if (p.type === 'hc') r[p.id] = { powered: this.hcPowered(p) };
      else if (p.type === 'ir') r[p.id] = { powered: this.irPowered(p), black: this.irBlack(p) > .5 };
      else if (p.type === 'l293') {
        // L293D on the breadboard: pin 16 powers the logic (5V), pin 8 the motor; pins 4, 5, 12, 13 are joined inside
        const bat = this.c.parts.find(q => q.type === 'bat'), batOn = !!(bat && (!this.o.battery || this.o.battery())), bk = bat ? this.c.pk[bat.id] : null;
        const gnd = ['GND1', 'GND2', 'GND3', 'GND4'].some(n => this.isGnd(this.c.net(k[n])));
        const logic = gnd && this.level(this.c.net(k.VCC1)) === 1;
        const v2 = this.c.net(k.VCC2);
        const src = bk && batOn && v2 === this.c.net(bk.P) && this.isGnd(this.c.net(bk.N)) ? 'bat' : gnd && this.c.has(k.VCC2, 'U:5V') && this.powered() ? 'usb' : null;
        const ena = logic ? this.netDuty(this.c.net(k.EN1)) : 0;
        const in1 = logic && this.level(this.c.net(k.IN1)) === 1 ? 1 : 0, in2 = logic && this.level(this.c.net(k.IN2)) === 1 ? 1 : 0;
        const power = !!(logic && src);
        // the chip loses about 2.4 V: of 7.4 V about two-thirds reaches the motor, of 5 V a little under half
        let v = 0; if (power && in1 !== in2) v = (in2 ? 1 : -1) * ena * (src === 'bat' ? .68 : .45);
        r[p.id] = { power, ref: gnd, logic, src, ena, in1, in2, v };
      }
      else if (p.type === 'drv') {
        const bat = this.c.parts.find(q => q.type === 'bat');
        const batOn = !!(bat && (!this.o.battery || this.o.battery()));
        const bk = bat ? this.c.pk[bat.id] : null;
        const power = batOn && this.c.net(k.V12) === this.c.net(bk.P) && this.c.net(k.GND) === this.c.net(bk.N);
        const ref = this.c.has(k.GND, 'U:GND');
        const jumper = this.o.enaJumper ? this.o.enaJumper() : true;
        const ena = jumper ? 1 : (ref ? this.netDuty(this.c.net(k.ENA)) : 0);
        const in1 = ref && this.level(this.c.net(k.IN1)) === 1 ? 1 : 0, in2 = ref && this.level(this.c.net(k.IN2)) === 1 ? 1 : 0;
        let v = 0;
        if (power && (ref || jumper) && in1 !== in2) v = (in2 ? 1 : -1) * ena;
        // channel B: ENB, IN3, IN4 → OUT3, OUT4
        const jB = this.o.enbJumper ? this.o.enbJumper() : true;
        const enb = jB ? 1 : (ref ? this.netDuty(this.c.net(k.ENB)) : 0);
        const in3 = ref && this.level(this.c.net(k.IN3)) === 1 ? 1 : 0, in4 = ref && this.level(this.c.net(k.IN4)) === 1 ? 1 : 0;
        let vB = 0;
        if (power && (ref || jB) && in3 !== in4) vB = (in4 ? 1 : -1) * enb;
        r[p.id] = { power, ref, ena, in1, in2, v, enb, in3, in4, vB };
      }
    }
    // LEDs in parallel on one resistor: the red one (lowest forward voltage) takes most of the current
    const groups = {};
    for (const p of this.c.parts) if (p.type === 'led' && r[p.id].on && r[p.id].shared) (groups[r[p.id].kn] = groups[r[p.id].kn] || []).push(r[p.id]);
    for (const g of Object.values(groups)) if (g.length > 1 && g.some(x => x.color === 'red')) g.forEach(x => { x.b = x.color === 'red' ? 1 : .22; });
    // motors follow the driver whose OUT1/OUT2 they are wired to
    for (const p of this.c.parts) if (p.type === 'mot') {
      const k = this.c.pk[p.id]; let v = 0, drv = null;
      for (const d of this.c.parts) if ((d.type === 'drv' || d.type === 'l293') && r[d.id]) {
        const dk = this.c.pk[d.id];
        const a = this.c.net(k.A), b = this.c.net(k.B), o1 = this.c.net(dk.OUT1), o2 = this.c.net(dk.OUT2);
        if (a === o1 && b === o2) { v = r[d.id].v; drv = d.id; } else if (a === o2 && b === o1) { v = -r[d.id].v; drv = d.id; }
        if (r[d.id].vB !== undefined) { const o3 = this.c.net(dk.OUT3), o4 = this.c.net(dk.OUT4); if (a === o3 && b === o4) { v = r[d.id].vB; drv = d.id; } else if (a === o4 && b === o3) { v = -r[d.id].vB; drv = d.id; } }
      }
      // no driver: the motor's two leads straight on the battery (swap them and it reverses)
      const bat = this.c.parts.find(q => q.type === 'bat');
      if (!drv && bat && (!this.o.battery || this.o.battery())) {
        const bk = this.c.pk[bat.id], a = this.c.net(k.A), b = this.c.net(k.B), P = this.c.net(bk.P), N = this.c.net(bk.N);
        if (a === P && b === N) v = 1; else if (a === N && b === P) v = -1;
      }
      r[p.id] = { v, drv };
    }
    return r;
  }
}
return { build, HW, pinKey };
})();
