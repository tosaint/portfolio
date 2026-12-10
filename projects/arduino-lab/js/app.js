/* ================= 頁面 App ================= */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const S3 = Scene3D;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

let L = 0, SI = 0, mode = 'build', view = 'build', UNIT = 'U0', CH = null;
/* 第 6 單元用哪一顆驅動：L298N 模組或 L293D 晶片（記在這台瀏覽器，連結也帶著） */
let DRIVER = 'l298n';
try { if (localStorage.getItem('lab-driver') === 'l293d') DRIVER = 'l293d'; } catch (e) {}
if (/-L293D$/i.test(decodeURIComponent(location.hash || ''))) DRIVER = 'l293d';
UNIT_LESSONS.U6 = u6Lessons(DRIVER);
const ckey = () => CH ? 'CH:' + CH.id : LESSONS[L].id;
let BR = false;                 // brief: a practice lesson showing its task card, steps still hidden
const hintLv = {};              // lesson id → hints opened so far (1 wiring table, 2 steps, 3 code)
const curS = () => BR ? -1 : SI;
const tierOf = l => TIER[LESSONS[l].id] || 1;
let LESSONS = UNIT_LESSONS.U0;
const edits = {};            // lesson id → edited code
const built = new Map();     // id → { kind, obj, spec }
let anims = [];
let fault = false;
const R = { floor: 0, motV2: 0, light: .7, knob: .5, dinoLight: .9, batOn: true, car: true, motV: 0, m: null, hw: null, running: true, speed: 1, err: null, dist: 20, noObs: false, ser: '', ts: true, vPrev: 0, lastLine: 0, stepFlash: 0 };

/* ---------- which items exist at lesson l, step s ---------- */
function stateAt(l, s) {
  if (CH) return { ids: DRIVER === 'l293d' && !CH.dbg && UNIT === 'U6' ? rig293(CH.rig) : CH.rig.slice(), usb: true, gate: !!CH.gate, enaOff: !!CH.enaOff, car: !!CH.car, variant: null };
  const ids = [], st = { usb: false, gate: false, variant: null, enaOff: false, car: false };
  for (let i = 0; i <= l; i++) {
    const steps = LESSONS[i].steps, last = i < l ? steps.length - 1 : s;
    for (let k = 0; k <= last; k++) {
      const x = steps[k];
      (x.add || []).forEach(id => { if (!ids.includes(id)) ids.push(id); });      // an introduction may already have put a part on the desk
      (x.remove || []).forEach(id => { const i = ids.indexOf(id); if (i >= 0) ids.splice(i, 1); });
      if (x.usb) st.usb = true;
      if (x.usbOff) st.usb = false;
      if (x.gate) st.gate = true;
      if (x.enaOff) st.enaOff = true;
      if (i === l && x.car) st.car = true;
      if (i === l && x.variant) st.variant = x.variant;
    }
  }
  // 2-0 的錯誤示範：把正確接法裡的零件換掉
  const cur = LESSONS[l].steps[s];
  if (cur && cur.faults && typeof BB_FAULTS !== 'undefined') {
    const sw = BB_FAULTS[bbFault].swap;
    for (const from in sw) { const i = ids.indexOf(from); if (i < 0) continue; if (sw[from]) ids[i] = sw[from]; else ids.splice(i, 1); }
  }
  st.ids = ids; return st;
}
function lessonCode(l = L, s = SI) {
  if (CH) return edits[ckey()] !== undefined ? edits[ckey()] : CH.code;
  const id = LESSONS[l].id;
  if (edits[id] !== undefined) return edits[id];
  const st = stateAt(l, s);
  return st.variant ? VARIANT[st.variant] : CODE[id];
}

/* ---------- scene sync ---------- */
function specOf(id) {
  const o = UNIT === 'U6' && DRIVER === 'l293d' && OVR293[id] || {};      // the L293D takes columns 3–10, so the button moves over
  if (PARTS[id]) return Object.assign({ id, kind: 'part' }, PARTS[id], o);
  if (WIRES[id]) return Object.assign({ id, kind: 'wire' }, WIRES[id], o, id === 'echo' && fault ? { loose: true } : {});
  return null;
}
function partsMap() { const o = {}; for (const [id, b] of built) if (b.kind === 'part') o[id] = b.obj; return o; }
function makeItem(spec) {
  if (spec.kind === 'part') {
    const obj = S3.build[spec.type](spec);
    S3.partsGroup.add(obj.group); return { kind: 'part', obj, spec };
  }
  const w = Object.assign({}, spec);
  const obj = S3.build.wire(w, partsMap());
  if (spec.loose) {
    // pulled half out of its hole: lift the breadboard end
    obj.hB.position.y += 7; obj.hB.position.x += 1.2; obj.hB.rotation.z = -.18;
  }
  S3.partsGroup.add(obj.group); return { kind: 'wire', obj, spec };
}
function dropItem(id) {
  const b = built.get(id); if (!b) return;
  S3.partsGroup.remove(b.obj.group);
  b.obj.group.traverse(o => { if (o.geometry) o.geometry.dispose(); });
  built.delete(id);
}
function sync(animate) {
  const st = stateAt(L, curS());
  const want = new Set(st.ids);
  for (const id of [...built.keys()]) if (!want.has(id)) dropItem(id);
  const fresh = new Set(animate && !BR ? (LESSONS[L].steps[SI].add || []) : []);
  anims = [];
  // parts before wires, since wires can plug into part sockets
  const order = st.ids.filter(id => PARTS[id]).concat(st.ids.filter(id => WIRES[id]));
  for (const id of order) {
    let b = built.get(id);
    if (b && b.kind === 'wire' && !!b.spec.loose !== (id === 'echo' && fault)) { dropItem(id); b = null; }
    if (!b) { b = makeItem(specOf(id)); built.set(id, b); }
    if (b.kind === 'wire') S3.setWireGrow(b.obj, 1);
    else b.obj.group.position.y = 0;
    if (fresh.has(id)) anims.push({ b, t: 0, dur: b.kind === 'wire' ? .9 : .7 });
  }
  for (const a of anims) { if (a.b.kind === 'wire') S3.setWireGrow(a.b.obj, 0); else a.b.obj.group.position.y = 26; }
  S3.usb.visible = st.usb;
  const sv = built.get('sv'); if (sv) sv.obj.gate.visible = st.gate;
  const dv = built.get('drv'); if (dv) dv.obj.jumperA.visible = !st.enaOff;
  document.querySelectorAll('.u6only').forEach(e => e.hidden = !built.has('mot'));
  $('#spdNote').hidden = !built.has('us');
  $('#lightBox').hidden = !built.has('ldr') || !!(CH && CH.dino); $('#knobBox').hidden = !built.has('pot'); $('#dinoBox').hidden = !(CH && CH.dino);
  $('#irBox').hidden = !built.has('ir');
  $('#faultRow').hidden = !built.has('us'); $('#obsBox').hidden = !built.has('us'); $('#btnBox').hidden = !built.has('btn');
  S3.uno.userData.usb = st.usb;
  const showObs = st.usb && built.has('us');
  S3.obstacle.visible = showObs && !R.noObs; S3.ruler.visible = showObs;
  placeObstacle();
  if (R.hw) R.hw.c = makeCircuit();
}
function placeObstacle() {
  const us = built.get('us'); if (!us) return;
  const o = us.obj;
  S3.obstacle.position.set(o.cx, 0, o.faceZ - R.dist * 10 - 1);
  S3.ruler.position.set(o.cx, .35, o.faceZ - 500);
}
function makeCircuit() {
  const parts = [], wires = [];
  for (const [id, b] of built) {
    if (b.kind === 'part') {
      const pins = Object.assign({}, b.obj.pins);
      if (b.obj.sockets) for (const n in b.obj.sockets) pins[n] = 'P:' + id + '.' + n;
      parts.push({ id, type: b.spec.type, pins, color: b.spec.color, ohm: b.spec.ohm, pressed: id === 'btn' && R.btnDown });
    } else wires.push({ from: b.spec.from, to: b.spec.to, loose: !!b.spec.loose });
  }
  const keyOf = id => id.startsWith('P:') ? id : holePos(id).key;
  return Circuit.build(parts, wires, keyOf);
}

/* ---------- markers & labels ---------- */
const labelsEl = $('#labels');
let labels = [];
function setLabels(list) {
  labelsEl.innerHTML = ''; labels = [];
  list.forEach((it, i) => { const d = document.createElement('div'); d.className = 'lb' + (it.u ? ' u' : ''); d.textContent = it.text; labelsEl.appendChild(d); const o = it.o !== undefined ? it.o : 12 + (list.length > 3 ? (i % 4) * 22 : list.length > 2 ? (i % 2) * 22 : 0); labels.push({ el: d, p: it.p, o }); d.style.setProperty('--o', o + 'px'); });
}
function stepMarks() {
  S3.clearMarkers();
  if (BR) { setLabels([]); return; }
  const st = LESSONS[L].steps[SI];
  const list = [];
  if (mode === 'build') {
    for (const h of st.mk || []) {
      const sm = /^([PS]):(\w+)\.(\w+)$/.exec(h), sb = sm && built.get(sm[2]), sg = sb && (sm[1] === 'P' ? sb.obj.sockets : sb.obj.spots), so = sg && sg[sm[3]];
      if (sm) { if (so) { S3.marker(V(so.x, so.y, so.z)); list.push({ p: V(so.x, so.y + 2, so.z), text: (st.lab && st.lab[h]) || sm[3], u: true, o: 12 + list.length * 24 }); } continue; }
      const hp = holePos(h); if (!hp) continue;
      S3.marker(V(hp.x, hp.y, hp.z));
      const t = (st.lab && st.lab[h]) || holeName(h);
      list.push({ p: V(hp.x, hp.y + (hp.kind === 'uno' ? 2 : 1), hp.z), text: t, u: hp.kind === 'uno' });
    }
    if (st.strips) stripHints(list);
    if (st.faults) { const f = BB_FAULTS[bbFault]; for (const h of f.mk) { const hp = holePos(h); if (!hp) continue; S3.marker(V(hp.x, hp.y, hp.z), bbFault === 'ok' ? 0x2f9a5b : 0xc8452e); list.push({ p: V(hp.x, hp.y + 1, hp.z), text: f.lab[h] || holeName(h), u: bbFault !== 'ok' }); } }
    if (st.pick && pickKey) { for (const h of ALL_HOLES) { const hp = holePos(h); if (hp.key === pickKey) S3.marker(V(hp.x, hp.y, hp.z), 0x2d6fd6); } const hp = holePos(pickHole); list.push({ p: V(hp.x, hp.y + 1, hp.z), text: pickHole.length > 4 ? holeName(pickHole) : pickHole, u: true }); }
  }
  setLabels(list);
}
function stripHints(list) {
  const mk = (x1, x2, z1, z2, col) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x2 - x1) + 2.2, .3, Math.abs(z2 - z1) + 2.2), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: .35, depthWrite: false }));
    m.position.set((x1 + x2) / 2, BB.h + .3, (z1 + z2) / 2); S3.markers.add(m);
  };
  mk(colX(15), colX(15), rowZ('a'), rowZ('e'), 0x2f9a5b);
  mk(colX(15), colX(15), rowZ('f'), rowZ('j'), 0x2d6fd6);
  mk(colX(2), colX(30), BB.cz + RAILZ['B+'], BB.cz + RAILZ['B+'], 0xd8483b);
  mk(colX(2), colX(30), BB.cz + RAILZ['B-'], BB.cz + RAILZ['B-'], 0x3d6fd0);
  list.push({ p: V(colX(15), BB.h + 1, rowZ('a')), text: '15 欄 a–e 相通' });
  list.push({ p: V(colX(15), BB.h + 1, rowZ('j')), text: 'f–j 另一組' });
  list.push({ p: V(colX(23), BB.h + 1, BB.cz + RAILZ['B+']), text: '＋ 軌整排相通', u: true });
}

/* ---------- build panel ---------- */
const ltabs = $('#ltabs');
function buildTabs() {
  ltabs.innerHTML = ''; ltabs.style.gridTemplateColumns = `repeat(${LESSONS.length}, minmax(0, 1fr))`;
  LESSONS.forEach((ls, i) => {
    const b = document.createElement('button'); b.type = 'button';
    const wk = weekOf(ls.id);
    b.innerHTML = `<b>${ls.id}${wk.core ? '' : '<i>延伸</i>'}</b><span>${esc(ls.t)}</span>`;
    b.title = `${ls.id} ${ls.t} · ${ls.te} · ${weekTag(ls.id)[0]}`;
    b.addEventListener('click', () => go(i, mode === 'run' ? LESSONS[i].steps.length - 1 : 0, true));
    ltabs.appendChild(b);
  });
}
buildTabs();
function codeLines(code) { return code.split('\n'); }
function linkedLines(code, pats) {
  const lines = codeLines(code), out = [];
  if (!pats) return out;
  lines.forEach((ln, i) => { if (pats.some(p => new RegExp(p).test(ln))) out.push(i + 1); });
  return out;
}
/* 「認識零件」的步驟（intro）另外編號，原本的 STEP 編號和連結都不變 */
function stepNo(l, s) {
  const steps = LESSONS[l].steps, intro = !!steps[s].intro;
  let n = 0, N = 0; steps.forEach((x, i) => { if (!!x.intro === intro) { N++; if (i <= s) n++; } });
  const p2 = v => String(v).padStart(2, '0');
  return { intro, n, N, tag: intro ? 'i' + n : String(n), text: `${intro ? '認識零件 INTRO' : 'STEP'} ${p2(n)} / ${p2(N)}`, zh: intro ? `認識零件 ${n}` : `第 ${n} 步` };
}
function stepIdx(ls, tag) {
  const intro = /^i/i.test(tag), n = +String(tag).replace(/^i/i, ''); let k = 0, last = 0;
  for (let i = 0; i < ls.steps.length; i++) if (!!ls.steps[i].intro === intro) { last = i; if (++k === n) return i; }
  return intro || n > 1 ? last : 0;
}
const tbHtml = tb => `<table><thead><tr>${tb.h.map(x => `<th>${mdc(x)}</th>`).join('')}</tr></thead><tbody>${tb.r.map(r => `<tr>${r.map(x => `<td>${mdc(x)}</td>`).join('')}</tr>`).join('')}</tbody></table>${tb.cap ? `<p>${mdc(tb.cap[0])}<small>${mdc(tb.cap[1])}</small></p>` : ''}`;
function stepCardHtml(l, i) {
  const ls = LESSONS[l], st = ls.steps[i];
  const code = lessonCode(l, i), ll = linkedLines(code, st.code), lines = codeLines(code);
  return `<section class="stp" data-i="${i}">
    <div class="numrow"><p class="num">${stepNo(l, i).text}</p><button type="button" class="qrb" data-qr="${i}" title="這一步的連結與 QR code">QR · 連結 Link</button></div>
    <h2>${esc(st.t)}<span>${esc(st.te)}</span></h2>
    ${st.p && st.p.length ? `<ul class="parts">${st.p.map(p => `<li>${esc(p[0])}${p[1] ? `<small>${esc(p[1])}</small>` : ''}${p[2] ? `<small>× ${p[2]}</small>` : ''}</li>`).join('')}</ul>` : ''}
    <div class="blk how"><b>做法 · HOW</b><span>${esc(st.d)}<span class="e">${esc(st.de)}</span></span></div>
    ${st.wg ? `<div class="swg" data-wg="${st.wg}"></div>` : ''}
    ${(Array.isArray(st.tb) ? st.tb : st.tb ? [st.tb] : []).map(t => `<div class="stb">${t.title ? `<b>${mdc(t.title[0])}<small>${mdc(t.title[1])}</small></b>` : ''}${tbHtml(t)}</div>`).join('')}
    ${st.link ? `<div class="slink"><a class="btn" href="${esc(st.link[0])}" target="_blank" rel="noopener">${esc(st.link[1])} ↗<small>${esc(st.link[2])}</small></a></div>` : ''}
    ${ll.length ? `<div class="ide snipide"><div class="ide-bar"><button type="button" class="ide-rb" data-view="run" title="Verify" aria-label="Verify"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="ide-rb" data-view="run" title="Upload" aria-label="Upload"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ide-board"><span>Arduino UNO R4 WiFi</span><i>▾</i></div></div><div class="ide-tabs"><span class="on">${esc(ls.id)}.ino</span><button type="button" data-view="code">完整程式 Full code →</button></div><div class="cv">${ll.map((n, k) => `${k && n !== ll[k - 1] + 1 ? '<span class="ln gap"><i></i>⋯</span>' : ''}<span class="ln lk"><i>${n}</i>${hlLine(lines[n - 1].replace(/\s+$/, ''), 0) || ' '}</span>`).join('')}</div><div class="ide-status"><span>Ln ${ll[0]}, Col 1</span><span>這一步用到的行 Lines for this step</span></div></div>` : ''}
    <div class="blk ok"><b>檢查 · CHECK</b><span>${esc(st.c)}<span class="e">${esc(st.ce)}</span></span></div>
    <div class="blk warn"><b>常見狀況 · WATCH OUT</b><span>${esc(st.w)}<span class="e">${esc(st.we)}</span></span></div>
    ${st.run ? `<button type="button" class="btn acc runcta" data-run="${i}">${ls.id === '6-0' ? '▶ 打開電池，看它轉 Switch on and watch' : '▶ 執行這支程式 Run it'}</button>` : ''}
  </section>`;
}
let listKey = '';
function renderBuild() {
  const ls = LESSONS[L], st = ls.steps[SI], N = ls.steps.length, tier = tierOf(L);
  $('#goal').innerHTML = `<b>${esc(ls.id)} ${esc(TIER_NAME[tier][0])}</b><i class="wk${weekOf(ls.id).core ? ' core' : ''}" title="${weekTag(ls.id)[1]}">${weekTag(ls.id)[0]}</i>${esc(ls.goal)}<span>${esc(ls.goale)}</span>`;
  $('#brief').hidden = !BR;
  renderIpo(); renderDrvPick();
  $('#vids').innerHTML = vidCards(ls.video);
  const list = $('#stepList');
  if (BR) {
    renderBrief();
    list.innerHTML = ''; listKey = '';
    $('#capn').textContent = `${ls.id} · ${TIER_NAME[tier][0]}`; $('#capt').textContent = ls.t;
    $('#dots').innerHTML = '';
    $('#prev').disabled = L === 0;
    const lastL = L === LESSONS.length - 1;
    $('#next').textContent = lastL ? '完成 Done' : `下一課 ${LESSONS[L + 1].id} →`; $('#next').disabled = lastL;
    return;
  }
  // every step of the lesson is on the page; scrolling (or Next) moves the 3D view from one to the next
  const key = `${UNIT}|${ls.id}|${edits[ls.id] === undefined ? '' : edits[ls.id].length}`;
  if (key !== listKey) {
    listKey = key;
    list.innerHTML = (tier >= 2 ? '<button type="button" class="qrb" id="toBrief" style="margin-bottom:12px">← 回到任務卡 Back to the task</button>' : '') + ls.steps.map((x, i) => stepCardHtml(L, i)).join('');
    list.querySelectorAll('.swg').forEach(el => { const w = el.dataset.wg; if (WIDGETS[w]) WIDGETS[w](el); else if (w.startsWith('ide:')) ideWidget(el); });
  }
  list.querySelectorAll('.stp').forEach(c => { c.classList.toggle('on', +c.dataset.i === SI); c.classList.toggle('done', +c.dataset.i < SI); });
  $('#capn').textContent = `${ls.id} · ${stepNo(L, SI).text}`;
  $('#capt').textContent = st.t;
  const dots = $('#dots'); dots.style.gridTemplateColumns = `repeat(${N}, minmax(0, 1fr))`;
  dots.innerHTML = ls.steps.map((x, i) => `<button type="button" data-i="${i}" class="${i < SI ? 'done' : ''}" ${i === SI ? 'aria-current="step"' : ''} title="${esc(x.t)}">${stepNo(L, i).tag}</button>`).join('');
  $('#prev').disabled = L === 0 && SI === 0;
  const lastAll = L === LESSONS.length - 1 && SI === N - 1;
  $('#next').textContent = SI < N - 1 ? '下一步 Next →' : lastAll ? '完成 Done' : `下一課 ${LESSONS[L + 1].id} →`;
  $('#next').disabled = lastAll;
}

/* ---------- 程式分頁：整支程式，標出目前這一步對應的行 ---------- */
function renderCodePane() {
  const ls = LESSONS[L], id = ls.id, tier = tierOf(L), lv = hintLv[id] || 0, box = $('#pCode');
  let h = `<div class="numrow"><p class="num">${esc(id)}.ino · 程式 SKETCH</p>${tier >= 2 && lv < 3 ? '' : '<button type="button" class="qrb" id="pcCopy">複製 Copy</button>'}</div>`;
  if (tier >= 2 && lv < 3) {
    const bc = blankCode(L);
    h += `<p class="note">${tier === 3 ? '這一題的程式要自己寫。真的卡住了，再打開完整程式。' : '這一課有幾行要自己填。真的卡住了，再打開完整程式。'}<br>${tier === 3 ? 'This sketch is yours to write. Open the full code only when really stuck.' : 'A few lines here are yours to fill in. Open the full code only when really stuck.'}</p>`;
    if (tier === 2 && bc.n) h += `<div class="snip fill"><b>程式填空 · ${esc(id)}.ino · 填 ${bc.n} 行</b><pre>${bc.html}</pre></div>`;
    h += '<button type="button" class="btn" id="pcHint" style="width:100%">提示 3：完整程式並執行 Full code, and run</button>';
  } else {
    const code = lessonCode(), link = new Set(BR ? [] : linkedLines(code, ls.steps[SI].code));
    let off = 0;
    h += `<div class="ide"><div class="ide-bar"><button type="button" class="ide-rb" data-view="run" title="Verify" aria-label="Verify"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><button type="button" class="ide-rb" data-view="run" title="Upload" aria-label="Upload"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg></button><div class="ide-board"><span>Arduino UNO R4 WiFi</span><i>▾</i></div></div><div class="ide-tabs"><span class="on">${esc(id)}.ino</span></div><div class="cv">${code.split('\n').map((ln, i) => { const r = `<span class="ln${link.has(i + 1) ? ' lk' : ''}"><i>${i + 1}</i>${hlLine(ln, off) || ' '}</span>`; off += ln.length + 1; return r; }).join('')}</div><div class="ide-status"><span>Ln 1, Col 1</span><span>Arduino UNO R4 WiFi on COM3</span></div></div>
      <p class="note">${link.size ? `黃色標出的是「${esc(ls.steps[SI].t)}」這一步用到的行。` : '這一步沒有對應的程式行。'}按下面的「下一步」，3D 接線和標記會一起換。<br>${link.size ? 'Yellow marks the lines this step uses. ' : 'No lines belong to this step. '}Press Next below and the wiring and the marks move together.</p>
      <button type="button" class="btn acc" data-view="run" style="width:100%">▶ 執行這支程式 Run it</button>`;
  }
  box.innerHTML = h;
}
$('#pCode').addEventListener('click', e => {
  if (e.target.closest('#pcCopy')) { try { navigator.clipboard.writeText(lessonCode()); e.target.closest('#pcCopy').textContent = '已複製 Copied'; } catch (x) {} }
  if (e.target.closest('#pcHint')) { hintLv[LESSONS[L].id] = 3; setMode('run'); }
});

/* ---------- 捲動和步驟同步 ---------- */
let scrollLock = 0, quietGo = false, lastCand = -1;
const isFull = () => $('#app').classList.contains('full');
const headEl = () => getComputedStyle($('#phead')).display === 'contents' || isFull() ? $('#vtabs') : $('#phead');
// where the sticky header's lower edge sits once it is pinned
function pinnedLine() {
  if (isFull()) return $('#pbody').getBoundingClientRect().top;
  const el = headEl(); return (parseFloat(getComputedStyle(el).top) || 0) + el.offsetHeight;
}
function scrollBody(dy, smooth) {
  if (Math.abs(dy) < 2) return;
  scrollLock = performance.now() + (smooth ? 900 : 120);
  const o = { top: dy, behavior: smooth && !matchMedia('(prefers-reduced-motion: reduce)').matches ? 'smooth' : 'auto' };
  if (isFull()) $('#pbody').scrollBy(o); else window.scrollBy(o);
}
function scrollToStep(smooth) {
  const c = SI > 0 && $(`#stepList .stp[data-i="${SI}"]`);
  if (c) { scrollBody(c.getBoundingClientRect().top - pinnedLine() - 12, smooth); return; }
  const top = $('#pbody').getBoundingClientRect().top - pinnedLine();
  if (top < 0) scrollBody(top, smooth);                 // first step: only ever scroll back up to the lesson's heading
}
function candidate() {
  const line = headEl().getBoundingClientRect().bottom + (innerWidth > 860 ? 130 : 70);
  let k = 0; document.querySelectorAll('#stepList .stp').forEach((c, i) => { if (c.getBoundingClientRect().top <= line) k = i; });
  return k;
}
let syncQ = false;
function onScroll() {
  if (syncQ) return; syncQ = true;
  requestAnimationFrame(() => {
    syncQ = false;
    return;      // steps are folded cards now: a tap, the dots or Next moves on, scrolling does not
    if (view !== 'build' || mode !== 'build' || BR || CH || !$('#stepList .stp')) return;
    const app = $('#app').getBoundingClientRect(); if (app.bottom < innerHeight * .5 || app.top > innerHeight * .6) return;
    const k = candidate();
    if (performance.now() < scrollLock) { lastCand = k; return; }
    if (k === lastCand) return;                         // a step picked by hand stays until the scroll moves on to another
    lastCand = k;
    if (k !== SI) { quietGo = true; go(L, k, true); quietGo = false; }
  });
}
addEventListener('scroll', onScroll, { passive: true }); $('#pbody').addEventListener('scroll', onScroll, { passive: true });
$('#stepList').addEventListener('click', e => {
  if (e.target.closest('#toBrief')) { hintLv[LESSONS[L].id] = 1; go(L, 0, false); return; }
  const c = e.target.closest('.stp'); if (!c) return;
  const i = +c.dataset.i, qr = e.target.closest('[data-qr]'), run = e.target.closest('[data-run]');
  if (e.target.closest('.swg, a, [data-view]') && i === SI) return;
  if (i !== SI) { quietGo = !!(qr || run); go(L, i, true); quietGo = false; }
  if (run) setMode('run'); else if (qr) openQr();
});
$('#dots').addEventListener('click', e => { const b = e.target.closest('button'); if (b) go(L, +b.dataset.i, true); });
$('#prev').addEventListener('click', () => { if (SI > 0 && !BR) go(L, SI - 1, false); else if (L > 0) go(L - 1, LESSONS[L - 1].steps.length - 1, false); });
$('#next').addEventListener('click', () => { if (SI < LESSONS[L].steps.length - 1 && !BR) go(L, SI + 1, true); else if (L < LESSONS.length - 1) go(L + 1, 0, true); });

function go(l, s, animate) {
  if (CH && CH.batOff) setBat(true);
  CH = null; $('#chBanner').hidden = true; renderDebug();
  const lessonChanged = l !== L;
  if ((l !== L || s !== SI) && LESSONS[l].steps[s].variant) delete edits[LESSONS[l].id];
  L = l; SI = s;
  BR = mode === 'build' && tierOf(l) >= 2 && (hintLv[LESSONS[l].id] || 0) < 2;
  [...ltabs.children].forEach((b, i) => b.setAttribute('aria-pressed', String(i === L)));
  sync(animate);
  renderBuild();
  const st = LESSONS[L].steps[SI];
  if (!st.pick) { pickKey = null; pickHole = null; }
  S3.bbXray(mode === 'build' && !CH && !BR && !!st.xray); if (st.xray && pickKey) S3.bbHighlight(pickKey);
  liveGlow(mode === 'build' && !CH && !BR && !!st.live);
  if (st.faults) document.querySelectorAll('#stepList .stp.on .swg[data-wg="bbfaults"]').forEach(el => WIDGETS.bbfaults(el));
  const qzOn = mode === 'build' && !CH && !BR && !!st.quiz;
  if (mode === 'build') {
    stepMarks();
    const cm = BR ? LESSONS[L].steps[LESSONS[L].steps.length - 1].cam : st.cam;
    if (cm) S3.focus(V(...cm[0]), cm[1], cm[2], cm[3]);
    if (qzOn) document.querySelectorAll('#stepList .stp.on .swg[data-wg^="bbquiz"]').forEach(qzStart);
  } else {
    upload(lessonCode());
  }
  if (lessonChanged) renderTry();
  setHash();
  renderCodeTabs();
  renderPredict(); renderDrv();
  if (view === 'code') renderCodePane();
  if (view === 'build' && !quietGo) scrollToStep(true);
}

/* ---------- 輸入 → 處理 → 輸出 ---------- */
const mdc = s => esc(s).replace(/`([^`]+)`/g, '<code>$1</code>');
function ipoHtml(id) {
  const x = IPO[id]; if (!x) return '';
  const row = (k, zh, en, v) => `<dt class="${k}"><b>${zh}</b>${en}</dt><dd class="${k}">${mdc(v[0])}${v[1] !== v[0] ? `<small>${mdc(v[1])}</small>` : ''}</dd>`;
  let h = `<dl>${row('i', '輸入', 'INPUT', x.i)}${row('p', '處理', 'PROCESS', x.p)}${row('o', '輸出', 'OUTPUT', x.o)}</dl>`;
  const g = SAME.find(g => g.ids.includes(id));
  if (g) h += `<div class="same"><p>${esc(g.t[0])}<small>${esc(g.t[1])}</small></p>${g.ids.map(j => j === id ? `<span class="chip" aria-current="true">${j}<small>${esc(g.tag[j])}</small></span>` : `<button type="button" class="chip" data-jump="${j}">${j}<small>${esc(g.tag[j])}</small></button>`).join('')}</div>`;
  return h;
}
function setDriver(d) {
  if (d === DRIVER) return;
  DRIVER = d; try { localStorage.setItem('lab-driver', d); } catch (e) {}
  UNIT_LESSONS.U6 = u6Lessons(d);
  if (UNIT !== 'U6') return;
  if (mode === 'run') setMode('build');
  CH = null; LESSONS = UNIT_LESSONS.U6; listKey = '';
  for (const id of [...built.keys()]) dropItem(id);
  const l = L, s = Math.min(SI, LESSONS[l].steps.length - 1); L = -1; buildTabs(); renderSections();
  quietGo = true; go(l, s, false); quietGo = false; renderTry();
  lastCand = s; scrollToStep(false);
}
function renderDrvPick() {
  const box = $('#drvPick'); box.hidden = UNIT !== 'U6' || !!CH;
  box.querySelectorAll('[data-drvpick]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.drvpick === DRIVER)));
}
$('#drvPick').addEventListener('click', e => { const b = e.target.closest('[data-drvpick]'); if (b) setDriver(b.dataset.drvpick); });
function renderIpo() { const h = CH ? '' : ipoHtml(LESSONS[L].id); $('#ipo').innerHTML = h; $('#ipoF').hidden = !h; }

/* ---------- 先預測，再執行 ---------- */
const pred = {};               // key → { pick: null 還沒猜 | -1 跳過 | 選項編號, shown: 已對答案 }
let predPaused = false;
function predKey() {
  if (CH || mode !== 'run') return null;
  const v = stateAt(L, SI).variant, k = v || LESSONS[L].id;
  return PREDICT[k] ? k + (UNIT === 'U6' && DRIVER === 'l293d' && PREDICT293[k] ? '@293' : '') : null;
}
const predOf = key => { const k = key.replace('@293', ''); return UNIT === 'U6' && DRIVER === 'l293d' && PREDICT293[k] || PREDICT[k]; };
function renderPredict() {
  const box = $('#predict'), k = predKey();
  const resume = () => { if (predPaused) { predPaused = false; setRunning(true); } };
  if (!k) { box.hidden = true; box.innerHTML = ''; resume(); return; }
  const p = predOf(k), s = pred[k] || (pred[k] = { pick: null, shown: false });
  box.hidden = false;
  let h = `<b>先預測，再執行 · PREDICT</b><p class="q">${esc(p.q[0])}<small>${esc(p.q[1])}</small></p>`;
  if (s.pick === null) {
    if (R.running) { predPaused = true; setRunning(false); }
    h += `<div class="opts">${p.o.map((o, i) => `<button type="button" class="btn" data-pick="${i}">${esc(o[0])}<small>${esc(o[1])}</small></button>`).join('')}</div>
      <button type="button" class="skip" data-pick="-1">先不猜，直接執行 Skip and run</button>`;
  } else {
    resume();
    if (s.pick >= 0) h += `<p>你的預測：<strong>${esc(p.o[s.pick][0])}</strong><small>Your guess: ${esc(p.o[s.pick][1])}</small></p>`;
    h += `<p>動手驗證：${esc(p.act[0])}<small>Try it: ${esc(p.act[1])}</small></p>`;
    if (!s.shown) h += '<button type="button" class="btn pri" data-show="1" style="width:100%">看完了，對答案 Check the answer</button>';
    else {
      const ok = s.pick === p.a;
      h = `<details><summary><b>預測 PREDICT</b>　${s.pick < 0 ? '答案' : ok ? '✓ 猜對了' : '✗ 沒猜中'}：${esc(p.o[p.a][0])}</summary><p class="q">${esc(p.q[0])}<small>${esc(p.q[1])}</small></p>`;
      h += `<p class="res${s.pick >= 0 && !ok ? ' no' : ''}"><strong>${s.pick < 0 ? '答案' : ok ? '✓ 和你預測的一樣' : '✗ 和你預測的不一樣'}：${esc(p.o[p.a][0])}</strong><small>${s.pick < 0 ? 'Answer' : ok ? 'As you predicted' : 'Not what you predicted'}: ${esc(p.o[p.a][1])}</small></p>
        <p>為什麼：${esc(p.why[0])}<small>Why: ${esc(p.why[1])}</small></p>
        <button type="button" class="skip" data-again="1">再猜一次 Guess again</button></details>`;
    }
  }
  box.innerHTML = h;
}
$('#predict').addEventListener('click', e => {
  const k = predKey(); if (!k) return;
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.pick !== undefined) { pred[k].pick = +b.dataset.pick; upload(lessonCode()); }
  else if (b.dataset.show) pred[k].shown = true;
  else if (b.dataset.again) { pred[k] = { pick: null, shown: false }; }
  renderPredict();
});

/* ---------- 步驟卡裡的小圖：H 橋、接線總覽、L293D 腳位 ---------- */
const hb = { ena: 1, in1: 0, in2: 1 };
/* the H-bridge picture: s = { ena: 0..1, in1, in2, power } */
function hbSvg(s) {
      const hb = s, pw = s.power !== false;
      const L = hb.ena ? (hb.in1 ? 'hi' : 'lo') : 'off', Rr = hb.ena ? (hb.in2 ? 'hi' : 'lo') : 'off';
      const run = pw && hb.ena && hb.in1 !== hb.in2, fwd = run && hb.in2;      // 6-1：IN1 LOW、IN2 HIGH ＝ 正轉
      const sw = (x, y, closed, live, name) => `<g class="${live ? 'live' : ''}"><line x1="${x}" y1="${y}" x2="${x}" y2="${y + 14}"/><line x1="${x}" y1="${y + 14}" x2="${closed ? x : x + 16}" y2="${y + 44}"/><line x1="${x}" y1="${y + 44}" x2="${x}" y2="${y + 58}"/><circle cx="${x}" cy="${y + 14}" r="2.5"/><circle cx="${x}" cy="${y + 44}" r="2.5"/><text x="${x - 12}" y="${y + 33}" text-anchor="end">${name}</text><text x="${x - 12}" y="${y + 46}" text-anchor="end" class="s">${closed ? '接通' : '斷開'}</text></g>`;
      const liveL = run, liveTop = side => run && (side === 'L' ? hb.in1 : hb.in2), liveBot = side => run && (side === 'L' ? !hb.in1 : !hb.in2);
      return `<svg viewBox="0 0 330 250" role="img" aria-label="H 橋示意圖">
        <g class="${run ? 'live' : ''}"><line x1="60" y1="24" x2="270" y2="24"/><line x1="60" y1="226" x2="270" y2="226"/></g>
        <text x="165" y="16" text-anchor="middle">${pw ? '＋ 電池 battery' : '＋ 電池（沒開） battery off'}</text><text x="165" y="244" text-anchor="middle">GND</text>
        ${sw(90, 24, L === 'hi', liveTop('L'), '左上')}${sw(90, 140, L === 'lo', liveBot('L'), '左下')}
        ${sw(240, 24, Rr === 'hi', liveTop('R'), '右上')}${sw(240, 140, Rr === 'lo', liveBot('R'), '右下')}
        <g class="${liveL ? 'live' : ''}"><line x1="90" y1="82" x2="90" y2="140"/><line x1="240" y1="82" x2="240" y2="140"/><line x1="90" y1="111" x2="141" y2="111"/><line x1="189" y1="111" x2="240" y2="111"/>
        <circle cx="165" cy="111" r="24" class="m"/><text x="165" y="108" text-anchor="middle" class="mt">馬達</text><text x="165" y="122" text-anchor="middle" class="mt s">${run ? (fwd ? '正轉 ↻' : '反轉 ↺') : '停'}</text>
        ${run ? `<path d="${fwd ? 'M214 100 l-14 0 m6 -5 l-6 5 l6 5' : 'M116 100 l14 0 m-6 -5 l6 5 l-6 5'}" class="ar"/>` : ''}</g>
        <text x="90" y="100" text-anchor="end" dx="-6" class="s">OUT1</text><text x="240" y="100" dx="6" class="s">OUT2</text>
      </svg>`;
}
function hbText(s) {
      const hb = s, run = s.power !== false && hb.ena && hb.in1 !== hb.in2, fwd = run && hb.in2;
      return `<p>${s.power !== false && hb.ena > 0 && hb.ena < 1 ? `ENA 是 PWM ${Math.round(hb.ena * 255)}：只有 ${Math.round(hb.ena * 100)}% 的時間接通，所以比較慢。` : ''}${s.power === false ? '電池沒開：開關怎麼接都沒有電可以送。' : !hb.ena ? 'ENA 是 LOW：四個開關全部斷開，馬達不動。' : !run ? 'IN1、IN2 一樣：馬達兩端接到同一邊，沒有電壓差，不轉。' : fwd ? '右上＋左下接通：電流從 OUT2 流向 OUT1，正轉。' : '左上＋右下接通：電流從 OUT1 流向 OUT2，反轉。'}<small>${!hb.ena ? 'ENA LOW: all four switches open, the motor is still.' : !run ? 'IN1 and IN2 match: both motor ends sit on the same rail, no voltage, no turning.' : fwd ? 'Top-right and bottom-left closed: current runs OUT2 to OUT1, forward.' : 'Top-left and bottom-right closed: current runs OUT1 to OUT2, reverse.'}</small></p>`;
}
/* a still picture of the Arduino IDE 2 window for the IDE unit: focus is the area the step talks about; numbered tags match the list under it */
function ideWidget(el) {
  const f = (el.dataset.wg || '').split(':')[1] || 'bar';
  const ic = { ver: '<path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', up: '<path d="M4 12h15M13 6l6 6-6 6" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>', dbg: '<path d="M8 6l10 6-10 6z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><circle cx="6" cy="18" r="2.4" fill="currentColor"/>', plot: '<path d="M3 15c3-9 5-9 7 0s4 9 7 0 3-6 4-6" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>', mon: '<circle cx="10.5" cy="10.5" r="6.5" fill="none" stroke="currentColor" stroke-width="2"/><path d="M15.5 15.5L21 21" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/><circle cx="7.6" cy="10.5" r="1" fill="currentColor"/><circle cx="10.5" cy="10.5" r="1" fill="currentColor"/><circle cx="13.4" cy="10.5" r="1" fill="currentColor"/>' };
  const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ic[k]}</svg>`, n = (k, on) => on ? `<em class="cb">${k}</em>` : '';
  if (f === 'prefs') {
    el.innerHTML = `<div class="ideprefs"><b>Preferences</b><div class="pt"><span class="on">Settings</span><span>Network</span></div>
      <label><span>Sketchbook location:</span><i class="in w">c:\\Users\\student\\Documents\\Arduino</i></label>
      <label><span>Editor font size:</span><i class="in">14</i>${n(1, 1)}</label>
      <label><span>Interface scale:</span><i class="ck on"></i>Automatic <i class="in">100</i> %${n(2, 1)}</label>
      <label><span>Theme:</span><i class="in dd">Light</i>${n(3, 1)}</label>
      <label><span>Language:</span><i class="in dd">English</i><small>(Reload required)</small>${n(4, 1)}</label>
      <label><span>Show verbose output during</span><i class="ck"></i>compile <i class="ck"></i>upload${n(5, 1)}</label>
      <label><span>Compiler warnings</span><i class="in dd">None</i></label>
      <div class="bt"><i>CANCEL</i><i class="ok">OK</i></div></div>
      <ol class="idekey"><li>Editor font size：程式的字體大小<small>text size in the editor</small></li><li>Interface scale：整個畫面的縮放<small>zoom of the whole window</small></li><li>Theme：配色<small>colour scheme</small></li><li>Language：介面語言，改完要重新啟動<small>interface language; needs a restart</small></li><li>Show verbose output：列出詳細過程<small>more detail in Output</small></li></ol>`;
    return;
  }
  const bar = f === 'bar', brd = f === 'board', ed = f === 'editor', pn = f === 'panel', stt = f === 'status';
  const code = ['void setup() {', '  Serial.begin(9600);', '}', '', 'void loop() {', '  Serial.println("Hello Arduino");', '  delay(1000);', '}'];
  const key = bar ? [['✓ Verify', '驗證：只檢查程式 checks the sketch'], ['→ Upload', '上傳：檢查後傳到板子 checks, then sends'], ['Debug', '進階除錯，課堂不用 advanced, not used in class'], ['開發板選單', '選開發板和連接埠 board and port'], ['Serial Plotter', '把數字畫成曲線 numbers as curves'], ['Serial Monitor', '序列埠監控視窗 opens the monitor']]
    : brd ? [['開發板選單', '按一下打開 click to open'], ['Arduino UNO R4 WiFi　COM3', '選有板子名字的那一項 pick the entry with the board’s name'], ['狀態列', '選好後這裡會顯示板子和連接埠 shows the board and port']]
    : ed ? [['檔名分頁', '程式的檔名，副檔名 .ino the file name'], ['行號', '錯誤訊息會說第幾行 errors name the line'], ['程式', '顏色由 IDE 自動標示 coloured by the IDE']]
    : pn ? [['Output', '驗證、上傳的訊息和錯誤 messages and errors'], ['Serial Monitor', '板子傳回來的文字 text from the board'], ['9600 baud', '要和 Serial.begin(9600) 一樣 must match the sketch']]
    : [['Ln、Col', '游標的行和欄 cursor line and column'], ['板子和連接埠', '沒接上會顯示 [not connected] the board and port'], ['左側欄', 'Sketchbook、Boards Manager、Library Manager、Debug、Search']];
  el.innerHTML = `<div class="ide idemock f-${f}">
    <div class="ide-menu"><span>File</span><span>Edit</span><span>Sketch</span><span>Tools</span><span>Help</span></div>
    <div class="ide-bar"><span class="ide-rb">${svg('ver')}${n(1, bar)}</span><span class="ide-rb">${svg('up')}${n(2, bar)}</span><span class="ide-rb">${svg('dbg')}${n(3, bar)}</span>
      <div class="ide-board${brd ? ' open' : ''}"><span>Arduino UNO R4 WiFi</span><i>▾</i>${n(4, bar)}${n(1, brd)}${brd ? `<div class="ide-dd"><div class="on"><b>Arduino UNO R4 WiFi</b><small>COM3</small>${n(2, 1)}</div><div>Select other board and port…</div></div>` : ''}</div>
      <span class="ide-ib" style="margin-left:auto">${svg('plot')}${n(5, bar)}</span><span class="ide-ib" style="margin-left:0">${svg('mon')}${n(6, bar)}</span></div>
    <div class="ide-main"><div class="ide-side"><i>▤</i><i>▦</i><i>▥</i><i>▷</i><i>⌕</i>${n(3, stt)}</div>
      <div class="ide-ed"><div class="ide-tabs"><span class="on">sketch_dec10a.ino${n(1, ed)}</span></div><div class="cv">${code.map((ln, i) => `<span class="ln"><i>${i + 1}${i === 1 ? n(2, ed) : ''}</i>${hlLine(ln, 0).replace(/ class="nm"[^>]*>/g, ' class="nm">') || ' '}${i === 5 ? n(3, ed) : ''}</span>`).join('')}</div></div></div>
    <div class="ide-panel"><div class="ide-ptabs"><button type="button" aria-pressed="${pn ? 'false' : 'true'}" tabindex="-1">Output${n(1, pn)}</button><button type="button" aria-pressed="${pn ? 'true' : 'false'}" tabindex="-1">Serial Monitor${n(2, pn)}<i>×</i></button></div>
      ${pn ? `<div class="ide-ser"><div class="ide-serbar"><span class="msg">Message (Enter to send message to 'Arduino UNO R4 WiFi' on 'COM3')</span><span class="dd">New Line <i>▾</i></span><span class="dd">9600 baud <i>▾</i>${n(3, 1)}</span></div><pre style="margin:0;padding:6px 10px;font:400 11.5px/1.55 var(--mono)">Hello Arduino\nHello Arduino\nHello Arduino</pre></div>` : '<div class="ide-out"><pre>Done uploading.</pre></div>'}</div>
    <div class="ide-status"><span>Ln 6, Col 3${n(1, stt)}</span><span>Arduino UNO R4 WiFi on COM3${n(2, stt)}${n(3, brd)}</span></div>
  </div><ol class="idekey">${key.map(k => `<li><b>${esc(k[0])}</b>${esc(k[1])}</li>`).join('')}</ol>`;
}
const WIDGETS = {
  hbridge(el) {
    const draw = () => {
      el.innerHTML = hbSvg(hb) + `<div class="two" style="grid-template-columns:repeat(3,1fr)">${[['ena', 'ENA'], ['in1', 'IN1'], ['in2', 'IN2']].map(([k, n]) => `<button type="button" class="btn${hb[k] ? ' pri' : ''}" data-hb="${k}">${n}<br>${hb[k] ? 'HIGH' : 'LOW'}</button>`).join('')}</div>` + hbText(hb);
    };
    el.onclick = e => { const b = e.target.closest('[data-hb]'); if (b) { hb[b.dataset.hb] ^= 1; draw(); } };
    draw();
  },
  ttcase(el) {
    const draw = () => { el.innerHTML = `<div class="two"><button type="button" class="btn${ttSolid ? ' pri' : ''}" data-tc="1">實體 Solid</button><button type="button" class="btn${ttSolid ? '' : ' pri'}" data-tc="0">透視 See-through</button></div><p>${ttSolid ? '實際的 TT 馬達外殼是不透明的黃色塑膠。' : '透視模式看得到外殼裡的齒輪。'}<small>${ttSolid ? 'A real TT motor has an opaque yellow case.' : 'See-through shows the gears inside the case.'}</small></p>`; };
    el.onclick = e => { const b = e.target.closest('[data-tc]'); if (b) { ttSolid = b.dataset.tc === '1'; S3.ttCase(ttSolid); draw(); } };
    draw();
  },
  wiring(el) {
    el.onclick = null;
    el.innerHTML = `<svg viewBox="0 0 330 230" role="img" aria-label="接線總覽">
      <rect x="6" y="40" width="78" height="96" class="bx"/><text x="45" y="34" text-anchor="middle">Arduino</text>
      <rect x="128" y="30" width="86" height="116" class="bx"/><text x="171" y="24" text-anchor="middle">L298N</text>
      <rect x="128" y="184" width="86" height="38" class="bx"/><text x="171" y="207" text-anchor="middle">電池 battery</text>
      <circle cx="292" cy="88" r="26" class="bx"/><text x="292" y="92" text-anchor="middle">馬達</text>
      <g class="sig"><line x1="84" y1="56" x2="128" y2="56"/><line x1="84" y1="78" x2="128" y2="78"/><line x1="84" y1="100" x2="128" y2="100"/></g>
      <text x="80" y="60" text-anchor="end" class="s">D11</text><text x="80" y="82" text-anchor="end" class="s">D6</text><text x="80" y="104" text-anchor="end" class="s">D5</text>
      <text x="132" y="60" class="s">ENA</text><text x="132" y="82" class="s">IN1</text><text x="132" y="104" class="s">IN2</text>
      <line x1="84" y1="126" x2="128" y2="126" class="gnd"/><text x="80" y="130" text-anchor="end" class="s">GND</text><text x="132" y="130" class="s">GND</text><text x="106" y="142" text-anchor="middle" class="s g">共地</text>
      <g class="pw"><line x1="214" y1="74" x2="266" y2="80"/><line x1="214" y1="102" x2="266" y2="96"/><line x1="150" y1="184" x2="150" y2="146"/></g><line x1="192" y1="184" x2="192" y2="146" class="pw k"/>
      <text x="210" y="70" text-anchor="end" class="s">OUT1</text><text x="210" y="108" text-anchor="end" class="s">OUT2</text>
      <text x="146" y="166" text-anchor="end" class="s">紅 +12V</text><text x="196" y="166" class="s">黑 GND</text>
    </svg><p>細線：訊號（3 條）　粗線：電力（4 條）　藍線：共地（1 條）<small>Thin: signals (3). Thick: power (4). Blue: common ground (1).</small></p>`;
  },
  l293d(el) {
    el.onclick = null;
    const Lp = [['1', 'EN1,2', 'D11'], ['2', 'IN1', 'D6'], ['3', 'OUT1', '馬達'], ['4', 'GND', 'GND'], ['5', 'GND', 'GND'], ['6', 'OUT2', '馬達'], ['7', 'IN2', 'D5'], ['8', 'VCC2', '電池＋']];
    const Rp = [['16', 'VCC1', '5V'], ['15', 'IN4', ''], ['14', 'OUT4', ''], ['13', 'GND', 'GND'], ['12', 'GND', 'GND'], ['11', 'OUT3', ''], ['10', 'IN3', ''], ['9', 'EN3,4', '']];
    const row = (p, i, left) => { const y = 34 + i * 24, on = !!p[2]; return `<g class="${on ? 'on' : 'off'}"><line x1="${left ? 76 : 238}" y1="${y}" x2="${left ? 92 : 254}" y2="${y}"/><text x="${left ? 98 : 232}" y="${y + 4}" ${left ? '' : 'text-anchor="end"'} class="s">${p[0]} ${p[1]}</text>${on ? `<text x="${left ? 70 : 260}" y="${y + 4}" ${left ? 'text-anchor="end"' : ''}>${left ? p[2] + ' ←' : '→ ' + p[2]}</text>` : ''}</g>`; };
    el.innerHTML = `<svg viewBox="0 0 330 236" role="img" aria-label="L293D 腳位圖">
      <rect x="92" y="16" width="146" height="208" class="bx"/><path d="M155 16 a10 10 0 0 0 20 0" class="bx"/><text x="165" y="126" text-anchor="middle" transform="rotate(-90 165 122)">L293D</text>
      ${Lp.map((p, i) => row(p, i, true)).join('')}${Rp.map((p, i) => row(p, i, false)).join('')}
    </svg><p>紅色是這一課會用到的腳；灰色是第二顆馬達用的。<small>Red pins are used here; grey ones serve a second motor.</small></p>`;
  },
};

let ttSolid = false;
/* ---------- 執行時的 H 橋：跟著板子上的 ENA、IN1、IN2 和正在執行的那一行 ---------- */
let hbKey = '', hbT = 0, hbLn = [0, ''];
function renderHBLive(d) {
  const box = $('#fHB');
  if (!d) { if (!box.hidden) { box.hidden = true; hbKey = ''; hbLn = [0, '']; } return; }
  box.hidden = false;
  const now = performance.now(), s = { ena: d.ena, in1: d.in1, in2: d.in2, power: d.power && (d.ref || d.ena === 1) };
  const st = [s.ena.toFixed(2), s.in1, s.in2, s.power].join('|');
  if (st === hbKey && now - hbT < 250) return;                     // the line shown refreshes a few times a second
  const ln = R.m ? R.m.line : 0, src = ln ? (shownCode.split('\n')[ln - 1] || '').replace(/\/\/.*$/, '').trim() : '';
  if (src && src !== '}' && src !== '{') hbLn = [ln, src];
  hbKey = st; hbT = now;
  const [ln2, src2] = hbLn;
  $('#hbLive').innerHTML = hbSvg(s) + `<p class="hbln">${ln2 ? `第 ${ln2} 行 <code>${esc(src2)}</code>` : ''}<small>ENA ${s.ena === 1 ? 'HIGH' : s.ena > 0 ? 'PWM ' + Math.round(s.ena * 255) : 'LOW'} · IN1 ${s.in1 ? 'HIGH' : 'LOW'} · IN2 ${s.in2 ? 'HIGH' : 'LOW'}${d.ref ? '' : ' · 沒有共地 no common ground'}</small></p>` + hbText(s);
}

/* ---------- 2-0：點孔看哪些相通、電路接好就亮、錯誤示範 ---------- */
const ALL_HOLES = [];
for (const r of 'abcdefghij') for (let c = 1; c <= 30; c++) ALL_HOLES.push(r + c);
for (const k of ['T+', 'T-', 'B+', 'B-']) for (let c = 1; c <= 30; c++) if (!RAIL_SKIP.has(c)) ALL_HOLES.push(k + c);
let pickKey = null, pickHole = null, glowOn = false;
function pickText() {
  if (!pickHole) return '<p>在畫面上點麵包板的任何一個孔。<small>Tap any hole on the breadboard.</small></p>';
  const same = ALL_HOLES.filter(h => holePos(h).key === pickKey);
  if (/^[TB][+-]/.test(pickHole)) return `<p><strong>${esc(holeName(pickHole))}</strong>：這一整排 ${same.length} 個孔都相通。<small>The whole rail, ${same.length} holes, is joined.</small></p>`;
  const col = pickHole.slice(1), half = 'abcde'.includes(pickHole[0]) ? 'a～e' : 'f～j';
  return `<p><strong>${esc(pickHole)}</strong>：和 ${same.map(esc).join('、')} 相通（第 ${col} 欄的 ${half}）。<small>${esc(pickHole)} is joined to ${same.join(', ')}.</small></p>`;
}
/* ---------- 2-1 麵包板小練習：三種題型，隨機出題 ---------- */
const RAIL_HOLES = []; for (const r of ['T+', 'T-', 'B+', 'B-']) for (let c = 1; c <= 30; c++) if (!RAIL_SKIP.has(c)) RAIL_HOLES.push(r + c);
const qzName = h => { const m = /^([TB])([+-])(\d+)$/.exec(h); return m ? `${m[1] === 'T' ? '上方' : '下方'} ${m[2] === '+' ? '＋' : '－'} 軌第 ${m[3]} 欄` : h; };
const qzPos = h => { const p = holePos(h); return V(p.x, p.y, p.z); };
const qzR = a => a[Math.floor(Math.random() * a.length)], qzCol = () => 2 + Math.floor(Math.random() * 28);
const QZ = { mode: null, el: null, q: null, done: false, streak: {}, found: null, miss: 0, msg: '' };
const QZ_WHY = {
  col: ['同一欄、同一半（a～e 或 f～j）的五個孔，底下是同一片金屬。', 'Five holes of one column in one half share a strip of metal.'],
  groove: ['同一欄，但中間隔著溝：a～e 和 f～j 是分開的兩片。', 'Same column, but the groove separates a–e from f–j.'],
  row: ['同一列的左右兩個孔在不同欄，底下是不同的金屬片。', 'Neighbours along a row sit in different columns, on different strips.'],
  rail: ['電源軌是橫的一整排，從頭到尾都相通。', 'A power rail is one long row, joined end to end.'],
  rails: ['＋ 軌和 － 軌是分開的兩排。', 'The + rail and the − rail are two separate rows.'],
  railcol: ['電源軌和中間的孔不相通，要用線接過去。', 'Rails are not joined to the middle holes; a wire must bridge them.'],
};
function qzNew(mode) {
  const c = qzCol(), top = Math.random() < .5, rows = top ? 'abcde' : 'fghij', other = top ? 'fghij' : 'abcde';
  QZ.done = false; QZ.msg = ''; QZ.miss = 0; QZ.found = new Set();
  if (mode === 'same') {
    const kind = qzR(['col', 'col', 'groove', 'groove', 'row', 'rail', 'rails', 'railcol']); let a, b;
    if (kind === 'col') { const r = rows.split('').sort(() => Math.random() - .5); a = r[0] + c; b = r[1] + c; }
    else if (kind === 'groove') { a = qzR(rows.split('')) + c; b = qzR(other.split('')) + c; }
    else if (kind === 'row') { const r = qzR(rows.split('')); a = r + c; b = r + (c + (c < 30 ? 1 : -1)); }
    else if (kind === 'rail') { const r = qzR(['T+', 'T-', 'B+', 'B-']), hs = RAIL_HOLES.filter(h => h.startsWith(r)); a = hs[1 + Math.floor(Math.random() * 6)]; b = hs[hs.length - 2 - Math.floor(Math.random() * 6)]; }
    else if (kind === 'rails') { const t = qzR(['T', 'B']), cc = qzR(RAIL_HOLES.filter(h => h.startsWith(t + '+'))).slice(2); a = t + '+' + cc; b = t + '-' + cc; }
    else { const t = top ? 'T' : 'B', cc = qzR(RAIL_HOLES.filter(h => h.startsWith(t + '-'))).slice(2); a = t + '-' + cc; b = (top ? 'a' : 'j') + cc; }
    QZ.q = { kind, a, b, yes: holePos(a).key === holePos(b).key };
  } else if (mode === 'tap') {
    const a = qzR(rows.split('')) + c;
    QZ.q = { a, key: holePos(a).key, want: rows.split('').map(r => r + c).filter(h => h !== a) };
  } else {
    const part = qzR([['LED 的長腳', 'An LED’s long leg'], ['電阻的一支腳', 'One leg of a resistor'], ['蜂鳴器的 ＋ 腳', 'The buzzer’s + leg'], ['按鈕的一支腳', 'One leg of a button']]);
    const a = qzR(rows.slice(1, 4).split('')) + c, good = qzR(rows.split('').filter(r => r !== a[0])) + c;
    const opts = [good, qzR(other.split('')) + c, a[0] + (c + (c < 30 ? 1 : -1)), qzR(RAIL_HOLES.filter(h => h.startsWith(top ? 'T-' : 'B-')))].sort(() => Math.random() - .5);
    QZ.q = { part, a, good, opts, pick: null };
  }
}
function qzMarks() {
  S3.clearMarkers(); const q = QZ.q, list = [];
  const mark = (h, color, text) => { S3.marker(qzPos(h), color); if (text) list.push({ p: qzPos(h).add(V(0, 1, 0)), text }); };
  if (QZ.mode === 'same') { mark(q.a, 0xc8452e, qzName(q.a)); mark(q.b, 0xc8452e, qzName(q.b)); }
  else if (QZ.mode === 'tap') { mark(q.a, 0xc8452e, q.a); QZ.found.forEach(h => mark(h, 0x2d6fd6)); }
  else { mark(q.a, 0xc8452e, q.a); q.opts.forEach(h => mark(h, QZ.done && h === q.good ? 0x1d9b45 : 0x2d6fd6, qzName(h))); }
  setLabels(list);
  const reveal = QZ.done || (QZ.mode === 'tap' && QZ.miss > 0);
  S3.bbXray(reveal); if (reveal) S3.bbHighlight(holePos(q.a).key);
}
function qzDraw() {
  const el = QZ.el; if (!el || !el.isConnected) return;
  const q = QZ.q, n = QZ.streak[QZ.mode] || 0, pass = n >= 5;
  const bar = `<p class="qzbar"><b>連續答對 ${n} 題</b><span>${'●'.repeat(Math.min(5, n))}${'○'.repeat(Math.max(0, 5 - n))}</span>${pass ? '<em>過關 Cleared</em>' : ''}</p>`;
  const next = QZ.done ? '<button type="button" class="btn pri" data-qz="next" style="width:100%">下一題 Next question →</button>' : '';
  let h = '';
  if (QZ.mode === 'same') h = `<p class="qzq"><strong>${esc(qzName(q.a))}</strong> 和 <strong>${esc(qzName(q.b))}</strong> 相通嗎？<small>Are ${esc(qzName(q.a))} and ${esc(qzName(q.b))} joined?</small></p>` + (QZ.done ? '' : '<div class="two"><button type="button" class="btn" data-qz="yes">相通 Joined</button><button type="button" class="btn" data-qz="no">不相通 Not joined</button></div>');
  else if (QZ.mode === 'tap') h = `<p class="qzq">在 3D 麵包板上，點出和 <strong>${esc(q.a)}</strong> 相通的另外 4 個孔。<small>On the 3D board, tap the four other holes joined to ${esc(q.a)}.</small></p><p class="note">已找到 ${QZ.found.size}／4${QZ.miss ? `　點錯 ${QZ.miss} 次` : ''}　Found ${QZ.found.size} of 4</p>`;
  else h = `<p class="qzq">${esc(q.part[0])}插在 <strong>${esc(q.a)}</strong>。杜邦線要插哪一個孔，才接得到它？<small>${esc(q.part[1])} is in ${esc(q.a)}. Which hole must the jumper use to reach it?</small></p><div class="two">${q.opts.map(o => `<button type="button" class="btn${QZ.done && o === q.good ? ' pri' : ''}" data-qz="o:${o}"${QZ.done ? ' disabled' : ''}>${esc(qzName(o))}</button>`).join('')}</div>`;
  el.innerHTML = bar + h + (QZ.msg ? `<p class="res${QZ.ok ? '' : ' no'}">${QZ.msg}</p>` : '') + next;
}
function qzScore(ok) { QZ.ok = ok; QZ.streak[QZ.mode] = ok ? (QZ.streak[QZ.mode] || 0) + 1 : 0; QZ.done = true; }
function qzStart(el) {
  const mode = (el.dataset.wg || '').split(':')[1]; QZ.el = el;
  if (QZ.mode !== mode || !QZ.q) { QZ.mode = mode; qzNew(mode); }
  el.onclick = e => {
    const b = e.target.closest('[data-qz]'); if (!b) return; const v = b.dataset.qz, q = QZ.q;
    if (v === 'next') qzNew(QZ.mode);
    else if (QZ.mode === 'same') { const ok = (v === 'yes') === q.yes; qzScore(ok); QZ.msg = `<strong>${ok ? '✓ 答對了' : '✗ 答錯了'}：${q.yes ? '相通' : '不相通'}。</strong>${esc(QZ_WHY[q.kind][0])}<small>${esc(QZ_WHY[q.kind][1])}</small>`; }
    else if (QZ.mode === 'wire') {
      const o = v.slice(2), ok = o === q.good; qzScore(ok);
      const why = ok ? QZ_WHY.col : holePos(o).kind === 'rail' ? QZ_WHY.railcol : o.slice(1) === q.a.slice(1) ? QZ_WHY.groove : QZ_WHY.row;
      QZ.msg = `<strong>${ok ? '✓ 答對了' : '✗ 答錯了'}：要插 ${esc(q.good)}。</strong>${esc(why[0])}<small>${esc(why[1])}</small>`;
    }
    qzMarks(); qzDraw();
  };
  qzMarks(); qzDraw();
}
function qzTap(h) {
  const q = QZ.q; if (QZ.mode !== 'tap' || QZ.done || !q) return;
  if (h === q.a) QZ.msg = '這是題目的那個孔，要點的是「其他」和它相通的孔。<small>That is the marked hole itself; tap the others joined to it.</small>';
  else if (q.want.includes(h)) { QZ.found.add(h); QZ.msg = ''; if (QZ.found.size === 4) { qzScore(QZ.miss === 0); QZ.msg = `<strong>${QZ.miss === 0 ? '✓ 全部找到，沒有點錯' : '找到了，但中間點錯 ' + QZ.miss + ' 次'}。</strong>${esc(QZ_WHY.col[0])}<small>${esc(QZ_WHY.col[1])}</small>`; } }
  else { QZ.miss++; QZ.ok = false; const why = h.slice(1) === q.a.slice(1) ? QZ_WHY.groove : QZ_WHY.row; QZ.msg = `<strong>✗ ${esc(h)} 不相通。</strong>${esc(why[0])}<small>${esc(why[1])}</small>`; }
  qzMarks(); qzDraw();
}
function doPick(e) {
  const st = LESSONS[L].steps[SI]; if (mode !== 'build' || CH || BR || !st.pick) return;
  const rc = S3.ray(e), p = new THREE.Vector3();
  if (!rc.ray.intersectPlane(new THREE.Plane(V(0, 1, 0), -BB.h), p)) return;
  let best = null, bd = 1.5;
  for (const h of ALL_HOLES) { const hp = holePos(h), d = Math.hypot(hp.x - p.x, hp.z - p.z); if (d < bd) { bd = d; best = h; } }
  if (!best) return;
  if (st.quiz) { qzTap(best); return; }
  pickHole = best; pickKey = holePos(best).key;
  if (st.xray) S3.bbHighlight(pickKey);
  stepMarks();
  document.querySelectorAll('#stepList .stp.on .swg[data-wg="bbpick"]').forEach(el => { el.innerHTML = pickText(); });
}
{ let down = null; const cv = $('#cv');
  cv.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY }; });
  cv.addEventListener('pointerup', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) < 6) doPick(e); down = null; }); }
/* in the build view a step marked live shows what the circuit does without running a sketch (5V straight to the parts) */
function liveGlow(on) {
  if (!on) { if (glowOn) { renderOutputs({}); glowOn = false; } return; }
  const hw = new Circuit.HW(makeCircuit(), { usb: stateAt(L, SI).usb });
  const out = hw.outputs(0); renderOutputs(out); glowOn = true;
  return out;
}
WIDGETS.bbpick = el => { el.innerHTML = pickText(); };
WIDGETS.loop20 = el => {
  el.innerHTML = `<svg viewBox="0 0 330 200" role="img" aria-label="LED 電路圖">
    <rect x="40" y="30" width="250" height="140" class="bx" style="fill:none"/>
    <g class="live"><line x1="40" y1="30" x2="110" y2="30"/></g>
    <path d="M110 30 l6 -8 l12 16 l12 -16 l12 16 l12 -16 l12 16 l6 -8" class="ar" style="fill:none"/>
    <line x1="182" y1="30" x2="290" y2="30"/>
    <path d="M290 88 l-18 0 m18 0 l18 0 M290 88 l-12 -18 l24 0 z" style="fill:var(--accent);stroke:var(--accent)"/>
    <line x1="278" y1="104" x2="302" y2="104" style="stroke:var(--accent)"/>
    <text x="40" y="22" class="s">5V（e20）</text><text x="146" y="16" text-anchor="middle" class="s">電阻 220Ω（c20→c16）</text>
    <text x="300" y="70" text-anchor="end" class="s">長腳 ＋ b16</text><text x="300" y="122" text-anchor="end" class="s">短腳 － b15</text>
    <text x="40" y="190" class="s">GND（a15 → UNO GND）</text>
    <path d="M200 30 l10 -5 l0 10 z M290 140 l-5 10 l10 0 z M150 170 l-10 -5 l0 10 z M40 100 l-5 -10 l10 0 z" style="fill:var(--accent);stroke:none"/>
  </svg><p>箭頭是電流的方向：從 5V 出發，繞一圈回到 GND。<small>Arrows show the current: out of 5V, round the loop, back to GND.</small></p>`;
};
WIDGETS.bbfaults = el => {
  const draw = () => {
    const here = el.closest('.stp') && el.closest('.stp').classList.contains('on') && mode === 'build';
    const f = BB_FAULTS[bbFault], out = here && glowOn ? liveGlow(true) : null, led = out && Object.entries(out).find(([id]) => /^l20/.test(id));
    const lit = !!(led && led[1].on);
    el.innerHTML = `<div class="two" style="grid-template-columns:1fr 1fr">${Object.entries(BB_FAULTS).map(([k, x]) => `<button type="button" class="btn${k === bbFault ? ' pri' : ''}" data-bf="${k}">${esc(x.t[0])}</button>`).join('')}</div>
      ${!out ? '<p>捲到這一步，再點上面的按鈕。<small>Scroll to this step, then tap a button.</small></p>' : `<p class="res${lit && !f.hot ? '' : ' no'}" style="padding:8px 10px;margin-top:10px"><strong>${f.hot ? '⚠ 亮，但會燒掉' : lit ? '✓ LED 亮' : '✗ LED 不亮'}</strong><small>${f.hot ? 'Lit, but it will burn out' : lit ? 'The LED lights' : 'The LED stays dark'}</small></p>
      <p>${esc(f.why[0])}<small>${esc(f.why[1])}</small></p>`}`;
  };
  el.onclick = e => { const b = e.target.closest('[data-bf]'); if (!b) return; bbFault = b.dataset.bf; quietGo = true; go(L, SI, false); quietGo = false; draw(); };
  draw();
};

/* ---------- 6-1：手動切換 ENA、IN1、IN2，程式跟著改 ---------- */
const DRV_PINS = [[11, 'ENA'], [6, 'IN1'], [5, 'IN2']];
const drvLine = pin => new RegExp('^(\\s*digitalWrite\\(' + pin + ',\\s*)(HIGH|LOW)', 'm');
function renderDrv() {
  const box = $('#drvBox'), on = mode === 'run' && !CH && LESSONS[L].id === '6-1';
  const code = on ? lessonCode() : '', st = DRV_PINS.map(([p]) => (drvLine(p).exec(code) || [])[2]);
  if (!on || st.some(x => !x)) { box.hidden = true; return; }
  box.hidden = false;
  const [e, a, b] = st.map(x => x === 'HIGH');
  const res = !e ? ['停止：ENA 是 LOW', 'Stopped: ENA is LOW'] : a === b ? ['停止：IN1、IN2 一樣', 'Stopped: IN1 and IN2 match'] : b ? ['正轉', 'Forward'] : ['反轉', 'Reverse'];
  $('#drvBtns').innerHTML = DRV_PINS.map(([p, n], i) => `<button type="button" class="btn${st[i] === 'HIGH' ? ' pri' : ''}" data-drv="${p}">${n}（D${p}）<br>${st[i]}</button>`).join('');
  $('#drvRes').innerHTML = `馬達：<strong>${res[0]}</strong><small>Motor: ${res[1]}</small>`;
}
$('#drvBtns').addEventListener('click', e => {
  const b = e.target.closest('[data-drv]'); if (!b) return;
  const code = lessonCode().replace(drvLine(b.dataset.drv), (m, pre, v) => pre + (v === 'HIGH' ? 'LOW' : 'HIGH'));
  edits[ckey()] = code; upload(code); setRunning(true); renderDrv();
});

/* ---------- 任務卡：練習與組合題先不給步驟 ---------- */
function lessonDelta(l) {
  const add = [], rem = [];
  for (const x of LESSONS[l].steps) { (x.add || []).forEach(id => add.push(id)); (x.remove || []).forEach(id => { const i = add.indexOf(id); if (i >= 0) add.splice(i, 1); else rem.push(id); }); }
  return { add, rem };
}
const endName = e => { const m = /^P:(.+)$/.exec(e); return m ? (SOCK_NAME[m[1]] || m[1]) : (/^U:/.test(e) ? 'UNO ' : '') + holeName(e); };
function partWhere(id) {
  const s = PARTS[id], h = holeName;
  switch (s.type) {
    case 'hc': return `四支腳插 ${s.row}${Math.min(...s.cols)}–${s.row}${Math.max(...s.cols)}，探頭朝後`;
    case 'led': return `長腳 ${h(s.a)}、短腳 ${h(s.k)}`;
    case 'res': case 'ldr': return `${h(s.a)} ↔ ${h(s.b)}`;
    case 'buzzer': return `＋ ${h(s.p)}、－ ${h(s.n)}`;
    case 'btn': return `跨溝槽：${h(s.pa1)}、${h(s.pa2)}／${h(s.pb1)}、${h(s.pb2)}`;
    case 'pot': return `${h(s.a)}、${h(s.w)}（中間腳）、${h(s.b)}`;
    default: return '放在麵包板旁邊';
  }
}
function wiringTable(l) {
  const { add, rem } = lessonDelta(l);
  if (!add.length && !rem.length) return '<p class="note">接線和上一課一樣，不用改。 Same wiring as the previous lesson.</p>';
  const rows = [];
  for (const id of add) if (PARTS[id]) rows.push(`<tr><td>${esc(PART_NAME[id] || id)}</td><td>${esc(partWhere(id))}</td></tr>`);
  for (const id of add) if (WIRES[id]) { const w = WIRES[id]; rows.push(`<tr><td><i class="sw" style="background:${SW[w.color] || '#888'}"></i>${w.bare ? '導線' : '杜邦線'}</td><td>${esc(endName(w.from))} → ${esc(endName(w.to))}</td></tr>`); }
  for (const id of rem) rows.push(`<tr><td>拔掉 remove</td><td>${esc(WIRES[id] ? endName(WIRES[id].from) + ' → ' + endName(WIRES[id].to) : PART_NAME[id] || id)}</td></tr>`);
  return `<table class="wtab"><tbody>${rows.join('')}</tbody></table>`;
}
function blankCode(l) {
  const ls = LESSONS[l], code = CODE[ls.id] || '';
  const pats = []; ls.steps.forEach(x => (x.code || []).forEach(p => pats.push(new RegExp(p))));
  let n = 0;
  const out = code.split('\n').map(ln => {
    if (/^\s*(\/\/|#)/.test(ln) || !pats.some(p => p.test(ln))) return esc(ln);
    n++; const ind = /^\s*/.exec(ln)[0], ci = ln.indexOf('//');
    return `${ind}<mark>＿＿＿＿＿＿＿＿＿＿</mark>${ci >= 0 ? '   <span class="cm">' + esc(ln.slice(ci)) + '</span>' : ''}`;
  });
  return { html: out.join('\n'), n };
}
function unitOfLesson(id) { for (const u in UNIT_LESSONS) { const i = UNIT_LESSONS[u].findIndex(x => x.id === id); if (i >= 0) return { u, i, ls: UNIT_LESSONS[u][i] }; } return null; }
function needChips(key) {
  const list = (NEEDS[key] || []).map(unitOfLesson).filter(Boolean);
  if (!list.length) return '';
  return `<p class="needs"><b>需要先會 · BUILDS ON</b>${list.map(x => `<button type="button" class="chip" data-jump="${x.ls.id}">${esc(x.ls.id)} ${esc(x.ls.t)}</button>`).join('<span>＋</span>')}</p>`;
}
function jumpTo(id) {
  const x = unitOfLesson(id); if (!x) return;
  if (mode === 'run') setMode('build');
  if (x.u !== UNIT) setUnit(x.u);
  go(x.i, 0, true); $('#app').scrollIntoView({ behavior: 'smooth', block: 'start' });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-jump]'); if (b) jumpTo(b.dataset.jump); });
function renderBrief() {
  const ls = LESSONS[L], tier = tierOf(L), id = ls.id;
  if (tier === 2 && !hintLv[id]) hintLv[id] = 1;          // a guided practice starts with its wiring table
  const lv = hintLv[id] || 0, bc = blankCode(L);
  const { add } = lessonDelta(L);
  const newParts = add.filter(x => PARTS[x]).map(x => PART_NAME[x] || x);
  let h = `<p class="tier t${tier}">${TIER_NAME[tier][0]}<small>${TIER_NAME[tier][1]}</small></p>
    <h2>${esc(ls.t)}<span>${esc(ls.te)}</span></h2>
    ${needChips(id)}
    ${newParts.length ? `<ul class="parts">${newParts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>` : ''}
    <p class="note">${tier === 3 ? '這一題不給步驟：用「需要先會」的那幾課，自己接線、自己寫程式。卡住了再依序打開提示。' : '接線表在下面，程式有幾行要自己填。卡住了再打開提示。'}<br>${tier === 3 ? 'No steps here: combine the lessons above, wire it and write it yourself. Open the hints in order only when stuck.' : 'The wiring table is below and a few lines of code are yours to fill in. Open the hints only when stuck.'}</p>`;
  if (lv >= 1) h += `<div class="hintbox"><b>提示 1 · 接線表 WIRING</b>${wiringTable(L)}</div>`;
  if (tier === 2 && bc.n) h += `<div class="snip fill"><b>程式填空 · ${esc(id)}.ino · 填 ${bc.n} 行</b><pre>${bc.html}</pre></div>`;
  h += '<div class="hints">';
  if (lv < 1) h += '<button type="button" class="btn" data-hint="1">提示 1：接線表 Wiring table</button>';
  h += `<button type="button" class="btn" data-hint="2"${lv < 1 ? ' disabled' : ''}>提示 2：一步一步接線 Step by step</button>`;
  h += `<button type="button" class="btn" data-hint="3"${lv < 1 ? ' disabled' : ''}>提示 3：完整程式並執行 Full code, and run</button></div>`;
  $('#brief').innerHTML = h;
}
$('#brief').addEventListener('click', e => {
  const b = e.target.closest('[data-hint]'); if (!b || b.disabled) return;
  const id = LESSONS[L].id, n = +b.dataset.hint;
  hintLv[id] = Math.max(hintLv[id] || 0, n);
  if (n === 1) renderBrief(); else if (n === 2) go(L, 0, true); else setMode('run');
});

/* ---------- mode ---------- */
document.addEventListener('click', e => { const b = e.target.closest('[data-view]'); if (b) setView(b.dataset.view); });
// three views over two modes: 步驟 and 程式 are both the build mode; 執行 runs the sketch
function setView(v) {
  if (v !== 'code') { if (v !== view) setMode(v); return; }
  if (CH) return;
  view = 'code';
  if (mode === 'run') { mode = 'build'; stopRun(); }
  showView(); quietGo = true; go(L, SI, false); quietGo = false; viewTop();
}
function showView() {
  document.querySelectorAll('#vtabs [data-view]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.view === view)));
  $('#pBuild').hidden = view !== 'build'; $('#pCode').hidden = view !== 'code'; $('#pRun').hidden = view !== 'run'; $('#pnav').hidden = mode !== 'build';
  $('#cap').hidden = mode !== 'build'; $('#hud').hidden = mode !== 'run';
}
function viewTop() { const top = $('#pbody').getBoundingClientRect().top - pinnedLine(); if (top < 0) scrollBody(top, false); if (isFull()) $('#pbody').scrollTop = 0; }
function setMode(m) {
  mode = m; view = m; listKey = '';
  showView();
  if (m === 'run' && CH) {
    initAudio(); sync(false); stepMarks(); upload(lessonCode()); renderTry(); setRunning(true);
    $('#chBanner').hidden = false; $('#chKind').textContent = CH.dbg ? '除錯關卡 · DEBUG' : '延伸挑戰 · CHALLENGE'; $('#chName').textContent = `${CH.id} · ${CH.t}`;
    const c = CH.cam || [[30, 14, -20], 480, 0, .8]; S3.focus(V(...c[0]), c[1], c[2], c[3]);
    viewTop();
    renderPredict(); renderDebug(); renderDrv();
    return;
  }
  if (m === 'run') {
    initAudio();
    const steps = LESSONS[L].steps;
    if (tierOf(L) >= 2) hintLv[LESSONS[L].id] = 3;
    if (!steps[SI].run) { SI = steps.length - 1; while (SI > 0 && !steps[SI].run) SI--; if (!steps[SI].run) SI = steps.length - 1; }
    go(L, SI, false);
    stepMarks();
    const cs = LESSONS[L].steps[SI].cam; if (cs) S3.focus(V(...cs[0]), cs[1], cs[2], cs[3]); else S3.focus(V(-8, 18, -95), 490, .18, .86);
    viewTop();
  } else {
    stopRun();
    quietGo = true; go(Math.max(0, L), SI, false); quietGo = false;
    scrollToStep(false);
  }
}

/* ---------- running the sketch ---------- */
function stopRun() { R.motV = 0; R.m = null; R.hw = null; setBuzz(false); renderOutputs({}); renderHBLive(null); }
function serialOut(s, t) {
  R.serPend = (R.serPend || '') + s;
  let i;
  while ((i = R.serPend.indexOf('\n')) >= 0) {
    const line = R.serPend.slice(0, i).replace(/\r$/, ''); R.serPend = R.serPend.slice(i + 1);
    R.serLines.push({ t, s: line });
  }
  if (R.serLines.length > 300) R.serLines.splice(0, R.serLines.length - 300);
  R.serDirty = true; R.txReal = performance.now();
}
function fmtT(us) { const ms = Math.floor(us / 1000); const h = Math.floor(ms / 3600000), m = Math.floor(ms / 60000) % 60, s = Math.floor(ms / 1000) % 60; return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms % 1000).padStart(3, '0')}`; }
function renderSerial() {
  if (!R.serDirty) return;
  if ($('#ideSer').hidden) { if (R.serLines.length || R.serPend) $('#serB').classList.add('new'); else $('#serB').classList.remove('new'); return; }
  R.serDirty = false;
  const el = $('#ser'); const atEnd = el.scrollTop + el.clientHeight >= el.scrollHeight - 8;
  const lines = R.serLines.slice(-160).map(x => (R.ts ? `<span class="ts">${fmtT(x.t)} -&gt; </span>` : '') + esc(x.s));
  if (R.serPend) lines.push((R.ts ? '<span class="ts">…</span>' : '') + esc(R.serPend));
  el.innerHTML = lines.join('\n');
  if (atEnd) el.scrollTop = el.scrollHeight;
}
function showCerr(e, wasRunning) {
  $('#cerr').hidden = false; panelTab('out');
  $('#cerr').innerHTML = `Compilation error, line ${e.line || '?'}: ${esc(e.en || e.zh)}<small>編譯錯誤 · 第 ${e.line || '?'} 行：${esc(e.zh)}</small><small>${wasRunning ? '上傳失敗，板子上還在跑上一支程式。 The upload failed; the board keeps running the previous sketch.' : ''}</small>`;
}
function upload(code) {
  R.err = null; $('#cerr').hidden = true; outMsg('');
  let prog;
  try { prog = Interp.compile(code); }
  catch (e) {
    R.err = e;
    outMsg(''); showCerr(e, !!R.m);
    $('#codeName').textContent = (CH ? CH.id + ' ' + CH.t : LESSONS[L].id + '.ino') + (edits[ckey()] !== undefined ? ' · 已修改 edited' : '');
    renderCode(code); return false;
  }
  R.serLines = []; R.serPend = ''; R.serDirty = true;
  const circ = makeCircuit();
  R.hw = new Circuit.HW(circ, { usb: stateAt(L, curS()).usb, onSerial: serialOut, distance: () => (R.noObs ? null : R.dist), battery: () => R.batOn, light: () => (CH && CH.dino ? R.dinoLight : R.shadeDown ? .05 : R.light), knob: () => R.knob, floor: () => floorBlack(), enaJumper: () => !stateAt(L, curS()).enaOff });
  R.m = new Interp.Machine(prog, R.hw);
  R.vPrev = 0; R.lastLine = 0;
  for (const p of circ.parts) if (p.type === 'servo') R.hw.servo[p.id].angle = R.hw.servo[p.id].target = 0;
  foldDefaults(code);
  renderCode(code);
  $('#codeName').textContent = (CH ? CH.id + ' ' + CH.t : LESSONS[L].id + '.ino') + (edits[ckey()] !== undefined ? ' · 已修改 edited' : '');
  return true;
}
/* which folded panels start open: the serial monitor when the sketch prints, the pins when it does not or when debugging */
let foldKey = '';
function foldDefaults(code) {
  const k = UNIT + ckey(); if (k === foldKey) return; foldKey = k;
  const ser = /Serial\./.test(code);
  $('#fWatch').open = !ser || !!(CH && CH.dbg);
}
function setRunning(on) { R.running = on; $('#play').textContent = on ? '❚❚ 暫停 Pause' : '▶ 繼續 Play'; }
$('#play').addEventListener('click', () => { if (!R.m || R.m.done) upload(lessonCode()); setRunning(!R.running || !R.m); });
$('#stepB').addEventListener('click', () => {
  if (!R.m) { if (!upload(lessonCode())) return; }
  setRunning(false);
  R.m.run(Infinity, { stepLine: true });
  R.stepFlash = performance.now();
});
$('#resetB').addEventListener('click', () => { upload(lessonCode()); });
document.querySelectorAll('#spdSeg button').forEach(b => b.addEventListener('click', () => {
  R.speed = +b.dataset.spd; document.querySelectorAll('#spdSeg button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
}));

/* code view with scrubbable numbers */
/* token colours follow the Arduino IDE 2 theme: types and Arduino constants teal, function calls orange, control words green */
const TYPE_W = new Set('void int long float double bool boolean byte char unsigned const Servo String HIGH LOW INPUT OUTPUT INPUT_PULLUP LED_BUILTIN A0 A1 A2 A3 A4 A5'.split(' '));
const CTRL_W = new Set('if else for while do return break continue switch case'.split(' '));
function hlWords(t) {
  let out = '', i = 0; const re = /[A-Za-z_]\w*/g; let m;
  while ((m = re.exec(t))) {
    out += esc(t.slice(i, m.index)); i = m.index + m[0].length;
    const w = m[0], call = /^\s*\(/.test(t.slice(i));
    const c = CTRL_W.has(w) ? 'ct' : TYPE_W.has(w) ? 'kw' : w === 'true' || w === 'false' ? 'cn' : w === 'Serial' || call ? 'fn' : '';
    out += c ? `<span class="${c}">${w}</span>` : w;
  }
  return out + esc(t.slice(i));
}
function hlLine(src, offset) {
  // split off the comment, then mark strings, numbers, words
  let code = src, cm = '';
  const ci = src.indexOf('//');
  if (ci >= 0) { code = src.slice(0, ci); cm = src.slice(ci); }
  const pp = /^(\s*#\s*\w+)(.*)$/.exec(code);
  if (pp) return `<span class="pp">${esc(pp[1])}</span><span class="st">${esc(pp[2])}</span>` + (cm ? `<span class="cm">${esc(cm)}</span>` : '');
  const parts = []; let i = 0;
  const re = /"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)'|(?<![\w.])\d+(?:\.\d+)?\b/g; let m;
  while ((m = re.exec(code))) {
    parts.push({ t: code.slice(i, m.index) });
    if (m[0][0] === '"' || m[0][0] === "'") parts.push({ t: m[0], c: 'st' }); else parts.push({ t: m[0], c: 'nm', pos: offset + m.index });
    i = m.index + m[0].length;
  }
  parts.push({ t: code.slice(i) });
  let html = parts.map(p => {
    if (p.c === 'st') return `<span class="st">${esc(p.t)}</span>`;
    if (p.c === 'nm') return `<span class="nm" data-pos="${p.pos}" data-len="${p.t.length}">${esc(p.t)}</span>`;
    return hlWords(p.t);
  }).join('');
  if (cm) html += `<span class="cm">${esc(cm)}</span>`;
  return html;
}
let shownCode = '';
function renderCode(code) {
  shownCode = code;
  const lines = code.split('\n'); let off = 0; const out = [];
  const link = new Set(linkedLines(code, CH ? CH.link : LESSONS[L].steps[SI].code));
  lines.forEach((ln, i) => {
    out.push(`<span class="ln${link.has(i + 1) ? ' lk' : ''}${R.err && R.err.line === i + 1 ? ' err' : ''}" data-l="${i + 1}"><i>${i + 1}</i>${hlLine(ln, off) || ' '}</span>`);
    off += ln.length + 1;
  });
  $('#codeView').innerHTML = out.join('');
  R.lastLine = -1;
}
let scrub = null;
$('#codeView').addEventListener('pointerdown', e => {
  const n = e.target.closest('.nm'); if (!n) return;
  e.preventDefault(); n.setPointerCapture(e.pointerId); n.classList.add('drag');
  const txt = n.textContent; const dec = txt.includes('.') ? txt.split('.')[1].length : 0;
  const v = parseFloat(txt);
  const step = dec ? Math.pow(10, -dec) : v >= 1000 ? 100 : v >= 100 ? 10 : v >= 20 ? 5 : 1;
  scrub = { n, x: e.clientX, v, step, dec, pos: +n.dataset.pos, len: +n.dataset.len, moved: false };
});
$('#codeView').addEventListener('pointermove', e => {
  if (!scrub) return;
  const dv = Math.round((e.clientX - scrub.x) / 6) * scrub.step;
  let nv = Math.max(0, scrub.v + dv); if (!scrub.dec) nv = Math.round(nv);
  const t = scrub.dec ? nv.toFixed(scrub.dec) : String(nv);
  if (t !== scrub.n.textContent) { scrub.n.textContent = t; scrub.moved = true; }
});
function endScrub() {
  if (!scrub) return; const s = scrub; scrub = null; s.n.classList.remove('drag');
  if (!s.moved) return;
  const code = shownCode.slice(0, s.pos) + s.n.textContent + shownCode.slice(s.pos + s.len);
  edits[ckey()] = code; upload(code); setRunning(true);
}
$('#codeView').addEventListener('pointerup', endScrub); $('#codeView').addEventListener('pointercancel', endScrub);
$('#editB').addEventListener('click', () => {
  const on = $('#editB').getAttribute('aria-pressed') !== 'true';
  $('#editB').setAttribute('aria-pressed', String(on));
  $('#codeView').hidden = on; $('#codeEdit').hidden = !on;
  if (on) { $('#codeEdit').value = shownCode; $('#codeEdit').focus(); }
});
/* the IDE frame: ✓ Verify compiles only, → Upload compiles and restarts the board; messages go to the Output tab */
const editing = () => $('#editB').getAttribute('aria-pressed') === 'true';
function outMsg(t) { $('#outPre').textContent = t; }
function panelTab(k) {
  if (k === 'ser' && $('#ptSer').hidden) k = 'out';
  $('#ptOut').setAttribute('aria-pressed', String(k === 'out')); $('#ptSer').setAttribute('aria-pressed', String(k === 'ser'));
  $('#ideOut').hidden = k !== 'out'; $('#ideSer').hidden = k !== 'ser'; $('#serAct').hidden = k !== 'ser';
  if (k === 'ser') { $('#serB').classList.remove('new'); R.serDirty = true; }
}
function serMon(open) {
  $('#ptSer').hidden = !open; $('#serB').setAttribute('aria-pressed', String(open));
  panelTab(open ? 'ser' : 'out');
}
$('#serB').addEventListener('click', () => serMon($('#ptSer').hidden || $('#ideSer').hidden));
$('#ptOut').addEventListener('click', () => panelTab('out'));
$('#ptSer').addEventListener('click', e => { if (e.target.closest('#serX')) serMon(false); else panelTab('ser'); });
$('#verB').addEventListener('click', () => {
  const code = editing() ? $('#codeEdit').value : shownCode || lessonCode();
  panelTab('out');
  try { Interp.compile(code); R.err = null; $('#cerr').hidden = true; outMsg('Done compiling.'); if (!editing()) renderCode(code); }
  catch (e) { R.err = e; outMsg(''); showCerr(e, false); if (!editing()) renderCode(code); }
});
$('#upB').addEventListener('click', () => {
  if (editing()) {
    const code = $('#codeEdit').value; edits[ckey()] = code;
    if (upload(code)) { $('#editB').click(); setRunning(true); outMsg('Done uploading.'); }
    else { $('#codeView').hidden = true; }
    return;
  }
  if (upload(lessonCode())) { setRunning(true); outMsg('Done uploading.'); }
});
$('#codeEdit').addEventListener('keydown', e => {
  if (e.key === 'Tab') { e.preventDefault(); const t = e.target, a = t.selectionStart; t.value = t.value.slice(0, a) + '  ' + t.value.slice(t.selectionEnd); t.selectionStart = t.selectionEnd = a + 2; }
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'u') { e.preventDefault(); $('#upB').click(); }
});
$('#origB').addEventListener('click', () => { delete edits[ckey()]; if ($('#editB').getAttribute('aria-pressed') === 'true') $('#editB').click(); upload(lessonCode()); setRunning(true); });
$('#impB').addEventListener('click', () => { const id = ckey(); delete edits[id]; edits[id] = improve(lessonCode()); if ($('#editB').getAttribute('aria-pressed') === 'true') $('#editB').click(); upload(edits[id]); setRunning(true); });

/* obstacle */
function setDist(d, quiet) { R.dist = Math.max(2, Math.min(100, d)); $('#dist').value = R.dist; $('#dv').textContent = R.dist.toFixed(1) + ' cm'; placeObstacle(); }
$('#dist').addEventListener('input', e => { if (R.noObs) toggleObs(); setDist(+e.target.value); });
$('#handB').addEventListener('click', () => { if (R.noObs) toggleObs(); setDist(3); });
function toggleObs() { R.noObs = !R.noObs; $('#noObs').setAttribute('aria-pressed', String(R.noObs)); $('#noObs').textContent = R.noObs ? '放回擋板 Put back' : '移走擋板 Remove'; S3.obstacle.visible = !R.noObs && built.has('us') && stateAt(L, curS()).usb; }
$('#noObs').addEventListener('click', toggleObs);
$('#batB').addEventListener('change', e => { R.batOn = e.target.checked; const b = built.get('bat'); if (b) b.obj.knob.position.x = R.batOn ? -34.5 : -31.5; });
const bb = $('#btnB');
bb.addEventListener('pointerdown', e => { e.preventDefault(); bb.setPointerCapture(e.pointerId); setBtn(true); });
bb.addEventListener('pointerup', () => setBtn(false)); bb.addEventListener('pointercancel', () => setBtn(false));
bb.addEventListener('keydown', e => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); setBtn(true); } });
bb.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') setBtn(false); });
$('#light').addEventListener('input', e => { R.light = e.target.value / 100; $('#lightV').textContent = e.target.value + '%'; });
$('#knob').addEventListener('input', e => { R.knob = e.target.value / 100; $('#knobV').textContent = Math.round(R.knob * 270 - 135) + '°'; });
$('#irS').addEventListener('input', e => { R.floor = e.target.value / 100; $('#irV').textContent = floorBlack() > .5 ? '黑線 black' : '白地 white'; });
{ const ib = $('#irB'); const up = () => { R.floorDown = false; ib.setAttribute('aria-pressed', 'false'); $('#irV').textContent = floorBlack() > .5 ? '黑線 black' : '白地 white'; };
  ib.addEventListener('pointerdown', e => { e.preventDefault(); ib.setPointerCapture(e.pointerId); R.floorDown = true; ib.setAttribute('aria-pressed', 'true'); $('#irV').textContent = '黑線 black'; });
  ib.addEventListener('pointerup', up); ib.addEventListener('pointercancel', up); }
const sh = $('#shadeB');
sh.addEventListener('pointerdown', e => { e.preventDefault(); sh.setPointerCapture(e.pointerId); R.shadeDown = true; sh.setAttribute('aria-pressed', 'true'); });
const unshade = () => { R.shadeDown = false; sh.setAttribute('aria-pressed', 'false'); };
sh.addEventListener('pointerup', unshade); sh.addEventListener('pointercancel', unshade);
$('#chBack').addEventListener('click', () => { if (CH && CH.batOff) setBat(true); CH = null; $('#chBanner').hidden = true; setMode('build'); });
$('#carB').addEventListener('change', e => { R.car = e.target.checked; });
$('#fault').addEventListener('change', e => { fault = e.target.checked; sync(false); if (mode === 'run' && R.hw) R.hw.c = makeCircuit(); });
$('#tsB').addEventListener('click', () => { R.ts = !R.ts; $('#tsB').setAttribute('aria-pressed', String(R.ts)); R.serDirty = true; });
$('#clr').addEventListener('click', () => { R.serLines = []; R.serPend = ''; R.serDirty = true; });
function setBtn(on) {
  if (R.btnDown === on) return; R.btnDown = on;
  const b = built.get('btn'); if (b) b.obj.cap.position.y = b.obj.capY - (on ? .9 : 0);
  if (R.hw) R.hw.c = makeCircuit();
  $('#btnB').setAttribute('aria-pressed', String(on));
}
S3.hooks = {
  down(e) {
    const bt = built.get('btn');
    if (bt && mode === 'run') { const h = S3.ray(e).intersectObject(bt.obj.group, true); if (h.length) { R.dragBtn = true; setBtn(true); return true; } }
    if (!S3.obstacle.visible) return false;
    const hit = S3.ray(e).intersectObject(S3.obstacle, true);
    if (hit.length) { R.dragObs = true; S3.stage.style.cursor = 'grabbing'; return true; }
    return false;
  },
  drag(e) {
    if (R.dragBtn) return;
    const rc = S3.ray(e); const pl = new THREE.Plane(V(0, 1, 0), -40); const p = new THREE.Vector3();
    if (rc.ray.intersectPlane(pl, p)) { const us = built.get('us'); if (us) setDist((us.obj.faceZ - p.z) / 10); }
  },
  up() { R.dragObs = false; S3.stage.style.cursor = ''; if (R.dragBtn) { R.dragBtn = false; setBtn(false); } },
  hover(e) {
    if (!S3.obstacle.visible) return;
    const hit = S3.ray(e).intersectObject(S3.obstacle, true);
    S3.stage.style.cursor = hit.length ? 'grab' : '';
  },
};

/* sound */
let actx = null, osc = null, gain = null;
function initAudio() {
  if (actx) return;
  try {
    actx = new (window.AudioContext || window.webkitAudioContext)();
    osc = actx.createOscillator(); osc.type = 'square'; osc.frequency.value = 2400;
    const f = actx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 3800;
    gain = actx.createGain(); gain.gain.value = 0;
    osc.connect(f); f.connect(gain); gain.connect(actx.destination); osc.start();
  } catch (e) { actx = null; }
}
let buzzing = false;
document.addEventListener('pointerdown', () => { if (actx && actx.state === 'suspended') actx.resume(); });
function setBuzz(on) {
  on = on && $('#snd').checked && mode === 'run';
  if (on === buzzing || !gain) { buzzing = on && !!gain; return; }
  buzzing = on;
  const t = actx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(on ? .045 : 0, t, .004);
}

/* ---------- per-frame outputs ---------- */
function renderOutputs(out, vt0, vt1) {
  for (const [id, b] of built) {
    if (b.kind !== 'part') continue;
    const o = out[id] || {};
    if (b.spec.type === 'led') {
      const on = !!o.on;
      const br = on ? (o.b !== undefined ? o.b : 1) : 0;
      b.obj.mat.emissiveIntensity = 6 * br; b.obj.spr.material.opacity = br; b.obj.light.intensity = 2.2 * br;
    } else if (b.spec.type === 'buzzer') {
      b.obj.on = !!o.on;
    } else if (b.spec.type === 'ldr') {
      const lt = CH && CH.dino ? R.dinoLight : R.shadeDown ? .05 : R.light;
      b.obj.shade.material.opacity = (1 - lt) * .75;
    } else if (b.spec.type === 'ir') {
      if (b.obj.card) b.obj.card.position.z = -22 * (R.floorDown ? 1 : R.floor);
    } else if (b.spec.type === 'pot') {
      b.obj.knob.rotation.y = -(R.knob - .5) * 1.5 * Math.PI;
    } else if (b.spec.type === 'drv') {
      b.obj.pled.emissiveIntensity = o.power ? 3 : 0;
    } else if (b.spec.type === 'servo') {
      const a = o.angle !== undefined ? o.angle : 0;
      b.obj.horn.rotation.y = Math.PI / 2 - a * Math.PI / 180;
    }
  }
  // wires lit when their net is HIGH, or was HIGH at some point during this frame
  const sig = $('#sig').checked && mode === 'run' && R.hw;
  for (const [, b] of built) {
    if (b.kind !== 'wire') continue;
    let lit = false;
    if (sig && !b.spec.loose) {
      const hw = R.hw, n = hw.c.net(b.obj.A.key);
      const mem = hw.c.members.get(n) || [];
      if (!mem.includes('U:5V') && !mem.includes('U:GND')) {
        for (const p of hw.pinsOnNet(n)) {
          if (hw.mode[p] === 1 && (hw.out[p] || (hw.hiMark[p] !== undefined && hw.hiMark[p] > vt0 && hw.hiMark[p] <= vt1))) lit = true;
        }
        if (!lit && hw.echo) {
          const hc = hw.c.parts.find(p => p.type === 'hc');
          if (hc && hw.c.net(hw.c.pk[hc.id].Echo) === n && hw.echo.s < vt1 && hw.echo.e > vt0) lit = true;
        }
      }
    }
    b.obj.mat.emissiveIntensity = lit ? .85 : 0;
  }
  const hw = R.hw;
  const usb = S3.uno.userData.usb;
  S3.ledON.emissiveIntensity = usb ? 2.2 : 0;
  S3.ledL.emissiveIntensity = hw && hw.mode[13] === 1 && hw.out[13] ? 2.2 : 0;
  const tx = R.txReal && performance.now() - R.txReal < 45 && mode === 'run';
  S3.ledTX.emissiveIntensity = tx ? 2.2 : 0;
}

let lastVars = '', lastPins = '';
function renderWatch() {
  const m = R.m, hw = R.hw;
  $('#vt').textContent = `t = ${m ? (m.t / 1e6).toFixed(3) : '0.000'} s · loop ${m ? m.loops : 0}`;
  let vh = '';
  if (m) for (const [k, v] of m.watch) vh += `<span><span>${esc(k)}</span><span>${typeof v.v === 'number' ? (v.ty === 'f' ? v.v.toFixed(2) : v.v) : esc(String(v.v))}</span></span>`;
  if (!vh) vh = '<span><span style="color:var(--ink-3)">—</span></span>';
  if (vh !== lastVars) { $('#vars').innerHTML = vh; lastVars = vh; }
  let ph = '';
  if (hw) {
    const names = {};
    for (const [, b] of built) if (b.kind === 'wire') for (const e of [b.spec.from, b.spec.to]) { const mm = /^U:(D\d+)$/.exec(e); if (mm) names[+mm[1].slice(1)] = b.spec; }
    const lab = PIN_LABELS[UNIT] || {};
    for (const p of Object.keys(names).map(Number).sort((a, b) => b - a)) {
      const md = hw.mode[p]; const l = hw.level(hw.netOfPin(p));
      let st = md === 1 ? (hw.out[p] ? 'h' : 'l') : l === 1 ? 'h' : l === 0 ? 'l' : md === 2 ? 'h' : 'f';
      let txt = st === 'h' ? 'HIGH' : st === 'l' ? 'LOW' : '浮接';
      let io = md === 1 ? 'OUT' : md === 2 ? 'PULLUP' : 'IN';
      if (md === 3) { io = 'SERVO'; st = 'h'; txt = 'PWM ' + (hw.servoCmd[p] !== undefined ? hw.servoCmd[p] + '°' : ''); }
      else if (md === 1 && hw.pwm[p] !== undefined) { io = 'PWM'; st = hw.pwm[p] > 0 ? 'h' : 'l'; txt = String(hw.pwm[p]); }
      ph += `<span><span>D${p} ${lab[p] || ''}</span><span><small style="color:var(--ink-3)">${io}</small> <em class="${st}">${txt}</em></span></span>`;
    }
    for (const [id, b] of built) if (b.kind === 'part' && b.spec.type === 'servo') ph += `<span><span>SG90</span><span>${Math.round(hw.servo[id].angle)}°</span></span>`;
    if (built.has('mot')) ph += `<span><span>馬達 motor</span><span>${motorText()}</span></span>`;
  }
  if (!ph) ph = '<span><span style="color:var(--ink-3)">—</span></span>';
  if (ph !== lastPins) { $('#pins').innerHTML = ph; lastPins = ph; }
}
function renderLine() {
  const m = R.m; if (!m) { $('#waitln').textContent = R.err ? '' : '—'; return; }
  const ln = m.line;
  const stl = `Ln ${ln || 1}, Col 1`; if ($('#ideLn').textContent !== stl) $('#ideLn').textContent = stl;
  if (ln !== R.lastLine) {
    const cv = $('#codeView');
    const prev = cv.querySelector('.ln.cur'); if (prev) prev.classList.remove('cur');
    const el = cv.querySelector(`.ln[data-l="${ln}"]`);
    if (el) {
      el.classList.add('cur');
      if (!R.running || R.speed < .05) { const top = el.offsetTop - cv.clientHeight / 2; if (Math.abs(cv.scrollTop - top) > cv.clientHeight / 3) cv.scrollTop = top; }
    }
    R.lastLine = ln;
  }
  let w = '';
  if (m.done && m.error) w = '';
  else if (m.waitUntil > m.t) {
    const left = (m.waitUntil - m.t);
    const k = m.waitKind === 'delay' ? 'delay 等待中' : m.waitKind === 'pulse' ? 'pulseIn 等回波' : m.waitKind === 'us' ? 'delayMicroseconds' : '等待';
    w = `第 ${ln} 行 · ${k} · 還剩 ${left >= 1000 ? (left / 1000).toFixed(1) + ' ms' : left.toFixed(0) + ' µs'}${m.waitKind === 'delay' && R.speed < .05 && $('#ff').checked ? ' · 快轉 1×' : ''}`;
  } else w = `第 ${ln} 行 · line ${ln}`;
  if (!R.running) w = '暫停 · ' + w;
  $('#waitln').textContent = w;
  if (m.done && m.error && !R.err) {
    R.err = m.error; $('#cerr').hidden = false; panelTab('out');
    $('#cerr').innerHTML = `執行錯誤 · 第 ${m.error.line} 行：${esc(m.error.zh)}<small>${esc(m.error.en)}</small>`;
  }
}
function motorText1(v) {
  const rpm = Math.round(Math.abs(v) * 200);
  if (rpm < 3) return '停止 stop';
  return (v > 0 ? '正轉 ↻ ' : '反轉 ↺ ') + rpm + ' rpm';
}
function motorText() { return built.has('mot2') ? `左 L ${motorText1(R.motV)} · 右 R ${motorText1(R.motV2)}` : motorText1(R.motV); }
/* the floor under the line sensor: slider 0 (white) … 1 (the black tape centred under it); the reading swings across the tape's edge */
function floorBlack() { const f = R.floorDown ? 1 : R.floor; return Math.max(0, Math.min(1, (f - .42) / .22)); }
function renderHud() {
  $('#hud').hidden = mode !== 'run' || !(built.has('us') || built.has('mot'));
  $('#hMot').hidden = !built.has('mot'); if (built.has('mot')) $('#hMotV').textContent = motorText();
  $('#hSonar').hidden = !built.has('us');
  const us = built.get('us');
  $('#hReal').textContent = R.noObs || !us ? '沒有擋板 none' : R.dist.toFixed(1) + ' cm';
  const d = R.m && R.m.watch.get('d');
  const hd = $('#hD');
  hd.textContent = d ? String(d.v) : '--';
  hd.classList.toggle('near', !!(d && d.v <= 10));
  let note = '';
  if (R.hw && R.m && R.m.waitKind === 'pulse' && R.m.waitInfo && R.m.waitInfo.why !== 'ok') note = R.m.waitInfo.why === 'timeout' ? '等太久，pulseIn 回傳 0' : '等不到回波 · no echo';
  else if (d && d.v === 0) note = 'd = 0：沒有量到回波';
  else if (d && d.v > 400) note = '超出量測範圍（約 38 ms 逾時）';
  $('#hNote').textContent = note;
}
function renderPing(vt) {
  const hw = R.hw, us = built.get('us');
  for (const p of S3.pings) p.visible = false;
  if (!hw || !us || !hw.ping || R.speed > .011 || !hw.ping.dist) return;
  const pg = hw.ping, D = pg.dist * 10, tof = pg.tof;
  const f = (vt - pg.t0) / tof; if (f < 0 || f > 1) return;
  const s = f * 2 * D, o = us.obj;
  for (let i = 0; i < 3; i++) {
    const r = s - i * 7; if (r <= 1) continue;
    const back = s > D;
    const m = S3.pings[(back ? 3 : 0) + i];
    if (!back) { m.position.set(o.cx, o.sy, o.faceZ); m.rotation.set(-Math.PI / 2, 0, 0); }
    else { if (r < D) continue; m.position.set(o.cx, o.sy, o.faceZ - 2 * D); m.rotation.set(Math.PI / 2, 0, 0); }
    m.visible = true; m.scale.setScalar(r); m.material.opacity = [.34, .16, .07][i];
  }
}
/* ---------- 跳恐龍：螢幕上的小遊戲，光敏電阻貼在恐龍前方 ---------- */
const DZ = { W: 360, H: 120, gy: 98, dx: 36, dw: 18, dh: 22, spot: 108, v: .22 };
const dino = { y: 0, vy: 0, cacti: [], next: 300, score: 0, best: 0, over: 0, pressed: false, jumps: 0 };
function dinoReset() { dino.y = 0; dino.vy = 0; dino.cacti = []; dino.next = 260; dino.score = 0; dino.over = 0; }
function dinoStep(ms) {
  const steps = Math.ceil(ms / 4);
  for (let i = 0; i < steps; i++) {
    const dt = ms / steps;
    if (dino.over > 0) { dino.over -= dt; if (dino.over <= 0) dinoReset(); continue; }
    for (const c of dino.cacti) c.x -= DZ.v * dt;
    dino.next -= DZ.v * dt;
    if (dino.next <= 0) { dino.cacti.push({ x: DZ.W + 4, w: 9 + Math.random() * 7, h: 18 + Math.random() * 12 }); dino.next = 230 + Math.random() * 190; }
    dino.cacti = dino.cacti.filter(c => { if (c.x + c.w < 0) { dino.score++; dino.best = Math.max(dino.best, dino.score); return false; } return true; });
    // the servo presses the space bar when its arm passes 25°
    const sv = R.hw && R.hw.servo.sv ? R.hw.servo.sv.angle : 0;
    const press = sv > 25;
    if (press && !dino.pressed && dino.y === 0) { dino.vy = .36; dino.jumps++; }
    dino.pressed = press;
    if (dino.y > 0 || dino.vy > 0) { dino.y += dino.vy * dt; dino.vy -= .0012 * dt; if (dino.y <= 0) { dino.y = 0; dino.vy = 0; } }
    for (const c of dino.cacti) if (c.x < DZ.dx + DZ.dw - 2 && c.x + c.w > DZ.dx + 3 && dino.y < c.h - 2) { dino.over = 900; break; }
  }
  R.dinoLight = dino.cacti.some(c => c.x <= DZ.spot + 3 && c.x + c.w >= DZ.spot - 3) ? .1 : .9;
  drawDino();
}
function drawDino() {
  const cv = $('#dinoCv'); const g = cv.getContext('2d');
  g.fillStyle = '#fbfaf6'; g.fillRect(0, 0, DZ.W, DZ.H);
  g.strokeStyle = '#7a766c'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, DZ.gy + .5); g.lineTo(DZ.W, DZ.gy + .5); g.stroke();
  g.fillStyle = '#3a3935';
  for (const c of dino.cacti) { g.fillRect(c.x, DZ.gy - c.h, c.w, c.h); g.fillRect(c.x - 3, DZ.gy - c.h * .65, 3, 6); g.fillRect(c.x + c.w, DZ.gy - c.h * .5, 3, 6); }
  const dy = DZ.gy - DZ.dh - dino.y;
  g.fillStyle = dino.over > 0 ? '#c8452e' : '#3a3935';
  g.fillRect(DZ.dx, dy + 6, DZ.dw - 4, DZ.dh - 10); g.fillRect(DZ.dx + 6, dy, DZ.dw, 9); g.fillRect(DZ.dx + 2, dy + DZ.dh - 4, 4, 4); g.fillRect(DZ.dx + 10, dy + DZ.dh - 4, 4, 4);
  g.fillStyle = '#fbfaf6'; g.fillRect(DZ.dx + 18, dy + 2, 2, 2);
  g.strokeStyle = '#c8452e'; g.lineWidth = 1.5; g.beginPath(); g.arc(DZ.spot, DZ.gy - 10, 6, 0, 7); g.stroke();
  g.fillStyle = '#c8452e'; g.font = '10px "IBM Plex Mono", monospace'; g.fillText('光敏電阻 LDR', DZ.spot - 26, DZ.gy + 14);
  g.fillStyle = dino.pressed ? '#c8452e' : '#d9d5cc'; g.fillRect(DZ.W - 74, DZ.gy + 5, 66, 12);
  g.fillStyle = dino.pressed ? '#fff' : '#5f5b54'; g.fillText('SPACE', DZ.W - 56, DZ.gy + 14);
  g.fillStyle = '#5f5b54'; g.fillText(`SCORE ${dino.score}   BEST ${dino.best}`, 10, 14);
  if (dino.over > 0) { g.fillStyle = '#c8452e'; g.fillText('GAME OVER', DZ.W / 2 - 28, 46); }
}

/* ---------- 範例影片、QR code 與每一步的連結 ---------- */
function vidCards(list) {
  return (list || []).map(v => `<button type="button" class="vid" data-yt="${esc(v.id)}" data-t="${esc(v.t)}"><img src="https://i.ytimg.com/vi/${esc(v.id)}/mqdefault.jpg" alt="" loading="lazy"><span>範例影片：${esc(v.t)}<small>Example video · ${esc(v.te)}</small></span></button>`).join('');
}
function openModal(title, html) { $('#mTitle').textContent = title; $('#mBody').innerHTML = html; $('#modal').hidden = false; document.body.style.overflow = 'hidden'; $('#mClose').focus(); }
function closeModal() { $('#modal').hidden = true; $('#mBody').innerHTML = ''; document.body.style.overflow = ''; document.body.classList.remove('printing'); }
$('#mClose').addEventListener('click', closeModal);
$('#modal').addEventListener('click', e => { if (e.target === $('#modal')) closeModal(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#modal').hidden) closeModal(); });
document.addEventListener('click', e => {
  const b = e.target.closest('button[data-yt]'); if (!b) return;
  openModal('範例影片 · ' + b.dataset.t, `<div class="yt"><iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(b.dataset.yt)}?autoplay=1&rel=0" title="${esc(b.dataset.t)}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen></iframe></div><p class="note"><a href="https://youtu.be/${encodeURIComponent(b.dataset.yt)}" target="_blank" rel="noopener">在 YouTube 開啟 Open on YouTube ↗</a></p>`);
});
// #U5-5-2-3 = unit 5, lesson 5-2, step 3 ; #C7-1 = challenge C7-1
function hashFor(l = L, s = SI) { return `${UNIT}-${LESSONS[l].id}` + (BR && l === L ? '' : `-${stepNo(l, s).tag}`) + (UNIT === 'U6' && DRIVER === 'l293d' ? '-L293D' : ''); }
function linkFor(h) { return location.origin + location.pathname + '#' + h; }
function setHash() { if (window.Lab && Lab.onGo) Lab.onGo(); try { history.replaceState(null, '', '#' + (CH ? CH.id + (UNIT === 'U6' && DRIVER === 'l293d' && !CH.dbg ? '-L293D' : '') : hashFor())); } catch (e) {} }
function fromHash() {
  const h = decodeURIComponent((location.hash || '').slice(1)).replace(/-L293D$/i, '');
  let m = /^([CD])(\d)-(\d+)$/i.exec(h);
  if (m) { const u = 'U' + m[2]; const c = ((m[1].toUpperCase() === 'D' ? DEBUGS : CHALLENGES)[u] || []).find(x => x.id.toUpperCase() === h.toUpperCase()); if (c) return { u, ch: c }; }
  m = /^(U\d)(?:-(\d-\d))?(?:-(i?\d+))?$/i.exec(h);
  if (m && UNIT_LESSONS[m[1].toUpperCase()]) {
    const u = m[1].toUpperCase(), ls = UNIT_LESSONS[u];
    let l = m[2] ? ls.findIndex(x => x.id === m[2]) : 0;
    if (l < 0 && OLD_ID[m[2]]) l = ls.findIndex(x => x.id === OLD_ID[m[2]]);     // links made before the lessons were renumbered
    l = Math.max(0, l);
    const st = m[3] ? stepIdx(ls[l], m[3]) : 0;
    if (m[3] && TIER[ls[l].id]) hintLv[ls[l].id] = Math.max(2, hintLv[ls[l].id] || 0);   // a link to a step opens the steps
    return { u, l, s: st };
  }
  return null;
}
function applyHash(t) {
  if (!t) return;
  if (t.u !== UNIT) setUnit(t.u);
  if (t.ch) { startCh(t.ch); return; }
  if (mode === 'run') setMode('build');
  go(t.l, t.s, true);
}
window.addEventListener('hashchange', () => { const t = fromHash(); if (t && (t.ch ? !CH || CH.id !== t.ch.id : t.u !== UNIT || t.l !== L || t.s !== SI || CH)) applyHash(t); });
function qrSvg(text) {
  const q = qrcode(0, 'M'); q.addData(text); q.make();
  return q.createSvgTag({ cellSize: 4, margin: 2, scalable: true });
}
function openQr() {
  const ls = LESSONS[L], st = ls.steps[SI], url = linkFor(hashFor());
  openModal(`${ls.id} ${stepNo(L, SI).zh} · ${st.t}`, `<div class="qrone"><div class="q">${qrSvg(url)}</div><div>
    <p>手機掃描就會打開這一步的 3D 畫面，可以放在實體麵包板旁邊對照。也可以貼在投影片或學習單上。</p>
    <p class="note" style="margin-top:-4px">Scan to open this step in 3D on a phone beside the real breadboard, or paste it on slides and worksheets.</p>
    <code>${esc(url)}</code>
    <div class="qrrow"><button type="button" class="btn" id="qCopy">複製連結 Copy link</button><button type="button" class="btn pri" id="qAll">這一課全部步驟 All steps</button></div></div></div><div id="qGrid"></div>`);
  $('#qCopy').addEventListener('click', () => { try { navigator.clipboard.writeText(url); $('#qCopy').textContent = '已複製 Copied'; } catch (e) {} });
  $('#qAll').addEventListener('click', () => {
    $('#qGrid').innerHTML = `<div class="qrrow" style="margin-top:14px"><button type="button" class="btn pri" id="qPrint">列印 Print</button></div><div class="qrgrid">` + ls.steps.map((x, i) => `<figure>${qrSvg(linkFor(hashFor(L, i)))}<figcaption><b>${esc(ls.id)} · ${stepNo(L, i).intro ? '認識 ' : 'STEP '}${stepNo(L, i).n}</b>${esc(x.t)}</figcaption></figure>`).join('') + '</div>';
    $('#qPrint').addEventListener('click', () => { document.body.classList.add('printing'); window.print(); setTimeout(() => document.body.classList.remove('printing'), 500); });
  });
}

/* ---------- 延伸挑戰與除錯關卡：共用的進入點 ---------- */
function setBat(on) { const b = $('#batB'); if (b.checked !== on) { b.checked = on; b.dispatchEvent(new Event('change')); } }
function startCh(c) {
  if (mode === 'run') stopRun();
  CH = c.goal ? Object.assign({}, c, { dbg: true }) : c;
  if (c.dino) dinoReset();
  if (CH.dbg) { delete edits[ckey()]; dbgS[c.id] = { tried: [], hints: 0, solved: false, fixed: false }; setBat(!c.batOff); }
  mode = 'build'; setMode('run'); setHash();
}
function allDebugs() { const a = []; for (const u in DEBUGS) DEBUGS[u].forEach(d => a.push({ u, d })); return a; }

/* ---------- 除錯關卡 ---------- */
const dbgS = {};               // id → { tried: 選錯的選項, hints: 已開幾層提示, solved, fixed }
function renderDebug() {
  const box = $('#dbg');
  if (!CH || !CH.dbg || mode !== 'run') { box.hidden = true; box.innerHTML = ''; return; }
  const d = CH, s = dbgS[d.id];
  box.hidden = false;
  let h = `<b>除錯關卡 · DEBUG · ${esc(d.id)}</b>
    <p><strong>應該要：</strong>${esc(d.goal[0])}<small>Expected: ${esc(d.goal[1])}</small></p>
    <p><strong>現在：</strong>${esc(d.now[0])}<small>Now: ${esc(d.now[1])}</small></p>`;
  if (!s.solved) {
    h += `<p class="q">先觀察 3D 畫面、腳位和序列埠，再回答：哪裡出了問題？<small>Study the 3D view, the pins and the monitor first. Then: what is wrong?</small></p>
      <div class="opts">${d.o.map((o, i) => `<button type="button" class="btn" data-ans="${i}"${s.tried.includes(i) ? ' disabled' : ''}>${s.tried.includes(i) ? '✗ ' : ''}${esc(o[0])}<small>${esc(o[1])}</small></button>`).join('')}</div>`;
    if (s.tried.length) h += '<p class="res no" style="margin-top:8px">不是這個。再觀察一下，或打開下一層提示。<small>Not that. Look again, or open the next hint.</small></p>';
    const HN = ['提示 1：哪一類問題', '提示 2：該看哪裡', '提示 3：指出位置'];
    for (let i = 0; i < s.hints; i++) h += `<p class="res" style="margin-top:8px"><strong>${HN[i]}</strong><br>${esc(d.hints[i][0])}<small>${esc(d.hints[i][1])}</small></p>`;
    if (s.hints < 3) h += `<button type="button" class="skip" data-hintn="1">打開${HN[s.hints]} Open hint ${s.hints + 1}</button>`;
  } else {
    h += `<p class="res"><strong>✓ 找到了：${esc(d.o[d.a][0])}</strong><small>Found it: ${esc(d.o[d.a][1])}</small></p>
      <p>為什麼：${esc(d.why[0])}<small>Why: ${esc(d.why[1])}</small></p>
      <p><small style="display:inline">選錯 ${s.tried.length} 次・用了 ${s.hints} 層提示 · ${s.tried.length} wrong, ${s.hints} hint${s.hints === 1 ? '' : 's'}</small></p>`;
    h += s.fixed ? '<button type="button" class="btn" data-break="1" style="width:100%">↺ 回到壞掉的樣子 Break it again</button>'
      : '<button type="button" class="btn pri" data-fix="1" style="width:100%">修好，再跑一次 Fix it and run</button>';
  }
  box.innerHTML = h;
}
function applyFix(on) {
  const src = allDebugs().find(x => x.d.id === CH.id).d, f = src.fix || {};
  dbgS[src.id].fixed = on;
  CH = Object.assign({}, src, { dbg: true }, on ? { rig: f.rig || src.rig, code: f.code || src.code } : {});
  delete edits[ckey()];
  setBat(on ? true : !src.batOff);
  sync(false); stepMarks(); upload(lessonCode()); setRunning(true); renderDebug();
}
$('#dbg').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b || !CH || !CH.dbg) return;
  const s = dbgS[CH.id];
  if (b.dataset.ans !== undefined) { const i = +b.dataset.ans; if (i === CH.a) s.solved = true; else if (!s.tried.includes(i)) s.tried.push(i); renderDebug(); }
  else if (b.dataset.hintn) { s.hints = Math.min(3, s.hints + 1); renderDebug(); }
  else if (b.dataset.fix) applyFix(true);
  else if (b.dataset.break) applyFix(false);
});
function renderDebugList() {
  const list = DEBUGS[UNIT] || [];
  $('#dbgHead').hidden = !list.length;
  $('#dbgList').innerHTML = list.map((d, i) => `<article class="ch">
    <header><b>${esc(d.id)}</b><span>除錯 DEBUG</span></header>
    <h3>${esc(d.t)}<small>${esc(d.te)}</small></h3>
    <ul class="parts">${d.parts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    <p><b style="font-weight:500">應該要：</b>${esc(d.goal[0])}<span class="e">${esc(d.goal[1])}</span></p>
    <p><b style="font-weight:500">現在：</b>${esc(d.now[0])}<span class="e">${esc(d.now[1])}</span></p>
    <button type="button" class="btn acc" data-dbg="${i}">▶ 開始除錯 Start debugging</button>
  </article>`).join('');
}
$('#dbgList').addEventListener('click', e => {
  const b = e.target.closest('button[data-dbg]'); if (!b) return;
  const d = (DEBUGS[UNIT] || [])[+b.dataset.dbg]; if (!d) return;
  startCh(d); $('#app').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
$('#dbgRand').addEventListener('click', () => {
  const all = allDebugs().filter(x => !CH || x.d.id !== CH.id), x = all[Math.floor(Math.random() * all.length)];
  if (x.u !== UNIT) setUnit(x.u);
  startCh(x.d); $('#app').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------- 延伸挑戰 ---------- */
function renderChallenges() {
  const list = CHALLENGES[UNIT] || [];
  $('#chs').hidden = !list.length;
  $('#chList').innerHTML = list.map((c, i) => `<article class="ch">
    <header><b>${esc(c.id)}</b><span class="lv" aria-label="難度 ${c.lv}">${'★'.repeat(c.lv)}${'☆'.repeat(3 - c.lv)}</span></header>
    <h3>${esc(c.t)}<small>${esc(c.te)}</small></h3>
    <ul class="parts">${c.parts.map(p => `<li>${esc(p)}</li>`).join('')}</ul>
    ${needChips(c.id)}
    <p class="cc"><b>新觀念 · NEW</b>${esc(c.concept)}</p>
    <p>${esc(c.d)}<span class="e">${esc(c.de)}</span></p>
    <p class="hint"><b>提示 · HINT</b>${esc(c.hint)}<span class="e">${esc(c.hinte)}</span></p>
    ${c.video ? `<div class="vids" style="margin:0">${vidCards(c.video)}</div>` : ''}
    <details><summary>參考答案 Reference answer</summary><pre>${esc(c.code)}</pre></details>
    <button type="button" class="btn acc" data-ch="${i}">▶ 在實驗室試跑 Try it in the lab</button>
  </article>`).join('');
}
$('#chList').addEventListener('click', e => {
  const b = e.target.closest('button[data-ch]'); if (!b) return;
  const c = (CHALLENGES[UNIT] || [])[+b.dataset.ch]; if (!c) return;
  startCh(c);
  $('#app').scrollIntoView({ behavior: 'smooth', block: 'start' });
});

/* ---------- loop ---------- */
let lastT = performance.now();
function frame(now) {
  const dt = Math.min(.1, (now - lastT) / 1000); lastT = now;
  // grow animations
  for (const a of anims) {
    a.t += dt / a.dur; const k = Math.min(1, a.t); const e = 1 - Math.pow(1 - k, 3);
    if (a.b.kind === 'wire') S3.setWireGrow(a.b.obj, e); else a.b.obj.group.position.y = 26 * (1 - e);
  }
  anims = anims.filter(a => a.t < 1);
  // marker pulse
  const pulse = .55 + .45 * Math.sin(now / 220);
  S3.markers.children.forEach(m => { if (m.geometry.type === 'RingGeometry') m.material.opacity = pulse; });
  let vt0 = R.vPrev, vt1 = vt0;
  if (mode === 'run' && R.m) {
    if (R.running && !R.m.done) {
      // in slow motion a delay() would take minutes: let it pass at normal speed
      const ff = R.speed < .05 && $('#ff').checked && R.m.waitUntil > R.m.t && R.m.waitKind === 'delay';
      const target = ff ? Math.min(R.m.t + dt * 1e6, R.m.waitUntil) : R.m.t + dt * 1e6 * R.speed;
      if (CH && CH.dino) {
        // the sketch, the servo and the game move together in 4 ms slices, so the sensor sees each cactus
        while (R.m.t < target && !R.m.done) {
          const t0 = R.m.t; R.m.run(Math.min(target, t0 + 4000), { maxSteps: 250000 });
          const d = Math.max(0, R.m.t - t0); R.hw.outputs(d); dinoStep(d / 1000);
        }
        vt0 = R.m.t;
      } else R.m.run(target, { maxSteps: 250000 });
    }
    vt1 = R.m.t;
    const dtv = Math.max(0, vt1 - vt0) / 1e6;
    const out = R.hw.outputs(dtv * 1e6);
    renderOutputs(out, vt0, vt1);
    renderHBLive(out.drv && built.has('drv') ? out.drv : out.l293 && built.has('l293') ? out.l293 : null);
    if (out.mot) {
      const tgt = out.mot.v * (out.mot.drv === 'drv' ? .73 : 1);    // through the L298N about 2 V of the battery's 7.4 V is lost (the L293D's loss is in the circuit model)
      R.motV += (tgt - R.motV) * (1 - Math.exp(-dtv / .12));
      const mot = built.get('mot');
      if (mot) mot.obj.turn(-R.motV * 200 / 60 * 2 * Math.PI * dtv);
      if (R.car && stateAt(L, curS()).car && !R.noObs && !R.dragObs) setDist(R.dist - R.motV * 200 / 60 * 20.4 * .55 * dtv, true);
    }
    if (out.mot2) {
      R.motV2 += (out.mot2.v * (out.mot2.drv === 'drv' ? .73 : 1) - R.motV2) * (1 - Math.exp(-dtv / .12));
      const m2 = built.get('mot2'); if (m2) m2.obj.turn(-R.motV2 * 200 / 60 * 2 * Math.PI * dtv);
    }
    setBuzz(Object.keys(out).some(k => out[k].on && built.get(k) && built.get(k).spec.type === 'buzzer'));
    R.vPrev = vt1;
    renderLine(); renderWatch(); renderSerial(); renderHud(); renderPing(vt1);
  } else if (mode === 'run') { renderLine(); renderWatch(); renderSerial(); }
  else S3.ledON.emissiveIntensity = S3.uno.userData.usb ? 2.2 : 0;
  // buzzer rings
  for (const [, b] of built) if (b.kind === 'part' && b.spec.type === 'buzzer') {
    b.obj.waves.forEach((w, i) => {
      if (!b.obj.on) { w.material.opacity = 0; return; }
      const ph = ((now / 600) + i / 3) % 1; w.scale.setScalar(1 + ph * 1.4); w.position.y = BB.h + 11.5 + ph * 6; w.material.opacity = .7 * (1 - ph);
    });
  }
  S3.render(dt);
  for (const lb of labels) { const p = S3.project(lb.p); lb.el.style.transform = `translate(${p.x}px, ${p.y}px) translate(-50%, calc(-100% - ${lb.o}px))`; lb.el.style.display = p.vis ? '' : 'none'; }
  requestAnimationFrame(frame);
}

/* ---------- units, sections ---------- */
const PIN_LABELS = { U8: { 2: '循線 DO', 14: 'A0 循線', 6: 'IN1', 5: 'IN2', 4: 'IN3', 3: 'IN4' }, U7: { 14: 'A0 光', 15: 'A1 旋鈕', 3: '伺服', 7: 'LED', 6: 'LED', 8: '蜂鳴' }, U2: { 8: '紅', 7: '綠', 6: '黃', 9: '蜂鳴' }, U3: { 2: '按鈕', 8: '蜂鳴', 7: 'LED' }, U4: { 3: '伺服', 2: '按鈕', 7: 'LED', 8: '蜂鳴' }, U5: { 10: 'Trig', 9: 'Echo', 8: '蜂鳴', 7: 'LED', 3: '伺服' }, U6: { 10: 'Trig', 9: 'Echo', 8: '蜂鳴', 7: 'LED', 11: 'ENA', 6: 'IN1', 5: 'IN2' } };
let cIdx = 0, cImp = false;
const SECT = {
  U0: { h1: ['01 · Lessons', 'Arduino IDE 單元'], p1: ['寫程式之前，先認識寫程式的地方：Arduino IDE 的畫面、怎麼選開發板和上傳、看懂錯誤訊息，還有語言、字體和主題的設定。以課堂用的 Arduino IDE 2 英文介面為準。', 'Before any sketch, the place sketches are written: the Arduino IDE’s window, selecting a board and uploading, reading error messages, and the language, font and theme settings. It follows the Arduino IDE 2 in English, as used in class.'],
    p2: ['這個單元不用接線，只要一條 USB-C 線。', 'No wiring in this unit, only a USB-C cable.'] },
  U1: { h1: ['01 · Lessons', '序列埠單元'], p1: ['還不用接任何零件：上傳第一個程式、認識 setup 和 loop、print 和 println、變數與倒數。序列埠監控視窗是之後每個單元檢查程式的工具。', 'No parts yet: a first upload, setup and loop, print and println, a variable and a countdown. The Serial Monitor is how every later unit checks its sketch.'],
    p2: ['只需要 UNO R4 WiFi 和一條 USB-C 傳輸線。', 'Only the UNO R4 WiFi and a USB-C cable.'] },
  U2: { h1: ['01 · Lessons', '麵包板與 LED 單元'], p1: ['2-0 先不寫程式：點孔看麵包板哪些地方相通、認識 LED 的正負和電阻，再把常見錯誤一個一個點出來。2-1 用三種小題目練習哪些孔相通。接著從 5V 直接點亮三顆並聯的 LED 開始認識麵包板，再改由腳位控制：閃爍、交錯燈、紅綠燈，+3 加上蜂鳴器。三顆 LED 的短腳插在同一排 － 軌，共用一顆 220Ω 電阻接地。', 'Lesson 2-0 has no code: tap holes to see which are joined, meet the LED’s plus and minus and the resistor, then try the usual mistakes one by one. Next, light three LEDs in parallel straight from 5V to learn the breadboard, then let the pins take over: blink, alternate, traffic light, and a buzzer for +3. The short legs share one − rail and one 220 Ω resistor to ground.'],
    p2: ['2-6（+3）接完的樣子。紅 D8、綠 D7、黃 D6、蜂鳴器 D9。', 'The finished 2-6 (+3). Red D8, green D7, yellow D6, buzzer D9.'] },
  U3: { h1: ['01 · Lessons', '按鈕單元'], p1: ['一顆按鈕和上拉電阻：沒按是 1、按下是 0。這個反過來的邏輯，是伺服單元的基礎。3-2 再加一顆蜂鳴器做門鈴：第一次把輸入和輸出用 if 接起來。', 'One button and a pull-up: 1 when released, 0 when pressed. That inverted logic underpins the servo unit. 3-2 adds a buzzer for a doorbell, the first time an if joins an input to an output.'],
    p2: ['按鈕跨在溝槽上，8 欄接地、6 欄接 D2；3-2 的蜂鳴器在 15 欄，＋ 接 D8。', 'The button straddles the groove: column 8 to ground, column 6 to D2. The buzzer of 3-2 sits in column 15, + to D8.'] },
  U4: { h1: ['01 · Lessons', '伺服馬達單元'], p1: ['SG90 轉到指定角度，再加上按鈕：按下轉動、按一下加 10°，最後組成有倒數、LED 和蜂鳴器的出入閘門。', 'Point the SG90 at an angle, then add a button: press to turn, press to add 10°, and finally an entry gate with a countdown, an LED and a buzzer.'],
    p2: ['4-4 接完的樣子。伺服 D3、按鈕 D2、LED D7、蜂鳴器 D8。', 'The finished 4-4. Servo D3, button D2, LED D7, buzzer D8.'] },
  U8: { h1: ['01 · Lessons', '循線感測器＋兩顆馬達單元'], p1: ['往小車的最後一段：先認識循線紅外線感測器，用 DO 讀黑或白、用 AO 讀有多黑；再讓 L298N 的兩個通道各帶一顆馬達，學會前進和轉彎；最後把兩者用一個 if 接起來，看到黑線就轉。', 'The last stretch before the car: meet the infrared line sensor, reading black or white from DO and how black from AO; then give each channel of the L298N a motor and learn forward and turning; finally join the two with one if, turning at the black line.'],
    p2: ['8-4 接完的樣子。循線感測器 DO → D2、AO → A0；左輪 IN1、IN2 → D6、D5；右輪 IN3、IN4 → D4、D3；兩個跳帽都留著。', 'The finished 8-4. Line sensor DO → D2 and AO → A0; left wheel IN1 and IN2 → D6 and D5; right wheel IN3 and IN4 → D4 and D3; both jumpers stay on.'] },
  U7: { h1: ['01 · Lessons', '光敏電阻＋可變電阻單元'], p1: ['兩個「類比」零件：光敏電阻感光、可變電阻當旋鈕，用 analogRead 讀到 0～1023 之間的數字，再拿去控制 LED 和伺服。跳恐龍就在這個單元的延伸挑戰。', 'Two analog parts: a photoresistor that senses light and a potentiometer as a knob. analogRead gives 0–1023, which then drives the LED and the servo. The dinosaur jumper is among this unit’s challenges.'],
    p2: ['7-4 接完的樣子。光敏電阻和 10kΩ 分壓接 A0，可變電阻中間腳接 A1。', 'The finished 7-4. The photoresistor and 10 kΩ divider feed A0; the potentiometer’s wiper feeds A1.'] },
  U5: { h1: ['01 · Lessons', '超音波單元'], p1: ['五課用同一組接線一路往上加：5-0 只有超音波，5-1 加蜂鳴器，5-2 加 LED，5-3 只改程式，5-4 加伺服馬達。每一課只多一個新觀念，前一課接好的線都不用拆。', 'The five lessons build on one breadboard: 5-0 is the sensor alone, 5-1 adds a buzzer, 5-2 an LED, 5-3 changes only the code and 5-4 adds a servo. Each lesson brings one new idea, and nothing wired earlier has to come out.'],
    p2: ['5-4 接完的樣子。腳位和課堂投影片一致：Trig D10、Echo D9、蜂鳴器 D8、LED D7、伺服 D3。電源都從麵包板前方的電源軌取。', 'The finished 5-4 board. Pins match the class slides: Trig D10, Echo D9, buzzer D8, LED D7, servo D3. Power for everything comes from the rails at the front of the breadboard.'] },
  U6: { h1: ['01 · Lessons', '超音波＋TT 馬達單元'], p1: ['四課從讓馬達轉起來開始，加上反轉和警示，再接上超音波做避障。課堂用 L293D 晶片，這裡改用更耐用的 L298N 模組，腳位相同：ENA D11、IN1 D6、IN2 D5。', 'Four lessons: get the motor turning, add reverse and warnings, then the sonar for obstacle avoidance. Class uses the L293D chip; here it is the sturdier L298N module, on the same pins: ENA D11, IN1 D6, IN2 D5.'],
    p2: ['6-4 接完的樣子。馬達的電來自電池，不是 Arduino；L298N 的 GND 要同時接電池負極和 Arduino 的 GND。', 'The finished 6-4 board. The motor runs from the battery, not the Arduino; the L298N’s GND joins both the battery minus and the Arduino’s GND.'] },
};
const WT = {
  U8: [
    ['循線感測器 TCRT5000', 'VCC / GND', '—', '＋ 軌 / － 軌', 'red'], ['', 'DO', '—', 'D2', 'green'], ['', 'AO', '—', 'A0', 'yellow'],
    ['L298N', 'IN1 / IN2', '—', 'D6 / D5（左輪）', 'white'], ['', 'IN3 / IN4', '—', 'D4 / D3（右輪）', 'purple'], ['', 'ENA、ENB', '跳帽留著', '—', 'orange'],
    ['', 'OUT1 / OUT2', '—', '左馬達 紅 / 黑', 'red'], ['', 'OUT3 / OUT4', '—', '右馬達 紅 / 黑', 'red'], ['', '+12V / GND', '—', '電池紅線 / 電池黑線＋－ 軌（共地）', 'blue'],
    ['UNO R4 WiFi', '5V / GND', '—', '＋ 軌 / － 軌', 'red'],
  ],
  U7: [
    ['光敏電阻 LDR', '兩腳', 'e7 / f7', 'j7 → ＋ 軌', 'red'], ['10kΩ 電阻', '—', 'c7 – c3', 'e3 → － 軌', 'blue'], ['', '中間點', '第 7 欄', 'b7 → A0', 'white'],
    ['可變電阻 pot', '兩端', 'f21 / f17', 'j21 → － 軌，j17 → ＋ 軌', 'red'], ['', '中間腳 wiper', 'f19', 'j19 → A1', 'yellow'],
    ['LED', '長腳 ＋', 'c27', 'b27 → D7，220Ω e26–f26 → － 軌', 'purple'], ['SG90', '訊號 / 紅 / 咖啡', '—', 'D3 / ＋ 軌 / － 軌', 'orange'],
    ['UNO R4 WiFi', '5V / GND', '—', '＋ 軌 / － 軌', 'red'],
  ],
  U0: [['UNO R4 WiFi', 'USB-C', '—', '電腦 computer', 'grey']],
  U1: [['UNO R4 WiFi', 'USB-C', '—', '電腦 computer', 'grey']],
  U2: [
    ['紅 LED red', '長腳 ＋ / 短腳 －', 'a26 / － 軌', 'b26 → D8', 'red'], ['綠 LED green', '長腳 ＋ / 短腳 －', 'a21 / － 軌', 'b21 → D7', 'green'], ['黃 LED yellow', '長腳 ＋ / 短腳 －', 'a16 / － 軌', 'b16 → D6', 'yellow'],
    ['220Ω 電阻', '—', '－ 軌 → d11', 'e11 → GND', 'blue'], ['有源蜂鳴器 buzzer', '＋ / －', 'e8 / f8', 'b8 → D9，j8 → GND', 'orange'],
    ['2-2 只用', '5V', 'e26', '跳線 b26–b21、c21–c16', 'red'],
  ],
  U3: [['按鈕 button', '8 欄', 'e8 / f8', 'j8 → － 軌 → GND', 'blue'], ['', '6 欄', 'e6 / f6', 'j6 → D2', 'green'], ['有源蜂鳴器 buzzer（3-2）', '＋ / －', 'e15 / f15', 'b15 → D8，j15 → － 軌', 'orange'], ['LED（3-3）', '長腳 ＋', 'c21', 'b21 → D7，220Ω e20–f20，j20 → － 軌', 'purple'], ['UNO R4 WiFi', 'GND', '—', '－ 軌', 'blue']],
  U4: [
    ['SG90', '訊號 signal', '—', 'D3', 'orange'], ['', '紅 5V / 咖啡 GND', '—', '＋ 軌 / － 軌', 'red'],
    ['按鈕 button', '23 / 6 欄', 'e8 f8 / e6 f6', 'j8 → － 軌，j6 → D2', 'green'],
    ['LED', '長腳 ＋', 'c27', 'b27 → D7，220Ω e26–f26，j26 → － 軌', 'purple'], ['有源蜂鳴器 buzzer', '＋ / －', 'e22 / f22', 'b22 → D8，j22 → － 軌', 'pink'],
    ['UNO R4 WiFi', '5V / GND', '—', '＋ 軌 / － 軌', 'red'],
  ],
  U5: [
    ['HC-SR04', 'VCC', 'a13', 'e13 → ＋ 軌', 'red'], ['', 'Trig', 'a14', 'd14 → D10', 'green'], ['', 'Echo', 'a15', 'd15 → D9', 'yellow'], ['', 'GND', 'a16', 'e16 → － 軌', 'blue'],
    ['有源蜂鳴器 buzzer', '＋', 'e22', 'b22 → D8', 'pink'], ['', '－', 'f22', 'j22 → － 軌', 'blue'],
    ['LED', '長腳 ＋', 'c27', 'b27 → D7', 'purple'], ['', '短腳 －', 'c26', '220Ω e26–f26，j26 → － 軌', 'blue'],
    ['SG90', '橘 signal', '—', 'D3', 'orange'], ['', '紅 5V', '—', '＋ 軌', 'red'], ['', '咖啡 GND', '—', '－ 軌', 'brown'],
    ['UNO R4 WiFi', '5V', '—', '＋ 軌', 'red'], ['', 'GND', '—', '－ 軌', 'blue'],
  ],
  U6: [
    ['L298N', 'ENA', '跳帽拔掉', 'D11', 'orange'], ['', 'IN1', '—', 'D6', 'white'], ['', 'IN2', '—', 'D5', 'grey'],
    ['', 'OUT1 / OUT2', '—', 'TT 馬達紅 / 黑', 'red'], ['', '+12V', '—', '電池紅線', 'red'], ['', 'GND', '—', '電池黑線＋－ 軌（共地）', 'blue'],
    ['HC-SR04', 'VCC / GND', 'a13 / a16', 'e13 → ＋ 軌、e16 → － 軌', 'red'], ['', 'Trig / Echo', 'a14 / a15', 'D10 / D9', 'green'],
    ['LED', '長腳 ＋', 'c27', 'b27 → D7，220Ω e26–f26 → － 軌', 'purple'], ['有源蜂鳴器 buzzer', '＋ / －', 'e22 / f22', 'b22 → D8，j22 → － 軌', 'pink'],
    ['UNO R4 WiFi', '5V / GND', '—', '＋ 軌 / － 軌', 'red'],
  ],
};
const SW = { cyan: '#4fb8d6', black: '#1c1c1c', red: '#d8281f', green: '#1d9b45', yellow: '#f1c21b', blue: '#2457d6', pink: '#f25aa7', purple: '#7e4cc4', orange: '#f08a1c', brown: '#6e3d1e', white: '#eeeeee', grey: '#8a8a8a' };
function renderUnits() {
  $('#units').innerHTML = UNITS.map(u => `<li><button type="button" data-u="${u.id}" ${u.soon ? 'disabled' : `aria-pressed="${u.id === UNIT}"`}><b>${u.id}</b>${esc(u.t)}${u.soon ? '<small>製作中 soon</small>' : ''}</button></li>`).join('');
}
function renderSections() {
  const S = SECT[UNIT];
  $('#sh1').innerHTML = `<h2><small>${S.h1[0]}</small>${esc(S.h1[1])}</h2><div class="prose"><p>${esc(S.p1[0])}</p><p class="e">${esc(S.p1[1])}</p></div>`;
  $('#sh2').innerHTML = `<h2><small>02 · Wiring</small>接線表</h2><div class="prose"><p>${esc(S.p2[0])}</p><p class="e">${esc(S.p2[1])}</p></div>`;
  $('#lessonList').innerHTML = LESSONS.map((ls, i) => `<li><button type="button" data-l="${i}"><span class="n">${ls.id}<small>${esc(TIER_NAME[TIER[ls.id] || 1][0])}</small></span><span class="t">${esc(ls.t)}<small>${esc(ls.te)}</small></span><span class="r">${esc(ls.goal)}<small>${esc(ls.goale)}</small></span></button></li>`).join('');
  $('#wt').innerHTML = WT[UNIT].map(r => `<tr><td>${esc(r[0])}</td><td class="p">${esc(r[1])}</td><td>${esc(r[2])}</td><td>${esc(r[3])}</td><td><i class="sw" style="background:${SW[r[4]]}"></i>${r[4]}</td></tr>`).join('');
  cIdx = 0; renderCodeTabs();
  $('#sonar').hidden = !(UNIT === 'U5' || UNIT === 'U6'); $('#driver').hidden = UNIT !== 'U6';
  renderChallenges(); renderDebugList();
  let k = 0; document.querySelectorAll('.sec').forEach(sec => { const sm = sec.querySelector('h2 small'); if (!sm || sec.hidden) return; k++; sm.textContent = String(k).padStart(2, '0') + ' · ' + (sm.dataset.k || sm.textContent.replace(/^\d+ · /, '')); });
}
function setUnit(u) {
  if (u === UNIT || !UNIT_LESSONS[u]) return;
  CH = null;
  if (mode === 'run') setMode('build');
  UNIT = u; LESSONS = UNIT_LESSONS[u];
  for (const id of [...built.keys()]) dropItem(id);
  L = -1; buildTabs(); renderUnits(); renderSections();
  go(0, 0, false); renderTry();
}
$('#units').addEventListener('click', e => { const b = e.target.closest('button[data-u]'); if (b && !b.disabled) setUnit(b.dataset.u); });
$('#lessonList').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (mode !== 'build') setMode('build'); go(+b.dataset.l, 0, true); $('#app').scrollIntoView({ behavior: 'smooth', block: 'start' }); });
function calc() {
  const d = +$('#cD').value; $('#cDv').textContent = d + ' cm';
  const t = 2 * d / 0.0343; const dd = t * 0.034 / 2;
  $('#cOut').innerHTML = `回波 Echo HIGH ≈ <b>${Math.round(t)} µs</b> · ${Math.round(t)} × 0.034 ÷ 2 = ${dd.toFixed(2)} → long d = <b>${Math.trunc(dd)}</b> cm`;
}
$('#cD').addEventListener('input', calc); calc();
function renderCodeTabs() {
  $('#cTabs').innerHTML = LESSONS.map((ls, i) => `<button type="button" data-i="${i}" aria-pressed="${i === cIdx}">${ls.id}</button>`).join('');
  const base = CODE[LESSONS[cIdx].id];
  $('#cPre').textContent = cImp ? improve(base) : base;
  $('#cName').textContent = `${LESSONS[cIdx].id}.ino · ${LESSONS[cIdx].t}${cImp ? ' · 改良版' : ''}`;
}
$('#cTabs').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { cIdx = +b.dataset.i; renderCodeTabs(); } });
$('#cImp').addEventListener('click', () => { cImp = !cImp; $('#cImp').setAttribute('aria-pressed', String(cImp)); renderCodeTabs(); });
$('#cCopy').addEventListener('click', () => { try { navigator.clipboard.writeText($('#cPre').textContent); $('#cCopy').textContent = '已複製 Copied'; setTimeout(() => $('#cCopy').textContent = '複製 Copy', 1400); } catch (e) {} });
const TRY = {
  '0-1': [['切到「執行」分頁，對照這四個區域。', 'Switch to the Run tab and find the four areas.'], ['打開你電腦上的 Arduino IDE，找出一樣的位置。', 'Open the Arduino IDE on your computer and find the same places.'], ['把游標移到按鈕上停一下，看它的名字。', 'Rest the pointer on a button to see its name.']],
  '0-2': [['按 ✓，看 Output。', 'Press ✓ and read Output.'], ['按 →，再按右上角的放大鏡。', 'Press →, then the magnifier at the top right.'], ['按「編輯程式」把 Hello Arduino 改成你的名字，再上傳。', 'Press Edit, change Hello Arduino to your name, and upload.']],
  '0-3': [['按 ✓ 看紅字：第幾行？什麼問題？', 'Press ✓ and read the red text: which line, and what is wrong?'], ['按「編輯程式」修好，再按 →。', 'Press Edit, fix it, then press →.'], ['自己故意弄壞一個地方，看訊息怎麼說。', 'Break something on purpose and see what the message says.']],
  '0-4': [['打開你電腦上的 Preferences，把字體調到 16。', 'Open Preferences on your computer and set the font to 16.'], ['確認 Language 是 English、Theme 是 Light。', 'Check that Language is English and Theme is Light.'], ['按 Ctrl + T，看程式怎麼被排整齊。', 'Press Ctrl + T and watch the sketch tidy itself.']],
  '5-0': [['把擋板拉近、拉遠，看序列埠的數字。', 'Move the board and watch the numbers.'], ['切到 1/1000，看藍色聲波出去、紅色回波回來。', 'At 1/1000, watch the blue wave go out and the red echo return.'], ['勾「Echo 線鬆脫」：數字變 0，而且每圈卡 1 秒。', 'Tick “loose Echo”: the reading drops to 0 and each loop stalls a second.']],
  '5-1': [['擋板放在 9 cm 和 10 cm，差在哪？', 'Compare 9 cm with 10 cm.'], ['把 10 拖成 30，門檻變遠。', 'Drag the 10 to 30.'], ['按「編輯程式」打開被註解的那行：太近反而不響。', 'Edit and uncomment the next line: too close goes quiet.']],
  '5-2': [['用「逐行」走一圈，看 if 走進哪一邊。', 'Step through one loop and see which branch runs.'], ['把 <= 改成 <，10 cm 時還會響嗎？', 'Change <= to <: does 10 cm still sound?'], ['移走擋板：沒有東西時 d 是多少？', 'Remove the board: what is d with nothing there?']],
  '5-3': [['拖動 delay(300) 的 300，聽節奏。', 'Drag the 300 and listen.'], ['勾「Echo 線鬆脫」，比較原版和改良版。', 'Tick “loose Echo” and compare the original with the improved version.'], ['用 1/10 慢動作，看 delay 時程式停在哪一行。', 'At 1/10, see which line the sketch waits on.']],
  '1-0': [['按「編輯程式」把名字和座號換成自己的，再上傳。', 'Edit in your own name and seat number, then upload.'], ['用「逐行」走：setup 只走一次。', 'Step through: setup runs only once.'], ['按「重新開機」：「啟動」那行又出現了。', 'Press reset: the start line appears again.']],
  '1-1': [['把 println 改成 print，看三行擠在一起。', 'Change println to print and see the lines run together.'], ['拖動 delay(1000)。', 'Drag delay(1000).'], ['打開「時間」，比較每一行相差幾毫秒。', 'Turn on Time and compare the gaps.']],
  '1-2': [['看「變數」裡的 count。', 'Watch count under Variables.'], ['把 count + 1 改成 count + 2。', 'Change count + 1 to count + 2.'], ['把 int count 搬進 loop 裡，會發生什麼？', 'Move int count inside loop: what happens?']],
  '1-3': [['等它倒數過 0。', 'Wait past 0.'], ['下一步換成有 if 的版本。', 'The next step brings in if.'], ['把 10 拖成 3，比較快倒數完。', 'Drag 10 to 3 for a quicker finish.']],
  '2-0': [['回到第 2 步，點不同的孔，找出哪些相通。', 'Back at step 2, tap different holes and find which are joined.'], ['在第 8 步把每一種錯誤都點一次。', 'In step 8, try every mistake.']],
  '2-1': [['三種練習都連續答對 5 題。', 'Clear all three kinds: five in a row each.'], ['答錯的題目，看底下金屬片怎麼連。', 'On a miss, look at how the metal runs underneath.'], ['考考旁邊的同學：隨便指兩個孔，問通不通。', 'Quiz a neighbour: point at any two holes and ask.']],
  '2-2': [['看三顆燈的亮度：紅色最亮。', 'Compare brightness: red is brightest.'], ['回到組裝第 3 步，看兩條跳線怎麼把三顆接到 5V。', 'Back to build step 3 to see how the links reach 5V.'], ['勾掉「訊號發光」，比較實際的樣子。', 'Untick “light the wires” for the plain view.']],
  '2-3': [['把兩個 100 拖成 500。', 'Drag both 100s to 500.'], ['把 delay 拖到 10，眼睛還看得出閃嗎？', 'Drag delay to 10: can you still see it blink?'], ['用「逐行」，看 HIGH、LOW 時紅線發光。', 'Step through and watch the red wire light on HIGH.']],
  '2-4': [['用 1/10 慢動作看兩顆輪流。', 'At 1/10, watch them take turns.'], ['讓兩顆同時亮、同時暗。', 'Make both go on and off together.'], ['截圖上傳 Classroom +1。', 'Screenshot to Classroom for +1.']],
  '2-6': [['拖動 3000、1000 改秒數。', 'Drag 3000 and 1000.'], ['讓黃燈閃三下。', 'Make the yellow blink three times.'], ['+3：最後一步讓蜂鳴器在黃燈時嗶嗶。', 'For +3, the last step adds the buzzer.']],
  '2-5': [['拖動 100 和 900，改節奏。', 'Drag 100 and 900 for another rhythm.'], ['刪掉 LOW 那一行，會怎樣？', 'Delete the LOW line: what happens?'], ['寫出「嗶嗶、停」：兩短聲再停 1 秒。', 'Write beep-beep, pause: two short beeps, then a second of silence.']],
  '3-2': [['按住按鈕聽聽看，再放開。', 'Hold the button, then let go.'], ['把 == LOW 改成 == HIGH：變成放開才響。', 'Change == LOW to == HIGH: now it sounds when released.'], ['按下時改成嗶嗶兩聲。', 'Make a press give two beeps.']],
  '3-3': [['按住按鈕，LED 亮；放開就滅。', 'Hold the button: lit. Release: dark.'], ['最後一步換成「按一下切換」。', 'The last step switches to press-to-toggle.'], ['把 delay(300) 拖成 50，再按一下：為什麼變得不穩？', 'Drag delay(300) to 50 and press: why does it become unreliable?']],
  '3-1': [['先猜沒按時印什麼，再按住按鈕。', 'Guess the reading, then hold the button.'], ['把 INPUT_PULLUP 改成 INPUT：數字亂跳。', 'Change INPUT_PULLUP to INPUT: the reading jumps about.'], ['看「腳位」的 D2：PULLUP。', 'See D2 under Pins: PULLUP.']],
  '4-1': [['把 180 拖成 120。', 'Drag 180 to 120.'], ['把 delay(1000) 改短，伺服來得及轉到嗎？', 'Shorten delay(1000): does the servo get there in time?'], ['看「腳位」的 D3：SERVO 和角度。', 'See D3 under Pins: SERVO and the angle.']],
  '4-2': [['按住、放開按鈕。', 'Hold and release.'], ['把 90 拖成 180。', 'Drag 90 to 180.'], ['把 == LOW 改成 == HIGH，邏輯反過來。', 'Change == LOW to == HIGH to invert it.']],
  '4-3': [['一直按到超過 180。', 'Keep pressing past 180.'], ['打開到 170 回 0 的那一行。', 'Uncomment the wrap-around line.'], ['把 delay(100) 改大，按住時加得比較慢。', 'Raise delay(100) for slower steps.']],
  '4-4': [['按一下，看序列埠倒數。', 'Press once and watch the countdown.'], ['倒數時再按按鈕：沒有反應。', 'Press during the countdown: nothing.'], ['+3：加第二個按鈕當關門鍵。', 'For +3: a second button to close.']],
  '7-1': [['拖動「光線」，看數字變化。', 'Drag Light and watch the number.'], ['按住「用手遮住」。', 'Hold Cover.'], ['記下亮、暗各是多少，之後當門檻。', 'Note the light and dark readings for a threshold.']],
  '7-2': [['遮住：燈亮；放開：燈熄。', 'Cover: on. Uncover: off.'], ['把 400 拖成 600，更容易亮。', 'Drag 400 to 600 so it lights sooner.'], ['光線拖到 400 附近，看燈閃個不停。', 'Set the light near 400 and watch it flicker.']],
  '7-3': [['拖動「旋鈕」，0 到 1023。', 'Drag Knob from 0 to 1023.'], ['轉到一半，約 512。', 'Halfway is about 512.'], ['數字最後一位會小小跳動：雜訊。', 'The last digit jitters: noise.']],
  '7-4': [['旋鈕轉到底，伺服到 180°。', 'Turn the knob fully: 180°.'], ['把 180 改成 90。', 'Change 180 to 90.'], ['把 0, 180 對調，旋鈕方向相反。', 'Swap 0 and 180 to reverse it.']],
  '7-5': [['慢慢轉旋鈕，看 LED 從暗到亮。', 'Turn the knob slowly and watch the LED brighten.'], ['看「腳位」的 D6：PWM 的數字。', 'See D6 under Pins: the PWM value.'], ['把 0, 255 對調，旋鈕方向相反。', 'Swap 0 and 255 to reverse the knob.']],
  '8-1': [['拖「地面」滑桿，找出 0 變成 1 的那一點。', 'Drag the Floor slider to the point where 0 becomes 1.'], ['按住「黑線在感測器下」的按鈕。', 'Hold the button that puts the line under the sensor.'], ['把 delay(200) 拖成 50，讀得更密。', 'Drag delay(200) to 50 for denser readings.']],
  '8-2': [['慢慢拖滑桿，記下白地和黑線的數字。', 'Drag slowly and note the white and black readings.'], ['取中間值當門檻，自己加一個 if 印出「黑」或「白」。', 'Take the midpoint as a threshold and add an if that prints black or white.'], ['和 8-1 的 DO 比：哪一個知道「快要壓到線了」？', 'Compare with DO in 8-1: which one can tell the line is near?']],
  '8-3': [['看左上角：左、右兩顆馬達的狀態。', 'Watch the top left: the left and right motors.'], ['把左轉的 1000 拖成 2000，轉久一點。', 'Drag the left turn’s 1000 to 2000.'], ['自己加一段「原地右轉 1 秒」前的停頓。', 'Add a pause of your own before the right turn.']],
  '8-4': [['拖滑桿到黑線：左輪停下來。', 'Drag to the line: the left wheel stops.'], ['改成黑線時右轉。', 'Make it turn right at the line.'], ['到 Work 017 看五個階段的循線程式。', 'See the five stages of line following in Work 017.']],
  '6-0': [['開關「電池開關」，看輪子停下和轉動。', 'Flip the battery switch and watch the wheel stop and start.'], ['回到組裝，換到「兩條線對調」那一步再執行。', 'Back in Build, go to the swapped-leads step and run again.'], ['這裡沒有程式在控制：馬達只會全速。', 'No code is in charge here: the motor only knows full speed.']],
  '6-1': [['用上面的三個按鈕切換 ENA、IN1、IN2，把 6-0 的對應表試一遍。', 'Use the three buttons above to flip ENA, IN1 and IN2 and try every row of the 6-0 table.'], ['切到 1/10 或 1/100 慢動作，看齒輪一級一級帶動。', 'Slow to 1/10 or 1/100 and watch each gear drive the next.'], ['看「腳位」：IN1 LOW、IN2 HIGH 時輪子正轉。', 'Watch the pins: IN1 LOW and IN2 HIGH turn the wheel forward.'], ['按「編輯程式」打開反轉那兩行，再上傳。', 'Edit, uncomment the two reverse lines and upload.'], ['關掉「電池開關」：Arduino 還亮著，馬達卻停了。', 'Switch the battery off: the Arduino stays on but the motor stops.']],
  '6-2': [['拖動 delay(2000)，改變正轉的時間。', 'Drag delay(2000) to change how long it runs forward.'], ['把停止的兩行都改成 HIGH，還是停止嗎？', 'Make both stop lines HIGH: does it still stop?'], ['+3：加上自己的倒車提醒節奏。', 'For +3: your own reversing rhythm.']],
  '6-3': [['打開「想像成車子」，看它在 10 cm 附近來回。', 'Turn on “as a car” and watch it shuffle around 10 cm.'], ['把 10 拖成 25，提早倒車。', 'Drag 10 to 25 to back off earlier.'], ['勾「Echo 線鬆脫」，比較原版和改良版。', 'Tick “loose Echo” and compare the original with the improved version.']],
  '6-4': [['把擋板慢慢推近，看三段變化。', 'Push the board in slowly and watch the three zones.'], ['拖動 analogWrite(11, 130) 的 130，速度跟著變。', 'Drag the 130 in analogWrite(11, 130).'], ['把 millis() / 300 改小，閃得更快。', 'Make millis() / 300 smaller to blink faster.']],
  '5-4': [['擋板推到 5 cm：閘門、LED、蜂鳴器一起動。', 'Push the board to 5 cm: gate, LED and buzzer together.'], ['把 write(90) 拖成 180，閘門開更大。', 'Drag write(90) to 180.'], ['+3：用「編輯程式」加上自己的警示聲，例如開門前嗶三聲。', 'For +3: add your own warning, three beeps before opening, say.']],
};
function renderTry() { if (CH && CH.dbg) { $('#try').innerHTML = '<li>用「逐行」和慢動作，看程式走到哪一行、哪一支腳位在變。<small>Step through or slow down: which line runs, which pin changes?</small></li><li>轉動 3D 畫面，一條線一條線追到另一頭。<small>Turn the 3D view and trace each wire to its other end.</small></li><li>程式有錯的話，可以按「編輯程式」直接改，再上傳。<small>If the sketch is wrong, press Edit, fix it and upload.</small></li>'; return; } if (CH) { $('#try').innerHTML = `<li>${esc(CH.d)}<small>${esc(CH.de)}</small></li><li>提示：${esc(CH.hint)}<small>Hint: ${esc(CH.hinte)}</small></li>`; return; } $('#try').innerHTML = (TRY[LESSONS[L].id] || []).map(t => `<li>${esc(t[0])}<small>${esc(t[1])}</small></li>`).join(''); }

/* fullscreen */
function setFull(on) {
  $('#app').classList.toggle('full', on); $('#fullX').hidden = !on; $('#full').setAttribute('aria-pressed', String(on));
  document.body.style.overflow = on ? 'hidden' : ''; setTimeout(() => S3.resize(), 30);
}
$('#full').addEventListener('click', () => setFull(true)); $('#fullX').addEventListener('click', () => setFull(false));
document.addEventListener('keydown', e => {
  if (e.target.closest('textarea, input')) return;
  if (e.key === 'Escape' && $('#app').classList.contains('full')) setFull(false);
  if (mode === 'build' && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { const app = $('#app').getBoundingClientRect(); if (app.bottom < 0 || app.top > innerHeight) return; e.preventDefault(); $(e.key === 'ArrowRight' ? '#next' : '#prev').click(); }
});

/* start */
const start = () => {
  S3.init($('#cv'), $('#stage'));
  S3.stage = $('#stage');
  new ResizeObserver(() => S3.resize()).observe($('#stage'));
  const t0 = fromHash();
  Lab.deep = !!t0;                      // opened from a link to a lesson
  if (t0) { UNIT = t0.u; LESSONS = UNIT_LESSONS[t0.u]; buildTabs(); }
  renderUnits(); renderSections();
  const setHH = () => document.documentElement.style.setProperty('--hh', document.querySelector('header.top').offsetHeight + 'px');
  setHH(); addEventListener('resize', setHH);
  quietGo = true; go(t0 && !t0.ch ? t0.l : 0, t0 && !t0.ch ? t0.s : 0, false); quietGo = false;
  if (t0 && t0.ch) applyHash(t0);
  if (t0) setTimeout(() => { $('#app').scrollIntoView({ block: 'start' }); if (!t0.ch) scrollToStep(false); }, 60);
  renderTry(); setDist(20);
  requestAnimationFrame(frame);
  Lab.ready = true; window.dispatchEvent(new Event('lab-ready'));
};
const fontsReady = document.fonts && document.fonts.ready ? Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 1500))]) : Promise.resolve();
/* for js/parts.js: open a lesson from a part page */
window.Lab = { applyHash, fromHash, setHash, setDriver, renderDrvPick, driver: () => DRIVER, where: () => ({ u: UNIT, id: CH ? null : LESSONS[L] && LESSONS[L].id, ch: CH ? CH.t : null }), ready: false, onGo: null };
fontsReady.then(start);
})();
