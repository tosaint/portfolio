/**
 * Work 037 · AI 時代，最缺的是什麼？ · 投票後台 Vote backend
 *
 * 設定步驟 Setup
 * 1. 新增一份 Google 試算表 → 擴充功能 → Apps Script，刪掉預設內容，貼上這整個檔案。
 * 2. 把下面的 HOST_KEY 換成你自己的密碼（只有講者知道）。
 * 3. 部署 → 新增部署作業 → 類型選「網頁應用程式」
 *      執行身分：我　　誰可以存取：所有人
 *    第一次部署會要求授權，照畫面同意即可。
 * 4. 複製部署後的網址（結尾是 /exec），填進 037 頁面的 API。
 * 5. 講者用 https://tosaint.com/portfolio/projects/ai-era/?key=你的密碼 打開一次，
 *    這台電腦之後就能按 1–4 計聊天室的票、復原和重設。
 *
 * 之後改了程式碼，要用「管理部署作業 → 編輯 → 版本：新版本」更新，網址才不會變。
 *
 * 試算表裡會自動出現一張「votes」工作表：時間、題目、選項、投票者。
 * 每支手機每題只算一票（改選以最後一次為準）；講者按鍵計的票每按一次算一票。
 */

const HOST_KEY = 'change-me';      // ← 換成你的密碼 Your speaker key
const SHEET_NAME = 'votes';
const QUESTIONS = ['v1', 'v2'];    // v1 開場 opening · v2 結尾 closing
const OPTIONS = 4;                 // 信任、好奇心、行動力、判斷決策力
const CACHE_SECONDS = 2;           // 合計結果快取，減輕同時查詢的負擔

function doGet() {
  return json_(tally_());
}

function doPost(e) {
  let d;
  try { d = JSON.parse(e.postData.contents); } catch (err) { return json_({ error: 'bad json' }); }
  const q = String(d.q || '');
  if (QUESTIONS.indexOf(q) < 0) return json_({ error: 'bad question' });

  const isHost = d.key && String(d.key) === HOST_KEY;
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(8000)) return json_(tally_());
  try {
    const sh = sheet_();
    if (d.action === 'vote') {
      const c = Number(d.choice);
      if (!(c >= 0 && c < OPTIONS && Math.floor(c) === c)) return json_({ error: 'bad choice' });
      let voter;
      if (d.host) {
        if (!isHost) return json_({ error: 'key' });
        voter = 'host-' + Utilities.getUuid();          // 每按一次都是新的一票
      } else {
        voter = String(d.voter || '').replace(/[^\w-]/g, '').slice(0, 40);
        if (!voter) return json_({ error: 'bad voter' });
      }
      sh.appendRow([new Date(), q, c, voter]);
    } else if (d.action === 'undo') {
      if (!isHost) return json_({ error: 'key' });
      const n = sh.getLastRow();
      if (n > 1) {
        const rows = sh.getRange(2, 2, n - 1, 3).getValues();
        for (let i = rows.length - 1; i >= 0; i--) {
          if (String(rows[i][0]) === q && String(rows[i][2]).indexOf('host-') === 0) { sh.deleteRow(i + 2); break; }
        }
      }
    } else if (d.action === 'reset') {
      if (!isHost) return json_({ error: 'key' });
      const n = sh.getLastRow();
      if (n > 1) {
        const rows = sh.getRange(2, 1, n - 1, 4).getValues();
        const keep = rows.filter(function (r) { return String(r[1]) !== q; });
        sh.getRange(2, 1, n - 1, 4).clearContent();
        if (keep.length) sh.getRange(2, 1, keep.length, 4).setValues(keep);
      }
    } else {
      return json_({ error: 'bad action' });
    }
    CacheService.getScriptCache().remove('tally');
  } finally {
    lock.releaseLock();
  }
  return json_(tally_());
}

/* 合計：每位投票者每題只取最後一次 Count each voter's latest choice per question */
function tally_() {
  const cache = CacheService.getScriptCache();
  const hit = cache.get('tally');
  if (hit) return JSON.parse(hit);

  const out = { people: {} };
  QUESTIONS.forEach(function (q) { out[q] = new Array(OPTIONS).fill(0); out.people[q] = 0; });

  const sh = sheet_();
  const n = sh.getLastRow();
  if (n > 1) {
    const latest = {};
    sh.getRange(2, 2, n - 1, 3).getValues().forEach(function (r) {
      const q = String(r[0]), c = Number(r[1]), v = String(r[2]);
      if (!out[q] || !(c >= 0 && c < OPTIONS) || !v) return;
      latest[q + '|' + v] = c;
    });
    Object.keys(latest).forEach(function (k) {
      const q = k.split('|')[0], v = k.slice(q.length + 1);
      out[q][latest[k]]++;
      if (v.indexOf('host-') !== 0) out.people[q]++;
    });
  }
  out.time = new Date().toISOString();
  cache.put('tally', JSON.stringify(out), CACHE_SECONDS);
  return out;
}

function sheet_() {
  const ss = SpreadsheetApp.getActive();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
    sh.appendRow(['time', 'q', 'choice', 'voter']);
    sh.setFrozenRows(1);
  }
  return sh;
}

function json_(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* 在編輯器裡按「執行」測試一次，會建立 votes 工作表並寫入一筆測試票 */
function testOnce() {
  sheet_().appendRow([new Date(), 'v1', 0, 'test-run']);
  CacheService.getScriptCache().remove('tally');
  Logger.log(JSON.stringify(tally_()));
}
