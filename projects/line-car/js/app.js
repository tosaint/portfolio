/* Arduino 循線車：虛實孿生課程（原型） W1 + W5
   Uses the shared parts library (parts3d.js, circuit.js, interp.js).
   Two boards run the same sketch: the virtual one drives the 3D scene; the "real" one is either
   a board on USB (Web Serial) or a simulated stand-in. Both talk in lines like "K=512,B=127". */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

/* ---------- course map ---------- */
const WEEKS = [
  [1, 'UNO 與第一次連線', 'w1'], [2, '麵包板＋LED 閃爍'], [3, '紅綠燈＋蜂鳴器'], [4, '按鈕門鈴'], [5, '旋鈕調光', 'w5'], [6, '學檔一', 'port'],
  [7, '單顆循線感測器'], [8, '五顆感測器算偏差'], [9, '一顆馬達＋L298N'], [10, '兩顆馬達與函式'], [11, '組車、走直線'], [12, '學檔二', 'port'],
  [13, 'if-else 循線'], [14, '偏差＋P 控制'], [15, '調參：虛擬送實車'], [16, '賽道挑戰'], [17, '計時賽'], [18, '發表＋期末學檔', 'port'],
];

const SK = {
  '1-1': { name: '1-1 板上的燈', code: `// 1-1 板上的 L 燈：亮 0.5 秒、滅 0.5 秒，同時把狀態說給電腦聽
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);        // 13 號腳接著板上的 L 燈
}
void loop() {
  digitalWrite(13, HIGH);     // 亮
  Serial.println("L=1");
  delay(500);
  digitalWrite(13, LOW);      // 滅
  Serial.println("L=0");
  delay(500);
}` },
  '5-1': { name: '5-1 旋鈕調光', code: `// 5-1 旋鈕調光：讀旋鈕（0～1023），換成亮度（0～255）
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);                   // LED 接 D6，有 ~ 的腳才能調亮度
}
void loop() {
  int k = analogRead(A1);               // 旋鈕
  int b = map(k, 0, 1023, 0, 255);      // 換算成亮度
  analogWrite(6, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(",B=");
  Serial.println(b);
  delay(50);
}` },
  '5-2': { name: '5-2 網頁接手', code: `// 5-2 網頁接手：網頁送來 0～255 就聽網頁的，送來 -1 就聽旋鈕的
int web = -1;
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);
}
void loop() {
  int k = analogRead(A1);
  if (Serial.available() > 0) {
    web = Serial.parseInt();                        // 讀進網頁送來的數字
    while (Serial.available() > 0) Serial.read();   // 把後面的換行讀掉
  }
  int b = map(k, 0, 1023, 0, 255);
  if (web >= 0) b = web;
  analogWrite(6, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(",B=");
  Serial.println(b);
  delay(50);
}` },
};

const LESSON = {
  w1: {
    title: 'W1　第一次連線', sketches: ['1-1'],
    goal: '讓板上的 L 燈一亮一滅，再讓網頁上的 3D 板子跟著實體板一起閃。',
    ipo: ['這一課沒有', '每 0.5 秒換一次', 'L 燈、序列埠'],
    q: { t: '程式裡有兩個 delay(500)。L 燈從亮起到下一次再亮起，總共多久？', o: ['0.5 秒', '1 秒', '2 秒'], a: 1, why: '亮 0.5 秒加上滅 0.5 秒，一個循環是 1 秒。第 4 步連線之後，網頁會幫你量實體板的週期，看是不是真的 1 秒。' },
    real: ['用 USB 線把 UNO R4 WiFi 接上電腦', '在 Arduino IDE 選好板子和連接埠，把 1-1 上傳', '看板子上的 L 燈有沒有一亮一滅', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    who: '兩人一台',
    ch: { t: '亮短一點', d: '把程式改成亮 0.1 秒、滅 0.9 秒。先在虛擬板執行，看 3D 的 L 燈；再上傳到實體板，回到第 4 步，看兩邊量到的週期是不是都還是 1 秒。' },
    cam: [[-47, 6, 0], 190, .35, .7],
    rows: [['L 燈', 'L'], ['週期（秒）', 'T']],
    legend: [['real', '實體 L 燈'], ['virt', '虛擬 L 燈']],
  },
  w5: {
    title: 'W5　旋鈕調光', sketches: ['5-1', '5-2'],
    goal: '轉可變電阻，LED 跟著變亮變暗。實體旋鈕一轉，3D 的旋鈕也跟著轉。',
    ipo: ['可變電阻 A1', 'map 換算', 'LED 亮度 D6'],
    q: { t: '旋鈕轉到正中間，analogRead 大約讀到 512。這時送給 LED 的亮度 b 大約是多少？', o: ['64', '127', '512'], a: 1, why: 'map 把 0～1023 等比例換成 0～255。512 大約在一半，所以 b 是 127 左右。' },
    real: ['一人照 3D 的五個步驟接線，另一人對照 3D 檢查，下週互換', '確認 LED 長腳在 c27、短腳在 c26，電阻跨過中間的溝', '在 Arduino IDE 把 5-1 上傳，轉旋鈕看 LED', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    who: '兩人一台',
    ch: { t: '5-2 網頁接手', d: '在第 2 步換成 5-2，上傳到實體板。回到第 4 步拖「網頁亮度」，LED 會改聽網頁的；按「交還旋鈕」又回去聽旋鈕。之後調循線車的速度和 Kp 也是用這個做法，不必每改一次就重新上傳。' },
    cam: [[0, 8, 6], 250, .12, .72],
    rows: [['旋鈕 K', 'K'], ['亮度 B', 'B']],
    legend: [['knob', '實體旋鈕 K（虛線）'], ['real', '實體亮度 B'], ['virt', '虛擬亮度 B']],
    wiring: [
      { t: '電源軌', h: '紅線：5V → ＋軌（近 28 欄）\n藍線：GND → －軌（近 29 欄）', add: ['p5v', 'pg'], cam: [[-8, 8, 16], 260, .1, .8] },
      { t: 'LED 和電阻', h: 'LED：長腳 c27、短腳 c26\n220Ω 電阻：e26 ↔ f26\n藍線：j26 → －軌', add: ['led', 'r1', 'ledg'], cam: [[12, 10, 4], 150, .25, .7] },
      { t: 'LED 的訊號線', h: '紫線：D6（~6）→ b27', add: ['d6l'], cam: [[-10, 12, -12], 250, .05, .78] },
      { t: '可變電阻', h: '三支腳：f21、f19、f17\n紅線：j17 → ＋軌\n藍線：j21 → －軌', add: ['pot', 'pot5', 'potg'], cam: [[30, 10, 14], 160, -.2, .7] },
      { t: '旋鈕的讀值線', h: '黃線：A1 → j19', add: ['wa1'], cam: [[0, 8, 6], 250, .12, .72] },
    ],
  },
};
/* class positions, as in the Arduino lab */
const PARTS = {
  led: { type: 'led', a: 'c27', k: 'c26', color: 'red' },
  r1: { type: 'res', a: 'e26', b: 'f26', ohm: 220 },
  pot: { type: 'pot', a: 'f21', w: 'f19', b: 'f17' },
};
const WIRES = {
  p5v: { from: 'U:5V', to: 'B+28', color: 'red' },
  pg: { from: 'U:GND.2', to: 'B-29', color: 'blue' },
  ledg: { from: 'j26', to: 'B-26', color: 'blue' },
  d6l: { from: 'U:D6', to: 'b27', color: 'purple', lift: 6 },
  pot5: { from: 'j17', to: 'B+17', color: 'red' },
  potg: { from: 'j21', to: 'B-21', color: 'blue' },
  wa1: { from: 'U:A1', to: 'j19', color: 'yellow', lift: 4 },
};
const BUILDER = { led: 'led', res: 'res', pot: 'pot' };

/* ---------- state (kept across a republish) ---------- */
const st = { lesson: 'w1', sk: { w1: '1-1', w5: '5-1' }, code: {}, quiz: {}, checks: {}, wstep: { w5: 0 } };
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => st);

/* ---------- 3D ---------- */
const stage = $('#stage');
const S3 = Scene3D.init($('#cv'), stage, { desk: true, uno: true, breadboard: true, lab: false });
const built = {};
for (const id in PARTS) { const o = S3.build[BUILDER[PARTS[id].type]](PARTS[id]); built[id] = o; S3.partsGroup.add(o.group); }
for (const id in WIRES) { const o = S3.build.wire(WIRES[id], built); built[id] = o; S3.partsGroup.add(o.group); }
function focus(cam) {
  const r = stage.getBoundingClientRect(), asp = r.width / Math.max(1, r.height);
  S3.focus(new THREE.Vector3(...cam[0]), cam[1] * Math.max(1, 1.45 / asp), cam[2], cam[3]);
}
function showWiring(n) {          // n steps of the W5 wiring are on the bench; W1 has an empty bench
  const on = new Set();
  if (st.lesson === 'w5') LESSON.w5.wiring.slice(0, n).forEach(s => s.add.forEach(id => on.add(id)));
  for (const id in built) built[id].group.visible = on.has(id);
  S3.bb.visible = st.lesson === 'w5';
}

/* ---------- a board: one sketch running on the lesson's circuit ---------- */
function circuitFor(lesson) {
  const parts = [], wires = [];
  if (lesson === 'w5') {
    for (const id in PARTS) parts.push({ id, type: PARTS[id].type, pins: Object.assign({}, built[id].pins), color: PARTS[id].color, ohm: PARTS[id].ohm });
    for (const id in WIRES) wires.push({ from: WIRES[id].from, to: WIRES[id].to });
  }
  return Circuit.build(parts, wires, id => id.startsWith('P:') ? id : holePos(id).key);
}
class Board {
  constructor(onText) { this.knob = .5; this.onText = onText; this.m = null; this.hw = null; this.error = null; }
  load(code, lesson) {
    const prog = Interp.compile(code);                 // throws Interp.CErr
    const hw = new Circuit.HW(circuitFor(lesson), { usb: true, knob: () => this.knob, onSerial: s => this.onText(s) });
    hw.rx = '';
    hw.serialAvailable = () => hw.rx.length;
    hw.serialRead = () => { if (!hw.rx) return -1; const c = hw.rx.charCodeAt(0); hw.rx = hw.rx.slice(1); return c; };
    hw.serialParseInt = () => { const m = /^[^-\d]*(-?\d+)/.exec(hw.rx); if (!m) { hw.rx = ''; return 0; } hw.rx = hw.rx.slice(m[0].length); return parseInt(m[1], 10); };
    this.hw = hw; this.m = new Interp.Machine(prog, hw); this.error = null;
  }
  step(dt) {
    if (!this.m || this.error) return;
    const r = this.m.run(this.m.t + dt * 1e6);
    if (r === 'error') this.error = this.m.error;
  }
  send(s) { if (this.hw) this.hw.rx += s; }
  get L() { return this.hw && this.hw.mode[13] === 1 && this.hw.out[13] ? 1 : 0; }
  get tx() { return !!(this.hw && this.m && this.hw.txFlash && this.m.t - this.hw.txFlash < 40000); }
  stop() { this.m = null; this.hw = null; }
}

/* ---------- reading "K=512,B=127" lines ---------- */
function lineReader(onLine) {
  let buf = '';
  return text => { buf += text; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).replace(/\r/g, ''); buf = buf.slice(i + 1); if (line) onLine(line); } if (buf.length > 400) buf = ''; };
}
function parseVals(line, into) { const re = /([A-Z])=(-?\d+)/g; let m, got = false; while ((m = re.exec(line))) { into[m[1]] = +m[2]; got = true; } return got; }
function periodOf(edges) { if (edges.length < 2) return null; const n = edges.length; return (edges[n - 1] - edges[Math.max(0, n - 4)]) / (n - 1 - Math.max(0, n - 4)); }

/* virtual board */
const V = { board: null, running: false, vals: {}, lines: [], edges: [], lastL: 0, fresh: 0 };
V.read = lineReader(line => { parseVals(line, V.vals); V.lines.push(line); if (V.lines.length > 60) V.lines.shift(); V.dirty = true; });
V.board = new Board(s => V.read(s));

/* the real side: a board on USB, or the simulated stand-in */
const T = { src: null, sim: null, port: null, reader: null, vals: {}, lines: [], edges: [], lastL: 0, fresh: 0, usbOk: 'serial' in navigator };
T.read = lineReader(line => {
  const now = performance.now(), was = T.vals.L;
  if (parseVals(line, T.vals)) T.fresh = now;
  if (T.vals.L && !was) { T.edges.push(now / 1000); if (T.edges.length > 8) T.edges.shift(); }
  T.lines.push(line); if (T.lines.length > 5) T.lines.shift(); T.dirty = true;
});
T.sim = new Board(s => { if (T.src === 'sim') T.read(s); });
T.sim.knob = 300 / 1023;

const lessonNow = () => LESSON[st.lesson];
const codeNow = () => $('#code').value;
const realLive = () => T.src && performance.now() - T.fresh < 1500;
const syncOn = () => $('#sync').checked && realLive();

function say(id, text, kind) { const n = $(id); n.textContent = text; n.className = 'note' + (kind ? ' ' + kind : ''); n.hidden = !text; }
function errText(e) { return e && e.zh ? `第 ${e.line} 行：${e.zh}` : String(e && e.message || e); }

/* ---------- virtual run ---------- */
function runVirtual() {
  try { V.board.load(codeNow(), st.lesson); }
  catch (e) { say('#vErr', '程式有錯，虛擬板沒有執行。' + errText(e), 'bad'); stopVirtual(); return false; }
  say('#vErr', '');
  V.running = true; V.vals = {}; V.lines = []; V.edges = []; V.lastL = 0; V.dirty = true;
  V.board.knob = +$('#vKnob').value / 1023;
  if (st.lesson === 'w5') { st.wstep.w5 = LESSON.w5.wiring.length; renderWiring(); }
  $('#bStop').disabled = false; $('#bRun').textContent = '▶ 重新執行';
  return true;
}
function stopVirtual() {
  V.running = false; V.board.stop(); $('#bStop').disabled = true; $('#bRun').textContent = '▶ 在虛擬板執行';
}

/* ---------- real side ---------- */
function resetReal() { T.vals = {}; T.lines = []; T.edges = []; T.fresh = 0; T.dirty = true; }
function uploadSim() {
  try { T.sim.load(codeNow(), st.lesson); }
  catch (e) { say('#twMsg', '程式有錯，沒有上傳到模擬板。' + errText(e), 'bad'); return false; }
  T.sim.knob = +$('#simKnob').value / 1023; resetReal();
  say('#twMsg', `模擬實體板正在跑「${SK[st.sk[st.lesson]].name}」。這是示範用的替身，數值不是從真的板子來的。`, 'ok');
  return true;
}
async function disconnect() {
  if (T.src === 'usb') { try { if (T.reader) await T.reader.cancel(); } catch (e) {} try { if (T.port) await T.port.close(); } catch (e) {} T.port = null; T.reader = null; }
  if (T.src === 'sim') T.sim.stop();
  T.src = null; resetReal(); renderTwin();
  say('#twMsg', '已中斷。');
}
async function connectSim() {
  await disconnect();
  T.src = 'sim';
  if (!uploadSim()) { T.src = null; }
  renderTwin();
  if (T.src && !V.running) runVirtual();
}
async function connectUsb() {
  if (!T.usbOk) { say('#twMsg', '這個瀏覽器不能用 USB 連線。請用電腦版 Chrome 或 Edge 開這一頁；手機上先用模擬實體板。', 'bad'); return; }
  await disconnect();
  try {
    const port = await navigator.serial.requestPort();
    await port.open({ baudRate: 9600 });
    T.port = port; T.src = 'usb'; renderTwin();
    say('#twMsg', '已連上 USB，等板子印出資料。沒有反應的話，檢查程式有沒有上傳、IDE 的序列埠監控視窗有沒有關。', 'ok');
    if (!V.running) runVirtual();
    const dec = new TextDecoder();
    T.reader = port.readable.getReader();
    try { for (;;) { const { value, done } = await T.reader.read(); if (done) break; T.read(dec.decode(value, { stream: true })); } }
    catch (e) { say('#twMsg', 'USB 連線中斷了：' + e.message, 'bad'); }
    finally { try { T.reader.releaseLock(); } catch (e) {} }
  } catch (e) {
    T.src = null; renderTwin();
    const blocked = /permission|policy|disallow|denied|security/i.test(String(e && (e.name + ' ' + e.message)));
    say('#twMsg', e && e.name === 'NotFoundError' ? '沒有選連接埠。' : blocked ? '瀏覽器不允許這一頁用 USB 連線。請直接開這一頁的網址（不要嵌在別的頁面裡），用電腦版 Chrome 或 Edge。' : '連不上：' + (e && e.message || e), 'bad');
  }
}
async function sendReal(text) {
  if (T.src === 'sim') T.sim.send(text);
  else if (T.src === 'usb' && T.port && T.port.writable) {
    try { const w = T.port.writable.getWriter(); await w.write(new TextEncoder().encode(text)); w.releaseLock(); } catch (e) { say('#twMsg', '送不出去：' + e.message, 'bad'); }
  }
  if ($('#sync').checked && V.running) V.board.send(text);     // the twin gets the same message
}

/* ---------- rendering the lesson ---------- */
function renderRoad() {
  const road = $('#road'); road.textContent = '';
  for (const [n, title, key] of WEEKS) {
    const live = key && LESSON[key];
    const b = el(live ? 'button' : 'div', 'wk' + (live ? ' live' : '') + (key === 'port' ? ' port' : '') + (live && st.lesson === key ? ' on' : ''));
    b.append(el('b', '', 'W' + n), el('span', '', title));
    if (live) { b.type = 'button'; b.addEventListener('click', () => { location.hash = key; setLesson(key); }); b.setAttribute('aria-pressed', st.lesson === key); }
    road.append(b);
  }
}
function renderWiring() {
  const L = lessonNow(), box = $('#wireBox');
  box.hidden = !L.wiring; if (!L.wiring) { showWiring(0); return; }
  const n = Math.max(0, Math.min(L.wiring.length, st.wstep.w5 | 0)); st.wstep.w5 = n;
  const stp = $('#wStep'); stp.textContent = '';
  if (n === 0) stp.append('桌上現在只有 UNO 和麵包板。共 ' + L.wiring.length + ' 步。');
  else { const s = L.wiring[n - 1]; stp.append(el('b', '', n + '/' + L.wiring.length), s.t, el('span', 'holes', s.h)); stp.querySelector('.holes').style.whiteSpace = 'pre-line'; }
  const dots = $('#wDots'); dots.textContent = ''; L.wiring.forEach((_, i) => dots.append(el('i', i < n ? 'd' : '')));
  $('#wPrev').disabled = n === 0; $('#wNext').disabled = n === L.wiring.length;
  showWiring(n);
}
function renderSketchTabs() {
  const L = lessonNow(), bar = $('#skTabs'); bar.textContent = '';
  for (const id of L.sketches) {
    const b = el('button', id === st.sk[st.lesson] ? 'on' : '', SK[id].name); b.type = 'button';
    b.addEventListener('click', () => { keepCode(); st.sk[st.lesson] = id; loadCode(); renderSketchTabs(); if (V.running) runVirtual(); renderTwin(); });
    bar.append(b);
  }
}
function keepCode() { st.code[st.sk[st.lesson]] = codeNow(); }
function loadCode() { const id = st.sk[st.lesson]; $('#code').value = st.code[id] !== undefined ? st.code[id] : SK[id].code; }
function renderQuiz() {
  const q = lessonNow().q, box = $('#qOpts'), pick = st.quiz[st.lesson];
  $('#qText').textContent = q.t; box.textContent = '';
  q.o.forEach((t, i) => {
    const b = el('button', 'btn' + (pick !== undefined && i === q.a ? ' right' : pick === i ? ' wrong' : ''), t); b.type = 'button';
    b.addEventListener('click', () => { st.quiz[st.lesson] = i; renderQuiz(); });
    box.append(b);
  });
  const why = $('#qWhy'); why.hidden = pick === undefined;
  if (pick !== undefined) { why.textContent = (pick === q.a ? '答對了。' : '再想一下，答案是「' + q.o[q.a] + '」。') + q.why; why.className = 'note ' + (pick === q.a ? 'ok' : 'bad'); }
}
function renderChecks() {
  const L = lessonNow(), box = $('#realList'); box.textContent = '';
  L.real.forEach((t, i) => {
    const key = st.lesson + '-' + i, lab = el('label'), cb = el('input');
    cb.type = 'checkbox'; cb.id = 'chk-' + key; cb.checked = !!st.checks[key];
    cb.addEventListener('change', () => { st.checks[key] = cb.checked; });
    lab.append(cb, el('span', '', t)); box.append(lab);
  });
  $('#s3who').textContent = L.who;
}
function renderTwin() {
  const w5 = st.lesson === 'w5', L = lessonNow();
  $('#simBoard').hidden = T.src !== 'sim'; $('#usbRow').hidden = T.src !== 'usb';
  $('#simKnobRow').hidden = !w5;
  $('#bSim').classList.toggle('pri', T.src === 'sim'); $('#bUsb').classList.toggle('pri', T.src === 'usb');
  $('#syncT').textContent = w5 ? '同步：虛擬旋鈕跟著實體旋鈕' : '同步：3D 的 L 燈跟著實體板';
  $('#webCtl').hidden = !w5;
  const can52 = st.sk.w5 === '5-2';
  $('#webB').disabled = !T.src || !can52; $('#bKnob').disabled = !T.src || !can52;
  $('#webNote').textContent = !can52 ? '要先在第 2 步換成 5-2，並上傳到板子。' : !T.src ? '先接上一塊板子。' : '拖滑桿就會送出。';
  const tb = $('#cmp tbody'); tb.textContent = '';
  for (const [name, key] of L.rows) { const tr = el('tr'); tr.dataset.k = key; tr.append(el('td', '', name), el('td', 'v', '—'), el('td', 'r', '—'), el('td')); tr.lastChild.append(el('span', 'pill', '等資料')); tb.append(tr); }
  const lg = $('#legend'); lg.textContent = '';
  for (const [c, t] of L.legend) { const s = el('span'), i = el('i'); i.style.background = `var(--${c === 'knob' ? 'ink-2' : c})`; s.append(i, t); lg.append(s); }
  hist.length = 0;
}
function setLesson(key) {
  if (!LESSON[key]) return;
  keepCode(); stopVirtual(); if (T.src === 'sim') { T.sim.stop(); T.src = null; }
  st.lesson = key; resetReal();
  const L = LESSON[key];
  $('#lTitle').textContent = L.title; $('#lGoal').textContent = L.goal;
  $('#ipoI').textContent = L.ipo[0]; $('#ipoP').textContent = L.ipo[1]; $('#ipoO').textContent = L.ipo[2];
  $('#chT').textContent = L.ch.t; $('#chD').textContent = L.ch.d;
  $('#vKnobRow').hidden = key !== 'w5';
  $('#vMon').textContent = '按「執行」後，虛擬板印出的字會出現在這裡。'; say('#vErr', '');
  say('#twMsg', '還沒連線。手邊沒有板子時，先用「模擬實體板」看整個流程。');
  renderRoad(); renderSketchTabs(); loadCode(); renderQuiz(); renderWiring(); renderChecks(); renderTwin();
  focus(L.cam);
}

/* ---------- comparison table and strip chart ---------- */
const hist = [];                  // { t, rL, vL, rK, rB, vB }
function fmt(v, d) { return v === null || v === undefined || isNaN(v) ? '—' : d ? v.toFixed(d) : String(Math.round(v)); }
function updateTable() {
  const live = realLive(), run = V.running;
  for (const tr of $('#cmp tbody').children) {
    const k = tr.dataset.k; let v = null, r = null, tol = 0, d = 0;
    if (k === 'L') { v = run ? V.board.L : null; r = live ? T.vals.L : null; }
    if (k === 'T') { v = run ? periodOf(V.edges) : null; r = live ? periodOf(T.edges) : null; tol = .08; d = 2; }
    if (k === 'K') { v = run ? V.vals.K : null; r = live ? T.vals.K : null; tol = 12; }
    if (k === 'B') { v = run ? V.vals.B : null; r = live ? T.vals.B : null; tol = 4; }
    tr.children[1].textContent = k === 'L' ? (v === null ? '—' : v ? '亮' : '滅') : fmt(v, d);
    tr.children[2].textContent = k === 'L' ? (r === null || r === undefined ? '—' : r ? '亮' : '滅') : fmt(r, d);
    const p = tr.children[3].firstChild;
    const have = v !== null && v !== undefined && r !== null && r !== undefined;
    if (!have) { p.textContent = !T.src ? '未連線' : '等資料'; p.className = 'pill'; }
    else if (k === 'L') { p.textContent = '看週期'; p.className = 'pill'; }
    else { const ok = Math.abs(v - r) <= tol; p.textContent = ok ? '一致' : '差 ' + fmt(Math.abs(v - r), d); p.className = 'pill ' + (ok ? 'ok' : 'bad'); }
  }
  $('#rawReal').textContent = T.lines.length ? T.lines.join('\n') : '（實體板印出的字）';
}
const chart = $('#chart'), cg = chart.getContext('2d');
function drawChart(now) {
  const dpr = Math.min(2, window.devicePixelRatio || 1), w = chart.clientWidth, h = chart.clientHeight;
  if (chart.width !== Math.round(w * dpr)) { chart.width = Math.round(w * dpr); chart.height = Math.round(h * dpr); }
  cg.setTransform(dpr, 0, 0, dpr, 0, 0); cg.clearRect(0, 0, w, h);
  const cs = getComputedStyle(document.documentElement), col = n => cs.getPropertyValue(n).trim();
  const SPAN = 8000, padL = 34, padR = 8, padT = 8, padB = 18, X = t => padL + (w - padL - padR) * (1 - (now - t) / SPAN);
  cg.font = '11px "IBM Plex Mono", monospace'; cg.fillStyle = col('--ink-3'); cg.strokeStyle = col('--rule'); cg.lineWidth = 1;
  for (let s = 0; s <= 8; s += 2) { const x = X(now - s * 1000); cg.beginPath(); cg.moveTo(x, padT); cg.lineTo(x, h - padB); cg.stroke(); cg.textAlign = s === 0 ? 'right' : 'center'; cg.fillText(s === 0 ? '現在' : '−' + s + ' 秒', x, h - 5); }
  const line = (key, color, y0, y1, max, step, dash) => {
    cg.strokeStyle = color; cg.lineWidth = dash ? 1.5 : 2; cg.setLineDash(dash ? [4, 4] : []); cg.beginPath(); let pen = false, py = 0;
    for (const p of hist) {
      const v = p[key]; if (v === null || v === undefined) { pen = false; continue; }
      const x = X(p.t), y = y1 - (y1 - y0) * Math.max(0, Math.min(1, v / max));
      if (!pen) { cg.moveTo(x, y); pen = true; } else { if (step) cg.lineTo(x, py); cg.lineTo(x, y); }
      py = y;
    }
    cg.stroke(); cg.setLineDash([]);
  };
  cg.textAlign = 'left'; cg.fillStyle = col('--ink-3');
  if (st.lesson === 'w1') {
    const mid = (padT + h - padB) / 2;
    cg.fillText('實體', 2, padT + 14); cg.fillText('虛擬', 2, mid + 16);
    line('rL', col('--real'), padT + 6, mid - 8, 1, true);
    line('vL', col('--virt'), mid + 8, h - padB - 6, 1, true);
  } else {
    cg.fillText('255', 2, padT + 9); cg.fillText('0', 2, h - padB);
    line('rK', col('--ink-2'), padT, h - padB, 1023, false, true);
    line('rB', col('--real'), padT, h - padB, 255, false);
    line('vB', col('--virt'), padT, h - padB, 255, false);
  }
}

/* ---------- frame loop ---------- */
let last = performance.now(), uiT = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const w5 = st.lesson === 'w5', sync = syncOn();
  if (T.src === 'sim') { T.sim.knob = +$('#simKnob').value / 1023; T.sim.step(dt); if (T.sim.error) { say('#twMsg', '模擬板執行時出錯。' + errText(T.sim.error), 'bad'); T.sim.stop(); } }
  if (V.running) {
    if (w5 && sync && T.vals.K !== undefined) { V.board.knob = T.vals.K / 1023; $('#vKnob').value = T.vals.K; $('#vKnobV').textContent = T.vals.K; }
    V.board.step(dt);
    if (V.board.error) { say('#vErr', '執行時出錯。' + errText(V.board.error), 'bad'); stopVirtual(); }
  }
  /* outputs → 3D */
  const vL = V.running && V.board.hw ? V.board.L : 0;
  if (V.running && V.board.m) { if (vL && !V.lastL) { V.edges.push(V.board.m.t / 1e6); if (V.edges.length > 8) V.edges.shift(); } V.lastL = vL; }
  const showReal = !w5 && sync;
  S3.ledL.emissiveIntensity = (showReal ? T.vals.L : vL) ? 2.2 : 0;
  S3.ledTX.emissiveIntensity = V.running && V.board.tx ? 2.2 : 0;
  S3.ledON.emissiveIntensity = V.running || T.src ? 1.6 : 0;
  S3.usb.visible = V.running || !!T.src;
  const tag = $('#tag'); tag.textContent = showReal ? '3D 顯示：實體板的訊號' : w5 && sync ? '3D 顯示：虛擬板（旋鈕跟著實體）' : '3D 顯示：虛擬板'; tag.classList.toggle('real', showReal);
  if (w5) {
    const out = V.running && V.board.hw ? V.board.hw.outputs(dt * 1e6) : {};
    const o = out.led || {}, br = o.on ? (o.b !== undefined ? o.b : 1) : 0, led = built.led;
    led.mat.emissiveIntensity = 6 * br; led.spr.material.opacity = br; led.light.intensity = 2.2 * br;
    built.pot.knob.rotation.y = -(V.board.knob - .5) * 1.5 * Math.PI;
  }
  /* history for the chart */
  const live = realLive();
  hist.push({ t: now, rL: live ? T.vals.L : null, vL: V.running ? vL : null, rK: live ? T.vals.K : null, rB: live ? T.vals.B : null, vB: V.running ? V.vals.B : null });
  while (hist.length && now - hist[0].t > 8500) hist.shift();
  S3.render(dt);
  if (now - uiT > 120) {
    uiT = now;
    if (V.dirty) { V.dirty = false; const mon = $('#vMon'); mon.textContent = V.lines.slice(-40).join('\n'); mon.scrollTop = mon.scrollHeight; }
    updateTable(); drawChart(now);
    if (T.src === 'sim') { const lamp = $('#simLamp'), b = w5 ? (T.vals.B || 0) / 255 : (T.vals.L ? 1 : 0); lamp.style.background = `rgb(${Math.round(90 + 165 * b)}, ${Math.round(26 + 60 * b)}, ${Math.round(18 + 20 * b)})`; lamp.style.boxShadow = b > .05 ? `0 0 ${Math.round(10 * b)}px rgba(255,80,40,${.8 * b})` : 'none'; }
  }
  requestAnimationFrame(frame);
}

/* ---------- wiring up the controls ---------- */
$('#bRun').addEventListener('click', runVirtual);
$('#bStop').addEventListener('click', stopVirtual);
$('#bReset').addEventListener('click', () => { const id = st.sk[st.lesson]; delete st.code[id]; loadCode(); if (V.running) runVirtual(); });
$('#code').addEventListener('input', keepCode);
$('#vKnob').addEventListener('input', e => { $('#vKnobV').textContent = e.target.value; V.board.knob = +e.target.value / 1023; });
$('#simKnob').addEventListener('input', e => { $('#simKnobV').textContent = e.target.value; });
$('#wPrev').addEventListener('click', () => { st.wstep.w5--; renderWiring(); const n = st.wstep.w5; focus(n ? LESSON.w5.wiring[n - 1].cam : LESSON.w5.cam); });
$('#wNext').addEventListener('click', () => { st.wstep.w5++; renderWiring(); focus(LESSON.w5.wiring[st.wstep.w5 - 1].cam); });
$('#bSim').addEventListener('click', connectSim);
$('#bUsb').addEventListener('click', connectUsb);
$('#bOffSim').addEventListener('click', disconnect);
$('#bOffUsb').addEventListener('click', disconnect);
$('#bUp').addEventListener('click', uploadSim);
let webT = 0;
$('#webB').addEventListener('input', e => { $('#webBV').textContent = e.target.value; const now = performance.now(); if (now - webT > 60) { webT = now; sendReal(e.target.value + '\n'); } });
$('#webB').addEventListener('change', e => sendReal(e.target.value + '\n'));
$('#bKnob').addEventListener('click', () => sendReal('-1\n'));
addEventListener('resize', () => S3.resize());
addEventListener('hashchange', () => { const k = location.hash.slice(1); if (LESSON[k] && k !== st.lesson) setLesson(k); });

function start(saved) {
  if (saved && saved.lesson) Object.assign(st, saved);
  const k = location.hash.slice(1);
  if (LESSON[k]) st.lesson = k;
  loadCode();                       // so keepCode() inside setLesson stores the right text
  setLesson(st.lesson);
  if (!T.usbOk) $('#bUsb').title = '需要電腦版 Chrome 或 Edge';
  requestAnimationFrame(frame);
}
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data || {});
window.__twin = { st, V, T, S3, runVirtual, connectSim, sendReal, setLesson };
})();
