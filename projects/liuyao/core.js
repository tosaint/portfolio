/* 六爻卦盤 core: 排盤與判讀的規則引擎。不碰 DOM，瀏覽器掛在 window.Liuyao，Node 可 require 來測試。
   排盤：先天八卦數起卦、京房納甲、八宮世應、六親、六獸、伏神、旬空；月建以太陽黃經（節氣）為界，23:00 換日。
   判讀：依《增刪卜易》各章通則，每條結果帶 src（章名）。分數 v 是本工具自訂的排序權重，不是古法。 */
(function (root) {
"use strict";
const STEMS = "甲乙丙丁戊己庚辛壬癸", BR = "子丑寅卯辰巳午未申酉戌亥", EL = "木火土金水";
const BR_EL = [4, 2, 0, 0, 2, 1, 1, 2, 3, 3, 2, 4];
const TN = " 乾兌離震巽坎艮坤";
const TL = [null, "111", "110", "101", "100", "011", "010", "001", "000"];
const TEL = [0, 3, 3, 1, 0, 0, 4, 2, 2];
const TIN = [null, "子寅辰", "巳卯丑", "卯丑亥", "子寅辰", "丑亥酉", "寅辰午", "辰午申", "未巳卯"];
const TOUT = [null, "午申戌", "亥酉未", "酉未巳", "午申戌", "未巳卯", "申戌子", "戌子寅", "丑亥酉"];
const TGIN = " 甲丁己庚辛戊丙乙", TGOUT = " 壬丁己庚辛戊丙癸";
const HN = [null,
  [null, "乾為天", "天澤履", "天火同人", "天雷无妄", "天風姤", "天水訟", "天山遯", "天地否"],
  [null, "澤天夬", "兌為澤", "澤火革", "澤雷隨", "澤風大過", "澤水困", "澤山咸", "澤地萃"],
  [null, "火天大有", "火澤睽", "離為火", "火雷噬嗑", "火風鼎", "火水未濟", "火山旅", "火地晉"],
  [null, "雷天大壯", "雷澤歸妹", "雷火豐", "震為雷", "雷風恆", "雷水解", "雷山小過", "雷地豫"],
  [null, "風天小畜", "風澤中孚", "風火家人", "風雷益", "巽為風", "風水渙", "風山漸", "風地觀"],
  [null, "水天需", "水澤節", "水火既濟", "水雷屯", "水風井", "坎為水", "水山蹇", "水地比"],
  [null, "山天大畜", "山澤損", "山火賁", "山雷頤", "山風蠱", "山水蒙", "艮為山", "山地剝"],
  [null, "地天泰", "地澤臨", "地火明夷", "地雷復", "地風升", "地水師", "地山謙", "坤為地"]];
const BEASTS = ["青龍", "朱雀", "勾陳", "螣蛇", "白虎", "玄武"], BEAST_START = [0, 0, 1, 1, 2, 3, 4, 4, 5, 5];
const BEAST_MEAN = { 青龍: "喜慶、正當、順利", 朱雀: "口舌、文書、消息", 勾陳: "田土、拖延、牽連", 螣蛇: "虛驚、纏繞、多疑", 白虎: "剛猛、壓力、傷病", 玄武: "隱私、暗昧、不明朗" };
const REL = ["兄弟", "子孫", "妻財", "官鬼", "父母"];
const POS = ["初", "二", "三", "四", "五", "上"];
const ADV = { 2: 3, 5: 6, 8: 9, 11: 0, 1: 4, 4: 7, 7: 10, 10: 1 };          // 進神
const MU = [7, 10, 4, 1, 4];                                                   // 木墓未 火墓戌 土墓辰 金墓丑 水墓辰（水土同墓）
const JU = [{ n: "木", e: 0, b: [11, 3, 7] }, { n: "火", e: 1, b: [2, 6, 10] }, { n: "金", e: 3, b: [5, 9, 1] }, { n: "水", e: 4, b: [8, 0, 4] }];
const DIR = ["北", "東北", "東北", "東", "東南", "東南", "南", "西南", "西南", "西", "西北", "西北"];
const relOf = (me, x) => REL[(x - me + 5) % 5];
const gen = (a, b) => (a + 1) % 5 === b, ctl = (a, b) => (a + 2) % 5 === b;
const clash = (x, y) => (x + 6) % 12 === y, comb = (x, y) => (x + y) % 12 === 1;
const bz = (b) => BR[b] + EL[BR_EL[b]];
/* x 對 b 的作用：沖、合、生、剋；沒有關係回傳 null */
const relate = (x, b) => (clash(x, b) ? "沖" : comb(x, b) ? "合" : gen(BR_EL[x], BR_EL[b]) ? "生" : ctl(BR_EL[x], BR_EL[b]) ? "剋" : null);

/* 八宮：本宮、一世到五世、遊魂、歸魂 */
const PAL = {};
for (let p = 1; p <= 8; p++) {
  const b = (TL[p] + TL[p]).split("").map(Number);
  const flip = (i) => { b[i] ^= 1; }, put = (type, shi) => { PAL[b.join("")] = { p, type, shi }; };
  put("本宮", 6); flip(0); put("一世", 1); flip(1); put("二世", 2); flip(2); put("三世", 3); flip(3); put("四世", 4);
  flip(4); put("五世", 5); flip(3); put("遊魂", 4); flip(0); flip(1); flip(2); put("歸魂", 3);
}
function hexInfo(bits) {
  const lo = TL.indexOf(bits.slice(0, 3).join("")), up = TL.indexOf(bits.slice(3).join(""));
  return { lo, up, name: HN[up][lo], pal: PAL[bits.join("")],
    brs: (TIN[lo] + TOUT[up]).split("").map((c) => BR.indexOf(c)),
    gan: [TGIN[lo], TGIN[lo], TGIN[lo], TGOUT[up], TGOUT[up], TGOUT[up]] };
}

/* 曆法 */
function jdn(y, m, d) {
  const a = Math.floor((14 - m) / 12), yy = y + 4800 - a, mm = m + 12 * a - 3;
  return d + Math.floor((153 * mm + 2) / 5) + 365 * yy + Math.floor(yy / 4) - Math.floor(yy / 100) + Math.floor(yy / 400) - 32045;
}
function sunLon(date) {
  const T = (date.getTime() / 86400000 + 2440587.5 - 2451545) / 36525, r = Math.PI / 180;
  const L0 = 280.46646 + 36000.76983 * T + 0.0003032 * T * T, M = (357.52911 + 35999.05029 * T - 0.0001537 * T * T) * r;
  const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(M) + (0.019993 - 0.000101 * T) * Math.sin(2 * M) + 0.000289 * Math.sin(3 * M);
  const lon = L0 + C - 0.00569 - 0.00478 * Math.sin((125.04 - 1934.136 * T) * r);
  return ((lon % 360) + 360) % 360;
}
function ganzhi(date) {
  const y = date.getFullYear(), m = date.getMonth() + 1, d = date.getDate(), h = date.getHours(), lon = sunLon(date);
  let gy = y; if (m <= 2 && lon >= 270 && lon < 315) gy = y - 1;
  const off = (lon - 315 + 360) % 360, mn = Math.floor(off / 30), fr = off % 30;
  const yi = ((gy - 4) % 60 + 60) % 60, mb = (mn + 2) % 12, ms = ((yi % 10 % 5) * 2 + 2 + mn) % 10;
  let J = jdn(y, m, d); if (h >= 23) J++;
  const di = (J + 49) % 60, ds = di % 10, db = di % 12;
  const hb = Math.floor((h + 1) / 2) % 12, hs = ((ds % 5) * 2 + hb) % 10, v1 = ((di - ds) % 12 + 10) % 12;
  return { ys: yi % 10, yb: yi % 12, ms, mb, ds, db, hs, hb, void: [v1, (v1 + 1) % 12], nearTerm: Math.min(fr, 30 - fr) < 0.04,
    year: STEMS[yi % 10] + BR[yi % 12], month: STEMS[ms] + BR[mb], day: STEMS[ds] + BR[db], hour: STEMS[hs] + BR[hb] };
}

/* 排盤 */
function monthStrong(gz, b) {
  const e = BR_EL[b], me = BR_EL[gz.mb];
  return b === gz.mb || (!clash(gz.mb, b) && (comb(gz.mb, b) || me === e || gen(me, e)));
}
function linePower(gz, l) {                       // 動爻自身有沒有力：回傳削弱它的原因
  const b = l.br, e = BR_EL[b], de = BR_EL[gz.db], why = [];
  const dayHelp = b === gz.db || de === e || gen(de, e);
  if (clash(gz.mb, b) && !dayHelp) why.push("逢月破");
  if (l.moving) {
    if (clash(gz.db, b) && !monthStrong(gz, b)) why.push("休囚逢日沖");
    if (comb(gz.db, b)) why.push("被日辰合住");
    if (l.chg) {
      const v = l.chg.br, ve = BR_EL[v];
      if (ve === e && ADV[v] === b) why.push("化退神");
      else if (ve !== e && clash(v, b)) why.push("化回頭沖");
      else if (ctl(ve, e)) why.push("化回頭剋");
    }
  }
  return why;
}
function valsFromNumbers(n, upperFirst) {
  const a = (Math.max(1, n[0]) - 1) % 8 + 1, b = (Math.max(1, n[1]) - 1) % 8 + 1, mv = (Math.max(1, n[2]) - 1) % 6;
  const lo = upperFirst ? b : a, up = upperFirst ? a : b;
  return (TL[lo] + TL[up]).split("").map((x, i) => (i === mv ? (x === "1" ? 9 : 6) : (x === "1" ? 7 : 8)));
}
function buildChart(vals, date) {
  const bits = vals.map((v) => (v === 7 || v === 9 ? 1 : 0)), mv = vals.map((v) => v === 6 || v === 9), cb = bits.map((b, i) => (mv[i] ? 1 - b : b));
  const h = hexInfo(bits), ch = mv.some((x) => x) ? hexInfo(cb) : null, gz = ganzhi(date), pe = TEL[h.pal.p];
  const pure = hexInfo((TL[h.pal.p] + TL[h.pal.p]).split("").map(Number));
  const lines = bits.map((y, i) => {
    const br = h.brs[i];
    return { pos: i + 1, yang: y, moving: mv[i], br, gan: h.gan[i], rel: relOf(pe, BR_EL[br]),
      beast: BEASTS[(BEAST_START[gz.ds] + i) % 6], shi: h.pal.shi === i + 1, ying: ((h.pal.shi + 2) % 6) + 1 === i + 1,
      void: gz.void.includes(br), dark: !mv[i] && clash(gz.db, br) && monthStrong(gz, br),
      chg: mv[i] ? { br: ch.brs[i], gan: ch.gan[i], rel: relOf(pe, BR_EL[ch.brs[i]]), yang: cb[i] } : null, fu: null, pow: [] };
  });
  REL.forEach((r) => {
    if (!lines.some((l) => l.rel === r)) { const i = pure.brs.findIndex((b) => relOf(pe, BR_EL[b]) === r); lines[i].fu = { br: pure.brs[i], gan: pure.gan[i], rel: r }; }
  });
  lines.forEach((l) => { if (l.moving || l.dark) l.pow = linePower(gz, l); });
  // 三合局：至少兩個動爻在局中，第三支可由動爻、變爻、暗動爻、日辰或月建補足
  const mov = lines.filter((l) => l.moving).map((l) => l.br);
  const aux = new Set(mov.concat(lines.filter((l) => l.chg).map((l) => l.chg.br), lines.filter((l) => l.dark).map((l) => l.br), [gz.db, gz.mb]));
  const ju = JU.filter((j) => j.b.filter((x) => mov.includes(x)).length >= 2 && j.b.every((x) => aux.has(x)));
  // 卦變反吟、伏吟（內外卦分看）
  const fanfu = [];
  if (ch) [[0, "內卦"], [3, "外卦"]].forEach(([s, nm]) => {
    const idx = [s, s + 1, s + 2];
    if (!idx.some((i) => mv[i])) return;
    if (idx.every((i) => clash(h.brs[i], ch.brs[i]))) fanfu.push(nm + "反吟：變出的三爻與原爻兩兩相沖，事情反覆不定、去而復返。");
    else if (idx.every((i) => h.brs[i] === ch.brs[i])) fanfu.push(nm + "伏吟：卦變了地支卻沒變，動了等於沒動，進退兩難、心裡憂悶。");
  });
  return { vals, date, bits, cb, h, ch, gz, pe, lines, ju, fanfu };
}

/* 判讀 */
function srcOf(t) {
  if (/伏在|飛神/.test(t)) return "飛伏神章"; if (/三合/.test(t)) return "三合章"; if (/墓/.test(t)) return "生旺墓絕章";
  if (/月破/.test(t)) return "月破章"; if (/^旺相靜爻/.test(t)) return "暗動章"; if (/日破/.test(t)) return "日辰章";
  if (/沖散|沖之不散/.test(t)) return "動散章"; if (/旬空|落空/.test(t)) return "旬空章";
  if (/進神|退神/.test(t)) return "進神退神章"; if (/伏吟|回頭沖/.test(t)) return "反伏章";
  if (/貪生忘剋/.test(t)) return "用神元神忌神仇神章";
  if (/發動|暗動來|暗動，|化出/.test(t)) return "動變生剋沖合章"; if (/合絆|合起/.test(t)) return "六合章";
  if (/月建|當令|月令/.test(t)) return "月將章"; if (/日辰/.test(t)) return "日辰章"; return "";
}
function evalBranch(c, b, o) {
  const e = BR_EL[b], items = [], gz = c.gz, m = gz.mb, me = BR_EL[m], d = gz.db, de = BR_EL[d]; let s = 0;
  let cur = "";                                 // 這一條是誰造成的：month、day、line-<爻位>、chg
  const add = (k, txt, v, src) => { items.push({ k, txt, v, src: src == null ? srcOf(txt) : src, from: cur }); s += v; };
  const strong = monthStrong(gz, b); let dark = false, held = false, tomb = false;
  // 月建
  cur = "month";
  if (b === m) add("旺", `臨月建，${BR[m]}月當令，力量最足`, 3);
  else if (clash(m, b)) add("沖", `月建${BR[m]}沖${BR[b]}，為月破，根基受損`, -3);
  else if (comb(m, b)) add("合", `與月建${BR[m]}相合，得月令扶助${ctl(me, e) ? "（合中帶剋，助力打折）" : ""}`, ctl(me, e) ? 1 : 2);
  else if (me === e) add("旺", `與月建${bz(m)}同五行，為旺`, 2);
  else if (gen(me, e)) add("生", `月建${bz(m)}生${bz(b)}，為相`, 2);
  else if (ctl(me, e)) add("剋", `月建${bz(m)}剋${bz(b)}，受月令壓制`, -2);
  else if (gen(e, me)) add("衰", `${bz(b)}生月建${bz(m)}，氣被洩，為休`, -1);
  else add("衰", `${bz(b)}剋月建${bz(m)}，耗力，為囚`, -1);
  // 日辰
  cur = "day";
  if (b === d) add("旺", `臨日辰${BR[d]}，當日最有力`, 3);
  else if (clash(d, b)) {
    if (o.moving) { if (strong) add("動", `動爻逢日辰${BR[d]}沖，但旺相有氣，沖之不散`, 0); else add("沖", `休囚的動爻逢日辰${BR[d]}沖，可能被沖散（原書說這種情形其實少見）`, -1); }
    else if (strong) { add("動", `旺相靜爻逢日辰${BR[d]}沖，為暗動：表面沒動靜，私下已被引動`, 1); dark = true; }
    else add("沖", `休囚逢日辰${BR[d]}沖，為日破`, -3);
  } else if (comb(d, b)) {
    held = true;
    if (o.moving) add("合", `動爻被日辰${BR[d]}合住（合絆），事情暫時卡住，待沖開`, -1);
    else add("合", `日辰${BR[d]}合${BR[b]}，合起得助${ctl(de, e) ? "（合中帶剋，先合後有摩擦）" : ""}`, ctl(de, e) ? 1 : 2);
  } else if (de === e) add("旺", `日辰${bz(d)}同五行比扶`, 2);
  else if (gen(de, e)) add("生", `日辰${bz(d)}生${bz(b)}`, 2);
  else if (ctl(de, e)) add("剋", `日辰${bz(d)}剋${bz(b)}`, -2);
  // 入墓（日墓）
  if (d === MU[e] && b !== d && de !== e) {
    tomb = true;
    if (strong) add("墓", `${EL[e]}墓在${BR[d]}，入日墓：旺相不算凶，但有被收住、施展不開之象`, 0);
    else add("墓", `休囚又入日墓（${EL[e]}墓在${BR[d]}）：受困難伸，要等${BR[(d + 6) % 12]}日月沖開墓庫`, -1);
  }
  // 旬空
  cur = "";
  const isVoid = gz.void.includes(b);
  if (isVoid) {
    if (o.moving || dark || strong) add("空", `落旬空，但旺相或發動，不算真空：出旬或逢${BR[b]}、${BR[(b + 6) % 12]}日即可用`, -1);
    else add("空", "落旬空又休囚，為真空，有名無實", -3);
  }
  // 伏神
  if (o.fly != null) {
    const f = o.fly, fe = BR_EL[f];
    add("衰", `用神不上卦，伏在${POS[o.pos - 1]}爻${bz(f)}之下，事情還沒浮上檯面`, -1);
    if (gen(fe, e)) add("生", `飛神${bz(f)}生伏神，有機會被引出`, 1);
    else if (ctl(fe, e)) add("剋", `飛神${bz(f)}剋伏神，被壓住難出`, -2);
  }
  // 其他動爻、暗動爻的作用（先看它自身有沒有力）
  const eff = [];
  c.lines.forEach((M) => {
    if (!(M.moving || M.dark) || (M.pos === o.pos && o.fly == null)) return;
    const x = M.br, xe = BR_EL[x], who = `${POS[M.pos - 1]}爻${M.rel}${bz(x)}${M.moving ? "發動" : "暗動"}`;
    let f = null;
    if (clash(x, b)) f = { k: "沖", txt: `${who}來沖`, v: -2 };
    else if (comb(x, b)) f = { k: "合", txt: `${who}來合${ctl(xe, e) ? "（合中帶剋，先合後有摩擦）" : ""}`, v: 1 };
    else if (gen(xe, e)) f = { k: "生", txt: `${who}來生`, v: 2 };
    else if (ctl(xe, e)) f = { k: "剋", txt: `${who}來剋`, v: -2 };
    else if (xe === e) f = { k: "旺", txt: `${who}，同五行相扶`, v: 1 };
    if (f) { f.M = M; f.who = who; f.src = "動變生剋沖合章"; eff.push(f); }
  });
  eff.filter((f) => f.k === "剋").forEach((f) => {      // 貪生忘剋：忌神、元神同動，連續相生
    const via = eff.find((g) => g.k === "生" && gen(BR_EL[f.M.br], BR_EL[g.M.br]));
    if (via) { f.k = "生"; f.v = 1; f.bridge = true; f.src = "用神元神忌神仇神章";
      f.txt = `${f.who}本來剋這一爻，但${via.who}，忌神轉去生元神、元神再生此爻（貪生忘剋，連續相生）`; }
  });
  eff.forEach((f) => {
    if (f.M.pow.length && !f.bridge) { f.v = Math.sign(f.v); f.txt += `；但它自身${f.M.pow.join("、")}，力量有限`; }
    cur = "line-" + f.M.pos; add(f.k, f.txt, f.v, f.src);
  });
  cur = "";
  // 三合局
  c.ju.forEach((j) => {
    const nm = j.b.map((x) => BR[x]).join("");
    if (j.b.includes(b) && o.moving) add("合", `此爻參與${nm}三合${j.n}局，結黨成勢`, 1);
    else if (gen(j.e, e)) add("生", `卦中${nm}三合成${j.n}局來生，力量大於單爻`, 2);
    else if (ctl(j.e, e)) add("剋", `卦中${nm}三合成${j.n}局來剋，力量大於單爻`, -3);
    else if (j.e === e) add("旺", `卦中${nm}三合成${j.n}局，同氣相助`, 1);
  });
  // 自身動變
  cur = "chg";
  if (o.moving && o.chg) {
    const v = o.chg.br, ve = BR_EL[v];
    if (v === b) add("衰", "化出同支，為伏吟，反覆拖延", -1);
    else if (ve === e && ADV[b] === v) add("旺", `化進神（${BR[b]}→${BR[v]}），越走越有力`, 1);
    else if (ve === e && ADV[v] === b) add("衰", `化退神（${BR[b]}→${BR[v]}），後繼無力`, -1);
    else if (clash(v, b)) add("沖", `化出${BR[v]}回頭沖，事有反覆`, -2);
    else if (gen(ve, e)) add("生", `化出${bz(v)}回頭生，動了之後有後援`, 2);
    else if (ctl(ve, e)) add("剋", `化出${bz(v)}回頭剋，動了反而受傷`, -3);
    else if (comb(v, b)) add("合", `化出${BR[v]}相合，動而逢合，有牽絆但能談攏`, 1);
    else if (gen(e, ve)) add("衰", `化出${bz(v)}，氣往外洩`, -1);
    if (v === MU[e] && ve !== e) { tomb = true; add("墓", `化入墓（${EL[e]}墓在${BR[v]}）：動了之後反被收住`, strong ? 0 : -1); }
    if (gz.void.includes(v)) add("空", "變爻落空，變化後的結果暫時落空，待出旬", -1);
    if (clash(m, v)) add("沖", "變爻逢月破，變化後支撐不足", -1);
  }
  return { score: s, items, dark, held, tomb, isVoid, broken: clash(m, b), b };
}

/* 白話：每條規則的 [比對, 這一卦的白話說法, 名詞解釋] */
const WORDS = [
  [/臨月建/, "正當令，是這個月最有力的角色", "臨月建：這一爻的地支和月份相同，等於主場作戰。"],
  [/為月破/, "在起卦這個月被沖破，眼前不實在、使不上力", "月破：地支和月份正好相對。像樹長在不對的季節，當月使不上力，要等出了這個月，或日後被填實、被合住。"],
  [/與月建.相合/, "得到這個月份的扶持", "月合：地支和月份相合，得月令拉抬。"],
  [/同五行，為旺/, "在這個月份氣勢正旺", "旺：五行和月份相同，氣勢最盛。"],
  [/，為相/, "得這個月份滋養，底氣足", "相：被月份所生，力量僅次於旺。"],
  [/受月令壓制/, "被這個月份壓著，先天就吃虧", "月剋：被月份所剋，整個月都受制。"],
  [/，為休/, "力氣往月份那邊洩掉，偏弱", "休：自己去生月份，氣被洩掉。"],
  [/，為囚/, "和月份相抗，力氣耗掉不少，偏弱", "囚：自己去剋月份，剋不動反而耗力。"],
  [/臨日辰/, "起卦當天正好輪到它當值，眼下很有力", "臨日：地支和起卦日相同，當天最有力。"],
  [/沖之不散/, "雖被起卦當天沖到，但本身夠旺，沖不散", "動散：動爻被日辰沖。原書說旺相有氣的沖不散。"],
  [/可能被沖散/, "本來就弱，又被起卦當天沖到，力量可能散掉", "動散：動爻被日辰沖。休囚的才可能散，原書也說這種情形少見。"],
  [/為暗動/, "表面沒動靜，其實已被起卦當天引動，私下正在進行", "暗動：旺相的靜爻被日辰沖，不動而動。"],
  [/為日破/, "本來就弱，又被起卦當天沖破，站不住", "日破：休囚的靜爻被日辰沖，等於被打散。"],
  [/合絆/, "想動卻被起卦當天絆住，暫時卡著，要等沖開", "合絆：動爻被日辰合住，動不了，逢沖才解。"],
  [/合起得助/, "被起卦當天拉了一把，站得起來", "合起：靜爻被日辰相合，等於被扶起來。"],
  [/同五行比扶/, "在起卦當天有同類幫襯", "比扶：日辰和它五行相同，互相幫襯。"],
  [/^日辰..生/, "在起卦當天得到滋養", "日生：被日辰所生。日辰的作用是眼前、立即的。"],
  [/^日辰..剋/, "在起卦當天受到壓制", "日剋：被日辰所剋。"],
  [/入日墓：旺相/, "被起卦當天收住，有點施展不開", "入墓：五行各有墓庫，入墓像被收進倉庫。旺相的不算凶。"],
  [/休囚又入日墓/, "又弱又被關住，要等墓庫被沖開", "入墓：休囚又入墓，像被關起來，要等沖開墓庫的日月。"],
  [/不算真空/, "目前還沒到位，但不是真的沒有，過幾天出了空就落實", "旬空：這十天裡輪空的地支。旺相或發動的只是暫時不在，出旬就回來。"],
  [/為真空/, "落空又無力，有名無實", "真空：旬空又休囚，等於沒有。"],
  [/用神不上卦/, "還沒浮上檯面，藏在別的事情底下", "伏神：本卦沒有這個六親，到本宮首卦借來，藏在同一爻位之下。"],
  [/飛神..生伏神/, "上面那一爻肯帶它，有機會浮出來", "飛生伏：壓在上面的飛神去生伏神，伏神容易被引出。"],
  [/飛神..剋伏神/, "被上面那一爻壓著，出不來", "飛剋伏：飛神剋伏神，伏神難出。"],
  [/三合成.局來生/, "卦裡有三股力量結成一局，合力幫它", "三合局：三個地支結黨成局，力量遠大於單爻。"],
  [/三合成.局來剋/, "卦裡有三股力量結成一局，合力傷它", "三合局：三個地支結黨成局，力量遠大於單爻。"],
  [/三合/, "和別的爻結成一局，聲勢壯大", "三合局：三個地支結黨成局，力量遠大於單爻。"],
  [/為伏吟/, "動了卻原地打轉，拖著沒進展", "伏吟：動了，變出來的地支卻一樣，等於沒動，主拖延憂悶。"],
  [/化進神/, "一動就往前進，越走越有力", "進神：變出同五行的下一位地支，像往前走一步。"],
  [/化退神/, "一動反而往後退，後勁不足", "退神：變出同五行的前一位地支，像往後退一步。"],
  [/回頭沖/, "一動就被反彈回來，事情反反覆覆", "回頭沖：變出的地支回頭沖自己，又叫反吟。"],
  [/回頭生/, "動了之後背後有後援", "回頭生：變出的地支回頭生自己，越動越有力。"],
  [/回頭剋/, "動了反而傷到自己", "回頭剋：變出的地支回頭剋自己，原書視為大忌。"],
  [/動而逢合/, "動了之後被牽住，不過談得攏", "化合：變出的地支和自己相合，動而又合。"],
  [/氣往外洩/, "動了之後力氣往外流", "化洩：自己去生變爻，氣被帶走。"],
  [/化入墓/, "動了之後反被收住", "化墓：變出的地支正是自己的墓庫。"],
  [/變爻落空/, "變化之後的結果暫時落空", "化空：變爻落在旬空，結果要等出旬。"],
  [/變爻逢月破/, "變化之後撐不住", "化破：變爻被月建沖破。"]
];
const ACT = { 沖: "動起來衝撞@", 合: "動起來拉住@、與@相合", 生: "動起來幫@", 剋: "動起來傷@", 旺: "和@同一國，動起來互相幫襯" };
/* 把一爻的條目接成一段白話。每句帶 key，畫面用它對到圓盤上的線 */
function narrate(c, cat, e, subj, pron) {
  pron = pron || "它";
  const out = []; let prev = 0, first = true;
  e.items.forEach((it) => {
    let frag = null, own = false;
    const m = /^line-(\d)$/.exec(it.from || "");
    if (m) {
      const M = c.lines[+m[1] - 1], role = cat.roles[M.rel], nm = role && role !== "忌神" ? `「${role}」（${POS[M.pos - 1]}爻${M.rel}）` : `${POS[M.pos - 1]}爻${M.rel}`;
      own = true;
      if (/貪生忘剋/.test(it.txt)) { frag = `${nm}本來要傷${pron}，卻先去幫了中間那一爻，結果繞一圈反而幫到${pron}`; it.gloss = "貪生忘剋：忌神、元神同時發動，忌神先去生元神，元神再生用神，剋就化掉了。"; }
      else { frag = `${nm}${M.moving ? "" : "暗中"}${(ACT[it.k] || "動起來作用在@身上").replace(/@/g, pron)}`; if (/力量有限/.test(it.txt)) frag += "，不過那股力量自己也不穩，影響有限"; it.gloss = "動爻生剋：卦裡只有動的爻（含暗動）才能去生、剋、沖、合別的爻。"; }
    } else {
      const w = WORDS.find((x) => x[0].test(it.txt));
      if (w) { frag = w[1]; it.gloss = w[2]; if (/合中帶剋/.test(it.txt)) frag += "，只是扶持裡帶著摩擦"; }
    }
    if (!frag) return;
    const pol = Math.sign(it.v), conn = first ? "" : pol === 0 ? "另外，" : prev !== 0 && pol !== prev ? "不過，" : pol < 0 ? "而且，" : "再加上，";
    out.push({ t: conn + (own ? "" : first ? subj : pron) + frag.replace(/它/g, pron) + "。", key: it.from || "" });
    if (pol !== 0) prev = pol; first = false;
  });
  const pos = e.items.some((i) => i.v > 0), neg = e.items.some((i) => i.v < 0);
  out.push({ t: !e.items.length ? `${subj}沒有受到日月和動爻的明顯作用，平平穩穩。` : pos && neg ? (e.score >= 1 ? `合起來看，幫${pron}的力量大過傷${pron}的。` : e.score <= -1 ? `合起來看，傷${pron}的力量還是比較大。` : "合起來看，兩邊拉扯，還分不出高下。") : pos ? "合起來看，沒有明顯的阻力。" : neg ? "合起來看，沒有力量來救，處境吃力。" : "合起來看，沒有大起大落。", key: "" });
  return out;
}

const CATS = {
  career: { label: "工作・求職・調動", main: "官鬼", roles: { 官鬼: "職位", 父母: "聘書文書", 妻財: "薪水", 兄弟: "競爭者", 應: "對方單位" } },
  biz: { label: "事業財運", main: "妻財", roles: { 妻財: "獲利", 子孫: "財源", 兄弟: "劫財", 應: "公司／夥伴" } },
  invest: { label: "投資求財", main: "妻財", roles: { 妻財: "獲利", 子孫: "財源", 兄弟: "劫財" } },
  exam: { label: "學業考試", main: "官鬼", roles: { 官鬼: "功名", 父母: "成績試卷", 兄弟: "競爭者" } },
  loveM: { label: "感情（男問）", main: "妻財", roles: { 妻財: "女方", 兄弟: "情敵", 應: "對方" } },
  loveF: { label: "感情（女問）", main: "官鬼", roles: { 官鬼: "男方", 應: "對方" } },
  health: { label: "健康（自問）", main: "世", roles: { 官鬼: "病症", 子孫: "醫藥" } },
  elder: { label: "長輩・文書・房屋車輛", main: "父母", roles: { 父母: "長輩／文書", 妻財: "忌神" } },
  kids: { label: "子女・晚輩・寵物", main: "子孫", roles: { 子孫: "子女／晚輩", 父母: "忌神" } },
  peer: { label: "兄弟姊妹・朋友", main: "兄弟", roles: { 兄弟: "平輩", 官鬼: "忌神" } },
  lost: { label: "失物・尋物", main: "妻財", roles: { 妻財: "失物", 兄弟: "拿走的人" } },
  suit: { label: "官司・爭訟", main: "世", roles: { 應: "對方", 官鬼: "官方／是非" } },
  other: { label: "外人・對方的事（看應爻）", main: "應", roles: { 應: "對方" } },
  general: { label: "其他・一般", main: "世", roles: { 應: "對方／所問之事" } }
};

/* opt.main：手動指定用神（"世"、"應" 或六親名）；opt.pos：用神兩現時指定取哪一爻（1 到 6） */
function analyze(c, catKey, opt) {
  opt = opt || {};
  const cat = CATS[catKey] || CATS.general, main = opt.main || cat.main, L = c.lines, S = L.find((l) => l.shi), Y = L.find((l) => l.ying);
  const ev = (l) => evalBranch(c, l.br, { moving: l.moving, chg: l.chg, pos: l.pos });
  const eS = ev(S); let U = S, eU = eS, uFu = false, cands = [];
  const special = main === "世" || main === "應";
  if (main === "應") { U = Y; eU = ev(Y); }
  else if (main !== "世") {
    cands = L.filter((l) => l.rel === main).map((l) => ({ l, e: ev(l) }));
    const rank = (x) => (x.l.moving ? 4 : 0) + (x.e.isVoid ? 0 : 2) + (x.e.broken ? 0 : 2) + (monthStrong(c.gz, x.l.br) ? 1 : 0) + (x.l.shi ? 1.5 : 0) + (x.l.ying ? 0.5 : 0);
    if (cands.length) {
      cands.sort((a, b) => rank(b) - rank(a));
      const pick = cands.find((x) => x.l.pos === opt.pos) || cands[0]; U = pick.l; eU = pick.e;
    } else {
      const host = L.find((l) => l.fu && l.fu.rel === main); U = host; uFu = true;
      eU = evalBranch(c, host.fu.br, { moving: false, pos: host.pos, fly: host.br });
    }
  }
  const role = main === cat.main ? cat.roles[main] : null;
  const uName = main === "世" ? "世爻" : main === "應" ? "應爻" : `用神${main}`;
  const ub = uFu ? U.fu.br : U.br, ue = BR_EL[ub], se = BR_EL[S.br];
  let rel = null;
  if (U !== S || uFu) {
    if (comb(ub, S.br)) rel = { k: "合", txt: `${uName}${bz(ub)}與世爻${bz(S.br)}相合，彼此有意、容易接上`, v: 2 };
    else if (clash(ub, S.br)) rel = { k: "沖", txt: `${uName}${bz(ub)}與世爻${bz(S.br)}相沖，雙方立場不對盤`, v: -2 };
    else if (gen(ue, se)) rel = { k: "生", txt: `${uName}${bz(ub)}生世爻${bz(S.br)}，所求之事主動向你靠攏`, v: 2 };
    else if (ctl(ue, se)) rel = (main === "妻財" || main === "官鬼") && catKey !== "loveM" && catKey !== "loveF"
      ? { k: "剋", txt: `${uName}${bz(ub)}剋世爻${bz(S.br)}，事來找你，得到的同時壓力也大`, v: 1 }
      : { k: "剋", txt: `${uName}${bz(ub)}剋世爻${bz(S.br)}，對方較強勢，自己受制`, v: -1 };
    else if (ctl(se, ue)) rel = { k: "剋", txt: `世爻${bz(S.br)}剋${uName}${bz(ub)}，${main === "妻財" ? "我去取財，求得到" : "你主導，但容易把機會壓掉"}`, v: main === "妻財" ? 1 : 0 };
    else if (gen(se, ue)) rel = { k: "衰", txt: `世爻${bz(S.br)}生${uName}${bz(ub)}，你付出多、較費力`, v: 0 };
    else rel = { k: "旺", txt: `${uName}與世爻同五行，條件相當`, v: 0 };
  } else if (!special) rel = { k: "旺", txt: `用神${main}持世，這件事握在自己手上`, v: 2 };
  if (rel) rel.src = "世應章";
  // 卦體提示
  const notes = [];
  const six = (br, f) => [0, 1, 2].every((i) => f(br[i], br[i + 3]));
  const c0 = six(c.h.brs, clash), h0 = six(c.h.brs, comb), c1 = c.ch && six(c.ch.brs, clash), h1 = c.ch && six(c.ch.brs, comb);
  if (c0) notes.push([c1 ? "本卦、變卦皆六沖，事情難聚、變動劇烈。" : h1 ? "六沖卦化六合卦：先散後聚，起頭不順、後來談得攏。" : "本卦為六沖卦，事情起伏快，長久的事易散，急事反而速決。", "六沖章"]);
  else if (h0) notes.push([c1 ? "六合卦化六沖卦：先合後散，起初順利，後續要防變卦。" : "本卦為六合卦，事情有黏著力，容易成、但進展偏慢。", "六合章"]);
  else if (c1) notes.push(["變卦為六沖卦，結局帶有散、變的味道。", "六沖章"]);
  else if (h1) notes.push(["變卦為六合卦，結局往「合」的方向收。", "六合章"]);
  c.fanfu.forEach((t) => notes.push([t, "反伏章"]));
  c.ju.forEach((j) => notes.push([`${j.b.map((x) => BR[x]).join("")}三合成${j.n}局：多爻結黨，以這一局對用神的生剋為重。`, "三合章"]));
  if (c.h.pal.type === "遊魂") notes.push(["遊魂卦：心思不定、想往外走，人或事都帶漂泊感。", "歸魂遊魂章"]);
  if (c.h.pal.type === "歸魂") notes.push(["歸魂卦：有回歸、守成的味道，事情傾向回到原點或熟悉的地方。", "歸魂遊魂章"]);
  if (!c.ch) notes.push(["六爻安靜無動爻：事情目前沒有明顯變化，以日月對用神的作用為主。", ""]);
  if (catKey === "health") {
    if (L.some((l) => l.rel === "官鬼" && (l.moving || l.dark))) notes.push(["官鬼發動：傳統象義是病症或壓力正活躍。這是卦象的讀法，不是醫療判斷，身體有狀況請就醫。", ""]);
    if (L.some((l) => l.rel === "子孫" && (l.moving || l.dark))) notes.push(["子孫發動：傳統象義是醫藥、調養得力，能制官鬼。同樣只是象義，不代表療效。", ""]);
  }
  if (Y && Y !== U && Y !== S) {
    const ye = BR_EL[Y.br];
    if (comb(Y.br, S.br)) notes.push([`應爻${bz(Y.br)}合世爻：對方對你有好感、願意配合。`, "世應章"]);
    else if (clash(Y.br, S.br)) notes.push([`應爻${bz(Y.br)}沖世爻：與對方立場相左。`, "世應章"]);
    else if (gen(ye, se)) notes.push([`應爻${bz(Y.br)}生世爻：對方的態度對你有利。`, "世應章"]);
    else if (ctl(ye, se)) notes.push([`應爻${bz(Y.br)}剋世爻：對方條件較硬，你比較被動。`, "世應章"]);
  }
  // 綜合（程式自訂，非古法分數）
  const all = eU.items.concat(rel ? [rel] : []);
  const pos = all.some((i) => i.v > 0 && "生合旺動".includes(i.k)), neg = all.some((i) => i.v < 0 && "沖剋空墓".includes(i.k));
  const sep = U !== S || uFu;
  const total = eU.score + (rel ? rel.v : 0) + (sep ? Math.trunc(eS.score / 2) : 0);
  let label, tone;
  if (pos && neg) { label = total >= 1 ? "可化解" : "有風險，尚有轉機"; tone = "mix"; }
  else if (pos) { label = "可達成"; tone = "good"; }
  else if (neg) { label = "有風險"; tone = "bad"; }
  else { label = "持平，看後續變化"; tone = ""; }
  if (tone === "good" && total <= 0) { label = "有機會，但力道不足"; tone = "mix"; }
  const top = (sign) => all.filter((i) => sign * i.v > 0).sort((a, b) => Math.abs(b.v) - Math.abs(a.v))[0];
  const p = top(1), n = top(-1), subj = uName + (role ? `（${role}）` : "");
  let text = subj;
  if (p && n) text += `一方面「${n.txt}」，另一方面「${p.txt}」。阻力是真的，但有解套的力量，${total >= 1 ? "把握住助力那一端，事情做得成。" : "成敗看助力能否及時到位。"}`;
  else if (p) text += `「${p.txt}」，沒有明顯的沖剋，方向順。`;
  else if (n) text += `「${n.txt}」，又缺生扶，硬推容易落空，宜保守或另尋時機。`;
  else text += "沒有明顯的生扶或沖剋，事情平平，暫時看不出大起大落。";
  if (sep) { if (eS.score <= -3) text += "世爻偏弱，自己的條件、體力或意志是關鍵變數。"; else if (eS.score >= 3) text += "世爻有力，自己撐得住。"; }
  // 應期
  const timing = [], o6 = BR[(ub + 6) % 12], hb = BR[(13 - ub) % 12], self = BR[ub];
  if (eU.broken) timing.push(`用神月破：過了${BR[c.gz.mb]}月，或逢${self}（填實）、${hb}（合補）的日月，較有進展。`);
  if (eU.isVoid) timing.push(`用神旬空：出旬之後，或逢${self}日填實、${o6}日沖實。`);
  if (eU.tomb) timing.push(`用神入墓：等${BR[(MU[ue] + 6) % 12]}日月沖開墓庫。`);
  if (eU.held || eU.items.some((i) => i.k === "合" && /合絆|化出/.test(i.txt))) timing.push(`逢合待沖：${o6}日或${o6}月沖開後見分曉。`);
  if (!timing.length) timing.push(U.moving && !uFu ? `用神發動：留意${self}（值）或${hb}（合）的日月。` : `用神安靜：留意${self}（值）或${o6}（沖）的日月。`);
  // 定用神說明
  let why = main === "世" ? `問${cat.label}，以世爻為用神，直接看自己的狀態。` : main === "應" ? "看對方或外人的事，以應爻為用神，世爻代表自己。" : `${opt.main ? "手動指定" : `問${cat.label}，`}取${main}為用神${role ? `（代表${role}）` : ""}，世爻代表自己。`;
  if (uFu) why += `本卦沒有${main}，到本宮首卦借伏神來看。`;
  const dl = (a) => (a.length ? a.map((l) => `${POS[l.pos - 1]}爻${l.rel}${bz(l.br)}${l.moving ? "（發動）" : l.dark ? "（暗動）" : "（安靜）"}`).join("、") : "不上卦");
  const pick = { why, yuan: dl(L.filter((l) => gen(BR_EL[l.br], ue))), ji: dl(L.filter((l) => ctl(BR_EL[l.br], ue))),
    cands: cands.map((x) => ({ pos: x.l.pos, txt: `${POS[x.l.pos - 1]}爻${bz(x.l.br)}${x.l.moving ? "・發動" : ""}${x.e.isVoid ? "・空" : ""}${x.e.broken ? "・月破" : ""}${x.l.shi ? "・持世" : ""}` })), chosen: uFu ? 0 : U.pos };
  const both = all.concat(sep ? eS.items.map((i) => Object.assign({}, i, { txt: "自己：" + i.txt })) : []);
  const pt = (f) => both.filter(f).sort((a, b) => Math.abs(b.v) - Math.abs(a.v)).slice(0, 2).map((i) => i.txt);
  const tri = { help: pt((i) => i.v > 0), press: pt((i) => i.v < 0 && "剋衰".includes(i.k)), watch: pt((i) => i.v < 0 && "沖空合墓".includes(i.k)) };
  const image = [`方位：用神${BR[ub]}屬${DIR[ub]}方；在${U.pos > 3 ? "外卦，事在外地、遠處或對外" : "內卦，事在本地、近處或內部"}。`,
    `用神臨${U.beast}：${BEAST_MEAN[U.beast]}。世爻臨${S.beast}：${BEAST_MEAN[S.beast]}。`];
  const blocks = [{ title: subj, where: uFu ? `伏於${POS[U.pos - 1]}爻・${bz(ub)}` : `${POS[U.pos - 1]}爻・${bz(ub)}${U.moving ? "・發動" : ""}`, e: eU }];
  if (sep) blocks.push({ title: "世爻（自己）", where: `${POS[S.pos - 1]}爻・${S.rel}${bz(S.br)}${S.moving ? "・發動" : ""}`, e: eS });
  // 白話敘述：每一步一段，逐句帶 key
  const uSubj = main === "世" ? "你自己（世爻）" : main === "應" ? "對方（應爻）" : role ? `${role}（${main}爻）` : `${main}爻`;
  blocks[0].narr = narrate(c, cat, eU, uSubj, main === "世" ? "你" : "它");
  if (blocks[1]) blocks[1].narr = narrate(c, cat, eS, "你自己（世爻）", "你");
  const plainList = (a) => (a.length ? a.map((l) => `${POS[l.pos - 1]}爻的${l.rel}${l.moving ? "（正在動）" : l.dark ? "（暗中在動）" : "（沒有動）"}`).join("、") : "卦裡沒有");
  const story = {
    pick: [{ t: main === "世" ? `這一類問題直接看你自己，所以用世爻當主角，它在${POS[S.pos - 1]}爻。` : main === "應" ? `看的是對方的事，所以用應爻當主角，它在${POS[U.pos - 1]}爻；你自己是${POS[S.pos - 1]}爻的世爻。` : `${opt.main ? "你指定" : `你問的是「${cat.label}」，所以`}用「${main}」這一爻來代表這件事${role ? `，也就是${role}` : ""}。`, key: "" }]
      .concat(special ? [] : [{ t: uFu ? `卦裡六爻都沒有${main}，表示這件事還沒浮上檯面；它藏在${POS[U.pos - 1]}爻底下。你自己是${POS[S.pos - 1]}爻的世爻。` : U === S ? `它正好落在世爻上（${POS[U.pos - 1]}爻），代表這件事握在你自己手上。` : `它在${POS[U.pos - 1]}爻；你自己是${POS[S.pos - 1]}爻的世爻。`, key: "" }])
      .concat([{ t: `會幫主角的（元神）：${plainList(L.filter((l) => gen(BR_EL[l.br], ue)))}。會傷主角的（忌神）：${plainList(L.filter((l) => ctl(BR_EL[l.br], ue)))}。沒有動的爻只是站在那裡，動了才真的出手。`, key: "" }]),
    rel: (rel ? [{ t: `這件事和你之間：${rel.txt.split("，").slice(1).join("，") || rel.txt}。`, key: "pair-0" }] : []).concat(notes.map((n) => ({ t: n[0], key: /^應爻/.test(n[0]) ? "pair-1" : "" }))),
    time: [{ t: "時間怎麼推：看主角現在缺什麼，等到補上的那個日子或月份。", key: "" }].concat(timing.map((t) => ({ t, key: "" })),
      [{ t: `對照國曆：${[...new Set([ub, (ub + 6) % 12, (13 - ub) % 12, c.gz.mb])].map((b) => `${BR[b]}月約 ${b || 12} 月上旬起的一個月`).join("、")}；${BR[ub]}日則每十二天輪到一次。`, key: "" }]),
    img: image.map((t) => ({ t, key: "" })),
    sum: [{ t: text, key: "" }]
  };
  if (!story.rel.length) story.rel.push({ t: "你和這件事、和對方之間，沒有明顯的生剋沖合。", key: "" });
  return { cat, main, U, S, Y, uFu, uName, blocks, rel, notes, pick, tri, image, story, verdict: { label, tone, text }, timing, total };
}
function evalLine(c, l) { const e = evalBranch(c, l.br, { moving: l.moving, chg: l.chg, pos: l.pos }); e.narr = narrate(c, CATS.general, e, "這一爻"); return e; }

const api = { relate, STEMS, BR, EL, BR_EL, TN, TL, TEL, HN, POS, REL, CATS, BEAST_MEAN, bz, hexInfo, ganzhi, sunLon, buildChart, valsFromNumbers, analyze, evalLine, monthStrong };
if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Liuyao = api;
})(typeof window !== "undefined" ? window : globalThis);
