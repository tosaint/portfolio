# Arduino 3D 零件庫 · Shared Arduino parts

Shared by every Arduino page on tosaint.com: Work 020 Arduino 接線實驗室 (`projects/arduino-lab/`) and Work 017 Arduino 循線避障車 (`projects/uno-rover/`).
Live catalogue of every part: `projects/shared/arduino/demo.html`.

## Files

| File | What it is | Global |
|---|---|---|
| `parts3d.js` | three.js scene, orbit camera, and every 3D part | `Scene3D`, plus `P`, `BB`, `UNO`, `colX`, `rowZ`, `holePos`, `holeName`, `UNO_PINS` |
| `circuit.js` | Nets from the real holes; the hardware a sketch talks to (pins, LEDs, buzzer, servo, HC-SR04, L298N + motor, analog inputs) | `Circuit` |
| `interp.js` | Runs Arduino C/C++ sketches line by line in virtual time | `Interp` |
| `../vendor/qrcode.min.js` | QR code generator (Kazuhiko Arase, MIT) | `qrcode` |

Load order: three.js **r128** from cdnjs, then `interp.js`, `parts3d.js`, `circuit.js`. Classic `<script>` tags, no modules, no build step.

```html
<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"></script>
<script src="../shared/arduino/parts3d.js"></script>
<script>
  const S = Scene3D.init(canvas, stageDiv, { desk: true, uno: true, breadboard: true, lab: false });
  const led = S.build.led({ a: 'c27', k: 'c26', color: 'red' }); S.partsGroup.add(led.group);
  // every frame: S.render(dtSeconds)
</script>
```

`init` must run before any `S.build.*` (it creates the materials).

**Pages with their own renderer and scene** (Work 017) call `Scene3D.kit()` instead: it creates the materials and textures without a canvas, and every `S.build.*` then returns parts in millimetres for you to add to your own scene (017 holds each part in a group scaled by 0.001 because it works in metres). `Scene3D.envMap(renderer)` returns the soft studio reflection the metal parts need; set it as `scene.environment`. Options: `desk` (cutting mat), `uno`, `breadboard`, `lab` (ultrasonic obstacle board and ruler).
Other members: `S.render(dt)`, `S.resize()`, `S.focus(target, r, theta, phi)`, `S.project(vec3)`, `S.ray(pointerEvent)`, `S.marker(vec3)`, `S.clearMarkers()`, `S.setWireGrow(wire, 0..1)`, `S.scene`, `S.camera`, `S.root`, `S.partsGroup`, `S.uno`, `S.ledON/ledL/ledTX/ledRX` (board LED materials), `S.hooks = { down, drag, up, hover }` for pointer picking.

## Conventions

- Units are **millimetres**; y is up. The UNO sits left (centre x = −47.5), the breadboard right (centre x = 40).
- **Breadboard** = the 400-hole boards used in class: 30 columns, rows a–e / f–j, one + / − rail pair on each long side, rails continuous. **Column 1 is on the right when row a is at the back** (as printed on the class boards).
- Hole ids: `a1`…`j30`; rails `T+n` / `T-n` (back pair, + outermost) and `B+n` / `B-n` (front pair, − outermost), where n is the nearest column; UNO pins `U:D0`…`U:D13`, `U:A0`…`U:A5`, `U:5V`, `U:3V3`, `U:GND.1` (top) / `U:GND.2`, `U:GND.3` (power header), `U:VIN`. Part sockets `P:<partId>.<socket>`.
- Pins used across the class lessons: Trig D10, Echo D9, buzzer D8, LED D7, servo D3, button D2, L298N ENA D11 / IN1 D6 / IN2 D5, photoresistor A0, potentiometer A1.

## Parts (`S.build.*`)

| Builder | Spec | Returns |
|---|---|---|
| `uno` UNO R4 WiFi | none (sits at its usual place, centre x = −47.5) | |
| `hc` HC-SR04 | `{ cols:[4 columns], row, face:-1 }` on the breadboard, or `{ x, y, z, rot }` anywhere (transducers toward +z before `rot`) | `pins` (hole ids, or pin tips in the part's frame), `faceZ`, `cx`, `sy` |
| `led` | `{ a, k, color:'red'|'green'|'yellow'|'blue'|'white' }` | `mat`, `spr`, `light` (glow) |
| `res` | `{ a, b, ohm }` (colour bands follow ohm) | |
| `buzzer` (active) | `{ p, n }` | `waves`, set `.on` |
| `btn` 6×6 | `{ pa1, pa2, pb1, pb2 }` straddling the groove | `cap`, `capY` |
| `ldr` photoresistor | `{ a, b }` | `shade` |
| `pot` potentiometer | `{ a, w, b }` | `knob` |
| `servo` SG90 | `{ x, z, rot, cx, cz }` (body, then 3-pin plug) | `horn`, `gate`, `sockets: SIG VCC GND` |
| `drv` L298N | `{ x, z, rot }` | `sockets: OUT1 OUT2 OUT3 OUT4 V12 GND V5 ENA IN1 IN2 IN3 IN4 ENB`, `jumperA`, `jumperB`, `pled` |
| `mot` TT motor + wheel | `{ x, z, rot, stand }` (`stand: false` drops the wooden block, for a motor on a chassis) | `wheel`, `axle`, `sockets: A B` |
| `bat` 2×18650 holder | `{ x, z, rot }` | `sockets: P N`, `knob` |
| `wire` jumper | `{ from, to, color, lift, bend:[x,y,z], bare }`, plus a map of built parts for `P:` sockets; or a free route `{ pts:[[x,y,z]…], ends:[a, b], color, r }` where each end is `'pin'` (into a socket), `'sock'` (onto a pin), `'bare'` or `'none'` | `tube`, `mat`, `curve`, `mid` |

Every builder returns `{ group, … }`; add `group` to `S.partsGroup`. Colours are sRGB and are linearised for you.

## Running a sketch

```js
const circ = Circuit.build(parts, wires, id => id.startsWith('P:') ? id : holePos(id).key);
const hw = new Circuit.HW(circ, { usb: true, onSerial: (text, t) => {}, distance: () => 20 /* cm */ });
const m = new Interp.Machine(Interp.compile(code), hw);   // compile throws Interp.CErr { line, zh, en }
m.run(m.t + dtSeconds * 1e6);                              // virtual microseconds
const out = hw.outputs(dtMicroseconds);                    // { partId: { on, b, angle, v … } }
```

`parts` = `[{ id, type, pins: { name: holeId | 'P:id.SOCK' } }]`, `wires` = `[{ from, to, loose }]`. See `projects/arduino-lab/js/app.js` for a full page.

## Changing a part

Edit `parts3d.js` here, then check `demo.html` and `projects/arduino-lab/` both still look right, and bump the `?v=` query on the script tags of the pages that load it.
