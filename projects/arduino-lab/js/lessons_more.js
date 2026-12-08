/* ================= 課程資料 U1–U4 ================= */
Object.assign(CODE, {
'1-0': `void setup() {
  Serial.begin(9600);
  Serial.println("Arduino 換上你的學校 啟動!"); //換上你的校名
}

void loop() {
  Serial.print("Hello World 換上你的名字 ");
  Serial.println("換上你的座號");
  delay(1000);
}`,
'1-1': `void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println("Hello World");    // println：印完換行
  Serial.print("換上你的名字\\n");    // print 不換行，\\n 是換行符號
  Serial.println("換上你的座號");
  delay(1000);                      // 改改看：500、2000
}`,
'1-2': `int count = 0; // 宣告一個整數變數用來計數

void setup() {
  Serial.begin(9600);
  Serial.println("Arduino 換上你的學校 啟動!"); //換上你的校名
}

void loop() {
  count = count + 1; // 每次迴圈加 1 (也可以教 count++)

  Serial.print("Hello World! 目前是第 ");
  Serial.print(count); // 印出變數的數字
  Serial.println(" 次打招呼");

  delay(1000);
}`,
'1-3': `int count = 10; // 倒數：從 10 開始

void setup() {
  Serial.begin(9600);
  Serial.println("Arduino 換上你的學校 啟動!");
}

void loop() {
  count = count - 1; // 每次迴圈減 1

  Serial.print("倒數 ");
  Serial.println(count);

  delay(1000);
}`,
'2-1': `// 2-1 不用程式：三顆 LED 直接接 5V
// 只要插上 USB 讓板子有電
void setup() {
}

void loop() {
}`,
'2-2': `void setup() {
  pinMode(8, OUTPUT);
  //pin腳位 Mode模式 M是大寫
  //設定 8 號腳位為輸出模式
  //OUTPUT 或 INPUT 通常是全大寫
}

void loop() {
  digitalWrite(8, HIGH); // LED亮
  delay(100); // 等待 0.1 秒
  digitalWrite(8, LOW); // LED暗
  delay(100); // 等待 0.1 秒
}`,
'2-3': `void setup() {
  pinMode(8, OUTPUT);
  pinMode(7, OUTPUT);
}

void loop() {
  digitalWrite(8, HIGH); // LED亮
  delay(100); // 等待 0.1 秒
  digitalWrite(8, LOW); // LED暗
  delay(100); // 等待 0.1 秒

  digitalWrite(7, HIGH); // LED亮
  delay(100); // 等待 0.1 秒
  digitalWrite(7, LOW); // LED暗
  delay(100); // 等待 0.1 秒
}`,
'2-4': `// 紅綠燈：紅 D8、綠 D7、黃 D6
void setup() {
  pinMode(8, OUTPUT);
  pinMode(7, OUTPUT);
  pinMode(6, OUTPUT);
}

void loop() {
  digitalWrite(7, HIGH); // 綠燈
  delay(3000);
  digitalWrite(7, LOW);

  digitalWrite(6, HIGH); // 黃燈
  delay(1000);
  digitalWrite(6, LOW);

  digitalWrite(8, HIGH); // 紅燈
  delay(3000);
  digitalWrite(8, LOW);
}`,
'3-1': `void setup() {
  pinMode(2, INPUT_PULLUP);
  Serial.begin(9600);
}

void loop() {
  Serial.println(digitalRead(2));
  delay(100);
}`,
'4-1': `#include <Servo.h>
Servo clhs;
void setup() {
  clhs.attach(3);
}
void loop() {
  clhs.write(0);   delay(1000);
  clhs.write(90);  delay(1000);
  clhs.write(180); delay(1000);
}`,
'4-2': `#include <Servo.h>
Servo clhs;
void setup() {
  pinMode(2, INPUT_PULLUP);    // 按鈕 上拉電阻
  clhs.attach(3);
}
void loop() {
  if (digitalRead(2) == LOW) clhs.write(90);   // 按下：轉到 90 度
  else clhs.write(0);                          // 放開：回到 0 度
  delay(20);
}`,
'4-3': `#include <Servo.h>
Servo clhs;
int angle = 10;              // 伺服馬達 起始角度
void setup() {
  pinMode(2, INPUT_PULLUP);  // 按鈕 上拉電阻
  clhs.attach(3);
  clhs.write(angle);         // 一開始先轉到 10 度
}
void loop() {
  if (digitalRead(2) == LOW) angle = angle + 10; // ★按一下加 10 度
  //if (angle > 170) angle = 0;   // ★到170就回起點
  clhs.write(angle);
  delay(100);                // 按住會連續增加
}`,
'4-4': `// 出入閘門：按一下開門、倒數 5 秒、嗶嗶後關門
#include <Servo.h>
Servo clhs;
void setup() {
  Serial.begin(9600);
  pinMode(2, INPUT_PULLUP);  // 按鈕
  pinMode(7, OUTPUT);        // LED
  pinMode(8, OUTPUT);        // 蜂鳴器
  clhs.attach(3);
  clhs.write(0);             // 閘門關閉
}
void loop() {
  if (digitalRead(2) == LOW) {          // 按下按鈕：開門
    digitalWrite(8, HIGH); delay(200); digitalWrite(8, LOW);   // 嗶一聲
    clhs.write(90);                     // 開門
    digitalWrite(7, HIGH);              // LED 亮：通行中
    for (int i = 5; i > 0; i--) {       // 倒數 5 秒
      Serial.println(i);
      delay(1000);
    }
    digitalWrite(7, LOW);
    digitalWrite(8, HIGH); delay(100); digitalWrite(8, LOW); delay(100);   // 嗶嗶：要關門了
    digitalWrite(8, HIGH); delay(100); digitalWrite(8, LOW);
    clhs.write(0);                      // 關門
  }
  delay(20);
}`,
});
Object.assign(VARIANT, {
'1-3b': `int count = 10; // 倒數：從 10 開始

void setup() {
  Serial.begin(9600);
  Serial.println("Arduino 換上你的學校 啟動!");
}

void loop() {
  if (count > 0) {          // 還沒倒數完
    count = count - 1;
    Serial.print("倒數 ");
    Serial.println(count);
  } else {                  // 到 0 了
    Serial.println("時間到！");
    delay(4000);
  }
  delay(1000);
}`,
'2-4b': CODE['2-4'].replace("// 紅綠燈：紅 D8、綠 D7、黃 D6", "// 紅綠燈＋蜂鳴器：紅 D8、綠 D7、黃 D6、蜂鳴器 D9")
  .replace("  pinMode(6, OUTPUT);\n}", "  pinMode(6, OUTPUT);\n  pinMode(9, OUTPUT);   // 蜂鳴器\n}")
  .replace("  digitalWrite(6, HIGH); // 黃燈\n  delay(1000);\n  digitalWrite(6, LOW);", "  digitalWrite(6, HIGH); // 黃燈，嗶嗶提醒\n  digitalWrite(9, HIGH); delay(250); digitalWrite(9, LOW); delay(250);\n  digitalWrite(9, HIGH); delay(250); digitalWrite(9, LOW); delay(250);\n  digitalWrite(6, LOW);"),
});
Object.assign(PARTS, {
  lr: { type: 'led', a: 'a26', k: 'T-26', color: 'red' },
  lg: { type: 'led', a: 'a21', k: 'T-21', color: 'green' },
  ly: { type: 'led', a: 'a16', k: 'T-16', color: 'yellow' },
  r2: { type: 'res', a: 'T-11', b: 'd11', ohm: 220 },
  bz2: { type: 'buzzer', p: 'e8', n: 'f8' },
  btn: { type: 'btn', pa1: 'e8', pa2: 'f8', pb1: 'e6', pb2: 'f6' },
});
Object.assign(WIRES, {
  wg20: { from: 'e11', to: 'U:GND.1', color: 'blue', lift: 8 },
  v5: { from: 'U:5V', to: 'e26', color: 'red' },
  jp1: { from: 'b26', to: 'b21', color: 'pink' },
  jp2: { from: 'c21', to: 'c16', color: 'pink' },
  w8: { from: 'U:D8', to: 'b26', color: 'red', lift: 14 },
  w7: { from: 'U:D7', to: 'b21', color: 'green', lift: 8 },
  w6: { from: 'U:D6', to: 'b16', color: 'yellow', lift: 2 },
  w9: { from: 'U:D9', to: 'b8', color: 'orange', lift: 20 },
  bzg2: { from: 'j8', to: 'U:GND.3', color: 'blue' },
  bg: { from: 'j8', to: 'B-8', color: 'blue' },
  b2w: { from: 'j6', to: 'U:D2', color: 'green', lift: 10 },
});
const CAM_ALL = [[-6, 10, 0], 380, 0, .78];
const LESSONS_U1 = [
{ id: '1-0', t: 'setup 與 loop', te: 'setup and loop', tag: '例題', pts: '',
  goal: '上傳第一個程式，看 setup 只跑一次、loop 一直重複。換上你的名字，截圖繳交。', goale: 'Upload a first sketch and see setup run once while loop repeats. Put in your own name and hand in a screenshot.',
  steps: [
  { t: '接上 USB', te: 'Plug in USB',
    p: [['UNO R4 WiFi', '', 1], ['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '用 USB-C 線接電腦。IDE 上方選「Arduino UNO R4 WiFi」和對應的 COM 埠。', de: 'Connect with a USB-C cable. At the top of the IDE choose “Arduino UNO R4 WiFi” and its COM port.',
    c: '板子上的 ON 綠燈亮起。', ce: 'The green ON light comes on.',
    w: '有些 USB 線只能充電、不能傳資料，換一條線試試。', we: 'Some cables only charge and carry no data; try another.',
    usb: true, cam: [[-30, 8, 8], 300, -.15, .76] },
  { t: '上傳 Hello World', te: 'Upload Hello World',
    p: [],
    d: 'setup() 只在開機時跑一次，所以「啟動」只印一行；loop() 會一直重複，所以 Hello World 每秒一行。打開序列埠監控視窗，鮑率 9600。', de: 'setup() runs once at power-up, so the start line prints once; loop() repeats, so Hello World prints every second. Open the Serial Monitor at 9600 baud.',
    c: '按「編輯」把「換上你的名字」改成自己的名字，再上傳。', ce: 'Edit “換上你的名字” to your own name and upload again.',
    w: '中文要放在雙引號裡；每一行指令結尾要加分號。', we: 'Text goes inside double quotes, and every statement ends in a semicolon.',
    code: ['Serial\\.println\\("Arduino', 'Serial\\.print\\("Hello'], cam: [[-30, 8, 8], 300, -.15, .76], run: true },
  ] },
{ id: '1-1', t: '換行', te: 'New lines', tag: '例題', pts: '',
  goal: 'print 和 println 的差別，或用 \\n 換行；改改看 delay 的數字。', goale: 'print versus println, or \\n for a new line; change the number in delay.',
  steps: [
  { t: '上傳 1-1', te: 'Upload 1-1',
    p: [],
    d: 'println 印完會換行，print 不會；在文字裡加 \\n 也會換行。監控視窗會一直出現三行：Hello World、名字、座號。', de: 'println ends the line, print doesn’t; \\n inside the text also breaks the line. The monitor shows three lines over and over: Hello World, name, seat number.',
    c: '把 delay(1000) 拖成 300 或 2000，看印的速度。', ce: 'Drag delay(1000) to 300 or 2000 and watch the speed.',
    w: '把 println 改成 print，三行會擠成一行。', we: 'Change println to print and the three lines run together.',
    code: ['println', '\\\\n', 'delay'], cam: [[-30, 8, 8], 300, -.15, .76], run: true },
  ] },
{ id: '1-2', t: '變數', te: 'Variables', tag: '例題', pts: '',
  goal: '用變數 count 記住第幾次打招呼。', goale: 'Use the variable count to remember how many greetings so far.',
  steps: [
  { t: '上傳 1-2', te: 'Upload 1-2',
    p: [],
    d: 'int count = 0 宣告一個整數。每次 loop 先 count = count + 1，再把它印出來。右邊「變數」會看到 count 一直變大。', de: 'int count = 0 declares a whole number. Each loop adds 1 and prints it. Watch count grow under Variables.',
    c: '用「逐行」走一圈，看 count 在哪一行變大。', ce: 'Step through a loop and see which line raises count.',
    w: '變數要寫在 setup 外面（全域），寫在 loop 裡面每圈都會重新從 0 開始。', we: 'Declare it outside setup and loop; inside loop it would restart from 0 every time.',
    code: ['int count', 'count = count \\+ 1', 'Serial\\.print\\(count'], cam: [[-30, 8, 8], 300, -.15, .76], run: true },
  ] },
{ id: '1-3', t: '倒數', te: 'Count down', tag: '變化題', pts: '',
  goal: '改成倒數：初始值 10，每次減 1。', goale: 'Count down: start at 10 and subtract 1 each time.',
  steps: [
  { t: '上傳 1-3：一直減下去', te: 'Upload 1-3: down it goes',
    p: [],
    d: 'int count = 10，每圈 count = count - 1。過了 0 還會繼續變成 -1、-2……', de: 'int count = 10, and each loop subtracts 1. Past 0 it keeps going: -1, -2…',
    c: '等它倒數過 0，看會不會停。', ce: 'Wait past 0: does it stop?',
    w: '電腦只會照做，不會自己停。想讓它停在 0，要加條件判斷。', we: 'The computer only follows orders. To stop at 0 it needs a condition.',
    code: ['int count = 10', 'count = count - 1'], cam: [[-30, 8, 8], 300, -.15, .76], run: true },
  { t: '停在 0：先看一眼 if', te: 'Stop at 0: a first look at if',
    p: [],
    d: '這一步已經換好：if (count > 0) 才減 1，否則印「時間到！」。if 在按鈕和超音波單元會一直用到。', de: 'Already changed: subtract only if (count > 0), otherwise print “時間到！”. if comes back in the button and ultrasonic units.',
    c: '倒數到 0 之後，改印「時間到！」。', ce: 'After 0 it prints “時間到！” instead.',
    w: 'if 後面的條件要加括號，成立時做的事放在大括號裡。', we: 'The condition goes in parentheses and the actions in braces.',
    variant: '1-3b', code: ['if \\(count > 0', 'else'], cam: [[-30, 8, 8], 300, -.15, .76], run: true },
  ] },
];
const LESSONS_U2 = [
{ id: '2-1', t: '認識麵包板：三顆 LED 並聯', te: 'Breadboard: three LEDs in parallel', tag: '例題', pts: '',
  goal: '用 5V 直接點亮三顆 LED，認識麵包板哪些孔相通。', goale: 'Light three LEDs straight from 5V and learn which holes are joined.',
  steps: [
  { t: '插上三顆 LED', te: 'Three LEDs',
    p: [['紅、綠、黃 LED', 'red, green, yellow LEDs', 3]],
    d: '長腳（＋）插 a26、a21、a16；短腳（－）全部插進上方內側那排 － 軌。三顆的 － 就接在一起了。', de: 'Long legs (+) in a26, a21 and a16; all short legs (−) into the inner − rail at the top, which joins them.',
    c: '短腳都在同一排電源軌上。', ce: 'All the short legs share one rail.',
    w: 'LED 有方向，接反不會亮。', we: 'LEDs have a direction; reversed they stay dark.',
    add: ['lr', 'lg', 'ly'], mk: ['a26', 'a21', 'a16', 'T-26', 'T-21', 'T-16'], lab: { a26: '紅 ＋', a21: '綠 ＋', a16: '黃 ＋' }, cam: [[30, 10, -10], 160, 0, .7] },
  { t: '一顆 220Ω 電阻接地', te: 'One 220 Ω resistor to ground',
    p: [['220Ω 電阻', 'resistor', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: '電阻從 － 軌（靠近第 11 欄）接到 d11，再用藍線從 e11 接到 UNO 的 GND。三顆 LED 共用這顆電阻。', de: 'The resistor runs from the − rail (near column 11) to d11, and a blue wire goes from e11 to the UNO’s GND. All three LEDs share this resistor.',
    c: '電阻兩腳：一腳在 － 軌、一腳在第 11 欄。', ce: 'One resistor leg on the − rail, the other in column 11.',
    w: '共用一顆電阻時，三顆 LED 亮度會不一樣：紅色 LED 的導通電壓比較低，電流大多被它搶走。', we: 'With one shared resistor the LEDs glow unevenly: red needs the least voltage and takes most of the current.',
    add: ['r2', 'wg20'], mk: ['T-11', 'd11', 'U:GND.1'], lab: { 'T-11': '－ 軌', d11: 'd11', 'U:GND.1': 'GND' }, cam: [[10, 12, -14], 260, 0, .78] },
  { t: '5V 和兩條跳線', te: '5V and two links',
    p: [['紅色杜邦線', 'red jumper', 1], ['粉紅色跳線', 'pink jumpers', 2]],
    d: '紅線從 UNO 的 5V 接到 e26；兩條粉紅跳線把 b26 連到 b21、c21 連到 c16。三顆 LED 的 ＋ 都接到 5V。', de: 'A red wire from 5V to e26; two pink links join b26 to b21 and c21 to c16, so every LED’s + reaches 5V.',
    c: '同一欄 a–e 五孔相通，所以 e26、b26、a26 都是紅燈的 ＋。', ce: 'a–e of a column are joined, so e26, b26 and a26 are all the red LED’s +.',
    w: '跳線插在溝槽的另一半（f–j）就不會通。', we: 'A link on the other half (f–j) won’t connect.',
    add: ['v5', 'jp1', 'jp2'], mk: ['U:5V', 'e26', 'b26', 'b21', 'c21', 'c16'], lab: { 'U:5V': '5V' }, cam: [[0, 12, 0], 300, 0, .74] },
  { t: '插上 USB：三顆一起亮', te: 'USB: all three light',
    p: [['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '這一課不用程式，插上 USB 讓板子有電，三顆 LED 就會亮。', de: 'No code here: plug in USB to power the board and the three LEDs light.',
    c: '三顆都亮，但紅色最亮。', ce: 'All three light, red the brightest.',
    w: '某一顆不亮：檢查長短腳方向、跳線是不是插在同一欄。', we: 'One dark? Check its legs and that the link sits in the right column.',
    usb: true, cam: [[0, 12, 0], 300, 0, .74], run: true },
  ] },
{ id: '2-2', t: 'LED 閃爍', te: 'Blink', tag: '例題', pts: '',
  goal: '改由 D8 控制紅燈，一亮一暗。', goale: 'Let D8 drive the red LED, on and off.',
  steps: [
  { t: '拔掉 5V 線和跳線', te: 'Remove 5V and the links',
    p: [],
    d: '拔掉 5V 的紅線和兩條粉紅跳線。接下來由 Arduino 的腳位決定每顆燈亮不亮。', de: 'Pull out the 5V wire and both pink links. From now on Arduino pins decide which LED is on.',
    c: '三顆 LED 都熄滅。', ce: 'All three go dark.',
    w: '拔線前先拔 USB，養成斷電再改線的習慣。', we: 'Unplug USB before changing wires: make it a habit.',
    remove: ['v5', 'jp1', 'jp2'], cam: [[0, 12, 0], 300, 0, .74] },
  { t: 'D8 接紅燈', te: 'D8 to the red LED',
    p: [['紅色杜邦線', 'red jumper', 1]],
    d: '紅線從 D8 接到 b26（紅燈長腳那一欄）。', de: 'A red wire from D8 to b26, the red LED’s column.',
    c: 'b26 和 a26 在同一欄。', ce: 'b26 shares a column with a26.',
    w: 'pinMode(8, OUTPUT) 的 M 要大寫，OUTPUT 全大寫。', we: 'Capital M in pinMode, and OUTPUT in capitals.',
    add: ['w8'], mk: ['U:D8', 'b26'], lab: { 'U:D8': 'D8', b26: 'b26' }, code: ['pinMode\\(8', 'digitalWrite\\(8'], cam: [[-10, 12, -14], 280, 0, .8] },
  { t: '上傳 2-2', te: 'Upload 2-2',
    p: [],
    d: 'HIGH 亮、LOW 暗，中間各等 0.1 秒。', de: 'HIGH on, LOW off, 0.1 s each.',
    c: '把兩個 100 拖成 500，閃得比較慢。', ce: 'Drag both 100s to 500 for a slower blink.',
    w: 'delay 太短（例如 10），眼睛看起來會像一直亮著。', we: 'Too short a delay, 10 say, and it looks steadily on.',
    usb: true, code: ['delay\\(100'], cam: [[0, 12, 0], 300, 0, .74], run: true },
  ] },
{ id: '2-3', t: '交錯燈', te: 'Alternating', tag: '類題', pts: '+1',
  goal: '紅綠兩顆輪流亮。', goale: 'Red and green take turns.',
  steps: [
  { t: 'D7 接綠燈', te: 'D7 to the green LED',
    p: [['綠色杜邦線', 'green jumper', 1]],
    d: '綠線從 D7 接到 b21。', de: 'A green wire from D7 to b21.',
    c: 'D8 紅燈、D7 綠燈。', ce: 'D8 red, D7 green.',
    w: '程式要再加一行 pinMode(7, OUTPUT)。', we: 'Add pinMode(7, OUTPUT) to the sketch.',
    add: ['w7'], mk: ['U:D7', 'b21'], lab: { 'U:D7': 'D7', b21: 'b21' }, code: ['pinMode\\(7', 'digitalWrite\\(7'], cam: [[-10, 12, -14], 280, 0, .8] },
  { t: '上傳 2-3', te: 'Upload 2-3',
    p: [],
    d: '紅亮、紅暗、綠亮、綠暗，一直重複。截圖上傳 Classroom。', de: 'Red on, off, green on, off, round again. Screenshot to Classroom.',
    c: '用 1/10 慢動作，看程式和燈一起走。', ce: 'At 1/10, follow the code and the lights together.',
    w: '想讓兩顆同時亮，就把兩個 HIGH 寫在同一段、中間不要 delay。', we: 'For both at once, write the two HIGHs together with no delay between.',
    code: ['digitalWrite\\(7, HIGH'], cam: [[0, 12, 0], 300, 0, .74], run: true },
  ] },
{ id: '2-4', t: '紅綠燈', te: 'Traffic light', tag: '練習', pts: '+2 / +3',
  goal: '三顆 LED 做紅綠燈；+3 再加蜂鳴器。', goale: 'Three LEDs as a traffic light; add a buzzer for +3.',
  steps: [
  { t: 'D6 接黃燈', te: 'D6 to the yellow LED',
    p: [['黃色杜邦線', 'yellow jumper', 1]],
    d: '黃線從 D6 接到 b16。', de: 'A yellow wire from D6 to b16.',
    c: '紅 D8、綠 D7、黃 D6。也可以改用 8、9、10，程式跟著改。', ce: 'Red D8, green D7, yellow D6. 8, 9 and 10 work too if the code follows.',
    w: '三顆 LED 共用一顆電阻沒問題，因為紅綠燈一次只亮一顆。', we: 'One shared resistor is fine here: a traffic light has one LED on at a time.',
    add: ['w6'], mk: ['U:D6', 'b16'], lab: { 'U:D6': 'D6', b16: 'b16' }, code: ['pinMode\\(6', 'digitalWrite\\(6'], cam: [[-10, 12, -14], 280, 0, .8] },
  { t: '上傳 2-4：紅綠燈', te: 'Upload 2-4',
    p: [],
    d: '綠 3 秒 → 黃 1 秒 → 紅 3 秒。給老師看 +2。', de: 'Green 3 s → yellow 1 s → red 3 s. Show the teacher for +2.',
    c: '拖動 3000、1000，改成你想要的秒數。', ce: 'Drag 3000 and 1000 to the timings you want.',
    w: '黃燈也可以閃爍：亮 0.25 秒、暗 0.25 秒，重複幾次。', we: 'The yellow can blink too: 0.25 s on, 0.25 s off, a few times.',
    code: ['delay\\(3000', 'delay\\(1000'], cam: [[0, 12, 0], 300, 0, .74], run: true },
  { t: '+3：加上蜂鳴器', te: '+3: add a buzzer',
    p: [['有源蜂鳴器', 'active buzzer', 1], ['杜邦線', 'jumpers', 2]],
    d: '蜂鳴器跨溝槽：＋ e8、－ f8；橘線 D9 → b8，藍線 j8 → GND。黃燈時嗶嗶提醒。', de: 'Buzzer across the groove: + in e8, − in f8; orange D9 → b8, blue j8 → GND. It beeps on yellow.',
    c: '黃燈亮的時候嗶兩聲。', ce: 'Two beeps while yellow is on.',
    w: '有源蜂鳴器一通電就響，所以 HIGH 響、LOW 停。', we: 'An active buzzer sounds on plain power: HIGH sounds, LOW stops.',
    add: ['bz2', 'w9', 'bzg2'], variant: '2-4b', mk: ['e8', 'f8', 'U:D9'], lab: { e8: '＋', f8: '－', 'U:D9': 'D9' }, code: ['digitalWrite\\(9'], cam: [[10, 12, -6], 320, 0, .76], run: true },
  ] },
];
const LESSONS_U3 = [
{ id: '3-1', t: '按鈕與上拉電阻', te: 'A button, pulled up', tag: '例題', pts: '',
  goal: '讀取按鈕：沒按是 1，按下是 0。', goale: 'Read a button: 1 when released, 0 when pressed.',
  steps: [
  { t: '插上按鈕', te: 'Plug in the button',
    p: [['6 × 6 按鈕', 'tactile button', 1]],
    d: '按鈕跨在溝槽上，四支腳插 e8、e6、f8、f6。跨溝槽的兩支腳（8 欄上下）本來就相通，按下去才會把 8 欄和 6 欄接起來。', de: 'Straddle the groove: legs in e8, e6, f8 and f6. The legs across the groove are always joined; pressing joins column 8 to column 6.',
    c: '按鈕平貼麵包板，四支腳都有插進去。', ce: 'The button sits flat with all four legs in.',
    w: '按鈕轉 90° 插，就會變成「永遠接通」，怎麼按都一樣。', we: 'Turned 90° it is always closed and pressing changes nothing.',
    add: ['btn'], mk: ['e8', 'e6', 'f8', 'f6'], cam: [[60, 10, 0], 130, -.2, .7] },
  { t: '接地與 D2', te: 'Ground and D2',
    p: [['藍色杜邦線', 'blue jumper', 2], ['綠色杜邦線', 'green jumper', 1]],
    d: 'UNO 的 GND 接 － 軌，j8 接 － 軌；綠線 j6 接 D2。', de: 'UNO GND to the − rail and j8 to the − rail; a green wire from j6 to D2.',
    c: '按下時，D2 經過按鈕接到 GND。', ce: 'Pressed, D2 reaches GND through the button.',
    w: '只接 D2 不接地，按了也沒有變化。', we: 'With D2 but no ground, pressing changes nothing.',
    add: ['pg', 'bg', 'b2w'], mk: ['j8', 'j6', 'U:D2'], lab: { j8: 'GND', j6: 'D2', 'U:D2': 'D2' }, code: ['INPUT_PULLUP', 'digitalRead\\(2'], cam: [[20, 12, 0], 300, 0, .76] },
  { t: '上傳 3-1', te: 'Upload 3-1',
    p: [],
    d: 'INPUT_PULLUP 打開板子內建的上拉電阻：沒按時 D2 被拉到 5V（1），按下接到 GND（0）。按住畫面裡的按鈕，看序列埠。', de: 'INPUT_PULLUP switches on the built-in pull-up: released, D2 is pulled to 5V (1); pressed, it goes to GND (0). Hold the button in the view and watch Serial.',
    c: '先猜：沒按的時候會印出什麼？', ce: 'Guess first: what prints when nobody presses?',
    w: '改成 INPUT（不加上拉），沒按時數字會亂跳，因為 D2 是「浮接」。', we: 'Change it to INPUT and the reading jumps about when released: D2 is floating.',
    usb: true, cam: [[20, 12, 0], 300, 0, .76], run: true },
  ] },
];
CODE['4-0'] = CODE['4-1'];
const CAM_SV = [[128, 16, -30], 200, -.2, .7];
const LESSONS_U4 = [
{ id: '4-0', t: '認識伺服馬達', te: 'Meet the servo', tag: '例題', pts: '',
  goal: '接線之前，先弄懂伺服馬達是什麼、三條線各是什麼、程式的每一行對應什麼。', goale: 'Before wiring: what a servo is, what its three leads are, and what each line of code does.',
  steps: [
  { t: '伺服馬達是什麼', te: 'What a servo is',
    p: [['SG90 伺服馬達', 'servo', 1]],
    d: '藍色小盒子裡有四樣東西：一顆小直流馬達、一組減速齒輪、一顆量角度的可變電阻，和一塊小控制板。你告訴它「轉到 90 度」，控制板就讓馬達轉，一邊用可變電阻量現在轉到哪裡，到了就停住、頂住不動。', de: 'The small blue box holds four things: a little DC motor, reduction gears, a potentiometer that measures the angle, and a control board. Tell it “go to 90 degrees” and the board runs the motor while the potentiometer reports where it is; on arriving it stops and holds.',
    tb: { h: ['', 'TT 馬達', '伺服馬達 SG90'], r: [['會做什麼 does', '一直轉', '轉到指定角度，停住'], ['你控制的 you set', '方向和速度', '角度 0～180°'], ['幾條線 leads', '2 條', '3 條'], ['用在哪 used for', '輪子、風扇', '閘門、手臂、指針']] },
    c: '白色的擺臂（舵角）只能轉半圈，大約 0° 到 180°。', ce: 'The white horn turns only half a circle, about 0° to 180°.',
    w: '不要用手硬扳擺臂，裡面的塑膠齒輪很容易崩牙。', we: 'Never force the horn by hand: the plastic gears inside strip easily.',
    add: ['sv'], cam: CAM_SV },
  { t: '三條線：電源、接地、訊號', te: 'Three leads: power, ground, signal',
    p: [],
    d: '咖啡色是 GND，紅色是 5V，橘色（有的是黃色）是訊號。紅和咖啡讓它有力氣，橘色告訴它要轉到幾度。三條線連在同一個母頭上，中間一定是紅色。', de: 'Brown is GND, red is 5V, and orange (sometimes yellow) is the signal. Red and brown give it power; orange tells it the angle. All three share one connector, with red always in the middle.',
    c: '說出三條線的顏色和用途。', ce: 'Name each lead’s colour and job.',
    w: '紅線和咖啡線接反會燒壞伺服。只接訊號、沒接電源，它不會動。', we: 'Red and brown reversed will burn the servo out. With signal but no power it will not move.',
    mk: ['P:sv.SIG', 'P:sv.VCC', 'P:sv.GND'], lab: { 'P:sv.GND': '咖啡 GND', 'P:sv.VCC': '紅 5V', 'P:sv.SIG': '橘 訊號 → D3' }, cam: [[128, 12, 0], 170, -.1, .78] },
  { t: '訊號長什麼樣子', te: 'What the signal looks like',
    p: [],
    d: '橘線上送的不是「90」這個數字，而是每 20 毫秒一次的短脈衝。伺服看脈衝有多寬，就知道要轉到幾度。這些 Servo 函式庫都會幫你算好，你只要寫角度。', de: 'The orange lead does not carry the number “90” but a short pulse every 20 milliseconds. The servo reads the pulse’s width as an angle. The Servo library works all this out; you just write the angle.',
    tb: { h: ['脈衝寬度 pulse', '角度 angle'], r: [['約 0.5 毫秒', '0°'], ['約 1.5 毫秒', '90°'], ['約 2.4 毫秒', '180°']] },
    c: '脈衝越寬，角度越大。', ce: 'The wider the pulse, the larger the angle.',
    w: '這也是一種 PWM，但和 analogWrite 調亮度的 PWM 不一樣：伺服看的是脈衝寬度，不是通電比例。所以要用 Servo 函式庫，不能用 analogWrite。', we: 'This is a kind of PWM, but not the analogWrite kind that dims an LED: a servo reads pulse width, not duty. Hence the Servo library rather than analogWrite.',
    cam: CAM_SV },
  { t: '程式的每一行對應什麼', te: 'What each line of code does',
    p: [],
    d: '控制伺服固定是四個動作：把函式庫拿進來、幫這顆伺服取名字、告訴程式訊號線接在哪支腳位、叫它轉到幾度。', de: 'Driving a servo is always four moves: bring in the library, name this servo, say which pin its signal is on, and tell it an angle.',
    tb: { h: ['程式 code', '意思 meaning'], r: [['`#include <Servo.h>`', '拿出伺服函式庫'], ['`Servo clhs;`', '這顆伺服叫 clhs，名字可以自己取'], ['`clhs.attach(3);`', '訊號線接在 D3'], ['`clhs.write(90);`', '轉到 90 度'], ['`delay(1000);`', '等它轉到。伺服轉動需要時間']] },
    c: '下面的程式是 4-1 要上傳的，找出這四種行各在哪裡。', ce: 'The sketch below is the one lesson 4-1 uploads. Find each of the four kinds of line.',
    w: 'attach 寫在 setup 裡，只做一次；write 可以寫很多次。名字 clhs 要前後一致。', we: 'attach belongs in setup, once; write can come many times. The name clhs must match throughout.',
    code: ['#include', 'Servo clhs', 'attach\\(3', 'write\\('], cam: CAM_SV },
  ] },
{ id: '4-1', video: [{ id: 'Gdp5jxfhtXw', t: '伺服馬達 SG90', te: 'The SG90 servo' }], t: '伺服馬達 SG90', te: 'The SG90 servo', tag: '例題', pts: '',
  goal: '讓伺服轉到 0°、90°、180°。', goale: 'Turn the servo to 0°, 90° and 180°.',
  steps: [
  { t: '電源軌與 SG90', te: 'Rails and the SG90',
    p: [['SG90 伺服馬達', 'servo', 1], ['杜邦線', 'jumpers', 2]],
    d: 'UNO 5V 接 ＋ 軌、GND 接 － 軌；伺服放在麵包板右後方。', de: 'UNO 5V to the + rail and GND to the − rail; the servo sits behind and right of the breadboard.',
    c: '伺服三條線：咖啡 GND、紅 5V、黃（橘）訊號。', ce: 'Servo leads: brown GND, red 5V, yellow or orange signal.',
    w: '伺服起動電流大，USB 供電不足時 Arduino 會重開機。', we: 'The servo’s surge can reset the Arduino on weak USB power.',
    add: ['p5v', 'pg', 'sv'], cam: [[50, 12, -10], 380, -.1, .76] },
  { t: '訊號 D3、紅 ＋、咖啡 －', te: 'Signal D3, red +, brown −',
    p: [['杜邦線', 'jumpers', 3]],
    d: '訊號接 D3、紅線接 ＋ 軌、咖啡線接 － 軌。', de: 'Signal to D3, red to the + rail, brown to the − rail.',
    c: '程式 clhs.attach(3) 的 3 就是這條訊號線。', ce: 'The 3 in clhs.attach(3) is this signal wire.',
    w: '顏色對錯接反，伺服可能會發燙或不動。', we: 'Swap the colours and the servo may heat up or not move.',
    add: ['sig', 'sv5', 'svg'], mk: ['U:D3', 'B+4', 'B-2'], lab: { 'U:D3': 'D3' }, code: ['attach\\(3'], cam: [[50, 14, 0], 420, 0, .78] },
  { t: '上傳 4-1', te: 'Upload 4-1',
    p: [],
    d: '#include <Servo.h> 載入函式庫，Servo clhs 建立伺服物件，write(角度) 讓它轉過去。', de: '#include <Servo.h> loads the library, Servo clhs makes the object, write(angle) turns it.',
    c: '0° → 90° → 180°，每次停 1 秒。', ce: '0° → 90° → 180°, a second each.',
    w: '從 180° 回到 0° 轉得很快，舵角上不要綁太重的東西。', we: 'The swing from 180° back to 0° is quick; keep the horn light.',
    usb: true, code: ['clhs\\.write'], cam: [[30, 14, -6], 470, 0, .8], run: true },
  ] },
{ id: '4-2', t: '按鈕＋伺服馬達', te: 'Button + servo', tag: '例題', pts: '',
  goal: '按下按鈕轉到 90°，放開回到 0°。', goale: 'Press for 90°, release for 0°.',
  steps: [
  { t: '插上按鈕', te: 'Plug in the button',
    p: [['按鈕', 'button', 1], ['杜邦線', 'jumpers', 2]],
    d: '和 3-1 一樣：按鈕跨溝槽 e8／e6／f8／f6，j8 接 － 軌，j6 接 D2。', de: 'As in 3-1: the button across e8/e6/f8/f6, j8 to the − rail, j6 to D2.',
    c: 'D2 用 INPUT_PULLUP，按下是 LOW。', ce: 'D2 uses INPUT_PULLUP: pressed reads LOW.',
    w: '判斷要寫 == LOW（兩個等號）；一個等號是「設定」。', we: 'Test with == LOW (two equals signs); one means assign.',
    add: ['btn', 'bg', 'b2w'], mk: ['e8', 'e6', 'U:D2'], lab: { 'U:D2': 'D2' }, code: ['digitalRead\\(2'], cam: [[40, 12, 0], 300, 0, .76] },
  { t: '上傳 4-2', te: 'Upload 4-2',
    p: [],
    d: '按住按鈕（3D 畫面或右邊的按鈕），伺服轉到 90°；放開回到 0°。', de: 'Hold the button (in the view or on the right): 90°. Let go: 0°.',
    c: '按住和放開，看「腳位」的 D2 在 HIGH、LOW 之間切換。', ce: 'Press and release and watch D2 switch between HIGH and LOW.',
    w: '把 90 拖成 180，轉得更多。', we: 'Drag 90 to 180 for a bigger swing.',
    usb: true, code: ['if \\(digitalRead'], cam: [[30, 14, -6], 470, 0, .8], run: true },
  ] },
{ id: '4-3', t: '按鈕＋角度增加', te: 'Button adds angle', tag: '練習', pts: '+1',
  goal: '按一下加 10°；按住會連續增加。', goale: 'Each press adds 10°; holding keeps adding.',
  steps: [
  { t: '上傳 4-3', te: 'Upload 4-3',
    p: [],
    d: '變數 angle 記住目前角度，按下就 angle = angle + 10。按圖操作，截圖上傳 Classroom。', de: 'The variable angle holds the current angle; a press adds 10. Screenshot to Classroom.',
    c: '一直按到超過 180，看「變數」的 angle 和伺服角度有什麼不同。', ce: 'Keep pressing past 180: compare angle under Variables with the servo.',
    w: 'angle 會一直變大，但伺服最多只轉到 180°。打開被註解的那行，到 170 就回到 0。', we: 'angle keeps growing but the servo stops at 180°. Uncomment the next line to wrap back to 0 after 170.',
    code: ['angle = angle \\+ 10', 'if \\(angle > 170'], cam: [[30, 14, -6], 470, 0, .8], run: true },
  ] },
{ id: '4-4', t: '出入閘門', te: 'Entry gate', tag: '變化題', pts: '+2 / +3',
  goal: '按鈕開門、倒數、LED、蜂鳴器：自己加上警示變化。', goale: 'A button opens the gate with a countdown, LED and buzzer; add your own warnings.',
  steps: [
  { t: 'LED 與電阻', te: 'LED and resistor',
    p: [['LED', '', 1], ['220Ω 電阻', 'resistor', 1], ['杜邦線', 'jumpers', 2]],
    d: 'LED 長腳 c27、短腳 c26；電阻 e26 跨溝槽到 f26；j26 接 － 軌；D7 接 b27。', de: 'LED long leg c27, short leg c26; resistor e26 across to f26; j26 to the − rail; D7 to b27.',
    c: '電流路徑：D7 → LED → 電阻 → GND。', ce: 'D7 → LED → resistor → GND.',
    w: 'LED 接反不會亮。', we: 'Reversed, the LED stays dark.',
    add: ['led', 'r1', 'ledg', 'wd7'], mk: ['c27', 'c26', 'U:D7'], lab: { c27: '長腳', 'U:D7': 'D7' }, cam: [[0, 12, -6], 300, 0, .78] },
  { t: '蜂鳴器', te: 'Buzzer',
    p: [['有源蜂鳴器', 'active buzzer', 1], ['杜邦線', 'jumpers', 2]],
    d: '蜂鳴器 ＋ e22、－ f22；j22 接 － 軌；D8 接 b22。', de: 'Buzzer + in e22, − in f22; j22 to the − rail; D8 to b22.',
    c: 'D7 LED、D8 蜂鳴器、D3 伺服、D2 按鈕。', ce: 'D7 LED, D8 buzzer, D3 servo, D2 button.',
    w: '腳位不要重複使用。', we: 'Never give two jobs to one pin.',
    add: ['bz', 'bzg', 'wd8'], mk: ['e22', 'f22', 'U:D8'], lab: { e22: '＋', f22: '－', 'U:D8': 'D8' }, cam: [[0, 12, -6], 300, 0, .78] },
  { t: '黏上冰棒棍', te: 'A lolly stick gate',
    p: [['冰棒棍', 'lolly stick', 1]],
    d: '在舵角上黏冰棒棍當閘門，0° 是關門的方向。', de: 'Glue a lolly stick to the horn as the gate; 0° is closed.',
    c: '閘門轉動時不會碰到東西。', ce: 'The gate swings clear.',
    w: '先上傳讓它轉到 0°，再對齊黏上。', we: 'Upload first so it sits at 0°, then line up and glue.',
    gate: true, cam: [[120, 20, -40], 280, -.4, .72] },
  { t: '上傳 4-4：出入閘門', te: 'Upload 4-4',
    p: [],
    d: '按一下：嗶一聲 → 開門、LED 亮 → 倒數 5 秒（序列埠印 5、4、3、2、1）→ 嗶嗶 → 關門。這是一種寫法，給老師評分前加上自己的警示變化。', de: 'One press: a beep → gate opens, LED on → five-second countdown on Serial → two beeps → gate closes. One possible sketch; add your own warnings before it is marked.',
    c: '+3 的版本：用兩個按鈕，一個開門、一個關門。', ce: 'For +3: two buttons, one to open and one to close.',
    w: '倒數時程式卡在 for 迴圈裡，這段時間按鈕沒有作用。', we: 'During the countdown the sketch sits in the for loop, so the button does nothing.',
    code: ['for \\(int i', 'clhs\\.write\\(90', 'clhs\\.write\\(0\\);\\s+// 關'], cam: [[32, 14, -12], 500, 0, .8], run: true },
  ] },
];
Object.assign(UNIT_LESSONS, { U1: LESSONS_U1, U2: LESSONS_U2, U3: LESSONS_U3, U4: LESSONS_U4 });
UNITS.forEach(u => { u.soon = false; });
