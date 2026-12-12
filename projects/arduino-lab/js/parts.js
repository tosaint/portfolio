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
    ext: [['../uno-rover/', 'Work 017 Arduino 循線避障車', '接下來：循線的五個階段 next: line following in five stages']],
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

  { id: 'led', g: 'out', type: 'led', t: 'LED', te: 'LED', spec: { a: 'c15', k: 'c14', color: 'red', clear: true }, yaw: .35, pitch: .3, zoom: 1.0,
    anat: [['透鏡', 'lens'], ['晶片', 'chip'], ['反射杯', 'cup'], ['金線', 'wire'], ['陰極支架（大片）', 'anvil'], ['陽極支架（小片）', 'post'], ['平邊＝－', 'flat'], ['長腳＝＋', 'legA'], ['短腳＝－', 'legK']],
    d: '通電會發光的零件，有方向：長腳是 ＋（接訊號那一邊），短腳是 －（往 GND）。接反不會亮。一定要串一顆 220Ω 電阻限流。', de: 'It lights when current flows, and has a direction: the long leg is + (the signal side) and the short leg − (toward GND). Reversed, it stays dark. It always needs a 220Ω resistor in series.',
    pins: [['長腳 ＋', '接 Arduino 的腳位（經電阻） to the Arduino pin, through the resistor'], ['短腳 －', '往 GND toward GND']],
    syn: [['pinMode(7, OUTPUT);', '把 D7 設成輸出 make D7 an output'], ['digitalWrite(7, HIGH);', '送出 5V：亮 5V out, on'], ['delay(500);', '等 0.5 秒 wait half a second'], ['analogWrite(9, 128);', '有 ~ 的腳：亮度 0～255 brightness on a ~ pin']],
    code: 'void setup() {\n  pinMode(7, OUTPUT);\n}\nvoid loop() {\n  digitalWrite(7, HIGH);   // 亮\n  delay(500);\n  digitalWrite(7, LOW);    // 暗\n  delay(500);\n}',
    story: { t: '藍光 LED：科學做得出來，工程讓它普及', te: 'The blue LED: science made it possible, engineering made it common',
      p: ['紅光和綠光的 LED 很早就有了，藍光卻卡了將近三十年。少了藍光，就湊不出白光，LED 只能當指示燈，沒辦法拿來照明。',
        '名古屋大學的赤崎勇和天野浩，在 1980 年代後期先做出品質夠好的氮化鎵晶體，再用電子束照射做出發光需要的 p 型材料。他們證明了「藍光 LED 做得出來」。可是發出來的光很弱，電子束一次只能處理一小塊，沒辦法大量生產。',
        '中村修二當時是德島一家小公司（日亞化學）的工程師，沒有博士學位。他自己動手改造設備，做出「雙氣流」的長晶爐，讓晶體長得又均勻又穩定；又發現只要加熱處理，不用電子束，就能得到 p 型材料。這兩個改良讓藍光 LED 可以一爐一爐地量產。1993 年，日亞推出高亮度的藍光 LED 商品。',
        '2014 年，三個人一起得到諾貝爾物理獎。科學問的是「做不做得出來、為什麼」；工程問的是「能不能穩定、便宜、大量地做出來」。少了前者不知道往哪裡走，少了後者它進不了每個人的家。現在手機螢幕、白光燈泡裡的 LED，都是從這裡來的。'],
      pe: ['Red and green LEDs had long existed, but blue stayed out of reach for nearly thirty years. Without blue there is no white, and LEDs could only be indicator lamps, not lighting.',
        'At Nagoya University, Isamu Akasaki and Hiroshi Amano first grew gallium nitride crystals of good enough quality in the late 1980s, then made the p-type material light needs by irradiating it with an electron beam. They showed that a blue LED could be made. But its light was weak, and an electron beam treats only a small area at a time, which is no way to mass-produce.',
        'Shuji Nakamura was then an engineer without a doctorate at Nichia, a small company in Tokushima. He rebuilt his own equipment into a two-flow growth reactor that gave uniform, repeatable crystals, and found that plain heating, with no electron beam, also produced p-type material. Those two improvements let blue LEDs be made batch after batch. In 1993 Nichia put a high-brightness blue LED on sale.',
        'In 2014 the three shared the Nobel Prize in Physics. Science asks whether a thing can be done and why; engineering asks whether it can be done reliably, cheaply and in quantity. Without the first there is no direction; without the second it never reaches every home. The LEDs in phone screens and white bulbs all come from here.'],
      ask: ['想一想：你接線時「接得亮一次」和「每次都接得亮」，差在哪裡？', 'Think: what separates lighting your LED once from lighting it every time?'],
      src: [['諾貝爾獎官方新聞稿 Nobel Prize press release, 2014', 'https://www.nobelprize.org/prizes/physics/2014/press-release/']] },
    more: [
      { t: '構造：從外到內', te: 'Inside, from the outside in',
        tb: [['環氧樹脂外殼', '透明或帶顏色的塑膠，把裡面封起來保護；圓頂的部分像透鏡，把光往前集中。', 'Epoxy case and lens: seals and protects the inside; the dome gathers light forward.'],
          ['晶片', '真正發光的地方，比芝麻還小。電流流過時，材料決定它發出什麼顏色。', 'Chip: the part that actually glows, smaller than a sesame seed; its material sets the colour.'],
          ['反射杯', '晶片坐在一個小碗裡，把往旁邊跑的光反射到前面。', 'Reflector cup: a tiny bowl under the chip that throws sideways light forward.'],
          ['金線', '比頭髮還細的線，從陽極支架接到晶片頂端。', 'Bond wire: finer than a hair, from the anode post to the top of the chip.'],
          ['陰極支架（大片）', '較大、上面有反射杯的那片金屬，連到短腳（－）。', 'Anvil: the larger frame holding the cup, joined to the short leg (−).'],
          ['陽極支架（小片）', '較小的那片金屬，連到長腳（＋）。', 'Post: the smaller frame, joined to the long leg (+).'],
          ['平邊', '底座的圓環有一邊被切平，那一邊是陰極（－）。', 'Flat spot: the rim is cut flat on the cathode (−) side.']] },
      { t: '怎麼判斷正負極', te: 'Telling + from −',
        tb: [['1　看腳長', '長腳＝＋（陽極 anode），短腳＝－（陰極 cathode）。最快，但腳剪過或彎過就看不出來。', 'Leg length: long is +, short is −. Quickest, but useless once the legs are trimmed.'],
          ['2　看平邊', '摸底座的圓環，切平的那一邊是 －。腳剪短了也看得出來。', 'Flat spot: the flattened side of the rim is −. Works even with trimmed legs.'],
          ['3　看裡面', '對著光看透明的 LED：大片、有反射杯的是 －，小片是 ＋。大多數 LED 是這樣，少數不同，最好和前兩種一起確認。', 'Look inside: against the light, the large frame with the cup is −, the small one +. True of most LEDs, so confirm with 1 or 2.'],
          ['4　接上去試', '三用電表轉到二極體檔，紅棒、黑棒各碰一腳：LED 微亮或有讀數時，紅棒那一腳是 ＋。在 Arduino 上接反只是不亮，反過來插就好。', 'Test it: on a multimeter’s diode setting, the LED glows faintly when the red probe is on +. Reversed on an Arduino it simply stays dark; turn it round.']] },
      { t: '為什麼一定要串電阻', te: 'Why it always needs a resistor',
        p: ['LED 一旦導通，電流會一直往上衝，自己停不下來，幾秒內就燒掉。電阻把電流限制在安全範圍。紅光 LED 大約吃掉 2V，剩下的 3V 落在電阻上：3V ÷ 220Ω ≈ 14 mA，比 5 mm LED 常見的上限 20 mA 小，亮度也夠。',
          'Once an LED conducts, its current keeps climbing and it burns out within seconds. The resistor holds the current down. A red LED takes about 2 V, leaving 3 V across the resistor: 3 V ÷ 220 Ω ≈ 14 mA, under the usual 20 mA limit of a 5 mm LED and still bright.'],
        tb: [['紅、黃', '約 1.8～2.2 V', 'Red, yellow: about 1.8–2.2 V'], ['綠', '約 2.0～3.2 V（看材料）', 'Green: about 2.0–3.2 V, by material'], ['藍、白', '約 3.0～3.4 V', 'Blue, white: about 3.0–3.4 V']], th: ['顏色 colour', '大約吃掉的電壓 forward voltage'] },
    ],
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

/* ---------- 照零件學的路：三層 ----------
   第 1 層 認識零件（一個零件＋一個指令）、第 2 層 兩兩組合（一個輸入＋一個輸出）、第 3 層 小專題。
   每一筆都指到現有的課 [單元, 課號]；要重新對應時只改這裡。 */
const PATH = ['uno', 'bb', 'led', 'buzzer', 'btn', 'pot', 'ldr', 'servo', 'hc', 'mot', 'ir'];
const PATH_L1 = {
  uno: [['U0', '0-1'], ['U0', '0-2'], ['U0', '0-3'], ['U0', '0-4'], ['U1', '1-0'], ['U1', '1-1'], ['U1', '1-2'], ['U1', '1-3']],
  bb: [['U2', '2-0'], ['U2', '2-1']], wire: [['U2', '2-0'], ['U2', '2-1']], res: [['U2', '2-0']],
  led: [['U2', '2-0'], ['U2', '2-2'], ['U2', '2-3'], ['U2', '2-4']],
  buzzer: [['U2', '2-5']],
  btn: [['U3', '3-1']],
  pot: [['U7', '7-3']],
  ldr: [['U7', '7-1']],
  servo: [['U4', '4-0'], ['U4', '4-1']],
  hc: [['U5', '5-0']],
  mot: [['U6', '6-0'], ['U6', '6-1', 'l298n'], ['U6', '6-1', 'l293d'], ['U8', '8-3']],
  ir: [['U8', '8-1'], ['U8', '8-2']],
  bat: [['U6', '6-0']], drv: [['U6', '6-0'], ['U6', '6-1', 'l298n']], l293: [['U6', '6-1', 'l293d']],
};
const PATH_L2 = [      // [輸入, 輸出, 單元, 課]
  ['btn', 'buzzer', 'U3', '3-2'], ['btn', 'led', 'U3', '3-3'], ['btn', 'servo', 'U4', '4-2'], ['btn', 'servo', 'U4', '4-3'],
  ['pot', 'led', 'U7', '7-5'], ['pot', 'servo', 'U7', '7-4'], ['ldr', 'led', 'U7', '7-2'],
  ['hc', 'buzzer', 'U5', '5-1'], ['hc', 'led', 'U5', '5-2'], ['hc', 'mot', 'U6', '6-3'], ['ir', 'mot', 'U8', '8-4'],
];
const PATH_L3 = [      // [用到的零件, 單元, 課]
  [['led', 'buzzer'], 'U2', '2-6'], [['btn', 'servo', 'led', 'buzzer'], 'U4', '4-4'],
  [['hc', 'buzzer', 'led'], 'U5', '5-3'], [['hc', 'servo', 'led', 'buzzer'], 'U5', '5-4'],
  [['mot', 'led', 'buzzer'], 'U6', '6-2'], [['hc', 'mot', 'led', 'buzzer'], 'U6', '6-4'],
];
const PATH_ALIAS = { drv: 'mot', l293: 'mot', bat: 'mot' };      // 驅動板和電池跟著馬達的組合與專題
function lessonOf(u, id) { return ((u === 'U6' ? U6_BASE : UNIT_LESSONS[u]) || []).find(l => l.id === id); }
function partLayers(pid) {
  const mk = (u, id, drv, note) => { const l = lessonOf(u, id); return l ? { u, id, drv, t: drv === 'l293d' ? l.t.replace('L298N', 'L293D') : l.t, note } : null; };
  const q = PATH_ALIAS[pid] || pid;
  return [
    (PATH_L1[pid] || []).map(([u, id, drv]) => mk(u, id, drv, drv === 'l293d' ? 'L293D 版' : drv === 'l298n' && pid === 'mot' ? 'L298N 版' : '')),
    PATH_L2.filter(c => c[0] === q || c[1] === q).map(c => mk(c[2], c[3], null, '＋' + CAT_BY[c[0] === q ? c[1] : c[0]].t.replace(/^(SG90 |有源|TT 減速)/, ''))),
    PATH_L3.filter(c => c[0].includes(q)).map(c => mk(c[1], c[2])),
  ].map(a => a.filter(Boolean));
}
const LAYER_NAME = [['認識零件', 'Meet it'], ['兩兩組合', 'Pair it'], ['小專題', 'Projects']];
function catLessons(c) { return partLayers(c.id).flat(); }
/* 目前這一課屬於哪個零件：照路上的順序，先找第 1 層，再找第 2、3 層 */
function partOfLesson(u, id) {
  for (let k = 0; k < 3; k++) for (const pid of PATH) if (partLayers(pid)[k].some(l => l.u === u && l.id === id)) return pid;
  return null;
}
function lessonLink(l, i, cls) { const wk = weekOf(l.id); return `<a class="${cls}" href="#${l.u}-${l.id}" data-golesson="${l.u}-${l.id}"${l.drv ? ` data-drv="${l.drv}"` : ''} title="${weekTag(l.id)[0]}"><b>${l.id}</b>${esc(l.t)}${l.note ? `<em>${esc(l.note)}</em>` : ''}${wk.core ? '' : '<em class="x">延伸</em>'}</a>`; }
function goLesson(a) {
  const drv = a.dataset.drv;
  try { history.replaceState(null, '', '#' + a.dataset.golesson); } catch (err) { location.hash = a.dataset.golesson; }
  Lab.applyHash(Lab.fromHash());
  if (drv && drv !== Lab.driver()) { Lab.setDriver(drv); Lab.renderDrvPick(); }
  Lab.setHash();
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
    if (c.anat) for (const m of [o.group]) m.traverse(x => { if (x.isSprite) x.visible = false; });
    for (const [name, key] of c.anat || []) { const p = o.anat && o.anat[key]; if (p) anchors.push({ name, v: new THREE.Vector3(p.x, p.y, p.z).sub(ctr) }); }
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
    const dist = it.rad / Math.sin(half) * 1.04 * (it.c.zoom || 1);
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
    const no = PATH.indexOf(c.id) + 1;
    return `<li><button type="button" class="pcard" data-part="${c.id}"><canvas aria-hidden="true"></canvas><b>${no ? `<span>${no}</span>` : ''}${esc(c.t)}</b><small>${esc(c.te)}</small><i>${n ? n + ' 課 lessons' : c.soon ? '課程準備中 soon' : '認識零件 intro'}</i></button></li>`;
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
function moreHtml(c) {
  return (c.more || []).map(m => `<div class="pmore"><h5>${esc(m.t)}<small>${esc(m.te)}</small></h5>${m.p ? `<p>${esc(m.p[0])}<span>${esc(m.p[1])}</span></p>` : ''}${m.tb ? `<div class="stb"><table>${m.th ? `<thead><tr><th>${esc(m.th[0])}</th><th>${esc(m.th[1])}</th></tr></thead>` : ''}<tbody>${m.tb.map(r => `<tr><td class="p">${esc(r[0])}</td><td>${esc(r[1])}<span>${esc(r[2])}</span></td></tr>`).join('')}</tbody></table></div>` : ''}</div>`).join('');
}
function storyHtml(c) {
  const st = c.story; if (!st) return '';
  return `<details class="pstory" open><summary>故事<small>Story</small><b>${esc(st.t)}</b></summary>${st.p.map((t, i) => `<p>${esc(t)}<span>${esc(st.pe[i])}</span></p>`).join('')}${st.ask ? `<p class="ask">${esc(st.ask[0])}<span>${esc(st.ask[1])}</span></p>` : ''}${(st.src || []).map(x => `<p class="src"><a href="${esc(x[1])}" target="_blank" rel="noopener">${esc(x[0])} ↗</a></p>`).join('')}</details>`;
}
function partHtml(c) {
  const g = CAT_GROUPS.find(x => x.id === c.g), ls = catLessons(c);
  const pins = (c.pins || []).length ? `<h4>腳位<small>Pins</small></h4><div class="stb"><table><tbody>${c.pins.map(p => `<tr><td class="p">${esc(p[0])}</td><td>${esc(p[1])}</td></tr>`).join('')}</tbody></table></div>` : '';
  const syn = c.syn ? `<h4>基礎語法<small>The basic code</small></h4><div class="stb"><table><tbody>${c.syn.map(s => `<tr><td class="p"><code>${esc(s[0])}</code></td><td>${esc(s[1])}</td></tr>`).join('')}</tbody></table></div>${c.code ? `<pre class="pcode">${codeHtml(c.code)}</pre>` : ''}` : '';
  const note = c.note ? `<p class="pnote">${esc(c.note)}<span>${esc(c.notee)}</span></p>` : '';
  const pre = c.pre ? `<h4>先認識這些<small>First meet</small></h4><p class="pchips">${c.pre.map(id => `<button type="button" class="chip" data-part="${id}">${esc(CAT_BY[id].t)}</button>`).join('')}</p>` : '';
  const lay = partLayers(c.id);
  const lessons = ls.length ? lay.map((g, k) => g.length ? `<h4>${k + 1}　${LAYER_NAME[k][0]}<small>${LAYER_NAME[k][1]}</small></h4><ol class="plessons">${g.map((l, i) => `<li>${lessonLink(l, i, '')}</li>`).join('')}</ol>` : '').join('') + `<p class="pnote">每一課都和照單元學的是同一課：一步一步接線、看程式、按執行。<span>Each is the very lesson found in the units: wire it step by step, read the code, run it.</span></p>`
    : `<h4>課<small>Lessons</small></h4><p class="pnote">${esc(c.soon || '課程準備中。')}<span>${esc(c.soone || 'Lessons on the way.')}</span></p>`;
  const story = storyHtml(c);
  const ext = c.ext ? c.ext.map(x => `<div class="slink"><a class="btn" href="${esc(x[0])}" target="_blank" rel="noopener">${esc(x[1])} ↗<small>${esc(x[2])}</small></a></div>`).join('') : '';
  return `<header><div><small>${esc(g.t)} · ${esc(g.te)}</small><b id="ppTitle">${esc(c.t)}</b><span>${esc(c.te)}</span></div><button type="button" class="btn" id="ppClose" aria-label="關閉">✕</button></header>
  <div class="ppgrid"><div class="ppview"><canvas id="ppCv" aria-label="${esc(c.t)} 3D"></canvas><p>拖曳可以旋轉<span>drag to turn</span></p></div>
  <div class="ppinfo"><p class="ppd">${esc(c.d)}<span>${esc(c.de)}</span></p>${pins}${moreHtml(c)}${story}${syn}${note}${lessons}${ext}${pre}</div></div>`;
}
function viewFrame(PP, cv) {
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
}
function ppFrame() { if (!PP) return; const cv = document.getElementById('ppCv'); if (!cv) return; viewFrame(PP, cv); PP.raf = requestAnimationFrame(ppFrame); }
let SCV = null;      // the viewer inside the part card of the chooser
function scFrame() {
  if (!SCV) return; const cv = document.getElementById('scCv'); if (!cv || !cv.isConnected) { SCV = null; return; }
  const r = cv.getBoundingClientRect(); if (r.width && r.bottom > 0 && r.top < innerHeight && !PP) viewFrame(SCV, cv);
  SCV.raf = requestAnimationFrame(scFrame);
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
  if (a) { e.preventDefault(); closePart(true); goLesson(a); document.getElementById('app').scrollIntoView({ behavior: 'smooth', block: 'start' }); }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape' && PP) closePart(); });

/* ---------- 最上面：照零件／照單元 ---------- */
const stripEl = document.getElementById('pstrip'), pathEl = document.getElementById('ppath'), entryEl = document.getElementById('entrySeg');
let ENTRY = 'part', SEL = null;
try { if (localStorage.getItem('lab-entry') === 'unit') ENTRY = 'unit'; } catch (e) {}
function syncSel() { const w = Lab.where(); if (w.id && !partLayers(SEL || PATH[0]).flat().some(l => l.u === w.u && l.id === w.id)) SEL = partOfLesson(w.u, w.id) || SEL; }
function renderEntry() {
  entryEl.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.entry === ENTRY)));
  document.getElementById('units').hidden = ENTRY !== 'unit';
  document.getElementById('weeks').hidden = ENTRY !== 'unit';
  document.getElementById('ulist').hidden = ENTRY !== 'unit';
  document.getElementById('byPart').hidden = ENTRY !== 'part';
  if (ENTRY === 'part') { drawStrip(); if (SEL) syncSel(); renderPath(); } else if (document.getElementById('weeks').innerHTML) renderWeeks();
}
function renderStrip() {
  stripEl.innerHTML = PATH.map((id, i) => { const c = CAT_BY[id]; return `<li><button type="button" data-sel="${id}" aria-pressed="false"><canvas aria-hidden="true"></canvas><i>${i + 1}</i><b>${esc(c.t.replace(/^(SG90 |有源|TT 減速|循線)/, '').replace('感測器', ''))}</b></button></li>`; }).join('');
}
let stripDrawn = false;
function drawStrip() {
  if (stripDrawn || stripEl.closest('[hidden]')) return; stripDrawn = true;
  const bs = [...stripEl.querySelectorAll('button')]; let i = 0;
  const step = () => { const b = bs[i++]; if (!b) return; const c = CAT_BY[b.dataset.sel], cv = b.querySelector('canvas'); fitCanvas(cv); try { PG.draw(c.id, cv, c.yaw, c.pitch); } catch (e) { console.error('part', c.id, e); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
}
function renderPath() {
  const w = Lab.where();
  if (!SEL) SEL = (w.id && partOfLesson(w.u, w.id)) || PATH[0];
  stripEl.querySelectorAll('button').forEach(b => { const on = b.dataset.sel === SEL; b.setAttribute('aria-pressed', String(on)); if (on && stripEl.scrollWidth > stripEl.clientWidth) { const r = b.getBoundingClientRect(), R = stripEl.getBoundingClientRect(); if (r.left < R.left || r.right > R.right) stripEl.scrollLeft += r.left - R.left - 16; } });
  const c = CAT_BY[SEL], lay = partLayers(SEL), cur = l => l.u === w.u && l.id === w.id && (!l.drv || l.drv === Lab.driver());
  if (pathEl.dataset.sel === SEL + Lab.driver()) {      // same part: only move the mark of the current lesson
    pathEl.querySelectorAll('a[data-golesson]').forEach(a => { const [u, ...r] = a.dataset.golesson.split('-'); a.classList.toggle('on', cur({ u, id: r.join('-'), drv: a.dataset.drv })); });
    return;
  }
  pathEl.dataset.sel = SEL + Lab.driver();
  const chips = k => lay[k].map((l, i) => lessonLink(l, i, 'chip' + (cur(l) ? ' on' : ''))).join('');
  const sec = (n, t, te, hint, body) => body ? `<section class="sc"><h4><i>${n}</i>${t}<small>${te}</small></h4>${hint ? `<p class="sch">${hint}</p>` : ''}${body}</section>` : '';
  const pins = (c.pins || []).length ? `<div class="stb"><table><tbody>${c.pins.map(p => `<tr><td class="p">${esc(p[0])}</td><td>${esc(p[1])}</td></tr>`).join('')}</tbody></table></div>` : '';
  const code = c.syn ? `<div class="stb"><table><tbody>${c.syn.map(x => `<tr><td class="p"><code>${esc(x[0])}</code></td><td>${esc(x[1])}</td></tr>`).join('')}</tbody></table></div>${c.code ? `<pre class="pcode">${codeHtml(c.code)}</pre>` : ''}` : c.note ? `<p class="pnote">${esc(c.note)}<span>${esc(c.notee)}</span></p>` : '';
  const none = !lay.flat().length ? `<p class="pnote">${esc(c.soon || '課程準備中。')}<span>${esc(c.soone || '')}</span></p>` : '';
  const ext = (c.ext || []).map(x => `<p class="pnote"><a href="${esc(x[0])}" target="_blank" rel="noopener">${esc(x[1])} ↗</a>　${esc(x[2] || '')}</p>`).join('');
  const pre = c.pre ? `<p class="scpre">先認識這些 First meet：${c.pre.map(id => `<button type="button" class="chip" data-sel="${PATH.includes(id) ? id : ''}" data-part="${id}">${esc(CAT_BY[id].t)}</button>`).join('')}</p>` : '';
  let n = 0;
  pathEl.innerHTML = `<div class="phd"><b><i>${PATH.indexOf(SEL) + 1}</i>${esc(c.t)}<small>${esc(c.te)}</small></b><span class="scway">照順序往下：先認識零件，再寫程式、接線、組合 <small>Top to bottom: the part, its code, wiring, pairing</small></span></div>` +
    `<section class="sc"><h4><i>${++n}</i>認識這個零件<small>Meet the part</small></h4><div class="scmeet"><div class="ppview"><canvas id="scCv" aria-label="${esc(c.t)} 3D"></canvas><p>拖曳可以旋轉<span>drag to turn</span></p></div><div class="scinfo"><p class="ppd">${esc(c.d)}<span>${esc(c.de)}</span></p>${pins}${pre}</div></div>${moreHtml(c) ? `<div class="scmore">${moreHtml(c)}</div>` : ''}${storyHtml(c)}</section>` +
    sec(++n, '最基礎的程式', 'Its basic code', '', code) +
    (lay[0].length ? sec(++n, '動手接線', 'Wire it', '一個零件＋一個指令。點一課，下面的實驗室就換成那一課。 One part, one command. Pick a lesson and the lab below switches to it.', `<p class="scl">${chips(0)}</p>`) : '') +
    (lay[1].length ? sec(++n, '和別的零件組合', 'Pair it', '一個輸入＋一個輸出。 One input with one output.', `<p class="scl">${chips(1)}</p>`) : '') +
    (lay[2].length ? sec(++n, '小專題', 'Projects', '三個以上的零件一起用。 Three parts or more together.', `<p class="scl">${chips(2)}</p>`) : '') + none + ext;
  if (SCV) cancelAnimationFrame(SCV.raf);
  SCV = { id: SEL, yaw: c.yaw, pitch: c.pitch, auto: true, raf: 0 };
  const cv = document.getElementById('scCv'); let drag = null;
  cv.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, yaw: SCV.yaw, pitch: SCV.pitch }; SCV.auto = false; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => { if (!drag) return; SCV.yaw = drag.yaw - (e.clientX - drag.x) * .01; SCV.pitch = Math.max(-1.35, Math.min(1.35, drag.pitch + (e.clientY - drag.y) * .01)); });
  const end = () => { drag = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
  SCV.raf = requestAnimationFrame(scFrame);
}
stripEl.addEventListener('click', e => {
  const b = e.target.closest('[data-sel]'); if (!b) return;
  SEL = b.dataset.sel; renderPath();
  const first = pathEl.querySelector('[data-golesson]'), w = Lab.where();      // picking a part opens its first lesson, unless the lab is already on one of its lessons
  if (first && !pathEl.querySelector('.chip.on')) { goLesson(first); }
  void w;
});
pathEl.addEventListener('click', e => {
  const p = e.target.closest('[data-part]'); if (p) { if (p.dataset.sel) { SEL = p.dataset.sel; renderPath(); renderCrumb(); pathEl.scrollIntoView({ behavior: 'smooth', block: 'start' }); } else openPart(p.dataset.part); return; }
  const a = e.target.closest('[data-golesson]');
  if (a) { e.preventDefault(); goLesson(a); setChoose(false); }      // a lesson is chosen: fold the chooser back into one line
});
entryEl.addEventListener('click', e => { const b = e.target.closest('[data-entry]'); if (!b) return; ENTRY = b.dataset.entry; try { localStorage.setItem('lab-entry', ENTRY); } catch (err) {} renderEntry(); renderCrumb(); });
/* 照單元：這四週上什麼 */
const weeksEl = document.getElementById('weeks');
function renderWeeks() {
  const w = Lab.where(), chip = id => { const u = 'U' + id[0], l = lessonOf(u, id); return l ? lessonLink({ u, id, t: l.t }, 0, 'chip' + (w.u === u && w.id === id ? ' on' : '')) : ''; };
  weeksEl.innerHTML = `<details${weeksEl.dataset.open === '1' ? ' open' : ''}><summary>這四週上什麼<small>The four weeks</small></summary>` + WEEKS.map(k =>
    `<div class="prow"><span>第 ${k.w} 週　${esc(k.t)}<small>${esc(k.te)}</small></span><p>${k.core.map(chip).join('')}<i>延伸 Extra</i>${k.ext.map(chip).join('')}</p></div>`).join('') +
    `<div class="prow"><span>之後<small>Afterwards</small></span><p><i>延伸 Extra</i>第 6、7、8 單元：TT 馬達、光敏電阻與可變電阻、循線感測器與兩顆馬達。課後自己練習。<small>Units 6 to 8, the TT motor, the light and knob sensors, and the line sensor with two motors, for practice after class.</small></p></div></details>`;
}
weeksEl.addEventListener('click', e => { const a = e.target.closest('[data-golesson]'); if (a) { e.preventDefault(); goLesson(a); setChoose(false); } });
weeksEl.addEventListener('toggle', e => { if (e.target.tagName === 'DETAILS') weeksEl.dataset.open = e.target.open ? '1' : '0'; }, true);
/* ---------- 選課收成一行：目前在哪一課、換課、上一課／下一課 ---------- */
const chooserEl = document.getElementById('chooser'), ulistEl = document.getElementById('ulist');
let CHOOSE = true;          // a link straight to a lesson opens with the chooser folded (set in labReady)
function lessonSeq() {
  const w = Lab.where();
  if (ENTRY === 'part' && SEL) return partLayers(SEL).flat();
  return ((w.u === 'U6' ? U6_BASE : UNIT_LESSONS[w.u]) || []).map(l => ({ u: w.u, id: l.id, t: l.t }));
}
function seqIndex(seq) { const w = Lab.where(); let i = seq.findIndex(l => l.u === w.u && l.id === w.id && (!l.drv || l.drv === Lab.driver())); if (i < 0) i = seq.findIndex(l => l.u === w.u && l.id === w.id); return i; }
function goTo(l) { const a = document.createElement('a'); a.dataset.golesson = l.u + '-' + l.id; if (l.drv) a.dataset.drv = l.drv; goLesson(a); }
function renderUlist() {
  const w = Lab.where(), un = UNITS.find(u => u.id === w.u), ls = (w.u === 'U6' ? U6_BASE : UNIT_LESSONS[w.u]) || [];
  ulistEl.innerHTML = `<div class="phd"><b><i>${w.u}</i>${esc(un ? un.t : '')}<small>${esc(un ? un.te : '')}</small></b></div><div class="prow"><span>這個單元的課<small>Lessons</small></span><p>${ls.map((l, i) => lessonLink({ u: w.u, id: l.id, t: l.t }, i, 'chip' + (l.id === w.id ? ' on' : ''))).join('')}</p></div>`;
}
function renderCrumb() {
  const w = Lab.where(), seq = lessonSeq(), i = seqIndex(seq), un = UNITS.find(u => u.id === w.u);
  const les = w.id && lessonOf(w.u, w.id);
  document.getElementById('crumbA').textContent = ENTRY === 'part' && SEL ? `${PATH.indexOf(SEL) + 1}　${CAT_BY[SEL].t}` : `${w.u}　${un ? un.t : ''}`;
  document.getElementById('crumbB').textContent = w.ch ? `延伸挑戰　${w.ch}` : les ? `${w.id}　${les.t}` : '';
  document.getElementById('crumbI').textContent = CHOOSE ? '收起選單 ▴' : '換一課 ▾';
  document.getElementById('crumbT').setAttribute('aria-expanded', String(CHOOSE));
  document.getElementById('crumbP').disabled = i <= 0; document.getElementById('crumbN').disabled = i < 0 || i >= seq.length - 1;
  chooserEl.hidden = !CHOOSE;
  const q = document.getElementById('crumbQ'); q.hidden = !(ENTRY === 'part' && SEL); if (!q.hidden) { q.title = `認識 ${CAT_BY[SEL].t} About this part`; q.innerHTML = `ⓘ<small>認識${esc(CAT_BY[SEL].t.replace(/^(SG90 |有源|TT 減速|循線|Arduino )/, '').replace(/(感測器)$/, ''))}</small>`; }
  if (CHOOSE && ENTRY === 'unit') renderUlist();
}
function setChoose(on) { CHOOSE = on; renderCrumb(); if (on) { stripDrawn = false; drawStrip(); } }
document.getElementById('crumbT').addEventListener('click', () => setChoose(!CHOOSE));
document.getElementById('crumbP').addEventListener('click', () => { const seq = lessonSeq(), i = seqIndex(seq); if (i > 0) goTo(seq[i - 1]); });
document.getElementById('crumbN').addEventListener('click', () => { const seq = lessonSeq(), i = seqIndex(seq); if (i >= 0 && i < seq.length - 1) goTo(seq[i + 1]); });
ulistEl.addEventListener('click', e => { const a = e.target.closest('[data-golesson]'); if (a) { e.preventDefault(); goLesson(a); setChoose(false); } });
/* ---------- 這一課的零件：隨課程換，點了開零件頁；下方的圖鑑同時標出來 ---------- */
const lpartsEl = document.getElementById('lparts');
const TYPE_CAT = { hc: 'hc', buzzer: 'buzzer', led: 'led', res: 'res', servo: 'servo', btn: 'btn', ldr: 'ldr', pot: 'pot', drv: 'drv', l293: 'l293', mot: 'mot', bat: 'bat', ir: 'ir' };
function lessonParts(u, id) {      // { ids: parts on the board in this lesson, fresh: the ones this lesson brings in }
  const ls = UNIT_LESSONS[u] || [], on = new Map(), before = new Set(), seen = new Set(), fresh = new Set(); let wires = false;
  for (const l of ls) {
    const cur = l.id === id;
    if (cur) on.forEach(t => before.add(t));
    for (const st of l.steps) {
      for (const a of st.remove || []) on.delete(a);
      for (const a of st.add || []) { if (PARTS[a]) on.set(a, PARTS[a].type); else if (WIRES[a] && cur) wires = true; }
      if (cur) on.forEach(t => seen.add(t));
    }
    if (cur) break;
  }
  seen.forEach(t => { if (!before.has(t)) fresh.add(TYPE_CAT[t]); });
  const ids = new Set(['uno']);
  if (u !== 'U0' && u !== 'U1') ids.add('bb');
  if (seen.size || wires) ids.add('wire');
  seen.forEach(t => { if (TYPE_CAT[t]) ids.add(TYPE_CAT[t]); });
  const order = c => { const i = PATH.indexOf(c); return i < 0 ? 50 + CAT.findIndex(x => x.id === c) : i; };
  return { ids: [...ids].sort((a, b) => order(a) - order(b)), fresh };
}
let lpartsKey = '';
function renderLessonParts() {
  const w = Lab.where();
  if (!w.id) { lpartsEl.hidden = true; lpartsKey = ''; catEl.querySelectorAll('.pcard.now').forEach(b => b.classList.remove('now')); return; }
  const key = w.u + w.id + Lab.driver(); if (key === lpartsKey) return; lpartsKey = key;
  const { ids, fresh } = lessonParts(w.u, w.id);
  lpartsEl.hidden = false;
  lpartsEl.innerHTML = `<b>這一課的零件<small>Parts in this lesson · 點一下看說明 tap for details</small></b><ul>${ids.map(id => `<li><button type="button" data-part="${id}"${fresh.has(id) ? ' class="new"' : ''}><canvas aria-hidden="true"></canvas><span>${esc(CAT_BY[id].t.replace(/^(SG90 |有源|TT 減速|循線)/, '').replace(/(感測器|馬達驅動板|驅動晶片| 電池盒)$/, ''))}</span>${fresh.has(id) ? '<i>新</i>' : ''}</button></li>`).join('')}</ul>`;
  const bs = [...lpartsEl.querySelectorAll('button')]; let i = 0;
  const step = () => { const b = bs[i++]; if (!b || !b.isConnected) return; const c = CAT_BY[b.dataset.part], cv = b.querySelector('canvas'); fitCanvas(cv); try { PG.draw(c.id, cv, c.yaw, c.pitch); } catch (e) { console.error('part', c.id, e); } requestAnimationFrame(step); };
  requestAnimationFrame(step);
  catEl.querySelectorAll('.pcard').forEach(b => b.classList.toggle('now', ids.includes(b.dataset.part)));
}
lpartsEl.addEventListener('click', e => { const b = e.target.closest('[data-part]'); if (b) openPart(b.dataset.part); });
document.getElementById('crumbQ').addEventListener('click', () => { if (SEL) openPart(SEL); });
function labReady() {
  CHOOSE = !Lab.deep;
  renderStrip(); renderEntry(); renderWeeks(); renderCrumb(); renderLessonParts();
  Lab.onGo = () => { if (ENTRY !== 'part') renderWeeks(); else { syncSel(); renderPath(); } renderCrumb(); renderLessonParts(); };
}
if (window.Lab && Lab.ready) labReady(); else window.addEventListener('lab-ready', labReady, { once: true });

renderCat();
if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (es.some(x => x.isIntersecting)) { io.disconnect(); drawCards(); } }, { rootMargin: '600px' }); io.observe(catEl); } else drawCards();
let catRz = 0; window.addEventListener('resize', () => { clearTimeout(catRz); catRz = setTimeout(redrawCards, 250); });
{ const m = /^#P-(\w+)$/.exec(location.hash); if (m && CAT_BY[m[1]]) { drawCards(); openPart(m[1], true); } }
window.addEventListener('hashchange', () => { const m = /^#P-(\w+)$/.exec(location.hash); if (m && CAT_BY[m[1]]) openPart(m[1], true); });
