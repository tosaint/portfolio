// 顯影：每一張老照片的「標準答案」與關卡文字
//
// eye / target / fov（上下視角，度）/ aspect 是當年相機的推算位置，單位公尺，座標與 ../app/main.js 相同。
// - haiden、gate 兩張直接取自導覽 main.js 的 HAIDEN_PHOTO、HIST_PHOTO（照片反求）。改史料時兩邊要一致。
// - torii2 是 2026-12 依鳥居寬度與拜殿屋簷的比例估算，再對著模型微調的，沒有做過正式反求。
// near / far：計分用的兩個深度（公尺）。前景、遠景都對上才算數，所以「站近用廣角」騙不過去。
// noGate：鎮座祭（1939）的照片裡看不到神門（shrine-proc.js 的考證：推測為後來增建），這幾關把神門藏起來。
// tol：判定的寬鬆程度（預設 0.09；大約是左右 1 公尺多、前後 2～4 公尺、焦距一成以內）。模型不是精確測量，所以放寬。
// start：開場的位置 [x, z]、面向 [yaw, pitch]（弧度）、鏡頭上下視角（度；沒有寫就用答案）。

const A = 'app/';   // 頁面的網址基準是 zhongli-shrine/（見 index.html 的 <base>）
export const CREDIT = '老照片：三森久子捐贈，壢中校史館藏';
export const STORE_KEY = 'clhs-develop.v1';

export const SHOTS = [
  {
    id: 'torii2',
    title: '第二鳥居',
    lesson: '左右',
    goal: '讓鳥居把後面的拜殿框在正中間',
    intro: '鎮座祭這一天，攝影師站在參道上，隔著第二鳥居拍下遠處的拜殿。鏡頭已經幫你裝好，距離也差不多了。你只要左右移動，看拜殿在鳥居的框裡怎麼跑。',
    learned: '近的東西跑得快，遠的東西跑得慢。往旁邊走一步，鳥居和拜殿就會錯開。兩樣東西能對齊的位置，只有一條線。',
    photo: A + 'photos/torii2.jpg', aspect: 1.5,
    eye: [1.0, 1.0, 99.5], target: [1.3, 2.3, 64], fov: 15.8,
    near: 35, far: 104, subject: [0, 64], subjectName: '第二鳥居',
    noGate: true, lockLens: true, estimated: true,
    start: { pos: [9.5, 97], look: [0.18, 0.03] }
  },
  {
    id: 'haiden',
    title: '拜殿正面',
    lesson: '遠近',
    goal: '走到屋頂剛好和照片一樣大的地方',
    intro: '同一天，攝影師走進前庭，正對著拜殿按下快門。這次你站在中軸線上，但是離得太遠了。往前走，讓屋頂和照片裡的一樣大。',
    learned: '鏡頭不變的時候，東西在照片裡的大小只跟距離有關。量出屋頂在照片裡有多寬，就能反過來算出攝影師站得多遠。',
    photo: A + 'assets/photo-study/haiden-front.jpg', aspect: 1.7938,
    eye: [-0.2316, 2.5923, 28.136], target: [-0.2973, 3.1092, 8.1428], fov: 18.72,
    near: 26, far: 36, subject: [0, -1.3], subjectName: '拜殿',
    noGate: true, lockLens: true,
    start: { pos: [0.6, 62], look: [0, 0.03] }
  },
  {
    id: 'gate',
    title: '神門與狛犬',
    lesson: '焦距',
    goal: '找到位置，再把鏡頭拉到對的焦距',
    intro: '這張是從斜前方的高處拍的：前面是神門和狛犬，後面是拜殿。這次鏡頭沒有幫你裝好。站得近用廣角、站得遠用望遠，神門都可以一樣大，可是後面的拜殿會不一樣。',
    learned: '站近用廣角，前後的東西大小差很多；站遠用望遠，前後會被「壓」在一起。看神門和拜殿的大小比例，就知道攝影師用的是哪一種鏡頭。',
    photo: A + 'assets/photo-study/historical.jpg', aspect: 1.5,
    eye: [20.972, 5.836, 40.994], target: [10.646, 4.548, 23.914], fov: 24.6,
    near: 22, far: 46, subject: [0, 15], subjectName: '神門',
    noGate: false, lockLens: false, high: true, tol: 0.1,
    start: { pos: [7, 31], look: [0.25, 0.02], fov: 50 }
  }
];
