/* ================= 第 6 單元：L298N 或 L293D =================
   同一套程式，換一顆驅動晶片。L293D 跨在主麵包板的溝上，第 1 腳在 e3（第 1～8 腳沿 e 列，第 9～16 腳沿 f 列折回來）。
   u6Lessons('l293d') 依 ALT293 改寫 6-1 的接線步驟；6-2 以後加的零件都一樣。延伸挑戰的接線用 RIG293 換掉 L298N 那幾條。 */
Object.assign(PARTS, {
  l293: { type: 'l293', c0: 1, name: ['L293D 晶片', 'L293D chip'] },
});
/* 照課堂 Tinkercad「5-1 超音波避障 L293D」的接法：晶片第 1 腳在 e1，第 11 欄是 GND、第 12 欄是 5V */
Object.assign(WIRES, {
  ma3: { from: 'a3', to: 'P:mot.A', color: 'red', lift: 10 },        // OUT1（第 3 腳）→ 馬達
  mb3: { from: 'a6', to: 'P:mot.B', color: 'cyan', lift: 6 },        // OUT2（第 6 腳）→ 馬達
  vU: { from: 'U:5V', to: 'a12', color: 'red' },                     // Arduino 5V → 第 12 欄
  v8: { from: 'd8', to: 'd12', color: 'red' },                       // VCC2（第 8 腳）→ 5V（課堂借 Arduino 5V）
  v16: { from: 'i1', to: 'c12', color: 'red', lift: 8 },             // VCC1（第 16 腳）→ 5V
  gU: { from: 'U:GND.2', to: 'a11', color: 'blue' },                 // Arduino GND → 第 11 欄
  g4: { from: 'c4', to: 'c11', color: 'cyan' },                      // GND（第 4 腳）
  g5: { from: 'b5', to: 'b11', color: 'cyan' },                      // GND（第 5 腳）
  g12: { from: 'h5', to: 'd11', color: 'cyan', lift: 4 },            // GND（第 12 腳）跨溝回第 11 欄
  g13: { from: 'g4', to: 'e11', color: 'cyan', lift: 2 },            // GND（第 13 腳）
  en3: { from: 'U:D11', to: 'b1', color: 'yellow', lift: 16 },       // D11 → EN1,2（第 1 腳）
  i13: { from: 'U:D6', to: 'c2', color: 'orange', lift: 12 },        // D6 → IN1（第 2 腳）
  i23: { from: 'U:D5', to: 'd7', color: 'pink', lift: 6 },           // D5 → IN2（第 7 腳）
});
const OVR293 = { btn: { pa1: 'e25', pa2: 'f25', pb1: 'e23', pb2: 'f23' }, bg: { from: 'j25', to: 'B-25' }, b2w: { from: 'j23' } };
const RIG293 = { drv: ['l293'], bat: [], ma: ['ma3'], mb: ['mb3'], bp: ['vU', 'v8', 'v16'], bn: [], cg: ['gU', 'g4', 'g5', 'g12', 'g13'], ena: ['en3'], in1: ['i13'], in2: ['i23'] };
function rig293(ids) { const out = []; for (const id of ids) for (const x of RIG293[id] || [id]) if (!out.includes(x)) out.push(x); return out; }

/* 從晶片第 1 腳那一側（a～e 那一邊）看，和 Tinkercad 的畫面同一個方向 */
const CAM293 = [[colX(6), 8, (rowZ('e') + rowZ('f')) / 2], 140, Math.PI + .15, 1.0];
const ALT293 = {
  '6-1': {
    lesson: { t: 'L293D 驅動馬達正轉', goal: '照課堂 Tinkercad 的接法，用 L293D 晶片讓 TT 減速馬達轉起來：EN 開關、IN1／IN2 決定方向。程式和 L298N 版一模一樣。', goale: 'Wire it as in the class Tinkercad and turn a TT gear motor with an L293D chip: EN switches it, IN1 and IN2 set the direction. The sketch is the same as for the L298N.' },
    steps: {
      0: { t: '插上 L293D 晶片：缺口朝左', te: 'Seat the L293D, notch to the left',
        p: [['L293D 晶片', 'L293D chip', 1]],
        d: '晶片有方向：一端有半圓形的缺口，缺口旁邊的小圓點就是第 1 腳。畫面是從晶片第 1 腳那一側看，和 Tinkercad 的圖同一個方向：缺口朝左、印字是正的，靠近自己這一排從左到右是第 1～8 腳，對面那一排從右到左是第 9～16 腳（逆時針數一圈）。跨過中間的溝插下去：第 1～8 腳插 e1～e8，第 9～16 腳插 f8～f1。', de: 'The chip has a direction: one end has a half-round notch, and the small dot beside it marks pin 1. The view is from the pin-1 side, the same way round as the Tinkercad picture: notch left and print upright, the near row is pins 1–8 left to right and the far row pins 9–16 right to left (count anticlockwise). Straddle the groove: pins 1–8 in e1–e8, pins 9–16 in f8–f1.',
        tb: { h: ['', '位置 where'], r: [['缺口、圓點 notch, dot', '左邊（第 1 欄那一端）'], ['第 1 腳 pin 1', 'e1：缺口旁、靠近自己'], ['第 8 腳 pin 8', 'e8：靠近自己那排的最右邊'], ['第 9 腳 pin 9', 'f8：對面那排的最右邊'], ['第 16 腳 pin 16', 'f1：缺口旁、對面那排']] },
        c: '晶片平平地壓到底，16 支腳都插進去，缺口在左。第 9～12 欄留空，等一下當 GND 和 5V 用。', ce: 'The chip sits flat with all sixteen legs in, notch on the left. Columns 9–12 stay free for GND and 5V.',
        w: '晶片插反（缺口朝右），電源腳和接地腳就對調了，通電可能燒掉。拔晶片要從兩端慢慢撬，腳很容易彎。', we: 'Reversed, notch to the right, the supply and ground pins swap places and it can burn at power-up. Lever it out gently from both ends; the legs bend easily.',
        add: ['l293'], remove: ['drv', 'bat'], mk: ['e1', 'e8', 'f8', 'f1'], lab: { e1: '第 1 腳', e8: '第 8 腳', f8: '第 9 腳', f1: '第 16 腳' }, cam: CAM293 },
      2: { t: '馬達線接 OUT1、OUT2', te: 'Motor leads to OUT1 and OUT2',
        p: [['杜邦線', 'jumpers', 2]],
        d: 'OUT1 是第 3 腳（e3），OUT2 是第 6 腳（e6）。從同一欄的 a3、a6 各拉一條線到馬達的兩個端子：紅線 a3、青色線 a6。', de: 'OUT1 is pin 3 (e3) and OUT2 is pin 6 (e6). From a3 and a6, in the same columns, run a wire to each motor terminal: red from a3, cyan from a6.',
        c: '兩條線都和晶片的腳在同一欄、同一半（a～e）。', ce: 'Both wires share a column and a half (a–e) with the chip’s legs.',
        w: '兩條線對調，轉向就會相反。轉錯方向時直接對調這兩條，不必改程式。', we: 'Swap the two and the motor turns the other way. If it runs backwards, swap them instead of changing code.',
        add: ['ma3', 'mb3'], mk: ['e3', 'e6', 'a3', 'a6'], lab: { e3: 'OUT1 · 3', e6: 'OUT2 · 6' }, cam: [[110, 16, -40], 280, Math.PI - .4, .8] },
      3: { t: '第 8、16 腳接 5V', te: 'Pins 8 and 16 to 5V',
        p: [['紅色杜邦線', 'red jumpers', 3]],
        d: 'L293D 有兩支電源腳：第 16 腳（VCC1）給晶片自己，第 8 腳（VCC2）給馬達。Arduino 的 5V 接 a12，第 12 欄就是 5V。d8（第 8 腳）接 d12；i1（第 16 腳那一欄的另一半）跨過溝接 c12。', de: 'The L293D has two supply pins: pin 16 (VCC1) for the chip and pin 8 (VCC2) for the motor. The Arduino’s 5V goes to a12, making column 12 the 5V column. d8 (pin 8) to d12; i1 (pin 16’s half of column 1) across the groove to c12.',
        c: '第 12 欄有三條紅線：Arduino 5V、第 8 腳、第 16 腳。', ce: 'Column 12 holds three red wires: the Arduino’s 5V, pin 8 and pin 16.',
        w: '這裡第 8 腳借 Arduino 的 5V，是課堂上偷懶的作法：模擬器裡轉得動，但實際上 USB 給的電流不夠，馬達一啟動 Arduino 可能就重開機。正式作品要把第 8 腳改接電池 ＋（電池 － 接 GND），像 L298N 版那樣。', we: 'Pin 8 borrows the Arduino’s 5V here, a classroom shortcut: it turns in the simulator, but real USB cannot supply the current and the Arduino may reset as the motor starts. A real build puts pin 8 on the battery’s + (battery − to GND), as in the L298N version.',
        add: ['vU', 'v8', 'v16'], mk: ['a12', 'd8', 'd12', 'i1', 'c12'], lab: { a12: '5V', d8: '第 8 腳', i1: '第 16 腳' }, cam: CAM293 },
      4: { t: '四支 GND 腳接地', te: 'All four GND pins to ground',
        p: [['藍色杜邦線', 'blue jumper', 1], ['青色杜邦線', 'cyan jumpers', 4]],
        d: 'Arduino 的 GND 接 a11，第 11 欄就是 GND。第 4 腳（c4）接 c11、第 5 腳（b5）接 b11；另一排的第 12 腳（h5）、第 13 腳（g4）跨過溝接 d11、e11。四支 GND 腳在晶片裡也是連在一起的，負責散熱；四支都接最保險。', de: 'The Arduino’s GND goes to a11, making column 11 the GND column. Pin 4 (c4) to c11 and pin 5 (b5) to b11; on the other row, pin 12 (h5) and pin 13 (g4) cross the groove to d11 and e11. The four GND pins are joined inside the chip and carry its heat away; wiring all four is safest.',
        c: '第 11 欄的 a～e 五個孔都插滿了：Arduino GND 和四支 GND 腳。', ce: 'All five holes a–e of column 11 are filled: the Arduino’s GND and the four GND pins.',
        w: '第 11、12 欄緊鄰，5V 和 GND 不要插錯欄，否則一通電就短路。', we: 'Columns 11 and 12 sit side by side; put 5V and GND in the wrong one and it shorts at power-up.',
        add: ['gU', 'g4', 'g5', 'g12', 'g13'], mk: ['a11', 'c4', 'b5', 'h5', 'g4'], lab: { a11: 'GND', c4: '第 4 腳', b5: '第 5 腳', h5: '第 12 腳', g4: '第 13 腳' }, cam: CAM293 },
      5: { t: '對照腳位', te: 'Check the pins',
        p: [],
        d: 'L293D 沒有跳帽，EN 腳直接接 Arduino。接控制線之前，先對一次這一課用到的腳位。', de: 'The L293D has no jumper; its EN pin goes straight to the Arduino. Before the control wires, check every pin this lesson uses.',
        tb: { h: ['腳 pin', '名稱 name', '孔 hole', '接到 goes to'], r: [['1', 'EN1,2', 'e1', 'D11（b1）'], ['2', 'IN1', 'e2', 'D6（c2）'], ['3', 'OUT1', 'e3', '馬達（a3）'], ['4、5', 'GND', 'e4、e5', '第 11 欄'], ['6', 'OUT2', 'e6', '馬達（a6）'], ['7', 'IN2', 'e7', 'D5（d7）'], ['8', 'VCC2', 'e8', '第 12 欄 5V'], ['12、13', 'GND', 'f5、f4', '第 11 欄'], ['16', 'VCC1', 'f1', '第 12 欄 5V']] },
        c: '每一支腳都找得到，而且和表上的孔一樣。', ce: 'Every pin found, in the hole the table gives.',
        w: '第 9、10、11、14、15 腳是第二顆馬達用的，這一課空著。', we: 'Pins 9, 10, 11, 14 and 15 serve a second motor and stay empty here.',
        enaOff: false, mk: ['e1', 'e2', 'e7', 'e8', 'f1'], lab: { e1: 'EN · 1', e2: 'IN1 · 2', e7: 'IN2 · 7', e8: 'VCC2 · 8', f1: 'VCC1 · 16' }, cam: CAM293 },
      6: { t: 'EN 接 D11，IN1、IN2 接 D6、D5', te: 'EN to D11, IN1 and IN2 to D6 and D5',
        p: [['杜邦線（公對公）', 'male–male jumpers', 3]],
        d: 'D11 → b1（第 1 腳 EN，黃）、D6 → c2（第 2 腳 IN1，橘）、D5 → d7（第 7 腳 IN2，粉紅）。顏色和 Tinkercad 一樣。D11 有 ~，之後可以用 analogWrite 調速。', de: 'D11 → b1 (pin 1, EN, yellow), D6 → c2 (pin 2, IN1, orange), D5 → d7 (pin 7, IN2, pink), the same colours as in Tinkercad. D11 has a ~, so analogWrite can set the speed later.',
        add: ['en3', 'i13', 'i23'], mk: ['b1', 'c2', 'd7', 'U:D11', 'U:D6', 'U:D5'], lab: { b1: 'EN', c2: 'IN1', d7: 'IN2', 'U:D11': 'D11', 'U:D6': 'D6', 'U:D5': 'D5' }, cam: [[20, 16, 0], 330, Math.PI + .1, .85] },
      7: { d: '接上 USB，上傳 6-1。程式和 L298N 版一行都沒改：IN1 LOW、IN2 HIGH 就正轉。', de: 'Plug in USB and upload 6-1. Not a line differs from the L298N version: IN1 LOW and IN2 HIGH turns it forward.',
        w: '馬達的電也是從 USB 來的（第 8 腳借 5V），所以轉得比較慢；實際做的時候 Arduino 可能會重開機。', we: 'The motor’s power also comes from USB (pin 8 on 5V), so it turns slowly, and a real Arduino may reset.' },
      12: { t: '驗證 5：L293D 吃掉的電壓', te: 'Check 5: the voltage the L293D costs',
        d: '回到全速，看轉速。L293D 裡的電晶體會吃掉約 2.4 V：5V 進去，馬達只拿到 2.6 V 左右，所以比 6-0「電池直接接馬達」慢很多。', de: 'Back to full speed; read the rpm. The L293D’s transistors cost about 2.4 V: from 5 V the motor gets about 2.6 V, much slower than the battery straight to the motor in 6-0.',
        c: '借 5V 約 90 rpm；第 8 腳改接電池約 136 rpm；L298N 約 146、電池直接接約 200 rpm。', ce: 'On 5V about 90 rpm; with pin 8 on the battery about 136; the L298N about 146, the battery alone about 200.',
        w: 'TT 馬達卡住時電流約 1.5 A，超過 L293D 的 0.6 A，晶片會過熱、自動斷電。這是換成 L298N 的主要原因。', we: 'A stalled TT motor draws about 1.5 A, beyond the L293D’s 0.6 A: the chip overheats and shuts down. That is the main reason for the L298N.' },
    },
  },
};
/* 預測題：L293D 版的馬達電從 USB 來，6-1 原本「關掉電池」那一題換掉 */
const PREDICT293 = {
  '6-1d': { q: ['經過 L293D 全速轉，會比 6-0 電池直接接馬達？', 'At full speed through the L293D, compared with 6-0’s battery straight to the motor, it is…'],
    o: [['比較快', 'faster'], ['一樣', 'the same'], ['比較慢', 'slower']], a: 2,
    act: ['執行，看轉速，再回 6-0 第 2 步執行比一比。', 'Run it, read the rpm, then run step 2 of 6-0 and compare.'],
    why: ['這裡馬達的電是 Arduino 的 5V，比電池低；L293D 又吃掉約 2.4 V。', 'The motor runs off the Arduino’s 5 V, less than the battery, and the L293D costs about 2.4 V more.'] },
  '6-1': { q: ['第 8 腳借 Arduino 的 5V，轉速會比 L298N 接電池時快還是慢？', 'With pin 8 on the Arduino’s 5V, is it faster or slower than the L298N on the battery?'],
    o: [['比較快', 'faster'], ['差不多', 'about the same'], ['比較慢', 'slower']], a: 2,
    act: ['執行，看轉速；再切到 L298N 版執行比一比。', 'Run it and read the rpm; then switch to the L298N and compare.'],
    why: ['5V 比電池的 7.4V 低，L293D 又吃掉約 2.4 V，馬達只拿到 2.6 V 左右。', '5 V is less than the battery’s 7.4 V, and the L293D costs about 2.4 V more, leaving the motor about 2.6 V.'] },
};
const U6_BASE = UNIT_LESSONS.U6;
function u6Lessons(drv) {
  if (drv !== 'l293d') return U6_BASE;
  return U6_BASE.map(l => {
    const a = ALT293[l.id]; if (!a) return l;
    return Object.assign({}, l, a.lesson, { steps: l.steps.map((s, i) => a.steps[i] ? Object.assign({}, s, a.steps[i]) : s) });
  });
}
