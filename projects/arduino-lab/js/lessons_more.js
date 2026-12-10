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
'2-2': `// 2-2 不用程式：三顆 LED 直接接 5V
// 只要插上 USB 讓板子有電
void setup() {
}

void loop() {
}`,
'2-3': `void setup() {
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
'2-4': `void setup() {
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
'2-6': `// 紅綠燈：紅 D8、綠 D7、黃 D6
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
'2-6b': CODE['2-6'].replace("// 紅綠燈：紅 D8、綠 D7、黃 D6", "// 紅綠燈＋蜂鳴器：紅 D8、綠 D7、黃 D6、蜂鳴器 D9")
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
    c: '按「編輯程式」把「換上你的名字」改成自己的名字，再上傳。', ce: 'Edit “換上你的名字” to your own name and upload again.',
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
/* ---------- 2-0 認識麵包板與 LED：不寫程式，看懂導通、正負和電阻 ---------- */
CODE['2-0'] = `// 2-0 不用程式：UNO 的 5V 直接當電源
void setup() {
}

void loop() {
}`;
Object.assign(PARTS, {
  l20: { type: 'led', a: 'b16', k: 'b15', color: 'red', name: ['紅色 LED', 'red LED'] },
  r20: { type: 'res', a: 'c20', b: 'c16', ohm: 220, name: ['220Ω 電阻', 'resistor'] },
  l20s: { type: 'led', a: 'b16', k: 'd16', color: 'red' },      // 錯誤示範：兩腳同一欄
  l20r: { type: 'led', a: 'b15', k: 'b16', color: 'red' },      // 錯誤示範：接反
  r20s: { type: 'res', a: 'b20', b: 'e20', ohm: 220 },          // 錯誤示範：電阻兩腳同一欄
});
Object.assign(WIRES, {
  w20v: { from: 'U:5V', to: 'e20', color: 'red' },
  w20g: { from: 'a15', to: 'U:GND.2', color: 'blue', lift: 6 },
  w20gx: { from: 'f15', to: 'U:GND.2', color: 'blue', lift: 6 },  // 錯誤示範：接地線跨錯溝
  w20vx: { from: 'U:5V', to: 'e16', color: 'red' },               // 錯誤示範：沒有電阻
});
/* 2-0 第 8 步可以點的錯誤示範：把正確接法裡的某幾樣換掉 */
const BB_FAULTS = {
  ok: { t: ['正確接法', 'Correct'], swap: {}, mk: ['e20', 'c20', 'c16', 'b16', 'b15', 'a15'], lab: { e20: '5V 進來', b16: 'LED ＋', b15: 'LED －', a15: '回 GND' },
    why: ['電流一路走得通：5V → 第 20 欄 → 電阻 → 第 16 欄 → LED 長腳 → 短腳 → 第 15 欄 → GND。', 'The current has a path all the way: 5V → column 20 → resistor → column 16 → long leg → short leg → column 15 → GND.'] },
  same: { t: ['LED 兩腳插同一欄', 'Both LED legs in one column'], swap: { l20: 'l20s' }, mk: ['b16', 'd16'], lab: { b16: '長腳', d16: '短腳' },
    why: ['兩支腳都在第 16 欄，同一條金屬片把兩腳直接接在一起，電流從金屬片走掉，不會經過 LED。', 'Both legs sit in column 16; one metal clip joins them, so the current takes the clip and skips the LED.'] },
  rev: { t: ['LED 插反', 'LED reversed'], swap: { l20: 'l20r' }, mk: ['b15', 'b16'], lab: { b15: '長腳', b16: '短腳' },
    why: ['長腳接到 GND 那一邊，短腳接到電阻那一邊。LED 只讓電流從長腳流向短腳，反過來就擋住，不亮也不會壞。', 'The long leg is on the GND side, the short one on the resistor side. An LED passes current only from long leg to short, so reversed it blocks: dark, but unharmed.'] },
  rcol: { t: ['電阻沒有跨欄', 'Resistor within one column'], swap: { r20: 'r20s' }, mk: ['b20', 'e20'], lab: { b20: '電阻', e20: '電阻' },
    why: ['電阻兩腳都在第 20 欄，等於沒接；第 16 欄沒有任何東西把電送過來，LED 不亮。電阻一定要跨在兩個不同的欄。', 'Both resistor legs are in column 20, so it connects nothing; column 16 gets no power and the LED stays dark. A resistor must bridge two different columns.'] },
  gap: { t: ['接地線跨錯溝', 'Ground wire across the groove'], swap: { w20g: 'w20gx' }, mk: ['b15', 'f15'], lab: { b15: 'LED －', f15: '藍線' },
    why: ['藍線插在 f15，和 LED 短腳的 b15 雖然同一欄，但中間隔著溝，a～e 和 f～j 是兩條不同的金屬片。電流回不到 GND。', 'The blue wire is in f15. It shares a column number with the LED’s b15, but the groove lies between: a–e and f–j are separate clips, so the current cannot get back to GND.'] },
  nores: { t: ['沒有電阻', 'No resistor'], swap: { r20: null, w20v: 'w20vx' }, mk: ['e16'], lab: { e16: '5V 直接進 LED' }, hot: true,
    why: ['5V 直接接到 LED，沒有電阻限制電流。模擬裡它會很亮，實際上電流會大到把 LED 燒掉，甚至傷到 Arduino 的腳位。', 'With 5V straight on the LED and nothing to limit the current, it glows very bright here; in real life the current burns the LED out, and can harm the Arduino too.'] },
};
let bbFault = 'ok';
const LESSON_20 = { id: '2-0', t: '認識麵包板與 LED', te: 'The breadboard and the LED', tag: '例題', pts: '',
  goal: '接線之前，先弄懂麵包板哪些孔相通、LED 為什麼分正負、電阻在做什麼。', goale: 'Before wiring: which holes are joined, why an LED has a plus and a minus, and what the resistor does.',
  steps: [
  { t: '麵包板的編號', te: 'How the holes are named',
    p: [['麵包板', 'breadboard', 1]],
    d: '直的一排叫「欄」，印著 1～30；橫的一排叫「列」，印著 a～j。孔的名字像座位號碼：a26 就是第 26 欄、a 列。之後每一步都會用這種名字告訴你插哪裡。', de: 'Each upright line of holes is a column, numbered 1–30; each crosswise line is a row, lettered a–j. A hole is named like a seat: a26 is column 26, row a. Every later step uses these names.',
    wg: 'bbpick',
    c: '在畫面上點幾個孔，看名字對不對得上麵包板上印的字。', ce: 'Tap a few holes and check the names against the print on the board.',
    w: '有些麵包板的 1 在左邊、有些在右邊，以你手上那塊印的為準。', we: 'Some boards count from the left, some from the right; go by the print on yours.',
    pick: true, mk: ['a26', 'j1', 'e15'], lab: { a26: 'a26', j1: 'j1', e15: 'e15' }, cam: [[40, 8, 0], 175, 0, 1.25] },
  { t: '背面的金屬片', te: 'The metal clips underneath',
    p: [],
    d: '把麵包板翻過來，撕掉背膠，會看到一條一條的金屬片。每一個孔底下都是金屬夾子，插進去的腳被夾住；同一條金屬片上的孔就是相通的。畫面已經把塑膠變透明，點任何一個孔，和它相通的孔會一起亮。', de: 'Turn a breadboard over and peel off the backing: strips of metal. Under every hole is a metal clip that grips the leg; holes on one strip are joined. The plastic is see-through here: tap any hole and every hole joined to it lights up.',
    wg: 'bbpick',
    c: '點 c12：a12～e12 這 5 個孔一起亮。', ce: 'Tap c12: a12 to e12, five holes, light together.',
    w: '同一欄但不同金屬片的孔不相通，下一步就會看到。', we: 'Holes in one column but on different clips are not joined; the next step shows where.',
    pick: true, xray: true, cam: [[40, 4, 0], 125, 0, 1.15] },
  { t: '中間的溝和電源軌', te: 'The groove and the power rails',
    p: [],
    d: '中間那條溝把每一欄切成兩半：a～e 一組、f～j 另一組，兩組不相通。最上面和最下面各有兩排「電源軌」，標著紅色 ＋ 和藍色 －，是橫著整排相通的，通常一排接 5V、一排接 GND，讓很多零件共用。', de: 'The groove down the middle cuts each column in two: a–e and f–j, not joined to each other. Along the top and bottom run two power rails each, marked red + and blue −; each is joined along its whole length, one usually on 5V and one on GND for many parts to share.',
    wg: 'bbpick',
    c: '點 c12 再點 h12：兩組各亮各的。點 ＋ 軌：整排一起亮。', ce: 'Tap c12, then h12: each lights only its own half. Tap a + rail: the whole row lights.',
    w: '有些長麵包板的電源軌在中間斷開（看紅藍線有沒有斷），要用跳線接起來。', we: 'On some long boards the rails break in the middle (look for a gap in the red and blue lines); bridge it with a jumper.',
    pick: true, xray: true, mk: ['T+3', 'B-3'], lab: { 'T+3': '＋ 軌', 'B-3': '－ 軌' }, cam: [[40, 4, 0], 135, 0, 1.15] },
  { t: 'LED 的正負', te: 'The LED’s plus and minus',
    p: [['紅色 LED', 'red LED', 1]],
    d: 'LED 是「發光二極體」，電流只能從一個方向通過：從長腳（＋，陽極 A）流到短腳（－，陰極 K）。腳剪短了也認得出來：底座邊緣削平的那一側是 －；對著光看，裡面比較大片的金屬也是 －。', de: 'An LED is a light-emitting diode: current passes one way only, from the long leg (+, anode A) to the short leg (−, cathode K). With trimmed legs you can still tell: the flat on the rim marks −, and so does the larger piece of metal you see inside against the light.',
    tb: { h: ['看哪裡 look at', '＋ 陽極 anode', '－ 陰極 cathode'], r: [['腳的長短 legs', '長腳', '短腳'], ['底座邊緣 rim', '圓的', '削平'], ['裡面的金屬 inside', '小片', '大片'], ['電路符號 symbol', '三角形那端', '直線那端']] },
    c: 'LED 長腳插 b16、短腳插 b15。拉近看，削平的那一側朝向 b15。', ce: 'Long leg in b16, short leg in b15. Zoom in: the flat faces b15.',
    w: '插反了 LED 不會亮，但也不會壞，拔起來轉個方向就好。', we: 'Reversed, it stays dark but unharmed; just turn it round.',
    add: ['l20'], mk: ['b16', 'b15'], lab: { b16: '長腳 ＋', b15: '短腳 －' }, cam: [[colX(15.5), 10, rowZ('b')], 120, .4, .85] },
  { t: '為什麼一定要電阻', te: 'Why the resistor is a must',
    p: [['220Ω 電阻', 'resistor', 1]],
    d: '紅色 LED 只需要大約 2 V，Arduino 給的是 5 V。多出來的 3 V 要有東西「吃掉」，那就是電阻。沒有電阻，電流會大到把 LED 燒掉。電阻沒有正負，兩腳隨便插，但一定要跨在兩個不同的欄。', de: 'A red LED needs about 2 V; the Arduino gives 5 V. The extra 3 V has to go somewhere, and the resistor takes it. Without one the current grows big enough to burn the LED. A resistor has no plus or minus, but it must bridge two different columns.',
    tb: { h: ['', '計算 working'], r: [['電阻要吃掉的電壓', '5 V − 2 V = 3 V'], ['電流 ＝ 電壓 ÷ 電阻', '3 V ÷ 220 Ω ≈ 0.014 A ＝ 14 mA'], ['LED 適合的電流', '大約 10～20 mA，剛好']], cap: ['電阻越大，電流越小，LED 越暗。', 'A larger resistor means less current and a dimmer LED.'] },
    c: '電阻一腳插 c20、一腳插 c16，跨過第 17～19 欄。第 16 欄就是 LED 長腳那一欄。', ce: 'Resistor from c20 to c16, spanning columns 17 to 19. Column 16 is the LED’s long-leg column.',
    w: '電阻上的色環代表阻值：220Ω 是「紅紅棕」。', we: 'The colour bands give the value: 220 Ω is red-red-brown.',
    add: ['r20'], mk: ['c20', 'c16'], lab: { c20: '電阻', c16: '電阻' }, cam: [[colX(17.5), 10, rowZ('c')], 140, .3, .9] },
  { t: '不同顏色，不同電壓', te: 'Different colours, different voltages',
    p: [],
    d: '每種顏色的 LED 需要的電壓不一樣：紅、黃比較低，綠、藍、白比較高。用同一顆 220Ω 電阻接不同顏色，電阻吃掉的電壓不同，電流就不同，所以亮度會不一樣。2-2 三顆 LED 並聯時紅燈最亮，就是這個原因。', de: 'Each colour needs a different voltage: red and yellow less, green, blue and white more. On the same 220 Ω resistor the leftover voltage, and so the current, differs, and so does the brightness. That is why red shines brightest among the three LEDs in 2-2.',
    tb: { h: ['顏色 colour', '需要的電壓 voltage', '220Ω 時的電流 current'], r: [['紅 red', '2.0～2.2 V', '約 13 mA'], ['黃 yellow', '2.0～2.2 V', '約 13 mA'], ['綠 green', '3.0～3.2 V', '約 8 mA'], ['藍 blue', '3.0～3.2 V', '約 8 mA'], ['白 white', '3.0～3.2 V', '約 8 mA']],
      cap: ['手機、燈條裡的 LED 是貼在電路板上的小方塊（SMD，例如 1206、5050），原理一樣。', 'The LEDs in phones and light strips are tiny surface-mount squares (SMD, such as 1206 or 5050); they work the same way.'] },
    c: '說出為什麼綠燈接同一顆電阻會比紅燈暗。', ce: 'Say why a green LED on the same resistor is dimmer than a red one.',
    w: '藍、白 LED 的電壓接近 3.3 V，用 3.3 V 供電時可能幾乎不亮。', we: 'Blue and white LEDs need close to 3.3 V, so on a 3.3 V supply they may barely light.',
    cam: [[colX(17.5), 10, rowZ('c')], 140, .3, .9] },
  { t: '接成一個迴路', te: 'Close the loop',
    p: [['紅色杜邦線', 'red jumper', 1], ['藍色杜邦線', 'blue jumper', 1], ['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '紅線從 UNO 的 5V 接到 e20，藍線從 a15 接到 UNO 的 GND，插上 USB。電流走一整圈：5V → 第 20 欄 → 電阻 → 第 16 欄 → LED 長腳 → 短腳 → 第 15 欄 → GND。對照下面的電路圖，每一段在麵包板上都找得到。', de: 'A red wire from the UNO’s 5V to e20, a blue wire from a15 to the UNO’s GND, then USB. The current makes a full loop: 5V → column 20 → resistor → column 16 → long leg → short leg → column 15 → GND. Every part of the diagram below is somewhere on the board.',
    wg: 'loop20',
    c: 'LED 亮起來。', ce: 'The LED lights.',
    w: '電流一定要能「走回」GND。少了任何一段，整圈就斷了，LED 不亮。', we: 'The current must be able to get back to GND. Break any link and the loop is open: no light.',
    add: ['w20v', 'w20g'], usb: true, live: true, mk: ['e20', 'a15'], lab: { e20: '5V', a15: 'GND' }, cam: [[0, 12, 0], 300, .1, .8] },
  { t: '常見錯誤：點點看', te: 'Common mistakes: try them',
    p: [],
    d: '下面每一個按鈕都是學生常犯的一種錯誤。點一下，3D 會換成那種接法，看 LED 亮不亮、標記出問題在哪裡。', de: 'Each button below is a mistake students often make. Tap one and the 3D board switches to that wiring: does the LED light, and where is the problem?',
    wg: 'bbfaults',
    c: '每一種錯誤都說得出「電流在哪裡斷掉」。', ce: 'For each mistake, say where the current is cut off.',
    w: '接線不亮時，先從 5V 開始，一欄一欄跟著電流走到 GND。', we: 'When nothing lights, start at 5V and follow the current column by column to GND.',
    faults: true, live: true, cam: [[colX(17), 6, rowZ('c')], 200, .15, 1.05] },
  ] };
/* ===== 2-1 麵包板小練習：三種題型，隨機出題（app.js 的 bbquiz） ===== */
CODE['2-1'] = `// 2-1 不用程式：麵包板小練習
void setup() {
}

void loop() {
}`;
const CAM_QZ = [[40, 4, 2], 185, 0, .32];
const LESSON_21 = { id: '2-1', t: '麵包板小練習', te: 'Breadboard practice', tag: '練習', pts: '',
  goal: '用三種小題目把麵包板的規則練熟：哪些孔相通、哪些不通。每一種連續答對 5 題就過關。', goale: 'Three kinds of quick question to make the breadboard’s rules stick: which holes are joined and which are not. Five right in a row clears each kind.',
  steps: [
  { t: '練習 1：通不通？', te: 'Practice 1: joined or not?',
    p: [],
    d: '先把 2-0 的 LED、電阻和線都拔掉，只留空的麵包板。畫面上標出兩個孔，判斷它們底下的金屬有沒有接在一起。答完會把底下的夾片顯示出來。', de: 'First pull the LED, resistor and wires from 2-0, leaving an empty breadboard. Two holes are marked in the view: decide whether the metal beneath joins them. After each answer the clips underneath are shown.',
    wg: 'bbquiz:same',
    c: '連續答對 5 題。', ce: 'Five right in a row.',
    w: '三條規則：同一欄的 a～e 相通、f～j 相通；中間的溝兩邊不通；電源軌是橫的一整排。', we: 'Three rules: a–e of a column are joined, and so are f–j; nothing crosses the groove; a power rail is one long row.',
    remove: ['l20', 'r20', 'w20v', 'w20g'], usbOff: true, quiz: 'same', cam: CAM_QZ },
  { t: '練習 2：點出相通的孔', te: 'Practice 2: tap the joined holes',
    p: [],
    d: '畫面上標出一個孔。在 3D 麵包板上，把和它相通的其他孔全部點出來。點對的會變藍色，點錯的會告訴你為什麼。', de: 'One hole is marked. On the 3D breadboard, tap every other hole joined to it. Right ones turn blue; a wrong one tells you why.',
    wg: 'bbquiz:tap',
    c: '每一題要找到 4 個孔，而且不能點錯。', ce: 'Each question has four holes to find, with no wrong taps.',
    w: '看不清楚可以轉動、放大 3D 畫面再點。', we: 'Turn or zoom the 3D view if the holes are hard to hit.',
    pick: true, quiz: 'tap', cam: CAM_QZ },
  { t: '練習 3：線要插哪裡？', te: 'Practice 3: where does the wire go?',
    p: [],
    d: '零件的一支腳已經插在某個孔。杜邦線要插在哪一個孔，才能和那支腳接在一起？四個孔裡只有一個對。', de: 'A part’s leg is already in one hole. Which hole must the jumper go into to reach that leg? Only one of the four is right.',
    wg: 'bbquiz:wire',
    c: '連續答對 5 題。', ce: 'Five right in a row.',
    w: '線不能和零件的腳插同一個孔：一個孔只能插一支腳。要插在「相通的另一個孔」。', we: 'A wire cannot share a hole with the leg: one hole takes one pin. It goes in another hole joined to it.',
    quiz: 'wire', cam: CAM_QZ },
  ] };
const LESSONS_U2 = [LESSON_20, LESSON_21,
{ id: '2-2', t: '三顆 LED 並聯', te: 'Three LEDs in parallel', tag: '例題', pts: '',
  goal: '用 5V 直接點亮三顆 LED，認識麵包板哪些孔相通。', goale: 'Light three LEDs straight from 5V and learn which holes are joined.',
  steps: [
  { t: '插上三顆 LED', te: 'Three LEDs',
    p: [['紅、綠、黃 LED', 'red, green, yellow LEDs', 3]],
    d: '長腳（＋）插 a26、a21、a16；短腳（－）全部插進上方內側那排 － 軌。三顆的 － 就接在一起了。', de: 'Long legs (+) in a26, a21 and a16; all short legs (−) into the inner − rail at the top, which joins them.',
    c: '短腳都在同一排電源軌上。', ce: 'All the short legs share one rail.',
    w: 'LED 有方向，接反不會亮。', we: 'LEDs have a direction; reversed they stay dark.',
    add: ['lr', 'lg', 'ly'], usbOff: true, mk: ['a26', 'a21', 'a16', 'T-26', 'T-21', 'T-16'], lab: { a26: '紅 ＋', a21: '綠 ＋', a16: '黃 ＋' }, cam: [[30, 10, -10], 160, 0, .7] },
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
{ id: '2-3', t: 'LED 閃爍', te: 'Blink', tag: '例題', pts: '',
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
  { t: '上傳 2-3', te: 'Upload 2-3',
    p: [],
    d: 'HIGH 亮、LOW 暗，中間各等 0.1 秒。', de: 'HIGH on, LOW off, 0.1 s each.',
    c: '把兩個 100 拖成 500，閃得比較慢。', ce: 'Drag both 100s to 500 for a slower blink.',
    w: 'delay 太短（例如 10），眼睛看起來會像一直亮著。', we: 'Too short a delay, 10 say, and it looks steadily on.',
    usb: true, code: ['delay\\(100'], cam: [[0, 12, 0], 300, 0, .74], run: true },
  ] },
{ id: '2-4', t: '交錯燈', te: 'Alternating', tag: '類題', pts: '+1',
  goal: '紅綠兩顆輪流亮。', goale: 'Red and green take turns.',
  steps: [
  { t: 'D7 接綠燈', te: 'D7 to the green LED',
    p: [['綠色杜邦線', 'green jumper', 1]],
    d: '綠線從 D7 接到 b21。', de: 'A green wire from D7 to b21.',
    c: 'D8 紅燈、D7 綠燈。', ce: 'D8 red, D7 green.',
    w: '程式要再加一行 pinMode(7, OUTPUT)。', we: 'Add pinMode(7, OUTPUT) to the sketch.',
    add: ['w7'], mk: ['U:D7', 'b21'], lab: { 'U:D7': 'D7', b21: 'b21' }, code: ['pinMode\\(7', 'digitalWrite\\(7'], cam: [[-10, 12, -14], 280, 0, .8] },
  { t: '上傳 2-4', te: 'Upload 2-4',
    p: [],
    d: '紅亮、紅暗、綠亮、綠暗，一直重複。截圖上傳 Classroom。', de: 'Red on, off, green on, off, round again. Screenshot to Classroom.',
    c: '用 1/10 慢動作，看程式和燈一起走。', ce: 'At 1/10, follow the code and the lights together.',
    w: '想讓兩顆同時亮，就把兩個 HIGH 寫在同一段、中間不要 delay。', we: 'For both at once, write the two HIGHs together with no delay between.',
    code: ['digitalWrite\\(7, HIGH'], cam: [[0, 12, 0], 300, 0, .74], run: true },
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

/* ===== 2-5 有源蜂鳴器（一個零件＋一個指令）、3-2 門鈴、3-3 按鈕＋LED ===== */
CODE['2-5'] = `// 有源蜂鳴器：和 LED 用同一個指令
void setup() {
  pinMode(9, OUTPUT);
}

void loop() {
  digitalWrite(9, HIGH);   // 響
  delay(100);
  digitalWrite(9, LOW);    // 停
  delay(900);
}`;
CODE['3-2'] = `// 門鈴：按下按鈕，蜂鳴器響
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(8, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {   // 按下
    digitalWrite(8, HIGH);
  } else {
    digitalWrite(8, LOW);
  }
}`;
CODE['3-3'] = `// 按鈕＋LED：按住亮，放開滅
void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {   // 按下
    digitalWrite(7, HIGH);
  } else {
    digitalWrite(7, LOW);
  }
}`;
VARIANT['3-3t'] = `// 按一下開，再按一下關
int on = 0;                      // 記住現在是開（1）還是關（0）

void setup() {
  pinMode(2, INPUT_PULLUP);
  pinMode(7, OUTPUT);
}

void loop() {
  if (digitalRead(2) == LOW) {   // 按下
    on = 1 - on;                 // 0 變 1，1 變 0
    digitalWrite(7, on);
    delay(300);                  // 等手放開，才不會連續切換
  }
}`;
Object.assign(PARTS, { bz3: { type: 'buzzer', p: 'e15', n: 'f15' }, led3: { type: 'led', a: 'c21', k: 'c20', color: 'red' }, r3: { type: 'res', a: 'e20', b: 'f20', ohm: 220 } });
Object.assign(WIRES, {
  wb8: { from: 'U:D8', to: 'b15', color: 'orange', lift: 14 },
  bzg3: { from: 'j15', to: 'B-15', color: 'blue' },
  w37: { from: 'U:D7', to: 'b21', color: 'purple', lift: 8 },
  lg3: { from: 'j20', to: 'B-20', color: 'blue' },
});
LESSONS_U2.push(
{ id: '2-5', t: '有源蜂鳴器：嗶嗶聲', te: 'The active buzzer', tag: '例題', pts: '',
  goal: '多認識一個輸出零件：有源蜂鳴器。用和 LED 一樣的指令讓它每秒嗶一聲。', goale: 'One more output part: the active buzzer. The very command that lit the LED makes it beep once a second.',
  steps: [
  { t: '插上蜂鳴器', te: 'Plug in the buzzer',
    p: [['有源蜂鳴器', 'active buzzer', 1], ['杜邦線', 'jumpers', 2]],
    d: '蜂鳴器跨在溝槽上：＋ 插 e8、－ 插 f8；橘線 D9 → b8，藍線 j8 → GND。前幾課的 LED 留在板子上沒關係，這一課的程式只用到 D9。', de: 'The buzzer straddles the groove: + in e8, − in f8; orange D9 → b8, blue j8 → GND. The LEDs from earlier lessons can stay; this sketch only uses D9.',
    c: '頂面標 ＋ 的那支腳在 e8，和橘線同一欄。', ce: 'The leg marked + on top is in e8, the orange wire’s column.',
    w: '有源蜂鳴器有方向：＋、－ 接反就不會響。它不需要串電阻。', we: 'An active buzzer has a direction: reversed, it stays silent. It needs no resistor.',
    add: ['bz2', 'w9', 'bzg2'], mk: ['e8', 'f8', 'U:D9'], lab: { e8: '＋', f8: '－', 'U:D9': 'D9' }, usbOff: true, cam: [[10, 12, -6], 300, 0, .76] },
  { t: '和 LED 同一個指令', te: 'The same command as an LED',
    p: [],
    d: '「有源」是指裡面已經有發聲的電路，給 5V 就響。所以程式和 LED 閃爍幾乎一樣：pinMode 設成輸出，digitalWrite HIGH 是響、LOW 是停，delay 決定響多久、停多久。', de: '“Active” means the sound circuit is built in: 5V makes it sound. So the sketch is almost the LED blink: pinMode makes the pin an output, digitalWrite HIGH sounds and LOW stops, and delay sets how long each lasts.',
    c: '說出這支程式和 2-3 LED 閃爍差在哪裡：只有腳位和秒數。', ce: 'Say how this sketch differs from the 2-3 blink: only the pin and the timings.',
    w: '忘了寫 LOW 那一行，蜂鳴器就一直響不停。', we: 'Leave out the LOW line and it never stops.',
    code: ['pinMode\\(9', 'digitalWrite\\(9, HIGH', 'digitalWrite\\(9, LOW'], cam: [[10, 12, -6], 300, 0, .76] },
  { t: '上傳 2-5', te: 'Upload 2-5',
    p: [],
    d: '接上 USB、上傳。每秒嗶一聲：響 0.1 秒、停 0.9 秒。', de: 'Plug in USB and upload. One beep a second: 0.1 s on, 0.9 s off.',
    c: '拖動 100 和 900，改成你想要的節奏。', ce: 'Drag 100 and 900 to a rhythm of your own.',
    w: '兩個 delay 加起來就是一圈的時間。', we: 'The two delays add up to one cycle.',
    usb: true, code: ['delay\\(100', 'delay\\(900'], cam: [[10, 12, -6], 320, 0, .76], run: true },
  ] },
{ id: '2-6', t: '紅綠燈', te: 'Traffic light', tag: '練習', pts: '+2 / +3',
  goal: '三顆 LED 做紅綠燈；+3 再讓 2-5 的蜂鳴器在黃燈時嗶嗶。', goale: 'Three LEDs as a traffic light; for +3 the buzzer from 2-5 beeps on yellow.',
  steps: [
  { t: 'D6 接黃燈', te: 'D6 to the yellow LED',
    p: [['黃色杜邦線', 'yellow jumper', 1]],
    d: '黃線從 D6 接到 b16。', de: 'A yellow wire from D6 to b16.',
    c: '紅 D8、綠 D7、黃 D6。也可以改用 8、9、10，程式跟著改。', ce: 'Red D8, green D7, yellow D6. 8, 9 and 10 work too if the code follows.',
    w: '三顆 LED 共用一顆電阻沒問題，因為紅綠燈一次只亮一顆。', we: 'One shared resistor is fine here: a traffic light has one LED on at a time.',
    add: ['w6'], mk: ['U:D6', 'b16'], lab: { 'U:D6': 'D6', b16: 'b16' }, code: ['pinMode\\(6', 'digitalWrite\\(6'], cam: [[-10, 12, -14], 280, 0, .8] },
  { t: '上傳 2-6：紅綠燈', te: 'Upload 2-6',
    p: [],
    d: '綠 3 秒 → 黃 1 秒 → 紅 3 秒。給老師看 +2。', de: 'Green 3 s → yellow 1 s → red 3 s. Show the teacher for +2.',
    c: '拖動 3000、1000，改成你想要的秒數。', ce: 'Drag 3000 and 1000 to the timings you want.',
    w: '黃燈也可以閃爍：亮 0.25 秒、暗 0.25 秒，重複幾次。', we: 'The yellow can blink too: 0.25 s on, 0.25 s off, a few times.',
    code: ['delay\\(3000', 'delay\\(1000'], cam: [[0, 12, 0], 300, 0, .74], run: true },
  { t: '+3：黃燈時嗶嗶', te: '+3: beep on yellow',
    p: [],
    d: '2-5 接好的蜂鳴器還在板子上（＋ e8、－ f8，橘線 D9 → b8）。程式在黃燈那一秒加上 D9 的 HIGH、LOW：嗶兩聲提醒。', de: 'The buzzer wired in 2-5 is still on the board (+ e8, − f8, orange D9 → b8). The sketch adds HIGH and LOW on D9 during the yellow second: two beeps as a warning.',
    c: '黃燈亮的時候嗶兩聲。', ce: 'Two beeps while yellow is on.',
    w: '有源蜂鳴器一通電就響，所以 HIGH 響、LOW 停。', we: 'An active buzzer sounds on plain power: HIGH sounds, LOW stops.',
    variant: '2-6b', mk: ['e8', 'f8', 'U:D9'], lab: { e8: '＋', f8: '－', 'U:D9': 'D9' }, code: ['digitalWrite\\(9'], cam: [[10, 12, -6], 320, 0, .76], run: true },
  ] },
);
LESSONS_U3.push(
{ id: '3-2', t: '門鈴：按鈕＋蜂鳴器', te: 'Doorbell: button + buzzer', tag: '例題', pts: '',
  goal: '一個輸入加一個輸出：按下按鈕，蜂鳴器就響；放開就停。', goale: 'One input and one output: press the button and the buzzer sounds; release and it stops.',
  steps: [
  { t: '插上蜂鳴器', te: 'Plug in the buzzer',
    p: [['有源蜂鳴器', 'active buzzer', 1]],
    d: '3-1 的按鈕和線都留著。蜂鳴器跨在溝槽上：＋ 插 e15、－ 插 f15。', de: 'Keep the button and wires from 3-1. The buzzer straddles the groove: + in e15, − in f15.',
    c: '頂面標 ＋ 的那支腳在 e15。', ce: 'The leg marked + on top is in e15.',
    w: '＋、－ 接反不會響。', we: 'Reversed, it stays silent.',
    add: ['bz3'], mk: ['e15', 'f15'], lab: { e15: '＋', f15: '－' }, usbOff: true, cam: [[45, 10, 0], 170, -.1, .72] },
  { t: 'D8 接 ＋，－ 接地', te: 'D8 to +, − to ground',
    p: [['橘色杜邦線', 'orange jumper', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: '橘線從 D8 接到 b15（和 ＋ 同一欄）；藍線從 j15 接到 － 軌。－ 軌在 3-1 已經接到 UNO 的 GND。', de: 'An orange wire from D8 to b15, the + leg’s column; a blue wire from j15 to the − rail, which 3-1 already tied to the UNO’s GND.',
    c: '輸入是按鈕（D2），輸出是蜂鳴器（D8）。', ce: 'The input is the button on D2; the output is the buzzer on D8.',
    w: '橘線要插在 a～e 那一半，才和 e15 相通。', we: 'The orange wire belongs in the a–e half, where e15 is.',
    add: ['wb8', 'bzg3'], mk: ['b15', 'j15', 'U:D8'], lab: { b15: 'D8', j15: 'GND', 'U:D8': 'D8' }, code: ['pinMode\\(8'], cam: [[20, 12, 0], 300, 0, .76] },
  { t: '上傳 3-2：門鈴', te: 'Upload 3-2',
    p: [],
    d: 'if 判斷按鈕：讀到 LOW（按下）就讓 D8 HIGH，否則 LOW。按住畫面裡的按鈕聽聽看。', de: 'An if tests the button: reading LOW (pressed) drives D8 HIGH, otherwise LOW. Hold the button in the view and listen.',
    c: '先猜：把 == LOW 改成 == HIGH，會變成什麼？', ce: 'Guess first: what happens with == HIGH instead of == LOW?',
    w: 'INPUT_PULLUP 的按鈕「按下是 LOW」，和直覺相反，這是最常寫錯的地方。', we: 'With INPUT_PULLUP, pressed reads LOW, the opposite of what you expect: the commonest slip.',
    usb: true, code: ['digitalRead\\(2\\) == LOW', 'digitalWrite\\(8, HIGH', 'digitalWrite\\(8, LOW'], cam: [[20, 12, 0], 300, 0, .76], run: true },
  ] });
LESSONS_U3.push(
{ id: '3-3', t: '按鈕＋LED', te: 'Button + LED', tag: '類題', pts: '',
  goal: '把門鈴的蜂鳴器換成 LED：同一個 if，換一個輸出。再進一步，做成「按一下開、再按一下關」。', goale: 'Swap the doorbell’s buzzer for an LED: the same if, another output. Then go further: one press on, the next press off.',
  steps: [
  { t: '插上 LED 和電阻', te: 'Plug in the LED and resistor',
    p: [['紅色 LED', 'red LED', 1], ['220Ω 電阻', 'resistor', 1]],
    d: 'LED 長腳插 c21、短腳插 c20。220Ω 電阻跨過溝槽：e20 到 f20，和短腳同一欄。', de: 'LED long leg in c21, short leg in c20. The 220Ω resistor crosses the groove, e20 to f20, in the short leg’s column.',
    c: '長腳在 21 欄，短腳和電阻在 20 欄。', ce: 'Long leg in column 21; short leg and resistor in column 20.',
    w: 'LED 接反不會亮；少了電阻會燒掉。', we: 'Reversed, the LED stays dark; without the resistor it burns out.',
    add: ['led3', 'r3'], mk: ['c21', 'c20', 'e20', 'f20'], lab: { c21: '長腳', c20: '短腳' }, usbOff: true, cam: [[30, 10, 0], 170, -.1, .72] },
  { t: 'D7 接長腳，電阻接地', te: 'D7 to the long leg, resistor to ground',
    p: [['紫色杜邦線', 'purple jumper', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: '紫線從 D7 接到 b21；藍線從 j20 接到 － 軌。', de: 'A purple wire from D7 to b21; a blue wire from j20 to the − rail.',
    c: '電流的路：D7 → LED → 電阻 → － 軌 → GND。', ce: 'The path: D7 → LED → resistor → − rail → GND.',
    w: '紫線要和長腳同一欄（21）。', we: 'The purple wire shares column 21 with the long leg.',
    add: ['w37', 'lg3'], mk: ['b21', 'j20', 'U:D7'], lab: { b21: 'D7', j20: 'GND', 'U:D7': 'D7' }, code: ['pinMode\\(7'], cam: [[20, 12, 0], 300, 0, .76] },
  { t: '上傳 3-3：按住亮', te: 'Upload 3-3: lit while held',
    p: [],
    d: '和 3-2 門鈴是同一支程式，只把 8 換成 7：按住按鈕 LED 亮，放開就滅。', de: 'The doorbell sketch with 8 changed to 7: the LED is lit while the button is held and goes out on release.',
    c: '說出這支程式和 3-2 只差在哪裡。', ce: 'Say what differs from 3-2.',
    w: '如果按住反而滅、放開才亮，是 == LOW 寫成 == HIGH 了。', we: 'Lit when released and dark when held means == HIGH where == LOW belongs.',
    usb: true, code: ['digitalRead\\(2\\) == LOW', 'digitalWrite\\(7, HIGH', 'digitalWrite\\(7, LOW'], cam: [[20, 12, 0], 300, 0, .76], run: true },
  { t: '按一下開，再按一下關', te: 'Press for on, press again for off',
    p: [],
    d: '接線不變，只改程式。用一個變數 on 記住現在是開還是關：每按一次，on 就在 0 和 1 之間換（on = 1 - on），再把它寫到 D7。delay(300) 是等手放開。', de: 'Same wiring, new code. A variable, on, remembers the state: each press flips it between 0 and 1 (on = 1 - on) and writes it to D7. delay(300) waits for the finger to lift.',
    c: '按一下亮，放開還是亮；再按一下才滅。', ce: 'One press lights it and it stays lit; the next press puts it out.',
    w: '按住不放，LED 會每 0.3 秒自己切換一次，因為每一圈都讀到「按下」。', we: 'Hold the button and the LED flips every 0.3 s, since every loop still reads pressed.',
    variant: '3-3t', code: ['int on', 'on = 1 - on', 'digitalWrite\\(7, on'], cam: [[20, 12, 0], 300, 0, .76], run: true },
  ] });
UNITS.forEach(u => { u.soon = false; });
