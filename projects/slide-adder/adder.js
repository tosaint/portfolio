// Slide adder (Work 024). One flat SVG: sliders behind a brass cover that can fade.
// Geometry is in SVG units; P is one tooth pitch. A slider at value d sits d pitches below its zero position.
{
const P = 30, Y0 = 760, CW = 100, M = 40, H = 1140, yP = p => Y0 - p * P, BOT = yP(-0.6);
const PL = ['億', '千萬', '百萬', '十萬', '萬', '千', '百', '十', '個'];
const $ = id => document.getElementById(id), svg = $('dev');
let NC = 6, v = [], disp = [], busy = false, drag = null, Wd = 0, barY = 1104, SP = 1;
const X = i => M + i * CW, place = i => PL[9 - NC + i], cols = f => Array.from({ length: NC }, (_, i) => f(i)).join('');
// Slot: straight run over the slider's own teeth, flat top, short leg on the left over the neighbour's carry holes.
const slotD = (i, o = 0) => { const x = X(i) + o; return `M${x+38} ${772+o}V${472+o}H${x+22}V${501+o}H${x+4}V${460+o}A12 12 0 0 1 ${x+16} ${448+o}H${x+54}A12 12 0 0 1 ${x+66} ${460+o}V${772+o}Z`; };
// The machine is drawn as an oblique projection: the face is untouched, the case is D deep to the lower right,
// and the cover is T thick, so the left and top walls of every opening show.
const D = 46, T = 7;
let BT = 0, BB = H, HH = H, cmp = false;   // in the lessons the body is drawn shorter so the whole object fits on a phone
const say = h => { $('hint').innerHTML = h; };
// Stylus: tip at the origin, body running down to the right.
const STY = `<g transform="translate(9 11) rotate(-33)" opacity=".26"><rect x="-5.5" y="4" width="11" height="92" rx="5" fill="#000"/></g><g transform="rotate(-33)"><rect x="-5.5" y="22" width="11" height="74" rx="5" fill="#17150f"/><rect x="-3.2" y="26" width="1.6" height="66" rx=".8" fill="#fff" opacity=".28"/><rect x="-4.6" y="13" width="9.2" height="11" fill="url(#met)" stroke="#2b2823" stroke-width=".8"/><path d="M-4.6 16.5h9.2M-4.6 19.5h9.2" stroke="#2b2823" stroke-width=".7"/><path d="M0 0L-3.8 13H3.8Z" fill="#d9d6cc" stroke="#2b2823" stroke-width=".8"/></g>`;
// Round holes punched along the slider's edges: the left ones take the stylus, the right ones take the neighbour's hook.
const hole = (cx, y, r) => `M${cx-r} ${y}a${r} ${r} 0 1 0 ${2*r} 0a${r} ${r} 0 1 0 ${-2*r} 0Z`;
const notchL = (x, y) => hole(x + 54, y, 7);
const notchR = (x, y) => hole(x + 113, y, 6.5);
const RED = '#c23a2a';

function strip(i, attr) {
  const x = X(i); let nl = '', nr = '', sep = '', tx = '';
  for (let u = 0; u <= 19; u++) nl += notchL(x, yP(u));
  for (let u = 10; u <= 19; u++) nr += notchR(x, yP(u));
  for (let u = 0; u <= 20; u++) sep += `M${x+35} ${yP(u)+15}h33`;
  for (let d = 0; d <= 9; d++) tx += `<text x="${x+84}" y="${yP(12+d)+8}" class="dg" fill="#fff" opacity=".55">${d}</text><text x="${x+84}" y="${yP(12+d)+7}" class="dg">${d}</text>`;
  return `<g ${attr}><rect x="${x+34}" y="${yP(23.6)}" width="90" height="${24.2*P}" rx="4" fill="url(#met)"/>
<rect x="${x+34}" y="${yP(23.6)}" width="90" height="${24.2*P}" rx="4" fill="url(#hair)" stroke="#2b2823"/>
<rect x="${x+35}" y="${yP(19)-15}" width="33" height="${10*P}" fill="${RED}"/><rect x="${x+35}" y="${yP(9)-15}" width="33" height="${10*P}" fill="#efede6"/>
<path d="${sep}" stroke="#000" stroke-opacity=".22"/><path d="${nl}${nr}" fill="#0e0c09" stroke="#000" stroke-opacity=".55" stroke-width="1.5"/><path d="${nl}${nr}" fill="none" stroke="#fff" stroke-opacity=".3" stroke-width=".8" transform="translate(.8 1)"/>
<path d="M${x+35.5} ${yP(23.4)}V${yP(-0.4)}" stroke="#fff" stroke-opacity=".5"/><path d="M${x+122.5} ${yP(23.4)}V${yP(-0.4)}" stroke="#000" stroke-opacity=".35"/>
${tx}<circle cx="${x+84}" cy="${yP(22)}" r="8.5" fill="${RED}" stroke="#5c170f"/><circle cx="${x+81.5}" cy="${yP(22)-2.5}" r="2.4" fill="#fff" opacity=".35"/></g>`;
}
const holes = i => `<path d="${slotD(i)}" fill="#000"/><circle cx="${X(i)+84}" cy="400" r="15" fill="#000"/>`;
// Every other group of three digits sits on a brass plate, as on the machine, so thousands are easy to read off.
const onBrass = i => NC > 4 && Math.floor((NC - 1 - i) / 3) % 2 === 1;
const face = (i, lab, brass) => `<path d="${slotD(i)}" fill="none" stroke="#0a0806" stroke-width="3"/><path d="${slotD(i)}" fill="none" stroke="#fff" stroke-opacity=".16" stroke-width="1" transform="translate(1.6 1.8)"/>` +
  `<circle cx="${X(i)+84}" cy="400" r="15" fill="none" stroke="#0a0806" stroke-opacity=".8" stroke-width="2.5"/><path d="M${X(i)+71} 407a15 15 0 0 0 26 0" fill="none" stroke="#fff" stroke-opacity=".35" stroke-width="1.2"/>` +
  Array.from({ length: 10 }, (_, n) => `<text x="${X(i)+30}" y="${yP(n)+6.5}" class="nl" ${brass ? 'fill="#1a1509"' : 'fill="#e6c869" stroke="#16130e" stroke-width="2.5" paint-order="stroke"'}>${n}</text>`).join('') +
  `<text x="${X(i)+52}" y="796" class="pl">${lab}</text>`;

function build() {
  NC = +$('nc').value; v = Array(NC).fill(0); disp = Array(NC).fill(0); Wd = M * 2 + NC * CW; barY = 1104; quiz = null;
  cmp = !!tut; BT = cmp ? 214 : 0; BB = cmp ? 940 : H; HH = BB - BT;
  const lw = Math.min(480, Wd - 120), cx = Wd / 2;
  svg.innerHTML = `<defs>
<pattern id="gl" width="9" height="9" patternUnits="userSpaceOnUse"><rect width="9" height="9" fill="#dbd3bb"/><path d="M0 3h4.5v3.5h4.5" fill="none" stroke="#8a7d5e" stroke-width=".8"/><path d="M0 4h4.5v3.5h4.5" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width=".6"/></pattern>
<pattern id="hair" width="3" height="40" patternUnits="userSpaceOnUse"><path d="M.5 0v40" stroke="#fff" stroke-opacity=".13"/><path d="M2 0v40" stroke="#000" stroke-opacity=".07"/></pattern>
<linearGradient id="ring" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4f1e6"/><stop offset=".5" stop-color="#8f8b80"/><stop offset="1" stop-color="#d8d4c8"/></linearGradient>
<linearGradient id="plate" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d7b653"/><stop offset="1" stop-color="#bf9a3a"/></linearGradient>
<linearGradient id="side" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#9a7826"/><stop offset="1" stop-color="#6d5216"/></linearGradient>
<filter id="gs" x="-15%" y="-15%" width="130%" height="130%"><feGaussianBlur stdDeviation="20"/></filter>
<linearGradient id="wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8a6a1e"/><stop offset="1" stop-color="#4a380e"/></linearGradient>
<linearGradient id="gloss" x1="0" y1="0" x2="1" y2="1"><stop offset=".18" stop-color="#fff" stop-opacity="0"/><stop offset=".34" stop-color="#fff" stop-opacity=".13"/><stop offset=".46" stop-color="#fff" stop-opacity="0"/></linearGradient>
<clipPath id="bc"><rect x="8" y="${BT+8}" width="${Wd-16}" height="${HH-16}" rx="16"/></clipPath>
<clipPath id="hc">${cols(i => `<path d="${slotD(i)}"/><circle cx="${X(i)+84}" cy="400" r="15"/>`)}</clipPath>
<filter id="sh" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="1.5" dy="3" stdDeviation="2.5" flood-color="#000" flood-opacity=".7"/></filter>
<linearGradient id="met" x1="0" x2="1"><stop offset="0" stop-color="#77746c"/><stop offset=".5" stop-color="#bdbab1"/><stop offset="1" stop-color="#716e66"/></linearGradient>
<linearGradient id="brs" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e2bf5c"/><stop offset=".5" stop-color="#b48a2c"/><stop offset="1" stop-color="#d9b453"/></linearGradient>
<marker id="ah" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ff9a3c"/></marker>
<mask id="holes"><rect width="${Wd}" height="${H}" fill="#fff"/>${cols(holes)}</mask>
<style>.dg{font:600 23px "Barlow Semi Condensed",Montserrat,sans-serif;text-anchor:middle;fill:#15130f}.nl{font:600 19px "Barlow Semi Condensed",Montserrat,sans-serif;text-anchor:middle}.ld{font:600 23px "Barlow Semi Condensed",Montserrat,sans-serif;text-anchor:middle;fill:currentColor;stroke:none}.ll{font:600 19px "Barlow Semi Condensed",Montserrat,sans-serif;text-anchor:middle;fill:currentColor;stroke:none}.lp{font:500 15px "Noto Sans TC",sans-serif;text-anchor:middle;fill:currentColor;stroke:none}.pl{font:500 15px "Noto Sans TC",sans-serif;text-anchor:middle;fill:#f0dc9a}.fl{font:400 17px "Noto Sans TC",sans-serif;fill:currentColor}</style></defs>
<rect x="${D+16}" y="${BT+D+34}" width="${Wd}" height="${HH}" rx="30" fill="#000" opacity=".36" filter="url(#gs)"/>
<g id="knob">${Array.from({ length: 13 }, (_, k) => `<rect x="${Wd-176+12-k}" y="${BT-26+12-k}" width="112" height="44" rx="6" fill="${k < 12 ? 'url(#side)' : 'url(#brs)'}" stroke="#3d2e0a" stroke-width="${k < 12 ? 0 : 1}"/>`).join('')}<path d="M${Wd-160} ${BT-16}h80M${Wd-160} ${BT-10}h80M${Wd-160} ${BT-4}h80" stroke="#3d2e0a" stroke-opacity=".45"/></g>
${Array.from({ length: D }, (_, k) => `<rect x="${D-k}" y="${BT+D-k}" width="${Wd}" height="${HH}" rx="22" fill="url(#side)"${k ? '' : ' stroke="#3d2e0a" stroke-width="1.5"'}/>`).join('')}
<path d="M14 ${BB-4}H${Wd-8}l${D} ${D}H${14+D}Z" fill="#000" opacity=".28"/>
<path d="M${Wd-7} ${BB-7}l${D} ${D}" stroke="#3d2e0a" stroke-opacity=".7" stroke-width="1.5"/>
<path d="M${Wd} ${BT+24}l${D} ${D}V${BB+D-24}" fill="none" stroke="#fff" stroke-opacity=".12" stroke-width="2"/>
<rect y="${BT}" width="${Wd}" height="${HH}" rx="22" fill="#231d16"/>
<g clip-path="url(#bc)">
${cols(i => `<rect x="${X(i)+31}" y="22" width="96" height="${H-44}" rx="3" fill="#120f0b" stroke="#3b3226"/>`)}
${cols(i => strip(i, `id="s${i}"`))}
<path id="bar" d="" fill="none" stroke="#c9c5ba" stroke-width="5" stroke-linejoin="round"/>
</g>
<g id="cover" filter="url(#sh)"><g mask="url(#holes)">
 <rect y="${BT}" width="${Wd}" height="${HH}" rx="22" fill="url(#brs)"/><rect x="5" y="${BT+5}" width="${Wd-10}" height="${HH-10}" rx="18" fill="none" stroke="#fff" stroke-opacity=".28" stroke-width="1.5"/>
 <rect x="22" y="${BT+20}" width="${Wd-44}" height="${330-BT}" fill="url(#gl)" stroke="#b38b2a" stroke-width="5"/>
 ${cmp ? `<rect x="${cx-lw/2}" y="256" width="${lw}" height="72" rx="18" fill="#15120c" stroke="#c9a640" stroke-width="5"/><text x="${cx}" y="311" text-anchor="middle" style="font:700 54px Montserrat,sans-serif;fill:#e0bd55">ADDIMAX</text>`
   : `<rect x="${cx-lw/2}" y="125" width="${lw}" height="100" rx="20" fill="#15120c" stroke="#c9a640" stroke-width="6"/><text x="${cx}" y="196" text-anchor="middle" style="font:700 ${Math.min(76, lw/5.6)}px Montserrat,sans-serif;fill:#e0bd55">ADDIMAX</text>`}
 <rect x="18" y="364" width="${Wd-36}" height="436" fill="#16130e"/>
 ${cols(i => onBrass(i) ? `<rect x="${X(i)-1}" y="372" width="${CW+1}" height="414" fill="url(#plate)"/>` : '')}
 ${cols(i => `<circle cx="${X(i)+84}" cy="400" r="20.5" fill="url(#ring)"/>`)}
 <rect x="22" y="814" width="${Wd-44}" height="${BB-834}" fill="url(#gl)" stroke="#b38b2a" stroke-width="5"/>
 ${cmp ? `<rect x="${cx-150}" y="832" width="300" height="70" rx="35" fill="#15120c" stroke="#c9a640" stroke-width="5"/><text x="${cx}" y="883" text-anchor="middle" style="font:700 42px Montserrat,sans-serif;fill:#e0bd55">ADDITION</text>`
   : `<rect x="${cx-70}" y="850" width="140" height="110" rx="16" fill="#15120c" stroke="#c9a640" stroke-width="6"/><path d="M${cx-12} 868h24v28h28v24h-28v28h-24v-28h-28v-24h28z" fill="#e0bd55"/>
 <rect x="${cx-Math.min(210, lw/2)}" y="1000" width="${Math.min(420, lw)}" height="80" rx="40" fill="#15120c" stroke="#c9a640" stroke-width="6"/><text x="${cx}" y="1054" text-anchor="middle" style="font:700 ${Math.min(52, lw/8)}px Montserrat,sans-serif;fill:#e0bd55">ADDITION</text>`}
 <rect y="${BT}" width="${Wd}" height="${HH}" rx="22" fill="url(#gloss)"/>
</g></g>
<g id="walls" clip-path="url(#hc)" pointer-events="none">${cols(i => `<path fill-rule="evenodd" fill="url(#wall)" d="${slotD(i)}${slotD(i, T)}${hole(X(i)+84, 400, 15)}${hole(X(i)+84+T*.6, 400+T*.6, 15)}"/><path d="${slotD(i, T)}${hole(X(i)+84+T*.6, 400+T*.6, 15)}" fill="none" stroke="#000" stroke-opacity=".6" stroke-width="1.4"/>`)}</g>
<rect y="${BT}" width="${Wd}" height="${HH}" rx="22" fill="none" stroke="#f6e3a0" stroke-opacity=".6" stroke-width="1.4" pointer-events="none"/>
<g pointer-events="none">${cols(i => face(i, place(i), onBrass(i)))}</g>
<g id="hl" pointer-events="none"></g>
<g id="sty" opacity="0" pointer-events="none">${STY}</g>`;
  view(); setOp(); render(); update(); $('log').innerHTML = '';
}
// The view always holds the whole object with its side faces and shadow.
function view() { svg.setAttribute('viewBox', `-8 ${BT - 40} ${Wd + D + 40} ${HH + D + 112}`); }
function setOp(val) { if (val != null) $('op').value = val; const c = $('cover'), o = (100 - $('op').value) / 100; if (c) { c.setAttribute('opacity', o); $('walls').setAttribute('opacity', o); } }
function render() {
  for (let i = 0; i < NC; i++) $('s' + i).setAttribute('transform', `translate(0 ${disp[i] * P})`);
  $('bar').setAttribute('d', `M26 40V${barY}H${Wd-10}V40`);
  $('knob').setAttribute('transform', `translate(0 ${-20 * (1104 - barY) / (1104 - BOT)})`);
}
function sty(x, y, on = true) { const s = $('sty'); s.setAttribute('transform', `translate(${x} ${y})`); s.setAttribute('opacity', on ? 1 : 0); }
const val = () => v.reduce((a, x) => a * 10 + x, 0);
function update() { $('raw').textContent = v.map(x => x === 10 ? '●' : x).join(''); $('total').textContent = val().toLocaleString('zh-TW'); }
function setState(n) { v = String(n).padStart(NC, '0').split('').map(Number); disp = v.slice(); update(); render(); }
function addLog(h) { const li = document.createElement('li'); li.innerHTML = h; $('log').prepend(li); while ($('log').children.length > 40) $('log').lastChild.remove(); }
function tween(fn, ms) { ms *= SP; return new Promise(res => { const t0 = performance.now(); const st = now => { const k = Math.min(1, (now - t0) / ms), e = k < .5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2; fn(e); render(); k < 1 ? requestAnimationFrame(st) : res(); }; requestAnimationFrame(st); }); }
const wait = ms => new Promise(r => setTimeout(r, ms));
const isRed = (i, n) => v[i] + n >= 10;

// Highlight one slot position and draw the path the stylus should take.
function hl(i, n, up, boxOnly) {
  const x = X(i);
  $('hl').innerHTML = i == null ? '' : `<rect x="${x+36}" y="${yP(n)-14}" width="32" height="28" rx="4" fill="none" stroke="#ff9a3c" stroke-width="4"/>` +
    (boxOnly ? '' : `<path d="${up ? `M${x+78} ${yP(n)}V434H${x+13}V448` : `M${x+78} ${yP(n)}V${yP(0)+4}`}" fill="none" stroke="#ff9a3c" stroke-width="4" stroke-dasharray="2 9" stroke-linecap="round" marker-end="url(#ah)"/>`);
}

// ---------- pointer ----------
function pt(e) { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; return p.matrixTransform(svg.getScreenCTM().inverse()); }
function pick(p) {
  if (p.y < yP(10.4) || p.y > yP(-0.8)) return null;
  const g = tut && tut.target, r = (Y0 - p.y) / P;
  // In a lesson a touch anywhere near the boxed tooth counts as that tooth: a fingertip covers two or three rows.
  if (g && p.x > X(g.i) - 10 && p.x < X(g.i) + 100 && Math.abs(r - g.n) < 1.8) return { i: g.i, n: g.n };
  const i = Math.floor((p.x - M + 6) / CW); if (i < 0 || i >= NC) return null;
  const n = Math.round(r); return n >= (v[i] === 10 ? 0 : 1) && n <= 9 ? { i, n } : null;
}
// Touch: the page scrolls normally over the machine, except when the finger starts on a tooth.
svg.addEventListener('touchstart', e => { if (!busy && e.touches.length === 1 && pick(pt(e.touches[0]))) e.preventDefault(); }, { passive: false });
svg.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
svg.addEventListener('pointerdown', e => {
  if (busy) return; const p0 = pt(e), h = pick(p0); if (!h) return;
  if (tut) { const g = tut.target; if (!g) return; if (g.i !== h.i || g.n !== h.n) { say(`先照上面的卡片做：${place(g.i)}位的 ${g.n}（橘色框）。`); return; } }
  else hl();
  const red = isRed(h.i, h.n);
  if (red && h.i > 0 && v[h.i - 1] === 10) { say(`${place(h.i - 1)}位的小窗還亮著<span class="r">紅點</span>，彎鉤勾不到進位孔。先在${place(h.i - 1)}位的 0 往上推，把它交給左邊。`); return; }
  svg.setPointerCapture(e.pointerId); drag = { ...h, red, y0: p0.y, prog: 0 }; sty(X(h.i) + 52, yP(h.n));
  say(red ? `${place(h.i)}位的 ${h.n} 露出<span class="r">紅齒</span>：往上推到頂` : `${place(h.i)}位的 ${h.n} 是白齒：往下拉到底`);
});
svg.addEventListener('pointermove', e => {
  if (!drag) return; const d = (pt(e).y - drag.y0) / P, { i, n } = drag;
  if (!drag.red) { drag.prog = Math.min(Math.max(d, 0), n); disp[i] = v[i] + drag.prog; sty(X(i) + 52, yP(n) + drag.prog * P); if (d < -.6) say('白齒只能往下拉'); }
  else {
    drag.prog = Math.min(Math.max(-d, 0), 10 - n); disp[i] = v[i] - drag.prog; sty(X(i) + 52, yP(n) - drag.prog * P);
    if (d > .6) { drag.tried = true; say(`<span class="r">卡住了。</span>下面只剩 ${9 - v[i]} 格，不夠拉 ${n} 格。`); }
  }
  render();
});
async function endDrag() {
  if (!drag) return; const { i, n, red, prog, tried } = drag; drag = null; busy = true;
  const full = prog >= (red ? 10 - n : n) - .7;
  if (full) await stroke(i, n, red, prog, false);
  else { const s = disp[i]; await tween(t => { disp[i] = s + (v[i] - s) * t; }, 180); if (!tried) say('沒有拉到底，滑條回到原位。再試一次。'); }
  sty(0, 0, false); busy = false;
  if (tut) { if (full) tDone(); else if (tried && tut.step.try) tNext(); }
  else if (quiz && full) qCheck(i, n);
}
svg.addEventListener('pointerup', endDrag); svg.addEventListener('pointercancel', endDrag);

async function stroke(i, n, red, from, auto) {
  const d0 = v[i], x = X(i), shown = d => d === 10 ? '●' : d;
  if (!red) {
    await tween(t => { const p = from + (n - from) * t; disp[i] = v[i] + p; sty(x + 52, yP(n) + p * P); }, Math.max(140, (n - from) * 120));
    v[i] += n; disp[i] = v[i];
    const m = `<b>${place(i)}位 +${n}</b>　白齒往下拉 ${n} 格，${d0} → ${v[i]}`; say(m); addLog(m); update(); return;
  }
  const up = 10 - n;
  await tween(t => { const p = from + (up - from) * t; disp[i] = v[i] - p; sty(x + 52, yP(n) - p * P); }, Math.max(140, (up - from) * 120));
  v[i] -= up; disp[i] = v[i]; update();
  await tween(t => { sty(x + 52 - 39 * t, yP(10)); }, 260);
  const L = i - 1;
  if (L < 0) { await tween(t => { sty(x + 13, yP(10) + P * t); }, 240); const m = `<b>${place(i)}位 +${n}</b>　<span class="r">紅齒</span>往上推 ${up} 格，${shown(d0)} → ${v[i]}；左邊沒有滑條，進位<span class="r">溢位</span>`; say(m); addLog(m); return; }
  const s = disp[L]; await tween(t => { disp[L] = s + t; sty(x + 13, yP(10) + P * t); }, 300);
  v[L] += 1; disp[L] = v[L]; update();
  let m = `<b>${place(i)}位 +${n}</b>　<span class="r">紅齒</span>往上推 ${up} 格，${shown(d0)} → ${v[i]}；繞過彎鉤，${place(L)}位帶下一格`;
  if (v[L] === 10) m += `，出現<span class="r">紅點</span>`;
  addLog(m);
  if (v[L] === 10) {
    if (auto) { say(m); await wait(500); sty(X(L) + 52, yP(0)); await wait(350); await stroke(L, 0, true, 0, true); }
    else say(m + `。接著在${place(L)}位的 0 往上推到頂。`);
  } else say(m);
}

// ---------- guided lessons ----------
// c is the column counted from the right (0 = units). One idea per lesson.
const LESSONS = [
  { t: '白齒往下拉', set: 0, steps: [
    { c: 0, n: 2, tx: '先加 2。', sub: '在個位的 2 按住，往下拉到底。' },
    { c: 0, n: 3, tx: '再加 3。', sub: '在個位的 3 按住，往下拉到底。' },
    { replay: { set: 2, c: 0, n: 3 }, tx: '看裡面。', sub: '滑條下移 3 格，小窗從 2 變成 5。' },
    { tx: '2 + 3 = 5', sub: '拉幾格，就加幾。' } ] },
  { t: '一位一條', set: 0, steps: [
    { c: 2, n: 4, tx: '輸入 432。先放 4。', sub: '在百位的 4 往下拉到底。' },
    { c: 1, n: 3, tx: '再放 3。', sub: '在十位的 3 往下拉到底。' },
    { c: 0, n: 2, tx: '最後放 2。', sub: '在個位的 2 往下拉到底。' },
    { tx: '小窗是 432', sub: '一位數一條滑條，各拉各的。' } ] },
  { t: '紅齒往上推', set: 5, steps: [
    { tx: '個位現在是 5。', sub: '看槽口：5 到 9 露出紅齒。' },
    { c: 0, n: 7, try: 1, tx: '要加 7。先試試往下拉。', sub: '在個位的 7 往下拉，看會怎樣。' },
    { c: 0, n: 7, tx: '拉不動。改成往上推。', sub: '在個位的 7 往上推到頂，放手。' },
    { replay: { set: 5, c: 0, n: 7 }, tx: '看裡面。', sub: '往上 3 格是 −3；繞過彎鉤，十位下移 1 格是 +10。' },
    { tx: '5 − 3 + 10 = 12', sub: '紅齒往上推，進位自己完成。' } ] },
  { t: '白和紅混著來', set: 58, steps: [
    { c: 0, n: 7, own: 1, tx: '58 + 67。先加個位的 7。', sub: '看 7 的顏色，自己決定往哪邊。' },
    { c: 1, n: 6, own: 1, tx: '再加十位的 6。', sub: '十位現在是 6。看顏色。' },
    { tx: '58 + 67 = 125', sub: '白往下，紅往上。整台機器就這兩招。' } ] },
  { t: '遇到 9', set: 999, steps: [
    { c: 0, n: 1, tx: '999 + 1。', sub: '個位的 1 是紅齒，往上推到頂。' },
    { c: 1, n: 0, tx: '十位出現紅點，表示滿 10。', sub: '在十位的 0 往上推到頂，交給百位。' },
    { c: 2, n: 0, tx: '百位也滿了。', sub: '同樣在百位的 0 往上推到頂。' },
    { tx: '999 + 1 = 1000', sub: '紅點要一個一個親手交出去。' } ] },
];
let tut = null, quiz = null, done = 0, skipped = false, forced = false;
try { done = Math.min(LESSONS.length, +localStorage.getItem('adder-lesson') || 0); skipped = localStorage.getItem('adder-skip') === '1'; } catch (e) {}
const save = () => { try { localStorage.setItem('adder-lesson', done); } catch (e) {} };
const lock = on => { $('go').disabled = $('zero').disabled = $('nc').disabled = $('num').disabled = on; };
const dots = () => `<span class="dots">${LESSONS.map((_, k) => `<button data-l="${k}" class="${tut && tut.L === k ? 'on' : k < done ? 'ok' : ''}" aria-label="第 ${k + 1} 課">${k + 1}</button>`).join('')}</span>`;
function card(title, tx, sub, left, right) {
  $('card').innerHTML = `<div class="hd"><span class="ti">${title}</span>${dots()}</div><p class="tx">${tx}<small>${sub || ''}</small></p><div class="ac"><span>${left || ''}</span><span>${right || ''}</span></div>`;
}
$('card').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || busy) return;
  if (b.dataset.l) tLesson(+b.dataset.l);
  else ({ next: tNext, skip: () => { try { localStorage.setItem('adder-skip', '1'); } catch (e) {} tEnd(); }, quiz: qNew, hint: qHint, again: qAgain })[b.dataset.a]?.();
});
function tLesson(L) { quiz = null; lock(true); tut = { L, S: 0 }; if (NC !== 4) forced = true; $('nc').value = 4; build(); setState(LESSONS[L].set); setOp(0); $('log').innerHTML = ''; tStep(); }
async function tStep() {
  const L = LESSONS[tut.L], st = tut.step = L.steps[tut.S]; tut.target = null; hl();
  const title = `第 ${tut.L + 1} 課　${L.t}`, skip = `<button class="btn quiet" data-a="skip">跳過引導</button>`;
  if (st.replay) {
    card(title, st.tx, st.sub, skip); busy = true;
    const i = NC - 1 - st.replay.c, n = st.replay.n; setState(st.replay.set); setOp(88); await wait(700);
    SP = 3; sty(X(i) + 52, yP(n)); await wait(500); await stroke(i, n, isRed(i, n), 0, true); SP = 1;
    await wait(1400); sty(0, 0, false); setOp(0); busy = false; if (tut && tut.step === st) tNext();
  } else if (st.c != null) {
    const i = NC - 1 - st.c; tut.target = { i, n: st.n }; hl(i, st.n, !st.try && isRed(i, st.n), st.own);
    card(title, st.tx, st.sub, skip); say(st.own ? '橘色框是要按住的地方。往哪邊，看齒的顏色。' : '橘色框是要按住的地方，虛線是筆尖要走的路。');
  } else card(title, st.tx, st.sub, skip, `<button class="btn solid" data-a="next">${tut.S === L.steps.length - 1 ? (tut.L === LESSONS.length - 1 ? '完成' : '下一課') : '下一步'}</button>`);
}
function tDone() { if (tut.step.try) tut.S++; tut.target = null; hl(); const t = tut; setTimeout(() => { if (tut === t) tNext(); }, 900); }
function tNext() {
  if (++tut.S < LESSONS[tut.L].steps.length) return tStep();
  done = Math.max(done, tut.L + 1); save();
  tut.L + 1 < LESSONS.length ? tLesson(tut.L + 1) : tEnd();
}
function tEnd() {
  tut = null; hl(); lock(false); if (forced) { forced = false; $('nc').value = 6; } build(); setOp(40);
  card('自由練習', '自己加加看。', '拖動槽口，或在旁邊輸入數字看示範。上面的 1–5 可以重看任何一課。', `<button class="btn solid" data-a="quiz">出一題</button>`);
  say('白齒往下拉到底；露出紅齒就往上推到頂。');
}

// ---------- practice questions ----------
function qNew() {
  const r = () => 11 + Math.floor(Math.random() * 889); const a = r(), b = r();
  quiz = { a, b, pend: String(b).split('').reverse().map(Number) }; setState(a); hl(); qCard();
}
function qCard(msg) {
  card('練習題', `${quiz.a} + ${quiz.b} = ？`, msg || `機器上已經是 ${quiz.a}。把 ${quiz.b} 加上去。`,
    `<button class="btn" data-a="hint">提示</button><button class="btn" data-a="again">重來</button>`, `<button class="btn" data-a="quiz">換一題</button>`);
}
function qAgain() { quiz.pend = String(quiz.b).split('').reverse().map(Number); setState(quiz.a); hl(); qCard(); }
function qHint() {
  let i = v.lastIndexOf(10), n = 0;
  if (i < 0) { const c = quiz.pend.findIndex(x => x > 0); if (c < 0) return qCard('數字都加過了，但答案不對。按「重來」再試一次。'); i = NC - 1 - c; n = quiz.pend[c]; }
  hl(i, n, isRed(i, n)); say(`${place(i)}位的 ${n}：${isRed(i, n) ? '<span class="r">紅齒</span>，往上推到頂' : '白齒，往下拉到底'}。`);
}
function qCheck(i, n) {
  const c = NC - 1 - i; if (n && quiz.pend[c] === n) quiz.pend[c] = 0;
  if (val() === quiz.a + quiz.b && !v.includes(10)) card('練習題', `${quiz.a} + ${quiz.b} = ${quiz.a + quiz.b}`, '答對了。', '', `<button class="btn solid" data-a="quiz">下一題</button>`);
  else if (v.includes(10)) qCard('有一位出現紅點，先把它交給左邊。');
}

// ---------- side controls ----------
$('op').addEventListener('input', () => setOp());
$('nc').value = NC; $('nc').addEventListener('change', () => { if (!busy) { build(); if (!tut) tEnd(); } else $('nc').value = NC; });
const num = $('num'); num.addEventListener('input', () => { num.value = num.value.replace(/\D/g, '').slice(0, NC); });
num.addEventListener('keydown', e => { if (e.key === 'Enter') $('go').click(); });
$('go').addEventListener('click', async () => {
  const s = num.value.replace(/\D/g, '').slice(0, NC); if (!s || busy) return;
  busy = true; lock(true); hl(); addLog(`加入 <b>${Number(s).toLocaleString('zh-TW')}</b>`);
  for (let i = NC - 1; i >= 0; i--) if (v[i] === 10) { sty(X(i) + 52, yP(0)); await wait(350); await stroke(i, 0, true, 0, true); }
  const ds = s.padStart(NC, '0').split('').map(Number);
  for (let i = NC - 1; i >= 0; i--) { const n = ds[i]; if (!n) continue; sty(X(i) + 52, yP(n)); await wait(380); await stroke(i, n, isRed(i, n), 0, true); await wait(220); }
  sty(0, 0, false); busy = false; lock(false); num.value = '';
});
$('zero').addEventListener('click', async () => {
  if (busy) return; busy = true; hl(); const s = disp.slice();
  await tween(t => { barY = 1104 - (1104 - BOT) * t; for (let i = 0; i < NC; i++) disp[i] = Math.min(s[i], (barY - BOT) / P); }, 700);
  v.fill(0); disp.fill(0); update();
  await tween(t => { barY = BOT + (1104 - BOT) * t; }, 400);
  addLog('<b>歸零</b>　鋼絲把所有滑條推回頂端'); say('已歸零。'); busy = false;
});

// ---------- figures under the machine ----------
// A small window on the same drawing: vals are slider values from left to right.
let mk = 0;
function stripLine(i, d) {
  const x = X(i); let nl = '', nr = '', tx = '';
  for (let u = 0; u <= 19; u++) nl += notchL(x, yP(u));
  for (let u = 10; u <= 19; u++) nr += notchR(x, yP(u));
  for (let k = 0; k <= 9; k++) tx += `<text x="${x+84}" y="${yP(12+k)+8}" class="ld">${k}</text>`;
  return `<g transform="translate(0 ${d * P})" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="${x+34}" y="${yP(23.6)}" width="90" height="${24.2*P}" rx="4" style="fill:var(--mat)"/>
<rect x="${x+35}" y="${yP(19)-15}" width="33" height="${10*P}" fill="${RED}" stroke="none"/><path d="M${x+68} ${yP(19)-15}V${yP(0)+15}" stroke-width="1"/>
<path d="${nl}${nr}" style="fill:var(--mat)"/>${tx}<circle cx="${x+84}" cy="${yP(22)}" r="8" fill="${RED}" stroke="none"/></g>`;
}
// Figures are fine line drawings of the same geometry: the part seen through a slot or window is drawn at full
// strength, the rest of the slider faintly, as if the cover were tracing paper.
function mini(vals, labs, extra = '') {
  const n = vals.length, id = 'mk' + (++mk), idx = vals.map((_, i) => i), sl = idx.map(i => stripLine(i, vals[i])).join('');
  return `<svg viewBox="${X(0) - 8} 372 ${n * CW + 46} 436" aria-hidden="true"><defs><clipPath id="${id}">${idx.map(i => `<path d="${slotD(i)}"/><circle cx="${X(i)+84}" cy="400" r="15"/>`).join('')}</clipPath></defs>
<g opacity=".3">${sl}</g><g clip-path="url(#${id})">${sl}</g>
${idx.map(i => `<path d="${slotD(i)}" fill="none" stroke="currentColor" stroke-width="2.6"/><circle cx="${X(i)+84}" cy="400" r="15" fill="none" stroke="currentColor" stroke-width="2.6"/>` +
    Array.from({ length: 10 }, (_, k) => `<text x="${X(i)+30}" y="${yP(k)+6.5}" class="ll">${k}</text>`).join('') + `<text x="${X(i)+52}" y="798" class="lp">${labs[i]}</text>`).join('')}${extra}</svg>`;
}
const pen = (x, y) => `<g transform="translate(${x} ${y})">${STY}</g>`;
const arr = d => `<path d="${d}" fill="none" stroke="#ff9a3c" stroke-width="5" stroke-linecap="round" stroke-linejoin="round" marker-end="url(#ah)"/>`;
const figure = (svg, b, cap) => `<figure>${svg}<figcaption><b>${b}</b>${cap}</figcaption></figure>`;
function figs() {
  const x = X(0), lead = (y, x1, t, end) => `<path d="M${x1} ${y}H${end ? x + 20 : x + 138}" fill="none" stroke="currentColor" stroke-width="1.5"/><text x="${end ? x + 14 : x + 144}" y="${y + 6}" class="fl" ${end ? 'text-anchor="end"' : ''}>${t}</text>`;
  $('figA').innerHTML = `<figure><svg viewBox="${x - 150} 36 520 760" role="img" aria-label="一條滑條：左緣白齒與紅齒，中間數字與紅點，右緣進位孔">${stripLine(0, 0)}
${lead(yP(4.5), x + 40, '白齒 0–9', 1)}${lead(yP(14.5), x + 40, '紅齒 10–19', 1)}
${lead(yP(22), x + 94, '紅點：滿 10')}${lead(yP(17), x + 94, '')}<text x="${x + 144}" y="${yP(17) - 4}" class="fl">數字 0–9</text><text x="${x + 144}" y="${yP(17) + 20}" class="fl">從小窗看出去</text>
${lead(yP(12.5), x + 126, '')}<text x="${x + 144}" y="${yP(12.5) - 4}" class="fl">進位孔</text><text x="${x + 144}" y="${yP(12.5) + 20}" class="fl">給右邊的彎鉤勾</text>
</svg>
<figcaption>齒在左緣、數字在中間、進位孔在右緣。整片往下移一格，三樣東西都跟著下移一格。</figcaption></figure>`;
  $('figB').innerHTML = [[0, '全部是白齒', '每個數都可以直接往下拉。'], [5, '5 到 9 變紅', '剩 4 格，加 5 以上會超過 9。'], [9, '1 到 9 全紅', '已經到底，加什麼都要進位。']]
    .map(([d, b, c]) => figure(mini([d], [`小窗 ${d}`]), b, c)).join('');
  const u = X(1);
  $('figC').innerHTML =
    figure(mini([0, 5], ['十', '個'], pen(u + 52, yP(7))), '① 筆尖放在 7', '個位是 5，槽口 7 露出紅齒。') +
    figure(mini([0, 2], ['十', '個'], arr(`M${u + 78} ${yP(7)}V${yP(10) + 6}`) + pen(u + 52, yP(10))), '② 往上推 3 格到頂', '個位滑條上移 3 格：5 變 2。') +
    figure(mini([1, 2], ['十', '個'], arr(`M${u + 52} 434H${u + 13}V${yP(9) - 16}`) + pen(u + 13, yP(9))), '③ 往左，再往下一格', '筆尖落進十位的進位孔，帶下一格：0 變 1。答案 12。');
}

build(); figs();
done >= LESSONS.length || skipped ? tEnd() : tLesson(done);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(render);
}
