# 中壢神社 古今對照：交接文件

給接手開發的人（包括新的 Claude 對話）。先讀完這份，再動程式。

- 作品頁：https://tosaint.com/portfolio/projects/zhongli-shrine/
- 3D 導覽：https://tosaint.com/portfolio/projects/zhongli-shrine/app/
- 穩定版分支（快照，不要在上面開發）：`shrine-tour-v1` 是加入神社尋寶之前的導覽；`shrine-tour-v2` 是神社尋寶併入說明頁之前的樣子（2026-11-16）。壞掉時可以拿來對照或還原。
- 海報、文宣上的 QR code 都指向作品頁，**這兩個網址不能改**。

## 作者的固定要求

1. **手機要順**。不加大檔案，新功能先想效能；夜間、燈籠都已調過，改動後要在手機上試。
2. **先文字討論，再動手**。作者常說「文字討論」：先列做法、讓作者選，不要直接改。
3. **出處寫法固定**：
   - 老照片：三森久子捐贈，壢中校史館藏
   - 1947 航照：中研院 GIS
   - 第一鳥居照片：藍清水校長提供：劉金鐘家族、吳慕舉校長相片
   - 配置考證：羅偉源
4. 學生姓名一律遮成「陳○安」這種寫法；公開的牆只放暱稱，Email 絕不公開。
5. 御守、繪馬、燈籠是「當代教育活動的參與創作，非宗教物件」，相關頁面都要有這句。
6. 介面文字用繁體中文，口吻給一般讀者看得懂，不交代重建技術細節。

## 檔案結構

```
zhongli-shrine/
  index.html            作品說明頁（封面線稿、#hunt 神社尋寶、六站介紹、#participate 參與區、繪馬牆預覽）
  hunt/                 神社尋寶（game.js 場景與操作、items.js 十件寶物）
  develop/              顯影（初版，尚未連進說明頁）：拿老照片找攝影師的站位（game.js、shots.js 三張照片的答案）
  assets/               shrine-proc.js 的兩張字跡貼圖（複製自 app/assets，說明頁載入神社模型時要用）
  participate/          說明頁內的三份表單（御守、繪馬、燈籠）＋繪馬牆對話框
    participate.js        表單送出到 Apps Script doPost；燈籠照片縮圖並保留 EXIF GPS
    questions.js          繪馬 10 題（不含答案，答案在 Ema.gs）
  omamori/index.html    御守手機桌布（網址 hash 帶資料，瀏覽器端用 canvas 畫）
  ema/                  繪馬正反面（ema.js 共用繪製）、wall.html 已改為轉址到說明頁
  gifts/                舊的「領取紀念」頁，已轉址到 ../#participate；img/ 是範例圖
  app/                  3D 導覽
    index.html            導覽頁面（main.js?v= 版本號每次改都要遞增）
    main.js               場景、六站 STOPS、夜間模式、心願燈籠、主迴圈
    shrine-proc.js        以程式建構的整座 1939 神社（公尺）：本殿、拜殿、神門、鳥居、燈籠…
    site.js               配置模型單位 ↔ 公尺 ↔ 經緯度（1 單位 ≈ 1.55 公尺）
    ground.js             地面底圖：今日航照、電子地圖、1921／1944 地形圖、1947 航照
    camsolve.js           老照片相機反求（DLT＋LM）
    map-data.json         地點卡片與校準點；history.json 年表
    lantern-config.js     燈籠 Apps Script 網址
    assets/               銅馬、狛犬掃描模型（glb）、照片研究
    photos/ slides/ oldmaps/   老照片、簡報截圖、舊地圖拼接
    3d.html align.html oldmap.html   研究用頁面（照片對位、古今地圖）
```

座標系：x = 平面 X，y = 高度，z = −(平面 Y)，單位公尺。神社內苑在原點附近，參道往 −x 延伸到第一鳥居（約 x = −194）。

## 3D 導覽的重點機制

- **六站導覽**：`STOPS`（main.js 開頭）。每站有 `eye`、`target`、`focus`（夜間主光打的位置與半徑）、`pins`、`thumbs`。網址 `#stop-3` 直接進第 3 站。
- **夜間模式**：`setNight` 以 0.45 秒漸變；夜間著色程式在閒置時先編好（`warmNight`），切換才不卡。導覽中，聚光燈依每站的 `focus` 照向主角，心願燈籠調暗。
- **自動解析度**：主迴圈依連續畫格的時間調整解析度。載入、編譯、日夜切換期間（`busy()`）的慢格不計，手機上限 1.75、下限 1.0。
- **心願燈籠**：資料來自燈籠 Apps Script（`?type=lantern`）。所有燈籠合為幾個 InstancedMesh，名字寫在同一張貼圖上。預設掛在外參道兩側的兩層燈籠架，勾「立柱」的改掛單盞立柱。
  - `#lantern-0012` 會飛到那一盞；點「心願燈籠」可以用暱稱或編號搜尋。
  - 測試時可加 `?lanapi=本機json網址` 換成假資料。

## Apps Script（三個獨立專案，各自整份貼上）

| 專案 | 用途 | 網頁應用程式 |
|---|---|---|
| Code.gs（御守） | 導覽心得 → 寄御守桌布 | doGet 人數、doPost 收表單 |
| Ema.gs（繪馬） | 10 題答對 6 題 → 寄繪馬、繪馬牆 | doGet 繪馬牆 JSON、doPost 收表單並計分 |
| Lantern.gs（燈籠） | 三處照片＋地磚尺寸 → 老師審核 → 點燈 | doGet 燈籠 JSON、doPost 收表單（送出即給編號與網址） |

- 每 5 分鐘排程處理：寄信、給編號、讀照片 GPS。
- 試算表「老師新增」分頁：填暱稱就點亮；「燈籠網址」欄可複製給本人。「隱藏」、「立柱」用勾選。
- **改了程式要重新部署**：部署 → 管理部署作業 → 鉛筆 → 版本：新版本 → 部署。
- **不要再執行 setupLantern**（會建立新的空表單、重設編號）。

## 部署流程（GitHub Pages）

```
git stash -- projects   # 若有未提交的改動
git checkout main && git pull
git checkout -b 新分支 && git stash pop
git add <只加改到的檔案>   # 不要加 _fonts/、測試用 json
git commit -m "..." && git push -u origin 新分支
gh api repos/tosaint/portfolio/pulls -f title=... -f head=新分支 -f base=main
gh api -X PUT repos/tosaint/portfolio/pulls/<編號>/merge
```

改 main.js、shrine-proc.js 時，記得遞增 `app/index.html`、`main.js` 裡的 `?v=` 版本號，手機才不會讀到快取。

本機測試：在 repo 根目錄 `python3 -m http.server 8765`，用 Playwright 開手機尺寸（390×844）截圖。three.js 由 jsdelivr 載入（0.180.0），測試時可導到本機 node_modules。

## 宣傳品（不在 repo 裡）

- 社群海報、簡報、A5 對折文宣：claude.ai 設計畫布「中壢神社 導覽紀念 宣傳海報」
- A5 文宣的可列印 PDF：A4 橫式雙面、短邊翻頁、黑白

## 神社尋寶（說明頁最前面的小遊戲）

2026-11-16 加入。作者的想法：尋寶和 3D 導覽是兩種使用需求，並列在說明頁開頭——上面「走進去尋寶」，下面「開啟古今對照」。**3D 導覽 `app/` 維持導覽的形式，不要把走路、收集加進去。**

- 位置：`index.html` 裡 `<!-- hunt:start -->` 到 `<!-- hunt:end -->`，在標題區之後、「開啟古今對照」按鈕之前。樣式全部以 `#hunt` 開頭，放在 `<style>` 最後；頁尾有一段展開／縮回的 script 和 `hunt/game.js`。這幾段以外的說明頁內容沒有改。
- 一開頁就載入 3D（作者選的；標題和文字先出現，3D 在背景載入）。收合時只慢慢環視、不接觸控，捲離畫面就停止繪製。按「展開」或「開始尋寶」才全螢幕並接手操作，瀏覽器返回鍵會縮回。如果實測開頁太慢，可以退回「捲到才載入」。
- 第一人稱。手機：左下半邊按住拖曳是搖桿，其餘地方滑動轉頭，右下「跑」是開關。電腦：WASD／方向鍵、拖曳滑鼠、Shift、E。
- **不擋牆**，建物可以穿過去。地面高度用 `groundAt()` 依各層平台與拜殿、幣殿、本殿地板算。
- 寶物 10 個（第一鳥居、石燈籠、第二鳥居、社號標、社務所、神門、狛犬、神馬、拜殿、本殿），金色菱形加光柱。石燈籠六座算 1 個。靠近 5.5 公尺內出現「收集」鈕。介面上統一寫「神馬」。
- 卡片文字取自六站與地點卡片（`app/main.js`、`map-data.json`），改史料時兩邊要一致。
- 進度存 `localStorage`（鍵 `clhs-game.ch1`，沿用舊名，不要改），不收集任何資料。
- 全部找到後出現「留下心得，領御守」「挑戰繪馬考證」兩個按鈕，會縮回頁面並直接打開「參與」區的表單（按的是那一區原有的按鈕，`participate.js` 沒有改）。
- 直接 import `app/shrine-proc.js`，`?v=` 要和 `app/main.js` 裡寫的一樣。黑松、輪廓線、掃描檔載入抄自 `app/main.js`（那裡沒有匯出），兩邊各改各的。沒有帶夜間、燈籠、航照底圖，地面是草地色平面。
- 改 `hunt/game.js`、`hunt/items.js` 後，遞增 `index.html` 的 `hunt/game.js?v=` 和 `game.js` 裡的 `items.js?v=`。
- 測試：`window.__game` 可以直接改 `player.x / z / yaw`，`markers` 有十個標記的位置。
- 考慮過、還沒做：遊戲裡的俯瞰小地圖（看自己在今天校園的哪裡）、藏起來靠線索找的寶物、主要建物擋牆。

## 顯影（初版，2026-12-23，分支 `shrine-develop`，還沒併入 main、說明頁也還沒有入口）

第二款小遊戲，獨立一頁 `develop/index.html`。玩法是「找視點」：畫面中央是半透明的老照片，後面是 3D 神社；走動、轉頭、調焦距，讓模型和照片疊合，疊得越準照片越清楚，對上就顯影。和尋寶的「找東西」不重複。

- 三張照片、一張一個概念：第二鳥居（左右）、拜殿正面（遠近）、神門與狛犬（焦距）。資料都在 `develop/shots.js`。
- 答案（相機位置、視角）：拜殿、神門兩張直接用 `app/main.js` 的 `HAIDEN_PHOTO`、`HIST_PHOTO`，改史料時兩邊要一致。**第二鳥居那張是估算的**（依鳥居寬與拜殿屋簷的比例，再對著模型微調），沒有做過正式反求；`align.js` 裡有作者點過的對應點，之後可以用它重算。
- 計分：從答案的相機往前、後兩個深度各取五個參考點，看目前鏡頭把它們投到照片框的哪裡，平均偏差低於 `tol`（預設 0.09）連續 0.6 秒就過關。前後兩個深度都要對上，所以「站近用廣角」過不了。
- 相機高度這一版幫玩家固定在答案的高度（神門那張離地約 5.8 公尺）。「高低」「殘片」「終章」三關還沒做。
- 鎮座祭的兩張照片裡沒有神門：用一個「盒子裡不畫」的裁切把神門藏起來（`hideGate`），不改 `shrine-proc.js`。
- 頁面用 `<base href="../">`，相對路徑從 `zhongli-shrine/` 起算，這樣 `shrine-proc.js` 的兩張字跡貼圖可以共用說明頁那份 `assets/`。
- 場景、搖桿、黑松、輪廓線抄自 `hunt/game.js`，各改各的。進度存 `localStorage`（鍵 `clhs-develop.v1`）。
- 改 `game.js`、`shots.js` 後遞增 `index.html` 的 `develop/game.js?v=` 和 `game.js` 裡的 `shots.js?v=`。
- 測試：`window.__dev.goto({x, z, yaw, pitch, fov})` 會回傳偏差；`__dev.openIntro(2)` 跳到第三張。
- 還沒做：真實手機實測（手感、判定鬆緊）、說明頁的入口、和御守／繪馬的銜接。

## 接下來：校園空間遊戲

今日校園、解謎、跑酷屬於另一個作品，之後另開（`projects/clhs-game/` 目前只剩轉址，可以用回來；名稱「中壢神社app／CLHSapp」留給它）。
- 可以直接 import 這裡的穩定模組（`shrine-proc.js`、`site.js`、`ground.js`）。需要修改時，複製一份再改，避免改壞導覽。
- 動手前要先和作者討論：場景（今日校園要匯入作者的 Tinkercad 校園模型、穿梭古今）、任務是否連結真實校園。
