/* ================= Arduino 程式直譯器 Sketch interpreter =================
   A small C/C++ subset that runs the class sketches line by line in virtual time:
   globals, functions, if/else, for/while/do, int/long/float/bool/char, Servo objects,
   Serial, pinMode/digitalWrite/digitalRead/analogRead/analogWrite, pulseIn, delay, millis.
   Every statement yields its line so the page can light it up; time-consuming calls yield waits. */
const Interp = (function () {
'use strict';

class CErr extends Error { constructor(line, zh, en) { super(zh); this.line = line; this.zh = zh; this.en = en || zh; } }

const TYPES = new Set(['int', 'long', 'short', 'float', 'double', 'bool', 'boolean', 'byte', 'char', 'void', 'unsigned', 'signed', 'word', 'String', 'size_t',
  'uint8_t', 'int8_t', 'uint16_t', 'int16_t', 'uint32_t', 'int32_t', 'unsigned long', 'unsigned int']);
const CONSTS = { HIGH: 1, LOW: 0, INPUT: 0, OUTPUT: 1, INPUT_PULLUP: 2, true: 1, false: 0, LED_BUILTIN: 13,
  A0: 14, A1: 15, A2: 16, A3: 17, A4: 18, A5: 19, DEC: 10, HEX: 16, BIN: 2, OCT: 8, PI: Math.PI, NULL: 0 };

/* ---------- tokens ---------- */
function lex(src) {
  const T = []; let i = 0, line = 1; const n = src.length;
  const push = (k, v, extra) => T.push(Object.assign({ k, v, line }, extra));
  while (i < n) {
    const c = src[i];
    if (c === '\n') { line++; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r' || c === '　') { i++; continue; }
    if (c === '/' && src[i + 1] === '/') { while (i < n && src[i] !== '\n') i++; continue; }
    if (c === '/' && src[i + 1] === '*') { i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { if (src[i] === '\n') line++; i++; } i += 2; continue; }
    if (c === '#') { let j = i; while (j < n && src[j] !== '\n') j++; push('pp', src.slice(i, j)); i = j; continue; }
    if (/[0-9]/.test(c) || (c === '.' && /[0-9]/.test(src[i + 1]))) {
      let j = i, fl = false;
      if (c === '0' && /[xX]/.test(src[i + 1])) { j += 2; while (/[0-9a-fA-F]/.test(src[j])) j++; push('num', parseInt(src.slice(i + 2, j), 16), { fl: false }); }
      else if (c === '0' && /[bB]/.test(src[i + 1])) { j += 2; while (/[01]/.test(src[j])) j++; push('num', parseInt(src.slice(i + 2, j), 2), { fl: false }); }
      else {
        while (/[0-9]/.test(src[j])) j++;
        if (src[j] === '.') { fl = true; j++; while (/[0-9]/.test(src[j])) j++; }
        if (/[eE]/.test(src[j]) && /[-+0-9]/.test(src[j + 1])) { fl = true; j += 2; while (/[0-9]/.test(src[j])) j++; }
        push('num', parseFloat(src.slice(i, j)), { fl });
      }
      while (/[uUlLfF]/.test(src[j] || '')) { if (/[fF]/.test(src[j])) T[T.length - 1].fl = true; j++; }
      i = j; continue;
    }
    if (/[A-Za-z_]/.test(c)) { let j = i; while (j < n && /[A-Za-z0-9_]/.test(src[j])) j++; push('id', src.slice(i, j)); i = j; continue; }
    if (c === '"') {
      let j = i + 1, s = '';
      while (j < n && src[j] !== '"') {
        if (src[j] === '\n') throw new CErr(line, '字串少了結尾的雙引號 "', 'Missing closing quote "');
        if (src[j] === '\\') { const e = src[j + 1]; s += e === 'n' ? '\n' : e === 't' ? '\t' : e === 'r' ? '' : e; j += 2; } else { s += src[j]; j++; }
      }
      if (j >= n) throw new CErr(line, '字串少了結尾的雙引號 "', 'Missing closing quote "');
      push('str', s); i = j + 1; continue;
    }
    if (c === "'") {
      let j = i + 1, ch = src[j];
      if (ch === '\\') { const e = src[j + 1]; ch = e === 'n' ? '\n' : e === 't' ? '\t' : e === '0' ? '\0' : e; j += 2; } else j++;
      if (src[j] !== "'") throw new CErr(line, "字元少了結尾的單引號 '", "Missing closing quote '");
      push('num', ch.charCodeAt(0), { fl: false, ch: true }); i = j + 1; continue;
    }
    if (c === '"' || c === '“' || c === '”' || c === '；' || c === '（' || c === '）' || c === '，') {
      throw new CErr(line, `出現全形符號「${c}」，請改用半形`, `Full-width “${c}”: use the half-width one`);
    }
    const three = src.substr(i, 3), two = src.substr(i, 2);
    if (['<<=', '>>='].includes(three)) { push('op', three); i += 3; continue; }
    if (['==', '!=', '<=', '>=', '&&', '||', '++', '--', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<', '>>', '::', '->'].includes(two)) { push('op', two); i += 2; continue; }
    if ('+-*/%<>=!&|^~?:;,.(){}[]'.includes(c)) { push('op', c); i++; continue; }
    throw new CErr(line, `看不懂的符號「${c}」`, `Unexpected character “${c}”`);
  }
  T.push({ k: 'eof', v: '', line });
  return T;
}

/* ---------- parser ---------- */
function parse(src) {
  const T = lex(src); let p = 0; const defines = {};
  const pk = (o = 0) => T[p + o];
  const is = (v, o = 0) => { const t = T[p + o]; return t.k !== 'str' && t.k !== 'num' && t.v === v; };
  const eat = v => { if (is(v)) return T[p++]; return null; };
  const need = (v, what) => {
    if (is(v)) return T[p++];
    const t = pk(), prev = T[p - 1] || t;
    const ln = v === ';' ? prev.line : t.line;
    const name = { ';': '分號 ;', ')': '右括號 )', '(': '左括號 (', '}': '右大括號 }', '{': '左大括號 {', ']': '右中括號 ]' }[v] || v;
    throw new CErr(ln, `少了${name}${what ? '（' + what + '）' : ''}`, `Expected “${v}”`);
  };
  const isTypeAt = o => {
    const t = pk(o); if (t.k !== 'id') return false;
    if (TYPES.has(t.v) || t.v === 'const' || t.v === 'static' || t.v === 'volatile') return true;
    return false;
  };
  // object declaration such as "Servo clhs;" — an unknown type name followed by a name
  const isObjDecl = () => pk().k === 'id' && !TYPES.has(pk().v) && pk(1).k === 'id' && (is(';', 2) || is(',', 2) || is('(', 2) && false) && /^[A-Z]/.test(pk().v);
  function readType() {
    let mods = [], base = null;
    while (pk().k === 'id' && ['const', 'static', 'volatile', 'unsigned', 'signed'].includes(pk().v)) mods.push(T[p++].v);
    if (pk().k === 'id' && TYPES.has(pk().v)) base = T[p++].v;
    if (base === 'long' && is('long')) p++;
    if (!base) base = mods.includes('unsigned') || mods.includes('signed') ? 'int' : 'int';
    const uns = mods.includes('unsigned') || /^uint/.test(base) || base === 'byte' || base === 'word' || base === 'size_t';
    let ty = 'i';
    if (base === 'float' || base === 'double') ty = 'f';
    else if (base === 'String') ty = 's';
    else if (base === 'void') ty = 'v';
    else if (base === 'char') ty = 'c';
    else if (base === 'bool' || base === 'boolean') ty = 'b';
    const bits = base === 'byte' || base === 'uint8_t' || base === 'int8_t' || base === 'char' ? 8 : base === 'short' || base === 'int16_t' || base === 'uint16_t' || base === 'word' ? 16 : 32;
    return { ty, uns, bits, name: (uns && !/^uint|byte|word|size_t/.test(base) ? 'unsigned ' : '') + base, cst: mods.includes('const') };
  }

  function program() {
    const body = [];
    while (pk().k !== 'eof') {
      const t = pk();
      if (t.k === 'pp') {
        p++;
        const m = /^#\s*define\s+([A-Za-z_]\w*)\s+(.+?)\s*$/.exec(t.v.replace(/\/\/.*$/, ''));
        if (m) { const sub = lex(m[2]); sub.pop(); defines[m[1]] = sub; }
        continue;
      }
      if (is(';')) { p++; continue; }
      if (isObjDecl()) {
        const cls = T[p++].v, line = t.line;
        do { const nm = need_id('物件名稱'); body.push({ k: 'obj', cls, name: nm, line }); } while (eat(','));
        need(';'); continue;
      }
      if (!isTypeAt(0)) {
        if (pk().k === 'id' && pk(1).k === 'id') throw new CErr(t.line, `不認得的型別「${t.v}」`, `Unknown type “${t.v}”`);
        throw new CErr(t.line, `這裡應該是宣告或函式，卻看到「${t.v}」（程式要寫在 setup() 或 loop() 的大括號裡）`, `Expected a declaration or function, found “${t.v}” (code goes inside setup() or loop())`);
      }
      const ty = readType();
      const nameTok = pk(); const name = need_id('名稱');
      if (is('(')) { body.push(funcDef(ty, name, nameTok.line)); continue; }
      p--; body.push(...declRest(ty, nameTok.line, true));
    }
    return body;
  }
  function need_id(what) {
    const t = pk();
    if (t.k !== 'id') throw new CErr(t.line, `這裡需要${what}，卻看到「${t.v || '結尾'}」`, `Expected a name, found “${t.v}”`);
    p++; return t.v;
  }
  function funcDef(ty, name, line) {
    need('(');
    const params = [];
    if (!is(')')) {
      if (is('void') && is(')', 1)) p++;
      else do { const pt = readType(); const pn = need_id('參數名稱'); params.push({ ty: pt, name: pn }); } while (eat(','));
    }
    need(')');
    if (eat(';')) return { k: 'proto', name, line };
    const b = block();
    return { k: 'func', ty, name, params, body: b, line, end: T[p - 1].line };
  }
  function declRest(ty, line, global) {
    const out = [];
    do {
      const ln = pk().line; const name = need_id('變數名稱');
      let size = null, init = null;
      if (eat('[')) { size = is(']') ? -1 : expr(); need(']'); }
      if (eat('=')) {
        if (size !== null) { need('{'); const items = []; if (!is('}')) do { items.push(assign()); } while (eat(',') && !is('}')); need('}'); init = { k: 'list', items, line: ln }; }
        else init = assign();
      }
      out.push({ k: 'decl', ty, name, size, init, line: ln, global });
    } while (eat(','));
    need(';', '宣告結尾');
    return out;
  }
  function block() {
    const open = need('{');
    const body = [];
    while (!is('}')) {
      if (pk().k === 'eof') throw new CErr(open.line, '這個 { 沒有對應的 }', 'This { is never closed');
      body.push(stmt());
    }
    const close = T[p++];
    return { k: 'block', body, line: open.line, end: close.line };
  }
  function stmt() {
    const t = pk();
    if (is('{')) return block();
    if (is(';')) { p++; return { k: 'nop', line: t.line }; }
    if (is('if')) {
      p++; need('('); const c = expr(); need(')');
      const th = stmt(); let el = null, elLine = null;
      if (is('else')) { elLine = pk().line; p++; el = stmt(); }
      return { k: 'if', c, th, el, elLine, line: t.line };
    }
    if (is('while')) { p++; need('('); const c = expr(); need(')'); return { k: 'while', c, body: stmt(), line: t.line }; }
    if (is('do')) { p++; const body = stmt(); const wl = pk().line; if (!eat('while')) throw new CErr(wl, 'do 後面要接 while', 'do needs a while'); need('('); const c = expr(); need(')'); need(';'); return { k: 'do', c, body, line: t.line, wline: wl }; }
    if (is('for')) {
      p++; need('(');
      let init = null;
      if (!is(';')) { if (isTypeAt(0)) { const ty = readType(); init = { k: 'decls', list: declRest(ty, t.line, false), line: t.line }; p--; } else init = { k: 'expr', e: expr(), line: t.line }; }
      need(';');
      const c = is(';') ? null : expr(); need(';');
      const step = is(')') ? null : expr(); need(')');
      return { k: 'for', init, c, step, body: stmt(), line: t.line };
    }
    if (is('return')) { p++; const e = is(';') ? null : expr(); need(';'); return { k: 'ret', e, line: t.line }; }
    if (is('break')) { p++; need(';'); return { k: 'brk', line: t.line }; }
    if (is('continue')) { p++; need(';'); return { k: 'cont', line: t.line }; }
    if (isTypeAt(0)) { const ty = readType(); const d = declRest(ty, t.line, false); return d.length === 1 ? d[0] : { k: 'decls', list: d, line: t.line }; }
    if (pk().k === 'id' && pk(1).k === 'id' && !TYPES.has(pk().v) && /^[A-Z]/.test(pk().v) && !CONSTS.hasOwnProperty(pk().v)) {
      throw new CErr(t.line, `不認得的型別「${t.v}」`, `Unknown type “${t.v}”`);
    }
    const e = expr();
    need(';', '每一行指令結尾要加分號');
    return { k: 'expr', e, line: t.line };
  }
  /* expressions */
  function expr() { let e = assign(); while (is(',')) { const line = pk().line; p++; e = { k: 'comma', a: e, b: assign(), line }; } return e; }
  function assign() {
    const l = cond();
    const t = pk();
    if (t.k === 'op' && ['=', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=', '<<=', '>>='].includes(t.v)) {
      p++;
      if (l.k !== 'var' && l.k !== 'idx') throw new CErr(t.line, '等號左邊要是變數', 'The left of = must be a variable');
      return { k: 'asg', op: t.v, l, r: assign(), line: t.line };
    }
    return l;
  }
  function cond() {
    const c = bin(0);
    if (is('?')) { const line = pk().line; p++; const a = assign(); need(':'); const b = assign(); return { k: 'tern', c, a, b, line }; }
    return c;
  }
  const PREC = [['||'], ['&&'], ['|'], ['^'], ['&'], ['==', '!='], ['<', '>', '<=', '>='], ['<<', '>>'], ['+', '-'], ['*', '/', '%']];
  function bin(lv) {
    if (lv >= PREC.length) return unary();
    let l = bin(lv + 1);
    while (pk().k === 'op' && PREC[lv].includes(pk().v)) {
      const t = T[p++];
      l = { k: 'bin', op: t.v, a: l, b: bin(lv + 1), line: t.line };
    }
    return l;
  }
  function unary() {
    const t = pk();
    if (t.k === 'op' && ['-', '+', '!', '~'].includes(t.v)) { p++; return { k: 'un', op: t.v, a: unary(), line: t.line }; }
    if (t.k === 'op' && (t.v === '++' || t.v === '--')) { p++; const a = unary(); return { k: 'inc', op: t.v, pre: true, a, line: t.line }; }
    if (is('(') && pk(1).k === 'id' && TYPES.has(pk(1).v) && (is(')', 2) || pk(2).k === 'id' && TYPES.has(pk(2).v))) {
      p++; const ty = readType(); need(')'); return { k: 'cast', ty, a: unary(), line: t.line };
    }
    return postfix();
  }
  function postfix() {
    let e = primary();
    for (;;) {
      const t = pk();
      if (is('(')) {
        p++; const args = [];
        if (!is(')')) do { args.push(assign()); } while (eat(','));
        need(')', '函式呼叫');
        e = { k: 'call', f: e, args, line: t.line };
      } else if (is('.') || is('->')) {
        p++; const m = need_id('成員名稱'); e = { k: 'mem', o: e, m, line: t.line };
      } else if (is('[')) {
        p++; const i = expr(); need(']'); e = { k: 'idx', a: e, i, line: t.line };
      } else if (is('++') || is('--')) {
        p++; e = { k: 'inc', op: t.v, pre: false, a: e, line: t.line };
      } else break;
    }
    return e;
  }
  function primary() {
    const t = pk();
    if (t.k === 'num') { p++; return { k: 'num', v: t.v, fl: t.fl, ch: t.ch, line: t.line }; }
    if (t.k === 'str') { p++; let s = t.v; while (pk().k === 'str') s += T[p++].v; return { k: 'str', v: s, line: t.line }; }
    if (t.k === 'id') {
      p++;
      if (defines[t.v]) { T.splice(p, 0, ...defines[t.v].map(x => Object.assign({}, x, { line: t.line }))); return primary(); }
      if (t.v === 'String' && is('(')) { p++; const a = is(')') ? { k: 'str', v: '', line: t.line } : assign(); need(')'); return { k: 'tostr', a, line: t.line }; }
      if (t.v === 'F' && is('(')) { p++; const a = assign(); need(')'); return a; }
      if (CONSTS.hasOwnProperty(t.v)) return { k: 'num', v: CONSTS[t.v], fl: t.v === 'PI', line: t.line, cname: t.v };
      return { k: 'var', name: t.v, line: t.line };
    }
    if (is('(')) { p++; const e = expr(); need(')'); return e; }
    if (t.k === 'eof') throw new CErr(t.line, '程式提早結束了，可能少了 }', 'The sketch ends too early: a } may be missing');
    throw new CErr(t.line, `看不懂「${t.v}」`, `Unexpected “${t.v}”`);
  }
  return program();
}

/* ---------- builtins ---------- */
const BUILTIN = new Set(['pinMode', 'digitalWrite', 'digitalRead', 'analogRead', 'analogWrite', 'delay', 'delayMicroseconds', 'millis', 'micros',
  'pulseIn', 'map', 'constrain', 'abs', 'min', 'max', 'random', 'randomSeed', 'sqrt', 'pow', 'sq', 'tone', 'noTone', 'floor', 'ceil', 'round', 'sin', 'cos', 'isnan']);
const NAME_FIX = { pinmode: 'pinMode', digitalwrite: 'digitalWrite', digitalread: 'digitalRead', Delay: 'delay', DigitalWrite: 'digitalWrite', PinMode: 'pinMode',
  analogwrite: 'analogWrite', analogread: 'analogRead', pulsein: 'pulseIn', PulseIn: 'pulseIn', serial: 'Serial', delaymicroseconds: 'delayMicroseconds', Println: 'println' };

function fmtFloat(v, d) { if (!isFinite(v)) return isNaN(v) ? 'nan' : v > 0 ? 'inf' : '-inf'; return v.toFixed(d); }
function toBase(v, b) { v = Math.trunc(v); if (v < 0) v = v >>> 0; return v.toString(b).toUpperCase(); }

/* ---------- compile: check names, collect functions ---------- */
function compile(src) {
  const ast = parse(src);
  const funcs = {}, globals = [], objs = {};
  for (const n of ast) {
    if (n.k === 'func') { if (funcs[n.name] && funcs[n.name].k === 'func') throw new CErr(n.line, `函式「${n.name}」重複定義了`, `Function “${n.name}” is defined twice`); funcs[n.name] = n; }
    else if (n.k === 'obj') { if (n.cls !== 'Servo') throw new CErr(n.line, `這個模擬器只認得 Servo 物件，不認得「${n.cls}」`, `Only Servo objects are simulated, not “${n.cls}”`); objs[n.name] = n; globals.push(n); }
    else if (n.k === 'decl') globals.push(n);
  }
  if (!funcs.setup) throw new CErr(1, '找不到 void setup()', 'void setup() is missing');
  if (!funcs.loop) throw new CErr(1, '找不到 void loop()', 'void loop() is missing');
  // static name check so typos show before running, like the compiler
  const scopes = [new Set(globals.map(g => g.name))];
  const known = nm => scopes.some(s => s.has(nm));
  function chkE(e) {
    if (!e) return;
    switch (e.k) {
      case 'var':
        if (!known(e.name)) {
          const fix = NAME_FIX[e.name];
          if (fix) throw new CErr(e.line, `「${e.name}」拼錯了，大小寫要寫成「${fix}」`, `“${e.name}” should be “${fix}” (capitals matter)`);
          if (funcs[e.name] || BUILTIN.has(e.name)) return;
          const up = Object.keys(CONSTS).find(c => c.toLowerCase() === e.name.toLowerCase());
          if (up) throw new CErr(e.line, `「${e.name}」要全部大寫：${up}`, `“${e.name}” must be written ${up}`);
          throw new CErr(e.line, `「${e.name}」沒有宣告（was not declared in this scope）`, `“${e.name}” was not declared in this scope`);
        }
        return;
      case 'call':
        if (e.f.k === 'var') {
          const nm = e.f.name;
          if (!funcs[nm] && !BUILTIN.has(nm) && !known(nm)) {
            const fix = NAME_FIX[nm] || [...BUILTIN].find(b => b.toLowerCase() === nm.toLowerCase());
            if (fix) throw new CErr(e.line, `「${nm}」拼錯了，大小寫要寫成「${fix}」`, `“${nm}” should be “${fix}” (capitals matter)`);
            throw new CErr(e.line, `「${nm}」沒有宣告（was not declared in this scope）`, `“${nm}” was not declared in this scope`);
          }
        } else if (e.f.k === 'mem') {
          const o = e.f.o;
          if (o.k === 'var' && o.name !== 'Serial' && !objs[o.name] && !known(o.name)) {
            if (o.name.toLowerCase() === 'serial') throw new CErr(e.line, `「${o.name}」的 S 要大寫：Serial`, `Write Serial with a capital S`);
            throw new CErr(e.line, `「${o.name}」沒有宣告`, `“${o.name}” was not declared`);
          }
          if (o.k === 'var' && o.name === 'Serial' && !['begin', 'print', 'println', 'write', 'available', 'read', 'flush', 'end', 'parseInt'].includes(e.f.m)) {
            const fix = ['print', 'println', 'begin'].find(m => m.toLowerCase() === e.f.m.toLowerCase());
            throw new CErr(e.line, fix ? `Serial.${e.f.m} 要寫成 Serial.${fix}` : `Serial 沒有「${e.f.m}」這個功能`, fix ? `Write Serial.${fix}` : `Serial has no “${e.f.m}”`);
          }
          if (o.k === 'var' && objs[o.name] && !['attach', 'write', 'read', 'detach', 'writeMicroseconds', 'attached'].includes(e.f.m)) throw new CErr(e.line, `Servo 沒有「${e.f.m}」這個功能`, `Servo has no “${e.f.m}”`);
        }
        e.args.forEach(chkE); if (e.f.k === 'call') chkE(e.f); return;
      case 'mem': chkE(e.o); return;
      case 'bin': chkE(e.a); chkE(e.b); return;
      case 'un': case 'inc': case 'cast': case 'tostr': chkE(e.a); return;
      case 'asg': chkE(e.l); chkE(e.r); return;
      case 'tern': chkE(e.c); chkE(e.a); chkE(e.b); return;
      case 'idx': chkE(e.a); chkE(e.i); return;
      case 'comma': chkE(e.a); chkE(e.b); return;
      case 'list': e.items.forEach(chkE); return;
    }
  }
  function chkS(s) {
    if (!s) return;
    switch (s.k) {
      case 'block': scopes.push(new Set()); s.body.forEach(chkS); scopes.pop(); return;
      case 'decl': chkE(s.init); if (s.size && s.size.k) chkE(s.size); scopes[scopes.length - 1].add(s.name); return;
      case 'decls': s.list.forEach(chkS); return;
      case 'expr': chkE(s.e); return;
      case 'if': chkE(s.c); chkS(s.th); chkS(s.el); return;
      case 'while': case 'do': chkE(s.c); chkS(s.body); return;
      case 'for': scopes.push(new Set()); chkS(s.init); chkE(s.c); chkE(s.step); chkS(s.body); scopes.pop(); return;
      case 'ret': chkE(s.e); return;
    }
  }
  for (const g of globals) if (g.k === 'decl') chkE(g.init);
  for (const f of Object.values(funcs)) { if (f.k !== 'func') continue; scopes.push(new Set(f.params.map(q => q.name))); chkS(f.body); scopes.pop(); }
  return { ast, funcs, globals, objs };
}

/* ---------- machine ---------- */
const BRK = { brk: 1 }, CONT = { cont: 1 };
class Ret { constructor(v) { this.v = v; } }
const STMT_US = 1.5;

function conv(ty, v) {
  if (ty.ty === 'f') return typeof v === 'string' ? parseFloat(v) || 0 : +v;
  if (ty.ty === 's') return typeof v === 'string' ? v : String(v);
  if (ty.ty === 'b') return v ? 1 : 0;
  if (typeof v === 'string') v = parseInt(v, 10) || 0;
  if (!isFinite(v)) v = 0;
  v = Math.trunc(v);
  if (ty.bits === 8) return ty.ty === 'c' && !ty.uns ? (v << 24 >> 24) : v & 255;
  if (ty.bits === 16) return ty.uns ? v & 0xffff : (v << 16 >> 16);
  return ty.uns ? v >>> 0 : v | 0;
}
const INT = { ty: 'i', bits: 32, uns: false }, FLT = { ty: 'f' };

class Machine {
  constructor(prog, hw) {
    this.prog = prog; this.hw = hw; this.t = 0; this.line = 0; this.steps = 0; this.loops = 0;
    this.waitUntil = 0; this.done = false; this.error = null;
    this.globals = new Map(); this.servos = {};
    this.callDepth = 0; this.where = 'init'; this.watch = new Map();
    this.gen = this.main();
  }
  /* variables: { ty, v } */
  lookup(env, name, line) {
    for (let e = env; e; e = e.up) if (e.vars.has(name)) return e.vars.get(name);
    if (this.globals.has(name)) return this.globals.get(name);
    throw new CErr(line, `「${name}」沒有宣告`, `“${name}” was not declared`);
  }
  *main() {
    for (const g of this.prog.globals) {
      if (g.k === 'obj') { this.servos[g.name] = { name: g.name, pin: -1, angle: 90, attached: false }; this.globals.set(g.name, { ty: { ty: 'o' }, v: this.servos[g.name] }); continue; }
      yield { line: g.line };
      yield* this.declare(null, g, this.globals);
    }
    this.where = 'setup';
    yield* this.callUser('setup', [], 0);
    this.where = 'loop';
    for (;;) {
      this.loops++;
      yield* this.callUser('loop', [], 0);
      yield { line: this.prog.funcs.loop.end, loopEnd: true };
    }
  }
  *declare(env, d, target) {
    const tgt = target || env.vars;
    if (d.size !== null) {
      let n = d.size === -1 ? (d.init ? d.init.items.length : 0) : (yield* this.ev(env, d.size));
      const arr = new Array(Math.max(0, n | 0)).fill(0);
      if (d.init) for (let i = 0; i < d.init.items.length && i < arr.length; i++) arr[i] = conv(d.ty, yield* this.ev(env, d.init.items[i]));
      tgt.set(d.name, { ty: d.ty, v: arr, arr: true });
      return;
    }
    let v = d.ty.ty === 's' ? '' : 0;
    if (d.init) v = yield* this.ev(env, d.init);
    tgt.set(d.name, { ty: d.ty, v: conv(d.ty, v) });
    this.watch.set(d.name, { v: tgt.get(d.name).v, ty: d.ty.ty, t: this.t });
  }
  *callUser(name, args, line) {
    const f = this.prog.funcs[name];
    if (this.callDepth > 60) throw new CErr(line, '函式一直呼叫自己，記憶體用完了', 'Too much recursion');
    const env = { vars: new Map(), up: null };
    f.params.forEach((q, i) => env.vars.set(q.name, { ty: q.ty, v: conv(q.ty, args[i] !== undefined ? args[i] : 0) }));
    this.callDepth++;
    try {
      const r = yield* this.ex(env, f.body);
      if (r instanceof Ret) return f.ty.ty === 'v' ? 0 : conv(f.ty, r.v);
      return 0;
    } finally { this.callDepth--; }
  }
  *ex(env, s) {
    switch (s.k) {
      case 'block': {
        const e2 = { vars: new Map(), up: env };
        for (const x of s.body) { const r = yield* this.ex(e2, x); if (r) return r; }
        return null;
      }
      case 'nop': return null;
      case 'decl': yield { line: s.line }; this.cost(); yield* this.declare(env, s); return null;
      case 'decls': yield { line: s.line }; for (const d of s.list) yield* this.declare(env, d); return null;
      case 'expr': yield { line: s.line }; this.cost(); yield* this.ev(env, s.e); return null;
      case 'if': {
        yield { line: s.line }; this.cost();
        const c = yield* this.ev(env, s.c);
        if (c) return yield* this.ex(env, s.th);
        if (s.el) { if (s.elLine && s.elLine !== s.line) yield { line: s.elLine }; return yield* this.ex(env, s.el); }
        return null;
      }
      case 'while':
        for (;;) {
          yield { line: s.line }; this.cost();
          if (!(yield* this.ev(env, s.c))) return null;
          const r = yield* this.ex(env, s.body);
          if (r === BRK) return null; if (r instanceof Ret) return r;
        }
      case 'do':
        for (;;) {
          const r = yield* this.ex(env, s.body);
          if (r === BRK) return null; if (r instanceof Ret) return r;
          yield { line: s.wline }; this.cost();
          if (!(yield* this.ev(env, s.c))) return null;
        }
      case 'for': {
        const e2 = { vars: new Map(), up: env };
        yield { line: s.line };
        if (s.init) { if (s.init.k === 'decls') for (const d of s.init.list) yield* this.declare(e2, d); else yield* this.ev(e2, s.init.e); }
        for (;;) {
          this.cost();
          if (s.c && !(yield* this.ev(e2, s.c))) return null;
          const r = yield* this.ex(e2, s.body);
          if (r === BRK) return null; if (r instanceof Ret) return r;
          yield { line: s.line };
          if (s.step) yield* this.ev(e2, s.step);
        }
      }
      case 'ret': yield { line: s.line }; return new Ret(s.e ? yield* this.ev(env, s.e) : 0);
      case 'brk': yield { line: s.line }; return BRK;
      case 'cont': yield { line: s.line }; return CONT;
    }
    return null;
  }
  cost() { this.t += STMT_US; this.steps++; }
  tyOf(env, e) {
    switch (e.k) {
      case 'num': return e.fl ? 'f' : 'i';
      case 'str': case 'tostr': return 's';
      case 'var': { try { const r = this.lookup(env, e.name, e.line); return r.ty.ty === 'f' ? 'f' : r.ty.ty === 's' ? 's' : r.ty.ty === 'c' ? 'c' : 'i'; } catch (x) { return 'i'; } }
      case 'idx': { const t = this.tyOf(env, e.a); return t; }
      case 'bin': { if (['==', '!=', '<', '>', '<=', '>=', '&&', '||'].includes(e.op)) return 'i'; const a = this.tyOf(env, e.a), b = this.tyOf(env, e.b); if (a === 's' || b === 's') return 's'; return a === 'f' || b === 'f' ? 'f' : 'i'; }
      case 'un': return e.op === '!' ? 'i' : this.tyOf(env, e.a);
      case 'cast': return e.ty.ty === 'f' ? 'f' : e.ty.ty === 'c' ? 'c' : 'i';
      case 'tern': { const a = this.tyOf(env, e.a), b = this.tyOf(env, e.b); return a === 'f' || b === 'f' ? 'f' : a; }
      case 'asg': return this.tyOf(env, e.l);
      case 'inc': return this.tyOf(env, e.a);
      case 'call': {
        if (e.f.k === 'var') {
          const f = this.prog.funcs[e.f.name];
          if (f && f.ty) return f.ty.ty === 'f' ? 'f' : f.ty.ty === 's' ? 's' : 'i';
          if (['sqrt', 'pow', 'sin', 'cos'].includes(e.f.name)) return 'f';
          if (['abs', 'min', 'max', 'constrain', 'sq', 'floor', 'ceil'].includes(e.f.name)) { return e.args.some(a => this.tyOf(env, a) === 'f') ? 'f' : 'i'; }
        }
        return 'i';
      }
      default: return 'i';
    }
  }
  ref(env, e) {
    if (e.k === 'var') { const r = this.lookup(env, e.name, e.line); if (r.ty.cst) throw new CErr(e.line, `「${e.name}」是 const，不能改`, `“${e.name}” is const`); return r; }
    throw new CErr(e.line, '這裡需要變數', 'A variable is needed here');
  }
  *setRef(env, e, val) {
    if (e.k === 'idx') {
      const r = this.lookup(env, e.a.name, e.line); const i = (yield* this.ev(env, e.i)) | 0;
      if (i < 0 || i >= r.v.length) throw new CErr(e.line, `陣列「${e.a.name}」的索引 ${i} 超出範圍`, `Index ${i} is outside “${e.a.name}”`);
      r.v[i] = conv(r.ty, val); return r.v[i];
    }
    const r = this.ref(env, e); r.v = conv(r.ty, val); this.watch.set(e.name, { v: r.v, ty: r.ty.ty, t: this.t }); return r.v;
  }
  *getRef(env, e) {
    if (e.k === 'idx') { const r = this.lookup(env, e.a.name, e.line); const i = (yield* this.ev(env, e.i)) | 0; if (i < 0 || i >= r.v.length) throw new CErr(e.line, `陣列「${e.a.name}」的索引 ${i} 超出範圍`, `Index ${i} is outside “${e.a.name}”`); return r.v[i]; }
    return this.ref(env, e).v;
  }
  arith(op, a, b, isF, line) {
    if (typeof a === 'string' || typeof b === 'string') {
      if (op === '+') return String(a) + String(b);
      if (op === '==') return a === b ? 1 : 0; if (op === '!=') return a !== b ? 1 : 0;
      throw new CErr(line, '文字不能這樣運算', 'Text cannot be used like this');
    }
    switch (op) {
      case '+': return isF ? a + b : (a + b) | 0;
      case '-': return isF ? a - b : (a - b) | 0;
      case '*': return isF ? a * b : Math.imul(a, b);
      case '/': if (isF) return a / b; if (b === 0) return -1; return Math.trunc(a / b) | 0;
      case '%': if (b === 0) return 0; return isF ? a % b : (a % b) | 0;
      case '<': return a < b ? 1 : 0; case '>': return a > b ? 1 : 0;
      case '<=': return a <= b ? 1 : 0; case '>=': return a >= b ? 1 : 0;
      case '==': return a == b ? 1 : 0; case '!=': return a != b ? 1 : 0;
      case '&': return a & b; case '|': return a | b; case '^': return a ^ b;
      case '<<': return a << b; case '>>': return a >> b;
    }
    return 0;
  }
  *ev(env, e) {
    switch (e.k) {
      case 'num': return e.v;
      case 'str': return e.v;
      case 'tostr': { const v = yield* this.ev(env, e.a); return this.tyOf(env, e.a) === 'f' ? fmtFloat(v, 2) : String(v); }
      case 'var': {
        if (this.servos[e.name]) return this.servos[e.name];
        const r = this.lookup(env, e.name, e.line); return r.v;
      }
      case 'idx': return yield* this.getRef(env, e);
      case 'comma': yield* this.ev(env, e.a); return yield* this.ev(env, e.b);
      case 'tern': return (yield* this.ev(env, e.c)) ? yield* this.ev(env, e.a) : yield* this.ev(env, e.b);
      case 'un': {
        const v = yield* this.ev(env, e.a);
        if (e.op === '-') return this.tyOf(env, e.a) === 'f' ? -v : (-v) | 0;
        if (e.op === '!') return v ? 0 : 1;
        if (e.op === '~') return ~v;
        return v;
      }
      case 'cast': return conv(e.ty, yield* this.ev(env, e.a));
      case 'bin': {
        if (e.op === '&&') return (yield* this.ev(env, e.a)) ? ((yield* this.ev(env, e.b)) ? 1 : 0) : 0;
        if (e.op === '||') return (yield* this.ev(env, e.a)) ? 1 : ((yield* this.ev(env, e.b)) ? 1 : 0);
        const a = yield* this.ev(env, e.a), b = yield* this.ev(env, e.b);
        const isF = this.tyOf(env, e.a) === 'f' || this.tyOf(env, e.b) === 'f';
        return this.arith(e.op, a, b, isF, e.line);
      }
      case 'asg': {
        const r = yield* this.ev(env, e.r);
        if (e.op === '=') return yield* this.setRef(env, e.l, r);
        const cur = yield* this.getRef(env, e.l);
        const isF = this.tyOf(env, e.l) === 'f' || this.tyOf(env, e.r) === 'f';
        return yield* this.setRef(env, e.l, this.arith(e.op.slice(0, -1), cur, r, isF, e.line));
      }
      case 'inc': {
        const cur = yield* this.getRef(env, e.a);
        const nv = yield* this.setRef(env, e.a, cur + (e.op === '++' ? 1 : -1));
        return e.pre ? nv : cur;
      }
      case 'mem': throw new CErr(e.line, `「${e.m}」要加括號呼叫`, `Call “${e.m}” with parentheses`);
      case 'call': return yield* this.call(env, e);
      case 'list': throw new CErr(e.line, '大括號清單只能用在陣列宣告', 'A { } list only works when declaring an array');
    }
    throw new CErr(e.line, '看不懂這個運算', 'Cannot evaluate this');
  }
  *args(env, e) { const out = []; for (const a of e.args) out.push(yield* this.ev(env, a)); return out; }
  need(e, n, name) { if (e.args.length < n) throw new CErr(e.line, `${name}() 少了參數，需要 ${n} 個`, `${name}() needs ${n} argument${n > 1 ? 's' : ''}`); }
  printText(env, e, nl) {
    return function* () {
      if (!e.args.length) return nl ? '\n' : '';
      const v = yield* this.ev(env, e.args[0]);
      const ty = this.tyOf(env, e.args[0]);
      let s;
      if (typeof v === 'string') s = v;
      else if (e.args.length > 1) { const b = yield* this.ev(env, e.args[1]); s = ty === 'f' ? fmtFloat(v, b) : b === 10 ? String(Math.trunc(v)) : toBase(v, b); }
      else if (ty === 'f') s = fmtFloat(v, 2);
      else if (ty === 'c') s = String.fromCharCode(v & 255);
      else s = String(v);
      return s + (nl ? '\r\n' : '');
    }.call(this);
  }
  *call(env, e) {
    const hw = this.hw;
    if (e.f.k === 'mem') {
      const o = e.f.o, m = e.f.m;
      if (o.k === 'var' && o.name === 'Serial') {
        if (m === 'begin') { const a = yield* this.args(env, e); hw.t = this.t; hw.serialBegin(a[0]); return 1; }
        if (m === 'print' || m === 'println' || m === 'write') {
          const s = yield* this.printText(env, e, m === 'println');
          hw.t = this.t; hw.serialWrite(s);
          this.t += hw.serialCost ? hw.serialCost(s) : 0;
          return s.length;
        }
        /* serial input: the page (or a test) can type to the board through hw.serialAvailable / serialRead / serialParseInt */
        if (m === 'available') { hw.t = this.t; return hw.serialAvailable ? hw.serialAvailable() : 0; }
        if (m === 'read') { hw.t = this.t; return hw.serialRead ? hw.serialRead() : -1; }
        if (m === 'parseInt') { hw.t = this.t; return hw.serialParseInt ? hw.serialParseInt() : 0; }
        return 0;
      }
      const sv = o.k === 'var' ? this.servos[o.name] : null;
      if (sv) {
        const a = yield* this.args(env, e);
        hw.t = this.t;
        if (m === 'attach') { sv.pin = a[0] | 0; sv.attached = true; hw.servoAttach(sv); return 1; }
        if (m === 'write') { let ang = a[0]; if (ang >= 544) { ang = (ang - 544) / (2400 - 544) * 180; } sv.angle = Math.max(0, Math.min(180, Math.trunc(ang))); hw.servoWrite(sv); return 0; }
        if (m === 'writeMicroseconds') { sv.angle = Math.max(0, Math.min(180, Math.round((a[0] - 544) / (2400 - 544) * 180))); hw.servoWrite(sv); return 0; }
        if (m === 'read') return sv.angle;
        if (m === 'detach') { sv.attached = false; hw.servoDetach(sv); return 0; }
        if (m === 'attached') return sv.attached ? 1 : 0;
      }
      throw new CErr(e.line, `不支援「${m}」`, `“${m}” is not supported`);
    }
    if (e.f.k !== 'var') throw new CErr(e.line, '這不是函式', 'Not a function');
    const nm = e.f.name;
    if (this.prog.funcs[nm]) {
      const f = this.prog.funcs[nm];
      if (f.k !== 'func') throw new CErr(e.line, `函式「${nm}」只有宣告沒有內容`, `Function “${nm}” has no body`);
      const a = yield* this.args(env, e);
      if (a.length !== f.params.length) throw new CErr(e.line, `${nm}() 需要 ${f.params.length} 個參數`, `${nm}() takes ${f.params.length} argument(s)`);
      return yield* this.callUser(nm, a, e.line);
    }
    const a = yield* this.args(env, e);
    hw.t = this.t;
    switch (nm) {
      case 'pinMode': this.need(e, 2, nm); hw.pinMode(a[0] | 0, a[1] | 0); return 0;
      case 'digitalWrite': this.need(e, 2, nm); hw.digitalWrite(a[0] | 0, a[1] ? 1 : 0); this.t += 1; return 0;
      case 'digitalRead': this.need(e, 1, nm); this.t += 3; return hw.digitalRead(a[0] | 0);
      case 'analogRead': this.need(e, 1, nm); this.t += 20; return hw.analogRead(a[0] | 0);
      case 'analogWrite': this.need(e, 2, nm); hw.analogWrite(a[0] | 0, Math.max(0, Math.min(255, a[1] | 0))); return 0;
      case 'delay': {
        this.need(e, 1, nm);
        const ms = Math.max(0, a[0]);
        yield { wait: ms * 1000, kind: 'delay' };
        return 0;
      }
      case 'delayMicroseconds': this.need(e, 1, nm); yield { wait: Math.max(0, a[0]), kind: 'us' }; return 0;
      case 'millis': return Math.floor(this.t / 1000) >>> 0;
      case 'micros': return Math.floor(this.t) >>> 0;
      case 'pulseIn': {
        this.need(e, 2, nm);
        const r = hw.pulseIn(a[0] | 0, a[1] ? 1 : 0, a.length > 2 ? a[2] : 1000000);
        if (r.wait > 0) yield { wait: r.wait, kind: 'pulse', info: r };
        return r.ret >>> 0;
      }
      case 'tone': hw.tone && hw.tone(a[0] | 0, a[1], a[2]); return 0;
      case 'noTone': hw.noTone && hw.noTone(a[0] | 0); return 0;
      case 'map': { this.need(e, 5, nm); const [x, i0, i1, o0, o1] = a.map(v => Math.trunc(v)); if (i1 === i0) return o0; return Math.trunc((x - i0) * (o1 - o0) / (i1 - i0) + o0); }
      case 'constrain': return Math.min(Math.max(a[0], a[1]), a[2]);
      case 'abs': return Math.abs(a[0]);
      case 'min': return Math.min(a[0], a[1]);
      case 'max': return Math.max(a[0], a[1]);
      case 'sq': return a[0] * a[0];
      case 'sqrt': return Math.sqrt(a[0]);
      case 'pow': return Math.pow(a[0], a[1]);
      case 'sin': return Math.sin(a[0]);
      case 'cos': return Math.cos(a[0]);
      case 'floor': return Math.floor(a[0]);
      case 'ceil': return Math.ceil(a[0]);
      case 'round': return Math.round(a[0]);
      case 'isnan': return isNaN(a[0]) ? 1 : 0;
      case 'random': { const lo = a.length > 1 ? a[0] : 0, hi = a.length > 1 ? a[1] : a[0]; return hi <= lo ? lo : Math.floor(lo + Math.random() * (hi - lo)); }
      case 'randomSeed': return 0;
    }
    throw new CErr(e.line, `「${nm}」沒有宣告`, `“${nm}” was not declared`);
  }
  /* run until virtual time target (µs); returns reason */
  run(target, opts = {}) {
    const maxSteps = opts.maxSteps || 60000;
    let n = 0;
    if (this.done) return 'done';
    for (;;) {
      if (this.waitUntil > this.t) {
        if (this.waitUntil > target) { this.t = Math.max(this.t, target); return 'wait'; }
        this.t = this.waitUntil;
      }
      if (this.t > target) return 'time';
      let r;
      try { r = this.gen.next(); }
      catch (err) { this.done = true; this.error = err instanceof CErr ? err : new CErr(this.line, '執行錯誤：' + err.message, 'Runtime error: ' + err.message); return 'error'; }
      if (r.done) { this.done = true; return 'done'; }
      const y = r.value;
      if (y.wait !== undefined) { this.waitUntil = this.t + y.wait; this.waitKind = y.kind; this.waitInfo = y.info || null; this.waitFrom = this.t; continue; }
      if (y.line) { this.line = y.line; this.waitKind = null; if (y.loopEnd && opts.onLoop) opts.onLoop(); }
      if (opts.stepLine && y.line) return 'line';
      if (++n > maxSteps) return 'budget';
    }
  }
}

return { compile, Machine, CErr, lex };
})();
if (typeof module !== 'undefined') module.exports = Interp;
