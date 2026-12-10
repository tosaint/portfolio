/* ================= 課程資料 Lesson data: unit 5, ultrasonic ================= */
const HEAD = `  digitalWrite(10, LOW);                     // 淨空確保訊號乾淨
  delayMicroseconds(2);
  digitalWrite(10, HIGH);                    // 發出超音波
  delayMicroseconds(10);
  digitalWrite(10, LOW);                     // 停止發射
  long d = pulseIn(9, HIGH) * 0.034 / 2;     // 聲波來回/2 計算距離
  Serial.println(d);                         // 把距離d印到監控視窗`;
const SET = (extra) => `void setup() {
  Serial.begin(9600);      // 序列埠監控視窗
  pinMode(10, OUTPUT);     // trig輸出：發出超音波
  pinMode(9, INPUT);       // echo輸入：接收回波${extra || ''}
}`;
const CODE = {
'5-0': `//超音波測距 Vcc接5V,Trig接D10,Echo接D9,GND接GND

${SET()}
void loop() {                                // 超音波類似蝙蝠
${HEAD}

  delay(100);                                // 等0.1秒再量下一次
}`,
'5-1': `${SET(`
  pinMode(8, OUTPUT);      // 有源蜂鳴器`)}
void loop() {                                // 超音波類似蝙蝠
${HEAD}

  digitalWrite(8, LOW);
  if (d < 10) digitalWrite(8, HIGH);         // 小於9公分就嗶
  //if (d < 5) digitalWrite(8, LOW);         // 小於4公分不嗶

  delay(100);                                // 等0.1秒再量下一次
}`,
'5-2': `${SET(`
  pinMode(8, OUTPUT);      // 蜂鳴器
  pinMode(7, OUTPUT);      // LED`)}
void loop() {                                // 超音波類似蝙蝠
${HEAD}

  if (d <= 10) {             // < 10cm警示
  //if (d < 10 && d > 3) {   // 9－4cm警示
    digitalWrite(8, HIGH);   // 蜂鳴器響
    digitalWrite(7, HIGH);   // LED亮
  } else {
    digitalWrite(8, LOW);
    digitalWrite(7, LOW);
  }
  delay(100);                                // 等0.1秒再量下一次
}`,
'5-3': `${SET(`
  pinMode(8, OUTPUT);      // 蜂鳴器
  pinMode(7, OUTPUT);      // LED`)}
void loop() {                                // 超音波類似蝙蝠
${HEAD}

  if (d <= 10) {             // 固定速度警示
    digitalWrite(8, HIGH);   // 蜂鳴器響
    digitalWrite(7, HIGH);   // LED亮
    delay(100);

    digitalWrite(8, LOW);
    digitalWrite(7, LOW);
    delay(300);              // 改成 500、200、50毫秒 有什麼不同
    //delay(d * 10);         // 越靠近障礙物，發聲間隔越短，聲音越急促
  } else {
    digitalWrite(8, LOW);
    digitalWrite(7, LOW);
  }
  delay(100);                                // 等0.1秒再量下一次
}`,
'5-4': `#include <Servo.h>
Servo clhs;

${SET(`
  pinMode(8, OUTPUT);      // 蜂鳴器
  pinMode(7, OUTPUT);      // LED

  clhs.attach(3);          // 伺服馬達clhs
  clhs.write(0);           // 閘門關閉 0度`)}
void loop() {
${HEAD}

  if (d <= 10) {             // 閘門設計
    clhs.write(90);          // 開門
    digitalWrite(8, HIGH);   // 嗶
    digitalWrite(7, HIGH);   // LED亮
    delay(100);
    digitalWrite(8, LOW);
  } else {
    clhs.write(0);           // 關門
    digitalWrite(7, LOW);
  }
  delay(100);                // 等0.1秒再量下一次
}`
};
CODE['6-1'] = `// L298N 驅動 TT 減速馬達：ENA 接 D11、IN1 接 D6、IN2 接 D5
void setup() {
  pinMode(11, OUTPUT);     // ENA：馬達開關（也可以控制速度）
  pinMode(6, OUTPUT);      // IN1
  pinMode(5, OUTPUT);      // IN2
}
void loop() {
  digitalWrite(11, HIGH);  // 打開馬達
  digitalWrite(6, LOW);    // IN1 LOW
  digitalWrite(5, HIGH);   // IN2 HIGH：正轉
  //digitalWrite(6, HIGH); // 反轉：IN1、IN2 對調
  //digitalWrite(5, LOW);
}`;
CODE['6-2'] = `// 正轉 2 秒 → 停 → 反轉 2 秒（燈亮、嗶嗶）→ 停
void setup() {
  pinMode(11, OUTPUT);     // ENA
  pinMode(6, OUTPUT);      // IN1
  pinMode(5, OUTPUT);      // IN2
  pinMode(8, OUTPUT);      // 蜂鳴器
  pinMode(7, OUTPUT);      // LED
  digitalWrite(11, HIGH);  // 打開馬達
}
void loop() {
  digitalWrite(6, LOW);    // 正轉
  digitalWrite(5, HIGH);
  delay(2000);

  digitalWrite(6, LOW);    // 停止：IN1、IN2 一樣
  digitalWrite(5, LOW);
  delay(500);

  digitalWrite(6, HIGH);   // 反轉，像倒車一樣提醒
  digitalWrite(5, LOW);
  digitalWrite(7, HIGH); digitalWrite(8, HIGH); delay(500);
  digitalWrite(7, LOW);  digitalWrite(8, LOW);  delay(500);
  digitalWrite(7, HIGH); digitalWrite(8, HIGH); delay(500);
  digitalWrite(7, LOW);  digitalWrite(8, LOW);  delay(500);

  digitalWrite(6, LOW);    // 停止
  digitalWrite(5, LOW);
  delay(500);
}`;
CODE['6-3'] = `// 超音波避障：前方 > 10 cm 正轉前進，<= 10 cm 反轉後退
void setup() {
  Serial.begin(9600);
  pinMode(11, OUTPUT);     // ENA
  pinMode(6, OUTPUT);      // IN1
  pinMode(5, OUTPUT);      // IN2
  pinMode(10, OUTPUT);     // Trig
  pinMode(9, INPUT);       // Echo
  digitalWrite(11, HIGH);  // 打開馬達
}
void loop() {
  digitalWrite(10, LOW);
  delayMicroseconds(2);
  digitalWrite(10, HIGH);
  delayMicroseconds(10);
  digitalWrite(10, LOW);
  long d = pulseIn(9, HIGH) * 0.034 / 2;     // 聲波來回/2 計算距離
  Serial.println(d);

  if (d > 10) {
    digitalWrite(6, LOW);    // 正轉前進
    digitalWrite(5, HIGH);
  } else {
    digitalWrite(6, HIGH);   // 反轉後退
    digitalWrite(5, LOW);
  }
  delay(100);
}`;
CODE['6-4'] = `// 避障警示（一種設計）：遠 → 全速；30 cm 內 → 減速、燈慢閃；10 cm 內 → 倒車、快嗶
void setup() {
  Serial.begin(9600);
  pinMode(11, OUTPUT);     // ENA（PWM 調速）
  pinMode(6, OUTPUT);      // IN1
  pinMode(5, OUTPUT);      // IN2
  pinMode(10, OUTPUT);     // Trig
  pinMode(9, INPUT);       // Echo
  pinMode(8, OUTPUT);      // 蜂鳴器
  pinMode(7, OUTPUT);      // LED
}
void loop() {
  digitalWrite(10, LOW);
  delayMicroseconds(2);
  digitalWrite(10, HIGH);
  delayMicroseconds(10);
  digitalWrite(10, LOW);
  long d = pulseIn(9, HIGH, 30000) * 0.034 / 2;  // 最多等 30 ms，量不到是 0
  Serial.println(d);

  if (d > 30 || d == 0) {           // 遠方或量不到：全速前進
    analogWrite(11, 255);
    digitalWrite(6, LOW);  digitalWrite(5, HIGH);
    digitalWrite(7, LOW);  digitalWrite(8, LOW);
  } else if (d > 10) {              // 30 cm 內：減速，燈慢慢閃
    analogWrite(11, 130);
    digitalWrite(6, LOW);  digitalWrite(5, HIGH);
    digitalWrite(7, (millis() / 300) % 2);
    digitalWrite(8, LOW);
  } else {                          // 10 cm 內：倒車，燈亮、快嗶
    analogWrite(11, 200);
    digitalWrite(6, HIGH); digitalWrite(5, LOW);
    digitalWrite(7, HIGH);
    digitalWrite(8, (millis() / 100) % 2);
  }
  delay(50);
}`;
/* code variants the steps can load */
const VARIANT = {
  '5-3b': CODE['5-3'].replace('    delay(300);              // 改成 500、200、50毫秒 有什麼不同\n    //delay(d * 10);', '    //delay(300);            // 改成 500、200、50毫秒 有什麼不同\n    delay(d * 10);  '),
  '5-3c': CODE['5-3'].replace('    delay(300);              // 改成 500、200、50毫秒 有什麼不同\n    //delay(d * 10);', '    //delay(300);            // 改成 500、200、50毫秒 有什麼不同\n    delay(d * 10);  ').replace('if (d <= 10) {             // 固定速度警示', 'if (d <= 30) {             // 門檻放寬到 30 cm'),
  '5-3d': CODE['5-3'].replace('    delay(300);              // 改成 500、200、50毫秒 有什麼不同\n    //delay(d * 10);', '    //delay(300);            // 改成 500、200、50毫秒 有什麼不同\n    delay(d * 10);  ').replace('if (d <= 10) {             // 固定速度警示', 'if (d > 0 && d <= 30) {    // 先排除 0：0 代表沒量到')
    .replace('long d = pulseIn(9, HIGH) * 0.034 / 2;     // 聲波來回/2 計算距離', 'long d = pulseIn(9, HIGH, 30000) * 0.034 / 2;  // 最多等 30 ms'),
};
/* 6-1 的驗證：每一支只改 loop 裡的一兩行，對照 6-0 的原理 */
const V61 = loop => CODE['6-1'].replace(/void loop\(\) \{[\s\S]*\}$/, 'void loop() {\n' + loop + '\n}');
Object.assign(VARIANT, {
  '6-1r': V61('  digitalWrite(11, HIGH);  // 打開馬達\n  digitalWrite(6, HIGH);   // IN1 HIGH\n  digitalWrite(5, LOW);    // IN2 LOW：反轉'),
  '6-1s': V61('  digitalWrite(11, HIGH);  // 打開馬達\n  digitalWrite(6, LOW);    // IN1 LOW\n  digitalWrite(5, LOW);    // IN2 也 LOW：兩邊一樣'),
  '6-1e': V61('  digitalWrite(11, LOW);   // 關掉總開關\n  digitalWrite(6, LOW);    // IN1 LOW\n  digitalWrite(5, HIGH);   // IN2 HIGH：方向是正轉'),
  '6-1p': V61('  analogWrite(11, 130);    // ENA 用 PWM：130 / 255，大約一半的時間接通\n  digitalWrite(6, LOW);    // IN1 LOW\n  digitalWrite(5, HIGH);   // IN2 HIGH：正轉'),
  '6-1d': V61('  digitalWrite(11, HIGH);  // 打開馬達：全速\n  digitalWrite(6, LOW);    // IN1 LOW\n  digitalWrite(5, HIGH);   // IN2 HIGH：正轉\n  // 和 6-0「電池直接接馬達」比一比轉速'),
});
/* improved versions: guard against 0 and don't wait a whole second */
function improve(code) {
  return code.replace('long d = pulseIn(9, HIGH) * 0.034 / 2;     // 聲波來回/2 計算距離', 'long d = pulseIn(9, HIGH, 30000) * 0.034 / 2;  // 最多等 30 ms，量不到回傳 0')
    .replace('if (d < 10) digitalWrite(8, HIGH);', 'if (d > 0 && d < 10) digitalWrite(8, HIGH);')
    .replace(/if \(d <= 10\) \{ {13}/, 'if (d > 0 && d <= 10) {  ')
    .replace(/if \(d <= 10\) \{/, 'if (d > 0 && d <= 10) {')
    .replace('  if (d > 10) {\n', '  if (d > 10 || d == 0) {   // 0：30 ms 內沒有回波，當成前方空曠\n');
}

const PARTS = {
  us: { type: 'hc', cols: [16, 15, 14, 13], row: 'a', face: -1, name: ['HC-SR04 超音波', 'ultrasonic sensor'] },
  bz: { type: 'buzzer', p: 'e22', n: 'f22', name: ['有源蜂鳴器', 'active buzzer'] },
  led: { type: 'led', a: 'c27', k: 'c26', color: 'red', name: ['紅色 LED', 'red LED'] },
  r1: { type: 'res', a: 'e26', b: 'f26', ohm: 220, name: ['220Ω 電阻', 'resistor'] },
  sv: { type: 'servo', x: 128, z: -38, rot: 0, cx: 130, cz: 14, name: ['SG90 伺服馬達', 'servo'] },
};
const WIRES = {
  vcc: { from: 'B+13', to: 'e13', color: 'red' },
  gnd: { from: 'B-16', to: 'e16', color: 'blue' },
  trig: { from: 'U:D10', to: 'd14', color: 'green', lift: 4 },
  echo: { from: 'U:D9', to: 'd15', color: 'yellow', lift: 10 },
  p5v: { from: 'U:5V', to: 'B+28', color: 'red' },
  pg: { from: 'U:GND.2', to: 'B-29', color: 'blue' },
  wd8: { from: 'U:D8', to: 'b22', color: 'pink', lift: 18 },
  bzg: { from: 'j22', to: 'B-22', color: 'blue' },
  ledg: { from: 'j26', to: 'B-26', color: 'blue' },
  wd7: { from: 'U:D7', to: 'b27', color: 'purple', lift: 6 },
  sig: { from: 'U:D3', to: 'P:sv.SIG', color: 'orange', lift: 12 },
  sv5: { from: 'B+4', to: 'P:sv.VCC', color: 'red' },
  svg: { from: 'B-2', to: 'P:sv.GND', color: 'brown' },
};

/* step: t/te title, p parts [zh, en, n], d/de how, c/ce check, w/we watch out,
   add: part or wire ids, code: regexes to light in the sketch, mk: holes to mark, cam: [target, r, th, ph] */
const LESSONS_U5 = [
{ id: '5-0', t: '讀取超音波距離', te: 'Read the distance', tag: '例題', pts: '',
  goal: '讓 Arduino 每 0.1 秒量一次距離，印到序列埠監控視窗。', goale: 'Measure the distance every 0.1 s and print it to the Serial Monitor.',
  steps: [
  { intro: true, t: '超音波感測器是什麼', te: 'What an ultrasonic sensor is',
    p: [['HC-SR04 超音波', 'ultrasonic sensor', 1]],
    d: '板子上兩個圓筒，一個是喇叭（T，發射），一個是麥克風（R，接收）。它像蝙蝠一樣：發出一小段人耳聽不到的聲音（40 kHz），等聲音碰到東西彈回來，再算花了多久。聲音跑得越久，東西就越遠。', de: 'Two cylinders on the board: a speaker (T, transmit) and a microphone (R, receive). It works like a bat: it sends a short burst too high to hear (40 kHz), waits for the echo, and times it. The longer the sound travels, the farther the object.',
    c: '找到標著 T 和 R 的兩個圓筒。', ce: 'Find the two cylinders marked T and R.',
    w: '量得到的範圍大約 2 cm 到 4 m。布、海綿、斜面會把聲音吸掉或彈到別處，量不準。', we: 'It measures from about 2 cm to 4 m. Cloth, foam and slanted surfaces absorb or deflect the sound and spoil the reading.',
    add: ['us'], cam: [[30, 16, -14], 170, 2.75, .8] },
  { intro: true, t: '四支腳各是什麼', te: 'The four pins',
    p: [],
    d: 'VCC 和 GND 是電源：5V 和接地。Trig（觸發）是 Arduino 對它說「現在發射」的腳，所以對 Arduino 來說是輸出。Echo（回波）是它回話的腳：聲音出去時變 HIGH，聽到回音時變 LOW，對 Arduino 來說是輸入。', de: 'VCC and GND are power: 5V and ground. Trig is where the Arduino says “fire now”, so for the Arduino it is an output. Echo is where the sensor answers: it goes HIGH as the sound leaves and LOW when the echo returns, so for the Arduino it is an input.',
    c: '說出哪兩支是電源、哪一支是 Arduino 送出去的、哪一支是 Arduino 讀進來的。', ce: 'Say which two are power, which one the Arduino drives, and which one it reads.',
    w: 'Trig 和 Echo 接反是最常見的錯：程式照跑，距離永遠是 0。', we: 'Swapping Trig and Echo is the commonest mistake: the sketch runs and the distance is always 0.',
    mk: ['a13', 'a14', 'a15', 'a16'], lab: { a13: 'VCC 5V', a14: 'Trig → D10', a15: 'Echo → D9', a16: 'GND' }, cam: [[30, 14, -6], 170, .2, .8] },
  { intro: true, t: '怎麼把時間變成距離', te: 'Turning time into distance',
    p: [],
    d: '量一次距離固定是三個動作：Trig 給一個 10 微秒的 HIGH，叫它發射；用 pulseIn 量 Echo 維持 HIGH 多久，那就是聲音來回的時間；最後換算成公分。聲音每微秒走 0.034 cm，來回要除以 2。', de: 'One measurement is always three moves: a 10-microsecond HIGH on Trig to fire; pulseIn to time how long Echo stays HIGH, which is the round trip; then the sum in centimetres. Sound covers 0.034 cm a microsecond, and the round trip is halved.',
    tb: { h: ['程式 code', '意思 meaning'], r: [['`digitalWrite(10, HIGH);`', 'Trig：發射'], ['`delayMicroseconds(10);`', '維持 10 微秒'], ['`digitalWrite(10, LOW);`', '停止發射'], ['`pulseIn(9, HIGH)`', 'Echo 維持 HIGH 多久（微秒）'], ['`* 0.034 / 2`', '時間 × 音速 ÷ 2 ＝ 距離（cm）']] },
    c: '下面是 5-0 的程式，找出這三個動作各在哪幾行。', ce: 'Below is the 5-0 sketch. Find the lines for each of the three moves.',
    w: '例：Echo 維持 1176 微秒，1176 × 0.034 ÷ 2 ≈ 20 cm。', we: 'Example: Echo HIGH for 1176 microseconds gives 1176 × 0.034 ÷ 2 ≈ 20 cm.',
    code: ['digitalWrite\\(10, HIGH', 'delayMicroseconds\\(10', 'pulseIn'], cam: [[30, 16, -14], 170, 2.75, .8] },
  { t: '認識零件與麵包板', te: 'The parts and the breadboard',
    p: [['UNO R4 WiFi', '', 1], ['麵包板', 'breadboard', 1], ['HC-SR04', '', 1], ['杜邦線', 'jumper wires', 6]],
    d: '麵包板中間有一條溝。上半的 a–e、下半的 f–j，同一欄（同一個數字）的五個孔在板子裡是相通的；最外側標紅藍線的兩排是電源軌，整排相通。', de: 'A groove runs down the middle. Holes a–e of one column are joined inside, and so are f–j. The outer rows marked red and blue are power rails, joined along their length.',
    c: '轉動畫面，找到第 13 到 16 欄，和下方紅色 ＋、藍色 － 兩排電源軌。', ce: 'Turn the view and find columns 13–16 and the red + and blue − rails at the front.',
    w: '中間溝槽兩邊不相通。電源軌的紅藍線只是標示，接上什麼才決定它是 5V 還是 GND。', we: 'The two sides of the groove are not joined. The red and blue lines are only labels: what you wire to a rail makes it 5V or GND.',
    remove: ['us'], cam: [[-2, 6, 6], 330, 0, .74], strips: true },
  { t: '插上 HC-SR04', te: 'Plug in the HC-SR04',
    p: [['HC-SR04 超音波', 'ultrasonic sensor', 1]],
    d: '四支腳插進 a13 到 a16，兩個探頭朝後方，像倒車雷達朝向車尾。從我們這一面（背面）看，由左到右是 GND、Echo、Trig、VCC。', de: 'Push the four legs into a13–a16 with the two transducers facing away, like a parking sensor at the back of a car. From our side, the back, the pins read GND, Echo, Trig, VCC from left to right.',
    c: '四支腳都插到底，模組站直不歪。', ce: 'All four legs are fully in and the module stands straight.',
    w: '從正面和背面看，腳位的順序剛好相反。一定先看板子上的印字再接線，不要只照著別人的圖記位置。', we: 'The pin order reverses between front and back. Read the printing on the board before you wire, rather than copying positions from a picture.',
    add: ['us'], mk: ['a16', 'a15', 'a14', 'a13'], lab: { a16: 'GND', a15: 'Echo', a14: 'Trig', a13: 'VCC' }, cam: [[30, 14, -6], 200, .25, .85] },
  { t: 'VCC 接到 ＋ 軌', te: 'VCC to the + rail',
    p: [['紅色杜邦線', 'red jumper', 1]],
    d: '紅線一端插 e13，和 VCC 在同一欄；另一端插下方的 ＋ 軌。', de: 'One end of a red wire in e13, the same column as VCC; the other end in the front + rail.',
    c: 'e13 和 a13 在同一欄，所以紅線已經接到 VCC。', ce: 'e13 shares a column with a13, so the red wire now reaches VCC.',
    w: '不能和腳插在同一個孔；同一欄的其他四個孔都可以用。', we: 'A wire cannot share a hole with a leg; any of the other four holes in that column works.',
    add: ['vcc'], mk: ['e13', 'B+13'], lab: { e13: 'e13 · VCC', 'B+13': '＋ 軌' }, cam: [[44, 10, 4], 160, .15, .78] },
  { t: 'GND 接到 － 軌', te: 'GND to the − rail',
    p: [['藍色杜邦線', 'blue jumper', 1]],
    d: '藍線一端插 e16（GND 那一欄），另一端插最外側的 － 軌。', de: 'A blue wire from e16, the GND column, to the outermost − rail.',
    c: '紅線在 ＋、藍線在 －，兩條沒有插在同一排。', ce: 'Red on +, blue on −, not on the same rail.',
    w: '紅、藍只是習慣，但習慣很重要：電源一律紅色、接地一律藍色或黑色，檢查時一眼就看得出來。', we: 'Colours are only a habit, but a useful one: power always red, ground always blue or black, so a check takes one glance.',
    add: ['gnd'], mk: ['e16', 'B-16'], lab: { e16: 'e16 · GND', 'B-16': '－ 軌' }, cam: [[40, 10, 4], 160, .1, .78] },
  { t: 'Trig 接 D10', te: 'Trig to D10',
    p: [['綠色杜邦線', 'green jumper', 1]],
    d: '綠線從 d14（Trig 那一欄）接到 Arduino 的 D10。Trig 是「發射」，由 Arduino 送出訊號，所以程式寫 pinMode(10, OUTPUT)。', de: 'A green wire from d14, the Trig column, to D10. Trig fires the pulse, so the Arduino drives it: pinMode(10, OUTPUT).',
    c: '綠線插在 Arduino 上方那排的 ~10。', ce: 'The green wire sits in ~10 on the Arduino’s top header.',
    w: 'D10 和 D9 只差一格，很容易插錯一格；對著板子上的印字確認。', we: 'D10 and D9 are side by side and easy to swap; check against the printing.',
    add: ['trig'], mk: ['d14', 'U:D10'], lab: { d14: 'd14 · Trig', 'U:D10': 'D10' }, code: ['pinMode\\(10', 'digitalWrite\\(10'], cam: [[0, 12, -12], 230, 0, .8] },
  { t: 'Echo 接 D9', te: 'Echo to D9',
    p: [['黃色杜邦線', 'yellow jumper', 1]],
    d: '黃線從 d15（Echo 那一欄）接到 D9。Echo 是「回波」，Arduino 要讀它，所以 pinMode(9, INPUT)，再用 pulseIn(9, HIGH) 量它維持多久。', de: 'A yellow wire from d15, the Echo column, to D9. Echo carries the return, so the Arduino reads it: pinMode(9, INPUT), then pulseIn(9, HIGH) times how long it stays high.',
    c: '綠線在 D10、黃線在 D9，和程式裡的數字一致。', ce: 'Green on D10 and yellow on D9, matching the numbers in the sketch.',
    w: 'Trig 和 Echo 接反，Echo 永遠等不到訊號，距離會一直是 0。', we: 'Swap Trig and Echo and Echo never sees a pulse: the distance stays at 0.',
    add: ['echo'], mk: ['d15', 'U:D9'], lab: { d15: 'd15 · Echo', 'U:D9': 'D9' }, code: ['pinMode\\(9', 'pulseIn\\(9'], cam: [[0, 12, -12], 230, 0, .8] },
  { t: 'UNO 的 5V、GND 接上電源軌', te: 'The UNO’s 5V and GND to the rails',
    p: [['紅色杜邦線', 'red jumper', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: 'UNO 下方 POWER 那排：5V 接 ＋ 軌、GND 接 － 軌。電源軌通電之後，接在上面的零件就都有電。電源線最後接，是好習慣。', de: 'On the UNO’s POWER header, 5V to the + rail and GND to the − rail. Every part on the rails is now powered. Power last is a good habit.',
    c: '5V 在 3.3V 的右邊一格，不要插到 3.3V。', ce: '5V is one to the right of 3.3V; don’t use 3.3V.',
    w: '5V 和 GND 碰在一起就是短路，電腦會切斷 USB。插 USB 前，再對一次紅線和藍線。', we: 'Touch 5V to GND and it is a short; the computer cuts the USB port. Check red and blue once more before plugging in.',
    add: ['p5v', 'pg'], mk: ['U:5V', 'U:GND.2', 'B+28', 'B-29'], lab: { 'U:5V': '5V', 'U:GND.2': 'GND', 'B+28': '＋', 'B-29': '－' }, cam: [[-20, 8, 22], 190, .1, .72] },
  { t: '接 USB、上傳、打開序列埠', te: 'USB, upload, Serial Monitor',
    p: [['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '接上 USB-C，上傳 5-0，打開序列埠監控視窗（IDE 右上角的放大鏡），鮑率選 9600。按「執行」就能在這裡跑同一支程式，拖曳後方的擋板看距離變化。', de: 'Plug in USB-C, upload 5-0 and open the Serial Monitor (the magnifier at the IDE’s top right) at 9600 baud. Press Run to run the same sketch here, and drag the board behind the sensor.',
    c: '每 0.1 秒出現一個數字；擋板靠近，數字變小。', ce: 'A number every 0.1 s, getting smaller as the board comes closer.',
    w: '鮑率不是 9600 會出現亂碼。數字一直是 0，多半是 Echo 線沒接好，或 Trig、Echo 接反。', we: 'Any baud rate but 9600 prints garbage. A steady 0 usually means a loose Echo wire, or Trig and Echo swapped.',
    usb: true, code: ['Serial\\.begin', 'Serial\\.println'], cam: [[-6, 10, -70], 400, .3, .82], run: true },
  ] },
{ id: '5-1', t: '超音波＋蜂鳴器 if', te: 'Sonar + buzzer, if', tag: '例題', pts: '',
  goal: '距離小於 10 cm 就嗶：認識 if。', goale: 'Beep under 10 cm: meet if.',
  steps: [
  { t: '插上有源蜂鳴器', te: 'Plug in the active buzzer',
    p: [['有源蜂鳴器', 'active buzzer', 1]],
    d: '蜂鳴器跨在中間溝槽上：＋（長腳，頂面有 ＋ 號）插 e22，－ 插 f22。跨溝槽，兩支腳才不會在同一欄被接在一起。', de: 'Straddle the groove: + (the longer leg, marked + on top) in e22, − in f22. Across the groove the legs stay on separate strips.',
    c: '＋ 號朝向 Arduino 那一側。', ce: 'The + faces the Arduino side.',
    w: '有源蜂鳴器通電就響；無源蜂鳴器要用 tone() 才會響。兩種長得很像，底部封膠、看不到電路板的是有源。', we: 'An active buzzer sounds on plain power; a passive one needs tone(). They look alike: the active one is sealed underneath, with no circuit board showing.',
    add: ['bz'], mk: ['e22', 'f22'], lab: { e22: '＋', f22: '－' }, cam: [[22, 10, 2], 150, -.15, .8] },
  { t: 'D8 接蜂鳴器 ＋', te: 'D8 to the buzzer’s +',
    p: [['粉紅色杜邦線', 'pink jumper', 1]],
    d: '粉紅線從 b22（＋ 那一欄）接到 D8。程式用 digitalWrite(8, HIGH) 讓它響、LOW 讓它停。', de: 'A pink wire from b22, the + column, to D8. digitalWrite(8, HIGH) sounds it; LOW stops it.',
    c: 'b22 和 e22 在同一欄（上半部）。', ce: 'b22 and e22 share a column on the upper half.',
    w: '不要接到 f–j 那半邊，那是 － 腳的欄位。', we: 'Not on the f–j half: that is the − leg’s column.',
    add: ['wd8'], mk: ['b22', 'U:D8'], lab: { b22: 'b22 · ＋', 'U:D8': 'D8' }, code: ['pinMode\\(8', 'digitalWrite\\(8'], cam: [[-5, 12, -12], 220, 0, .82] },
  { t: '蜂鳴器 － 接地', te: 'The buzzer’s − to ground',
    p: [['藍色杜邦線', 'blue jumper', 1]],
    d: '藍線從 j22（－ 那一欄）接到最外側的 － 軌。', de: 'A blue wire from j22, the − column, to the outer − rail.',
    c: '蜂鳴器兩腳：上半連 D8、下半連 GND。', ce: 'Upper leg to D8, lower leg to GND.',
    w: '－ 沒有接地，電流沒有回去的路，怎麼寫程式都不會響。', we: 'Without the − to ground the current has no way back, and no code will make it sound.',
    add: ['bzg'], mk: ['j22', 'B-22'], lab: { j22: 'j22 · －', 'B-22': '－ 軌' }, cam: [[22, 10, 10], 140, .1, .78] },
  { t: '上傳 5-1：if', te: 'Upload 5-1: if',
    p: [],
    d: 'loop 每一圈先把蜂鳴器關掉（LOW），距離小於 10 才打開（HIGH）。if 後面只有一行時，可以不加大括號。', de: 'Each loop switches the buzzer off, then on only when the distance is under 10. With a single line after if, the braces can be left out.',
    c: '擋板拉到 9 cm 以內會響，10 cm 就不響。', ce: 'It sounds at 9 cm and closer, and not at 10.',
    w: 'd 是整數（long），d < 10 代表 9 以下。把被註解的那行打開，試試「太近反而不響」。', we: 'd is a whole number (long), so d < 10 means 9 or less. Uncomment the next line to make it go quiet when very close.',
    code: ['if \\(d ?<', 'digitalWrite\\(8, ?LOW'], cam: [[0, 12, -70], 400, .35, .84], run: true },
  ] },
{ id: '5-2', t: '超音波＋蜂鳴器＋LED if else', te: 'Add an LED, if else', tag: '例題', pts: '',
  goal: '加上 LED，用 else 把燈和聲音關掉。', goale: 'Add an LED and use else to switch both off.',
  steps: [
  { t: '插上 LED', te: 'Plug in the LED',
    p: [['紅色 LED', 'red LED', 1]],
    d: '長腳（＋，陽極）插 c27、短腳（－，陰極）插 c26。', de: 'Long leg (+, anode) in c27, short leg (−, cathode) in c26.',
    c: '燈帽邊緣有一小段平的，那一邊是短腳。', ce: 'The rim has a flat spot on the short-leg side.',
    w: 'LED 有方向。接反不會壞，只是不會亮。', we: 'An LED has a direction. Reversed it won’t break; it just stays dark.',
    add: ['led'], mk: ['c27', 'c26'], lab: { c27: '長腳 ＋', c26: '短腳 －' }, cam: [[12, 10, 0], 120, -.2, .8] },
  { t: '220Ω 電阻跨過溝槽', te: 'A 220 Ω resistor across the groove',
    p: [['220Ω 電阻', 'resistor', 1]],
    d: '電阻一腳插 e26（和 LED 短腳同一欄），另一腳跨過溝槽插 f26。色環「紅紅棕金」就是 220Ω。', de: 'One leg in e26, the LED’s short-leg column; the other across the groove in f26. Red, red, brown, gold is 220 Ω.',
    c: '電阻兩腳在溝槽兩邊，不是同一半。', ce: 'The legs sit on opposite sides of the groove.',
    w: '沒有電阻，LED 電流太大會燒掉，也會讓 Arduino 的腳位過載。', we: 'Without it the current is too high: the LED burns out and the Arduino pin is overloaded.',
    add: ['r1'], mk: ['e26', 'f26'], lab: { e26: 'e26', f26: 'f26' }, cam: [[12, 10, 4], 110, -.15, .7] },
  { t: '電阻接地', te: 'Resistor to ground',
    p: [['藍色杜邦線', 'blue jumper', 1]],
    d: '藍線從 j26 接到 － 軌。電流路徑：D7 → LED → 電阻 → GND。', de: 'A blue wire from j26 to the − rail. The current runs D7 → LED → resistor → GND.',
    c: 'f26 和 j26 在同一欄（下半部）。', ce: 'f26 and j26 share a column on the lower half.',
    w: '電阻放在 LED 前面或後面都可以，只要串在同一條路上。', we: 'The resistor may go before or after the LED, as long as it is in the same path.',
    add: ['ledg'], mk: ['j26', 'B-26'], lab: { j26: 'j26', 'B-26': '－ 軌' }, cam: [[12, 10, 12], 120, -.1, .75] },
  { t: 'D7 接 LED 長腳', te: 'D7 to the LED’s long leg',
    p: [['紫色杜邦線', 'purple jumper', 1]],
    d: '紫線從 b27（長腳那一欄）接到 D7。', de: 'A purple wire from b27, the long-leg column, to D7.',
    c: '現在 D7 控制 LED、D8 控制蜂鳴器。', ce: 'D7 now drives the LED and D8 the buzzer.',
    w: '程式要記得加 pinMode(7, OUTPUT)，否則燈只會微微亮。', we: 'Remember pinMode(7, OUTPUT), or the LED glows only faintly.',
    add: ['wd7'], mk: ['b27', 'U:D7'], lab: { b27: 'b27 · ＋', 'U:D7': 'D7' }, code: ['pinMode\\(7', 'digitalWrite\\(7'], cam: [[-12, 12, -12], 220, 0, .82] },
  { t: '上傳 5-2：if else', te: 'Upload 5-2: if else',
    p: [],
    d: '條件成立：燈亮、蜂鳴器響。不成立：else 把兩個都關掉。有兩行以上要一起做，就用大括號包起來。', de: 'True: LED on and buzzer on. False: else switches both off. Two or more lines that belong together go inside braces.',
    c: '擋板 10 cm 以內，燈亮又響；拉遠就熄滅、安靜。', ce: 'Within 10 cm the LED lights and it beeps; further away both stop.',
    w: '試試看：把 <= 改成 <，擋板放在 10 cm 時還會響嗎？', we: 'Try it: change <= to <. Does it still sound at exactly 10 cm?',
    code: ['if \\(d <= 10', '\\} else \\{'], cam: [[0, 12, -70], 400, .35, .84], run: true },
  ] },
{ id: '5-3', video: [{ id: 'JXksshY0B5Q', t: '倒車雷達', te: 'Parking sensor' }], t: '倒車雷達', te: 'Parking sensor', tag: '練習', pts: '+1',
  goal: '同樣的接線，只改程式：讓嗶聲越近越急促。', goale: 'Same wiring, new code: beep faster the closer it gets.',
  steps: [
  { t: '上傳 5-3：固定節奏', te: 'Upload 5-3: a fixed rhythm',
    p: [],
    d: '不用加零件。10 cm 以內：嗶 0.1 秒、停 0.3 秒，一直重複。', de: 'No new parts. Within 10 cm: beep 0.1 s, pause 0.3 s, over and over.',
    c: '在「執行」裡直接拖動程式中的 300，改成 500、200、50，聽節奏的差別。', ce: 'In Run, drag the 300 in the sketch to 500, 200 or 50 and listen.',
    w: '整圈多了 0.4 秒的 delay，量距離的次數也跟著變少，反應會變慢。', we: 'The extra 0.4 s of delay also means fewer measurements, so it reacts more slowly.',
    code: ['delay\\(300', 'delay\\(100\\);\\s*$'], cam: [[0, 12, -70], 400, .35, .84], run: true },
  { t: '越近越急促：delay(d * 10)', te: 'Closer, faster: delay(d * 10)',
    p: [],
    d: '把 delay(300) 註解掉，打開 delay(d * 10)：距離越近，停頓越短。這一步已經幫你換好。', de: 'Comment out delay(300) and switch on delay(d * 10): the closer, the shorter the pause. This step has made the change.',
    c: '把擋板從 10 cm 慢慢推到 2 cm，嗶聲的間隔變短。', ce: 'Push the board from 10 cm to 2 cm and the gap between beeps shrinks.',
    w: '只有 d ≤ 10 才會進到這裡，所以 d × 10 只在 0 到 100 毫秒之間，聽起來差不多。下一步把門檻放寬。', we: 'Only d ≤ 10 gets here, so d × 10 only spans 0–100 ms and sounds much the same. The next step widens the range.',
    variant: '5-3b', code: ['delay\\(d \\* 10'], cam: [[0, 12, -70], 400, .35, .84], run: true },
  { t: '門檻放寬到 30 cm', te: 'Widen the range to 30 cm',
    p: [],
    d: '條件改成 d <= 30，delay(d * 10) 就能從 300 毫秒變到幾乎 0，像真的倒車雷達。', de: 'With d <= 30, delay(d * 10) runs from 300 ms down to almost nothing, like a real parking sensor.',
    c: '30 cm 時慢慢嗶，5 cm 時幾乎連續。', ce: 'Slow beeps at 30 cm, almost continuous at 5.',
    w: '可以再用 map(d, 0, 30, 20, 400) 把距離換成想要的節奏。', we: 'map(d, 0, 30, 20, 400) turns the distance into any rhythm you like.',
    variant: '5-3c', code: ['if \\(d <= 30'], cam: [[0, 12, -70], 400, .35, .84], run: true },
  { t: '先排除 0', te: 'Rule out 0 first',
    p: [],
    d: 'Echo 線鬆了或量不到時，pulseIn 會回傳 0，算出來 d = 0，程式以為「非常近」就一直叫。在「執行」勾選「Echo 線鬆脫」看看。這一步把條件改成 d > 0 && d <= 30，並讓 pulseIn 最多等 30 毫秒。', de: 'With Echo loose, pulseIn returns 0, so d = 0 and the sketch thinks something is very close and keeps beeping. Tick “Echo loose” in Run to see it. This step changes the test to d > 0 && d <= 30 and lets pulseIn wait at most 30 ms.',
    c: 'Echo 鬆脫時不再亂叫；序列埠印出 0，一看就知道是接線問題。', ce: 'A loose Echo no longer sets it off; Serial shows 0, which points to the wiring.',
    w: '沒加 30000 時，pulseIn 預設最多等 1 秒，整個程式每圈會卡住 1 秒。', we: 'Without the 30000, pulseIn waits up to a second by default and every loop freezes for that long.',
    variant: '5-3d', fault: true, code: ['d > 0', 'pulseIn\\(9, HIGH, 30000'], cam: [[0, 12, -70], 400, .35, .84], run: true },
  ] },
{ id: '5-4', video: [{ id: 'ZN9BDPe63-M', t: '超音波飲水機', te: 'Ultrasonic water dispenser' }, { id: 'Gdp5jxfhtXw', t: '伺服馬達 SG90', te: 'The SG90 servo' }], t: '自動閘門', te: 'Automatic gate', tag: '練習', pts: '+2 / +3',
  goal: '有人靠近，閘門打開、燈亮、嗶一聲；離開就關上。', goale: 'Someone comes near: the gate opens, the LED lights and it beeps; it closes when they leave.',
  steps: [
  { t: '放上 SG90 伺服馬達', te: 'Place the SG90 servo',
    p: [['SG90 伺服馬達', 'servo', 1], ['舵角', 'horn', 1]],
    d: '伺服馬達放在麵包板右後方，裝上雙臂舵角。它的三條線是一個母頭接頭，用杜邦線的公頭插進去。', de: 'Set the servo behind and to the right of the breadboard and fit the two-arm horn. Its three leads end in a female plug; jumper wires push into it.',
    c: '三條線的顏色：咖啡 GND、紅 5V、橘 訊號。', ce: 'Lead colours: brown GND, red 5V, orange signal.',
    w: '有些伺服馬達是黑、紅、白或黃，對應方式相同：深色是 GND，中間紅色是電源。', we: 'Some servos use black, red and white or yellow: the dark one is GND and red in the middle is power.',
    add: ['sv'], cam: [[108, 14, -14], 240, -.35, .8] },
  { t: '黏上冰棒棍當閘門', te: 'A lolly stick as the gate',
    p: [['冰棒棍', 'lolly stick', 1]],
    d: '在舵角上黏一支冰棒棍。先別黏死：上傳程式讓它轉到 0° 後，再對齊「關門」的方向。', de: 'Glue a lolly stick to the horn, but not yet for good: upload first so it turns to 0°, then line it up as “closed”.',
    c: '冰棒棍不會碰到桌面和麵包板。', ce: 'The stick clears the desk and the breadboard.',
    w: '伺服馬達有角度範圍（0–180°），用手硬轉會傷到齒輪。', we: 'The servo has a 0–180° range; forcing it by hand strips the gears.',
    gate: true, cam: [[130, 20, -50], 270, -.5, .72] },
  { t: '訊號：橘線接 D3', te: 'Signal: orange to D3',
    p: [['橘色杜邦線', 'orange jumper', 1]],
    d: '橘色杜邦線一端插進接頭的橘色那格，另一端插 D3。程式裡 clhs.attach(3) 的 3 就是這條線。', de: 'An orange jumper from the plug’s orange socket to D3. The 3 in clhs.attach(3) is this wire.',
    c: '杜邦線的顏色和伺服線的顏色對上。', ce: 'Jumper colour matches the servo lead.',
    w: '伺服的訊號線要接有 ~ 的 PWM 腳位最保險；Servo 函式庫用計時器產生訊號。', we: 'A ~ (PWM) pin is the safe choice for the signal; the Servo library drives it from a timer.',
    add: ['sig'], mk: ['U:D3'], lab: { 'U:D3': 'D3' }, code: ['attach\\(3', '#include'], cam: [[40, 14, 0], 330, 0, .78] },
  { t: '電源：紅線接 ＋ 軌', te: 'Power: red to the + rail',
    p: [['紅色杜邦線', 'red jumper', 1]],
    d: '紅色杜邦線從接頭中間的紅色那格，接到 ＋ 軌。', de: 'A red jumper from the middle (red) socket to the + rail.',
    c: '＋ 軌已經接在 UNO 的 5V。', ce: 'The + rail already comes from the UNO’s 5V.',
    w: '伺服轉動瞬間電流很大，USB 供電不足時 Arduino 會重開機；兩顆以上要外接電源。', we: 'The servo draws a surge as it moves; on weak USB power the Arduino may reset. Two or more need their own supply.',
    add: ['sv5'], mk: ['B+4'], lab: { 'B+4': '＋ 軌' }, cam: [[100, 8, 18], 160, -.3, .75] },
  { t: '接地：咖啡線接 － 軌', te: 'Ground: brown to the − rail',
    p: [['咖啡色杜邦線', 'brown jumper', 1]],
    d: '咖啡色杜邦線從接頭的咖啡色那格，接到 － 軌。', de: 'A brown jumper from the brown socket to the − rail.',
    c: '三條線：橘 D3、紅 ＋、咖啡 －。', ce: 'Three wires: orange D3, red +, brown −.',
    w: '伺服和 Arduino 要共地；分開供電時也要把兩邊的 GND 接在一起。', we: 'The servo and the Arduino must share ground, even on separate supplies.',
    add: ['svg'], mk: ['B-2'], lab: { 'B-2': '－ 軌' }, cam: [[100, 8, 18], 160, -.3, .75] },
  { t: '上傳 5-4：自動閘門', te: 'Upload 5-4: the gate',
    p: [],
    d: '#include <Servo.h> 載入函式庫，Servo clhs 建立一個伺服物件。10 cm 以內 write(90) 開門，否則 write(0) 關門。', de: '#include <Servo.h> loads the library and Servo clhs makes a servo object. Within 10 cm, write(90) opens; otherwise write(0) closes.',
    c: '擋板靠近：閘門轉到 90°、LED 亮、嗶一聲；拉遠：回到 0°。', ce: 'Board near: the gate swings to 90°, the LED lights and it beeps. Away: back to 0°.',
    w: '+3 的版本：自己加上警示聲的變化，例如開門前先嗶三聲。', we: 'For +3, add your own warning: three beeps before it opens, say.',
    code: ['clhs\\.write\\(90', 'clhs\\.write\\(0\\);\\s+//\\s*關'], cam: [[48, 14, -70], 500, .1, .84], run: true },
  ] },
];
Object.assign(PARTS, {
  drv: { type: 'drv', x: 122, z: -5, rot: -Math.PI / 2, name: ['L298N 馬達驅動板', 'motor driver'] },
  mot: { type: 'mot', x: 176, z: -74, rot: 0, name: ['TT 減速馬達＋輪子', 'TT gear motor'] },
  bat: { type: 'bat', x: 152, z: 56, rot: 0, name: ['18650 電池盒', 'battery holder'] },
});
Object.assign(WIRES, {
  ma: { from: 'P:mot.A', to: 'P:drv.OUT1', color: 'red', bare: true },
  mb: { from: 'P:mot.B', to: 'P:drv.OUT2', color: 'black', bare: true },
  bp: { from: 'P:bat.P', to: 'P:drv.V12', color: 'red', bare: true, bend: [0, 10, 0] },
  bn: { from: 'P:bat.N', to: 'P:drv.GND', color: 'black', bare: true, bend: [0, 10, 0] },
  cg: { from: 'B-3', to: 'P:drv.GND', color: 'blue' },
  ena: { from: 'U:D11', to: 'P:drv.ENA', color: 'orange', lift: 16 },
  in1: { from: 'U:D6', to: 'P:drv.IN1', color: 'white', lift: 10 },
  in2: { from: 'U:D5', to: 'P:drv.IN2', color: 'grey', lift: 4 },
});
CODE['6-0'] = `// 6-0 不用程式：電池直接接馬達
// 還沒有 Arduino，也還沒有 L298N
void setup() {
}

void loop() {
  delay(1000);   // 沒有事要做
}`;
Object.assign(WIRES, {
  mbp: { from: 'P:bat.P', to: 'P:mot.A', color: 'red', bare: true, bend: [0, 14, 0] },
  mbn: { from: 'P:bat.N', to: 'P:mot.B', color: 'black', bare: true, bend: [0, 14, 0] },
  mbpX: { from: 'P:bat.P', to: 'P:mot.B', color: 'red', bare: true, bend: [0, 14, 0] },
  mbnX: { from: 'P:bat.N', to: 'P:mot.A', color: 'black', bare: true, bend: [0, 14, 0] },
});
const CAM_DRV = [[122, 16, -5], 190, -.25, .62];
const LESSON_60 = { id: '6-0', t: '認識 TT 馬達與 L298N', te: 'Meet the TT motor and the L298N', tag: '例題', pts: '',
  goal: '接 Arduino 之前，先弄懂三件事：馬達怎麼轉、為什麼需要驅動板、程式的 HIGH／LOW 對應什麼動作。', goale: 'Before any Arduino wiring, three things: how the motor turns, why it needs a driver, and what HIGH and LOW make it do.',
  steps: [
  { t: 'TT 減速馬達是什麼', te: 'What a TT gear motor is',
    p: [['TT 減速馬達', 'TT gear motor', 1], ['輪子', 'wheel', 1]],
    d: '畫面上的外殼是透視的，看得到裡面。右邊銀色的是 130 直流馬達，每分鐘轉上萬圈但沒有力氣。馬達軸上的 8 齒小齒輪先帶動 26 齒的冠狀齒輪（轉向 90 度），再經過 9→36、16→28、14→30 三級，最後才到白色的 D 型輸出軸。每一級都是小齒輪帶大齒輪：轉得慢一點、力氣大一點。四級加起來是 1:48.75，所以叫 1:48 減速馬達。', de: 'The case is see-through here. The silver can on the right is a 130 DC motor: over ten thousand turns a minute, little force. The 8-tooth pinion on its shaft drives a 26-tooth crown gear (turning the drive through 90°), then three more stages, 9→36, 16→28 and 14→30, to the white D-shaped output shaft. Each stage is a small gear driving a large one: slower, stronger. Together they make 1:48.75, hence “1:48”.',
    wg: 'ttcase',
    tb: [{ title: ['一級一級減速', 'Stage by stage'], h: ['齒輪 gear', '齒數 teeth', '轉速 rpm'], r: [['馬達小齒輪 pinion', '8', '約 9,000'], ['冠狀齒輪 crown', '8 → 26', '約 2,800'], ['第二級 stage 2', '9 → 36', '約 700'], ['第三級 stage 3', '16 → 28', '約 400'], ['輸出軸 output', '14 → 30', '約 190']], cap: ['6 V、輪子帶一點負載時的轉速。轉速一級一級降下來，力氣就放大同樣的倍數。', 'Speeds at 6 V with a light load on the wheel. Each stage divides the speed and multiplies the force by the same amount.'] },
      { title: ['1:48、1:120、1:220 差在哪', '1:48, 1:120 and 1:220 compared'], h: ['', '1:48', '1:120', '1:220'], r: [['轉速 speed', '約 250 rpm', '約 100 rpm', '約 55 rpm'], ['力氣 force', '1 倍', '約 2.5 倍', '約 4.5 倍'], ['65 mm 輪子車速', '約 85 cm/秒', '約 34 cm/秒', '約 19 cm/秒'], ['適合 good for', '小車、循線、避障', '較重的車、爬坡', '轉盤、捲線、手臂']],
        cap: ['馬達本身一樣（每分鐘約一萬兩千轉），差在齒輪箱：轉速 ≈ 12000 ÷ 減速比。就像腳踏車變速，1:48 是輕檔，跑得快但上坡吃力；1:220 是重檔，很慢但推得動。數字是 6 V 空載的大約值，力氣因為齒輪摩擦，放大得比減速比少一些。三種外殼通常一樣，要看標籤分辨。', 'The motor inside is the same (about 12,000 rpm); the gearbox differs: speed ≈ 12000 ÷ ratio. Like bicycle gears, 1:48 is a light gear, quick but weak on hills; 1:220 a heavy one, slow but strong. Figures are rough, at 6 V with no load; friction in the extra gears means the force grows by less than the ratio. The cases usually look alike, so check the label.'] }],
    c: '輪子壓進白色的 D 型軸；馬達放在木塊上，輪子離開桌面。', ce: 'The wheel presses onto the white D-shaft; the motor sits on a block with the wheel off the desk.',
    w: '下一步按「執行」後，切到 1/10 或 1/100 慢動作，就看得到齒輪一級一級帶動。完整的拆解在下面的連結。', we: 'After pressing Run in the next step, slow to 1/10 or 1/100 to watch the gears drive one another. The full teardown is linked below.',
    link: ['../tt-motor/', 'TT 減速馬達拆解', 'TT gear motor teardown'],
    add: ['mot'], cam: [[168, 34, -70], 155, 3.75, .8] },
  { t: '電池直接接馬達', te: 'Battery straight to the motor',
    p: [['18650 電池盒', 'battery holder', 1]],
    d: '電池盒的紅線接馬達的一條線，黑線接另一條，打開電池盒的開關。現在沒有 Arduino，也沒有程式。馬達為什麼會轉：銀色外殼裡貼著兩塊磁鐵，中間的轉子繞著線圈；電刷把電池的電送進線圈，線圈變成電磁鐵，被磁鐵一推一拉就轉起來。按下面的按鈕看它轉。', de: 'Join the battery’s red lead to one motor lead and the black to the other, then switch the battery on. No Arduino and no code yet. Why it turns: two magnets line the silver can and the rotor in the middle carries coils; brushes feed the battery into the coils, which become electromagnets pushed and pulled round by the magnets. Press the button below to watch it run.',
    c: '輪子轉起來。記住它往哪一邊轉。', ce: 'The wheel turns. Remember which way.',
    w: '不要用手硬擋住輪子：馬達被卡住時電流會變得很大，會發燙。', we: 'Do not hold the wheel still: a stalled motor draws a large current and heats up.',
    add: ['bat', 'mbp', 'mbn'], cam: [[160, 16, -10], 430, .35, .8], run: true },
  { t: '兩條線對調：反轉', te: 'Swap the leads: reverse',
    p: [],
    d: '關掉電池，把馬達的兩條線對調，再打開。', de: 'Switch off, swap the motor’s two leads, and switch on again.',
    c: '輪子往反方向轉。', ce: 'The wheel turns the other way.',
    w: '直流馬達的方向由電流方向決定。等一下的 L298N 做的就是這件事：照訊號幫你「對調這兩條線」，不用動手。', we: 'A DC motor’s direction follows the current’s. That is the L298N’s whole job: swapping these two leads for you, on a signal.',
    remove: ['mbp', 'mbn'], add: ['mbpX', 'mbnX'], cam: [[160, 16, -10], 430, .35, .8], run: true },
  { t: '為什麼需要 L298N', te: 'Why an L298N',
    p: [['L298N 模組', 'motor driver', 1]],
    d: '剛才只能全速，要反轉還得動手換線。想改用程式控制，卻不能把馬達直接接到 Arduino 的腳位：一支腳位只給得出大約 20 mA，馬達要好幾百 mA。所以中間放一塊 L298N：Arduino 出主意（訊號），電池出力氣（電力），L298N 聽訊號，把電池的電送給馬達。', de: 'So far it was full speed only, and reversing meant rewiring by hand. Code could do both, but the motor cannot hang off an Arduino pin: a pin gives about 20 mA and the motor wants hundreds. An L298N goes between. The Arduino decides (signals), the battery supplies the muscle (power), and the L298N passes battery power to the motor as the signals say.',
    c: '三個角色：Arduino 送訊號、電池供電、L298N 當開關。', ce: 'Three roles: the Arduino signals, the battery powers, the L298N switches.',
    w: '馬達直接接 Arduino 腳位，輕則轉不動，重則燒壞那支腳位。', we: 'A motor straight on an Arduino pin will at best not turn, and at worst burn the pin out.',
    remove: ['mbpX', 'mbnX'], add: ['drv'], cam: CAM_DRV },
  { t: '板子上有什麼', te: 'What is on the board',
    p: [],
    d: '「L298N」其實是中間那顆黑色大晶片的名字，整塊紅色板子是幫它配好周邊的模組。晶片背後鎖著一大片鋁散熱片，因為它工作時會發燙。旁邊兩顆銀色圓筒是電容，馬達起動的瞬間幫忙穩住電壓。小小的黑色方塊是 5V 穩壓器，把電池的電降成 5V 給晶片自己用。電池接上，紅色電源燈就會亮。', de: '“L298N” is really the name of the big black chip in the middle; the red board is a module that gives it what it needs. A large aluminium heat sink is bolted behind the chip, because it runs hot. The two silver cans are capacitors that steady the voltage as the motor starts. The small black block is a 5V regulator, turning battery power into 5V for the chip itself. With the battery connected, the red power light comes on.',
    c: '轉動畫面，找到晶片、散熱片、兩顆電容、穩壓器、電源燈、ENA 跳帽。', ce: 'Turn the view and find the chip, heat sink, two capacitors, regulator, power light and ENA jumper.',
    w: '用了一陣子散熱片會燙，不要摸。電源燈不亮，先查電池開關和 +12V、GND 兩條線。', we: 'After a while the heat sink is hot: hands off. If the power light is dark, check the battery switch and the +12V and GND wires first.',
    mk: ['S:drv.jumper', 'S:drv.led', 'S:drv.reg', 'S:drv.cap', 'S:drv.chip', 'S:drv.sink'], lab: { 'S:drv.chip': 'L298N 晶片', 'S:drv.sink': '散熱片', 'S:drv.cap': '電容', 'S:drv.reg': '5V 穩壓器', 'S:drv.led': '電源燈', 'S:drv.jumper': 'ENA 跳帽' }, cam: CAM_DRV },
  { t: '原理：H 橋', te: 'How it works: the H-bridge',
    p: [],
    d: '晶片裡面是四個電子開關，排成英文字母 H 的形狀，馬達在中間那一橫。左上和右下接通，電流從左流到右；換成右上和左下接通，電流就從右流到左，馬達反轉。這和你剛才動手對調兩條線是同一件事，只是改由 IN1、IN2 的訊號來切換開關。按下面的按鈕試試看。', de: 'Inside the chip are four electronic switches laid out like a letter H, with the motor as the crossbar. Close top-left and bottom-right and current flows left to right; close top-right and bottom-left and it flows right to left, reversing the motor. It is exactly your swapping of the two leads, done by the IN1 and IN2 signals instead of by hand. Try the buttons below.',
    wg: 'hbridge',
    c: '把四種 IN1、IN2 的組合都按一遍，看哪兩個開關接通、電流往哪邊流。', ce: 'Press through all four combinations of IN1 and IN2: which two switches close, and which way the current goes?',
    w: '同一邊的上下兩個開關絕對不能同時接通，那樣電池會直接短路。晶片內部已經幫你擋掉了：IN1 是 HIGH 就只接上面，LOW 就只接下面。', we: 'The upper and lower switch on one side must never close together: that would short the battery. The chip rules it out for you: IN1 HIGH closes only the upper one, LOW only the lower.',
    cam: CAM_DRV },
  { t: '規格和限制', te: 'Ratings and limits',
    p: [],
    d: '一塊 L298N 裡有兩組 H 橋，所以可以同時控制兩顆馬達：一組用 ENA、IN1、IN2、OUT1、OUT2，另一組用 ENB、IN3、IN4、OUT3、OUT4。循線車的左輪和右輪就是各用一組。', de: 'One L298N holds two H-bridges, so it drives two motors at once: one with ENA, IN1, IN2, OUT1 and OUT2, the other with ENB, IN3, IN4, OUT3 and OUT4. A line-following car uses one for each wheel.',
    tb: { h: ['項目 item', '數值 value', '意思 meaning'], r: [['幾顆馬達 motors', '2 顆', '兩組 H 橋，各自獨立'], ['每組電流 current', '最大約 2 A', 'TT 馬達卡住時約 1.5 A，撐得住'], ['晶片吃掉的電壓 drop', '約 2 V', '7.4 V 的電池，到馬達只剩 5 V 多'], ['發熱 heat', '電流越大越燙', '所以要那一大片散熱片']] },
    c: '說出為什麼馬達轉得比「電池直接接」的時候慢一點。', ce: 'Say why the motor turns a little slower than it did straight off the battery.',
    w: '電壓被晶片吃掉一些是正常的，不是壞掉。', we: 'Losing some voltage in the chip is normal, not a fault.',
    cam: CAM_DRV },
  { t: 'L298N 的藍色端子：電源和輸出', te: 'The blue terminals: power and outputs',
    p: [],
    d: '藍色螺絲端子走大電流。+12V 和 GND 接電池（「12V」是上限，兩顆 18650 約 7.4 V 可以用）。OUT1、OUT2 接馬達的兩條線。另一邊的 OUT3、OUT4 是給第二顆馬達用的。', de: 'The blue screw terminals carry the heavy current. +12V and GND take the battery (“12V” is the limit; two 18650 cells at about 7.4 V are fine). OUT1 and OUT2 take the motor’s two leads. OUT3 and OUT4 opposite are for a second motor.',
    c: '在板子上找到 +12V、GND、OUT1、OUT2。', ce: 'Find +12V, GND, OUT1 and OUT2 on the board.',
    w: '+12V 旁邊還有一個 5V 端子：那是板子自己輸出的 5V，這幾課不用接。', we: 'Beside +12V is a 5V terminal: a 5V output from the board, not used in these lessons.',
    mk: ['P:drv.GND', 'P:drv.V12', 'P:drv.OUT1', 'P:drv.OUT2'], lab: { 'P:drv.V12': '+12V 電池紅', 'P:drv.GND': 'GND 電池黑', 'P:drv.OUT1': 'OUT1 馬達', 'P:drv.OUT2': 'OUT2 馬達' }, cam: CAM_DRV },
  { t: 'L298N 的排針：三支控制腳', te: 'The header: three control pins',
    p: [],
    d: '排針走小訊號，接 Arduino。ENA 是總開關：HIGH 才會動，之後也可以用 analogWrite 調速。IN1、IN2 決定方向。旁邊的 IN3、IN4、ENB 是第二顆馬達用的。', de: 'The header carries small signals from the Arduino. ENA is the master switch: HIGH to run, and later analogWrite for speed. IN1 and IN2 set the direction. IN3, IN4 and ENB alongside are for a second motor.',
    c: '找到 ENA、IN1、IN2。ENA 上原本套著一個黑色跳帽。', ce: 'Find ENA, IN1 and IN2. ENA comes with a black jumper cap on it.',
    w: '跳帽套著的時候，ENA 永遠是 HIGH（全速）。要用程式控制開關和速度，就要把它拔掉，6-1 會做。', we: 'With the cap on, ENA is always HIGH: full speed. To switch and dim from code it has to come off, which lesson 6-1 does.',
    mk: ['P:drv.IN2', 'P:drv.IN1', 'P:drv.ENA'], lab: { 'P:drv.ENA': 'ENA → D11', 'P:drv.IN1': 'IN1 → D6', 'P:drv.IN2': 'IN2 → D5' }, cam: CAM_DRV },
  { t: '程式和動作的對應', te: 'What the code makes it do',
    p: [],
    d: 'IN1 和 IN2 一高一低，馬達兩端就有電壓差，會轉；誰高誰低決定方向，就像剛才對調兩條線。兩個一樣，沒有電壓差，就停。ENA 是 LOW 的話，怎麼設都不動。', de: 'With IN1 and IN2 one HIGH and one LOW there is a voltage across the motor, and it turns; which is which sets the direction, like swapping the leads. Both the same, no voltage, and it stops. With ENA LOW nothing moves whatever they say.',
    tb: { h: ['ENA（D11）', 'IN1（D6）', 'IN2（D5）', '馬達 motor'], r: [['HIGH', 'LOW', 'HIGH', '正轉 forward'], ['HIGH', 'HIGH', 'LOW', '反轉 reverse'], ['HIGH', 'LOW', 'LOW', '停 stop'], ['HIGH', 'HIGH', 'HIGH', '停 stop'], ['LOW', '任意 any', '任意 any', '停 stop']],
      cap: ['每一格在程式裡就是一行，例如 `digitalWrite(6, LOW);`', 'Each cell is one line of code, such as `digitalWrite(6, LOW);`'] },
    c: '蓋住最右邊一欄，自己說出五種情況馬達會怎樣。', ce: 'Cover the last column and say what the motor does in each of the five rows.',
    w: '「正轉」是相對的。車子方向相反時，把馬達兩條線對調，或把程式裡 IN1、IN2 的 HIGH／LOW 對調，都可以。', we: '“Forward” is relative. If the car runs backwards, swap the motor leads, or swap HIGH and LOW for IN1 and IN2 in the code.',
    cam: CAM_DRV },
  { t: '整體接線：三組線', te: 'The whole hookup: three groups of wires',
    p: [],
    d: '把前面幾步合起來看。粗線走電力：電池 → L298N → 馬達。細線走訊號：Arduino 的 D11、D6、D5 → ENA、IN1、IN2。最後一條藍線把 Arduino 的 GND 和 L298N 的 GND 接在一起，叫做「共地」。6-1 會照這張圖，一條一條接。', de: 'The last few steps in one picture. Thick lines carry power: battery → L298N → motor. Thin lines carry signals: Arduino D11, D6 and D5 → ENA, IN1 and IN2. One more blue wire joins the Arduino’s GND to the L298N’s GND: the common ground. Lesson 6-1 wires it up line by line from this picture.',
    wg: 'wiring',
    c: '數一數：電力 4 條（電池 2、馬達 2）、訊號 3 條、共地 1 條，一共 8 條。', ce: 'Count them: four for power (two battery, two motor), three for signals and one common ground. Eight in all.',
    w: '最常漏掉的是共地那一條。HIGH、LOW 是「相對於 GND」的電壓，兩邊的 GND 沒接在一起，L298N 就看不懂 Arduino 的訊號。', we: 'The common ground is the one most often left out. HIGH and LOW are voltages measured against GND; without a shared ground the L298N cannot read the Arduino’s signals.',
    cam: [[122, 14, -5], 330, -.2, .7] },
  { t: 'L293D：之前用的晶片', te: 'The L293D: the chip used before',
    p: [],
    d: 'L293D 也是 H 橋，原理和 L298N 一樣，但它只有晶片本身，16 支腳直接插在麵包板上、跨過中間的溝槽。缺口朝上時，左上是第 1 腳，往下數到 8，再從右下的 9 往上數到 16。控制腳的名字對得起來：EN1,2 就是 ENA。它有兩支電源腳：第 16 腳接 5V，給晶片自己用；第 8 腳接電池，給馬達用。', de: 'The L293D is an H-bridge too, working just like the L298N, but it is only the chip: sixteen legs straight into the breadboard, straddling the groove. With the notch up, pin 1 is top left, counting down to 8, then from 9 at bottom right up to 16. The control pins match by name: EN1,2 is ENA. It has two supply pins: pin 16 takes 5V for the chip itself, and pin 8 takes the battery for the motor.',
    wg: 'l293d',
    tb: { h: ['L293D 腳位 pin', '接到 goes to', '對應 L298N'], r: [['1　EN1,2', 'D11', 'ENA'], ['2　IN1', 'D6', 'IN1'], ['7　IN2', 'D5', 'IN2'], ['3　OUT1', '馬達一條線', 'OUT1'], ['6　OUT2', '馬達另一條線', 'OUT2'], ['8　VCC2', '電池 ＋', '+12V'], ['16　VCC1', 'Arduino 5V', '（板上穩壓器自己做）'], ['4、5、12、13　GND', 'GND（電池 － 也接這裡）', 'GND']] },
    c: '程式一行都不用改：一樣是 D11、D6、D5。', ce: 'The code does not change by a line: still D11, D6 and D5.',
    w: '晶片方向插反（缺口朝錯邊），或第 8、16 腳接反，通電就可能燒掉。', we: 'Put the chip in backwards, notch the wrong way, or swap pins 8 and 16, and it can burn out at power-up.',
    cam: CAM_DRV },
  { t: '為什麼改用 L298N', te: 'Why move to the L298N',
    p: [],
    d: '兩個原理一樣、程式一樣，差別在「好不好接、撐不撐得住」。L293D 每一組最多 0.6 A，但 TT 馬達起動或被卡住時會衝到 1.5 A 左右，晶片會過熱、自動斷電，車子走走停停。再加上馬達線和電池線是軟線，插不進麵包板，得另外焊排針，上課時很容易鬆掉。L298N 模組用螺絲鎖線、有散熱片、端子旁邊印著名字，同樣的事比較不容易出錯。', de: 'Same principle, same code. The difference is how easily it wires up and how much it can take. An L293D gives 0.6 A a channel, yet a TT motor starting or stalled pulls around 1.5 A: the chip overheats, shuts itself off, and the car stutters. And motor and battery leads are soft wire that will not go into a breadboard without soldered pins, which work loose in class. The L298N module clamps wires under screws, has a heat sink, and prints each terminal’s name, so the same job goes wrong less often.',
    tb: { h: ['', 'L293D', 'L298N 模組'], r: [['每組電流 current', '0.6 A', '2 A'], ['散熱 cooling', '沒有散熱片', '有散熱片'], ['馬達線、電池線', '要焊排針插麵包板，易鬆', '螺絲端子鎖住'], ['容易接錯的地方', '晶片方向、兩支電源腳', '端子有印字，共地別漏'], ['缺點 downside', '撐不住 TT 馬達卡住', '體積大，會吃掉約 2 V']] },
    c: '說出換成 L298N 的兩個理由。', ce: 'Give two reasons for the change.',
    w: 'L298N 也不是沒有缺點：比較大、比較耗電。做小車時這些可以接受。', we: 'The L298N has its own costs: it is bigger and wastes more power. For a small car those are acceptable.',
    cam: CAM_DRV },
  ] };
const LESSONS_U6 = [LESSON_60,
{ id: '6-1', video: [{ id: '5cyuTqyFSpU', t: '陀螺小車', te: 'Spinning-top car' }], t: 'L298N 驅動馬達正轉', te: 'Drive the motor forward', tag: '例題', pts: '',
  goal: '用 L298N 讓 TT 減速馬達轉起來：ENA 開關、IN1／IN2 決定方向。', goale: 'Turn a TT gear motor with an L298N: ENA switches it, IN1 and IN2 set the direction.',
  steps: [
  { t: '放好 L298N', te: 'Place the L298N',
    p: [['L298N 模組', 'motor driver', 1]],
    d: 'L298N 放在麵包板右邊。接下來照 6-0 看過的三組腳位，一組一組接：輸出接馬達、電源接電池、控制接 Arduino。', de: 'The L298N sits to the right of the breadboard. Next come the three groups from lesson 6-0, one at a time: outputs to the motor, power to the battery, control to the Arduino.',
    c: '找到板子上的 OUT1、OUT2、+12V、GND、ENA、IN1、IN2。', ce: 'Find OUT1, OUT2, +12V, GND, ENA, IN1 and IN2 on the board.',
    w: '還不熟這塊板子的話，先回 6-0 看端子和排針各是什麼。', we: 'If the board is still unfamiliar, go back to 6-0 for what each terminal and pin is.',
    add: ['drv'], cam: [[110, 14, 0], 210, -.3, .8] },
  { t: '馬達裝上輪子、架高', te: 'Wheel on, motor propped up',
    p: [['TT 減速馬達', 'TT gear motor', 1], ['輪子', 'wheel', 1], ['木塊', 'block', 1]],
    d: '輪子壓進 D 型軸，馬達放在木塊上，讓輪子離開桌面。馬達的兩條線先焊好。', de: 'Press the wheel onto the D-shaft and rest the motor on a block so the wheel clears the desk. Solder the two leads first.',
    c: '用手轉輪子，順順的、不會卡。', ce: 'The wheel turns freely by hand.',
    w: '測試時一定先架空，不然一上傳車子就衝下桌。', we: 'Always test propped up, or the car drives off the desk the moment it uploads.',
    add: ['mot'], cam: [[160, 24, -60], 200, -.45, .8] },
  { t: '馬達線接 OUT1、OUT2', te: 'Motor leads to OUT1 and OUT2',
    p: [['馬達導線', 'motor leads', 2], ['小一字起子', 'screwdriver', 1]],
    d: '轉鬆端子上的螺絲，紅線插 OUT1、黑線插 OUT2，再鎖緊。', de: 'Loosen the terminal screws, red into OUT1 and black into OUT2, then tighten.',
    c: '輕拉導線，不會被拉出來。', ce: 'A gentle tug doesn’t pull the leads out.',
    w: '紅黑對調，轉向就會相反。轉錯方向時直接對調這兩條，不必改程式。', we: 'Swap red and black and the motor turns the other way. If it runs backwards, swap these two instead of changing code.',
    add: ['ma', 'mb'], cam: [[135, 20, -45], 160, -.35, .78] },
  { t: '電池盒接 +12V、GND', te: 'Battery to +12V and GND',
    p: [['2 × 18650 電池盒', 'battery holder', 1]],
    d: '電池盒的紅線接 +12V、黑線接 GND。兩顆 18650 約 7.4 V，「12V」是這個端子能接的上限，不是一定要 12 V。', de: 'Battery red to +12V and black to GND. Two 18650s give about 7.4 V; “12V” is the most this terminal accepts, not a requirement.',
    c: '打開電池盒開關，L298N 的紅色電源燈會亮。', ce: 'Switch the holder on and the L298N’s red power LED lights.',
    w: '不要接到 +5V 端子，那是輸出。4 顆 AA 只有約 6 V，經過 L298N 會再掉約 2 V，馬達會很無力。', we: 'Not the +5V terminal: that one is an output. Four AAs give about 6 V; the L298N drops about 2 V more and the motor turns weakly.',
    add: ['bat', 'bp', 'bn'], cam: [[125, 14, 20], 220, -.25, .78] },
  { t: '共地：GND 接在一起', te: 'Shared ground',
    p: [['藍色杜邦線', 'blue jumper', 2]],
    d: 'UNO 的 GND 接麵包板 － 軌，再從 － 軌拉一條線到 L298N 的 GND 端子，和電池的黑線鎖在一起。', de: 'The UNO’s GND to the − rail, then a wire from the − rail into the L298N’s GND terminal, clamped together with the battery’s black lead.',
    c: 'L298N 的 GND 同時接到電池負極和 Arduino。', ce: 'The L298N’s GND reaches both the battery minus and the Arduino.',
    w: '沒有共地，IN1、IN2 的 HIGH、LOW 沒有共同的參考，馬達會不轉或亂轉。這是最常漏掉的一條線。', we: 'Without a shared ground the HIGH and LOW on IN1 and IN2 have no common reference, and the motor stalls or misbehaves. It’s the wire most often forgotten.',
    add: ['pg', 'cg'], mk: ['U:GND.2', 'B-29', 'B-3'], lab: { 'U:GND.2': 'GND', 'B-29': '－', 'B-3': '－ 軌' }, cam: [[30, 10, 10], 330, -.1, .78] },
  { t: '拔掉 ENA 跳帽', te: 'Pull the ENA jumper',
    p: [['ENA 跳帽', 'jumper cap', 1]],
    d: 'ENA 上的黑色跳帽讓馬達永遠全速。拔掉它，才能用 Arduino 的 D11 控制開關和速度。', de: 'The black cap on ENA keeps the motor at full speed. Pull it off so the Arduino’s D11 can switch it and set its speed.',
    c: 'ENA 只剩下一支針。跳帽收好，之後不用 Arduino 控制時可以插回去。', ce: 'ENA is a single pin now. Keep the cap: put it back when you don’t need speed control.',
    w: 'ENA 拔掉卻沒有接線，馬達就不會轉。', we: 'Pull the cap without wiring ENA and the motor won’t turn.',
    enaOff: true, cam: [[105, 14, 2], 120, -.6, .7] },
  { t: 'ENA 接 D11，IN1、IN2 接 D6、D5', te: 'ENA to D11, IN1 and IN2 to D6 and D5',
    p: [['杜邦線（母對公）', 'female–male jumpers', 3]],
    d: '母頭套在 L298N 的針上，公頭插 Arduino：ENA → D11（橘）、IN1 → D6（白）、IN2 → D5（灰）。D11 有 ~，之後可以用 analogWrite 調速。', de: 'Female ends on the L298N pins, male ends in the Arduino: ENA → D11 (orange), IN1 → D6 (white), IN2 → D5 (grey). D11 has a ~, so analogWrite can set the speed later.',
    c: '三條線和程式裡的 11、6、5 對上。', ce: 'The three wires match 11, 6 and 5 in the sketch.',
    w: 'IN1 和 IN2 一個 HIGH、一個 LOW 才會轉；兩個一樣就是停止（煞車）。', we: 'The motor turns only when one of IN1/IN2 is HIGH and the other LOW; the same on both means stop.',
    add: ['ena', 'in1', 'in2'], mk: ['U:D11', 'U:D6', 'U:D5'], lab: { 'U:D11': 'D11 · ENA', 'U:D6': 'D6 · IN1', 'U:D5': 'D5 · IN2' }, code: ['pinMode\\((11|6|5),', 'digitalWrite\\((11|6|5),'], cam: [[30, 16, -10], 360, 0, .8] },
  { t: '接 USB、上傳 6-1', te: 'USB, upload 6-1',
    p: [['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '接上 USB、打開電池開關，上傳 6-1。按「執行」看程式和輪子：IN1 LOW、IN2 HIGH 就正轉。', de: 'Plug in USB, switch the battery on and upload 6-1. Press Run to watch the code and the wheel: IN1 LOW and IN2 HIGH turns it forward.',
    c: '輪子一直往同一個方向轉。接下來五步，一支小程式驗證 6-0 的一個原理。', ce: 'The wheel keeps turning one way. The next five steps each check one idea from 6-0 with a tiny sketch.',
    w: '只接 USB、沒開電池，Arduino 會亮但馬達不轉：USB 推不動馬達。', we: 'USB alone lights the Arduino but can’t turn the motor.',
    usb: true, code: ['digitalWrite\\(6, LOW', 'digitalWrite\\(5, HIGH'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  { t: '驗證 1：反轉', te: 'Check 1: reverse',
    p: [],
    d: '6-0 說過：IN1、IN2 誰高誰低決定電流方向，就像動手把馬達兩條線對調。這支程式只把兩行對調：IN1 HIGH、IN2 LOW。按「執行」，看右邊的 H 橋圖哪兩個開關接通。', de: 'From 6-0: which of IN1 and IN2 is HIGH sets the current’s direction, like swapping the motor leads by hand. This sketch swaps just two lines: IN1 HIGH, IN2 LOW. Run it and see which two switches close in the H-bridge picture.',
    c: '輪子反過來轉；H 橋是左上和右下接通。', ce: 'The wheel turns the other way; top-left and bottom-right are closed.',
    w: '不用動任何一條線，方向就換了：這就是用 L298N 的原因。', we: 'Not one wire moved, yet the direction changed: that is why the L298N is there.',
    variant: '6-1r', code: ['digitalWrite\\(6, HIGH', 'digitalWrite\\(5, LOW'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  { t: '驗證 2：兩邊一樣就停', te: 'Check 2: equal means stop',
    p: [],
    d: 'IN1、IN2 都是 LOW。馬達兩端都接到 GND 那一邊，兩端電壓一樣，沒有電壓差就沒有電流。也可以自己把兩個都改成 HIGH 試試。', de: 'IN1 and IN2 both LOW. Both motor ends sit on the GND side at the same voltage; no difference, no current. Try both HIGH yourself too.',
    c: '輪子停住；H 橋下面兩個開關接通，但電流沒有經過馬達。', ce: 'The wheel stops; the two lower switches are closed but no current passes through the motor.',
    w: '兩端接在一起的「停」會比較快停下來，叫做煞車。', we: 'Stopping with both ends tied together brakes the motor, so it halts quickly.',
    variant: '6-1s', code: ['digitalWrite\\(6, LOW', 'digitalWrite\\(5, LOW'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  { t: '驗證 3：ENA 是總開關', te: 'Check 3: ENA is the master switch',
    p: [],
    d: '方向寫的是正轉（IN1 LOW、IN2 HIGH），但 ENA 是 LOW。', de: 'The direction says forward (IN1 LOW, IN2 HIGH), but ENA is LOW.',
    c: '輪子不轉；H 橋四個開關全部斷開。', ce: 'The wheel is still; all four switches are open.',
    w: '6-0 拔掉 ENA 跳帽，就是為了讓 ENA 聽 Arduino 的話。跳帽還套著的話，ENA 永遠是 HIGH，這一步會照轉。', we: 'The ENA jumper came off in 6-0 so ENA would listen to the Arduino. With it still on, ENA stays HIGH and the motor runs anyway.',
    variant: '6-1e', code: ['digitalWrite\\(11, LOW'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  { t: '驗證 4：PWM 調速度', te: 'Check 4: PWM sets the speed',
    p: [],
    d: 'ENA 改用 analogWrite(11, 130)。D11 會很快地開、關、開、關，大約一半的時間是 HIGH；馬達反應不了這麼快，平均起來就是半速。和 7-5 用 PWM 調 LED 亮度是同一招。', de: 'ENA now gets analogWrite(11, 130). D11 switches on and off very fast, HIGH about half the time; the motor cannot follow, and averages it into half speed. The same trick as dimming the LED in 7-5.',
    c: '轉速大約是全速的一半；H 橋圖上會寫 PWM 130。', ce: 'About half the full speed; the H-bridge picture reads PWM 130.',
    w: '數字太小（例如 40）馬達可能轉不動，只會嗡嗡叫：力氣不夠克服齒輪的摩擦。', we: 'Too small a number (say 40) and the motor may only hum: not enough to overcome the gears’ friction.',
    variant: '6-1p', code: ['analogWrite\\(11'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  { t: '驗證 5：L298N 吃掉約 2 V', te: 'Check 5: the L298N costs about 2 V',
    p: [],
    d: '回到全速。看轉速，和 6-0「電池直接接馬達」時比一比。L298N 裡的開關是電晶體，電流經過時會吃掉大約 2 V，7.4 V 的電池到馬達只剩 5 V 多。', de: 'Back to full speed. Compare the rpm with 6-0, where the battery went straight to the motor. The switches inside the L298N are transistors that drop about 2 V, so of the battery’s 7.4 V the motor gets a little over 5 V.',
    c: '經過 L298N 約 146 rpm；6-0 直接接約 200 rpm。', ce: 'Through the L298N about 146 rpm; straight from the battery about 200 rpm.',
    w: '那 2 V 變成熱，所以晶片要鎖散熱片。', we: 'Those 2 V become heat, which is why the chip wears a heat sink.',
    variant: '6-1d', code: ['digitalWrite\\(11, HIGH'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  ] },
{ id: '6-2', video: [{ id: 'fdl3xkjmOsM', t: '循線小車', te: 'Line-following car' }], t: '反轉＋LED＋蜂鳴器', te: 'Reverse, with LED and buzzer', tag: '練習', pts: '+3',
  goal: '正轉、停、反轉；反轉時燈亮、嗶嗶，像倒車提醒。', goale: 'Forward, stop, reverse; while reversing the LED and buzzer warn like a reversing car.',
  steps: [
  { t: '插上 LED 和 220Ω 電阻', te: 'LED and 220 Ω resistor',
    p: [['紅色 LED', 'red LED', 1], ['220Ω 電阻', 'resistor', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: '和超音波單元同樣的位置：LED 長腳 c27、短腳 c26；電阻 e26 跨溝槽到 f26；j26 接 － 軌。', de: 'Same places as in the ultrasonic unit: LED long leg c27, short leg c26; resistor from e26 across to f26; j26 to the − rail.',
    c: '電流路徑：D7 → LED → 電阻 → GND。', ce: 'Current path: D7 → LED → resistor → GND.',
    w: 'LED 接反不會亮；沒有電阻會燒掉。', we: 'Reversed, the LED stays dark; without the resistor it burns out.',
    add: ['led', 'r1', 'ledg'], mk: ['c27', 'c26', 'e26', 'f26'], lab: { c27: '長腳', c26: '短腳' }, cam: [[14, 10, 4], 140, -.15, .75] },
  { t: 'D7 接 LED', te: 'D7 to the LED',
    p: [['紫色杜邦線', 'purple jumper', 1]],
    d: '紫線從 b27 接到 D7。', de: 'A purple wire from b27 to D7.',
    c: 'b27 和 LED 長腳同一欄。', ce: 'b27 shares the long leg’s column.',
    w: '程式要有 pinMode(7, OUTPUT)。', we: 'The sketch needs pinMode(7, OUTPUT).',
    add: ['wd7'], mk: ['b27', 'U:D7'], lab: { b27: 'b27', 'U:D7': 'D7' }, code: ['pinMode\\(7', 'digitalWrite\\(7'], cam: [[-12, 12, -12], 240, 0, .82] },
  { t: '插上蜂鳴器並接地', te: 'Buzzer, and its ground',
    p: [['有源蜂鳴器', 'active buzzer', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: '蜂鳴器跨溝槽：＋ e22、－ f22；j22 接 － 軌。', de: 'Across the groove: + in e22, − in f22; j22 to the − rail.',
    c: '＋ 號朝向 Arduino 那一側。', ce: 'The + faces the Arduino.',
    w: '有源蜂鳴器通電就響，用 digitalWrite 就能控制。', we: 'An active buzzer sounds on plain power, so digitalWrite is enough.',
    add: ['bz', 'bzg'], mk: ['e22', 'f22', 'j22'], lab: { e22: '＋', f22: '－' }, cam: [[22, 10, 6], 150, -.1, .78] },
  { t: 'D8 接蜂鳴器', te: 'D8 to the buzzer',
    p: [['粉紅色杜邦線', 'pink jumper', 1]],
    d: '粉紅線從 b22 接到 D8。', de: 'A pink wire from b22 to D8.',
    c: 'D8 蜂鳴器、D7 LED，和超音波單元一樣。', ce: 'D8 buzzer, D7 LED, as in the ultrasonic unit.',
    w: 'D5、D6 已經給馬達用了，不要重複。', we: 'D5 and D6 already belong to the motor; don’t reuse them.',
    add: ['wd8'], mk: ['b22', 'U:D8'], lab: { b22: 'b22', 'U:D8': 'D8' }, code: ['pinMode\\(8', 'digitalWrite\\(8'], cam: [[-6, 12, -12], 240, 0, .82] },
  { t: '上傳 6-2', te: 'Upload 6-2',
    p: [],
    d: '正轉 2 秒、停 0.5 秒、反轉 2 秒（燈和蜂鳴器一起閃兩次）、停 0.5 秒，一直重複。', de: 'Forward 2 s, stop 0.5 s, reverse 2 s with the LED and buzzer flashing twice, stop 0.5 s, and round again.',
    c: '反轉時才會閃燈、嗶嗶。', ce: 'The LED and buzzer only go during reverse.',
    w: '+3 是自己設計：例如反轉時嗶得更急，或用 for 迴圈重複閃。直接改數字、按「編輯程式」都可以。', we: 'The +3 is your own design: a faster beep in reverse, say, or a for loop for the flashes. Drag numbers or Edit.',
    code: ['digitalWrite\\(6, HIGH', 'digitalWrite\\(7, HIGH'], cam: [[58, 14, -18], 600, .05, .8], run: true },
  ] },
{ id: '6-3', video: [{ id: 'VR3f6vCtrE8', t: '迷宮小車', te: 'Maze car' }], t: '超音波避障', te: 'Obstacle avoidance', tag: '例題', pts: '',
  goal: '前方大於 10 cm 前進，10 cm 以內倒車。', goale: 'Drive on above 10 cm; back off within 10 cm.',
  steps: [
  { t: '插上 HC-SR04', te: 'Plug in the HC-SR04',
    p: [['HC-SR04 超音波', 'ultrasonic sensor', 1]],
    d: '和超音波單元一樣：腳插 a13–a16，探頭朝後方。從背面看是 GND、Echo、Trig、VCC。', de: 'As in the ultrasonic unit: legs in a13–a16, transducers facing away. From the back: GND, Echo, Trig, VCC.',
    c: '四支腳都插到底。', ce: 'All four legs fully in.',
    w: '裝到車上時，超音波要朝向車頭前進的方向。', we: 'On a car the sensor must face the way the car drives forward.',
    add: ['us'], mk: ['a16', 'a15', 'a14', 'a13'], lab: { a16: 'GND', a15: 'Echo', a14: 'Trig', a13: 'VCC' }, cam: [[30, 14, -6], 200, .25, .85] },
  { t: 'VCC、GND 接電源軌，UNO 5V 接 ＋ 軌', te: 'VCC, GND to the rails; UNO 5V to +',
    p: [['紅色杜邦線', 'red jumper', 2], ['藍色杜邦線', 'blue jumper', 1]],
    d: 'e13 接 ＋ 軌、e16 接 － 軌；UNO 的 5V 接 ＋ 軌。', de: 'e13 to the + rail, e16 to the − rail; the UNO’s 5V to the + rail.',
    c: '＋ 軌接 UNO 的 5V，不是電池的 +12V。', ce: 'The + rail comes from the UNO’s 5V, not the battery’s +12V.',
    w: '電池的 7.4 V 千萬不能接到麵包板 ＋ 軌，超音波和 Arduino 都會燒掉。', we: 'Never put the battery’s 7.4 V on the + rail: it would burn the sensor and the Arduino.',
    add: ['vcc', 'gnd', 'p5v'], mk: ['e13', 'e16', 'U:5V'], lab: { e13: 'VCC', e16: 'GND', 'U:5V': '5V' }, cam: [[10, 10, 6], 260, .1, .78] },
  { t: 'Trig 接 D10、Echo 接 D9', te: 'Trig to D10, Echo to D9',
    p: [['綠色杜邦線', 'green jumper', 1], ['黃色杜邦線', 'yellow jumper', 1]],
    d: 'd14 → D10（綠）、d15 → D9（黃）。', de: 'd14 → D10 (green), d15 → D9 (yellow).',
    c: 'D10、D9 和馬達用的 D11、D6、D5 沒有重疊。', ce: 'D10 and D9 don’t clash with the motor’s D11, D6 and D5.',
    w: 'Trig、Echo 接反，距離一直是 0，車子會一直倒退。', we: 'Swap Trig and Echo and the distance stays 0: the car keeps reversing.',
    add: ['trig', 'echo'], mk: ['d14', 'd15', 'U:D10', 'U:D9'], lab: { d14: 'Trig', d15: 'Echo', 'U:D10': 'D10', 'U:D9': 'D9' }, code: ['pinMode\\(10', 'pinMode\\(9', 'pulseIn'], cam: [[0, 12, -12], 260, 0, .8] },
  { t: '上傳 6-3：避障', te: 'Upload 6-3: avoid',
    p: [],
    d: 'd > 10 正轉前進，否則反轉後退。「執行」裡打開「想像成車子」，擋板會隨著輪子前進、後退而靠近、遠離。', de: 'd > 10 drives forward, otherwise reverse. In Run, turn on “as a car” and the board comes closer or moves away as the wheel turns.',
    c: '車子在 10 cm 附近前後來回。', ce: 'The car shuffles back and forth around 10 cm.',
    w: '勾「Echo 線鬆脫」：d 變 0，車子以為很近，一直倒退。「改良版」把 0 當成前方空曠照樣前進，可是線真的鬆了就會撞上，所以上車前先用序列埠確認距離正常。', we: 'Tick “loose Echo”: d becomes 0 and the car keeps backing up. The improved version treats 0 as open space and drives on, but with a truly loose wire it would hit things, so check the readings on Serial before it goes on a car.',
    code: ['if \\(d > 10', '\\} else \\{'], cam: [[50, 16, -70], 640, .06, .8], run: true, car: true },
  ] },
{ id: '6-4', video: [{ id: 'C35Xk1JoqkY', t: '銲接小車', te: 'Soldered car' }], t: '避障警示', te: 'Avoid, with warnings', tag: '練習', pts: '+3',
  goal: '自己設計警示：靠近時減速、LED 閃爍、蜂鳴器提醒。', goale: 'Design your own warnings: slow down, flash and beep as it gets close.',
  steps: [
  { t: '一種設計：三段距離', te: 'One design: three zones',
    p: [],
    d: '接線不變。30 cm 以外全速；30 到 10 cm 用 analogWrite(11, 130) 減速、LED 慢閃；10 cm 以內倒車、LED 亮、快嗶。閃爍用 millis()，不用 delay，馬達才不會停頓。', de: 'Same wiring. Beyond 30 cm, full speed; 30 to 10 cm, analogWrite(11, 130) slows it and the LED blinks slowly; within 10 cm, reverse with the LED on and a fast beep. The blinking uses millis() rather than delay, so the motor never pauses.',
    c: '把擋板慢慢推近：速度變慢 → 閃燈 → 倒車嗶嗶。', ce: 'Push the board in slowly: slower → blinking → reverse and beeping.',
    w: 'analogWrite 只對有 ~ 的腳位有效，ENA 接 D11 就是為了這個。', we: 'analogWrite only works on ~ pins: that is why ENA is on D11.',
    code: ['analogWrite', 'millis'], cam: [[50, 16, -70], 640, .06, .8], run: true, car: true },
  { t: '換你設計', te: 'Your turn',
    p: [],
    d: '這只是一種寫法。可以改門檻、改速度、改閃爍節奏，或讓它倒車後轉彎。按「編輯程式」改程式，數字可以直接拖。', de: 'This is only one way. Change the thresholds, speeds or blink rhythm, or make it turn after reversing. Edit the sketch, or drag the numbers.',
    c: '給老師看的時候，說明每一段距離車子會做什麼。', ce: 'When you show the teacher, explain what the car does in each zone.',
    w: '只有一顆馬達時「轉彎」做不出來；真的小車左右各一顆，用 IN3、IN4、ENB 接第二顆。', we: 'One motor can’t turn; a real car has one per side, with the second on IN3, IN4 and ENB.',
    code: ['if \\(d > 30', 'else if'], cam: [[50, 16, -70], 640, .06, .8], run: true, car: true },
  ] },
];
const UNIT_LESSONS = { U5: LESSONS_U5, U6: LESSONS_U6 };
const UNITS = [
  { id: 'U1', t: '序列埠', te: 'Serial', soon: true },
  { id: 'U2', t: '麵包板與 LED', te: 'LEDs', soon: true },
  { id: 'U3', t: '按鈕', te: 'Button', soon: true },
  { id: 'U4', t: '伺服馬達', te: 'Servo', soon: true },
  { id: 'U5', t: '超音波', te: 'Ultrasonic', soon: false },
  { id: 'U6', t: '超音波＋TT 馬達', te: 'Sonar + motor', soon: false },
];
