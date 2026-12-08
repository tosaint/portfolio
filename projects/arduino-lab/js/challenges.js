/* ================= 延伸挑戰 Challenges ================= */
const RIG = {
  U2: ['lr', 'lg', 'ly', 'r2', 'wg20', 'w8', 'w7', 'w6', 'bz2', 'w9', 'bzg2'],
  U3: ['btn', 'pg', 'bg', 'b2w', 'led', 'r1', 'ledg', 'wd7', 'bz', 'bzg', 'wd8'],
  U4: ['p5v', 'pg', 'sv', 'sig', 'sv5', 'svg', 'btn', 'bg', 'b2w', 'led', 'r1', 'ledg', 'wd7', 'bz', 'bzg', 'wd8'],
  U5: ['us', 'vcc', 'gnd', 'trig', 'echo', 'p5v', 'pg', 'bz', 'wd8', 'bzg', 'led', 'r1', 'ledg', 'wd7', 'sv', 'sig', 'sv5', 'svg'],
  U6: ['drv', 'mot', 'bat', 'ma', 'mb', 'bp', 'bn', 'pg', 'cg', 'ena', 'in1', 'in2', 'p5v', 'led', 'r1', 'ledg', 'wd7', 'bz', 'bzg', 'wd8'],
  LDR: ['ldr', 'r10k', 'ldr5', 'ldrg', 'wa0', 'p5v', 'pg'],
  POT: ['pot', 'pot5', 'potg', 'wa1', 'p5v', 'pg'],
  SV: ['sv', 'sig', 'sv5', 'svg'],
  LED: ['led', 'r1', 'ledg', 'wd7'], BZ: ['bz', 'bzg', 'wd8'],
};
const DIST = `long dist() {                   // 量一次距離（cm），量不到是 0
  digitalWrite(10, LOW);
  delayMicroseconds(2);
  digitalWrite(10, HIGH);
  delayMicroseconds(10);
  digitalWrite(10, LOW);
  return pulseIn(9, HIGH, 30000) * 0.034 / 2;
}`;
const US_SETUP = `  pinMode(10, OUTPUT);           // Trig
  pinMode(9, INPUT);             // Echo`;
const CAM_U5 = [[30, 16, -70], 560, .06, .82];
const CHALLENGES = {
U1: [
{ id: 'C1-1', lv: 1, t: '電子骰子', te: 'Electronic dice', parts: ['UNO'], concept: 'random(1, 7) 隨機數', rig: [],
  d: '每秒擲一次骰子並印出點數，同時統計擲出 6 的次數。', de: 'Roll a die every second and print it, counting how many sixes come up.',
  hint: 'random(1, 7) 會得到 1～6；用一個變數記錄 6 出現幾次。', hinte: 'random(1, 7) gives 1–6; keep a variable for the sixes.',
  code: `int total = 0;   // 總共擲幾次
int six = 0;     // 擲到 6 的次數

void setup() {
  Serial.begin(9600);
}

void loop() {
  int n = random(1, 7);          // 1～6
  total = total + 1;
  if (n == 6) six = six + 1;

  Serial.print("第 ");
  Serial.print(total);
  Serial.print(" 次：");
  Serial.print(n);
  Serial.print("　6 出現了 ");
  Serial.print(six);
  Serial.println(" 次");
  delay(1000);
}` },
{ id: 'C1-2', lv: 2, t: '分：秒 計時器', te: 'A mm:ss timer', parts: ['UNO'], concept: '/ 整數除法、% 取餘數', rig: [],
  d: '把經過的秒數印成「分:秒」，例如 01:05。', de: 'Print elapsed seconds as minutes and seconds, such as 01:05.',
  hint: '分 = 秒 / 60，秒 = 秒 % 60；小於 10 時先印一個 0。', hinte: 'Minutes = s / 60, seconds = s % 60; print a 0 first when under 10.',
  code: `int sec = 55;    // 從 55 秒開始，馬上看得到進位

void setup() {
  Serial.begin(9600);
}

void loop() {
  int m = sec / 60;              // 幾分
  int s = sec % 60;              // 剩下幾秒
  if (m < 10) Serial.print("0");
  Serial.print(m);
  Serial.print(":");
  if (s < 10) Serial.print("0");
  Serial.println(s);
  sec = sec + 1;
  delay(1000);
}` },
{ id: 'C1-3', lv: 2, t: '文字進度條', te: 'Text progress bar', parts: ['UNO'], concept: 'for 迴圈', rig: [],
  d: '每一行多印一顆 *，到 10 顆再從 1 顆開始，序列埠看起來像進度條。', de: 'Print one more * each line, back to one after ten, like a progress bar.',
  hint: 'for (int i = 0; i < n; i++) 會重複 n 次。', hinte: 'for (int i = 0; i < n; i++) repeats n times.',
  code: `int n = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  n = n + 1;
  if (n > 10) n = 1;
  for (int i = 0; i < n; i++) {
    Serial.print("*");
  }
  Serial.println();
  delay(300);
}` },
],
U2: [
{ id: 'C2-1', lv: 1, t: '霹靂燈', te: 'Scanner lights', parts: ['紅 綠 黃 LED'], concept: '順序與節奏', rig: RIG.U2, cam: [[0, 12, -6], 280, 0, .76],
  d: '紅 → 綠 → 黃 → 綠 → 紅，燈光來回跑。', de: 'Red → green → yellow → green → red: the light runs back and forth.',
  hint: '一次只亮一顆，亮 150 ms 就換下一顆。', hinte: 'One LED at a time, 150 ms each.',
  code: `void setup() {
  pinMode(8, OUTPUT);   // 紅
  pinMode(7, OUTPUT);   // 綠
  pinMode(6, OUTPUT);   // 黃
}

void loop() {
  digitalWrite(8, HIGH); delay(150); digitalWrite(8, LOW);
  digitalWrite(7, HIGH); delay(150); digitalWrite(7, LOW);
  digitalWrite(6, HIGH); delay(150); digitalWrite(6, LOW);
  digitalWrite(7, HIGH); delay(150); digitalWrite(7, LOW);
}` },
{ id: 'C2-2', lv: 2, t: 'SOS 摩斯密碼', te: 'SOS in Morse', parts: ['紅 LED', '蜂鳴器'], concept: '自己寫函式', rig: RIG.U2, cam: [[0, 12, -6], 280, 0, .76],
  d: '紅燈和蜂鳴器一起送出 SOS：短短短、長長長、短短短。', de: 'The red LED and the buzzer send SOS together: three short, three long, three short.',
  hint: '寫一個 blink(時間) 函式，短是 200 ms、長是 600 ms。', hinte: 'Write a blink(time) function: 200 ms short, 600 ms long.',
  code: `void blink(int t) {               // 亮＋響 t 毫秒，再停 200 毫秒
  digitalWrite(8, HIGH);
  digitalWrite(9, HIGH);
  delay(t);
  digitalWrite(8, LOW);
  digitalWrite(9, LOW);
  delay(200);
}

void setup() {
  pinMode(8, OUTPUT);   // 紅燈
  pinMode(9, OUTPUT);   // 蜂鳴器
}

void loop() {
  blink(200); blink(200); blink(200);   // S
  delay(300);
  blink(600); blink(600); blink(600);   // O
  delay(300);
  blink(200); blink(200); blink(200);   // S
  delay(1500);
}` },
{ id: 'C2-3', lv: 2, t: '呼吸燈', te: 'Breathing light', parts: ['黃 LED（D6，有 ~）'], concept: 'analogWrite 0～255', rig: RIG.U2, cam: [[0, 12, -6], 280, 0, .76],
  d: '黃燈慢慢變亮、再慢慢變暗，像在呼吸。', de: 'The yellow LED brightens and dims slowly, like breathing.',
  hint: 'D6 有 ~，可以用 analogWrite(6, 亮度)；用 for 從 0 加到 255。', hinte: 'D6 has a ~, so analogWrite(6, level) works; count 0 to 255 with for.',
  code: `void setup() {
  pinMode(6, OUTPUT);   // 黃燈（PWM）
}

void loop() {
  for (int b = 0; b <= 255; b = b + 5) {     // 漸亮
    analogWrite(6, b);
    delay(20);
  }
  for (int b = 255; b >= 0; b = b - 5) {     // 漸暗
    analogWrite(6, b);
    delay(20);
  }
}` },
{ id: 'C2-4', lv: 2, t: 'LED 骰子', te: 'LED dice', parts: ['紅 綠 黃 LED'], concept: 'random、if else if', rig: RIG.U2, cam: [[0, 12, -6], 280, 0, .76],
  d: '亂閃一陣之後停下來，亮 1～3 顆代表點數。', de: 'Flicker, then settle on one to three LEDs as the roll.',
  hint: '先快速亂閃 10 次，再用 random(1, 4) 決定亮幾顆。', hinte: 'Flicker ten times, then random(1, 4) picks how many light.',
  code: `void show(int n) {                 // 亮 n 顆
  digitalWrite(8, n >= 1);
  digitalWrite(7, n >= 2);
  digitalWrite(6, n >= 3);
}

void setup() {
  Serial.begin(9600);
  pinMode(8, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(6, OUTPUT);
}

void loop() {
  for (int i = 0; i < 10; i++) {   // 搖骰子
    show(random(1, 4));
    delay(80);
  }
  int n = random(1, 4);
  show(n);
  Serial.print("點數 ");
  Serial.println(n);
  delay(2000);
}` },
],
U3: [
{ id: 'C3-1', lv: 2, t: '反應力測驗', te: 'Reaction test', parts: ['按鈕', 'LED', '蜂鳴器'], concept: 'millis() 計時、while 等待', rig: RIG.U3, cam: [[20, 12, 0], 320, 0, .76],
  d: 'LED 在隨機 2～5 秒後亮起，看到就按按鈕，序列埠印出反應時間。偷跑會被抓到。', de: 'The LED lights after a random 2–5 s; press as soon as you see it and Serial prints your reaction time. Jumping the gun is caught.',
  hint: '燈亮時記下 millis()，按下時再減一次。', hinte: 'Note millis() when the LED lights and subtract when the button goes down.',
  code: `void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);   // 按鈕
  pinMode(7, OUTPUT);         // LED
  pinMode(8, OUTPUT);         // 蜂鳴器
  Serial.println("燈亮就按！");
}

void loop() {
  digitalWrite(7, LOW);
  delay(random(2000, 5000));            // 隨機等 2～5 秒
  if (digitalRead(2) == LOW) {          // 還沒亮就按：偷跑
    Serial.println("太早按了！");
    digitalWrite(8, HIGH); delay(500); digitalWrite(8, LOW);
    return;
  }
  digitalWrite(7, HIGH);
  unsigned long t0 = millis();
  while (digitalRead(2) == HIGH) { }    // 等按下
  unsigned long t = millis() - t0;
  digitalWrite(7, LOW);
  Serial.print("反應時間 ");
  Serial.print(t);
  Serial.println(" ms");
  delay(1500);
}` },
{ id: 'C3-2', lv: 2, t: '按一下開、再按一下關', te: 'Press on, press off', parts: ['按鈕', 'LED'], concept: '偵測「剛按下」的瞬間', rig: RIG.U3, cam: [[20, 12, 0], 320, 0, .76],
  d: '按一下燈亮，再按一下燈熄，像電燈開關。', de: 'One press turns the LED on, the next turns it off, like a light switch.',
  hint: '記住上一次讀到的狀態，只在「上次 HIGH、這次 LOW」時切換。', hinte: 'Remember the last reading and switch only when it goes from HIGH to LOW.',
  code: `int last = HIGH;    // 上一次讀到的按鈕狀態
bool on = false;    // 燈現在是不是亮的

void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
}

void loop() {
  int now = digitalRead(2);
  if (last == HIGH && now == LOW) {   // 剛按下的那一瞬間
    on = !on;                         // 切換
    digitalWrite(7, on);
  }
  last = now;
  delay(20);                          // 避開按鈕彈跳
}` },
{ id: 'C3-3', lv: 2, t: '10 秒連打', te: 'Ten-second tapping', parts: ['按鈕', '蜂鳴器'], concept: 'millis() 倒數、計數', rig: RIG.U3, cam: [[20, 12, 0], 320, 0, .76],
  d: '10 秒內按越多下越好，時間到嗶一聲並公布次數。', de: 'Press as many times as you can in ten seconds; a beep ends it and shows the count.',
  hint: '開始時記下 millis()，每圈檢查是否超過 10000 ms。', hinte: 'Note millis() at the start and check each loop for 10000 ms.',
  code: `int last = HIGH;
int count = 0;
unsigned long start;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(8, OUTPUT);
  Serial.println("開始連打！");
  start = millis();
}

void loop() {
  int now = digitalRead(2);
  if (last == HIGH && now == LOW) count = count + 1;
  last = now;

  if (millis() - start >= 10000) {      // 10 秒到了
    digitalWrite(8, HIGH); delay(300); digitalWrite(8, LOW);
    Serial.print("10 秒按了 ");
    Serial.print(count);
    Serial.println(" 下");
    delay(3000);
    count = 0;
    Serial.println("再來一次！");
    start = millis();
  }
  delay(10);
}` },
{ id: 'C3-4', lv: 3, t: '摩斯發報機', te: 'Morse key', parts: ['按鈕', '蜂鳴器'], concept: '量按住多久', rig: RIG.U3, cam: [[20, 12, 0], 320, 0, .76],
  d: '短按印「.」、長按印「-」，停一秒換行。按住時蜂鳴器一起響。', de: 'A short press prints “.”, a long one “-”, and a one-second pause starts a new line. The buzzer sounds while held.',
  hint: '按下時記時間，放開時算差：小於 300 ms 是點。', hinte: 'Time the press: under 300 ms is a dot.',
  code: `unsigned long idle = 0;     // 上次放開的時間

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {
    unsigned long t0 = millis();
    digitalWrite(8, HIGH);
    while (digitalRead(2) == LOW) { }    // 等放開
    digitalWrite(8, LOW);
    if (millis() - t0 < 300) Serial.print(".");
    else Serial.print("-");
    idle = millis();
  }
  if (idle > 0 && millis() - idle > 1000) {   // 停一秒：換下一個字
    Serial.println();
    idle = 0;
  }
}` },
],
U4: [
{ id: 'C4-1', lv: 3, t: '打靶機', te: 'Target practice', parts: ['伺服（靶）', '按鈕（靶後感應）', 'LED', '蜂鳴器'], concept: 'while 限時等待、break、計分', rig: RIG.U4, gate: true, cam: [[40, 14, -10], 480, 0, .8],
  d: '伺服把靶立起來 2 秒，靶後的按鈕被打中就亮燈、嗶一聲、得分，靶倒下；隨機幾秒後再出現。', de: 'The servo raises the target for two seconds; a hit on the button behind it lights the LED, beeps and scores, and the target drops. It pops up again after a random wait.',
  hint: '用 while (millis() - t0 < 2000) 等，打中就 break。', hinte: 'Wait with while (millis() - t0 < 2000) and break on a hit.',
  code: `#include <Servo.h>
Servo clhs;
int score = 0, shots = 0;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);    // 靶後面的按鈕
  pinMode(7, OUTPUT);          // LED
  pinMode(8, OUTPUT);          // 蜂鳴器
  clhs.attach(3);
  clhs.write(0);               // 靶倒下
}

void loop() {
  delay(random(1000, 3000));   // 隨機時間後出現
  clhs.write(90);              // 靶立起來
  unsigned long t0 = millis();
  bool hit = false;
  while (millis() - t0 < 2000) {         // 給 2 秒
    if (digitalRead(2) == LOW) { hit = true; break; }
  }
  shots = shots + 1;
  if (hit) {
    score = score + 1;
    digitalWrite(7, HIGH);
    digitalWrite(8, HIGH); delay(150); digitalWrite(8, LOW);
  }
  clhs.write(0);               // 靶倒下
  Serial.print("命中 ");
  Serial.print(score);
  Serial.print(" / ");
  Serial.println(shots);
  delay(300);
  digitalWrite(7, LOW);
}` },
{ id: 'C4-2', lv: 2, t: '猜拳機', te: 'Rock, paper, scissors', parts: ['伺服（指針）', '按鈕'], concept: 'random 選一個、陣列', rig: RIG.U4, gate: true, cam: [[40, 14, -10], 480, 0, .8],
  d: '按一下，伺服指針隨機指向卡片上的剪刀、石頭或布。', de: 'One press and the servo points at scissors, rock or paper on a card.',
  hint: '把三個角度放進陣列 int pos[] = {30, 90, 150};', hinte: 'Keep the three angles in an array: int pos[] = {30, 90, 150};',
  code: `#include <Servo.h>
Servo clhs;
int pos[] = {30, 90, 150};     // 剪刀、石頭、布 的角度

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  clhs.attach(3);
  clhs.write(90);
}

void loop() {
  if (digitalRead(2) == LOW) {
    for (int i = 0; i < 6; i++) {        // 先晃一晃
      clhs.write(pos[i % 3]);
      delay(150);
    }
    int n = random(0, 3);
    clhs.write(pos[n]);
    if (n == 0) Serial.println("剪刀");
    else if (n == 1) Serial.println("石頭");
    else Serial.println("布");
    delay(800);
  }
}` },
{ id: 'C4-3', lv: 2, t: '指針儀表', te: 'Dial gauge', parts: ['伺服（指針）', '按鈕', 'LED'], concept: 'map() 換算範圍', rig: RIG.U4, gate: true, cam: [[40, 14, -10], 480, 0, .8],
  d: '每按一下，指針往前一格；按滿 10 下指到 180°，LED 亮，再按就歸零。', de: 'Each press moves the needle one step; at ten presses it reaches 180° and the LED lights, and the next press resets it.',
  hint: 'map(count, 0, 10, 0, 180) 把次數換成角度。', hinte: 'map(count, 0, 10, 0, 180) turns presses into an angle.',
  code: `#include <Servo.h>
Servo clhs;
int count = 0;
int last = HIGH;

void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
  clhs.attach(3);
  clhs.write(0);
}

void loop() {
  int now = digitalRead(2);
  if (last == HIGH && now == LOW) {
    count = count + 1;
    if (count > 10) count = 0;           // 第 20 下歸零
    clhs.write(map(count, 0, 10, 0, 180));
    digitalWrite(7, count == 10);        // 滿格亮燈
  }
  last = now;
  delay(20);
}` },
{ id: 'C4-4', lv: 1, t: '定時餵魚器', te: 'Timed feeder', parts: ['伺服', '蜂鳴器'], concept: 'millis() 定時', rig: RIG.U4, gate: true, cam: [[40, 14, -10], 480, 0, .8],
  d: '每隔一段時間（示範用 5 秒），伺服轉過去倒飼料再轉回來，倒之前嗶一聲。', de: 'Every so often (five seconds for the demo) the servo tips the food and returns, with a beep first.',
  hint: '用 millis() 判斷時間到了沒，比 delay 更方便加其他功能。', hinte: 'Check millis() for the time rather than delay, so other features can run too.',
  code: `#include <Servo.h>
Servo clhs;
unsigned long lastFeed = 0;
const long EVERY = 5000;       // 示範 5 秒；真的餵魚改成好幾小時

void setup() {
  Serial.begin(9600);
  pinMode(8, OUTPUT);
  clhs.attach(3);
  clhs.write(0);
}

void loop() {
  if (millis() - lastFeed >= EVERY) {
    digitalWrite(8, HIGH); delay(100); digitalWrite(8, LOW);
    clhs.write(120); delay(600);         // 倒飼料
    clhs.write(0);
    Serial.println("餵食！");
    lastFeed = millis();
  }
}` },
],
U5: [
{ id: 'C5-1', lv: 1, t: '感應式垃圾桶', te: 'Touch-free bin', parts: ['超音波', '伺服（蓋子）'], concept: '離開後延遲關閉', rig: RIG.U5, gate: true, cam: CAM_U5,
  d: '手靠近 15 cm 內就開蓋，手離開 3 秒後才關上。', de: 'A hand within 15 cm opens the lid; it closes three seconds after the hand leaves.',
  hint: '手在的時候不斷更新「最後看到的時間」，超過 3 秒沒看到才關。', hinte: 'Keep updating “last seen” while the hand is there; close after 3 s unseen.',
  code: `#include <Servo.h>
Servo clhs;
unsigned long lastSeen = 0;

${DIST}

void setup() {
${US_SETUP}
  clhs.attach(3);
  clhs.write(0);
}

void loop() {
  long d = dist();
  if (d > 0 && d < 15) {
    clhs.write(100);             // 開蓋
    lastSeen = millis();
  } else if (millis() - lastSeen > 3000) {
    clhs.write(0);               // 3 秒沒人：關蓋
  }
  delay(60);
}` },
{ id: 'C5-2', lv: 2, t: '超音波量尺', te: 'Distance dial', parts: ['超音波', '伺服（指針）'], concept: 'constrain、map', rig: RIG.U5, gate: true, cam: CAM_U5,
  d: '伺服當指針，0～50 cm 對應 0～180°，做一個看得到的距離錶。', de: 'The servo is a needle: 0–50 cm maps to 0–180°, a distance meter you can read.',
  hint: '先用 constrain 把距離限制在 0～50，再 map。', hinte: 'constrain the distance to 0–50 first, then map.',
  code: `#include <Servo.h>
Servo clhs;

${DIST}

void setup() {
  Serial.begin(9600);
${US_SETUP}
  clhs.attach(3);
}

void loop() {
  long d = dist();
  if (d == 0) d = 50;                    // 量不到：當成最遠
  d = constrain(d, 0, 50);
  clhs.write(map(d, 0, 50, 0, 180));
  Serial.println(d);
  delay(80);
}` },
{ id: 'C5-3', lv: 3, t: '人數計數閘門', te: 'People counter', parts: ['超音波', 'LED', '蜂鳴器'], concept: '狀態：從「沒人」變「有人」', rig: RIG.U5, gate: true, cam: CAM_U5,
  d: '有人經過（距離從遠變近）就算一個人，LED 閃一下、嗶一聲，序列埠印出人數。拖擋板靠近再拉遠試試。', de: 'Someone passing (far, then near) counts once: the LED flashes, it beeps and Serial shows the total. Drag the board in and out to try it.',
  hint: '用 bool near 記住現在有沒有人，只在 false → true 時加一。', hinte: 'Keep bool near and count only when it flips from false to true.',
  code: `int people = 0;
bool near = false;          // 現在前面有沒有人

${DIST}

void setup() {
  Serial.begin(9600);
${US_SETUP}
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long d = dist();
  bool now = (d > 0 && d < 20);
  if (now && !near) {                    // 剛有人走到前面
    people = people + 1;
    Serial.print("人數 ");
    Serial.println(people);
    digitalWrite(7, HIGH); digitalWrite(8, HIGH);
    delay(100);
    digitalWrite(7, LOW); digitalWrite(8, LOW);
  }
  near = now;
  delay(60);
}` },
{ id: 'C5-4', lv: 2, t: '隔空節奏器', te: 'Air rhythm', parts: ['超音波', '蜂鳴器', 'LED'], concept: '距離換成節奏', rig: RIG.U5, gate: true, cam: CAM_U5,
  d: '手（擋板）越近，嗶聲和燈光的節奏越快，像一台空氣樂器。40 cm 外安靜。', de: 'The closer the hand (board), the faster the beeps and flashes, like an air instrument. Silent beyond 40 cm.',
  hint: '停頓時間 = 距離 × 10 毫秒。', hinte: 'Pause = distance × 10 ms.',
  code: `${DIST}

void setup() {
${US_SETUP}
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  long d = dist();
  if (d > 0 && d < 40) {
    digitalWrite(7, HIGH); digitalWrite(8, HIGH);
    delay(30);
    digitalWrite(7, LOW); digitalWrite(8, LOW);
    delay(d * 10);                       // 越近停越短
  } else {
    delay(60);
  }
}` },
],
U6: [
{ id: 'C6-1', lv: 2, t: '三段風扇', te: 'Three-speed fan', parts: ['TT 馬達', '按鈕', 'LED'], concept: '陣列、analogWrite 調速', rig: RIG.U6.concat(['btn', 'bg', 'b2w']), enaOff: true, cam: [[58, 14, -18], 600, .05, .8],
  d: '每按一下切換一段：停 → 慢 → 中 → 快 → 停。LED 在轉動時亮。', de: 'Each press steps the speed: off → low → medium → high → off. The LED shows it is running.',
  hint: '把四段速度放在陣列裡，按一下 level 加一、到 4 歸零。', hinte: 'Put the four speeds in an array; each press adds one to level, wrapping at 4.',
  code: `int speeds[] = {0, 110, 170, 255};   // 停、慢、中、快
int level = 0;
int last = HIGH;

void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);     // 按鈕
  pinMode(11, OUTPUT);          // ENA
  pinMode(6, OUTPUT);           // IN1
  pinMode(5, OUTPUT);           // IN2
  pinMode(7, OUTPUT);           // LED
  digitalWrite(6, LOW);         // 一律正轉
  digitalWrite(5, HIGH);
}

void loop() {
  int now = digitalRead(2);
  if (last == HIGH && now == LOW) {
    level = level + 1;
    if (level > 3) level = 0;
    analogWrite(11, speeds[level]);
    digitalWrite(7, level > 0);
    Serial.print("第 ");
    Serial.print(level);
    Serial.println(" 段");
  }
  last = now;
  delay(20);
}` },
{ id: 'C6-2', lv: 3, t: '跟隨模式', te: 'Follow me', parts: ['TT 馬達', '超音波'], concept: '比例控制：差越多、轉越快', rig: RIG.U6.concat(['us', 'vcc', 'gnd', 'trig', 'echo']), enaOff: true, car: true, cam: [[50, 16, -70], 640, .06, .8],
  d: '讓車子保持在擋板前 15 cm：太遠就往前、太近就後退，差越多轉越快。打開「想像成車子」試試。', de: 'Keep 15 cm from the board: too far, drive on; too close, back off, faster the bigger the gap. Turn on “as a car”.',
  hint: '速度 = (距離 − 15) × 20，再限制在 −255～255。這就是 P（比例）控制。', hinte: 'Speed = (distance − 15) × 20, limited to −255…255. That is P (proportional) control.',
  code: `${DIST}

void setup() {
  Serial.begin(9600);
${US_SETUP}
  pinMode(11, OUTPUT);   // ENA
  pinMode(6, OUTPUT);    // IN1
  pinMode(5, OUTPUT);    // IN2
}

void loop() {
  long d = dist();
  if (d == 0) d = 100;                   // 量不到：當成很遠
  int err = d - 15;                      // 和 15 cm 差多少
  int sp = constrain(err * 20, -255, 255);
  if (abs(err) <= 1) {                   // 夠接近：停
    digitalWrite(6, LOW); digitalWrite(5, LOW);
  } else if (sp > 0) {                   // 太遠：前進
    digitalWrite(6, LOW); digitalWrite(5, HIGH);
    analogWrite(11, sp);
  } else {                               // 太近：後退
    digitalWrite(6, HIGH); digitalWrite(5, LOW);
    analogWrite(11, -sp);
  }
  Serial.println(d);
  delay(50);
}` },
{ id: 'C6-3', video: [{ id: '5cyuTqyFSpU', t: '陀螺小車', te: 'Spinning-top car' }], lv: 2, t: '陀螺發射器', te: 'Spinning-top launcher', parts: ['TT 馬達', '按鈕', 'LED', '蜂鳴器'], concept: '倒數、依序動作', rig: RIG.U6.concat(['btn', 'bg', 'b2w']), enaOff: true, cam: [[58, 14, -18], 600, .05, .8],
  d: '按下按鈕：倒數 3、2、1（每秒嗶一聲），馬達全速帶動陀螺 3 秒後「發射」停止。', de: 'Press: count down 3, 2, 1 with a beep each second, then the motor spins the top at full speed for three seconds and stops to launch it.',
  hint: '倒數用 for (int i = 3; i > 0; i--)。', hinte: 'Count down with for (int i = 3; i > 0; i--).',
  code: `void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);
  pinMode(11, OUTPUT); pinMode(6, OUTPUT); pinMode(5, OUTPUT);
  pinMode(7, OUTPUT); pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {
    for (int i = 3; i > 0; i--) {       // 3、2、1
      Serial.println(i);
      digitalWrite(8, HIGH); delay(150); digitalWrite(8, LOW);
      delay(850);
    }
    Serial.println("發射！");
    digitalWrite(7, HIGH);
    analogWrite(11, 255);
    digitalWrite(6, LOW); digitalWrite(5, HIGH);
    delay(3000);
    digitalWrite(6, LOW); digitalWrite(5, LOW);   // 停：陀螺脫離
    digitalWrite(7, LOW);
  }
}` },
],
U7: [
{ id: 'C7-1', lv: 3, t: '跳恐龍', te: 'Dino jumper', parts: ['光敏電阻（貼在螢幕上）', '伺服（按空白鍵）'], concept: '感測器＋動作：看到就反應', rig: RIG.LDR.concat(RIG.SV), dino: true, cam: [[40, 14, -10], 440, 0, .8],
  d: 'Chrome 離線時的小恐龍遊戲：把光敏電阻用杜邦線延長貼在螢幕上、恐龍前方。仙人掌經過時變暗，伺服就按一下空白鍵讓恐龍跳。執行時會出現遊戲畫面。', de: 'The offline Chrome dinosaur game: the photoresistor, on long jumpers, is taped to the screen just ahead of the dinosaur. A cactus darkens it and the servo taps the space bar to jump. The game appears when it runs.',
  hint: '先印出亮、暗各是多少，門檻取中間；按下要快、放開也要快。', hinte: 'Print the light and dark readings first and set the threshold between them; press quickly and release quickly.',
  code: `#include <Servo.h>
Servo clhs;

void setup() {
  Serial.begin(9600);
  clhs.attach(3);
  clhs.write(0);               // 不按
}

void loop() {
  int v = analogRead(A0);      // 螢幕白：數字大；仙人掌經過：變小
  if (v < 500) {
    clhs.write(35);            // 按下空白鍵
    delay(150);
    clhs.write(0);             // 放開
    delay(150);
  }
}` },
{ id: 'C7-2', lv: 2, t: '呼吸燈', te: 'Breathing light', parts: ['LED（接 D6）', '可變電阻'], concept: '亮度自己來回變化，到頭就反方向', rig: RIG.POT.concat(['led', 'r1', 'ledg', 'd6l']), cam: [[10, 12, 0], 320, 0, .76],
  d: '像筆電待機的燈：LED 自己慢慢變亮、再慢慢變暗。旋鈕決定呼吸的快慢。', de: 'Like a sleeping laptop: the LED fades up, then down, by itself. The knob sets how fast it breathes.',
  hint: '用一個變數記亮度，每圈加 step；到 0 或 255 就把 step 變成負的。', hinte: 'Keep the brightness in a variable and add step each loop; at 0 or 255, flip the sign of step.',
  code: `int light = 0;     // 目前的亮度 0～255
int step = 5;      // 每一圈變多少

void setup() {
  pinMode(6, OUTPUT);           // LED 接 D6（PWM）
}

void loop() {
  analogWrite(6, light);
  light = light + step;
  if (light <= 0 || light >= 255) step = -step;   // 到頭就反方向

  int k = analogRead(A1);
  delay(map(k, 0, 1023, 2, 40));                   // 旋鈕：每一圈等多久
}` },
{ id: 'C7-3', lv: 1, t: '光控警報', te: 'Light alarm', parts: ['光敏電阻', '蜂鳴器', 'LED'], concept: '門檻判斷', rig: RIG.LDR.concat(RIG.LED, RIG.BZ), cam: [[20, 12, 0], 330, 0, .76],
  d: '有人用手遮住（或開抽屜時有光照進來）就嗶嗶叫、燈閃。這裡做「遮住就叫」。', de: 'Cover it with a hand (or, reversed, let light into a drawer) and it beeps and flashes. This one sounds when covered.',
  hint: '暗了就讓蜂鳴器和 LED 一起閃。', hinte: 'When dark, flash the buzzer and LED together.',
  code: `void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  int v = analogRead(A0);
  Serial.println(v);
  if (v < 300) {                         // 被遮住
    digitalWrite(7, HIGH); digitalWrite(8, HIGH);
    delay(120);
    digitalWrite(7, LOW); digitalWrite(8, LOW);
    delay(120);
  } else {
    delay(100);
  }
}` },
{ id: 'C7-4', lv: 2, t: '旋鈕節拍器', te: 'Knob metronome', parts: ['可變電阻', '蜂鳴器', 'LED'], concept: '旋鈕控制時間', rig: RIG.POT.concat(RIG.LED, RIG.BZ), cam: [[10, 12, 0], 320, 0, .76],
  d: '旋鈕決定拍子快慢：每分鐘 40～200 拍，燈和嗶聲一起打拍子。', de: 'The knob sets the tempo, 40–200 beats a minute, with a flash and a beep on each beat.',
  hint: '每拍的時間 = 60000 ÷ 每分鐘拍數。', hinte: 'Time per beat = 60000 ÷ beats per minute.',
  code: `void setup() {
  Serial.begin(9600);
  pinMode(7, OUTPUT);
  pinMode(8, OUTPUT);
}

void loop() {
  int bpm = map(analogRead(A1), 0, 1023, 40, 200);
  int beat = 60000 / bpm;
  Serial.print(bpm);
  Serial.println(" BPM");
  digitalWrite(7, HIGH); digitalWrite(8, HIGH);
  delay(40);
  digitalWrite(7, LOW); digitalWrite(8, LOW);
  delay(beat - 40);
}` },
],
};
