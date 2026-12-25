# tosaint 余致賢 · Portfolio and CV

A personal portfolio and website CV for tosaint (余致賢), Master's student in Architecture at NTUST, Taiwan.

**Live site:** https://tosaint.com/portfolio/
**Home page:** https://tosaint.com/ (kept in a separate repository, [tosaint/tosaint.github.io](https://github.com/tosaint/tosaint.github.io))

## The idea

The site follows one line from the *Zhuangzi*: 虛室生白, "an empty room fills with light". Pages use a warm paper colour, ink-grey type and a lot of empty space.

- **Home page:** only the name, a link to the portfolio and slow rings that appear and fade, drawn from the plan of my wood work *Water's Echo in Wood*. Moving the mouse or touching the screen opens new rings.
- **Portfolio (this repository):** each work has a small catalogue number, a framed image and a short label (year, medium, size, award). On this page every work is shown as a black-and-white line drawing, so the page stays calm.
- **Work pages:** opening a work shows the real colour photographs and the full description.

Light and dark themes are both available; the choice is shared between the home page and the portfolio.

## How it works

Content and layout are kept apart. `index.html` only contains empty sections. When the page loads, `main.js` reads two data files and builds the work cards, the index table and the CV from them.

```
index.html             page structure (empty sections)
style.css              all styling, light and dark themes
main.js                reads the JSON files and renders the page
data/profile.json      name, quote, about text, education, contact
data/projects.json     one entry per work
data/course.json       course schedule, one block per semester
projects/index.html    course schedule + 學習壢程 certificate page (self-contained, data inline)
projects/gchair/       work page: 高音譜椅 Gchair (photos + line drawing)
projects/water-echo/   work page: 水聲木 Water's Echo in Wood
projects/seen-through/ research page: Seen Through, with the 3D study in model/
projects/architecture-app/ work page: how the site and the final project were made with AI;
                       handout.html is the one-page A4 handout with QR codes
projects/zhongli-shrine/ work page: 中壢神社 古今對照; the 3D view on today's aerial photo is in app/
projects/telescope/     work page: 望遠鏡實境操作室 Telescope Lab; the simulator is built into the page itself (3D view, then steps and tools as page content; 展開 makes it full screen). sim.html is its source and still runs alone; app/ only redirects to #sim; film/ is the 30-second real-time film, played in place on the page
projects/horse-linkage/ work page: 壢馬連桿 Horse Linkage, a four-bar linkage horse; explanation, simulator
                       and three questions on one page, worksheet.pdf is the A4 folded worksheet
projects/reciprocal/    work page: 互承 Reciprocal, six simulators (arch, grid, pavilion, interlocking panel and vault,
                       origami skin) with worked examples; downloads are switched off in nav.js
projects/tt-motor/      work page: TT 減速馬達 TT Gear Motor, a scroll story with slide mode (motor, gear train, axles, case),
                       with sim.html (3D simulator and Onshape guide), film/ (a 65-second real-time three.js film with
                       synthesised sound; #once plays it once inside the page) and tt-motor-drawings.pdf
projects/algal-reef/    work page: 藻礁健行趣 Algal Reef Walk, a 2015 Flash app restored for the browser. The app rests on the page
                       as a still and 展開 opens it full screen; app/ holds the player (player.js, data.json, img/, snd/)
                       and also runs alone. Student names are masked (梁Ｏ夢)
projects/chip-odyssey/  work page: 造山者 觀影評量 A Chip Odyssey, a 22-question viewing quiz for the documentary
                       造山者—世紀的賭注. Each answer reveals a die on a line-drawn wafer; 60 or more unlocks a canvas
                       certificate (dark or paper version, dated by solar term and moon phase as in Sky Lantern).
                       Progress is kept in the viewer's browser only. papers/ holds the printable quiz and answer key
projects/compose/       work page: 一音一課 One Note at a Time, learning to compose by ear one level at a time. A browser piano
                       writes numbered notation (簡譜), the notation is drawn as an SVG staff and played with Tone.js
                       (Salamander piano samples, synth fallback). Level 1 is the pentatonic scale, Level 2 the motif (tools for
                       repeat, sequence, inversion, retrograde, rhythm, and a 起承轉合 builder); Level 3 the drone (held drone on 1+5, 1, 6+3
                       or 5+2, keys marked stable/soft/tense against it, 宮/徵/羽 modes), Level 4 the chords 1 and 5
                       ((1) and (5) in the notation, block or broken accompaniment, tap a chord to switch it, a simple
                       harmoniser), Level 5 four-chord progressions (1–5–6–4, 6–4–1–5, 1–6–4–5,
                       4–5–3–6, canon; loop to improvise, lay over a melody, or write a melody with chord tones on beats 1
                       and 3), Level 6 the seven-note scale (half steps, 7 → 1 and 4 → 3 pairs, a passing-tone
                       tool that adds 4 and 7 between thirds), Level 7 seventh chords and chord colour (all seven chords,
                       a seventh switch, all/none sevenths, end on 2–5–1), Level 8 your own piece (six-step wizard, question
                       and answer, title/author, share link with #t= and #a= opens on a title card, MIDI download with
                       melody and chord tracks). Workbench 🎤 哼一句: hum over a one-bar count-in (or upload a single-voice
                       recording); YIN pitch tracking, note splitting, best-fit major key and tuning, half-beat rhythm,
                       written in 1 = C. All in the browser, no upload.
                       [text] in the notation writes a label above that bar. Scores stay in the viewer's browser; share links carry the notation in the URL hash
projects/cubesat/film/  Work 018 壢方衛星 AiCubeSat: a 30-second real-time film, landscape and portrait. sat.js the 3D satellite (same code as
                       ../index.html), film.js the shots as a function of time, sound.mp3; #once plays it once inside the page
projects/ardubot/       work page: ArduBot 競速循線車 Line Racer, a simulator of Prof. 蘇景暉's teaching line racer on
                       Robotrace and other competition courses. index.html is the page, js/core.js the physics and the
                       on-board PD controller (no DOM, also runs in Node for testing), js/tracks.js the four courses
                       (centre lines reused from uno-rover, ordered and resampled), js/app.js the 3D view, instruments,
                       sliders, lap list and settings code (AB-<course>-<Kp×10>-<Kd>-<base>-<V×10>, also ?c= in the address)
projects/metronome/     work page: 節拍器與調音器 Metronome and Tuner (Work 023). The metronome follows Maelzel's
                       English patent of 5 Dec 1815 (Repertory of Arts, 2nd ser. vol. 33, 1818, pp. 7-13, Plate I; scan on
                       archive.org, id bub_gb_-b8-AAAAcAAJ): pendulum axis I front to back, two sector pallets a/b over the
                       escapement wheel K, great wheel L on spring box M, arbor m with ratchet n, click o and stop-wheel R,
                       vertical scale board 50-160; the tick falls as the rod passes the middle. 看內部機構 opens the left
                       side. At the top of the page an SVG plate in the patent's engraving style shows Fig. 1 front, Fig. 2 side section
                       and Fig. 6 (escapement enlarged, seen from the side), all driven by the same clock, with a seven-step tour that zooms
                       and highlights parts; the 3D model below can be turned, opened (看內部機構) or exploded along the arbors
                       (拆開零件). The movement follows the French patent drawing of 14 Sep 1815 (Meinel 2023, Abb. 3): top plate P with two
                       hanging cocks, great wheel L 130 teeth above, escapement wheel K 30 square teeth below, pinion ~8 leaves
                       (estimate); K has four curved spokes; the drawing's left half is a rear view, so spring box and winding arbor
                       sit on the metronome's left; pallet a in front, b behind, teeth move front to back. The tour asks one
                       question per step; notes below: whose invention, what the model follows, timing, sources (per tab). Case after an early surviving
                       example (tortoiseshell base, paw feet). Ticks are scheduled ahead on the Web Audio clock. A needle
                       tuner with D and A tuning forks, a detune mode and microphone pitch detection (no upload)
projects/slide-adder/    work page: 不插電十進位計算機（滑條加法器）Slide Adder (Work 024), an Addiator-type pocket adder (Addimax face) as one flat SVG
                       with a fading cover. Each slider has white teeth 0-9 and red teeth 10-19 on its left edge, digits in
                       the middle and carry holes on its right edge; the slot's hook leg sits over the neighbour's carry
                       holes (after US 1,596,108, Kübler and Meuter). A slider pushed past 9 shows a red dot (value 10) and
                       must be cleared by hand with a 0 stroke; 示範加入 does it for you. Inventors' timeline and sources on the page
                       The machine is an oblique projection, not 3D: the face is exactly the flat drawing (so dragging is
                       unchanged), the case is drawn D deep to the lower right with a soft shadow on the paper, the cover is
                       T thick so the left and top walls of each slot and window show, and the clearing lever stands out at
                       the top. Sliders are brushed steel with round holes along both edges. The figures below stay flat
                       line drawings.
                       During the lessons the body is drawn shorter (cmp, BT/BB in build) with four digits and an opaque
                       cover, so the whole object, its side faces and its shadow fit on a phone.
                       adder.js holds everything: the machine, five guided lessons that start on load (LESSONS: one idea each,
                       the target slot is boxed and the stylus path dotted, slow see-through replays, progress in the
                       viewer's browser, 跳過引導 to leave), practice questions with hints, and the three figures under the
                       machine (one slider, how red appears, the three steps of a carry) drawn by the same code
projects/clhs4bar/      redirect only: the old address of Horse Linkage, kept for worksheets already printed
images/                other images
projects/liuyao/        work page: 六爻卦盤 Liuyao Board (Work 025), six-line (najia) divination as a checkable rule system.
                       core.js is the engine (no DOM, also runs in Node): casting by three numbers, coins or hand, najia, eight
                       palaces, self/other lines, six relations, six animals, hidden lines, empty pair; month from the sun's
                       longitude, day changes at 23:00 (checked against lunar-python on 26,000 instants). Reading rules follow
                       the chapters of 增刪卜易 and each result carries its chapter name; the summary score is the page's own.
                       index.html is the page: lines drawn one by one on casting, coins that flip, board in a double-ruled
                       frame with relation arcs, a twelve-branch wheel (子丑 at the bottom, so 沖 is a diameter and 合 a
                       horizontal chord), the reading as one step per page (each step: what the step is for, a plain-language
                       paragraph built from the rules that fired, then the rules with a one-line gloss; sentences play one
                       by one while the matching line is drawn on the wheel, which stays pinned on phones), a block of text to copy to any AI
                       (board + the engine's reasons, never the score), per-line reading, manual choice of 用神, a cast log
                       kept in the viewer's browser (JSON export/import), share links as #g-<six lines>-<time>-<category>
projects/starbook-one/  work page: 赤道儀操作教室 STAR BOOK ONE Lab (Work 026). The STAR BOOK ONE controller (built from the AP manual,
                       Manual_AP_UGE: LCD, MOUNT and DISP. menus, 4-Speed, tracking, hemisphere, reverse keys, power, factory reset)
                       drives a three.js German equatorial mount under the real sky of Zhongli (24.96 N, 121.22 E). sky.json holds
                       Hipparcos stars to mag 8 and constellation lines from d3-celestial (Olaf Frohn, BSD-3), J2000, no precession.
                       The eyepiece (910 mm refractor + diagonal, 20 or 6 mm) and finder (6x, 7 degrees) are drawn on a canvas;
                       hand push drags the tube to a point on the sky. Seven guided steps, three challenges, model switch
                       (AP, AP-SM single-axis with DEC knob, SX2 at x999)
projects/scroll-saw/    work page: 線鋸機 Scroll Saw (Work 027). The classroom Makita MSJ401 as a three.js model (r128, plain script):
                       a schematic parallel-arm mechanism (crank, connecting rod, two arms, blade, rear rod) inside a body that
                       fades with a slider; three other types (C-arm, parallel link, spring return) as skeletons at the end of 機構.
                       Five parts on one page, in the order a student meets the machine: 認識 (part names, a find-the-part game),
                       機構 (four guided steps, then free play: tap a part for its name, hand-turn the crank), 開機前 (SVG figure with five items, three machine checks),
                       鋸切 (hand zones on the wood, feeding, turning, interior cuts, speed), 換鋸條 (eight steps for a pin-end
                       blade after the SJ401 manual, tooth direction switch).
                       Internal dimensions are schematic, the stroke is enlarged
projects/drill-press/   work page: 鑽床 Drill Press (Work 028). The classroom bench drill press as a three.js model (r128, plain script):
                       two stepped pulleys and a V-belt under a cover and head that fade with a slider, feed by rack and pinion, depth rod
                       with stop nuts. Five parts on one page: 認識 (part names, a find-the-part game), 機構 (five speeds, the whole
                       belt change played out, a speed picker by material and bit size), 開機前 (SVG figure with five items, seven machine
                       checks), 鑽孔 and 換鑽頭 (eight animated steps each, after the TB131 manual, with two wrong ways shown: key left in
                       the chuck, board held by hand). Speeds are the maker's; pulley sizes are estimated from the ratios.
projects/wood-lathe/    work page: 木工車床 Wood Lathe (Work 031). A bench-top (midi) wood lathe as a three.js model (r128, plain script),
                       not a specific model: hollow headstock that fades with a slider, two stepped pulleys and a belt, motor
                       lifted by a tension lever, tailstock with quill and live centre, banjo and tool rest. Turned work is
                       rebuilt each frame as min(square section, cut radius), so a blank goes from square to round to shaped.
                       Five parts on one page: 認識, 機構 (five speeds, rim speed picker, a catch with the rest too far away),
                       開機前 (SVG figure with a face shield, seven checks), 車削 (nine steps between centres, four tools) and
                       車木筆 (ten steps after common 7 mm slimline kits, from sawing to pressing the parts, with after-use
                       and care lists). Speeds are illustrative; pulley sizes are estimated from the ratios.
projects/sg90/          work page: SG90 伺服馬達 SG90 Micro Servo (Work 035), a scroll story with slide mode, a free 3D viewer,
                       an eight-step Onshape guide to the case (shellParts() also feeds the model and drawing 2),
                       film/ (a 30-second real-time three.js film with synthesised sound; #once plays it once inside
                       the page) and sg90-drawings.pdf. Interior parts and tooth counts are estimates.
projects/kalimba/       work page: 拇指琴 Tin-Can Kalimba (Work 036), a playable 3D kalimba with practice, quiz and tuning;
                       film/ (a 30-second real-time three.js film, portrait and landscape; #once plays it inside the
                       page, #once&from=4.8&to=10 plays one part, and part names link back to the page).
projects/esp-drone/     work page: ESP-Drone 組裝 ESP-Drone Assembly (Work 033). A three.js (r128) bench for Espressif's
                       ESP32-S2-Drone V1.2 in eleven steps: parts, snapping the panel, legs, motors, A/B props with a
                       test hover, battery, flashing and lights, pre-flight check, balance (motor shares from a moment
                       balance), a one-axis PID toy and checks (voltage, IMU traces, hardware list). index.html holds the
                       text sections; js/app.js the 3D bench and steps. Each step card has an 開源對應 drawer linking the
                       official docs and source files in espressif/esp-drone. Weights and board details are estimates.
../linkage/ (other repo)  Work 034: 四連桿放樣 Four-Bar Layout, at tosaint.com/linkage/ in the tosaint.github.io repo, not here.
                       This list only links to it; its plate image is linkage/img/plate.jpg in that repo.
```

```
profile.json + projects.json  →  main.js  →  work cards, index and CV  →  website
```

No framework, build step or template is used. The site is plain HTML, CSS and JavaScript.

## How to update the content

**Add a work.** Add one entry to `data/projects.json`:

```json
{
  "title": "Work title",
  "title_zh": "中文標題",
  "year": "2026",
  "status": "completed",
  "medium": ["Plywood"],
  "size": "180 × 180 × 18 cm",
  "award": "Selected, 2008 Taiwan International Wood Sculpture Competition",
  "summary": "One or two sentences about the work.",
  "image": "projects/work-name/img/line.svg",
  "image_style": "line",
  "link": "projects/work-name/"
}
```

- Works are numbered automatically in the order of the file, starting at 000, and the newest appears first on the page.
- `status` is one of `completed`, `in-progress` or `concept`.
- `size`, `award` and `role` are optional. `award` can also be a list, for more than one award.
- `"image_style": "line"` shows the image as a line drawing on the paper: its white background disappears, and in the dark theme the lines turn light. Leave it out for an ordinary photo.
- Add `"hidden": true` to keep an entry in the file but leave it off the page.

**Add a semester to the course schedule.** Add a new block at the top of `semesters` in `data/course.json`. The first block is shown open; older ones fold to a line.

**Edit the CV or about text.** Change `data/profile.json`. Education entries can have a short `note`, such as research interests.

HTML, CSS and JavaScript do not need to change for either of these.

**Work pages.** Each work page in `projects/` is its own small HTML page, made by hand, because each work needs a different set of photos and texts. The research page *Seen Through* is much longer, with sections, tables and references. Photos are saved again before upload, so they carry no location or camera data.

## Run it locally

The page loads its data with `fetch`, which browsers block for files opened directly from disk. Start a local server in the project folder:

```bash
python3 -m http.server
```

Then open http://localhost:8000.

## Deployment

The site is hosted on GitHub Pages (**Settings → Pages → Deploy from a branch**, branch `main`, folder `/ (root)`). Every push to `main` updates the live site after about a minute. The empty `.nojekyll` file tells GitHub Pages to serve the files as they are.

The domain `tosaint.com` was bought on Cloudflare. Its DNS points to GitHub Pages (four A records and a `www` CNAME, DNS only), and the custom domain is set in the home page repository. This repository is served under it at `/portfolio/`; the old address `tosaint.github.io/portfolio/` redirects there.

## Tools

- HTML, CSS and JavaScript, written for this site; fonts from Google Fonts (Noto Serif TC, IBM Plex)
- three.js and Google Apps Script for the *Seen Through* 3D study
- Git and GitHub for version control, GitHub Pages for hosting, Cloudflare for the domain
- Claude (an AI assistant) for design discussion and code

## Process

The site was developed with an AI assistant through many rounds of description, review and correction. It started as a dark "night gallery" with very large catalogue numbers. After comparing three sample directions for the home page (a quiet Japanese style, a Korean corner grid and a refined version of the first design), the quiet Japanese direction was chosen, and the portfolio was changed to the same paper colours and line drawings. Problems in the AI's output were corrected by reviewing screenshots: for example, the first line drawing of the chair looked too simple, so it was redrawn with the thickness of each steel tube. The commit history records each of these steps.
