/* ================= U0 Arduino IDE：畫面、上傳、除錯、設定 =================
   以課堂用的 Arduino IDE 2（英文介面、預設淺色主題）為準。步驟裡的 wg: 'ide:…' 是 app.js 的 IDE 示意圖，
   冒號後面是要強調的區域：bar 工具列、editor 編輯區、panel 下方面板、status 狀態列和左側欄、board 開發板選單、prefs 偏好設定。 */
const U0_OK = `// 第一個程式：每秒印一行
void setup() {
  Serial.begin(9600);
}

void loop() {
  Serial.println("Hello Arduino");
  delay(1000);
}`;
CODE['0-1'] = U0_OK; CODE['0-2'] = U0_OK; CODE['0-3'] = U0_OK; CODE['0-4'] = U0_OK;
Object.assign(VARIANT, {
  '0-3a': U0_OK.replace('Serial.println("Hello Arduino");', 'Serial.println("Hello Arduino")'),
  '0-3b': U0_OK.replace('Serial.println("Hello Arduino");', 'serial.println("Hello Arduino");'),
  '0-3c': U0_OK.replace('  Serial.begin(9600);\n}', '  Serial.begin(9600);'),
  '0-3d': `// 程式沒有錯，但結果不對：把變數印出來看
int count = 0;

void setup() {
  Serial.begin(9600);
}

void loop() {
  count = count + 2;          // 本來想每次加 1
  Serial.println(count);      // 印出來，才看得到它其實加了 2
  delay(1000);
}`,
});
const CAM_U0 = [[-30, 8, 8], 300, -.15, .76];
const LESSONS_U0 = [
{ id: '0-1', t: '認識 Arduino IDE 的畫面', te: 'The Arduino IDE window', tag: '例題', pts: '',
  goal: 'Arduino IDE 是寫程式、把程式傳到板子上的軟體。先認得畫面上的四個區域，之後每一課都在這裡操作。', goale: 'The Arduino IDE is where sketches are written and sent to the board. Learn the four areas of its window first; every later lesson happens here.',
  steps: [
  { t: '工具列：最常按的地方', te: 'The toolbar',
    p: [],
    d: '最上面那條青綠色的是工具列。左邊三顆圓按鈕：✓ Verify（驗證，只檢查程式）、→ Upload（上傳，檢查後傳到板子）、Debug（進階除錯，課堂上不用）。中間的選單用來選開發板和連接埠。右邊兩個圖示：Serial Plotter（把數字畫成曲線）和 Serial Monitor（序列埠監控視窗，放大鏡）。', de: 'The teal strip at the top is the toolbar. Three round buttons on the left: ✓ Verify, which only checks the sketch; → Upload, which checks it and sends it to the board; and Debug, an advanced tool not used in class. The menu in the middle selects the board and port. Two icons on the right: the Serial Plotter, which draws numbers as curves, and the Serial Monitor, the magnifier.',
    wg: 'ide:bar',
    c: '指出 Verify、Upload 和 Serial Monitor 三個按鈕。', ce: 'Point to Verify, Upload and the Serial Monitor.',
    w: 'Verify 不會把程式傳到板子。板子上跑的還是上一次 Upload 的程式。', we: 'Verify sends nothing to the board, which keeps running whatever was last uploaded.',
    usb: true, cam: CAM_U0 },
  { t: '編輯區：寫程式的地方', te: 'The editor',
    p: [],
    d: '中間白色的是編輯區，上面的分頁是檔名（.ino）。左邊灰色的數字是行號，錯誤訊息會告訴你第幾行。顏色是 IDE 自動上的，幫你看出每個字是什麼。', de: 'The white area in the middle is the editor, under a tab that carries the file name (.ino). The grey numbers on the left are line numbers, which error messages refer to. The IDE colours each word by what it is.',
    wg: 'ide:editor',
    tb: { h: ['顏色 colour', '是什麼 what', '例子 examples'], r: [['青綠 teal', '型別、Arduino 的常數', 'void、int、HIGH、OUTPUT'], ['橘 orange', '函式', 'setup、Serial.println、delay'], ['綠 green', '流程控制', 'if、else、for、while'], ['深青綠 dark teal', '文字和數字', '"Hello"、9600'], ['灰 grey', '註解，電腦不會執行', '// 這是註解']] },
    c: '打錯字時顏色會不對：digitalwrite 不會變橘色。', ce: 'A typo shows in the colour: digitalwrite does not turn orange.',
    w: '存檔按 Ctrl + S。程式排得亂了，按 Ctrl + T（Auto Format）自動排整齊。', we: 'Ctrl + S saves. If the layout gets untidy, Ctrl + T (Auto Format) tidies it.',
    cam: CAM_U0 },
  { t: '下方面板：Output 和 Serial Monitor', te: 'The bottom panel',
    p: [],
    d: '編輯區下面的面板有兩個分頁。Output 是黑底的，顯示驗證和上傳的過程；有錯的話，錯誤訊息用紅字出現在這裡。Serial Monitor 平常是關的，按工具列右上角的放大鏡才會出現在 Output 旁邊，用來看板子用 Serial.println 傳回來的文字。', de: 'The panel under the editor has two tabs. Output, on black, shows verifying and uploading; errors appear here in red. The Serial Monitor is closed until you press the magnifier at the top right of the toolbar; it then opens beside Output and shows what the board sends back with Serial.println.',
    wg: 'ide:panel',
    c: 'Serial Monitor 右邊的鮑率要和程式裡的 Serial.begin(9600) 一樣：9600 baud。', ce: 'The baud rate at the right of the Serial Monitor must match Serial.begin(9600) in the sketch: 9600 baud.',
    w: '鮑率不一樣，印出來的會是亂碼。', we: 'With a different baud rate the text is garbage.',
    cam: CAM_U0 },
  { t: '狀態列和左側欄', te: 'The status bar and the side bar',
    p: [],
    d: '最下面那條是狀態列：左邊 Ln、Col 是游標在第幾行、第幾個字；右邊是目前選的開發板和連接埠，沒接上時會顯示 [not connected]。最左邊一排圖示由上到下是：Sketchbook（你存的程式）、Boards Manager（安裝開發板）、Library Manager（安裝函式庫）、Debug、Search（搜尋）。', de: 'The strip at the very bottom is the status bar: Ln and Col on the left give the cursor’s line and column; on the right are the selected board and port, with [not connected] when nothing is attached. The icons down the left edge are the Sketchbook (your saved sketches), Boards Manager, Library Manager, Debug and Search.',
    wg: 'ide:status',
    c: '看狀態列右邊，就知道 IDE 有沒有連到板子。', ce: 'The right of the status bar tells whether the IDE is connected to the board.',
    w: '最上面還有 File、Edit、Sketch、Tools、Help 選單。設定在 File > Preferences。', we: 'Above everything are the File, Edit, Sketch, Tools and Help menus. Settings live in File > Preferences.',
    cam: CAM_U0 },
  ] },
{ id: '0-2', t: '選開發板、驗證、上傳', te: 'Select the board, verify, upload', tag: '例題', pts: '',
  goal: '把程式傳到板子上的三個動作：選對開發板和連接埠、Verify、Upload。', goale: 'Three actions that get a sketch onto the board: select the right board and port, Verify, Upload.',
  steps: [
  { t: '接上 USB', te: 'Plug in USB',
    p: [['UNO R4 WiFi', '', 1], ['USB-C 傳輸線', 'USB-C cable', 1]],
    d: '用 USB-C 線把板子接到電腦。這條線同時供電、傳程式、傳序列埠的文字。', de: 'Connect the board to the computer with a USB-C cable. The one cable powers it, carries the sketch and carries Serial text.',
    c: '板子上的 ON 綠燈亮起。', ce: 'The green ON light comes on.',
    w: '有些 USB 線只能充電、不能傳資料：燈會亮，但 IDE 找不到板子。換一條線試試。', we: 'Some cables only charge: the light comes on but the IDE cannot find the board. Try another cable.',
    usb: true, cam: CAM_U0 },
  { t: '選開發板和連接埠', te: 'Select the board and port',
    p: [],
    d: '按工具列中間的選單，選有寫「Arduino UNO R4 WiFi」的那一項，後面的 COM3、COM5 之類就是連接埠。選好之後，狀態列右邊會出現「Arduino UNO R4 WiFi on COM…」。', de: 'Open the menu in the middle of the toolbar and choose the entry that reads “Arduino UNO R4 WiFi”; the COM3 or COM5 after it is the port. Once selected, the right of the status bar shows “Arduino UNO R4 WiFi on COM…”.',
    wg: 'ide:board',
    c: '選單上顯示板子的名字，不是「Select Board」。', ce: 'The menu shows the board’s name, not “Select Board”.',
    w: '第一次用 UNO R4 的電腦，IDE 會問要不要安裝「Arduino UNO R4 Boards」，按 Install，等它裝完。', we: 'On a computer new to the UNO R4 the IDE offers to install “Arduino UNO R4 Boards”: press Install and wait for it to finish.',
    cam: CAM_U0 },
  { t: 'Verify：先檢查', te: 'Verify: check first',
    p: [],
    d: '切到「執行」分頁，按 ✓ Verify。IDE 把程式從頭讀一遍（編譯），沒有錯的話，Output 會出現 Done compiling.。這一步不需要板子。', de: 'Switch to the Run tab and press ✓ Verify. The IDE reads the whole sketch (compiles it), and with no errors Output shows Done compiling. No board is needed for this.',
    c: 'Output 出現 Done compiling.', ce: 'Output shows Done compiling.',
    w: '快速鍵是 Ctrl + R。', we: 'The shortcut is Ctrl + R.',
    code: ['void setup', 'void loop'], cam: CAM_U0, run: true },
  { t: 'Upload：傳到板子', te: 'Upload: send it to the board',
    p: [],
    d: '按 → Upload。IDE 會先 Verify 一次，再把程式傳進板子，完成後 Output 出現 Done uploading.，板子馬上開始跑。接著按右上角的放大鏡打開 Serial Monitor：每秒印一行 Hello Arduino。', de: 'Press → Upload. The IDE verifies once more, then sends the sketch, and Output shows Done uploading. as the board starts running it. Now press the magnifier at the top right to open the Serial Monitor: Hello Arduino, once a second.',
    tb: { h: ['動作 action', '按鈕 button', '快速鍵 shortcut'], r: [['驗證 Verify', '✓', 'Ctrl + R'], ['上傳 Upload', '→', 'Ctrl + U'], ['序列埠監控視窗 Serial Monitor', '放大鏡', 'Ctrl + Shift + M'], ['自動排版 Auto Format', 'Tools 選單', 'Ctrl + T'], ['存檔 Save', 'File 選單', 'Ctrl + S']] },
    c: 'Serial Monitor 每秒多一行。', ce: 'The Serial Monitor gains a line every second.',
    w: '改了程式之後一定要再 Upload 一次，板子才會換成新的程式。', we: 'After any change, upload again or the board keeps the old sketch.',
    code: ['Serial.println'], cam: CAM_U0, run: true },
  ] },
{ id: '0-3', t: '除錯：看懂錯誤訊息', te: 'Debugging: reading error messages', tag: '例題', pts: '',
  goal: '程式有錯時，IDE 會告訴你哪一行、什麼問題。學會看 Output 的紅字，再學會用 Serial.println 找出「沒有紅字的錯」。', goale: 'When a sketch is wrong the IDE says which line and why. Learn to read the red text in Output, and then to find the errors that have no red text with Serial.println.',
  steps: [
  { t: '少了分號', te: 'A missing semicolon',
    p: [],
    d: '這支程式故意少了一個分號。按 ✓ Verify：Output 出現紅字，編輯區有一行被標起來。訊息的重點是「第幾行」和「expected \';\'」（這裡應該要有分號）。按「編輯程式」補上分號，再按 → Upload。', de: 'This sketch is missing a semicolon on purpose. Press ✓ Verify: red text appears in Output and a line is marked in the editor. What matters in the message is the line number and “expected \';\'”. Press Edit, add the semicolon, then → Upload.',
    c: '補上分號後，Output 變成 Done uploading.', ce: 'With the semicolon back, Output shows Done uploading.',
    w: '真的 IDE 常把錯誤標在「下一行」：少了分號，電腦要讀到下一行才發現不對。標的那一行沒問題，就往上一行找。', we: 'The real IDE often marks the next line: without the semicolon the compiler only notices on reading further. If the marked line looks fine, check the one above.',
    usb: true, variant: '0-3a', code: ['Serial.println'], cam: CAM_U0, run: true },
  { t: '拼錯字、大小寫不對', te: 'Misspelling and wrong capitals',
    p: [],
    d: '這一支把 Serial 寫成小寫的 serial。Arduino 的大小寫是不一樣的字。按 ✓ Verify，訊息的重點是「was not declared in this scope」：電腦不認識這個名字。改回大寫 S 再上傳。', de: 'This one writes Serial as serial. In Arduino, capitals make a different word. Press ✓ Verify; the phrase to spot is “was not declared in this scope”: the compiler does not know that name. Restore the capital S and upload.',
    c: '改對之後 Serial 會變成橘色。', ce: 'Once right, Serial turns orange.',
    w: '最常見的幾個：digitalwrite（W 要大寫）、pinmode（M 要大寫）、Delay（d 要小寫）、high（要全部大寫）。', we: 'The usual ones: digitalwrite needs a capital W, pinmode a capital M, Delay a small d, and high must be all capitals.',
    variant: '0-3b', code: ['serial.println', 'Serial.println'], cam: CAM_U0, run: true },
  { t: '少了大括號', te: 'A missing brace',
    p: [],
    d: '這一支的 setup() 少了結尾的 }。大括號要成對：每一個 { 都要有一個 }。按 ✓ Verify 看訊息，再把 } 補回 setup 的最後一行。', de: 'Here setup() has lost its closing }. Braces come in pairs: every { needs a }. Press ✓ Verify to read the message, then put the } back as the last line of setup.',
    c: '把游標放在 { 後面，IDE 會把成對的另一個括號標出來。', ce: 'Put the cursor after a { and the IDE marks its partner.',
    w: '按 Ctrl + T 自動排版：縮排突然歪掉的地方，通常就是少括號的地方。', we: 'Press Ctrl + T to auto-format: where the indenting goes wrong is usually where a brace is missing.',
    variant: '0-3c', code: ['void setup', 'void loop'], cam: CAM_U0, run: true },
  { t: '上傳失敗：不是程式的錯', te: 'Upload failures: not the sketch’s fault',
    p: [],
    d: 'Verify 會過、Upload 卻失敗，問題通常在板子和電腦之間，不在程式。照下面的表一項一項檢查。', de: 'When Verify passes and Upload fails, the trouble usually lies between board and computer, not in the sketch. Work down the table.',
    tb: { h: ['看到什麼 what you see', '可能的原因 likely cause', '怎麼做 what to do'], r: [['選單顯示 Select Board', '還沒選開發板和連接埠', '按選單，選 Arduino UNO R4 WiFi'], ['狀態列有 [not connected]', 'USB 沒接好，或線只能充電', '重插，或換一條線'], ['No device found on COM…', '連接埠選錯，或板子換了插孔', '重新選一次連接埠'], ['選單裡找不到板子', '沒有裝 UNO R4 的開發板套件', 'Boards Manager 搜尋 UNO R4，按 Install'], ['上傳到一半停住', '板子沒有回應', '快按兩下板子上的 RESET，再上傳']] },
    c: '先看狀態列右邊：有沒有板子的名字和 COM 埠。', ce: 'Look at the right of the status bar first: is the board’s name and a COM port there?',
    w: '錯誤訊息的實際文字會隨 IDE 版本稍有不同，抓關鍵字就好。', we: 'The exact wording varies a little between IDE versions; go by the key words.',
    code: [], cam: CAM_U0 },
  { t: '沒有紅字的錯：印出來看', te: 'Errors without red text: print and look',
    p: [],
    d: '有一種錯 IDE 不會告訴你：程式能上傳，但做的事情和你想的不一樣。這一支本來想每秒加 1，卻寫成加 2。方法是用 Serial.println 把變數印出來，打開 Serial Monitor 看數字怎麼變。', de: 'One kind of error the IDE never reports: the sketch uploads, but does something other than you meant. This one was meant to add 1 each second and adds 2. The way in is to print the variable with Serial.println and watch the numbers in the Serial Monitor.',
    c: 'Serial Monitor 印出 2、4、6…，把程式改成每次加 1。', ce: 'The Serial Monitor shows 2, 4, 6…; change the sketch to add 1.',
    w: '後面每一個感測器單元都是這樣開始的：先把讀值印出來看，再決定怎麼用。', we: 'Every sensor unit ahead starts this way: print the reading first, then decide what to do with it.',
    variant: '0-3d', code: ['count = count', 'Serial.println\\(count'], cam: CAM_U0, run: true },
  ] },
{ id: '0-4', t: '設定：語言、字體、主題', te: 'Settings: language, font, theme', tag: '例題', pts: '',
  goal: '在 Preferences 把 IDE 調成看得清楚、和教室一樣的樣子。', goale: 'Use Preferences to make the IDE easy to read and the same as the classroom’s.',
  steps: [
  { t: '打開 Preferences', te: 'Open Preferences',
    p: [],
    d: '選單 File > Preferences，或按 Ctrl + ,（逗號）。Mac 是 Arduino IDE > Settings。改完按 OK 才會生效。', de: 'Menu File > Preferences, or Ctrl + , (comma). On a Mac it is Arduino IDE > Settings. Changes take effect on OK.',
    wg: 'ide:prefs',
    c: '跳出一個標題是 Preferences 的視窗。', ce: 'A window titled Preferences opens.',
    w: '按 Cancel 會放棄這次改的設定。', we: 'Cancel discards the changes.',
    usb: true, cam: CAM_U0 },
  { t: '字體大小和介面縮放', te: 'Font size and interface scale',
    p: [],
    d: 'Editor font size 是編輯區、Output 和 Serial Monitor 的字體大小，預設比較小，看不清楚可以調到 16～20。Interface scale 是整個畫面的縮放：取消 Automatic，改成 120% 或 150%，按鈕和選單會一起變大。', de: 'Editor font size sets the text in the editor, Output and the Serial Monitor; the default is small, and 16 to 20 reads more easily. Interface scale zooms the whole window: untick Automatic and set 120% or 150% to enlarge buttons and menus too.',
    tb: { h: ['想要 want', '改哪一項 setting'], r: [['程式的字大一點', 'Editor font size'], ['整個畫面都大一點', 'Interface scale（取消 Automatic）'], ['快速放大、縮小', 'Ctrl + =、Ctrl + −']] },
    c: '後排的同學看得到投影幕上的程式。', ce: 'The back row can read the code on the projector.',
    w: '字體調太大，一行會超出畫面，要左右捲動才看得完。', we: 'Too large, and lines run off the screen and need scrolling sideways.',
    cam: CAM_U0 },
  { t: '語言 Language', te: 'Language',
    p: [],
    d: 'Language 選單可以換介面語言，有 English、繁體中文等。換完要重新啟動 IDE 才會生效。課堂上用 English：按鈕叫 Verify、Upload，和這個網站、網路上查到的教學都一樣。', de: 'The Language menu changes the interface language, with English and 繁體中文 among the choices. The IDE must restart for it to take effect. Class uses English: the buttons read Verify and Upload, matching this site and what you find online.',
    c: '重新啟動後，選單是 File、Edit、Sketch、Tools、Help。', ce: 'After the restart the menus read File, Edit, Sketch, Tools, Help.',
    w: '不管介面用哪一種語言，程式和錯誤訊息都是英文。', we: 'Whatever the interface language, sketches and error messages stay in English.',
    cam: CAM_U0 },
  { t: '主題和其他設定', te: 'Theme and the rest',
    p: [],
    d: 'Theme 是配色：預設是 Light（白底），也有 Dark（黑底）。課堂和這個網站用 Light。Show verbose output during 的 compile、upload 打勾後，Output 會列出更詳細的過程，上傳失敗找原因時有用。', de: 'Theme is the colour scheme: Light, on white, is the default, and Dark is also there. Class and this site use Light. Ticking compile and upload under Show verbose output during makes Output list far more detail, useful when hunting an upload failure.',
    tb: { h: ['設定 setting', '課堂用 in class'], r: [['Editor font size', '16 以上'], ['Interface scale', 'Automatic，或 120%'], ['Theme', 'Light'], ['Language', 'English'], ['Show verbose output', '平常不勾，找問題時再勾']] },
    c: '你的 IDE 和投影幕上的看起來一樣。', ce: 'Your IDE looks like the one on the projector.',
    w: '同一台電腦換人用，設定會留著。覺得畫面怪怪的，先來這裡檢查。', we: 'Settings stay with the computer between users. If the window looks odd, check here first.',
    cam: CAM_U0 },
  ] },
];
UNIT_LESSONS.U0 = LESSONS_U0;
UNITS.unshift({ id: 'U0', t: 'Arduino IDE', te: 'The IDE', soon: false });
Object.assign(PREDICT, {
  '0-2': { q: ['只按 Verify、不按 Upload，板子上的程式會換新的嗎？', 'After Verify alone, without Upload, does the board get the new sketch?'],
    o: [['會', 'Yes'], ['不會', 'No']], a: 1,
    act: ['按 ✓，看 Output 寫什麼。', 'Press ✓ and read Output.'],
    why: ['Verify 只在電腦上檢查程式，不會傳給板子。要換程式一定要按 Upload。', 'Verify only checks the sketch on the computer; nothing goes to the board. A new sketch needs Upload.'] },
  '0-3a': { q: ['少了一個分號，按 Verify 會？', 'With a semicolon missing, Verify will…'],
    o: [['照常通過', 'Pass as usual'], ['出現紅字，不會通過', 'Show red text and fail']], a: 1,
    act: ['按 ✓，看 Output。', 'Press ✓ and read Output.'],
    why: ['分號是一行指令的句號。少了它，電腦不知道這一行在哪裡結束。', 'A semicolon ends a statement. Without it the compiler cannot tell where the line stops.'] },
  '0-3d': { q: ['這支程式按 Verify 會出現紅字嗎？', 'Does Verify show red text for this sketch?'],
    o: [['會', 'Yes'], ['不會', 'No']], a: 1,
    act: ['上傳後打開 Serial Monitor。', 'Upload and open the Serial Monitor.'],
    why: ['寫法都對，IDE 檢查不出來。只是加 2 不是你想要的：這種錯要自己印出來看才找得到。', 'The syntax is fine, so the IDE finds nothing. Adding 2 is simply not what you meant: only printing reveals it.'] },
});
