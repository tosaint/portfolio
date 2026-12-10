/* ================= 零件圖鑑 Parts =================
   同一套課，換一個入口：上面照單元順序，這裡照零件。每個零件頁列出它是什麼、腳位、最基礎的語法，
   再連到用到它的課（由各課步驟的 add 自動找出來；extra 是手動補的連結）。
   卡片和零件頁的 3D 都由同一個離屏 renderer 畫到 2D canvas 上，整頁只多一個 WebGL context。 */
const S3 = Scene3D.kit();
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CAT_GROUPS = [
  { id: 'base', t: '基礎', te: 'Basics', d: '電路要有的底：插零件的板子、線、限流和電源。', de: 'What every circuit stands on: the board, the wires, a resistor and power.' },
  { id: 'in', t: '輸入', te: 'Input', d: 'Arduino 用這些零件「讀」外面的狀況。', de: 'Parts the Arduino reads the world with.' },
  { id: 'proc', t: '處理', te: 'Process', d: '跑程式的板子，和替它出力的驅動晶片。', de: 'The board that runs the sketch, and the drivers that do its heavy lifting.' },
  { id: 'out', t: '輸出', te: 'Output', d: 'Arduino 用這些零件「做」出看得到、聽得到的事。', de: 'Parts the Arduino acts with: light, sound and movement.' },
];
/* type: 對應 PARTS 的 type，用來自動找課；pins: [名稱, 說明, 3D 上的錨點（零件 pins／sockets 的鍵）]；
   syn: [語法, 意思]；code: 最小的一段程式；pre: 先學這些零件；extra: 手動補的課 [hash, 標題, 驅動]；ext: 站內其他作品 */
const CAT = [
  { id: 'bb', g: 'base', t: '麵包板', te: 'Breadboard', yaw: .5, pitch: .75,
    d: '不用焊接就能接電路的板子。孔底下有金屬夾片：中間的孔每一欄五個連在一起（a～e 一組、f～j 一組），中間那條溝把上下兩半隔開；兩側長長的電源軌則是整排相通。', de: 'A board for circuits without solder. Metal clips sit under the holes: in the middle each column joins five holes (a–e, and f–j), with the groove keeping the two halves apart; the long power rails at the sides run the whole length.',
    pins: [['a～e、f～j', '同一欄的五個孔相通 five holes of a column are joined'], ['＋／－ 電源軌', '整排相通，接 5V 和 GND rails, joined along their length'], ['中間的溝', '上下兩半不通，晶片跨在這裡 the groove separates the halves']],
    note: '沒有專屬的程式語法：它只負責把零件和線接在一起。', notee: 'No code of its own: it only joins parts and wires.',
    extra: [['U2-2-0', '2-0 認識麵包板與 LED：點孔看哪些孔相通']] },
  { id: 'wire', g: 'base', t: '杜邦線', te: 'Jumper wires', yaw: .35, pitch: .7,
    d: '兩端有針的線，把 Arduino 的腳位和麵包板的孔接起來。顏色不影響導電，但習慣上紅色接 5V、黑色或藍色接 GND，其他顏色給訊號線，之後找錯比較快。', de: 'Wires with a pin at each end, joining Arduino pins to breadboard holes. Colour does not change the electricity, but red for 5V, black or blue for GND and other colours for signals makes mistakes much easier to find.',
    pins: [['公頭（針）', '插進麵包板或 Arduino 的排母 the pin goes into a hole or header'], ['母頭（孔）', '套在模組的排針上 the socket goes over a module pin']],
    note: '沒有專屬的程式語法。接線前先想好：這條線的兩端各是哪個孔。', notee: 'No code of its own. Before each wire, name the two holes it joins.',
    extra: [['U2-2-0', '2-0 認識麵包板與 LED：第一條線']] },
  { id: 'res', g: 'base', type: 'res', t: '電阻', te: 'Resistor', spec: { a: 'e12', b: 'e18', ohm: 220 }, yaw: .4, pitch: .55,
    d: '限制電流的零件，沒有方向，兩支腳對調也一樣。LED 一定要串一顆 220Ω，不然電流太大會燒掉；按鈕和光敏電阻則用 10kΩ 把腳位「拉」到確定的電位。色環標示阻值：紅紅棕＝220Ω，棕黑橘＝10kΩ。', de: 'It limits current and has no direction. An LED always needs about 220Ω in series or it burns out; buttons and light sensors use 10kΩ to pull a pin to a definite level. The colour bands give the value: red red brown is 220Ω, brown black orange 10kΩ.',
    pins: [['兩支腳', '沒有正負，可以對調 no polarity', '1']],
    note: '沒有專屬的程式語法，但決定了程式讀到或送出的電壓。', notee: 'No code of its own, but it sets the voltage your code reads or drives.' },
  { id: 'bat', g: 'base', type: 'bat', t: '18650 電池盒', te: 'Battery holder', yaw: -.6, pitch: .6,
    d: '兩顆 18650 鋰電池串聯，約 7.4V，專門給馬達用。馬達啟動的電流很大，USB 供不起；所以馬達的電從電池來，Arduino 只負責下指令。電池的 － 一定要和 Arduino 的 GND 接在一起（共地）。', de: 'Two 18650 cells in series, about 7.4V, for the motor. A motor starting up draws more than USB can give, so the motor runs from the battery and the Arduino only gives orders. The battery’s − must join the Arduino’s GND (a shared ground).',
    pins: [['紅線 ＋', '接驅動板的電源 to the driver’s supply', 'P'], ['黑線 －', '接驅動板的 GND，並和 Arduino 共地 to GND, shared with the Arduino', 'N']],
    note: '沒有專屬的程式語法。盒子上的開關要打開，馬達才有電。', notee: 'No code of its own. Its switch must be on for the motor to have power.' },

  { id: 'btn', g: 'in', type: 'btn', t: '按鈕', te: 'Push button', spec: { pa1: 'e8', pa2: 'f8', pb1: 'e6', pb2: 'f6' }, yaw: .6, pitch: .7,
    d: '按下去兩邊接通，放開就斷開。四支腳其實是兩組：同一側的兩支本來就相通。腳位空著時讀到的值會亂跳，所以要用上拉電阻（或 INPUT_PULLUP）讓它放開時固定是 HIGH、按下是 LOW。', de: 'Pressed, the two sides connect; released, they part. Its four legs are two pairs, each pair already joined. A floating pin reads noise, so a pull-up (or INPUT_PULLUP) holds it HIGH when released and LOW when pressed.',
    pins: [['A 側兩腳', '相通 joined', 'A1'], ['B 側兩腳', '相通；按下時 A、B 接通 joined; pressing connects A and B', 'B1']],
    syn: [['pinMode(2, INPUT_PULLUP);', '把 D2 設成輸入，內建上拉 input with the built-in pull-up'], ['digitalRead(2)', '讀 D2：放開 HIGH、按下 LOW HIGH released, LOW pressed'], ['if (...) { }', '條件成立才做 do it only when true']],
    code: 'void setup() {\n  pinMode(2, INPUT_PULLUP);\n  pinMode(13, OUTPUT);\n}\nvoid loop() {\n  if (digitalRead(2) == LOW) {   // 按下\n    digitalWrite(13, HIGH);\n  } else {\n    digitalWrite(13, LOW);\n  }\n}',
    pre: ['bb', 'led'] },
  { id: 'pot', g: 'in', type: 'pot', t: '可變電阻', te: 'Potentiometer', spec: { a: 'f21', w: 'f19', b: 'f17' }, yaw: .5, pitch: .6,
    d: '轉旋鈕就改變電阻。三支腳：兩邊接 5V 和 GND，中間那支的電壓跟著旋鈕在 0～5V 之間變化。Arduino 用類比腳把這個電壓讀成 0～1023 的數字。', de: 'Turning the knob changes the resistance. Of three legs, the outer two go to 5V and GND and the middle one swings between 0 and 5V with the knob. An analog pin reads that voltage as a number from 0 to 1023.',
    pins: [['兩側', '一邊 5V、一邊 GND one to 5V, one to GND', 'A'], ['中間', '接 A0，電壓隨旋鈕改變 to A0', 'W']],
    syn: [['analogRead(A0)', '讀電壓，得到 0～1023 read a voltage as 0–1023'], ['map(v, 0, 1023, 0, 180)', '把一個範圍換算到另一個範圍 rescale one range to another']],
    code: 'void setup() {\n  Serial.begin(9600);\n}\nvoid loop() {\n  int v = analogRead(A0);      // 0～1023\n  Serial.println(v);\n  delay(100);\n}',
    pre: ['bb'] },
  { id: 'ldr', g: 'in', type: 'ldr', t: '光敏電阻', te: 'Photoresistor', spec: { a: 'e7', b: 'f7' }, yaw: .5, pitch: .6,
    d: '光越亮，電阻越小。它自己不會輸出電壓，要和一顆 10kΩ 電阻串聯分壓，從中間那一點讀電壓：亮和暗讀到的數字就不一樣。沒有方向。', de: 'The brighter the light, the lower its resistance. It gives no voltage by itself, so it shares 5V with a 10kΩ resistor and the pin reads the point between them: light and dark give different numbers. No polarity.',
    pins: [['兩支腳', '沒有正負 no polarity', '1'], ['分壓點', '和 10kΩ 相接的那一點接 A0 the joint with the 10kΩ goes to A0']],
    syn: [['analogRead(A0)', '讀亮度，得到 0～1023 read brightness as 0–1023'], ['if (v < 400) { }', '比某個門檻暗才做 act below a threshold']],
    code: 'void setup() {\n  Serial.begin(9600);\n}\nvoid loop() {\n  int v = analogRead(A0);      // 亮和暗的數字不同\n  Serial.println(v);\n  delay(200);\n}',
    pre: ['bb', 'res'] },
  { id: 'hc', g: 'in', type: 'hc', t: '超音波感測器', te: 'Ultrasonic HC-SR04', spec: { cols: null, x: 0, y: 0, z: 0, rot: 0 }, yaw: .45, pitch: .35,
    d: '像蝙蝠一樣量距離：Trig 收到指令就發出一小段聲波，Echo 維持 HIGH 直到回聲回來。Echo 維持 HIGH 的時間就是聲音來回的時間，乘上聲速再除以 2 就是距離。', de: 'It measures distance as a bat does: on a pulse at Trig it sends a burst of sound, and holds Echo HIGH until the echo returns. That time is the round trip; times the speed of sound and halved, it is the distance.',
    pins: [['VCC', '5V', 'VCC'], ['Trig', 'Arduino 送出「發射」 the Arduino says “fire”', 'Trig'], ['Echo', 'Arduino 讀回聲的時間 the Arduino times the echo', 'Echo'], ['GND', '接地', 'GND']],
    syn: [['digitalWrite(10, HIGH);', '給 Trig 一個 10 微秒的脈衝 a 10 µs pulse on Trig'], ['pulseIn(9, HIGH)', '量 Echo 維持 HIGH 幾微秒 how long Echo stays HIGH'], ['Serial.println(d);', '把距離印出來 print the distance']],
    code: 'long t = pulseIn(9, HIGH);     // 來回的時間（微秒）\nlong d = t * 0.034 / 2;        // 換成公分\nSerial.println(d);',
    pre: ['bb', 'wire'] },
  { id: 'ir', g: 'in', t: '循線紅外線感測器', te: 'IR line sensor TCRT5000', spec: {}, yaw: 2.3, pitch: .3,
    d: '底下有一對紅外線：一顆發射、一顆接收。白色地面把紅外線反射回來，黑線把它吸掉，接收到的量就不同。DO 腳只說「黑」或「白」（門檻用藍色旋鈕調）；AO 腳給 0～1023 的讀值，可以知道偏離黑線多少。', de: 'Underneath sit an infrared emitter and a receiver. A white floor reflects the light back and a black line absorbs it, so the receiver sees a different amount. DO only says black or white (the blue trimmer sets the threshold); AO gives 0–1023, which tells how far off the line it is.',
    pins: [['VCC', '5V', 'VCC'], ['GND', '接地', 'GND'], ['DO', '數位：只有黑或白 digital, black or white', 'DO'], ['AO', '類比：0～1023 analog', 'AO']],
    syn: [['digitalRead(2)', '讀 DO：黑線或白地 black or white'], ['analogRead(A0)', '讀 AO：反射的多寡 how much comes back']],
    code: 'void setup() {\n  pinMode(2, INPUT);\n  Serial.begin(9600);\n}\nvoid loop() {\n  Serial.println(digitalRead(2));   // 黑線和白地印出不同的值\n  delay(100);\n}',
    soon: '接線實驗室裡的循線課還在準備。各階段的循線程式（數位、類比、PD 控制、數路口）可以先到循線避障車試跑。', soone: 'Line-sensor lessons for this lab are on the way. The staged line-following sketches (digital, analog, PD, junction counting) already run in the Rover.',
    ext: [['../uno-rover/', 'Work 017 Arduino 循線避障車', '循線的五個階段 line following in five stages']],
    pre: ['bb', 'wire'] },

  { id: 'uno', g: 'proc', t: 'Arduino UNO', te: 'Arduino UNO', yaw: .5, pitch: .8,
    d: '跑程式的板子。程式從電腦經 USB 上傳進去，之後它就一直重複做 loop 裡的事：讀輸入腳、判斷、再控制輸出腳。數位腳 D0～D13 只有 HIGH／LOW；有 ~ 記號的可以用 PWM 輸出「幾成」；A0～A5 可以讀 0～5V 的電壓。', de: 'The board that runs the sketch. Uploaded over USB, the sketch then repeats loop forever: read inputs, decide, drive outputs. Digital pins D0–D13 are HIGH or LOW; those marked ~ can output a fraction by PWM; A0–A5 read voltages from 0 to 5V.',
    pins: [['D0～D13', '數位輸入／輸出；~ 是 PWM digital in/out, ~ for PWM'], ['A0～A5', '類比輸入 analog in'], ['5V、GND', '給麵包板的電源 power for the breadboard'], ['USB', '上傳程式、供電、序列埠 upload, power, Serial']],
    syn: [['void setup() { }', '開機時只跑一次 runs once at power-up'], ['void loop() { }', '一直重複 repeats forever'], ['Serial.println("Hi");', '印一行到電腦 print a line to the computer']],
    code: 'void setup() {\n  Serial.begin(9600);\n  Serial.println("Hello");\n}\nvoid loop() {\n}',
    extra: [['U1-1-0', '1-0 setup 與 loop']] },
  { id: 'drv', g: 'proc', type: 'drv', drv: 'l298n', t: 'L298N 馬達驅動板', te: 'L298N motor driver', yaw: -.7, pitch: .7,
    d: 'Arduino 的腳位電流太小，推不動馬達。L298N 像一組由 Arduino 控制的大開關（H 橋）：IN1、IN2 決定電流往哪個方向流過馬達，ENA 決定開關和速度，真正的電從電池來。', de: 'An Arduino pin cannot supply a motor. The L298N is a set of big switches the Arduino controls (an H-bridge): IN1 and IN2 choose which way current flows through the motor, ENA switches it and sets the speed, and the real power comes from the battery.',
    pins: [['+12V、GND', '電池 ＋、－；GND 要和 Arduino 共地 battery; GND shared', 'V12'], ['OUT1、OUT2', '接馬達的兩條線 the motor’s two leads', 'OUT1'], ['ENA', '開／關，接 PWM 腳可以調速 on/off, PWM for speed', 'ENA'], ['IN1、IN2', '決定轉的方向 direction', 'IN1']],
    syn: [['digitalWrite(6, LOW); digitalWrite(5, HIGH);', 'IN1、IN2 一高一低：決定方向 one HIGH, one LOW sets direction'], ['analogWrite(11, 130);', 'ENA 給 0～255：調速 0–255 on ENA sets speed']],
    code: 'digitalWrite(6, LOW);      // IN1\ndigitalWrite(5, HIGH);     // IN2：正轉\nanalogWrite(11, 200);      // ENA：速度 0～255',
    pre: ['mot', 'bat'] },
  { id: 'l293', g: 'proc', t: 'L293D 驅動晶片', te: 'L293D driver chip', spec: { c0: 5, dir: 1, row1: 'e' }, yaw: .55, pitch: .6,
    d: '和 L298N 做同一件事的小晶片，直接插在麵包板上。有方向：缺口和小圓點那一端是第 1 腳，逆時針數到第 16 腳。程式和 L298N 版一模一樣，只是它在晶片裡吃掉的電壓比較多，馬達轉得慢一點。', de: 'A small chip doing the same job as the L298N, straight in the breadboard. It has a direction: the notch and dot mark pin 1, and the pins count anticlockwise to 16. The sketch is the same as for the L298N; the chip just loses more voltage inside, so the motor turns a little slower.',
    pins: [['1　EN1,2', '開／關、調速 on/off and speed', 'EN1'], ['2、7　IN1、IN2', '方向 direction', 'IN1'], ['3、6　OUT1、OUT2', '接馬達 to the motor', 'OUT1'], ['4、5、12、13　GND', '四支都接地 all four to ground', 'GND1'], ['8　VCC2', '馬達的電 motor supply', 'VCC2'], ['16　VCC1', '晶片自己的 5V the chip’s own 5V', 'VCC1']],
    syn: [['digitalWrite(6, LOW); digitalWrite(5, HIGH);', 'IN1、IN2：決定方向 direction'], ['analogWrite(11, 130);', 'EN：調速 speed']],
    code: 'digitalWrite(6, LOW);      // IN1（第 2 腳）\ndigitalWrite(5, HIGH);     // IN2（第 7 腳）：正轉\ndigitalWrite(11, HIGH);    // EN（第 1 腳）：開',
    extra: [['U6-6-1', '6-1 L293D 驅動馬達正轉', 'l293d']],
    pre: ['mot', 'bb'] },

  { id: 'led', g: 'out', type: 'led', t: 'LED', te: 'LED', spec: { a: 'c15', k: 'c14', color: 'red' }, yaw: .5, pitch: .45,
    d: '通電會發光的零件，有方向：長腳是 ＋（接訊號那一邊），短腳是 －（往 GND）。接反不會亮。一定要串一顆 220Ω 電阻限流。', de: 'It lights when current flows, and has a direction: the long leg is + (the signal side) and the short leg − (toward GND). Reversed, it stays dark. It always needs a 220Ω resistor in series.',
    pins: [['長腳 ＋', '接 Arduino 的腳位（經電阻） to the Arduino pin, through the resistor', 'A'], ['短腳 －', '往 GND toward GND', 'K']],
    syn: [['pinMode(7, OUTPUT);', '把 D7 設成輸出 make D7 an output'], ['digitalWrite(7, HIGH);', '送出 5V：亮 5V out, on'], ['delay(500);', '等 0.5 秒 wait half a second'], ['analogWrite(9, 128);', '有 ~ 的腳：亮度 0～255 brightness on a ~ pin']],
    code: 'void setup() {\n  pinMode(7, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(7, HIGH);   // 亮\n  delay(500);\n  digitalWrite(7, LOW);    // 暗\n  delay(500);\n}',
    pre: ['bb', 'res'] },
  { id: 'buzzer', g: 'out', type: 'buzzer', t: '有源蜂鳴器', te: 'Active buzzer', spec: { p: 'e15', n: 'e17' }, yaw: .5, pitch: .65,
    d: '「有源」是指裡面已經有發聲的電路：給它 5V 就響，音高固定。所以控制它和控制 LED 用的是同一個指令。有方向：頂面標 ＋ 的那支腳接訊號，另一支接 GND。', de: '“Active” means the sound circuit is built in: give it 5V and it sounds, at one fixed pitch. So it is driven with the very same command as an LED. It has a direction: the leg marked + takes the signal, the other goes to GND.',
    pins: [['＋', '接 Arduino 的腳位 to the Arduino pin', '+'], ['－', '接 GND', '-']],
    syn: [['digitalWrite(8, HIGH);', '響 sound'], ['digitalWrite(8, LOW);', '停 silence'], ['delay(100);', '響多久、停多久 how long each lasts']],
    code: 'void setup() {\n  pinMode(8, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(8, HIGH);   // 響\n  delay(100);\n  digitalWrite(8, LOW);    // 停\n  delay(900);\n}',
    note: '無源蜂鳴器（用 tone 改音高）之後另外開一個單元。', notee: 'A passive buzzer, whose pitch tone() can change, will get its own unit later.',
    pre: ['bb', 'led'] },
  { id: 'servo', g: 'out', type: 'servo', t: 'SG90 伺服馬達', te: 'Servo SG90', spec: { x: 0, z: 0, rot: 0, cx: 0, cz: 30 }, yaw: .6, pitch: .5,
    d: '可以指定角度的馬達：告訴它 0～180 度的哪一度，它就轉到那裡停住。三條線：咖啡色 GND、紅色 5V、橘色訊號。裡面有小馬達、減速齒輪和量角度的電位器。', de: 'A motor you send to an angle: name a position from 0 to 180 degrees and it goes there and holds. Three wires: brown GND, red 5V, orange signal. Inside are a small motor, reduction gears and a potentiometer that senses the angle.',
    pins: [['橘 訊號', '接 Arduino 的腳位 to the Arduino pin', 'SIG'], ['紅 VCC', '5V', 'VCC'], ['咖啡 GND', '接地', 'GND']],
    syn: [['#include <Servo.h>', '載入伺服函式庫 load the Servo library'], ['s.attach(3);', '訊號線接在 D3 signal on D3'], ['s.write(90);', '轉到 90 度 go to 90°']],
    code: '#include <Servo.h>\nServo s;\nvoid setup() {\n  s.attach(3);\n}\nvoid loop() {\n  s.write(0);\n  delay(1000);\n  s.write(90);\n  delay(1000);\n}',
    pre: ['wire'] },
  { id: 'mot', g: 'out', type: 'mot', t: 'TT 減速馬達', te: 'TT gear motor', yaw: -.6, pitch: .45,
    d: '黃色殼裡是一顆小直流馬達加一組減速齒輪（約 1:48）：馬達轉很快但沒力，齒輪把轉速換成力氣，才推得動車子。只有兩條線，沒有方向：電流反過來流，它就反轉。Arduino 的腳位推不動它，要經過 L298N 或 L293D。', de: 'Inside the yellow case are a small DC motor and a reduction gear train, about 1:48: the motor is fast but weak, and the gears trade speed for the force a car needs. Two leads and no polarity: reverse the current and it turns the other way. An Arduino pin cannot drive it; it goes through an L298N or L293D.',
    pins: [['兩條線', '接驅動板的 OUT1、OUT2；對調就反轉 to OUT1 and OUT2; swapped, it reverses', 'A']],
    syn: [['digitalWrite(IN1, …); digitalWrite(IN2, …);', '一高一低：決定方向 direction'], ['analogWrite(ENA, 0～255);', '調速 speed']],
    code: '// 正轉 2 秒，停 1 秒\ndigitalWrite(6, LOW);  digitalWrite(5, HIGH);\ndigitalWrite(11, HIGH);\ndelay(2000);\ndigitalWrite(11, LOW);\ndelay(1000);',
    ext: [['../tt-motor/', 'TT 減速馬達拆解', '看裡面的齒輪 see the gears inside']],
    pre: ['bat'] },
];
const CAT_BY = Object.fromEntries(CAT.map(c => [c.id, c]));

/* 用到這個零件的課：各單元各課的步驟裡有 add 這個 type 的零件 */
function catLessons(c) {
  const out = [], seen = new Set();
  const push = (u, id, t, drv) => { const k = u + id + (drv || ''); if (seen.has(k)) return; seen.add(k); out.push({ u, id, t, drv }); };
  for (const [h, t, drv] of c.extra || []) { const m = /^(U\d)-(\d-\d)$/.exec(h); push(m[1], m[2], t.replace(/^\d-\d\s*/, ''), drv); }
  if (c.type) for (const un of UNITS) {      // parts stay on the board from lesson to lesson within a unit, so follow add and remove
    const ls = un.id === 'U6' ? U6_BASE : UNIT_LESSONS[un.id]; if (!ls) continue;
    const on = new Set();
    for (const l of ls) {
      let used = false;
      for (const s of l.steps) {
        for (const a of s.remove || []) on.delete(a);
        for (const a of s.add || []) if (PARTS[a] && PARTS[a].type === c.type) on.add(a);
        if (on.size) used = true;
      }
      if (used) push(un.id, l.id, l.t, c.drv);
    }
  }
  const ord = u => UNITS.findIndex(x => x.id === u);
  return out.sort((a, b) => ord(a.u) - ord(b.u) || a.id.localeCompare(b.id));
}

/* ---------- 3D：一個離屏 renderer，畫到各張卡片和零件頁的 2D canvas ---------- */
const PG = (function () {
  let r, scene, cam, cv, ok = false; const items = {};
  function init() {
    if (ok) return; ok = true;
    cv = document.createElement('canvas');
    r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, preserveDrawingBuffer: true });
    r.setPixelRatio(1); r.outputEncoding = THREE.sRGBEncoding; r.toneMapping = THREE.ACESFilmicToneMapping; r.setClearColor(0x000000, 0);
    scene = new THREE.Scene(); scene.environment = S3.envMap(r);
    scene.add(new THREE.HemisphereLight(0xfffaf0, 0xb9ad98, .5));
    const sun = new THREE.DirectionalLight(0xffffff, 1.0); sun.position.set(-160, 420, 260); scene.add(sun);
    const fill = new THREE.DirectionalLight(0xffffff, .25); fill.position.set(200, 120, -220); scene.add(fill);
    S3.linearize(scene);
    cam = new THREE.PerspectiveCamera(24, 1, 1, 4000);
  }
  function make(c) {
    const B = S3.build, find = t => Object.values(PARTS).find(p => p.type === t);
    let o;
    if (c.id === 'bb') o = B.bb();
    else if (c.id === 'uno') o = B.uno();
    else if (c.id === 'wire') {
      const g = new THREE.Group();
      [['red', -7, 0], ['yellow', 0, 5], ['blue', 7, -4]].forEach(([color, z, dx]) => g.add(B.wire({ pts: [[-46 + dx, 1.4, z], [-24 + dx, 1.4, z], [dx, 7, z + 3], [24 + dx, 1.4, z], [46 + dx, 1.4, z]], ends: ['pin', 'pin'], color }).group));
      o = { group: g };
    } else if (c.id === 'ir') o = B.ir(c.spec);
    else if (c.id === 'l293') o = B.l293(c.spec);
    else o = B[c.type](Object.assign({}, find(c.type), c.spec || {}));
    return o;
  }
  const shown = m => m.visible && !m.isSprite && !(m.material && !Array.isArray(m.material) && m.material.transparent && m.material.opacity === 0);
  function item(id) {
    if (items[id]) return items[id];
    init();
    const c = CAT_BY[id], o = make(c), pivot = new THREE.Group();
    const box = new THREE.Box3(), tb = new THREE.Box3();
    o.group.updateMatrixWorld(true);
    o.group.traverse(m => { if (m.isMesh && shown(m)) { let p = m, vis = true; while (p) { if (!p.visible) vis = false; p = p.parent; } if (!vis) return; m.geometry.computeBoundingBox(); tb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld); box.union(tb); } });
    const ctr = box.getCenter(new THREE.Vector3()), rad = box.getSize(new THREE.Vector3()).length() / 2;
    o.group.position.sub(ctr); pivot.add(o.group); pivot.visible = false; scene.add(pivot);
    // label anchors, in the pivot's frame
    const anchors = [];
    for (const [name, , key] of c.pins || []) {
      if (!key) continue;
      let p = (o.sockets && o.sockets[key]) || (o.pins && o.pins[key]); if (!p) continue;
      if (typeof p === 'string') p = holePos(p);
      anchors.push({ name, v: new THREE.Vector3(p.x, p.y, p.z).sub(ctr) });
    }
    return items[id] = { pivot, rad, anchors, c };
  }
  /* draw part id into a 2D canvas; returns label positions in CSS px */
  function draw(id, target, yaw, pitch) {
    const it = item(id), w = target.width, h = target.height;
    if (cv.width !== w || cv.height !== h) r.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const fov = cam.fov * Math.PI / 180, half = Math.min(fov / 2, Math.atan(Math.tan(fov / 2) * cam.aspect));
    const dist = it.rad / Math.sin(half) * 1.04;
    cam.position.set(Math.sin(yaw) * Math.cos(pitch) * dist, Math.sin(pitch) * dist, Math.cos(yaw) * Math.cos(pitch) * dist); cam.lookAt(0, 0, 0);
    for (const k in items) items[k].pivot.visible = k === id;
    r.render(scene, cam);
    const x = target.getContext('2d'); x.clearRect(0, 0, w, h); x.drawImage(cv, 0, 0);
    return it.anchors.map(a => { const p = a.v.clone().project(cam); return { name: a.name, x: (p.x + 1) / 2 * w, y: (1 - p.y) / 2 * h }; });
  }
  return { draw, item };
})();

/* ---------- 圖鑑 ---------- */
const catEl = document.getElementById('catGrid');
function fitCanvas(cv) { const b = cv.getBoundingClientRect(), d = Math.min(2, window.devicePixelRatio || 1), w = Math.max(2, Math.round(b.width * d)), h = Math.max(2, Math.round(b.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } }
function renderCat() {
  catEl.innerHTML = CAT_GROUPS.map(g => `<div class="catg"><h3>${esc(g.t)}<small>${esc(g.te)}</small><span>${esc(g.d)}</span></h3><ul>${CAT.filter(c => c.g === g.id).map(c => {
    const n = catLessons(c).length;
    return `<li><button type="button" class="pcard" data-part="${c.id}"><canvas aria-hidden="true"></canvas><b>${esc(c.t)}</b><small>${esc(c.te)}</small><i>${n ? n + ' 課 lessons' : c.soon ? '課程準備中 soon' : '認識零件 intro'}</i></button></li>`;
  }).join('')}</ul></div>`).join('');
}
let catDrawn = false, hoverRaf = 0;
function drawCards() {
  if (catDrawn) return; catDrawn = true;
  const cards = [...catEl.querySelectorAll('.pcard')]; let i = 0;
  const step = () => { const b = cards[i++]; if (!b) return; const c = CAT_BY[b.dataset.part], cv = b.querySelector('canvas'); fitCanvas(cv); try { PG.draw(c.id, cv, c.yaw, c.pitch); } catch (e) { console.error('part', c.id, e); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function redrawCards() { if (!catDrawn) return; catDrawn = false; drawCards(); }
catEl.addEventListener('pointerover', e => {
  if (e.pointerType !== 'mouse' || !catDrawn) return;
  const b = e.target.closest('.pcard'); if (!b || b.dataset.spin) return;
  b.dataset.spin = '1'; const c = CAT_BY[b.dataset.part], cv = b.querySelector('canvas'), t0 = performance.now();
  const tick = now => { if (!b.dataset.spin) { PG.draw(c.id, cv, c.yaw, c.pitch); return; } PG.draw(c.id, cv, c.yaw + (now - t0) / 1000 * .9, c.pitch); requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
  b.addEventListener('pointerleave', () => { delete b.dataset.spin; }, { once: true });
});
catEl.addEventListener('click', e => { const b = e.target.closest('.pcard'); if (b) openPart(b.dataset.part); });

/* ---------- 零件頁 ---------- */
const ppEl = document.getElementById('pp'), ppBody = document.getElementById('ppBody');
let PP = null;      // { id, yaw, pitch, auto, raf }
function codeHtml(src) { return esc(src).replace(/(\/\/[^\n]*)/g, '<i>$1</i>'); }
function partHtml(c) {
  const g = CAT_GROUPS.find(x => x.id === c.g), ls = catLessons(c);
  const pins = (c.pins || []).length ? `<h4>腳位<small>Pins</small></h4><div class="stb"><table><tbody>${c.pins.map(p => `<tr><td class="p">${esc(p[0])}</td><td>${esc(p[1])}</td></tr>`).join('')}</tbody></table></div>` : '';
  const syn = c.syn ? `<h4>基礎語法<small>The basic code</small></h4><div class="stb"><table><tbody>${c.syn.map(s => `<tr><td class="p"><code>${esc(s[0])}</code></td><td>${esc(s[1])}</td></tr>`).join('')}</tbody></table></div>${c.code ? `<pre class="pcode">${codeHtml(c.code)}</pre>` : ''}` : '';
  const note = c.note ? `<p class="pnote">${esc(c.note)}<span>${esc(c.notee)}</span></p>` : '';
  const pre = c.pre ? `<h4>先認識這些<small>First meet</small></h4><p class="pchips">${c.pre.map(id => `<button type="button" class="chip" data-part="${id}">${esc(CAT_BY[id].t)}</button>`).join('')}</p>` : '';
  const lessons = `<h4>有這個零件的課<small>Lessons with this part</small></h4>` + (ls.length ? `<ol class="plessons">${ls.map((l, i) => `<li><a href="#${l.u}-${l.id}" data-golesson="${l.u}-${l.id}"${l.drv ? ` data-drv="${l.drv}"` : ''}><b>${l.id}</b><span>${esc(l.t)}${i === 0 ? '<em>先從這一課 start here</em>' : ''}</span><small>${esc(UNITS.find(u => u.id === l.u).t)} →</small></a></li>`).join('')}</ol><p class="pnote">每一課都和上面照單元順序學的是同一課：一步一步接線、看程式、按執行。<span>Each is the very lesson found in the units above: wire it step by step, read the code, run it.</span></p>` : `<p class="pnote">${esc(c.soon || '課程準備中。')}<span>${esc(c.soone || 'Lessons on the way.')}</span></p>`);
  const ext = c.ext ? c.ext.map(x => `<div class="slink"><a class="btn" href="${esc(x[0])}" target="_blank" rel="noopener">${esc(x[1])} ↗<small>${esc(x[2])}</small></a></div>`).join('') : '';
  return `<header><div><small>${esc(g.t)} · ${esc(g.te)}</small><b id="ppTitle">${esc(c.t)}</b><span>${esc(c.te)}</span></div><button type="button" class="btn" id="ppClose" aria-label="關閉">✕</button></header>
  <div class="ppgrid"><div class="ppview"><canvas id="ppCv" aria-label="${esc(c.t)} 3D"></canvas><p>拖曳可以旋轉<span>drag to turn</span></p></div>
  <div class="ppinfo"><p class="ppd">${esc(c.d)}<span>${esc(c.de)}</span></p>${pins}${syn}${note}${lessons}${ext}${pre}</div></div>`;
}
function ppFrame() {
  if (!PP) return;
  const cv = document.getElementById('ppCv'); if (!cv) return;
  fitCanvas(cv);
  if (PP.auto) PP.yaw += .004;
  const labs = PG.draw(PP.id, cv, PP.yaw, PP.pitch), x = cv.getContext('2d'), d = cv.width / cv.getBoundingClientRect().width;
  const dark = getComputedStyle(document.documentElement).getPropertyValue('--paper').trim().startsWith('#1');
  x.font = `${12 * d}px "Noto Sans TC", sans-serif`; x.textBaseline = 'middle';
  const H = 18 * d, bx = [];
  for (const l of labs) {
    const cx = cv.width / 2, cy = cv.height / 2; let dx = l.x - cx, dy = l.y - cy; const n = Math.hypot(dx, dy) || 1; dx /= n; dy /= n;
    const ex = l.x + dx * 26 * d, ey = l.y + dy * 26 * d, tw = x.measureText(l.name).width + 8 * d;
    bx.push({ l, w: tw, x: Math.max(2, Math.min(cv.width - tw - 2, dx < 0 ? ex - tw : ex)), y: Math.max(2, Math.min(cv.height - H - 2, ey - H / 2)) });
  }
  bx.sort((p, q) => p.y - q.y);                                    // push overlapping labels apart, top to bottom
  for (let i = 1; i < bx.length; i++) for (let j = 0; j < i; j++) { const p = bx[j], q = bx[i]; if (q.x < p.x + p.w + 2 && p.x < q.x + q.w + 2 && q.y < p.y + H + 2) q.y = p.y + H + 2; }
  for (const b of bx) {
    const l = b.l, ax = Math.max(b.x, Math.min(b.x + b.w, l.x)), ay = b.y + H / 2;
    x.strokeStyle = '#c8452e'; x.lineWidth = d; x.beginPath(); x.moveTo(l.x, l.y); x.lineTo(ax, ay); x.stroke();
    x.fillStyle = '#c8452e'; x.beginPath(); x.arc(l.x, l.y, 2.5 * d, 0, 7); x.fill();
    x.fillStyle = dark ? 'rgba(232,229,222,.94)' : 'rgba(43,42,39,.92)'; x.fillRect(b.x, b.y, b.w, H);
    x.fillStyle = dark ? '#141412' : '#fff'; x.fillText(l.name, b.x + 4 * d, ay);
  }
  PP.raf = requestAnimationFrame(ppFrame);
}
function openPart(id, quiet) {
  const c = CAT_BY[id]; if (!c) return;
  if (PP) cancelAnimationFrame(PP.raf);
  ppBody.innerHTML = partHtml(c); ppEl.hidden = false; document.body.classList.add('ppopen'); ppBody.scrollTop = 0;
  PP = { id, yaw: c.yaw, pitch: c.pitch, auto: true, raf: 0 };
  const cv = document.getElementById('ppCv'); let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: PP.yaw, pitch: PP.pitch }; PP.auto = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; PP.yaw = drag.yaw - (e.clientX - drag.x) * .01; PP.pitch = Math.max(-1.35, Math.min(1.35, drag.pitch + (e.clientY - drag.y) * .01)); });
  const end = () => { drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  if (!quiet) try { history.replaceState(null, '', '#P-' + id); } catch (e) {}
  PP.raf = requestAnimationFrame(ppFrame);
  document.getElementById('ppClose').focus({ preventScroll: true });
}
function closePart(keepHash) {
  if (!PP) return; cancelAnimationFrame(PP.raf); PP = null; ppEl.hidden = true; document.body.classList.remove('ppopen'); ppBody.innerHTML = '';
  if (!keepHash) Lab.setHash();
}
ppEl.addEventListener('click', e => {
  if (e.target === ppEl || e.target.closest('#ppClose')) { closePart(); return; }
  const ch = e.target.closest('[data-part]'); if (ch) { openPart(ch.dataset.part); return; }
  const a = e.target.closest('[data-golesson]');
  if (a) {
    e.preventDefault();
    const drv = a.dataset.drv; closePart(true);
    try { history.replaceState(null, '', '#' + a.dataset.golesson); } catch (err) { location.hash = a.dataset.golesson; }
    Lab.applyHash(Lab.fromHash());
    if (drv && drv !== Lab.driver()) { Lab.setDriver(drv); Lab.renderDrvPick(); }
    Lab.setHash();
    document.getElementById('app').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && PP) closePart(); });

renderCat();
if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); drawCards(); } }, { rootMargin: '600px' }); io.observe(catEl); } else drawCards();
let catRz = 0; window.addEventListener('resize', () => { clearTimeout(catRz); catRz = setTimeout(redrawCards, 250); });
{ const m = /^#P-(\w+)$/.exec(location.hash); if (m && CAT_BY[m[1]]) { drawCards(); openPart(m[1], true); } }
window.addEventListener('hashchange', () => { const m = /^#P-(\w+)$/.exec(location.hash); if (m && CAT_BY[m[1]]) openPart(m[1], true); });
