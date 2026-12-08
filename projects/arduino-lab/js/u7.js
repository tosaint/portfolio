/* ================= U7 光敏電阻與可變電阻 ================= */
Object.assign(PARTS, {
  ldr: { type: 'ldr', a: 'e7', b: 'f7' },
  r10k: { type: 'res', a: 'c7', b: 'c3', ohm: 10000 },
  pot: { type: 'pot', a: 'f21', w: 'f19', b: 'f17' },
});
Object.assign(WIRES, {
  ldr5: { from: 'j7', to: 'B+7', color: 'red' },
  ldrg: { from: 'e3', to: 'B-3', color: 'blue' },
  wa0: { from: 'U:A0', to: 'b7', color: 'white', lift: 6 },
  pot5: { from: 'j17', to: 'B+17', color: 'red' },
  potg: { from: 'j21', to: 'B-21', color: 'blue' },
  wa1: { from: 'U:A1', to: 'j19', color: 'yellow', lift: 4 },
  d6l: { from: 'U:D6', to: 'b27', color: 'purple', lift: 6 },
});
Object.assign(CODE, {
'7-1': `void setup() {
  Serial.begin(9600);
}
void loop() {
  int v = analogRead(A0);   // 0～1023：越亮越大
  Serial.println(v);
  delay(200);
}`,
'7-2': `// 自動夜燈：變暗就開燈
void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);       // LED
}
void loop() {
  int v = analogRead(A0);
  Serial.println(v);
  if (v < 400) digitalWrite(7, HIGH);   // 暗：開燈
  else digitalWrite(7, LOW);            // 亮：關燈
  delay(200);
}`,
'7-3': `void setup() {
  Serial.begin(9600);
}
void loop() {
  int k = analogRead(A1);   // 旋鈕：0～1023
  Serial.println(k);
  delay(200);
}`,
'7-4': `// 旋鈕控制伺服：把 0～1023 換成 0～180 度
#include <Servo.h>
Servo clhs;
void setup() {
  Serial.begin(9600);
  clhs.attach(3);
}
void loop() {
  int k = analogRead(A1);
  int angle = map(k, 0, 1023, 0, 180);
  Serial.println(angle);
  clhs.write(angle);
  delay(20);
}`,
'7-5': `// 旋鈕調光：把 0～1023 換成 0～255，用 PWM 控制亮度
void setup() {
  Serial.begin(9600);
  pinMode(6, OUTPUT);                    // LED 改接 D6：有 ~ 的腳位才能調亮度
}
void loop() {
  int k = analogRead(A1);                // 旋鈕：0～1023
  int light = map(k, 0, 1023, 0, 255);   // 亮度：0～255
  Serial.println(light);
  analogWrite(6, light);                 // PWM：開的時間越長，看起來越亮
  delay(20);
}`,
});
const LESSONS_U7 = [
{ id: '7-1', t: '光敏電阻讀值', te: 'Read a photoresistor', tag: '例題', pts: '',
  goal: '用 analogRead 讀光線：越亮數字越大。', goale: 'Read light with analogRead: the brighter, the bigger.',
  steps: [
  { t: '插上光敏電阻', te: 'Plug in the photoresistor',
    p: [['光敏電阻 LDR', 'photoresistor', 1]],
    d: '光敏電阻跨在溝槽上：一腳 e7、一腳 f7。它沒有方向，光越強電阻越小。', de: 'Straddle the groove: one leg in e7, the other in f7. It has no polarity; the more light, the lower its resistance.',
    c: '兩支腳在溝槽兩邊。', ce: 'The legs sit on opposite sides of the groove.',
    w: '它是「電阻」，不是開關：要配一顆固定電阻做「分壓」，Arduino 才量得到電壓變化。', we: 'It is a resistor, not a switch: it needs a fixed resistor beside it (a divider) for the Arduino to see a voltage change.',
    add: ['ldr'], mk: ['e7', 'f7'], cam: [[60, 10, 0], 130, -.2, .72] },
  { t: '10kΩ 電阻和電源', te: '10 kΩ resistor and power',
    p: [['10kΩ 電阻', '10 kΩ resistor', 1], ['杜邦線', 'jumpers', 4]],
    d: '10kΩ（棕黑橙金）從 c7 接到 c3；e3 接 － 軌，j7 接 ＋ 軌；UNO 的 5V、GND 接電源軌。', de: 'The 10 kΩ (brown, black, orange, gold) from c7 to c3; e3 to the − rail, j7 to the + rail; UNO 5V and GND to the rails.',
    c: '5V → 光敏電阻 → 第 7 欄 → 10kΩ → GND。', ce: '5V → photoresistor → column 7 → 10 kΩ → GND.',
    w: '光敏電阻和 10kΩ 位置對調，數值會變成「越暗越大」。', we: 'Swap the photoresistor and the 10 kΩ and the reading becomes “darker, bigger”.',
    add: ['r10k', 'ldr5', 'ldrg', 'p5v', 'pg'], mk: ['c7', 'c3', 'B+7', 'B-3'], cam: [[40, 10, 6], 260, -.1, .76] },
  { t: 'A0 接中間點', te: 'A0 to the middle',
    p: [['白色杜邦線', 'white jumper', 1]],
    d: '白線從 b7（光敏電阻和 10kΩ 相接的那一欄）接到 UNO 下方的 A0。', de: 'A white wire from b7, where the photoresistor meets the 10 kΩ, to A0 on the UNO’s lower header.',
    c: 'A0 在 ANALOG IN 那排的第一個。', ce: 'A0 is the first pin of ANALOG IN.',
    w: 'analogRead 只能用 A0～A5；數位腳位讀不到中間值。', we: 'analogRead works on A0–A5 only; digital pins can’t read in-between values.',
    add: ['wa0'], mk: ['b7', 'U:A0'], lab: { 'U:A0': 'A0' }, code: ['analogRead\\(A0'], cam: [[0, 12, 10], 330, 0, .76] },
  { t: '上傳 7-1', te: 'Upload 7-1',
    p: [['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '拖動「光線」，或按住「用手遮住」，看序列埠的數字。', de: 'Drag Light, or hold Cover, and watch the numbers on Serial.',
    c: '亮處約 800～900，遮住降到 100 以下。', ce: 'About 800–900 in light, under 100 when covered.',
    w: '實際數字看環境光而定，先記下你教室「亮」和「暗」各是多少。', we: 'The real numbers depend on the room: note what “light” and “dark” read in yours.',
    usb: true, cam: [[20, 12, 0], 330, 0, .76], run: true },
  ] },
{ id: '7-2', t: '自動夜燈', te: 'Night light', tag: '練習', pts: '',
  goal: '變暗就開燈，變亮就關燈。', goale: 'Light on when it gets dark, off when it gets light.',
  steps: [
  { t: '插上 LED', te: 'Add the LED',
    p: [['LED', '', 1], ['220Ω 電阻', 'resistor', 1], ['杜邦線', 'jumpers', 2]],
    d: '和之前一樣：LED c27／c26，220Ω e26–f26，j26 接 － 軌，D7 接 b27。', de: 'As before: LED c27/c26, 220 Ω e26–f26, j26 to the − rail, D7 to b27.',
    c: 'D7 → LED → 電阻 → GND。', ce: 'D7 → LED → resistor → GND.',
    w: '門檻 400 要依照教室的亮度調整。', we: 'Tune the threshold of 400 to your room.',
    add: ['led', 'r1', 'ledg', 'wd7'], mk: ['c27', 'U:D7'], lab: { 'U:D7': 'D7' }, cam: [[10, 12, 0], 300, 0, .76] },
  { t: '上傳 7-2', te: 'Upload 7-2',
    p: [],
    d: '讀值小於 400（變暗）就亮燈。', de: 'Below 400 (dark), the LED comes on.',
    c: '按住「用手遮住」，LED 亮；放開，LED 熄。', ce: 'Hold Cover: on. Let go: off.',
    w: '亮暗交界附近燈會閃個不停，可以用兩個門檻（例如 350 開、450 關）解決。', we: 'Right at the threshold it flickers; two thresholds (on at 350, off at 450) fix that.',
    code: ['if \\(v < 400'], cam: [[10, 12, 0], 300, 0, .76], run: true },
  ] },
{ id: '7-3', t: '可變電阻讀值', te: 'Read a potentiometer', tag: '例題', pts: '',
  goal: '轉旋鈕，讀到 0～1023。', goale: 'Turn the knob and read 0–1023.',
  steps: [
  { t: '插上可變電阻', te: 'Plug in the potentiometer',
    p: [['10kΩ 可變電阻', 'potentiometer', 1]],
    d: '三支腳插 f21、f19、f17：兩邊是電阻的兩端，中間是會移動的「滑臂」。', de: 'Three legs in f21, f19 and f17: the outer two are the ends of the track, the middle is the moving wiper.',
    c: '三支腳在同一排、相隔一欄。', ce: 'The legs are in one row, a column apart.',
    w: '中間腳接 A1，兩邊接 5V 和 GND；接錯成中間接電源，轉到底可能短路。', we: 'Middle to A1, outer legs to 5V and GND; with power on the middle, turning to the end can short it.',
    add: ['pot'], mk: ['f21', 'f19', 'f17'], cam: [[20, 10, 6], 140, -.1, .7] },
  { t: '兩端接電源，中間接 A1', te: 'Ends to power, wiper to A1',
    p: [['杜邦線', 'jumpers', 3]],
    d: 'j21 接 － 軌、j17 接 ＋ 軌，黃線從 j19 接 A1。', de: 'j21 to the − rail, j17 to the + rail, and a yellow wire from j19 to A1.',
    c: '電源軌已經接在 UNO 的 5V 和 GND。', ce: 'The rails already come from the UNO’s 5V and GND.',
    w: '兩端對調，旋鈕的方向就反過來。', we: 'Swap the ends and the knob works the other way.',
    add: ['pot5', 'potg', 'wa1'], mk: ['j21', 'j17', 'j19', 'U:A1'], lab: { 'U:A1': 'A1' }, code: ['analogRead\\(A1'], cam: [[0, 12, 10], 320, 0, .76] },
  { t: '上傳 7-3', te: 'Upload 7-3',
    p: [],
    d: '拖動「旋鈕」，看數字從 0 變到 1023。', de: 'Drag Knob and watch 0 climb to 1023.',
    c: '轉到一半約 512。', ce: 'Halfway reads about 512.',
    w: '數字會小小跳動（雜訊），這是正常的。', we: 'The last digit jitters a little: noise, and normal.',
    code: ['analogRead\\(A1'], cam: [[10, 12, 0], 320, 0, .76], run: true },
  ] },
{ id: '7-4', t: '旋鈕控制伺服', te: 'Knob drives the servo', tag: '練習', pts: '',
  goal: '用 map 把 0～1023 換成 0～180 度。', goale: 'Use map to turn 0–1023 into 0–180 degrees.',
  steps: [
  { t: '接上伺服馬達', te: 'Connect the servo',
    p: [['SG90 伺服馬達', 'servo', 1], ['杜邦線', 'jumpers', 3]],
    d: '和伺服單元一樣：訊號 D3、紅 ＋ 軌、咖啡 － 軌。', de: 'As in the servo unit: signal D3, red to +, brown to −.',
    c: '伺服、光敏電阻、可變電阻都從同一組電源軌取電。', ce: 'The servo, photoresistor and potentiometer share the rails.',
    w: '伺服起動電流大，USB 供電不夠時讀值會亂跳。', we: 'The servo’s surge can make the analog readings jump on weak USB power.',
    add: ['sv', 'sig', 'sv5', 'svg'], cam: [[50, 14, -10], 440, 0, .78] },
  { t: '上傳 7-4', te: 'Upload 7-4',
    p: [],
    d: 'map(k, 0, 1023, 0, 180) 把旋鈕的範圍換成角度範圍，伺服跟著旋鈕轉。', de: 'map(k, 0, 1023, 0, 180) turns the knob’s range into an angle; the servo follows the knob.',
    c: '旋鈕轉到底，伺服到 180°。', ce: 'Knob fully turned: the servo at 180°.',
    w: '把 180 改成 90，旋鈕轉完整圈伺服只轉一半。', we: 'Change 180 to 90 and the full knob turn moves the servo halfway.',
    code: ['map\\(k'], cam: [[40, 14, -10], 460, 0, .8], run: true },
  ] },
{ id: '7-5', t: '旋鈕調光：PWM', te: 'Knob dims the LED: PWM', tag: '例題', pts: '',
  goal: '用 analogWrite 讓 LED 有「半亮」：輸出不只有開和關。', goale: 'Use analogWrite for a half-bright LED: outputs need not be just on or off.',
  steps: [
  { t: 'LED 從 D7 搬到 D6', te: 'Move the LED from D7 to D6',
    p: [['紫色杜邦線', 'purple jumper', 1]],
    d: '把紫線在 UNO 那一頭從 D7 拔起來，改插 D6；麵包板那一頭（b27）不動。UNO 上數字旁邊印著 ~ 的腳位（3、5、6、9、10、11）才能用 analogWrite 調亮度。', de: 'Pull the purple wire out of D7 on the UNO and put it in D6; the breadboard end (b27) stays. Only pins printed with a ~ (3, 5, 6, 9, 10, 11) can dim with analogWrite.',
    c: '紫線：D6 → b27 → LED → 220Ω → GND。', ce: 'Purple wire: D6 → b27 → LED → 220 Ω → GND.',
    w: 'D7 沒有 ~。在 D7 用 analogWrite，只會得到全亮或全暗，沒有中間。', we: 'D7 has no ~. analogWrite there gives only fully on or fully off, nothing between.',
    remove: ['wd7'], add: ['d6l'], mk: ['U:D6', 'b27'], lab: { 'U:D6': 'D6 ~', b27: 'b27' }, code: ['pinMode\\(6'], cam: [[-5, 12, -12], 240, 0, .82] },
  { t: '上傳 7-5：analogWrite', te: 'Upload 7-5: analogWrite',
    p: [],
    d: 'analogRead 讀到 0～1023，analogWrite 只收 0～255，所以中間用 map 換算。PWM 的做法是很快地開開關關：255 是一直開，128 是一半時間開，0 是一直關。眼睛跟不上，看到的就是亮度。', de: 'analogRead gives 0–1023 but analogWrite takes 0–255, so map converts between them. PWM switches the pin on and off very fast: 255 is always on, 128 on half the time, 0 always off. The eye cannot follow, and sees brightness.',
    c: '旋鈕轉到底最亮，轉回來全暗，中間是半亮。', ce: 'Fully turned is brightest, turned back is dark, the middle is half bright.',
    w: '6-4 的馬達調速也是同一招：analogWrite(11, 130) 讓馬達只有一半時間通電。', we: 'Lesson 6-4 slows the motor the same way: analogWrite(11, 130) powers it about half the time.',
    code: ['map\\(k', 'analogWrite\\(6'], cam: [[10, 12, 0], 320, 0, .76], run: true },
  ] },
];
UNIT_LESSONS.U7 = LESSONS_U7;
UNITS.push({ id: 'U7', t: '光敏電阻＋可變電阻', te: 'Light and knob', soon: false });
