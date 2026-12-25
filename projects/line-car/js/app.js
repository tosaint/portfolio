/* Arduino 循線車：虛實孿生課程（原型） W1–W5、W7–W11、W13–W17
   Uses the shared parts library (parts3d.js, circuit.js, interp.js).
   Two boards run the same sketch: the virtual one drives the 3D scene; the "real" one is either
   a board on USB (Web Serial) or a simulated stand-in. Both talk in lines like "K=512,B=127":
   one capital letter, an equals sign, a whole number, joined by commas. */
(function () {
'use strict';
const $ = s => document.querySelector(s);
const el = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt !== undefined) e.textContent = txt; return e; };

/* ---------- course map ---------- */
const WEEKS = [
  [1, 'UNO 與第一次連線', 'w1'], [2, '麵包板＋LED 閃爍', 'w2'], [3, '紅綠燈＋蜂鳴器', 'w3'], [4, '按鈕門鈴', 'w4'], [5, '旋鈕調光', 'w5'], [6, '學檔一', 'port'],
  [7, '單顆循線感測器', 'w7'], [8, '五顆感測器算偏差', 'w8'], [9, '一顆馬達＋L298N', 'w9'], [10, '兩顆馬達與函式', 'w10'], [11, '組車、走直線', 'w11'], [12, '學檔二', 'port'],
  [13, 'if-else 循線', 'w13'], [14, '偏差＋P 控制', 'w14'], [15, '調參：虛擬送實車', 'w15'], [16, '賽道挑戰', 'w16'], [17, '計時賽', 'w17'], [18, '發表＋期末學檔', 'port'],
];

/* shared by the track sketches: two wheels, no printing inside (the loop prints once per pass) */
const WHEELS = `void wheels(int l, int r) {
  if (l >= 0) {
    digitalWrite(6, LOW);
    digitalWrite(5, HIGH);
  } else {
    digitalWrite(6, HIGH);
    digitalWrite(5, LOW);
  }
  analogWrite(11, abs(l));
  if (r >= 0) {
    digitalWrite(4, LOW);
    digitalWrite(3, HIGH);
  } else {
    digitalWrite(4, HIGH);
    digitalWrite(3, LOW);
  }
  analogWrite(10, abs(r));
}
void setup() {
  Serial.begin(115200);       // 車子在跑，回報要快，所以用 115200
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(11, OUTPUT);
  pinMode(4, OUTPUT);
  pinMode(3, OUTPUT);
  pinMode(10, OUTPUT);
}`;
const READ5 = `  long sum = 0;
  long total = 0;
  for (int i = 0; i < 5; i++) {
    a[i] = analogRead(A0 + i);
    sum = sum + a[i] * w[i];
    total = total + a[i];
  }
  int x = sum * 100 / total;  // 偏差：負的偏左，正的偏右`;
const DRIVE = `  int turn = x * kp / 10;     // 偏越多，轉越多
  int l = constrain(base + turn, -255, 255);
  int r = constrain(base - turn, -255, 255);
  wheels(l, r);
  Serial.print("A=");  Serial.print(a[0]);
  Serial.print(",B="); Serial.print(a[1]);
  Serial.print(",C="); Serial.print(a[2]);
  Serial.print(",D="); Serial.print(a[3]);
  Serial.print(",E="); Serial.print(a[4]);
  Serial.print(",X="); Serial.print(x);
  Serial.print(",L="); Serial.print(l);
  Serial.print(",R="); Serial.println(r);
  delay(10);`;
const TUNE = `  if (Serial.available() > 0) {     // 網頁送來兩個數字：kp 和 base
    kp = Serial.parseInt();
    base = Serial.parseInt();
    while (Serial.available() > 0) Serial.read();
  }`;
const SK = {
  '1-1': { name: '1-1 板上的燈', code: `// 1-1 板上的 L 燈：亮 0.5 秒、滅 0.5 秒，同時把狀態說給電腦聽
void setup() {
  Serial.begin(9600);
  pinMode(13, OUTPUT);        // 13 號腳接著板上的 L 燈
}
void loop() {
  digitalWrite(13, HIGH);     // 亮
  Serial.println("L=1");
  delay(500);
  digitalWrite(13, LOW);      // 滅
  Serial.println("L=0");
  delay(500);
}` },
  '2-1': { name: '2-1 LED 閃爍', code: `// 2-1 麵包板上的 LED：D7 → LED → 220Ω 電阻 → GND
void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);         // 上週是 13（板上的燈），這週換成 7（自己接的燈）
}
void loop() {
  digitalWrite(7, HIGH);
  Serial.println("L=1");
  delay(500);
  digitalWrite(7, LOW);
  Serial.println("L=0");
  delay(500);
}` },
  '3-1': { name: '3-1 紅綠燈', code: `// 3-1 紅綠燈：紅 1 秒 → 綠 1 秒 → 黃燈閃 3 下，蜂鳴器跟著叫
// show(紅, 黃, 綠, 蜂鳴器)：一次設定四個輸出，並回報給電腦
void show(int r, int y, int g, int z) {
  digitalWrite(7, r);
  digitalWrite(6, y);
  digitalWrite(5, g);
  digitalWrite(8, z);
  Serial.print("R=");
  Serial.print(r);
  Serial.print(",Y=");
  Serial.print(y);
  Serial.print(",G=");
  Serial.print(g);
  Serial.print(",Z=");
  Serial.println(z);
}
void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);         // 紅
  pinMode(6, OUTPUT);         // 黃
  pinMode(5, OUTPUT);         // 綠
  pinMode(8, OUTPUT);         // 蜂鳴器
}
void loop() {
  show(1, 0, 0, 0);
  delay(1000);
  show(0, 0, 1, 0);
  delay(1000);
  for (int i = 0; i < 3; i++) {     // 重複 3 次
    show(0, 1, 0, 1);
    delay(200);
    show(0, 0, 0, 0);
    delay(200);
  }
}` },
  '4-1': { name: '4-1 按鈕門鈴', code: `// 4-1 按鈕門鈴：按下去，蜂鳴器叫、紅燈亮
void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);   // 按鈕：沒按讀到 HIGH，按下讀到 LOW
  pinMode(8, OUTPUT);         // 蜂鳴器
  pinMode(7, OUTPUT);         // 紅燈
}
void loop() {
  int p = 0;
  if (digitalRead(2) == LOW) {
    p = 1;                    // 按下了
  }
  digitalWrite(8, p);
  digitalWrite(7, p);
  Serial.print("P=");
  Serial.print(p);
  Serial.print(",Z=");
  Serial.println(p);
  delay(50);
}` },
  '5-1': { name: '5-1 旋鈕調光', code: `// 5-1 旋鈕調光：讀旋鈕（0～1023），換成亮度（0～255）
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);                   // LED 接 D6，有 ~ 的腳才能調亮度
}
void loop() {
  int k = analogRead(A1);               // 旋鈕
  int b = map(k, 0, 1023, 0, 255);      // 換算成亮度
  analogWrite(6, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(",B=");
  Serial.println(b);
  delay(50);
}` },
  '5-2': { name: '5-2 網頁接手', code: `// 5-2 網頁接手：網頁送來 0～255 就聽網頁的，送來 -1 就聽旋鈕的
int web = -1;
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);
}
void loop() {
  int k = analogRead(A1);
  if (Serial.available() > 0) {
    web = Serial.parseInt();                        // 讀進網頁送來的數字
    while (Serial.available() > 0) Serial.read();   // 把後面的換行讀掉
  }
  int b = map(k, 0, 1023, 0, 255);
  if (web >= 0) b = web;
  analogWrite(6, b);
  Serial.print("K=");
  Serial.print(k);
  Serial.print(",B=");
  Serial.println(b);
  delay(50);
}` },
  '7-1': { name: '7-1 黑線還是白地', code: `// 7-1 循線感測器：讀反射回來的光，分出黑線和白地
int line = 500;               // 門檻：讀值比它大，就當作黑線
void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);         // 紅燈
}
void loop() {
  int a = analogRead(A0);     // 白地數字小，黑線數字大
  int d = 0;
  if (a > line) {
    d = 1;                    // 看到黑線
  }
  digitalWrite(7, d);         // 看到黑線，紅燈亮
  Serial.print("A=");
  Serial.print(a);
  Serial.print(",D=");
  Serial.println(d);
  delay(50);
}` },
  '9-1': { name: '9-1 一顆馬達', code: `// 9-1 一顆馬達：往前 1 秒、停、往後 1 秒、停
// motor(v)：v 從 -255 到 255，正的往前、負的往後、0 是停
void motor(int v) {
  if (v > 0) {
    digitalWrite(6, LOW);     // IN1
    digitalWrite(5, HIGH);    // IN2
  } else if (v < 0) {
    digitalWrite(6, HIGH);
    digitalWrite(5, LOW);
  } else {
    digitalWrite(6, LOW);
    digitalWrite(5, LOW);
  }
  analogWrite(11, abs(v));    // ENA：轉多快
  Serial.print("V=");
  Serial.println(v);
}
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(11, OUTPUT);
}
void loop() {
  motor(200);
  delay(1000);
  motor(0);
  delay(500);
  motor(-200);
  delay(1000);
  motor(0);
  delay(500);
}` },
  '10-1': { name: '10-1 兩顆馬達', code: `// 10-1 兩顆馬達：前進 1 秒、停、原地左轉 1 秒、停
// wheels(l, r)：左輪和右輪的速度，各從 -255 到 255
void wheels(int l, int r) {
  if (l >= 0) {               // 左輪：IN1 D6、IN2 D5、ENA D11
    digitalWrite(6, LOW);
    digitalWrite(5, HIGH);
  } else {
    digitalWrite(6, HIGH);
    digitalWrite(5, LOW);
  }
  analogWrite(11, abs(l));
  if (r >= 0) {               // 右輪：IN3 D4、IN4 D3、ENB D10
    digitalWrite(4, LOW);
    digitalWrite(3, HIGH);
  } else {
    digitalWrite(4, HIGH);
    digitalWrite(3, LOW);
  }
  analogWrite(10, abs(r));
  Serial.print("L=");
  Serial.print(l);
  Serial.print(",R=");
  Serial.println(r);
}
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(11, OUTPUT);
  pinMode(4, OUTPUT);
  pinMode(3, OUTPUT);
  pinMode(10, OUTPUT);
}
void loop() {
  wheels(200, 200);           // 前進
  delay(1000);
  wheels(0, 0);
  delay(500);
  wheels(-200, 200);          // 左輪往後、右輪往前
  delay(1000);
  wheels(0, 0);
  delay(500);
}` },
  '8-1': { name: '8-1 五顆算偏差', code: `// 8-1 五顆感測器：算出黑線偏左還是偏右
int w[5] = {-2, -1, 0, 1, 2};     // 每一顆的位置：左邊是負的，右邊是正的
int a[5];                         // 五顆的讀值
void setup() {
  Serial.begin(9600);
}
void loop() {
  long sum = 0;
  long total = 0;
  for (int i = 0; i < 5; i++) {
    a[i] = analogRead(A0 + i);    // A0、A1、A2、A3、A4
    sum = sum + a[i] * w[i];      // 讀值乘上位置，再全部加起來
    total = total + a[i];
  }
  int x = sum * 100 / total;      // 偏差：負的偏左，正的偏右，0 在正中間
  Serial.print("A=");
  Serial.print(a[0]);
  Serial.print(",B=");
  Serial.print(a[1]);
  Serial.print(",C=");
  Serial.print(a[2]);
  Serial.print(",D=");
  Serial.print(a[3]);
  Serial.print(",E=");
  Serial.print(a[4]);
  Serial.print(",X=");
  Serial.println(x);
  delay(50);
}` },
  '11-1': { name: '11-1 走直線', code: `// 11-1 走直線：兩輪給一樣的數字，車子還是會歪。用 trim 補回來
int trim = 0;                 // 右輪多加（或減）多少，調到車子走直為止
void wheels(int l, int r) {
  if (l >= 0) {
    digitalWrite(6, LOW);
    digitalWrite(5, HIGH);
  } else {
    digitalWrite(6, HIGH);
    digitalWrite(5, LOW);
  }
  analogWrite(11, abs(l));
  if (r >= 0) {
    digitalWrite(4, LOW);
    digitalWrite(3, HIGH);
  } else {
    digitalWrite(4, HIGH);
    digitalWrite(3, LOW);
  }
  analogWrite(10, abs(r));
  Serial.print("L=");
  Serial.print(l);
  Serial.print(",R=");
  Serial.println(r);
}
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(11, OUTPUT);
  pinMode(4, OUTPUT);
  pinMode(3, OUTPUT);
  pinMode(10, OUTPUT);
}
void loop() {
  wheels(200, 200 + trim);    // 往前 1 秒
  delay(1000);
  wheels(0, 0);               // 停 2 秒，把車子拿回起點
  delay(2000);
}` },
  '13-1': { name: '13-1 if-else 循線', code: `// 13-1 if-else 循線：只看中間三顆感測器
int line = 500;               // 黑和白的門檻
int base = 130;               // 直走的速度
${WHEELS}
void loop() {
  int b = analogRead(A1);     // 左
  int c = analogRead(A2);     // 中
  int d = analogRead(A3);     // 右
  int l = base;
  int r = base;
  if (b > line) {             // 黑線跑到左邊：左輪慢下來，車頭往左
    l = 30;
  } else if (d > line) {      // 黑線跑到右邊：右輪慢下來，車頭往右
    r = 30;
  }
  wheels(l, r);
  Serial.print("B=");  Serial.print(b);
  Serial.print(",C="); Serial.print(c);
  Serial.print(",D="); Serial.print(d);
  Serial.print(",L="); Serial.print(l);
  Serial.print(",R="); Serial.println(r);
  delay(10);
}` },
  '14-1': { name: '14-1 P 控制', code: `// 14-1 P 控制：偏多少，就轉多少
int base = 130;               // 直走的速度
int kp = 10;                  // 轉彎的力道：越大，修正越猛
int w[5] = {-2, -1, 0, 1, 2};
int a[5];
${WHEELS}
void loop() {
${READ5}
${DRIVE}
}` },
  '15-1': { name: '15-1 網頁調參', code: `// 15-1 網頁調參：kp 和 base 由網頁送進來，不用重新上傳
int base = 130;
int kp = 10;
int w[5] = {-2, -1, 0, 1, 2};
int a[5];
${WHEELS}
void loop() {
${TUNE}
${READ5}
${DRIVE}
}` },
  '16-1': { name: '16-1 我的循線程式', code: `// 16-1 賽道挑戰：從上週的程式出發，改到能跑完這條賽道
int base = 130;
int kp = 10;
int w[5] = {-2, -1, 0, 1, 2};
int a[5];
${WHEELS}
void loop() {
${TUNE}
${READ5}
${DRIVE}
}` },
};

/* class positions; the red LED, its resistor and the buzzer stay in place from week to week */
const PARTS = {
  led: { type: 'led', a: 'c27', k: 'c26', color: 'red' }, r1: { type: 'res', a: 'e26', b: 'f26', ohm: 220 },
  ly: { type: 'led', a: 'c23', k: 'c22', color: 'yellow' }, r2: { type: 'res', a: 'e22', b: 'f22', ohm: 220 },
  lg: { type: 'led', a: 'c19', k: 'c18', color: 'green' }, r3: { type: 'res', a: 'e18', b: 'f18', ohm: 220 },
  bz: { type: 'buzzer', p: 'e13', n: 'f13' },
  btn: { type: 'btn', pa1: 'e8', pa2: 'f8', pb1: 'e6', pb2: 'f6' },
  pot: { type: 'pot', a: 'f21', w: 'f19', b: 'f17' },
  ir: { type: 'ir', x: 44, z: 92, rot: 0, card: true },
  drv: { type: 'drv', x: 122, z: -5, rot: -Math.PI / 2 },
  mot: { type: 'mot', x: 176, z: -74, rot: 0 },
  mot2: { type: 'mot', x: 176, z: -150, rot: 0 },
  bat: { type: 'bat', x: 152, z: 56, rot: 0 },
  bar: { type: 'bar', x: 40, z: 92 },
};
const WIRES = {
  p5v: { from: 'U:5V', to: 'B+28', color: 'red' },
  pg: { from: 'U:GND.2', to: 'B-29', color: 'blue' },
  ledg: { from: 'j26', to: 'B-26', color: 'blue' },
  wd7: { from: 'U:D7', to: 'b27', color: 'purple', lift: 6 },
  d6l: { from: 'U:D6', to: 'b27', color: 'purple', lift: 6 },
  lyg: { from: 'j22', to: 'B-22', color: 'blue' },
  wd6: { from: 'U:D6', to: 'b23', color: 'yellow', lift: 10 },
  lgg: { from: 'j18', to: 'B-19', color: 'blue' },
  wd5: { from: 'U:D5', to: 'b19', color: 'green', lift: 14 },
  bzg: { from: 'j13', to: 'B-13', color: 'blue' },
  wd8: { from: 'U:D8', to: 'b13', color: 'pink', lift: 20 },
  bg: { from: 'j8', to: 'B-8', color: 'blue' },
  b2w: { from: 'j6', to: 'U:D2', color: 'green', lift: 12 },
  pot5: { from: 'j17', to: 'B+17', color: 'red' },
  potg: { from: 'j21', to: 'B-21', color: 'blue' },
  wa1: { from: 'U:A1', to: 'j19', color: 'yellow', lift: 4 },
  irv: { from: 'B+20', to: 'P:ir.VCC', color: 'red' },
  irg: { from: 'B-21', to: 'P:ir.GND', color: 'blue' },
  ira: { from: 'U:A0', to: 'P:ir.AO', color: 'yellow', lift: 4 },
  ma: { from: 'P:mot.A', to: 'P:drv.OUT1', color: 'red', bare: true },
  mb: { from: 'P:mot.B', to: 'P:drv.OUT2', color: 'black', bare: true },
  ma2: { from: 'P:mot2.A', to: 'P:drv.OUT3', color: 'red', bare: true },
  mb2: { from: 'P:mot2.B', to: 'P:drv.OUT4', color: 'black', bare: true },
  bp: { from: 'P:bat.P', to: 'P:drv.V12', color: 'red', bare: true, bend: [0, 10, 0] },
  bn: { from: 'P:bat.N', to: 'P:drv.GND', color: 'black', bare: true, bend: [0, 10, 0] },
  cg: { from: 'B-3', to: 'P:drv.GND', color: 'blue' },
  ena: { from: 'U:D11', to: 'P:drv.ENA', color: 'orange', lift: 16 },
  in1: { from: 'U:D6', to: 'P:drv.IN1', color: 'white', lift: 10 },
  in2: { from: 'U:D5', to: 'P:drv.IN2', color: 'grey', lift: 4 },
  in3w: { from: 'U:D4', to: 'P:drv.IN3', color: 'purple', lift: 14 },
  in4w: { from: 'U:D3', to: 'P:drv.IN4', color: 'brown', lift: 20 },
  enb: { from: 'U:D10', to: 'P:drv.ENB', color: 'cyan', lift: 26 },
  barv: { from: 'B+20', to: 'P:bar.VCC', color: 'red' },
  barg: { from: 'B-21', to: 'P:bar.GND', color: 'blue' },
  ba0: { from: 'U:A0', to: 'P:bar.O1', color: 'yellow', lift: 2 },
  ba1: { from: 'U:A1', to: 'P:bar.O2', color: 'green', lift: 6 },
  ba2: { from: 'U:A2', to: 'P:bar.O3', color: 'cyan', lift: 10 },
  ba3: { from: 'U:A3', to: 'P:bar.O4', color: 'purple', lift: 14 },
  ba4: { from: 'U:A4', to: 'P:bar.O5', color: 'white', lift: 18 },
};
const BUILD = { led: 'led', res: 'res', pot: 'pot', buzzer: 'buzzer', btn: 'btn', ir: 'ir', drv: 'drv', mot: 'mot', bat: 'bat' };
const CAM_CAR = [[70, 10, -40], 500, .1, .8];
const CAM = [[0, 8, 6], 250, .12, .72];
const RED = '#d62a1e', YEL = '#d9a400', GRN = '#1d9a3a';

/* rows: [label, key, kind, off/on words]; lanes: [side, key, colour]; follow: how the 3D follows the real board when sync is on */
const LESSON = {
  w1: {
    title: 'W1　第一次連線', sketches: ['1-1'],
    goal: '讓板上的 L 燈一亮一滅，再讓網頁上的 3D 板子跟著實體板一起閃。',
    ipo: ['這一課沒有', '每 0.5 秒換一次', 'L 燈、序列埠'],
    q: { t: '程式裡有兩個 delay(500)。L 燈從亮起到下一次再亮起，總共多久？', o: ['0.5 秒', '1 秒', '2 秒'], a: 1, why: '亮 0.5 秒加上滅 0.5 秒，一個循環是 1 秒。第 4 步連線之後，網頁會幫你量實體板的週期，看是不是真的 1 秒。' },
    real: ['用 USB 線把 UNO R4 WiFi 接上電腦', '在 Arduino IDE 選好板子和連接埠，把 1-1 上傳', '看板子上的 L 燈有沒有一亮一滅', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '亮短一點', d: '把程式改成亮 0.1 秒、滅 0.9 秒。先在虛擬板執行，看 3D 的 L 燈；再上傳到實體板，回到第 4 步，看兩邊量到的週期是不是都還是 1 秒。' },
    cam: [[-47, 6, 0], 190, .35, .7], bench: false,
    rows: [['L 燈', 'L', 'state', ['滅', '亮']], ['週期（秒）', 'L', 'period']],
    lanes: [['real', 'L'], ['virt', 'L']], legend: '實＝實體板，虛＝虛擬板；L＝板上的 L 燈',
    follow: { type: 'mirror', map: { board: 'L' } }, lamp: v => v.L ? 1 : 0, syncText: '同步：3D 的 L 燈跟著實體板',
  },
  w2: {
    title: 'W2　麵包板與 LED 閃爍', sketches: ['2-1'],
    goal: '在麵包板上接一顆 LED，讓它閃。程式和上週一樣，只把 13 換成 7。',
    ipo: ['這一課沒有', '每 0.5 秒換一次', 'LED（D7）'],
    q: { t: '如果少接電阻，LED 直接接在 D7 和 GND 之間，會怎樣？', o: ['不亮', '很亮，但可能燒掉', '和有電阻一樣'], a: 1, why: '電阻的工作是限制電流。少了它，電流太大，LED 會很亮，也可能壞掉，還可能傷到 Arduino 的腳位。所以每顆 LED 都配一顆 220Ω 電阻。' },
    real: ['一人照 3D 的三個步驟接線，另一人對照檢查', '確認 LED 長腳在 c27、短腳在 c26，電阻跨過中間的溝', '在 Arduino IDE 把 2-1 上傳，看 LED 閃', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '快閃', d: '把兩個 delay 都改成 100。先預測週期是幾秒，在虛擬板執行，再上傳到實體板，看第 4 步量到的是不是 0.2 秒。' },
    cam: CAM, bench: true,
    wiring: [
      { t: '接地', h: '藍線：GND → －軌（近 29 欄）', add: ['pg'], cam: [[-8, 8, 16], 250, .1, .8] },
      { t: 'LED 和電阻', h: 'LED：長腳 c27、短腳 c26\n220Ω 電阻：e26 ↔ f26\n藍線：j26 → －軌', add: ['led', 'r1', 'ledg'], cam: [[12, 10, 4], 150, .25, .7] },
      { t: '訊號線', h: '紫線：D7 → b27', add: ['wd7'], cam: [[-10, 12, -12], 250, .05, .78] },
    ],
    rows: [['LED', 'L', 'state', ['滅', '亮']], ['週期（秒）', 'L', 'period']],
    lanes: [['real', 'L'], ['virt', 'L']], legend: '實＝實體板，虛＝虛擬板；L＝麵包板上的 LED',
    follow: { type: 'mirror', map: { led: 'L' } }, lamp: v => v.L ? 1 : 0, syncText: '同步：3D 的 LED 跟著實體板',
  },
  w3: {
    title: 'W3　紅綠燈與蜂鳴器', sketches: ['3-1'],
    goal: '三顆 LED 輪流亮，黃燈閃的時候蜂鳴器跟著叫。學兩個新東西：自己寫函式、用 for 重複。',
    ipo: ['這一課沒有', '函式 show、for 迴圈', '紅黃綠燈、蜂鳴器'],
    q: { t: '紅燈 1 秒、綠燈 1 秒，黃燈亮 0.2 秒滅 0.2 秒重複 3 次。整個循環多久？', o: ['2.6 秒', '3.2 秒', '5 秒'], a: 1, why: '1 + 1 + 3 ×（0.2 + 0.2）= 3.2 秒。第 4 步會量紅燈兩次亮起之間隔多久，要等兩個循環才有數字。' },
    real: ['紅燈那一組上週已經接好，不用拆', '照 3D 加上黃燈、綠燈、蜂鳴器；蜂鳴器有 ＋ 的那支腳在 e13', '在 Arduino IDE 把 3-1 上傳，看燈號順序', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '閃 5 下', d: '把 for 裡的 3 改成 5。先算新的週期，在虛擬板執行，再上傳到實體板，看第 4 步量到的和你算的一不一樣。' },
    cam: CAM, bench: true,
    wiring: [
      { t: '上週的紅燈', h: '留著不動：GND 線、紅色 LED、220Ω、D7 紫線', add: ['pg', 'led', 'r1', 'ledg', 'wd7'], cam: [[6, 10, 4], 220, .15, .72] },
      { t: '黃燈', h: 'LED：長腳 c23、短腳 c22\n220Ω 電阻：e22 ↔ f22\n藍線：j22 → －軌\n黃線：D6 → b23', add: ['ly', 'r2', 'lyg', 'wd6'], cam: [[16, 10, 4], 170, .2, .7] },
      { t: '綠燈', h: 'LED：長腳 c19、短腳 c18\n220Ω 電阻：e18 ↔ f18\n藍線：j18 → －軌（近 19 欄）\n綠線：D5 → b19', add: ['lg', 'r3', 'lgg', 'wd5'], cam: [[24, 10, 4], 170, .1, .7] },
      { t: '蜂鳴器', h: '蜂鳴器：＋ 在 e13、－ 在 f13\n藍線：j13 → －軌\n粉紅線：D8 → b13', add: ['bz', 'bzg', 'wd8'], cam: [[34, 10, 6], 180, -.1, .7] },
    ],
    rows: [['紅燈', 'R', 'state', ['滅', '亮']], ['黃燈', 'Y', 'state', ['滅', '亮']], ['綠燈', 'G', 'state', ['滅', '亮']], ['週期（秒）', 'R', 'period']],
    lanes: [['real', 'R', RED], ['real', 'Y', YEL], ['real', 'G', GRN], ['virt', 'R', RED], ['virt', 'Y', YEL], ['virt', 'G', GRN]], legend: '實＝實體板，虛＝虛擬板；R 紅、Y 黃、G 綠',
    follow: { type: 'mirror', map: { led: 'R', ly: 'Y', lg: 'G', bz: 'Z' } }, lamp: v => v.R || v.Y || v.G ? 1 : 0, syncText: '同步：3D 的燈號跟著實體板',
  },
  w4: {
    title: 'W4　按鈕門鈴', sketches: ['4-1'],
    goal: '第一個輸入：按下按鈕，蜂鳴器叫、紅燈亮；放開就停。學 if。',
    ipo: ['按鈕（D2）', 'if 判斷', '蜂鳴器、紅燈'],
    q: { t: '按鈕用 INPUT_PULLUP。沒有按的時候，digitalRead(2) 讀到什麼？', o: ['HIGH', 'LOW', '不一定'], a: 0, why: 'INPUT_PULLUP 會在 Arduino 裡面把這支腳輕輕拉到 5V，所以沒按是 HIGH。按下去，腳位被接到 GND，才變成 LOW。和直覺相反，要記一下。' },
    real: ['紅燈和蜂鳴器上週已經接好；黃燈、綠燈可以先留著', '照 3D 加上按鈕：跨過中間的溝，四支腳在 e8、f8、e6、f6', '在 Arduino IDE 把 4-1 上傳，按按看', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '按一下開、再按一下關', d: '現在要一直按著才會響。改成按一下開始響、再按一下停。提示：多一個變數記住現在是開還是關，而且只在「剛按下去」的那一刻切換。先在虛擬板試到成功，再上傳。' },
    cam: CAM, bench: true,
    wiring: [
      { t: '上週的紅燈和蜂鳴器', h: '留著不動：GND 線、紅色 LED、220Ω、D7 紫線\n蜂鳴器、D8 粉紅線', add: ['pg', 'led', 'r1', 'ledg', 'wd7', 'bz', 'bzg', 'wd8'], cam: [[14, 10, 4], 240, .1, .72] },
      { t: '按鈕', h: '按鈕：e8、f8、e6、f6（跨過溝）\n藍線：j8 → －軌', add: ['btn', 'bg'], cam: [[52, 10, 8], 150, -.15, .7] },
      { t: '按鈕的訊號線', h: '綠線：j6 → D2', add: ['b2w'], cam: [[10, 10, 8], 280, -.05, .75] },
    ],
    rows: [['按鈕 P', 'P', 'cmp', ['放開', '按下']], ['蜂鳴器 Z', 'Z', 'cmp', ['停', '響']]],
    lanes: [['real', 'P'], ['real', 'Z'], ['virt', 'P'], ['virt', 'Z']], legend: '實＝實體板，虛＝虛擬板；P＝按鈕，Z＝蜂鳴器',
    follow: { type: 'btn', key: 'P' }, lamp: v => v.Z ? 1 : 0, syncText: '同步：虛擬按鈕跟著實體按鈕',
  },
  w5: {
    title: 'W5　旋鈕調光', sketches: ['5-1', '5-2'],
    goal: '轉可變電阻，LED 跟著變亮變暗。實體旋鈕一轉，3D 的旋鈕也跟著轉。',
    ipo: ['可變電阻（A1）', 'map 換算', 'LED 亮度（D6）'],
    q: { t: '旋鈕轉到正中間，analogRead 大約讀到 512。這時送給 LED 的亮度 b 大約是多少？', o: ['64', '127', '512'], a: 1, why: 'map 把 0～1023 等比例換成 0～255。512 大約在一半，所以 b 是 127 左右。' },
    real: ['先拆掉前幾週的黃燈、綠燈、蜂鳴器和按鈕，只留紅燈那一組', '照 3D 的五個步驟接線：紅燈的紫線從 D7 改插 D6，再加可變電阻', '在 Arduino IDE 把 5-1 上傳，轉旋鈕看 LED', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '5-2 網頁接手', d: '在第 2 步換成 5-2，上傳到實體板。回到第 4 步拖「網頁亮度」，LED 會改聽網頁的；按「交還旋鈕」又回去聽旋鈕。之後調循線車的速度和 Kp 也是用這個做法，不必每改一次就重新上傳。' },
    cam: CAM, bench: true,
    wiring: [
      { t: '電源軌', h: '紅線：5V → ＋軌（近 28 欄）\n藍線：GND → －軌（近 29 欄）', add: ['p5v', 'pg'], cam: [[-8, 8, 16], 260, .1, .8] },
      { t: 'LED 和電阻', h: 'LED：長腳 c27、短腳 c26\n220Ω 電阻：e26 ↔ f26\n藍線：j26 → －軌', add: ['led', 'r1', 'ledg'], cam: [[12, 10, 4], 150, .25, .7] },
      { t: 'LED 的訊號線', h: '紫線：D6（~6）→ b27', add: ['d6l'], cam: [[-10, 12, -12], 250, .05, .78] },
      { t: '可變電阻', h: '三支腳：f21、f19、f17\n紅線：j17 → ＋軌\n藍線：j21 → －軌', add: ['pot', 'pot5', 'potg'], cam: [[30, 10, 14], 160, -.2, .7] },
      { t: '旋鈕的讀值線', h: '黃線：A1 → j19', add: ['wa1'], cam: CAM },
    ],
    rows: [['旋鈕 K', 'K', 'num', 12], ['亮度 B', 'B', 'num', 4]],
    lines: [['r', 'K', '--ink-2', 0, 1023, '實體旋鈕 K（虛線）', true], ['r', 'B', '--real', 0, 255, '實體亮度 B'], ['v', 'B', '--virt', 0, 255, '虛擬亮度 B']], axis: ['0', '255'],
    follow: { type: 'knob', key: 'K' }, lamp: v => (v.B || 0) / 255, syncText: '同步：虛擬旋鈕跟著實體旋鈕',
  },
  w7: {
    title: 'W7　單顆循線感測器', sketches: ['7-1'],
    goal: '循線車的眼睛：感測器往地上照紅外線，看反射回來多少。讀出數字，再用一個門檻分出黑線和白地。',
    ipo: ['循線感測器（A0）', '和門檻比大小', '紅燈（D7）'],
    q: { t: '感測器移到黑線上方時，analogRead 讀到的數字會比在白地上大還是小？', o: ['比較大', '比較小', '一樣'], a: 0, why: '黑色把紅外線吸掉，反射回來的光少。這個模組的接法是：收到的光越少，輸出的電壓越高，所以黑線的數字大、白地的數字小。' },
    real: ['紅燈那一組接回 D7（W5 改過 D6 的紫線插回 D7），拆掉可變電阻', '照 3D 接上循線感測器：VCC → ＋軌、GND → －軌、AO → A0', '在 Arduino IDE 把 7-1 上傳，把感測器放在白紙和黑膠帶上方約 1 公分，各記下讀值', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '校正門檻', d: '每一顆感測器、每一張紙讀到的數字都不一樣。把你量到的白地讀值和黑線讀值相加除以 2，當作新的門檻，改掉程式裡的 500。下一週五顆感測器都要這樣校正。' },
    cam: [[20, 8, 40], 330, .1, .75], bench: true,
    wiring: [
      { t: '電源軌和紅燈', h: '紅線：5V → ＋軌（近 28 欄）\n藍線：GND → －軌（近 29 欄）\n紅燈那一組：LED c27／c26、220Ω、D7 紫線', add: ['p5v', 'pg', 'led', 'r1', 'ledg', 'wd7'], cam: [[0, 8, 8], 260, .1, .75] },
      { t: '感測器的電源', h: '紅線：＋軌（近 20 欄）→ VCC\n藍線：－軌（近 21 欄）→ GND', add: ['ir', 'irv', 'irg'], cam: [[36, 8, 70], 230, .15, .7] },
      { t: '讀值線', h: '黃線：A0 → AO', add: ['ira'], cam: [[20, 8, 40], 330, .1, .75] },
    ],
    rows: [['讀值 A', 'A', 'num', 60], ['判斷 D', 'D', 'cmp', ['白地', '黑線']]],
    lines: [['r', 'A', '--real', 0, 1023, '實體讀值 A'], ['v', 'A', '--virt', 0, 1023, '虛擬讀值 A']], axis: ['0', '1023'],
    follow: { type: 'floor', key: 'A' }, lamp: v => v.D ? 1 : 0, syncText: '同步：虛擬的地面跟著實體讀值',
  },
  w8: {
    title: 'W8　五顆感測器算偏差', sketches: ['8-1'],
    goal: '五顆感測器排成一排，把五個讀值變成一個數字：黑線偏左多少、偏右多少。循線車就靠這一個數字轉彎。',
    ipo: ['五顆感測器（A0～A4）', '讀值 × 位置，加起來', '偏差 x'],
    q: { t: '黑線跑到最右邊那一顆感測器下面。算出來的偏差 x 是正的還是負的？', o: ['正的', '負的', '0'], a: 0, why: '右邊的位置是正的（+1、+2）。黑線在右邊，右邊的讀值大，乘上正的位置，加起來就是正的。黑線在左邊就是負的，在正中間左右抵銷，接近 0。' },
    real: ['拆掉單顆感測器，換上五顆的感測器條；電源一樣接 ＋軌和 －軌', '五條輸出線照順序接 A0 到 A4：從車尾往車頭看，最左邊那顆接 A0；接反了車子會往反方向轉', '上傳 8-1，把黑膠帶在感測器下面左右移動，看 x 從負變到正', '關掉 IDE 的序列埠監控視窗，網頁才連得上'],
    ch: { t: '左右對不對稱', d: '把黑線放在正中間，x 應該接近 0。實體的五顆感測器靈敏度不會一樣，x 可能偏一邊。記下五顆在白地上的讀值，想一想可以怎麼修正，讓正中間的時候 x 是 0。' },
    cam: [[20, 8, 44], 340, .1, .72], bench: true,
    wiring: [
      { t: '電源軌', h: '紅線：5V → ＋軌（近 28 欄）\n藍線：GND → －軌（近 29 欄）', add: ['p5v', 'pg'], cam: [[-8, 8, 16], 260, .1, .8] },
      { t: '感測器條的電源', h: '紅線：＋軌（近 20 欄）→ VCC\n藍線：－軌（近 21 欄）→ GND', add: ['bar', 'barv', 'barg'], cam: [[36, 8, 70], 250, .15, .7] },
      { t: '五條讀值線', h: '黃 A0 → 第 1 顆（最左）\n綠 A1 → 第 2 顆\n淺藍 A2 → 第 3 顆（中間）\n紫 A3 → 第 4 顆\n白 A4 → 第 5 顆（最右）', add: ['ba0', 'ba1', 'ba2', 'ba3', 'ba4'], cam: [[20, 8, 44], 340, .1, .72] },
    ],
    rows: [['最左 A', 'A', 'num', 60], ['中間 C', 'C', 'num', 60], ['最右 E', 'E', 'num', 60], ['偏差 X', 'X', 'num', 15]],
    lines: [['r', 'X', '--real', -150, 150, '實體偏差 X', false, false], ['v', 'X', '--virt', -150, 150, '虛擬偏差 X', false, false]], axis: ['−150', '150'],
    follow: { type: 'line' }, lamp: v => Math.min(1, Math.abs(v.X || 0) / 130), syncText: '同步：虛擬的五顆讀值跟著實體',
  },
  w11: {
    title: 'W11　組車，走直線', sketches: ['11-1'],
    goal: '把板子、馬達、電池和感測器裝上底盤。第一個任務只有一件事：走直線。兩輪給一樣的數字，車子還是會歪，要自己補。',
    ipo: ['這一課沒有', 'trim 補償', '左輪、右輪'],
    q: { t: '兩顆馬達都給 200，車子卻一直往右偏。哪一輪轉得比較慢？', o: ['右輪', '左輪', '兩輪一樣'], a: 0, why: '車子往右偏，表示右輪走得比較少、左輪走得比較多。沒有兩顆馬達是完全一樣的，所以要給慢的那一輪多一點，這個多出來的數字就是 trim。' },
    real: ['組車：底盤、兩顆馬達、萬向輪、電池盒、UNO、L298N、感測器條。機構的裝法可以參考「Arduino 循線避障車」的組裝步驟', '接線用這門課的腳位（D11、D6、D5、D4、D3、D10、A0～A4），不要照循線避障車那一頁的腳位', '上傳 11-1，在地上貼一條 1 公尺的直線，讓車子沿著線出發，量終點偏了幾公分', '改 trim 再試，直到 1 公尺內偏差小於 3 公分；把你們這台車的 trim 記下來'],
    ch: { t: '這台虛擬車的 trim 是多少', d: '虛擬車的右輪故意做得比左輪慢 8%。改 trim，按重新執行，看「偏離直線」的數字，找出讓它最接近 0 的 trim。再去找你們實體車的 trim：兩個數字不會一樣，因為每台車的馬達都不同。' },
    cam: [[20, 10, -40], 640, 0, .5], bench: false, car: true,
    rows: [['左輪 L', 'L', 'val'], ['右輪 R', 'R', 'val'], ['偏離直線（mm）', 'Y', 'vonly']],
    lines: [['r', 'L', '--real', -255, 255, '實體左輪', false, true], ['r', 'R', '--real', -255, 255, '實體右輪（虛線）', true, true], ['v', 'L', '--virt', -255, 255, '虛擬左輪', false, true], ['v', 'R', '--virt', -255, 255, '虛擬右輪（虛線）', true, true]], axis: ['−255', '255'],
    follow: { type: 'mirror', map: {} }, lamp: v => Math.max(Math.abs(v.L || 0), Math.abs(v.R || 0)) / 255, syncText: '同步：虛擬車照實體板送出的速度走',
  },
  w13: {
    title: 'W13　if-else 循線', sketches: ['13-1'], track: 'A', baud: 115200,
    goal: '車子第一次自己沿著黑線走。規則只有兩條：線跑到左邊就往左轉，跑到右邊就往右轉。',
    ipo: ['中間三顆感測器', 'if / else if', '左輪、右輪'],
    q: { t: '黑線跑到車子的左邊。要讓車頭轉回去，哪一輪要慢下來？', o: ['左輪', '右輪', '兩輪都慢'], a: 0, why: '左輪慢、右輪快，車頭就往左甩，回到線上。這和 W10 的「一快一慢是轉彎」是同一件事。' },
    real: ['在地上用黑膠帶貼一條有彎的封閉賽道，彎不要太急', '上傳 13-1。先把車架高，用手拿黑線在感測器下面左右移，看兩顆輪子的快慢對不對', '放到賽道上跑。車子會左右搖擺，這是正常的', '要連網頁比對時接 USB、把車架高，並在第 4 步用 115200 連線'],
    ch: { t: '搖得太厲害', d: '現在轉彎時慢的那一輪是 30。改成 80 會怎樣？改成 0 呢？在虛擬賽道上各跑一圈，比圈速，也看車子搖得多厲害。再想一想：為什麼只有「轉」和「不轉」兩種，車子一定會搖？' },
    cam: [[20, 0, -40], 860, 0, .3], bench: false, car: true,
    rows: [['左輪 L', 'L', 'num', 12], ['右輪 R', 'R', 'num', 12], ['圈速（秒）', '', 'lap']],
    lines: [['r', 'L', '--real', -255, 255, '實體左輪', false, true], ['r', 'R', '--real', -255, 255, '實體右輪（虛線）', true, true], ['v', 'L', '--virt', -255, 255, '虛擬左輪', false, true], ['v', 'R', '--virt', -255, 255, '虛擬右輪（虛線）', true, true]], axis: ['−255', '255'],
    follow: { type: 'track' }, lamp: v => Math.max(Math.abs(v.L || 0), Math.abs(v.R || 0)) / 255, syncText: '同步：架高比對（虛擬車停下，讀值跟著實體）',
  },
  w14: {
    title: 'W14　偏差與 P 控制', sketches: ['14-1'], track: 'A', baud: 115200,
    goal: '把 W8 的偏差 x 用上：偏一點就轉一點，偏很多就轉很多。車子不再搖擺。',
    ipo: ['五顆感測器 → 偏差 x', 'turn = x × kp ÷ 10', '左輪、右輪'],
    q: { t: 'kp 從 10 改成 30，車子在直線上會怎樣？', o: ['修正更猛，可能左右抖', '走得更直更穩', '速度變三倍'], a: 0, why: 'kp 是「偏差乘上多少變成轉彎」。太小，彎道轉不過去；太大，一點點偏差就大力修正，修過頭又修回來，車子就抖。要找中間剛好的值。' },
    real: ['上傳 14-1。先架高，用手移動黑線：線在正中間兩輪一樣快，越偏差越多', '放到賽道上跑，和上週的 if-else 比，哪個穩', '改 kp 再上傳，找出你們這台車最穩的 kp，記下來', '要連網頁比對時接 USB、把車架高，並在第 4 步用 115200 連線'],
    ch: { t: '找出最好的 kp', d: '在虛擬賽道上試 kp = 4、10、20、40，各跑一圈，記下圈速和有沒有出軌。哪個最快？哪個最穩？這兩個不一定是同一個。' },
    cam: [[20, 0, -40], 860, 0, .3], bench: false, car: true,
    rows: [['偏差 X', 'X', 'num', 15], ['左輪 L', 'L', 'num', 12], ['右輪 R', 'R', 'num', 12], ['圈速（秒）', '', 'lap']],
    lines: [['r', 'X', '--real', -150, 150, '實體偏差 X', false, false], ['v', 'X', '--virt', -150, 150, '虛擬偏差 X', false, false]], axis: ['−150', '150'],
    follow: { type: 'track' }, lamp: v => Math.min(1, Math.abs(v.X || 0) / 130), syncText: '同步：架高比對（虛擬車停下，讀值跟著實體）',
  },
  w15: {
    title: 'W15　調參：虛擬調好，送進實車', sketches: ['15-1'], track: 'A', baud: 115200, tune: true,
    goal: '每改一次 kp 就重新上傳太慢了。讓車子從序列埠收數字，在網頁上拖滑桿就能改。先在虛擬賽道找到好的參數，再送給實車。',
    ipo: ['偏差 x、網頁送來的 kp 和 base', 'P 控制', '左輪、右輪'],
    q: { t: '在虛擬賽道上調出來的 kp，直接用在實車上，會剛好嗎？', o: ['大概可以當起點，還要再調', '一定完全一樣', '完全沒有參考價值'], a: 0, why: '虛擬車和實車的重量、馬達、輪子、感測器高度都不一樣，最好的數字不會相同。但方向是一樣的：太抖就調小、轉不過就調大。虛擬先試，可以少跑很多趟。' },
    real: ['上傳 15-1（只要上傳這一次）', '在第 2 步的虛擬賽道上拖 kp 和速度，找到跑得穩的組合，記下來', '接 USB、把車架高，在第 4 步用 115200 連線，把同一組數字送進實車，看輪子的反應', '拔掉 USB 放到賽道上跑。拔線後板子會重新開機、回到程式裡寫的數字，所以最後要把調好的數字改進程式再上傳一次'],
    ch: { t: '又快又穩', d: '把速度 base 往上加，車子會越來越容易衝出彎道。每加一次速度，kp 也要跟著調。在虛擬賽道上找出你能跑完一圈的最快組合，記下 base、kp 和圈速。' },
    cam: [[20, 0, -40], 860, 0, .3], bench: false, car: true,
    rows: [['偏差 X', 'X', 'num', 15], ['左輪 L', 'L', 'num', 12], ['右輪 R', 'R', 'num', 12], ['圈速（秒）', '', 'lap']],
    lines: [['r', 'X', '--real', -150, 150, '實體偏差 X', false, false], ['v', 'X', '--virt', -150, 150, '虛擬偏差 X', false, false]], axis: ['−150', '150'],
    follow: { type: 'track' }, lamp: v => Math.min(1, Math.abs(v.X || 0) / 130), syncText: '同步：架高比對（虛擬車停下，讀值跟著實體）',
  },
  w16: {
    title: 'W16　賽道挑戰', sketches: ['16-1'], track: 'B', baud: 115200, tune: true,
    goal: '換一條比較難的賽道：彎更急，還有連續的左右彎。上週的參數不一定跑得完，要改參數，也可以改程式。',
    ipo: ['偏差 x', '你自己的規則', '左輪、右輪'],
    q: { t: '車子在急彎衝出去，五顆感測器全部看到白地。這時偏差 x 大約是多少？', o: ['接近 0', '很大的正數', '很大的負數'], a: 0, why: '五顆讀值都差不多，左右抵銷，x 接近 0，程式以為自己在線的正中間，就直直開走了。這是 P 控制最常見的出軌原因。' },
    real: ['在教室貼一條有急彎的賽道，或用老師準備的賽道', '先在虛擬賽道上跑完一圈，再把程式上傳到實車', '實車出軌時，看它是在哪一種彎出去的，回虛擬賽道找同一種彎來改', '記下每一次改了什麼、圈速多少'],
    ch: { t: '記住最後的方向', d: '兩個常用的改法，選一個做。一：全部看到白地時（total 很小），不要直走，照「上一次的 x」的方向繼續轉。二：|x| 很大時把 base 降下來，過了彎再加速。先在虛擬賽道試到能穩定跑完。' },
    cam: [[20, 0, -40], 860, 0, .3], bench: false, car: true,
    rows: [['偏差 X', 'X', 'num', 15], ['左輪 L', 'L', 'num', 12], ['右輪 R', 'R', 'num', 12], ['圈速（秒）', '', 'lap']],
    lines: [['r', 'X', '--real', -150, 150, '實體偏差 X', false, false], ['v', 'X', '--virt', -150, 150, '虛擬偏差 X', false, false]], axis: ['−150', '150'],
    follow: { type: 'track' }, lamp: v => Math.min(1, Math.abs(v.X || 0) / 130), syncText: '同步：架高比對（虛擬車停下，讀值跟著實體）',
  },
  w17: {
    title: 'W17　計時賽', sketches: ['16-1'], track: 'B', baud: 115200, tune: true,
    goal: '用上週改好的程式比圈速。虛擬賽每個人跑自己的，實體賽兩人一台。跑完三圈，取最快的一圈。',
    ipo: ['偏差 x', '你自己的規則', '左輪、右輪'],
    q: { t: '比賽規則是「三圈取最快的一圈，出軌不算」。哪一種調法比較划算？', o: ['穩穩跑完三圈，再慢慢加速', '一開始就調到最快', '都一樣'], a: 0, why: '出軌的那一圈不算成績。先有一個穩定跑完的版本當保底，再一點一點加速，每次只改一個數字，才知道是哪個改動讓車子變快或出軌。' },
    real: ['賽前：電池充飽，感測器離地高度和上週一樣，重新確認黑白門檻', '每組跑三圈，用碼錶計時，出軌的那一圈不算', '記下最快圈速，和你們的虛擬圈速放在一起', '賽後在學檔寫：虛擬和實體差多少，你覺得差在哪裡'],
    ch: { t: '虛擬和實體差多少', d: '把虛擬最快圈速和實體最快圈速並排寫下來。兩條賽道不一樣長，所以比的是「同一份程式、同一組參數，在兩邊各自的表現」。哪些改動在兩邊都有效？哪些只在虛擬有效？' },
    cam: [[20, 0, -40], 860, 0, .3], bench: false, car: true,
    rows: [['偏差 X', 'X', 'num', 15], ['左輪 L', 'L', 'num', 12], ['右輪 R', 'R', 'num', 12], ['圈速（秒）', '', 'lap']],
    lines: [['r', 'X', '--real', -150, 150, '實體偏差 X', false, false], ['v', 'X', '--virt', -150, 150, '虛擬偏差 X', false, false]], axis: ['−150', '150'],
    follow: { type: 'track' }, lamp: v => Math.min(1, Math.abs(v.X || 0) / 130), syncText: '同步：架高比對（虛擬車停下，讀值跟著實體）',
  },
  w9: {
    title: 'W9　一顆馬達與 L298N', sketches: ['9-1'],
    goal: 'Arduino 的腳位推不動馬達，要靠 L298N 和電池。用三條線控制一顆馬達：兩條決定方向，一條決定快慢。',
    ipo: ['這一課沒有', '函式 motor(v)', '一顆 TT 馬達'],
    q: { t: 'IN1 和 IN2 都是 LOW 的時候，馬達會怎樣？', o: ['停', '往前轉', '往後轉'], a: 0, why: '兩條方向線一高一低，電流才有方向，馬達才會轉。兩條一樣（都 LOW 或都 HIGH），馬達兩端沒有電壓差，就停。' },
    real: ['拆掉麵包板上的感測器和紅燈，只留 GND 那條藍線', '照 3D 接線：馬達兩條線鎖進 OUT1、OUT2；電池紅線進 +12V、黑線進 GND', '拔掉 L298N 上 ENA 的跳帽，再接 D11；打開電池盒開關，上傳 9-1', '馬達會轉，先把輪子架高或用手拿著；關掉序列埠監控視窗再連網頁'],
    ch: { t: '多慢還轉得動', d: '把 motor(200) 的數字慢慢改小：150、100、80、60。記下實體馬達開始轉不動的數字。虛擬馬達沒有摩擦力，多小都會轉；這是虛擬和實體第一個明顯不一樣的地方，循線時最低速度要高過這個數字。' },
    cam: CAM_CAR, bench: true,
    wiring: [
      { t: 'L298N 和馬達', h: '馬達紅線 → OUT1\n馬達黑線 → OUT2\n螺絲要鎖緊', add: ['drv', 'mot', 'ma', 'mb'], cam: [[140, 20, -40], 330, .25, .75] },
      { t: '電池', h: '電池紅線 → +12V\n電池黑線 → GND', add: ['bat', 'bp', 'bn'], cam: [[130, 14, 30], 330, .1, .75] },
      { t: '共地', h: '藍線：UNO 的 GND → －軌（近 29 欄）\n藍線：－軌（近 3 欄）→ L298N 的 GND\nArduino 和電池要共用 GND，訊號才看得懂', add: ['pg', 'cg'], cam: [[70, 12, 16], 380, .05, .78] },
      { t: '三條控制線', h: '先拔掉 ENA 的跳帽\n橘線：D11 → ENA（快慢）\n白線：D6 → IN1\n灰線：D5 → IN2', add: ['ena', 'in1', 'in2'], cam: CAM_CAR },
    ],
    rows: [['速度 V', 'V', 'val'], ['週期（秒）', 'V', 'period']],
    lines: [['r', 'V', '--real', -255, 255, '實體 V', false, true], ['v', 'V', '--virt', -255, 255, '虛擬 V', false, true]], axis: ['−255', '255'],
    follow: { type: 'mirror', map: { mot: 'V' } }, lamp: v => Math.abs(v.V || 0) / 255, syncText: '同步：3D 的馬達跟著實體板',
  },
  w10: {
    title: 'W10　兩顆馬達與函式', sketches: ['10-1'],
    goal: '兩顆馬達就是一台車的左輪和右輪。兩輪一樣快是前進，一快一慢是轉彎，一前一後是原地轉。',
    ipo: ['這一課沒有', '函式 wheels(l, r)', '左輪、右輪'],
    q: { t: '左輪往後轉、右輪往前轉，車子會怎樣？', o: ['原地左轉', '直直前進', '原地右轉'], a: 0, why: '右邊往前推、左邊往後拉，車頭就往左邊甩。兩輪速度的差，就是轉彎的力道；之後循線就是不斷調整這個差。' },
    real: ['上週那一顆馬達的線都留著', '照 3D 加第二顆馬達：兩條線鎖進 OUT3、OUT4', '拔掉 ENB 的跳帽，接上 D4 → IN3、D3 → IN4、D10 → ENB', '上傳 10-1，看兩顆輪子的方向；有一顆方向相反，就把那顆馬達的兩條線對調'],
    ch: { t: '三個動作函式', d: '用 wheels 再包三個更好讀的函式：forward()、turnLeft()、stopCar()。然後在 loop 裡只用這三個函式，走出「前進、左轉、前進、停」。下週組車之後，這些函式直接搬去用。' },
    cam: [[70, 10, -70], 560, .1, .85], bench: true,
    wiring: [
      { t: '上週的一顆馬達', h: '留著不動：L298N、左馬達、電池、共地、D11／D6／D5', add: ['drv', 'mot', 'ma', 'mb', 'bat', 'bp', 'bn', 'pg', 'cg', 'ena', 'in1', 'in2'], cam: CAM_CAR },
      { t: '第二顆馬達', h: '右馬達紅線 → OUT3\n右馬達黑線 → OUT4', add: ['mot2', 'ma2', 'mb2'], cam: [[150, 20, -100], 380, .3, .8] },
      { t: '第二組控制線', h: '先拔掉 ENB 的跳帽\n紫線：D4 → IN3\n咖啡線：D3 → IN4\n淺藍線：D10 → ENB（快慢）', add: ['in3w', 'in4w', 'enb'], cam: [[70, 10, -70], 560, .1, .85] },
    ],
    rows: [['左輪 L', 'L', 'val'], ['右輪 R', 'R', 'val'], ['週期（秒）', 'L', 'period']],
    lines: [['r', 'L', '--real', -255, 255, '實體左輪', false, true], ['r', 'R', '--real', -255, 255, '實體右輪（虛線）', true, true], ['v', 'L', '--virt', -255, 255, '虛擬左輪', false, true], ['v', 'R', '--virt', -255, 255, '虛擬右輪（虛線）', true, true]], axis: ['−255', '255'],
    follow: { type: 'mirror', map: { mot: 'L', mot2: 'R' } }, lamp: v => Math.max(Math.abs(v.L || 0), Math.abs(v.R || 0)) / 255, syncText: '同步：3D 的馬達跟著實體板',
  },
};
for (const k in LESSON) { const L = LESSON[k]; L.ids = new Set(); (L.wiring || []).forEach(s => s.add.forEach(id => L.ids.add(id))); }
for (const k of ['w11', 'w13', 'w14', 'w15', 'w16', 'w17']) LESSON[k].ids = new Set([...LESSON.w10.ids, 'p5v', 'bar', 'barv', 'barg', 'ba0', 'ba1', 'ba2', 'ba3', 'ba4']);      // the car is wired like W10; its parts are drawn on the chassis, not on the bench

/* ---------- state (kept across a republish) ---------- */
const st = { lesson: 'w1', sk: { w1: '1-1', w2: '2-1', w3: '3-1', w4: '4-1', w5: '5-1', w7: '7-1', w8: '8-1', w9: '9-1', w10: '10-1', w11: '11-1', w13: '13-1', w14: '14-1', w15: '15-1', w16: '16-1', w17: '16-1' }, code: {}, quiz: {}, checks: {}, wstep: {} };
const hot = window.claude && window.claude.hot;
if (hot && hot.snapshot) hot.snapshot(() => st);
/* each student's edits, answers and ticks stay in their own browser */
const STORE = 'line-car-course-v1'; let savedJson = '';
function saveLocal() { try { const j = JSON.stringify(st); if (j !== savedJson) { localStorage.setItem(STORE, j); savedJson = j; } } catch (e) {} }
function loadLocal() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }

/* ---------- 3D ---------- */
const stage = $('#stage');
const S3 = Scene3D.init($('#cv'), stage, { desk: true, uno: true, breadboard: true, lab: false });
const built = {};
/* five-channel line sensor bar (a generic one: the class module is not chosen yet), with a white card and a strip of black tape that slides under it */
const PITCH = 15;                 // mm between sensors
function buildBar(spec) {
  const g = new THREE.Group(), M = S3.M, y0 = 9, T = 1.6, std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .55 }, o || {}));
  g.position.set(spec.x || 0, 0, spec.z || 0); g.rotation.y = spec.rot || 0;
  S3.box(84, T, 16, std(0x1b4f9c), 0, y0 + T / 2, 0, g);
  const leds = [];
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * PITCH;
    S3.box(6, 6.2, 10, std(0x101012), x, y0 - 3.1, 2, g);
    const lm = std(0xffd0c8, { emissive: 0xff3020, emissiveIntensity: 0, roughness: .3 }); leds.push(lm);
    S3.box(1.8, .7, 1, lm, x, y0 + T + .35, 5, g).castShadow = false;
    S3.box(3.2, 1.2, 2.6, M.chip, x, y0 + T + .6, 0, g).castShadow = false;
  }
  const names = ['VCC', 'GND', 'O1', 'O2', 'O3', 'O4', 'O5'], sockets = {};
  S3.box(names.length * 2.54, 2.5, 2.54, M.header, 0, y0 + T + 1.25, -6, g);
  names.forEach((n, k) => { const x = (k - 3) * 2.54; S3.box(.64, 8.4, .64, M.gold, x, y0 + T + 4.2, -6, g).castShadow = false; sockets[n] = { x: (spec.x || 0) + x, y: y0 + T + 2.5, z: (spec.z || 0) - 6, dir: new THREE.Vector3(0, 1, 0) }; });
  let tape = null;
  if (spec.card) {
    S3.box(120, .6, 70, std(0xf4f2ec, { roughness: .9 }), 0, .3, 8, g).castShadow = false;
    tape = new THREE.Group(); g.add(tape);
    S3.box(18, .12, 70, std(0x121214, { roughness: .7 }), 0, .66, 8, tape).castShadow = false;
  }
  S3.linearize(g);
  return { group: g, sockets, tape, leds };
}
/* how black sensor i (0 left … 4 right) sees a tape centred c sensor-pitches from the middle */
const barBlack = (c, i) => Math.max(0, Math.min(1, (14 - Math.abs(c - (i - 2)) * PITCH) / 8));
for (const id in PARTS) { const sp = PARTS[id], o = sp.type === 'bar' ? buildBar(Object.assign({ card: true }, sp)) : S3.build[BUILD[sp.type]](sp); built[id] = o; S3.partsGroup.add(o.group); }
for (const id in WIRES) { const o = S3.build.wire(WIRES[id], built); built[id] = o; S3.partsGroup.add(o.group); }
built.drv.jumperA.visible = built.drv.jumperB.visible = false;
/* the car for W11: the same shared parts on a plate. Origin at the middle of the axle, on the floor; it drives toward +x. Wires are left out. */
const CAR = { track: 131, vmax: 400, slowR: .92, x0: -190, z0: -40, bar: 96 };     // mm, mm/s at full speed; the virtual right wheel is 8% slow on purpose
function buildCar() {
  const g = new THREE.Group(), std = (c, o) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: .5 }, o || {}));
  S3.box(210, 3, 104, std(0xe9e4d4, { transparent: true, opacity: .82, roughness: .2 }), 22, 49.5, 0, g);
  const mr = S3.build.mot({ x: -10, z: 40, rot: 0, stand: false }), ml = S3.build.mot({ x: -10, z: 40, rot: 0, stand: false });
  ml.group.scale.z = -1;                 // the left motor is the right one mirrored
  g.add(mr.group); g.add(ml.group);
  const un = new THREE.Group(); un.add(S3.build.uno().group); un.position.set(47.5 - 28, 51, 0); g.add(un);
  const dr = S3.build.drv({ x: 78, z: 0, rot: -Math.PI / 2 }); dr.group.position.y = 49; dr.jumperA.visible = dr.jumperB.visible = false; g.add(dr.group);
  const bt = S3.build.bat({ x: 56, z: 0, rot: 0 }); bt.group.position.y = 22; g.add(bt.group);
  const post = S3.cyl(4, 30, std(0xb9bcc0, { metalness: .8, roughness: .35 }), 16, g); post.position.set(112, 33, 0);
  const ball = new THREE.Mesh(new THREE.SphereGeometry(9, 24, 16), std(0xd8dadc, { metalness: .9, roughness: .3 })); ball.position.set(112, 9, 0); ball.castShadow = true; g.add(ball);
  const bar = buildBar({ x: 0, z: 0 }); bar.group.rotation.y = Math.PI / 2; bar.group.position.set(96, 0, 0); g.add(bar.group);
  S3.linearize(g);
  return { group: g, ml, mr, bar, x: CAR.x0, z: CAR.z0, th: 0, moving: false };
}
const benchLeds = { ledL: S3.ledL, ledTX: S3.ledTX, ledRX: S3.ledRX, ledON: S3.ledON, matrix: S3.matrix };
const car = buildCar(); S3.root.add(car.group);
Object.assign(S3, benchLeds);          // building a second UNO re-points these; keep them on the bench board
const lane = new THREE.Group(); S3.root.add(lane);
S3.box(560, .2, 6, new THREE.MeshStandardMaterial({ color: 0x121214, roughness: .8 }), 30, .12, CAR.z0, lane).castShadow = false;
S3.box(4, .25, 60, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .8 }), CAR.x0, .14, CAR.z0, lane).castShadow = false;
S3.linearize(lane);
/* tracks: closed centre lines on the mat (mm), drawn as 18 mm black tape. A is gentle, B has tighter bends and a chicane. */
function makeTrack(pts) {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true, 'catmullrom', .5);
  const P = curve.getSpacedPoints(700); P.pop();
  const n = P.length, pos = [], idx = [];
  for (let i = 0; i < n; i++) { const a = P[i], b = P[(i + 1) % n], tx = b.x - a.x, tz = b.z - a.z, L = Math.hypot(tx, tz) || 1, nx = -tz / L * 9, nz = tx / L * 9; pos.push(a.x + nx, .18, a.z + nz, a.x - nx, .18, a.z - nz); const j = (i + 1) % n; idx.push(2 * i, 2 * j, 2 * i + 1, 2 * i + 1, 2 * j, 2 * j + 1); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  const g = new THREE.Group(); g.add(new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color: 0x121214, roughness: .8, side: THREE.DoubleSide })));
  const th0 = Math.atan2(-(P[1].z - P[0].z), P[1].x - P[0].x);
  const gate = S3.box(3, .3, 56, new THREE.MeshStandardMaterial({ color: 0xf4f2ec, roughness: .8 }), P[0].x, .22, P[0].z, g); gate.rotation.y = th0; gate.castShadow = false;
  S3.linearize(g); g.visible = false; S3.root.add(g);
  return { P, n, group: g, th0, len: curve.getLength() };
}
const TRACKS = {
  A: makeTrack([[-150, 105], [40, 125], [200, 100], [255, -20], [210, -150], [60, -195], [-40, -125], [-150, -195], [-225, -95], [-215, 30]]),
  B: makeTrack([[-180, 110], [-40, 135], [60, 65], [150, 135], [250, 90], [262, -40], [185, -100], [240, -195], [100, -215], [40, -135], [-60, -205], [-200, -185], [-232, -60], [-140, -20], [-232, 45]]),
};
/* nearest track point to (x, z): [distance, index] */
function nearest(tk, x, z) { let best = 1e9, bi = 0; const P = tk.P; for (let i = 0; i < tk.n; i++) { const dx = P[i].x - x, dz = P[i].z - z, d = dx * dx + dz * dz; if (d < best) { best = d; bi = i; } } return [Math.sqrt(best), bi]; }
function carSense(tk) {                  // what the five sensors under the bar see, 0 white … 1 black
  const c = Math.cos(car.th), sn = Math.sin(car.th), out = [];
  for (let i = 0; i < 5; i++) { const lz = (i - 2) * PITCH, x = car.x + CAR.bar * c + lz * sn, z = car.z - CAR.bar * sn + lz * c; const [d, k] = nearest(tk, x, z); if (i === 2) car.idx = k; out.push(Math.max(0, Math.min(1, (14 - d) / 8))); }
  return out;
}
function carToStart(tk) { const p = tk.P[0], c = Math.cos(tk.th0), sn = Math.sin(tk.th0); car.th = tk.th0; car.x = p.x - CAR.bar * c; car.z = p.z + CAR.bar * sn; car.laps = []; car.lapT = null; car.off = false; car.lost = 0; car.idx = 0; car.moving = false; car.group.position.set(car.x, 0, car.z); car.group.rotation.y = car.th; }
function trackStep(tk, h) {              // one 5 ms step: sense, run the sketch, move
  const b = V.board; b.sens = carSense(tk);
  const was = car.idx; b.step(h);
  const d = b.hw ? b.hw.outputs(h * 1e6).drv || {} : {};
  if (!car.off) carStep(Math.round((d.v || 0) * 255), Math.round((d.vB || 0) * 255), h, true, true);
  const t = b.m ? b.m.t / 1e6 : 0;
  car.lost = Math.max(...b.sens) < .05 ? car.lost + h : 0; if (car.lost > 1.5) car.off = true;
  const seen = carSense(tk), now = car.idx;
  car.bar.leds.forEach((m, i) => { m.emissiveIntensity = 2.5 * seen[i]; });
  if (was > tk.n * .9 && now < tk.n * .1) { if (car.lapT !== null) car.laps.push(t - car.lapT); car.lapT = t; }
  if (car.lapT === null && now > tk.n * .02 && now < tk.n * .5) car.lapT = t;
}
function carReset() { car.x = CAR.x0; car.z = CAR.z0; car.th = 0; }
function carStep(l, r, dt, virt, onTrack) {       // l, r: commanded speed -255…255
  const go = !!(l || r);
  if (go && !car.moving && !onTrack) carReset();     // on the straight lane each new run starts from the line again
  car.moving = go;
  const vl = l / 255 * CAR.vmax, vr = r / 255 * CAR.vmax * (virt ? CAR.slowR : 1), v = (vl + vr) / 2;
  car.th += (vr - vl) / CAR.track * dt;  // right wheel faster → turns left (toward −z)
  car.x += v * Math.cos(car.th) * dt; car.z -= v * Math.sin(car.th) * dt;
  car.group.position.set(car.x, 0, car.z); car.group.rotation.y = car.th;
  car.mr.turn(-vr / 32.5 * dt); car.ml.turn(-vl / 32.5 * dt);
}      // this course takes both jumpers off: D11 and D10 set the speed
function focus(cam) {
  const r = stage.getBoundingClientRect(), asp = r.width / Math.max(1, r.height);
  S3.focus(new THREE.Vector3(...cam[0]), cam[1] * Math.max(1, 1.45 / asp), cam[2], cam[3]);
}
function showWiring(n) {          // the first n wiring steps of this lesson are on the bench
  const L = lessonNow(), on = new Set();
  (L.wiring || []).slice(0, n).forEach(s => s.add.forEach(id => on.add(id)));
  for (const id in built) built[id].group.visible = on.has(id);
  S3.bb.visible = L.bench; S3.uno.visible = !L.car; car.group.visible = !!L.car; lane.visible = !!L.car && !L.track;
  for (const k in TRACKS) TRACKS[k].group.visible = L.track === k;
}

/* ---------- a board: one sketch running on the lesson's circuit ---------- */
function circuitFor(lesson, pressed) {
  const parts = [], wires = [], ids = LESSON[lesson].ids;
  for (const id of ids) {
    if (id === 'bar') { for (let i = 0; i < 5; i++) parts.push({ id: 's' + i, type: 'ir', pins: { VCC: 'P:bar.VCC', GND: 'P:bar.GND', AO: 'P:bar.O' + (i + 1), DO: 'P:bar.X' + i } }); continue; }
    if (PARTS[id]) { const pins = Object.assign({}, built[id].pins); for (const n in built[id].sockets || {}) pins[n] = 'P:' + id + '.' + n; parts.push({ id, type: PARTS[id].type, pins, color: PARTS[id].color, ohm: PARTS[id].ohm, pressed: id === 'btn' && !!pressed }); }
    else wires.push({ from: WIRES[id].from, to: WIRES[id].to });
  }
  return Circuit.build(parts, wires, id => id.startsWith('P:') ? id : holePos(id).key);
}
/* the floor slider (0 white … 1 black) moves the card under the sensor; the tape edge sits around 0.42–0.64 */
const blackOf = f => Math.max(0, Math.min(1, (f - .42) / .22));
class Board {
  constructor(onText) { this.knob = .5; this.floor = 0; this.linePos = 0; this.sens = null; this.pressed = false; this.onText = onText; this.m = null; this.hw = null; this.error = null; this.lesson = null; }
  load(code, lesson) {
    const prog = Interp.compile(code);                 // throws Interp.CErr
    const hw = new Circuit.HW(circuitFor(lesson, this.pressed), { usb: true, knob: () => this.knob, floor: p => p && /^s\d$/.test(p.id) ? (this.sens ? this.sens[+p.id[1]] : barBlack(this.linePos, +p.id[1])) : blackOf(this.floor), enaJumper: () => false, enbJumper: () => false, onSerial: s => this.onText(s) });
    hw.rx = '';
    hw.serialAvailable = () => hw.rx.length;
    hw.serialRead = () => { if (!hw.rx) return -1; const c = hw.rx.charCodeAt(0); hw.rx = hw.rx.slice(1); return c; };
    hw.serialParseInt = () => { const m = /^[^-\d]*(-?\d+)/.exec(hw.rx); if (!m) { hw.rx = ''; return 0; } hw.rx = hw.rx.slice(m[0].length); return parseInt(m[1], 10); };
    this.hw = hw; this.m = new Interp.Machine(prog, hw); this.error = null; this.lesson = lesson;
  }
  step(dt) {
    if (!this.m || this.error) return;
    const r = this.m.run(this.m.t + dt * 1e6);
    if (r === 'error') this.error = this.m.error;
  }
  press(on) { on = !!on; if (on === this.pressed) return; this.pressed = on; if (this.hw) this.hw.c = circuitFor(this.lesson, on); }
  send(s) { if (this.hw) this.hw.rx += s; }
  get now() { return this.hw ? this.hw.t / 1e6 : 0; }                       // virtual seconds, at the last hardware call
  get L() { return this.hw && this.hw.mode[13] === 1 && this.hw.out[13] ? 1 : 0; }
  get tx() { return !!(this.hw && this.m && this.hw.txFlash && this.m.t - this.hw.txFlash < 40000); }
  stop() { this.m = null; this.hw = null; }
}

/* ---------- reading "K=512,B=127" lines ---------- */
function lineReader(onLine) {
  let buf = '';
  return text => { buf += text; let i; while ((i = buf.indexOf('\n')) >= 0) { const line = buf.slice(0, i).replace(/\r/g, ''); buf = buf.slice(i + 1); if (line) onLine(line); } if (buf.length > 400) buf = ''; };
}
function parseVals(line, into) { const re = /([A-Z])=(-?\d+)/g; let m, got = false; while ((m = re.exec(line))) { into[m[1]] = +m[2]; got = true; } return got; }
function periodOf(edges) { const n = edges.length; if (n < 2) return null; const a = Math.max(0, n - 4); return (edges[n - 1] - edges[a]) / (n - 1 - a); }
/* one side of the comparison: latest values, last lines, and when each key last went from 0 to 1 */
function side(clock, keep) {
  const s = { vals: {}, lines: [], edges: {}, fresh: 0, dirty: true };
  s.reset = () => { s.vals = {}; s.lines = []; s.edges = {}; s.fresh = 0; s.dirty = true; };
  s.read = lineReader(line => {
    const was = Object.assign({}, s.vals);
    if (parseVals(line, s.vals)) s.fresh = performance.now();
    for (const k in s.vals) if (s.vals[k] > 0 && !(was[k] > 0)) { const e = s.edges[k] || (s.edges[k] = []); e.push(clock()); if (e.length > 8) e.shift(); }
    s.lines.push(line); if (s.lines.length > keep) s.lines.shift(); s.dirty = true;
  });
  return s;
}
const V = side(() => V.board.now, 60); V.running = false;
V.board = new Board(s => V.read(s));
const T = side(() => T.src === 'sim' ? T.sim.now : performance.now() / 1000, 5);   // the stand-in is timed by its own clock, a USB board by arrival time T.src = null; T.port = null; T.reader = null; T.usbOk = 'serial' in navigator;
T.sim = new Board(s => { if (T.src === 'sim') T.read(s); });
T.sim.knob = 300 / 1023;

function lessonNow() { return LESSON[st.lesson]; }
const codeNow = () => $('#code').value;
const realLive = () => !!T.src && performance.now() - T.fresh < 1500;
const syncOn = () => $('#sync').checked && realLive();

function say(id, text, kind) { const n = $(id); n.textContent = text; n.className = 'note' + (kind ? ' ' + kind : ''); n.hidden = !text; }
function errText(e) { return e && e.zh ? `第 ${e.line} 行：${e.zh}` : String(e && e.message || e); }

/* ---------- virtual run ---------- */
function runVirtual() {
  try { V.board.load(codeNow(), st.lesson); }
  catch (e) { say('#vErr', '程式有錯，虛擬板沒有執行。' + errText(e), 'bad'); stopVirtual(); return false; }
  say('#vErr', '');
  V.running = true; V.reset();
  V.board.knob = +$('#vKnob').value / 1023; V.board.floor = +$('#vFloor').value / 100;
  const L = lessonNow(); if (L.wiring && st.wstep[st.lesson] !== L.wiring.length) { st.wstep[st.lesson] = L.wiring.length; renderWiring(); focus(L.cam); }
  if (L.track) carToStart(TRACKS[L.track]);
  if (L.tune) for (const [name, id] of [['kp', '#tKp'], ['base', '#tBase']]) { const m = new RegExp('int\\s+' + name + '\\s*=\\s*(-?\\d+)').exec(codeNow()); if (m) { $(id).value = m[1]; $(id + 'V').textContent = $(id).value; } }
  $('#bStop').disabled = false; $('#bRun').textContent = '▶ 重新執行';
  return true;
}
function stopVirtual() {
  V.running = false; V.board.stop(); $('#bStop').disabled = true; $('#bRun').textContent = '▶ 在虛擬板執行'; setBuzz(false);
}

/* ---------- real side ---------- */
function uploadSim() {
  try { T.sim.load(codeNow(), st.lesson); }
  catch (e) { say('#twMsg', '程式有錯，沒有上傳到模擬板。' + errText(e), 'bad'); return false; }
  T.sim.knob = +$('#simKnob').value / 1023; T.sim.floor = +$('#simFloor').value / 100; T.sim.linePos = +$('#simLine').value / 10; T.reset();
  say('#twMsg', `模擬實體板正在跑「${SK[st.sk[st.lesson]].name}」。這是示範用的替身，數值不是從真的板子來的。`, 'ok');
  return true;
}
async function disconnect(quiet) {
  if (T.src === 'usb') { try { if (T.reader) await T.reader.cancel(); } catch (e) {} try { if (T.port) await T.port.close(); } catch (e) {} T.port = null; T.reader = null; }
  if (T.src === 'sim') T.sim.stop();
  const had = T.src; T.src = null; T.reset(); renderTwin();
  if (had && !quiet) say('#twMsg', '已中斷。');
}
async function connectSim() {
  await disconnect(true);
  T.src = 'sim';
  if (!uploadSim()) T.src = null;
  renderTwin();
  if (T.src && !V.running) runVirtual();
}
async function connectUsb() {
  if (!T.usbOk) { say('#twMsg', '這個瀏覽器不能用 USB 連線。請用電腦版 Chrome 或 Edge 開這一頁；手機上先用模擬實體板。', 'bad'); return; }
  await disconnect(true);
  try {
    const port = await navigator.serial.requestPort();
    await port.open({ baudRate: lessonNow().baud || 9600 });
    T.port = port; T.src = 'usb'; renderTwin();
    say('#twMsg', '已連上 USB，等板子印出資料。沒有反應的話，檢查程式有沒有上傳、IDE 的序列埠監控視窗有沒有關。', 'ok');
    if (!V.running) runVirtual();
    const dec = new TextDecoder();
    T.reader = port.readable.getReader();
    try { for (;;) { const { value, done } = await T.reader.read(); if (done) break; T.read(dec.decode(value, { stream: true })); } }
    catch (e) { say('#twMsg', 'USB 連線中斷了：' + e.message, 'bad'); }
    finally { try { T.reader.releaseLock(); } catch (e) {} }
  } catch (e) {
    T.src = null; renderTwin();
    const blocked = /permission|policy|disallow|denied|security/i.test(String(e && (e.name + ' ' + e.message)));
    say('#twMsg', e && e.name === 'NotFoundError' ? '沒有選連接埠。' : blocked ? '瀏覽器不允許這一頁用 USB 連線。請直接開這一頁的網址（不要嵌在別的頁面裡），用電腦版 Chrome 或 Edge。' : '連不上：' + (e && e.message || e), 'bad');
  }
}
async function sendReal(text, toVirtual) {
  if (T.src === 'sim') T.sim.send(text);
  else if (T.src === 'usb' && T.port && T.port.writable) {
    try { const w = T.port.writable.getWriter(); await w.write(new TextEncoder().encode(text)); w.releaseLock(); } catch (e) { say('#twMsg', '送不出去：' + e.message, 'bad'); }
  }
  if ((toVirtual || $('#sync').checked) && V.running) V.board.send(text);     // the twin gets the same message; tuning always reaches it
}

/* ---------- buzzer sound (off until the box is ticked) ---------- */
let actx = null, gain = null, buzzing = false;
function setBuzz(on) {
  on = !!on && $('#snd').checked && !!gain;
  if (on === buzzing) return; buzzing = on;
  const t = actx.currentTime; gain.gain.cancelScheduledValues(t); gain.gain.setTargetAtTime(on ? .04 : 0, t, .004);
}
$('#snd').addEventListener('change', e => {
  if (!e.target.checked) { if (gain) { buzzing = false; gain.gain.setTargetAtTime(0, actx.currentTime, .004); } return; }
  try {
    if (!actx) { actx = new (window.AudioContext || window.webkitAudioContext)(); const o = actx.createOscillator(); gain = actx.createGain(); gain.gain.value = 0; o.type = 'square'; o.frequency.value = 2300; o.connect(gain); gain.connect(actx.destination); o.start(); }
    if (actx.state === 'suspended') actx.resume();
  } catch (err) { e.target.checked = false; }
});

/* ---------- rendering the lesson ---------- */
function renderRoad() {
  const road = $('#road'); road.textContent = '';
  for (const [n, title, key] of WEEKS) {
    const live = key && LESSON[key];
    const b = el(live ? 'button' : 'div', 'wk' + (live ? ' live' : '') + (key === 'port' ? ' port' : '') + (live && st.lesson === key ? ' on' : ''));
    b.append(el('b', '', 'W' + n), el('span', '', title));
    if (live) { b.type = 'button'; b.addEventListener('click', () => { location.hash = key; setLesson(key); }); b.setAttribute('aria-pressed', st.lesson === key); }
    road.append(b);
  }
}
function renderWiring() {
  const L = lessonNow(), box = $('#wireBox');
  box.hidden = !L.wiring; if (!L.wiring) { showWiring(0); return; }
  const n = Math.max(0, Math.min(L.wiring.length, st.wstep[st.lesson] | 0)); st.wstep[st.lesson] = n;
  const stp = $('#wStep'); stp.textContent = '';
  if (n === 0) stp.append('桌上現在只有 UNO 和麵包板。共 ' + L.wiring.length + ' 步。');
  else { const s = L.wiring[n - 1], h = el('span', 'holes', s.h); h.style.whiteSpace = 'pre-line'; stp.append(el('b', '', n + '/' + L.wiring.length), s.t, h); }
  const dots = $('#wDots'); dots.textContent = ''; L.wiring.forEach((_, i) => dots.append(el('i', i < n ? 'd' : '')));
  $('#wPrev').disabled = n === 0; $('#wNext').disabled = n === L.wiring.length;
  showWiring(n);
}
function renderSketchTabs() {
  const L = lessonNow(), bar = $('#skTabs'); bar.textContent = '';
  for (const id of L.sketches) {
    const b = el('button', id === st.sk[st.lesson] ? 'on' : '', SK[id].name); b.type = 'button';
    b.addEventListener('click', () => { keepCode(); st.sk[st.lesson] = id; loadCode(); renderSketchTabs(); if (V.running) runVirtual(); renderTwin(); });
    bar.append(b);
  }
}
function keepCode() { const id = st.sk[st.lesson]; if (codeNow() === SK[id].code) delete st.code[id]; else st.code[id] = codeNow(); }
function loadCode() { const id = st.sk[st.lesson]; $('#code').value = st.code[id] !== undefined ? st.code[id] : SK[id].code; }
function renderQuiz() {
  const q = lessonNow().q, box = $('#qOpts'), pick = st.quiz[st.lesson];
  $('#qText').textContent = q.t; box.textContent = '';
  q.o.forEach((t, i) => {
    const b = el('button', 'btn' + (pick !== undefined && i === q.a ? ' right' : pick === i ? ' wrong' : ''), t); b.type = 'button';
    b.addEventListener('click', () => { st.quiz[st.lesson] = i; renderQuiz(); });
    box.append(b);
  });
  const why = $('#qWhy'); why.hidden = pick === undefined;
  if (pick !== undefined) { why.textContent = (pick === q.a ? '答對了。' : '再想一下，答案是「' + q.o[q.a] + '」。') + q.why; why.className = 'note ' + (pick === q.a ? 'ok' : 'bad'); }
}
function renderChecks() {
  const L = lessonNow(), box = $('#realList'); box.textContent = '';
  L.real.forEach((t, i) => {
    const key = st.lesson + '-' + i, lab = el('label'), cb = el('input');
    cb.type = 'checkbox'; cb.id = 'chk-' + key; cb.checked = !!st.checks[key];
    cb.addEventListener('change', () => { st.checks[key] = cb.checked; });
    lab.append(cb, el('span', '', t)); box.append(lab);
  });
}
function renderTwin() {
  const L = lessonNow(), w5 = st.lesson === 'w5', ft = L.follow.type;
  $('#simBoard').hidden = T.src !== 'sim'; $('#usbRow').hidden = T.src !== 'usb';
  $('#simKnobRow').hidden = ft !== 'knob'; $('#simBtnRow').hidden = ft !== 'btn'; $('#simFloorRow').hidden = ft !== 'floor'; $('#simLineRow').hidden = ft !== 'line' && ft !== 'track';
  $('#bSim').classList.toggle('pri', T.src === 'sim'); $('#bUsb').classList.toggle('pri', T.src === 'usb');
  $('#syncT').textContent = L.syncText;
  $('#webCtl').hidden = !w5;
  const can52 = st.sk.w5 === '5-2';
  $('#webB').disabled = !T.src || !can52; $('#bKnob').disabled = !T.src || !can52;
  $('#webNote').textContent = !can52 ? '要先在第 2 步換成 5-2，並上傳到板子。' : !T.src ? '先接上一塊板子。' : '拖滑桿就會送出。';
  const tb = $('#cmp tbody'); tb.textContent = '';
  L.rows.forEach((r, i) => { const tr = el('tr'); tr.dataset.i = i; tr.append(el('td', '', r[0]), el('td', 'v', '—'), el('td', 'r', '—'), el('td')); tr.lastChild.append(el('span', 'pill', '等資料')); tb.append(tr); });
  const lg = $('#legend'); lg.textContent = '';
  if (L.lines) for (const [, , c, , , t] of L.lines) { const s = el('span'), i = el('i'); i.style.background = `var(${c})`; s.append(i, t); lg.append(s); }
  else lg.append(el('span', '', L.legend));
  hist.length = 0;
}
function setLesson(key) {
  if (!LESSON[key]) return;
  keepCode(); stopVirtual(); if (T.src === 'sim') { T.sim.stop(); T.src = null; }
  const reBaud = T.src === 'usb' && (lessonNow().baud || 9600) !== (LESSON[key].baud || 9600);
  st.lesson = key; T.reset(); V.reset(); V.board.press(false); T.sim.press(false);
  const L = LESSON[key], ft = L.follow.type;
  $('#lTitle').textContent = L.title; $('#lGoal').textContent = L.goal;
  $('#ipoI').textContent = L.ipo[0]; $('#ipoP').textContent = L.ipo[1]; $('#ipoO').textContent = L.ipo[2];
  $('#chT').textContent = L.ch.t; $('#chD').textContent = L.ch.d;
  $('#vKnobRow').hidden = ft !== 'knob'; $('#vBtnRow').hidden = ft !== 'btn'; $('#vFloorRow').hidden = ft !== 'floor'; $('#vLineRow').hidden = ft !== 'line'; V.board.sens = null; $('#tuneCtl').hidden = !L.tune; $('#lapBox').hidden = !L.track; if (L.track) carToStart(TRACKS[L.track]); else { carReset(); car.moving = false; car.group.position.set(car.x, 0, car.z); car.group.rotation.y = 0; } $('#sndRow').hidden = !L.ids.has('bz');
  $('#vMon').textContent = '按「執行」後，虛擬板印出的字會出現在這裡。'; say('#vErr', '');
  say('#twMsg', '還沒連線。手邊沒有板子時，先用「模擬實體板」看整個流程。');
  renderRoad(); renderSketchTabs(); loadCode(); renderQuiz(); renderWiring(); renderChecks(); renderTwin();
  focus(L.wiring && st.wstep[key] ? L.wiring[st.wstep[key] - 1].cam : L.cam);
  if (reBaud) disconnect(true).then(() => say('#twMsg', '這一課的連線速度是 ' + (L.baud || 9600) + '，和剛才不同，所以先中斷了。請再按一次「接上 USB 實體板」。', 'bad'));
}

/* ---------- comparison table and strip chart ---------- */
const hist = [];                  // { t, r: values or null, v: values or null }
function fmt(v, d) { return v === null || v === undefined || isNaN(v) ? '—' : d ? v.toFixed(d) : String(Math.round(v)); }
function updateTable() {
  const L = lessonNow(), live = realLive(), run = V.running;
  for (const tr of $('#cmp tbody').children) {
    const [, key, kind, extra] = L.rows[+tr.dataset.i]; let v, r, tol = 0, d = 0, words = null;
    if (kind === 'period') { v = run ? periodOf(V.edges[key] || []) : null; r = live ? periodOf(T.edges[key] || []) : null; d = 2; }
    else { v = run ? V.vals[key] : null; r = live ? T.vals[key] : null; if (kind === 'num') tol = extra; else words = extra; }
    if (kind === 'lap') { const lp = car.laps || [], bestL = lp.length ? Math.min(...lp) : null; tr.children[1].textContent = bestL ? bestL.toFixed(2) : '—'; tr.children[2].textContent = '用碼錶'; const p = tr.children[3].firstChild; p.textContent = !run ? '未執行' : car.off ? '出軌' : lp.length ? '最快 ' + lp.length + ' 圈中' : '第一圈'; p.className = 'pill' + (run && car.off ? ' bad' : lp.length ? ' ok' : ''); continue; }
    if (kind === 'vonly') { tr.children[1].textContent = run ? fmt(v, 0) : '—'; tr.children[2].textContent = '用尺量'; const p = tr.children[3].firstChild; const ok = run && Math.abs(v) <= 10; p.textContent = !run ? '未執行' : ok ? '夠直' : '歪了'; p.className = 'pill' + (run ? ok ? ' ok' : ' bad' : ''); continue; }
    const have = v !== null && v !== undefined && r !== null && r !== undefined;
    if (kind === 'period' && have) tol = Math.max(.08, r * .04);
    const show = x => x === null || x === undefined ? '—' : words ? words[x ? 1 : 0] : fmt(x, d);
    tr.children[1].textContent = show(v); tr.children[2].textContent = show(r);
    const p = tr.children[3].firstChild;
    if (!have) { p.textContent = !T.src ? '未連線' : '等資料'; p.className = 'pill'; }
    else if (kind === 'state' || kind === 'val') { p.textContent = L.car ? '看偏離' : '看週期'; p.className = 'pill'; }
    else { const ok = Math.abs(v - r) <= tol; p.textContent = ok ? '一致' : words ? '不同' : '差 ' + fmt(Math.abs(v - r), d); p.className = 'pill ' + (ok ? 'ok' : 'bad'); }
  }
  $('#rawReal').textContent = T.lines.length ? T.lines.join('\n') : '（實體板印出的字）';
}
const chart = $('#chart'), cg = chart.getContext('2d');
function drawChart(now) {
  const L = lessonNow(), dpr = Math.min(2, window.devicePixelRatio || 1), w = chart.clientWidth, h = chart.clientHeight;
  if (chart.width !== Math.round(w * dpr)) { chart.width = Math.round(w * dpr); chart.height = Math.round(h * dpr); }
  cg.setTransform(dpr, 0, 0, dpr, 0, 0); cg.clearRect(0, 0, w, h);
  const cs = getComputedStyle(document.documentElement), col = n => cs.getPropertyValue(n).trim();
  const SPAN = 8000, padL = 34, padR = 8, padT = 8, padB = 18, X = t => padL + (w - padL - padR) * (1 - (now - t) / SPAN);
  cg.font = '11px "IBM Plex Mono", monospace'; cg.fillStyle = col('--ink-3'); cg.strokeStyle = col('--rule'); cg.lineWidth = 1; cg.setLineDash([]);
  for (let s = 0; s <= 8; s += 2) { const x = X(now - s * 1000); cg.beginPath(); cg.moveTo(x, padT); cg.lineTo(x, h - padB); cg.stroke(); cg.textAlign = s === 0 ? 'right' : 'center'; cg.fillText(s === 0 ? '現在' : '−' + s + ' 秒', x, h - 5); }
  const line = (sd, key, color, y0, y1, max, step, dash, min = 0) => {
    cg.strokeStyle = color; cg.lineWidth = dash ? 1.5 : 2; cg.setLineDash(dash ? [4, 4] : []); cg.beginPath(); let pen = false, py = 0;
    for (const p of hist) {
      const v = p[sd] ? p[sd][key] : undefined; if (v === null || v === undefined) { pen = false; continue; }
      const x = X(p.t), y = y1 - (y1 - y0) * Math.max(0, Math.min(1, (v - min) / (max - min)));
      if (!pen) { cg.moveTo(x, y); pen = true; } else { if (step) cg.lineTo(x, py); cg.lineTo(x, y); }
      py = y;
    }
    cg.stroke(); cg.setLineDash([]);
  };
  cg.textAlign = 'left'; cg.fillStyle = col('--ink-3');
  if (L.lines) {
    cg.fillText(L.axis[1], 2, padT + 9); cg.fillText(L.axis[0], 2, h - padB);
    for (const [sd, key, c, min, max, , dash, step] of L.lines) line(sd, key, col(c), padT + 2, h - padB - 2, max, !!step, !!dash, min);
  } else {
    const n = L.lanes.length, lane = (h - padT - padB) / n;
    L.lanes.forEach(([sd, key, c], i) => {
      const top = padT + i * lane, real = sd === 'real';
      if (i && real !== (L.lanes[i - 1][0] === 'real')) { cg.strokeStyle = col('--ink-3'); cg.lineWidth = 1; cg.beginPath(); cg.moveTo(0, top); cg.lineTo(w, top); cg.stroke(); }
      cg.fillStyle = col('--ink-3'); cg.fillText((real ? '實' : '虛') + key, 2, top + lane / 2 + 4);
      line(real ? 'r' : 'v', key, c || col(real ? '--real' : '--virt'), top + Math.min(6, lane * .22), top + lane - Math.min(5, lane * .18), 1, true);
    });
  }
}

/* ---------- frame loop ---------- */
let last = performance.now(), uiT = 0;
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  const L = lessonNow(), ft = L.follow.type, sync = syncOn();
  if (T.src === 'sim') { T.sim.knob = +$('#simKnob').value / 1023; T.sim.floor = +$('#simFloor').value / 100; T.sim.linePos = +$('#simLine').value / 10; T.sim.step(dt); if (T.sim.error) { say('#twMsg', '模擬板執行時出錯。' + errText(T.sim.error), 'bad'); T.sim.stop(); } }
  if (V.running) {
    if (sync && ft === 'knob' && T.vals.K !== undefined) { V.board.knob = T.vals.K / 1023; $('#vKnob').value = T.vals.K; $('#vKnobV').textContent = T.vals.K; }
    if (sync && ft === 'btn' && T.vals.P !== undefined) V.board.press(T.vals.P);
    if (!L.track) V.board.sens = sync && ft === 'line' && T.vals.E !== undefined ? ['A', 'B', 'C', 'D', 'E'].map(k => Math.max(0, Math.min(1, ((T.vals[k] || 0) - 90) / 840))) : null;
    if (!L.track && !V.board.sens) V.board.linePos = +$('#vLine').value / 10;
    if (sync && ft === 'floor' && T.vals.A !== undefined) { V.board.floor = .42 + .22 * Math.max(0, Math.min(1, (T.vals.A - 90) / 840)); $('#vFloor').value = Math.round(V.board.floor * 100); }
    if (L.track && !sync) { const n = Math.max(1, Math.round(dt / .005)); for (let k = 0; k < n && V.board.m; k++) trackStep(TRACKS[L.track], dt / n); }
    else { if (L.track) V.board.sens = ['A', 'B', 'C', 'D', 'E'].map(k => Math.max(0, Math.min(1, ((T.vals[k] || 90) - 90) / 840))); V.board.step(dt); }
    if (V.board.error) { say('#vErr', '執行時出錯。' + errText(V.board.error), 'bad'); stopVirtual(); }
  }
  /* outputs → 3D: from the virtual board, or straight from the real board's signal when this lesson mirrors it */
  const mirror = sync && ft === 'mirror' ? L.follow.map : null;
  const out = V.running && V.board.hw ? V.board.hw.outputs(dt * 1e6) : {};
  S3.ledL.emissiveIntensity = (mirror && mirror.board ? T.vals[mirror.board] : V.running && V.board.L) ? 2.2 : 0;
  S3.ledTX.emissiveIntensity = V.running && V.board.tx ? 2.2 : 0;
  S3.ledON.emissiveIntensity = V.running || T.src ? 1.6 : 0;
  S3.usb.visible = (V.running || !!T.src) && !L.car;
  let ring = false;
  for (const id of L.ids) {
    const p = PARTS[id]; if (!p) continue; const o = built[id], u = out[id] || {};
    if (p.type === 'led') { const br = mirror && mirror[id] ? (T.vals[mirror[id]] ? 1 : 0) : u.on ? (u.b !== undefined ? u.b : 1) : 0; o.mat.emissiveIntensity = 6 * br; o.spr.material.opacity = br; o.light.intensity = 2.2 * br; }
    else if (p.type === 'buzzer') {
      const on = mirror && mirror[id] ? !!T.vals[mirror[id]] : !!u.on; ring = ring || on;
      o.waves.forEach((wv, i) => { if (!on) { wv.material.opacity = 0; return; } const ph = ((now / 600) + i / 3) % 1; wv.scale.setScalar(1 + ph * 1.4); wv.position.y = BB.h + 11.5 + ph * 6; wv.material.opacity = .7 * (1 - ph); });
    }
    else if (p.type === 'pot') o.knob.rotation.y = -(V.board.knob - .5) * 1.5 * Math.PI;
    else if (p.type === 'btn') o.cap.position.y = o.capY - (V.board.pressed ? .9 : 0);
    else if (p.type === 'ir') o.card.position.z = -22 * V.board.floor;
    else if (p.type === 'bar') {
      const b = [0, 1, 2, 3, 4].map(i => V.board.sens ? V.board.sens[i] : barBlack(V.board.linePos, i)), sum = b.reduce((x, y) => x + y, 0);
      o.tape.position.x = (V.board.sens ? (sum > .05 ? b.reduce((x, y, i) => x + y * (i - 2), 0) / sum : 0) : V.board.linePos) * PITCH;
      o.leds.forEach((m, i) => { m.emissiveIntensity = V.running ? 2.5 * b[i] : 0; });
    }
    else if (p.type === 'drv') o.pled.emissiveIntensity = u.power ? 3 : 0;
    else if (p.type === 'mot') { const v = mirror && mirror[id] ? (T.vals[mirror[id]] || 0) / 255 : u.v || 0; if (v) o.turn(-v * 200 / 60 * 2 * Math.PI * dt); }
  }
  setBuzz(ring);
  if (L.car && !L.track) {            // the car follows the virtual board, or the real board's commanded speeds when sync is on
    const d = out.drv || {}, src = mirror ? T.vals : V.running ? { L: Math.round((d.v || 0) * 255), R: Math.round((d.vB || 0) * 255) } : { L: 0, R: 0 };
    carStep(src.L || 0, src.R || 0, dt, true);
    if (V.running) V.vals.Y = Math.round(car.z - CAR.z0);
  }
  const tag = $('#tag');
  tag.textContent = mirror && !L.car ? '3D 顯示：實體板的訊號' : sync && ft === 'knob' ? '3D 顯示：虛擬板（旋鈕跟著實體）' : sync && ft === 'btn' ? '3D 顯示：虛擬板（按鈕跟著實體）' : sync && ft === 'floor' ? '3D 顯示：虛擬板（地面跟著實體）' : sync && ft === 'line' ? '3D 顯示：虛擬板（五顆讀值跟著實體）' : sync && ft === 'track' ? '架高比對中：虛擬車停下' : ft === 'track' ? '3D 顯示：虛擬車在虛擬賽道上' : mirror && L.car ? '3D 顯示：虛擬車照實體板的速度走' : '3D 顯示：虛擬板';
  tag.classList.toggle('real', !!mirror);
  /* history for the chart */
  hist.push({ t: now, r: realLive() ? Object.assign({}, T.vals) : null, v: V.running ? Object.assign({}, V.vals) : null });
  while (hist.length && now - hist[0].t > 8500) hist.shift();
  S3.render(dt);
  if (now - uiT > 120) {
    uiT = now;
    if (V.dirty) { V.dirty = false; const mon = $('#vMon'); mon.textContent = V.lines.slice(-40).join('\n'); mon.scrollTop = mon.scrollHeight; }
    updateTable(); drawChart(now);
    if (L.track) { const lp = car.laps || []; $('#lapBox').textContent = !V.running ? '按「執行」，虛擬車從起跑線出發。賽道一圈約 ' + (TRACKS[L.track].len / 1000).toFixed(2) + ' 公尺。' : car.off ? '出軌了：五顆感測器超過 1.5 秒都看不到黑線。改程式或參數，再按重新執行。' : lp.length ? '圈速：' + lp.map(x => x.toFixed(2)).join('、') + ' 秒　最快 ' + Math.min(...lp).toFixed(2) + ' 秒' : '第一圈進行中…'; }
    if (T.src === 'sim') { const lamp = $('#simLamp'), b = Math.max(0, Math.min(1, L.lamp(T.vals) || 0)); lamp.style.background = `rgb(${Math.round(90 + 165 * b)}, ${Math.round(26 + 60 * b)}, ${Math.round(18 + 20 * b)})`; lamp.style.boxShadow = b > .05 ? `0 0 ${Math.round(10 * b)}px rgba(255,80,40,${.8 * b})` : 'none'; }
  }
  requestAnimationFrame(frame);
}

/* ---------- wiring up the controls ---------- */
function hold(btn, set) {         // a button that is "pressed" only while held
  const dn = e => { e.preventDefault(); btn.classList.add('down'); set(true); }, up = () => { btn.classList.remove('down'); set(false); };
  btn.addEventListener('pointerdown', e => { try { btn.setPointerCapture(e.pointerId); } catch (x) {} dn(e); });
  for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'blur']) btn.addEventListener(n, up);
  btn.addEventListener('keydown', e => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) dn(e); });
  btn.addEventListener('keyup', e => { if (e.key === ' ' || e.key === 'Enter') up(); });
  btn.addEventListener('contextmenu', e => e.preventDefault());
}
hold($('#vBtn'), on => V.board.press(on));
hold($('#simBtn'), on => T.sim.press(on));
$('#bRun').addEventListener('click', runVirtual);
$('#bStop').addEventListener('click', stopVirtual);
$('#bReset').addEventListener('click', () => { const id = st.sk[st.lesson]; delete st.code[id]; loadCode(); if (V.running) runVirtual(); });
$('#code').addEventListener('input', keepCode);
$('#vKnob').addEventListener('input', e => { $('#vKnobV').textContent = e.target.value; V.board.knob = +e.target.value / 1023; });
$('#simKnob').addEventListener('input', e => { $('#simKnobV').textContent = e.target.value; });
$('#vFloor').addEventListener('input', e => { V.board.floor = +e.target.value / 100; });
$('#vLine').addEventListener('input', e => { V.board.linePos = +e.target.value / 10; });
$('#wPrev').addEventListener('click', () => { const L = lessonNow(); st.wstep[st.lesson]--; renderWiring(); const n = st.wstep[st.lesson]; focus(n ? L.wiring[n - 1].cam : L.cam); });
$('#wNext').addEventListener('click', () => { const L = lessonNow(); st.wstep[st.lesson] = (st.wstep[st.lesson] | 0) + 1; renderWiring(); focus(L.wiring[st.wstep[st.lesson] - 1].cam); });
$('#bSim').addEventListener('click', connectSim);
$('#bUsb').addEventListener('click', connectUsb);
$('#bOffSim').addEventListener('click', () => disconnect());
$('#bOffUsb').addEventListener('click', () => disconnect());
$('#bUp').addEventListener('click', uploadSim);
let webT = 0;
$('#webB').addEventListener('input', e => { $('#webBV').textContent = e.target.value; const now = performance.now(); if (now - webT > 60) { webT = now; sendReal(e.target.value + '\n'); } });
$('#webB').addEventListener('change', e => sendReal(e.target.value + '\n'));
$('#bKnob').addEventListener('click', () => sendReal('-1\n'));
let tuneT = 0;
function sendTune(force) { const kp = $('#tKp').value, bs = $('#tBase').value; $('#tKpV').textContent = kp; $('#tBaseV').textContent = bs; const now = performance.now(); if (force || now - tuneT > 80) { tuneT = now; sendReal(kp + ' ' + bs + '\n', true); } }
for (const id of ['#tKp', '#tBase']) { $(id).addEventListener('input', () => sendTune(false)); $(id).addEventListener('change', () => sendTune(true)); }
for (const a of document.querySelectorAll('.flow a')) a.addEventListener('click', e => { e.preventDefault(); const t = document.querySelector(a.getAttribute('href')); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' }); });
addEventListener('resize', () => S3.resize());
addEventListener('hashchange', () => { const k = location.hash.slice(1); if (LESSON[k] && k !== st.lesson) setLesson(k); });

function start(saved) {
  if (!saved || !saved.lesson) saved = loadLocal();
  if (saved && saved.lesson) { for (const k of ['lesson', 'code', 'quiz', 'checks']) if (saved[k]) st[k] = saved[k]; Object.assign(st.sk, saved.sk || {}); Object.assign(st.wstep, saved.wstep || {}); }
  const k = location.hash.slice(1);
  if (LESSON[k]) st.lesson = k;
  if (!LESSON[st.lesson]) st.lesson = 'w1';
  loadCode();                       // so keepCode() inside setLesson stores the right text
  setLesson(st.lesson);
  if (!T.usbOk) $('#bUsb').title = '需要電腦版 Chrome 或 Edge';
  setInterval(saveLocal, 1500); addEventListener('pagehide', saveLocal);
  requestAnimationFrame(frame);
}
if (hot && hot.ready) hot.ready(start); else start(hot && hot.data || {});
window.__twin = { st, V, T, S3, runVirtual, connectSim, sendReal, setLesson, trackStep, TRACKS, car };
})();
