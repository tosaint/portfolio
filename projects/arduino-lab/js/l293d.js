/* ================= 第 6 單元：L298N 或 L293D =================
   同一套程式，換一顆驅動晶片。L293D 跨在主麵包板的溝上，第 1 腳在 e3（第 1～8 腳沿 e 列，第 9～16 腳沿 f 列折回來）。
   u6Lessons('l293d') 依 ALT293 改寫 6-1 的接線步驟；6-2 以後加的零件都一樣。延伸挑戰的接線用 RIG293 換掉 L298N 那幾條。 */
Object.assign(PARTS, {
  l293: { type: 'l293', c0: 3, name: ['L293D 晶片', 'L293D chip'] },
});
Object.assign(WIRES, {
  ma3: { from: 'a5', to: 'P:mot.A', color: 'red', lift: 10 },        // OUT1（第 3 腳）→ 馬達
  mb3: { from: 'a8', to: 'P:mot.B', color: 'black', lift: 6 },       // OUT2（第 6 腳）→ 馬達
  bp3: { from: 'P:bat.P', to: 'a10', color: 'red', bare: true, bend: [0, 12, 0] },   // 電池 ＋ → VCC2（第 8 腳）
  bn3: { from: 'P:bat.N', to: 'B-2', color: 'black', bare: true, bend: [0, 8, 0] },  // 電池 － → － 軌
  v3: { from: 'j3', to: 'B+3', color: 'red' },                       // VCC1（第 16 腳）→ ＋ 軌（5V）
  g3: { from: 'j7', to: 'B-7', color: 'blue' },                      // GND（第 12 腳）→ － 軌
  en3: { from: 'U:D11', to: 'a3', color: 'orange', lift: 16 },        // D11 → EN1,2（第 1 腳）
  i13: { from: 'U:D6', to: 'a4', color: 'white', lift: 12 },          // D6 → IN1（第 2 腳）
  i23: { from: 'U:D5', to: 'a9', color: 'grey', lift: 4 },            // D5 → IN2（第 7 腳）
});
const OVR293 = { btn: { pa1: 'e25', pa2: 'f25', pb1: 'e23', pb2: 'f23' }, bg: { from: 'j25', to: 'B-25' }, b2w: { from: 'j23' } };
const RIG293 = { drv: ['l293'], ma: ['ma3'], mb: ['mb3'], bp: ['bp3'], bn: ['bn3'], cg: ['g3', 'v3', 'p5v'], ena: ['en3'], in1: ['i13'], in2: ['i23'] };
function rig293(ids) { const out = []; for (const id of ids) for (const x of RIG293[id] || [id]) if (!out.includes(x)) out.push(x); return out; }

const CAM293 = [[colX(6.5), 8, (rowZ('e') + rowZ('f')) / 2], 120, .2, 1.05];
const ALT293 = {
  '6-1': {
    lesson: { t: 'L293D 驅動馬達正轉', goal: '用 L293D 晶片讓 TT 減速馬達轉起來：EN 開關、IN1／IN2 決定方向。程式和 L298N 版一模一樣。', goale: 'Turn a TT gear motor with an L293D chip: EN switches it, IN1 and IN2 set the direction. The sketch is the same as for the L298N.' },
    steps: {
      0: { t: '插上 L293D 晶片', te: 'Seat the L293D',
        p: [['L293D 晶片', 'L293D chip', 1]],
        d: 'L293D 跨在麵包板中間的溝上，16 支腳一邊 8 支：第 1～8 腳插 e3～e10，第 9～16 腳插 f10～f3。缺口和小圓點那一端是第 1 腳，朝向第 1 欄那一邊。跨過溝，左右兩排腳才不會被同一條金屬片接在一起。', de: 'The L293D straddles the groove, eight legs a side: pins 1–8 in e3–e10, pins 9–16 in f10–f3. The notch and dot mark pin 1, facing column 1. Across the groove, the two rows of legs are not joined by one clip.',
        c: '晶片平平地壓到底，16 支腳都插進去，沒有腳折到外面。', ce: 'The chip sits flat and all sixteen legs are in, none folded outside.',
        w: '晶片插反（缺口朝錯邊），電源腳就接錯了，通電可能燒掉。拔晶片要從兩端慢慢撬，腳很容易彎。', we: 'Reversed, notch the wrong way, the power pins land in the wrong place and it can burn at power-up. Lever it out gently from both ends; the legs bend easily.',
        add: ['l293'], remove: ['drv'], mk: ['e3', 'e10', 'f10', 'f3'], lab: { e3: '第 1 腳', e10: '第 8 腳', f10: '第 9 腳', f3: '第 16 腳' }, cam: CAM293 },
      2: { t: '馬達線接 OUT1、OUT2', te: 'Motor leads to OUT1 and OUT2',
        p: [['杜邦線', 'jumpers', 2]],
        d: 'OUT1 是第 3 腳（e5），OUT2 是第 6 腳（e8）。從同一欄的 a5、a8 各拉一條線到馬達的兩個端子：紅線 a5、黑線 a8。', de: 'OUT1 is pin 3 (e5) and OUT2 is pin 6 (e8). From a5 and a8, in the same columns, run a wire to each motor terminal: red from a5, black from a8.',
        c: '兩條線都和晶片的腳在同一欄、同一半（a～e）。', ce: 'Both wires share a column and a half (a–e) with the chip’s legs.',
        w: '紅黑對調，轉向就會相反。轉錯方向時直接對調這兩條，不必改程式。', we: 'Swap red and black and the motor turns the other way. If it runs backwards, swap these two instead of changing code.',
        add: ['ma3', 'mb3'], mk: ['e5', 'e8', 'a5', 'a8'], lab: { e5: 'OUT1 · 3', e8: 'OUT2 · 6' }, cam: [[110, 16, -40], 260, -.3, .8] },
      3: { t: '電池接第 8 腳（馬達電源）', te: 'Battery to pin 8, the motor supply',
        p: [['2 × 18650 電池盒', 'battery holder', 1]],
        d: 'L293D 有兩支電源腳：第 8 腳（VCC2）給馬達，第 16 腳（VCC1）給晶片自己。電池盒紅線接 a10（第 8 腳那一欄），黑線接下方的 － 軌。', de: 'The L293D has two supply pins: pin 8 (VCC2) for the motor and pin 16 (VCC1) for the chip itself. The battery’s red lead to a10, pin 8’s column; black to the lower − rail.',
        c: '紅線在第 10 欄，黑線在 － 軌。', ce: 'Red in column 10, black on the − rail.',
        w: '課堂上有時會偷懶：第 8 腳直接借 Arduino 的 5V，不接電池。在模擬器裡轉得動（但比較慢），實際上 USB 給的電流不夠，馬達一啟動 Arduino 可能就重開機。正式作品一定要接電池。', we: 'In class it is sometimes skipped: pin 8 borrows the Arduino’s 5V instead of a battery. It turns here (slowly), but real USB cannot supply the current, and the Arduino may reset as the motor starts. A real build needs the battery.',
        add: ['bat', 'bp3', 'bn3'], mk: ['a10', 'B-2'], lab: { a10: '電池 ＋ → 第 8 腳', 'B-2': '電池 －' }, cam: [[110, 14, 20], 260, -.25, .8] },
      4: { t: '晶片的 5V 和接地', te: 'The chip’s 5V and ground',
        p: [['紅色杜邦線', 'red jumpers', 2], ['藍色杜邦線', 'blue jumpers', 2]],
        d: 'UNO 的 5V 接下方 ＋ 軌、GND 接 － 軌。第 16 腳（f3）從 j3 接到 ＋ 軌，晶片才有電；第 12 腳（f7）從 j7 接到 － 軌。第 4、5、12、13 腳在晶片裡是連在一起的（也幫忙散熱），接一支就通，保險起見可以都接。', de: 'The UNO’s 5V to the lower + rail and GND to the − rail. Pin 16 (f3) goes from j3 to the + rail to power the chip; pin 12 (f7) from j7 to the − rail. Pins 4, 5, 12 and 13 are joined inside (they also carry heat away), so one is enough, though all four is safer.',
        c: '電池的 － 、Arduino 的 GND、晶片的 GND 都在同一排 － 軌上：這就是共地。', ce: 'The battery −, the Arduino’s GND and the chip’s GND all share the − rail: a common ground.',
        w: '最常漏掉的是第 16 腳：晶片沒有 5V，IN1、IN2 怎麼設都沒反應。', we: 'Pin 16 is the one most often missed: with no 5V the chip ignores IN1 and IN2.',
        add: ['pg', 'p5v', 'v3', 'g3'], mk: ['f3', 'j3', 'f7', 'j7'], lab: { f3: '第 16 腳 VCC1', f7: '第 12 腳 GND' }, cam: [[30, 10, 14], 330, -.1, .8] },
      5: { t: '對照腳位', te: 'Check the pins',
        p: [],
        d: 'L293D 沒有跳帽，EN 腳直接接 Arduino。接控制線之前，先對一次這一課用到的腳位。', de: 'The L293D has no jumper; its EN pin goes straight to the Arduino. Before the control wires, check every pin this lesson uses.',
        tb: { h: ['腳 pin', '名稱 name', '孔 hole', '接到 goes to'], r: [['1', 'EN1,2', 'e3', 'D11'], ['2', 'IN1', 'e4', 'D6'], ['3', 'OUT1', 'e5', '馬達紅線'], ['6', 'OUT2', 'e8', '馬達黑線'], ['7', 'IN2', 'e9', 'D5'], ['8', 'VCC2', 'e10', '電池 ＋'], ['12', 'GND', 'f7', '－ 軌'], ['16', 'VCC1', 'f3', '＋ 軌（5V）']] },
        c: '八支腳都找得到，而且和表上的孔一樣。', ce: 'All eight pins found, in the holes the table gives.',
        w: '第 9～15 腳是第二顆馬達用的，這一課空著。', we: 'Pins 9–15 serve a second motor and stay empty here.',
        enaOff: false, mk: ['e3', 'e4', 'e9', 'e10', 'f3'], lab: { e3: 'EN · 1', e4: 'IN1 · 2', e9: 'IN2 · 7', e10: 'VCC2 · 8', f3: 'VCC1 · 16' }, cam: CAM293 },
      6: { t: 'EN 接 D11，IN1、IN2 接 D6、D5', te: 'EN to D11, IN1 and IN2 to D6 and D5',
        p: [['杜邦線（公對公）', 'male–male jumpers', 3]],
        d: 'D11 → a3（第 1 腳 EN，橘）、D6 → a4（第 2 腳 IN1，白）、D5 → a9（第 7 腳 IN2，灰）。D11 有 ~，之後可以用 analogWrite 調速。', de: 'D11 → a3 (pin 1, EN, orange), D6 → a4 (pin 2, IN1, white), D5 → a9 (pin 7, IN2, grey). D11 has a ~, so analogWrite can set the speed later.',
        add: ['en3', 'i13', 'i23'], mk: ['a3', 'a4', 'a9', 'U:D11', 'U:D6', 'U:D5'], lab: { a3: 'EN', a4: 'IN1', a9: 'IN2', 'U:D11': 'D11', 'U:D6': 'D6', 'U:D5': 'D5' } },
      7: { d: '接上 USB、打開電池開關，上傳 6-1。程式和 L298N 版一行都沒改：IN1 LOW、IN2 HIGH 就正轉。', de: 'Plug in USB, switch the battery on and upload 6-1. Not a line differs from the L298N version: IN1 LOW and IN2 HIGH turns it forward.' },
      12: { t: '驗證 5：L293D 吃掉的電壓', te: 'Check 5: the voltage the L293D costs',
        d: '回到全速。看轉速，和 6-0「電池直接接馬達」比一比。L293D 裡的電晶體比 L298N 吃掉更多電壓（約 2.4 V），電流也只能到約 0.6 A。', de: 'Back to full speed. Compare the rpm with 6-0, battery straight to the motor. The L293D’s transistors cost more than the L298N’s (about 2.4 V), and it handles only about 0.6 A.',
        c: '經過 L293D 約 136 rpm；L298N 約 146、直接接電池約 200 rpm。第 8 腳借 Arduino 5V 的話只剩約 70 rpm。', ce: 'Through the L293D about 136 rpm; the L298N about 146, the battery alone about 200. With pin 8 on the Arduino’s 5V, about 70.',
        w: 'TT 馬達卡住時電流約 1.5 A，超過 L293D 的 0.6 A，晶片會過熱、自動斷電。這是換成 L298N 的主要原因。', we: 'A stalled TT motor draws about 1.5 A, beyond the L293D’s 0.6 A: the chip overheats and shuts down. That is the main reason for the L298N.' },
    },
  },
};
const U6_BASE = UNIT_LESSONS.U6;
function u6Lessons(drv) {
  if (drv !== 'l293d') return U6_BASE;
  return U6_BASE.map(l => {
    const a = ALT293[l.id]; if (!a) return l;
    return Object.assign({}, l, a.lesson, { steps: l.steps.map((s, i) => a.steps[i] ? Object.assign({}, s, a.steps[i]) : s) });
  });
}
