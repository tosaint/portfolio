# Work 014 — 東京公共トイレ (Tokyo Public Toilets)

A web gachapon (capsule-toy machine) for the 17 public toilets of The Tokyo Toilet project in Shibuya.
Choose a toilet, drop a coin, turn the knob, and the capsule opens into a 3D model of that building.
Inside the capsule you can look at the building as it is, see through its walls, or take it apart.

- Live page: https://tosaint.com/portfolio/projects/toilet-gacha/
- Open one toilet directly: `?n=1` … `?n=17` (for example `?n=8`)
- Author: ChihHsien Yu (tosaint) · NTUST Graduate Institute of Architecture · 115-1 建築 App

---

## 1. Goals

### MVP (done)
| | Feature |
|---|---|
| 1 | All 17 toilets as 3D models, from one shared model library (`../toilet-models/`) |
| 2 | Choose a toilet by dragging, by the map, by arrow keys, or by the ‹ › buttons on desktop |
| 3 | Gachapon flow: pick up a coin → insert → turn the knob → capsule drops → opens → building assembles |
| 4 | Three views of each building: as built / see-through / exploded (driven by part tags in the model files) |
| 5 | Information panel: one-line feature, site photo, design notes, night look, creator |
| 6 | Day and night (every model has a night look) |
| 7 | Works on phone and desktop, in normal browsers and in in-app browsers such as LINE |

### Extended goals
| | Feature | Status |
|---|---|---|
| E1 | Save collection progress on the visitor's own device | done (localStorage) |
| E2 | Share one toilet by link; link preview image for LINE / social apps | done |
| E3 | Counter (k/17) and an "all 17 collected" panel | done |
| E4 | First-time demo of the three views; reduced-motion support; loading / failure messages | done |
| E5 | Printable 50 mm 3D models of all 17 toilets | files made, not printed yet |
| E6 | A server-side record of collections (Google Apps Script + Google Sheet) | done (`collect.js`) |
| E7 | Nickname + device code instead of accounts; a message (up to 150 characters) to each creator and a message wall per toilet | done |
| E8 | Collection page: a 4:5 map image (collected = colour, not yet = silhouette) that can be saved at any time; totals, roll of completers, most-collected list | done |
| E9 | "収蔵帳" capsule: flick it upward (or tap) to open the collection page | done |
| E7 | A physical gachapon machine that unlocks a capsule after the online collection | idea only |

---

## 2. User workflow

```mermaid
flowchart TD
  A[Open the page] --> B{Loaded?}
  B -- no --> B1[Message: loading failed, reload]
  B -- yes --> C[Choose a toilet<br/>drag / map / arrows / ?n=]
  C --> D{Already collected?}
  D -- yes --> D1[See it again]
  D -- no --> E[Pick up a coin and drop it in the slot]
  E --> F[Turn the knob]
  F --> G[Capsule drops and opens]
  G --> H[Building assembles; colour sweeps in]
  H --> I[Look: as built / see-through / exploded<br/>read the info panel, share this toilet]
  I --> J[収蔵 keep it]
  J --> K{17 collected?}
  K -- no --> C
  K -- yes --> L[All-17 panel<br/>keep looking or start again]
  D1 --> I
```

## 3. Architecture and data flow

The page is a single static HTML file on GitHub Pages. There is no server; everything runs in the browser.

```mermaid
flowchart LR
  subgraph Repo [GitHub repo tosaint/portfolio · GitHub Pages]
    K[toilet-models/kit.js<br/>ToiletKit]
    M[toilet-models/t01…t17.js<br/>one file per toilet]
    P[toilet-gacha/index.html<br/>page + data tables]
    I[toilet-gacha/img/<br/>site photos, og.jpg]
  end
  CDN[three.js r128<br/>cdnjs] --> P
  K --> P
  M -->|ToiletKit.register| K
  P -->|ToiletKit.build n, night| K
  P --> R[WebGL scene<br/>park, machine, capsule]
  I --> INFO[Info panel]
  P <--> LS[(localStorage<br/>gachaHave · gachaDemo · gachaTune)]
  P --> URL[URL ?n=]
```

- **Model library** (`../toilet-models/`): `kit.js` defines `ToiletKit`; each `tNN-*.js` registers one toilet. The same files are used by other works, so a fix to a model shows up everywhere.
- **Page** (`index.html`): built from a local template by a small script that turns the model files into `<script src>` tags. It holds the text tables (names, creators, design notes, night notes) and all interaction code.
- **Storage**: progress lives in the visitor's own browser (localStorage) and stays the source of truth for the game.
- **Collection records** (`collect.js`): a separate module. On 収蔵 it sends one record (device code, nickname, toilet number, optional message) to a Google Apps Script web app that writes to a Google Sheet (columns: time, code, nickname, number, message, hidden). No account, e-mail or password. Records that cannot be sent wait in a queue and are retried; if the module or the server fails, the game still works. Ticking "hidden" in the Sheet removes a message from the wall.
- **Hooks in `index.html` for `collect.js`** (re-add these if the page is rebuilt from the template): `Collect.info(n,inf)` at the end of `fillInfo`; `Collect.keep(n)` in the 収蔵 handler; `#book,#cask` in the touchmove scroll allow-list; `window.__gc` before the first frame; `<script src="collect.js">` before `</body>`.
- **Building thumbnails** (`img/b01.png`–`b17.png`): rendered once from the model library for the map image. They do not update by themselves when a model changes.

## 4. Sequence: one capsule

```mermaid
sequenceDiagram
  actor U as Visitor
  participant P as Page
  participant K as ToiletKit
  participant S as localStorage
  U->>P: choose toilet n
  P->>K: build(THREE, n, {night})
  K-->>P: {group, glass, lamps}
  U->>P: drag coin into slot
  U->>P: turn knob
  P->>P: capsule drops, opens, building assembles
  U->>P: tap cube (or turn half a circle)
  P->>K: partOf(mesh) for every part
  P->>P: fade walls / move parts apart
  U->>P: tap 収蔵
  P->>S: gachaHave = [ … , n]
  P->>U: counter k/17 (and the all-17 panel at 17)
```

## 5. Interface

### URL
| Parameter | Meaning | Invalid input |
|---|---|---|
| `?n=1` … `?n=17` | open at that toilet | anything else is ignored; a random toilet is chosen |
| `?tune` or `#tune` | open the placement-tuning panel (author tool) | — |

### localStorage keys
| Key | Content | Invalid input |
|---|---|---|
| `gachaHave` | JSON array of collected numbers, e.g. `[3,8,12]` | not JSON, not an array, or numbers outside 1–17 → ignored |
| `gachaDemo` | `"1"` after the first-time demo has played | — |
| `gachaTune` | placement overrides from the tuning panel (author only) | ignored if it cannot be read |
| `gachaId` | device code (8 letters/digits), made on first visit; replaced when a code is restored | regenerated if malformed |
| `gachaName` | nickname (up to 20 characters) | — |
| `gachaMsg` | the visitor's own messages, by toilet number | ignored if it cannot be read |
| `gachaQ` / `gachaSent` | records waiting to be sent / numbers already recorded | ignored if it cannot be read |

### Model library (`ToiletKit`)
| Call | Returns |
|---|---|
| `ToiletKit.register(n, def)` | used by each model file |
| `ToiletKit.build(THREE, n, {night, line})` | `{group, glass, lamps}` — a `THREE.Group` in metres, origin at ground centre, front facing +z |
| `ToiletKit.info(n)` | `{n, name, by, level, scale, view}` |
| `ToiletKit.PARTS` | `["site","floor","wall","roof","glass","inner","fixture","plant"]` |
| `ToiletKit.partOf(mesh)` | one of `PARTS`, or `null` if the part is not tagged |

The see-through view fades only parts tagged `wall`, `roof` and `glass`. The exploded view lifts `roof`, slides `wall` and `glass` outward, and leaves the rest in place. Untagged parts fall back to a simple rule.

### Error handling
- Any script that fails to load (three.js, the kit, a model) → full-screen message "載入失敗，請檢查網路後重新整理" with a reload button.
- Slow network → after 12 s the loading text changes to "網路比較慢，還在載入".
- Broken or edited localStorage → ignored; the page starts fresh.
- In-app browsers (LINE): the page cannot scroll or bounce, and re-layout waits until the finger is lifted, so the scene does not shake when the toolbar hides.
- "Reduce motion" setting on the device → animations become short switches; the model and trees stop moving by themselves.

## 6. Development with AI

The page was built in conversation with Claude (Anthropic), working in a cloud workspace with the repository.
I decided the design and gave every instruction; Claude wrote code, made previews, and opened pull requests.
Rules I kept for the whole project:

1. Discuss in text first; build only after I agree.
2. Show a preview before any change goes live.
3. Merge only when I say "合併" (merge).
4. Do not invent data — names, dates and night looks must come from photos or official sources.

### Main steps
| Date (2026) | Step |
|---|---|
| 11-29 → 12-01 | First version as a "pilgrimage" game (Work 012). Not fun enough; shelved. |
| 12-01 | New idea: a gachapon. One capsule first, then a park with all 17 toilets behind the machine. |
| 12-02 | Published as Work 014; per-toilet placement tuned by me on phone and desktop with an in-page panel. |
| 12-03 | Part tags added to the model library; view-mode button (as built / see-through / exploded). |
| 12-07 | Desktop arrows; phone layout on one ground line; station name in the header; steadier in LINE. |
| 12-08 | Share link and preview image, saved progress, counter, all-17 panel, first-time demo, loading messages, reduced motion. |
| 12-17 | Play button beside the day/night button: opens the 70-second intro film (`film/`) full-screen on top of the page; it closes itself when the film ends. |

### A significant AI error and how it was found
**The see-through view used a hard-coded list of parts.**
In the first version Claude decided which parts of a model to make transparent with a fixed, per-model list written into the page.
When a model (第 7 番, 伊東豊雄) was later updated in its own chat, the list no longer matched the model, and the see-through view for that toilet stopped working — no error message, the walls simply did not fade.
It was found when the views were checked again after the model update.
**Fix:** instead of names, every part in the model files now carries a category tag (`wall`, `roof`, `glass`, …) through `ToiletKit`, and the page asks `ToiletKit.partOf()`. Two models (第 1 and 第 13 番) had no tags; they were tagged and checked to have exactly the same geometry as before.
**Lesson:** the AI produced code that worked on the day it was written but depended on details it did not own. Sharing a small, written interface (the part tags) between the model files and the page is what made it robust.

### Other AI mistakes worth noting
- After restoring the real building sizes, the 17 toilets overlapped each other in the park ring; the ring radius had to be enlarged.
- Placing each toilet by its bounding box pushed round and irregular buildings off-screen; it was replaced by one fill rule plus my own per-toilet tuning.
- An architectural-sketch style was tried and rejected by me; the code was reverted to the colour version.

## 7. Files
| Path | |
|---|---|
| `index.html` | the page |
| `film/index.html` | the 70-second intro film (real-time 3D, same model library). Opened on its own it loops; opened from the page's play button (`film/#once`, inside an iframe) it plays once and tells the page to close it |
| `img/p01.jpg` … `img/p17.jpg` | site photos |
| `img/plate.jpg` | cover on the portfolio index |
| `img/og.jpg` | link preview image (1200 × 630) |
| `../toilet-models/` | shared 3D model library (see its README) |
