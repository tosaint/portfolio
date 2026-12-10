/* ================= U8 循線感測器＋兩顆馬達：往小車 =================
   銜接 Work 017 循線避障車：一顆循線紅外線（DO、AO）和 L298N 的兩個通道。
   兩個跳帽都留著（全速），只用 IN1～IN4 控制：左輪 OUT1／OUT2（D6、D5），右輪 OUT3／OUT4（D4、D3）。 */
Object.assign(PARTS, {
  ir: { type: 'ir', x: 44, z: 92, rot: 0, card: true, name: ['循線紅外線感測器', 'IR line sensor'] },
  mot2: { type: 'mot', x: 176, z: -150, rot: 0, name: ['TT 減速馬達＋輪子（右）', 'TT gear motor, right'] },
});
Object.assign(WIRES, {
  irv: { from: 'B+20', to: 'P:ir.VCC', color: 'red' },
  irg: { from: 'B-21', to: 'P:ir.GND', color: 'blue' },
  ird: { from: 'U:D2', to: 'P:ir.DO', color: 'green', lift: 10 },
  ira: { from: 'U:A0', to: 'P:ir.AO', color: 'yellow', lift: 4 },
  ma2: { from: 'P:mot2.A', to: 'P:drv.OUT3', color: 'red', bare: true },
  mb2: { from: 'P:mot2.B', to: 'P:drv.OUT4', color: 'black', bare: true },
  in3w: { from: 'U:D4', to: 'P:drv.IN3', color: 'purple', lift: 14 },
  in4w: { from: 'U:D3', to: 'P:drv.IN4', color: 'brown', lift: 20 },
});
CODE['8-1'] = `// 循線感測器：黑還是白（數位 DO）
void setup() {
  pinMode(2, INPUT);
  Serial.begin(9600);
}

void loop() {
  Serial.println(digitalRead(2));   // 白地 0，黑線 1
  delay(200);
}`;
CODE['8-2'] = `// 循線感測器：反射了多少（類比 AO）
void setup() {
  Serial.begin(9600);
}

void loop() {
  int v = analogRead(A0);           // 白地數字小，黑線數字大
  Serial.println(v);
  delay(200);
}`;
const U8_MOTORS = `void left(int on) {      // 左輪：1 轉、0 停
  digitalWrite(6, LOW);
  digitalWrite(5, on);
}

void right(int on) {     // 右輪：1 轉、0 停
  digitalWrite(4, LOW);
  digitalWrite(3, on);
}
`;
CODE['8-3'] = `// 兩顆馬達：前進、左轉、右轉、停
// 左輪 IN1 D6、IN2 D5；右輪 IN3 D4、IN4 D3
void setup() {
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(4, OUTPUT);
  pinMode(3, OUTPUT);
}

${U8_MOTORS}
void loop() {
  left(1);
  right(1);              // 兩輪都轉：前進
  delay(2000);
  left(0);
  right(1);              // 左輪停、右輪轉：左轉
  delay(1000);
  left(1);
  right(0);              // 右轉
  delay(1000);
  left(0);
  right(0);              // 停
  delay(2000);
}`;
CODE['8-4'] = `// 看到黑線就轉：一顆循線感測器＋兩顆馬達
void setup() {
  pinMode(2, INPUT);
  pinMode(6, OUTPUT);
  pinMode(5, OUTPUT);
  pinMode(4, OUTPUT);
  pinMode(3, OUTPUT);
}

${U8_MOTORS}
void loop() {
  if (digitalRead(2) == HIGH) {   // 黑線
    left(0);
    right(1);                     // 左轉，把車頭帶回白地
  } else {                        // 白地
    left(1);
    right(1);                     // 前進
  }
}`;
const CAM_IR = [[48, 8, 88], 170, -.35, .7], CAM_U8 = [[70, 14, -40], 640, .05, .8];
const LESSONS_U8 = [
{ id: '8-1', t: '循線感測器：黑還是白', te: 'Line sensor: black or white', tag: '例題', pts: '',
  goal: '認識循線紅外線感測器，用 DO 腳讀出底下是白地還是黑線。', goale: 'Meet the infrared line sensor and read from its DO pin whether white floor or black line is beneath it.',
  steps: [
  { intro: true, t: '循線感測器是什麼', te: 'What a line sensor is',
    p: [['循線紅外線感測器 TCRT5000', 'IR line sensor', 1]],
    d: '板子底下有一對小燈：一顆發出紅外線（眼睛看不到），一顆接收反射回來的光。白色地面把光反射回來，黑線把光吸掉，接收到的量不同，它就知道底下是白還是黑。畫面裡感測器下面有一張白卡，上面貼了一條黑膠帶。', de: 'Under the board sit two small lamps: one sends out infrared, which you cannot see, and the other receives what bounces back. White floor reflects it and a black line absorbs it, so the amount received tells the two apart. In the view a white card with a strip of black tape lies beneath the sensor.',
    c: '找到板子底下那一對朝下的燈，和上面的藍色旋鈕。', ce: 'Find the pair of lamps looking down under the board, and the blue trimmer on top.',
    w: '感測器要離地面很近（大約 1 cm 以內）才準。太高的話，白地也會被當成黑的。', we: 'It must sit close to the floor, within about 1 cm. Too high, and even white reads as black.',
    add: ['ir'], cam: CAM_IR },
  { intro: true, t: '四支腳：VCC、GND、DO、AO', te: 'Four pins: VCC, GND, DO, AO',
    p: [],
    d: 'VCC 和 GND 是電源。DO（數位輸出）只說兩種：白地是 LOW（0），黑線是 HIGH（1），分界用藍色旋鈕調。AO（類比輸出）給 0～1023 的數字：反射越少數字越大，可以知道「有多黑」。這一課先用 DO。', de: 'VCC and GND are power. DO, the digital output, says one of two things: LOW (0) over white, HIGH (1) over black, with the blue trimmer setting the boundary. AO, the analog output, gives a number from 0 to 1023 that grows as less light returns, telling how black it is. This lesson uses DO.',
    tb: { h: ['腳 pin', '接到 goes to', '程式 code'], r: [['VCC', '5V（＋ 軌）', '—'], ['GND', 'GND（－ 軌）', '—'], ['DO', 'D2', 'digitalRead(2)'], ['AO', 'A0（8-2）', 'analogRead(A0)']] },
    c: '說出哪一支腳只有兩種答案、哪一支腳有很多種。', ce: 'Say which pin has two answers and which has many.',
    w: '不同廠牌的模組，DO 的高低可能相反。換模組時先把讀值印出來看。', we: 'Some makes of module invert DO. With a new module, print the reading first.',
    cam: CAM_IR },
  { t: '電源：5V 和 GND', te: 'Power: 5V and GND',
    p: [['紅色杜邦線', 'red jumpers', 2], ['藍色杜邦線', 'blue jumpers', 2]],
    d: 'UNO 的 5V 接 ＋ 軌、GND 接 － 軌。感測器的 VCC 接 ＋ 軌，GND 接 － 軌。', de: 'The UNO’s 5V to the + rail and GND to the − rail. The sensor’s VCC to the + rail and its GND to the − rail.',
    c: '紅線都在 ＋ 軌，藍線都在 － 軌。', ce: 'Red wires on the + rail, blue on the − rail.',
    w: 'VCC、GND 接反，模組會發燙。先確認板子上的字。', we: 'Swap VCC and GND and the module heats up. Read the printing on the board first.',
    add: ['p5v', 'pg', 'irv', 'irg'], mk: ['U:5V', 'U:GND.2', 'B+20', 'B-21'], lab: { 'U:5V': '5V', 'U:GND.2': 'GND', 'B+20': 'VCC', 'B-21': 'GND' }, cam: [[30, 12, 40], 360, 0, .78] },
  { t: 'DO 接 D2', te: 'DO to D2',
    p: [['綠色杜邦線', 'green jumper', 1]],
    d: '綠線從感測器的 DO 接到 D2。', de: 'A green wire from the sensor’s DO to D2.',
    c: 'DO 是感測器「說話」的腳，所以對 Arduino 來說是輸入。', ce: 'DO is where the sensor speaks, so for the Arduino it is an input.',
    w: '接到 AO 那支腳的話，數位讀值會亂跳。', we: 'On the AO pin instead, the digital reading jumps about.',
    add: ['ird'], mk: ['U:D2'], lab: { 'U:D2': 'D2' }, code: ['pinMode\\(2', 'digitalRead\\(2'], cam: [[20, 14, 40], 400, 0, .78] },
  { t: '上傳 8-1', te: 'Upload 8-1',
    p: [],
    d: '接上 USB、上傳，打開序列埠監控視窗。拖動「地面」的滑桿，把黑線移到感測器底下：讀值從 0 變成 1。', de: 'Plug in USB, upload and open the Serial Monitor. Drag the Floor slider to bring the black line under the sensor: the reading goes from 0 to 1.',
    c: '白地印 0，黑線印 1。', ce: 'White prints 0 and black prints 1.',
    w: '滑桿停在黑線邊緣時，讀值會在某一點突然從 0 跳到 1，沒有中間值：這就是「數位」。', we: 'At the edge of the line the reading jumps from 0 to 1 at one point, with nothing in between: that is what digital means.',
    usb: true, code: ['Serial.println\\(digitalRead'], cam: [[30, 14, 50], 420, 0, .78], run: true },
  ] },
{ id: '8-2', t: '循線感測器：有多黑', te: 'Line sensor: how black', tag: '例題', pts: '',
  goal: '改用 AO 腳讀 0～1023 的類比值，找出白地和黑線的分界。', goale: 'Read the analog value, 0 to 1023, from AO and find the boundary between white and black.',
  steps: [
  { t: 'AO 接 A0', te: 'AO to A0',
    p: [['黃色杜邦線', 'yellow jumper', 1]],
    d: '黃線從感測器的 AO 接到 A0。DO 的綠線留著。', de: 'A yellow wire from the sensor’s AO to A0. The green DO wire stays.',
    c: '類比訊號要接 A0～A5，不能接 D 開頭的腳。', ce: 'Analog signals go to A0–A5, not to the D pins.',
    w: 'A0 沒接東西時，讀值會亂飄。', we: 'With nothing on A0 the reading drifts.',
    add: ['ira'], mk: ['U:A0'], lab: { 'U:A0': 'A0' }, code: ['analogRead\\(A0'], usbOff: true, cam: [[20, 14, 40], 400, 0, .78] },
  { t: '上傳 8-2', te: 'Upload 8-2',
    p: [],
    d: '上傳，打開序列埠監控視窗。慢慢拖「地面」的滑桿：數字從 90 左右慢慢升到 930 左右。白地反射多，數字小；黑線反射少，數字大。', de: 'Upload and open the Serial Monitor. Drag the Floor slider slowly: the number climbs from about 90 to about 930. White reflects a lot and reads low; black reflects little and reads high.',
    c: '記下白地和黑線的數字，取中間當分界（大約 500）。', ce: 'Note the white and the black readings and take the middle as the boundary, about 500.',
    w: '實際的數字會隨地面材質和感測器高度改變，每次都要重新量。', we: 'Real numbers change with the floor and the sensor’s height, so measure them each time.',
    usb: true, code: ['analogRead\\(A0', 'Serial.println\\(v'], cam: [[30, 14, 50], 420, 0, .78], run: true },
  ] },
{ id: '8-3', t: '兩顆馬達：前進與轉彎', te: 'Two motors: forward and turning', tag: '例題', pts: '',
  goal: 'L298N 有兩個通道，各控制一顆馬達。兩輪都轉是前進，只轉一邊就是轉彎。', goale: 'The L298N has two channels, one per motor. Both wheels turning is forward; one alone is a turn.',
  steps: [
  { t: '放好 L298N 和兩顆馬達', te: 'Place the L298N and two motors',
    p: [['L298N 馬達驅動板', 'motor driver', 1], ['TT 減速馬達＋輪子', 'TT gear motors', 2]],
    d: '6-1 只用了 L298N 的一半（OUT1、OUT2）。另一半 OUT3、OUT4 接第二顆馬達，由 IN3、IN4 控制。靠近的那顆當左輪，遠的那顆當右輪。', de: 'Lesson 6-1 used half of the L298N, OUT1 and OUT2. The other half, OUT3 and OUT4, takes a second motor, driven by IN3 and IN4. The nearer motor is the left wheel and the farther one the right.',
    c: '兩顆馬達都架高，輪子可以空轉。', ce: 'Both motors are raised so their wheels spin freely.',
    w: '這一課兩個跳帽（ENA、ENB）都留著：兩顆馬達都是全速，只用 IN1～IN4 決定轉或停。', we: 'Both jumpers, ENA and ENB, stay on in this lesson: each motor runs at full speed and IN1–IN4 only decide run or stop.',
    add: ['drv', 'mot', 'mot2'], usbOff: true, cam: [[150, 20, -80], 330, -.45, .8] },
  { t: '馬達線接 OUT1～OUT4', te: 'Motor leads to OUT1–OUT4',
    p: [],
    d: '左輪的兩條線接 OUT1、OUT2；右輪的兩條線接 OUT3、OUT4。', de: 'The left wheel’s leads to OUT1 and OUT2; the right wheel’s to OUT3 and OUT4.',
    c: '每顆馬達的兩條線在同一側的端子台。', ce: 'Each motor’s two leads share one terminal block.',
    w: '哪顆馬達轉反了，就對調它自己那兩條線。', we: 'If a motor runs backwards, swap its own two leads.',
    add: ['ma', 'mb', 'ma2', 'mb2'], cam: [[150, 20, -70], 280, -.4, .78] },
  { t: '電池和共地', te: 'Battery and shared ground',
    p: [['18650 電池盒', 'battery holder', 1], ['藍色杜邦線', 'blue jumper', 1]],
    d: '電池紅線接 +12V、黑線接 GND；再從 L298N 的 GND 拉一條藍線到 － 軌，和 Arduino 共地。', de: 'Battery red to +12V and black to GND; then a blue wire from the L298N’s GND to the − rail, sharing ground with the Arduino.',
    c: 'GND 端子裡有兩條線：電池黑線和共地的藍線。', ce: 'The GND terminal holds two wires: the battery’s black and the blue ground link.',
    w: '沒有共地，IN1～IN4 的訊號 L298N 看不懂，馬達不會動。', we: 'Without the shared ground the L298N cannot read IN1–IN4 and nothing moves.',
    add: ['bat', 'bp', 'bn', 'cg'], mk: ['B-3'], lab: { 'B-3': '－ 軌' }, cam: [[110, 14, 20], 280, -.25, .78] },
  { t: 'IN1～IN4 接 D6、D5、D4、D3', te: 'IN1–IN4 to D6, D5, D4, D3',
    p: [['杜邦線（公對母）', 'male–female jumpers', 4]],
    d: '左輪：IN1 → D6、IN2 → D5（和 6-1 一樣）。右輪：IN3 → D4、IN4 → D3。', de: 'Left wheel: IN1 → D6 and IN2 → D5, as in 6-1. Right wheel: IN3 → D4 and IN4 → D3.',
    tb: { h: ['輪 wheel', 'L298N', 'Arduino', '轉 run', '停 stop'], r: [['左 left', 'IN1、IN2', 'D6、D5', 'LOW、HIGH', 'LOW、LOW'], ['右 right', 'IN3、IN4', 'D4、D3', 'LOW、HIGH', 'LOW、LOW']] },
    c: '四條線照順序排：D6、D5、D4、D3 對 IN1、IN2、IN3、IN4。', ce: 'Four wires in order: D6, D5, D4, D3 to IN1, IN2, IN3, IN4.',
    w: 'IN 線插錯位置，會變成一顆馬達不動或轉反。', we: 'A misplaced IN wire leaves one motor still or running backwards.',
    add: ['in1', 'in2', 'in3w', 'in4w'], mk: ['U:D6', 'U:D5', 'U:D4', 'U:D3'], lab: { 'U:D6': 'D6 · IN1', 'U:D5': 'D5 · IN2', 'U:D4': 'D4 · IN3', 'U:D3': 'D3 · IN4' }, code: ['pinMode\\(6', 'pinMode\\(5', 'pinMode\\(4', 'pinMode\\(3'], cam: [[40, 16, -10], 380, 0, .8] },
  { t: '上傳 8-3', te: 'Upload 8-3',
    p: [],
    d: '程式把「左輪轉或停」「右輪轉或停」各寫成一個函式：left(1) 是左輪轉，left(0) 是左輪停。前進 2 秒、左轉 1 秒、右轉 1 秒、停 2 秒，一直重複。', de: 'The sketch wraps each wheel in a function: left(1) runs the left wheel and left(0) stops it. Forward 2 s, left turn 1 s, right turn 1 s, stop 2 s, over and over.',
    c: '左轉的時候，是哪一輪停下來？', ce: 'In a left turn, which wheel stops?',
    w: '左轉是「左輪停、右輪轉」，車子繞著左輪轉過去。很容易想反。', we: 'A left turn stops the left wheel and runs the right, so the car pivots about its left wheel. It is easy to get backwards.',
    usb: true, code: ['left\\(1\\)', 'right\\(1\\)', 'left\\(0\\)', 'right\\(0\\)'], cam: CAM_U8, run: true },
  ] },
{ id: '8-4', t: '看到黑線就轉', te: 'Turn at the black line', tag: '類題', pts: '',
  goal: '把 8-1 和 8-3 接起來：白地前進，看到黑線就左轉。這就是循線車最小的樣子。', goale: 'Join 8-1 and 8-3: forward over white, a left turn at the black line. This is the smallest form of a line follower.',
  steps: [
  { t: '輸入、處理、輸出', te: 'Input, process, output',
    p: [],
    d: '接線不用改。輸入是循線感測器（D2），輸出是兩顆馬達（D6、D5、D4、D3）。中間用一個 if：讀到 HIGH（黑線）就左轉，否則前進。', de: 'No wiring changes. The input is the line sensor on D2 and the outputs are the two motors on D6, D5, D4 and D3. An if in the middle: HIGH, the black line, turns left; otherwise forward.',
    c: '說出這支程式的輸入、處理、輸出各是什麼。', ce: 'Name this sketch’s input, process and output.',
    w: 'left 和 right 兩個函式是從 8-3 原封不動搬過來的。', we: 'The functions left and right come straight from 8-3.',
    code: ['digitalRead\\(2\\) == HIGH', 'left\\(0\\)', 'left\\(1\\)'], usbOff: true, cam: CAM_U8 },
  { t: '上傳 8-4', te: 'Upload 8-4',
    p: [],
    d: '上傳後，兩輪都轉（前進）。把「地面」滑桿拖到黑線：左輪停下來，只剩右輪轉（左轉）。拖回白地又恢復前進。', de: 'After the upload both wheels turn: forward. Drag the Floor slider to the black line and the left wheel stops, leaving the right turning: a left turn. Back over white, it goes forward again.',
    c: '黑線時左輪停、右輪轉；白地時兩輪都轉。', ce: 'Over black the left wheel stops and the right turns; over white both turn.',
    w: '真的小車會用兩顆以上的感測器，才知道線在左邊還是右邊。', we: 'A real car uses two or more sensors to tell whether the line lies to its left or its right.',
    usb: true, link: ['../uno-rover/', 'Work 017 Arduino 循線避障車', 'the Line and Obstacle Rover'],
    code: ['digitalRead\\(2\\) == HIGH', 'right\\(1\\)'], cam: CAM_U8, run: true },
  ] },
];
UNIT_LESSONS.U8 = LESSONS_U8;
UNITS.push({ id: 'U8', t: '循線感測器＋兩顆馬達', te: 'Line sensor + two motors', soon: false });
Object.assign(IPO, {
  '8-1': { i: ['循線感測器 DO（D2）：`digitalRead(2)`', 'Line sensor DO on D2: `digitalRead(2)`'], p: ['不判斷，直接印出讀值', 'No decision: print the reading'], o: ['序列埠：0 或 1', 'Serial: 0 or 1'] },
  '8-2': { i: ['循線感測器 AO（A0）：`analogRead(A0)`', 'Line sensor AO on A0: `analogRead(A0)`'], p: ['不判斷，直接印出讀值', 'No decision: print the reading'], o: ['序列埠：90～930', 'Serial: about 90 to 930'] },
  '8-3': { i: NONE, p: ['前進 → 左轉 → 右轉 → 停', 'Forward → left → right → stop'], o: ['兩顆馬達（D6、D5、D4、D3）', 'Two motors on D6, D5, D4, D3'] },
  '8-4': { i: ['循線感測器 DO（D2）', 'Line sensor DO on D2'], p: ['`if`：黑線左轉，白地前進', '`if`: left at black, forward over white'], o: ['兩顆馬達', 'Two motors'] },
});
Object.assign(PREDICT, {
  '8-1': { q: ['黑線移到感測器底下，序列埠印出什麼？', 'With the black line under the sensor, what prints?'],
    o: [['0', '0'], ['1', '1']], a: 1,
    act: ['拖「地面」滑桿，看數字什麼時候變。', 'Drag the Floor slider and watch for the change.'],
    why: ['黑線把紅外線吸掉，接收的那顆燈幾乎收不到光，DO 輸出 HIGH（1）。', 'The black line absorbs the infrared, the receiver sees almost nothing, and DO goes HIGH: 1.'] },
  '8-2': { q: ['白地和黑線，哪一個的類比讀值比較大？', 'Which reads higher on AO, white or black?'],
    o: [['白地', 'White'], ['黑線', 'Black']], a: 1,
    act: ['慢慢拖「地面」滑桿。', 'Drag the Floor slider slowly.'],
    why: ['反射回來的光越少，AO 的電壓越高，數字越大：白地約 90，黑線約 930。', 'The less light returns, the higher AO’s voltage and the number: about 90 over white, about 930 over black.'] },
  '8-3': { q: ['左轉的時候，哪一輪在轉？', 'In a left turn, which wheel is turning?'],
    o: [['左輪', 'The left'], ['右輪', 'The right'], ['兩輪都轉', 'Both']], a: 1,
    act: ['看畫面左上角兩顆馬達的狀態。', 'Watch the two motors’ status at the top left of the view.'],
    why: ['左輪停住當圓心，右輪繼續往前推，車頭就往左偏。', 'The left wheel stands still as a pivot while the right keeps pushing, swinging the nose left.'] },
  '8-4': { q: ['感測器在白地上，兩顆馬達會？', 'With the sensor over white, the two motors…'],
    o: [['都轉', 'Both turn'], ['都停', 'Both stop'], ['只有右輪轉', 'Only the right turns']], a: 0,
    act: ['先看白地，再把滑桿拖到黑線。', 'Look over white first, then drag to the line.'],
    why: ['白地時 D2 讀到 LOW，不等於 HIGH，走 else：left(1)、right(1)，前進。', 'Over white D2 reads LOW, not HIGH, so the else runs: left(1), right(1), forward.'] },
});
