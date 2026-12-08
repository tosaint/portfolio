/* ================= 除錯關卡 Debug challenges =================
   每一題是一組「壞掉」的接線或程式。學生先觀察，再選出哪裡出問題；答對後可以按「修好」看正常的樣子。
   rig 壞掉時的零件與線、code 壞掉時的程式；fix.rig / fix.code 是修好的版本（沒寫就和壞掉時一樣）。
   goal 應該要怎樣、now 現在怎樣、o 選項、a 正確選項、hints 三層提示（哪一類 → 看哪裡 → 指出位置）、why 原因。 */
Object.assign(PARTS, {
  lrRev: { type: 'led', a: 'T-26', k: 'a26', color: 'red' },                 // 長短腳插反
});
Object.assign(WIRES, {
  sigX: { from: 'U:D4', to: 'P:sv.SIG', color: 'orange', lift: 12 },         // 伺服訊號線插錯腳位
  trigX: { from: 'U:D9', to: 'd14', color: 'green', lift: 4 },               // Trig、Echo 對調
  echoX: { from: 'U:D10', to: 'd15', color: 'yellow', lift: 10 },
  wa1X: { from: 'U:A2', to: 'j19', color: 'yellow', lift: 4 },               // 旋鈕訊號線插到 A2
});
const swap = (rig, from, to) => rig.map(x => x === from ? to : x);
const BLINK = pin => `void setup() {
  pinMode(${pin}, OUTPUT);
}

void loop() {
  digitalWrite(${pin}, HIGH);   // LED 亮
  delay(500);
  digitalWrite(${pin}, LOW);    // LED 暗
  delay(500);
}`;
const COUNT_BAD = `void setup() {
  Serial.begin(9600);
}

void loop() {
  int count = 0;          // 用來計數
  count = count + 1;

  Serial.print("第 ");
  Serial.print(count);
  Serial.println(" 次");
  delay(1000);
}`;
const BTN_READ = mode => `void setup() {
  pinMode(2, ${mode});
  Serial.begin(9600);
}

void loop() {
  Serial.println(digitalRead(2));
  delay(100);
}`;
const BTN_LED = lv => `void setup() {
  pinMode(2, INPUT_PULLUP);    // 按鈕 上拉電阻
  pinMode(7, OUTPUT);          // LED
}

void loop() {
  if (digitalRead(2) == ${lv}) digitalWrite(7, HIGH);   // 按下：亮
  else digitalWrite(7, LOW);                            // 放開：暗
  delay(20);
}`;
const RIG_LED = ['lr', 'r2', 'wg20', 'w8'];     // U2 的紅燈：D8 → a26 → LED → － 軌 → 220Ω → GND
const RIG_US = ['us', 'vcc', 'gnd', 'trig', 'echo', 'p5v', 'pg'];
const RIG_USBZ = RIG_US.concat(RIG.BZ);

const DEBUGS = {
U1: [
{ id: 'D1-1', t: '計數器一直是 1', te: 'The counter is stuck at 1', parts: ['UNO'], rig: [], code: COUNT_BAD,
  fix: { code: COUNT_BAD.replace('  int count = 0;          // 用來計數\n', '').replace('void setup() {', 'int count = 0;          // 用來計數：放在最上面，只設定一次\n\nvoid setup() {') },
  goal: ['每秒印一行，數字 1、2、3… 一直往上加。', 'One line a second, counting 1, 2, 3 and on.'],
  now: ['每一行都是「第 1 次」。', 'Every line says 1.'],
  o: [['count 宣告在 loop 裡，每一圈都重新變回 0', 'count is declared inside loop, so every pass resets it to 0'], ['delay(1000) 太長，來不及加', 'delay(1000) is too long to count'], ['少了 Serial.begin', 'Serial.begin is missing']], a: 0,
  hints: [['這一題沒有接線，問題在程式。', 'No wiring here: the fault is in the sketch.'], ['看 count 這個變數是在哪裡「出生」的。用「逐行」看它的值怎麼變。', 'Look at where count is created. Step through and watch its value.'], ['loop 的第一行 int count = 0; 每一圈都會再執行一次。', 'The first line of loop, int count = 0;, runs again on every pass.']],
  why: ['寫在 loop 裡的變數，每一圈都重新建立、重新變成 0，加 1 之後永遠是 1。要記住上一圈的值，變數得宣告在 setup 和 loop 的外面。', 'A variable declared inside loop is made afresh, at 0, on every pass, so adding 1 always gives 1. To remember the last pass it must be declared outside setup and loop.'] },
],
U2: [
{ id: 'D2-1', t: 'LED 不亮（一）', te: 'The LED stays dark (1)', parts: ['LED', '220Ω 電阻'], rig: swap(RIG_LED, 'lr', 'lrRev'), code: BLINK(8), cam: [[18, 10, -12], 200, 0, .74],
  fix: { rig: RIG_LED },
  goal: ['LED 每 0.5 秒亮、暗一次。', 'The LED goes on and off every 0.5 s.'],
  now: ['程式在跑，D8 也有 HIGH、LOW，但 LED 完全不亮。', 'The sketch runs and D8 goes HIGH and LOW, but the LED never lights.'],
  o: [['LED 的長腳、短腳插反了', 'The LED’s long and short legs are swapped'], ['程式的腳位寫錯', 'The sketch uses the wrong pin'], ['delay 太短，眼睛看不出來', 'The delay is too short to see']], a: 0,
  hints: [['程式沒有問題，問題在硬體。', 'The sketch is fine: this is hardware.'], ['看「腳位」：D8 有在 HIGH、LOW 之間切換嗎？有的話，電有送出去，往 LED 那邊查。', 'Check Pins: does D8 switch between HIGH and LOW? If so the signal leaves the board, so look toward the LED.'], ['LED 底座邊緣削平的那一側是短腳（－）。短腳應該在上方的 － 軌，長腳在 a26（D8 紅線那一欄）。現在兩支腳對調了。', 'The flat on the LED’s rim marks the short leg (−). That leg belongs in the − rail and the long one in a26, the red D8 wire’s column. They are swapped.']],
  why: ['LED 是二極體，電流只能從長腳（＋）流向短腳（－）。插反了，電流過不去，不會亮也不會壞。', 'An LED is a diode: current flows only from the long leg (+) to the short one (−). Reversed, nothing flows. It stays dark, unharmed.'] },
{ id: 'D2-2', t: 'LED 不亮（二）', te: 'The LED stays dark (2)', parts: ['LED', '220Ω 電阻'], rig: RIG_LED, code: BLINK(7), cam: [[18, 10, -12], 200, 0, .74],
  fix: { code: BLINK(8) },
  goal: ['LED 每 0.5 秒亮、暗一次。', 'The LED goes on and off every 0.5 s.'],
  now: ['程式在跑，LED 完全不亮。和上一題看起來一樣，原因不同。', 'The sketch runs and the LED never lights. It looks like the last one; the cause differs.'],
  o: [['LED 的長腳、短腳插反了', 'The LED’s legs are swapped'], ['程式寫的是 7 號腳位，線接在 D8', 'The sketch drives pin 7 but the wire is on D8'], ['電阻沒有接地', 'The resistor is not grounded']], a: 1,
  hints: [['這一次接線是對的，問題在程式。', 'The wiring is right this time: look at the sketch.'], ['看「腳位」：接著紅線的 D8 是 OUT，還是「浮接」？', 'Check Pins: is D8, where the red wire is, an OUT or floating?'], ['紅線插在 D8，程式的 pinMode 和 digitalWrite 寫的是 7。', 'The red wire is on D8; pinMode and digitalWrite say 7.']],
  why: ['程式裡的腳位號碼要和線實際插的位置一致。D7 確實在 HIGH、LOW，只是那裡沒有接東西。', 'The pin number in the sketch must match where the wire really is. D7 does switch, with nothing connected to it.'] },
],
U3: [
{ id: 'D3-1', t: '沒按，數字卻亂跳', te: 'Untouched, the reading jumps', parts: ['按鈕'], rig: RIG.U3, code: BTN_READ('INPUT'), cam: [[40, 12, 0], 300, 0, .76],
  fix: { code: BTN_READ('INPUT_PULLUP') },
  goal: ['沒按印 1，按住印 0。', '1 when released, 0 while held.'],
  now: ['沒按的時候，0 和 1 亂跳；按住才穩定是 0。', 'Released, it flips between 0 and 1. Held, it is a steady 0.'],
  o: [['按鈕壞了', 'The button is broken'], ['pinMode 寫成 INPUT，沒有上拉，腳位浮接', 'pinMode says INPUT: no pull-up, so the pin floats'], ['鮑率不是 9600', 'The baud rate is not 9600']], a: 1,
  hints: [['按住的時候是對的，所以按鈕和線沒問題。看程式。', 'Held, it reads right, so the button and wires are fine. Look at the sketch.'], ['沒按的時候，D2 接到哪裡？什麼都沒接的腳位會讀到什麼？', 'Released, what is D2 connected to? What does an unconnected pin read?'], ['setup 裡的 pinMode(2, INPUT) 少了 _PULLUP。', 'pinMode(2, INPUT) in setup is missing _PULLUP.']],
  why: ['沒按時 D2 什麼都沒接（浮接），像天線一樣收到雜訊，讀值就亂跳。INPUT_PULLUP 用內建電阻把它拉到 HIGH，沒按就穩定是 1。', 'Released, D2 is connected to nothing and picks up noise like an aerial. INPUT_PULLUP ties it HIGH through a built-in resistor: a steady 1.'] },
{ id: 'D3-2', t: '沒按反而亮', te: 'Lit when not pressed', parts: ['按鈕', 'LED'], rig: RIG.U3, code: BTN_LED('HIGH'), cam: [[40, 12, 0], 300, 0, .76],
  fix: { code: BTN_LED('LOW') },
  goal: ['按住按鈕 LED 才亮，放開就暗。', 'The LED lights only while the button is held.'],
  now: ['沒按的時候 LED 亮著，按下去反而暗。', 'The LED is on when released and goes off when pressed.'],
  o: [['條件寫成 == HIGH；上拉接法按下去是 LOW', 'The test is == HIGH, but with a pull-up a press reads LOW'], ['LED 插反了', 'The LED is reversed'], ['按鈕沒有接地', 'The button is not grounded']], a: 0,
  hints: [['LED 會亮也會暗，按鈕也有反應：硬體是好的。看程式。', 'The LED lights and the button responds: the hardware works. Look at the sketch.'], ['用 INPUT_PULLUP 時，按下去讀到的是 HIGH 還是 LOW？', 'With INPUT_PULLUP, does a press read HIGH or LOW?'], ['if (digitalRead(2) == HIGH) 應該是 == LOW。', 'if (digitalRead(2) == HIGH) should be == LOW.']],
  why: ['上拉接法是「沒按 HIGH、按下 LOW」，和直覺相反。條件寫 == HIGH，就變成沒按才亮。', 'A pull-up reads HIGH when released and LOW when pressed, against intuition. Testing == HIGH lights it when released.'] },
],
U4: [
{ id: 'D4-1', t: '伺服不動', te: 'The servo will not move', parts: ['SG90 伺服馬達'], rig: swap(['p5v', 'pg'].concat(RIG.SV), 'sig', 'sigX'), code: CODE['4-1'], cam: [[50, 14, -10], 440, 0, .78],
  fix: { rig: ['p5v', 'pg'].concat(RIG.SV) },
  goal: ['伺服每秒換一個角度：0°、90°、180°。', 'The servo steps through 0°, 90° and 180°, one a second.'],
  now: ['程式在跑，伺服一動也不動。', 'The sketch runs and the servo does not stir.'],
  o: [['伺服的紅線沒有接 5V', 'The servo’s red wire is not on 5V'], ['delay(1000) 太短，來不及轉', 'delay(1000) is too short to turn'], ['橘色訊號線插在 D4，程式是 attach(3)', 'The orange signal wire is on D4; the sketch says attach(3)']], a: 2,
  hints: [['程式和例題 4-1 一模一樣，問題在接線。', 'The sketch is lesson 4-1 exactly: look at the wiring.'], ['伺服有三條線：電源、接地、訊號。一條一條追到另一頭。', 'A servo has three wires: power, ground and signal. Trace each to its other end.'], ['把畫面轉到 UNO 上方，看橘線插在哪一個腳位。', 'Turn the view over the UNO and see which pin the orange wire is in.']],
  why: ['訊號從 D3 送出去，但橘線插在隔壁的 D4，伺服收不到任何指令。差一個孔就完全沒反應。', 'The signal leaves D3, but the orange wire is next door in D4, so the servo hears nothing. One hole out and nothing happens.'] },
],
U5: [
{ id: 'D5-1', t: '距離一直是 0', te: 'The distance is always 0', parts: ['HC-SR04 超音波'], rig: swap(swap(RIG_US, 'trig', 'trigX'), 'echo', 'echoX'), code: CODE['5-0'], cam: [[-6, 10, -70], 400, .3, .82],
  fix: { rig: RIG_US },
  goal: ['序列埠印出擋板的距離，拖動擋板數字會變。', 'Serial shows the distance to the board, changing as it is dragged.'],
  now: ['不管擋板在哪裡，印出來都是 0，而且印得很慢。', 'Wherever the board is, it prints 0, and slowly.'],
  o: [['Trig 和 Echo 兩條線插反了', 'The Trig and Echo wires are swapped'], ['擋板太遠，超出量測範圍', 'The board is out of range'], ['鮑率不是 9600', 'The baud rate is not 9600']], a: 0,
  hints: [['程式和例題 5-0 一樣，問題在接線。', 'The sketch is lesson 5-0: look at the wiring.'], ['0 代表 pulseIn 等不到回波。感測器有電嗎？訊號線各接到哪裡？', '0 means pulseIn never saw an echo. Is the sensor powered? Where do the signal wires go?'], ['綠線（Trig）應該到 D10，黃線（Echo）應該到 D9。', 'Green (Trig) belongs on D10, yellow (Echo) on D9.']],
  why: ['程式從 D10 發出觸發訊號，卻送到感測器的 Echo 腳；真正的 Trig 沒收到，感測器不發射，pulseIn 等到逾時回傳 0。', 'The sketch pulses D10, but that reaches the sensor’s Echo pin. Trig never fires, nothing is sent, and pulseIn times out with 0.'] },
{ id: 'D5-2', t: '遠的時候響，近了反而不響', te: 'Beeps when far, silent when near', parts: ['HC-SR04 超音波', '有源蜂鳴器'], rig: RIG_USBZ, code: CODE['5-1'].replace('if (d < 10) digitalWrite(8, HIGH);         // 小於9公分就嗶', 'if (d > 10) digitalWrite(8, HIGH);         // 太近就嗶'), cam: [[0, 12, -70], 400, .35, .84],
  fix: { code: CODE['5-1'] },
  goal: ['擋板靠近到 9 cm 以內，蜂鳴器才響。', 'The buzzer sounds only with the board within 9 cm.'],
  now: ['擋板在遠處一直響，推近到 10 cm 內反而安靜。', 'It sounds with the board far away and goes quiet inside 10 cm.'],
  o: [['蜂鳴器的 ＋、－ 插反了', 'The buzzer is reversed'], ['Trig 和 Echo 插反了', 'Trig and Echo are swapped'], ['比較符號寫反了：d > 10', 'The comparison is backwards: d > 10']], a: 2,
  hints: [['距離讀得到，蜂鳴器也會響：硬體是好的。看程式。', 'The distance reads and the buzzer sounds: the hardware works. Look at the sketch.'], ['找到決定「什麼時候響」的那一行。', 'Find the line that decides when it sounds.'], ['if (d > 10) 是「大於 10 才響」。', 'if (d > 10) means “sound when greater than 10”.']],
  why: ['> 和 < 只差一個方向，行為就完全相反。寫條件時，把一個實際數字代進去唸一遍最保險：d 是 5，5 > 10 嗎？', '> and < differ by one stroke and reverse everything. Read a condition aloud with a real number: d is 5, is 5 > 10?'] },
{ id: 'D5-3', t: '距離正常，蜂鳴器不響', te: 'Distance fine, buzzer silent', parts: ['HC-SR04 超音波', '有源蜂鳴器'], rig: RIG_USBZ.filter(x => x !== 'bzg'), code: CODE['5-1'], cam: [[22, 10, 6], 260, .1, .8],
  fix: { rig: RIG_USBZ },
  goal: ['擋板靠近到 9 cm 以內，蜂鳴器響。', 'The buzzer sounds with the board within 9 cm.'],
  now: ['序列埠的距離是對的，擋板推到 5 cm 蜂鳴器還是不響。', 'The distance is right, yet at 5 cm the buzzer stays silent.'],
  o: [['門檻 10 太小', 'The threshold of 10 is too small'], ['蜂鳴器的 － 腳沒有接地', 'The buzzer’s − leg is not grounded'], ['Echo 線鬆脫', 'The Echo wire is loose']], a: 1,
  hints: [['程式和例題 5-1 一樣，距離也讀得到。問題在蜂鳴器那一邊的接線。', 'The sketch is lesson 5-1 and the distance reads. Look at the buzzer’s wiring.'], ['擋板在 5 cm 時，「腳位」的 D8 是 HIGH 嗎？是的話，電有送出去。電流回得來嗎？', 'At 5 cm, is D8 HIGH under Pins? Then the signal goes out. Can the current get back?'], ['蜂鳴器 － 那一欄（j22）應該有一條藍線接到 － 軌，現在沒有。', 'The buzzer’s − column (j22) should have a blue wire to the − rail. It is missing.']],
  why: ['電流要走完一圈才會動：D8 → 蜂鳴器 → GND。少了接地那條線，迴路是斷的，怎麼改程式都不會響。', 'Current must complete a loop: D8 → buzzer → GND. Without the ground wire the loop is open, and no code will make a sound.'] },
],
U6: [
{ id: 'D6-1', t: '馬達不轉（一）', te: 'The motor will not turn (1)', parts: ['L298N', 'TT 馬達', '18650 電池盒'], rig: RIG.U6, enaOff: true, batOff: true, code: CODE['6-1'], cam: [[58, 14, -18], 600, .05, .8],
  fix: { batOff: false },
  goal: ['馬達持續正轉。', 'The motor runs forward.'],
  now: ['Arduino 的燈亮著、程式在跑，馬達不轉。', 'The Arduino is lit and the sketch runs, but the motor is still.'],
  o: [['IN1、IN2 都是 LOW', 'IN1 and IN2 are both LOW'], ['電池盒的開關沒有開', 'The battery box is switched off'], ['ENA 的線沒接', 'The ENA wire is missing']], a: 1,
  hints: [['程式和接線都和例題 6-1 一樣。想想馬達的電從哪裡來。', 'The sketch and wiring match lesson 6-1. Think about where the motor’s power comes from.'], ['看「腳位」：D11、D6、D5 的訊號都對。訊號有了，力氣呢？', 'Under Pins, D11, D6 and D5 are right. The signals are there. What about the muscle?'], ['看電池盒上的開關，或下方的「電池開關」。', 'Look at the switch on the battery box, or the battery switch below.']],
  why: ['Arduino 靠 USB 供電，只負責送訊號；馬達的電來自電池。兩邊是分開的電源，一邊亮著不代表另一邊有電。', 'The Arduino runs off USB and only sends signals; the motor runs off the battery. They are separate supplies, and one being on says nothing of the other.'] },
{ id: 'D6-2', t: '馬達不轉（二）', te: 'The motor will not turn (2)', parts: ['L298N', 'TT 馬達', '18650 電池盒'], rig: RIG.U6.filter(x => x !== 'cg'), enaOff: true, code: CODE['6-1'], cam: [[58, 14, -18], 600, .05, .8],
  fix: { rig: RIG.U6 },
  goal: ['馬達持續正轉。', 'The motor runs forward.'],
  now: ['電池開著、程式在跑，馬達還是不轉。', 'The battery is on and the sketch runs, yet the motor is still.'],
  o: [['Arduino 和 L298N 的 GND 沒有接在一起（沒有共地）', 'The Arduino and L298N grounds are not joined (no common ground)'], ['電池沒電了', 'The battery is flat'], ['馬達的紅、黑線接反', 'The motor’s red and black wires are swapped']], a: 0,
  hints: [['這一次電池是開的，程式也對。問題在接線。', 'This time the battery is on and the sketch is right. Look at the wiring.'], ['L298N 的 GND 端子應該鎖著幾條線？數數看。', 'How many wires should be under the L298N’s GND terminal? Count them.'], ['少了一條藍線：麵包板 － 軌 → L298N 的 GND。', 'A blue wire is missing: breadboard − rail → L298N GND.']],
  why: ['HIGH、LOW 是「相對於 GND」的電壓。兩塊板子的 GND 沒接在一起，L298N 就沒有基準，看不懂 Arduino 送來的訊號。兩個電源的系統一定要共地。', 'HIGH and LOW are voltages measured against GND. Without a shared ground the L298N has no reference and cannot read the Arduino’s signals. Two supplies always need a common ground.'] },
],
U7: [
{ id: 'D7-1', t: '夜燈白天亮、晚上不亮', te: 'The night light is on by day', parts: ['光敏電阻', 'LED'], rig: RIG.LDR.concat(RIG.LED), code: CODE['7-2'].replace('if (v < 400) digitalWrite(7, HIGH);   // 暗：開燈', 'if (v > 400) digitalWrite(7, HIGH);   // 暗：開燈'), cam: [[20, 12, 0], 330, 0, .76],
  fix: { code: CODE['7-2'] },
  goal: ['遮住光敏電阻（變暗）LED 亮，放開就熄。', 'Cover the photoresistor and the LED lights; uncover it and it goes off.'],
  now: ['亮的時候 LED 亮著，遮住反而熄了。', 'The LED is on in the light and goes off when covered.'],
  o: [['LED 插反了', 'The LED is reversed'], ['A0 的白線沒接', 'The white A0 wire is missing'], ['比較符號寫反了：v > 400', 'The comparison is backwards: v > 400']], a: 2,
  hints: [['讀值會變、LED 也會亮：硬體是好的。看程式。', 'The reading changes and the LED lights: the hardware works. Look at the sketch.'], ['先看序列埠：亮的時候大約多少？遮住大約多少？哪一個比 400 大？', 'Read the monitor: about what in the light, and covered? Which is over 400?'], ['if (v > 400) 是「比 400 亮才開燈」。', 'if (v > 400) means “on when brighter than 400”.']],
  why: ['這個接法越亮讀值越大。「變暗」是讀值變小，所以要寫 v < 400。先印出數字再寫條件，就不會弄反。', 'Wired this way, brighter reads higher. Dark is a small reading, so the test is v < 400. Printing the numbers first keeps it the right way round.'] },
{ id: 'D7-2', t: '旋鈕轉了，數字不聽話', te: 'The knob turns, the number will not follow', parts: ['可變電阻'], rig: swap(RIG.POT, 'wa1', 'wa1X'), code: CODE['7-3'], cam: [[0, 12, 10], 320, 0, .76],
  fix: { rig: RIG.POT },
  goal: ['轉旋鈕，數字跟著從 0 變到 1023。', 'Turning the knob takes the number from 0 to 1023.'],
  now: ['數字自己亂飄，轉旋鈕沒有關係。', 'The number drifts by itself whatever the knob does.'],
  o: [['旋鈕的兩端沒有接 5V 和 GND', 'The knob’s ends are not on 5V and GND'], ['黃線插在 A2，程式讀的是 A1', 'The yellow wire is on A2; the sketch reads A1'], ['delay(200) 太長', 'delay(200) is too long']], a: 1,
  hints: [['程式和例題 7-3 一樣，問題在接線。', 'The sketch is lesson 7-3: look at the wiring.'], ['數字亂飄是「浮接」的樣子：程式讀的那支腳，其實什麼都沒接。', 'A drifting number is the mark of a floating pin: the one the sketch reads has nothing on it.'], ['把畫面轉到 UNO 的 ANALOG IN 那一排，看黃線插在第幾個。', 'Turn the view to the UNO’s ANALOG IN row and see which pin the yellow wire is in.']],
  why: ['旋鈕本身沒問題，只是訊號送到 A2；程式讀的 A1 是空的，讀到的是雜訊。亂跳或亂飄的讀值，先懷疑線有沒有插到程式寫的那支腳。', 'The knob is fine, but its signal goes to A2. A1, which the sketch reads, is empty and returns noise. With a jumping or drifting reading, first suspect the wire is not on the pin the sketch names.'] },
],
};
