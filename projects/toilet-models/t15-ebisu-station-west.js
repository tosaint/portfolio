/* 第 15 番　惠比壽站西口｜佐藤可士和（2021.7）
   狀態：外觀完成（第一輪）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（站前廣場側）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   形體：白色主體（各間）外面圍一圈白色鋁百葉，百葉與主體之間留約 1 公尺的通道；
   百葉只圍三面（正面、左面、靠鐵道的背面），右面（+x，靠鐵道擋土牆的小路）不圍，主體的門直接開在那裡。

   依據：
   - Xian 的現場照片 15 張（廣場側白天與夜晚、通道內往上看的鋼骨與拉桿、右側小路、無障礙廁間內部）。
   - 現場的平面告示牌：各間用途與門的位置（左排兩間含小便斗、右排無障礙廁間＋親子間＋小廁間、一間儲藏室）。
   - 論文平面圖第 9 號：主體、隔牆、門洞與外圍百葉的相對位置都照它排。
   - TOTO 施工實例：建築面積 19.25 平方公尺。

   尺寸都是估的：
   - 比例基準：把平面圖上主體的面積當作 19.25 平方公尺換算（1 圖面單位約 0.53 公釐）。
     結果主體 4.94 × 3.89 公尺、通道約 1.07 公尺、百葉外圍約 6.0 × 6.0 公尺，與照片裡路人的比例相符。
   - 高度由照片估：主體 3.0、百葉頂 3.45、百葉底離地 0.15。
   - 百葉片數（每面 35 片）、斜角 25°、每面 4 片面板，是照片目測。
   - 地坪範圍與地燈位置是照片目測。

   夜晚：依現場夜間照片。燈打在通道裡的主體牆上，光從百葉縫透出，整座像條紋燈籠；
   做法是主體牆面發暖光、百葉不發光，地坪上的小地燈與右側門上的筒燈發光。

   沒有做：
   - 百葉上的使用者圖示與門邊的銘牌（規格：不放標誌與圖示）。
   - 內部（這一版只做外觀；各間位置已照平面圖，之後可另開 interior 檔）。
   - 背面通道外的鐵道擋土牆、圍籬與周邊建物。 */
ToiletKit.register(15,{name:"惠比壽站西口",by:"佐藤可士和",level:"外觀完成",build:function(k){
  var T=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,night=k.night,PI=Math.PI,i,j;
  var S=5.296e-4,XC=11866,YC=17246.5;                  /* 平面圖座標 → 公尺 */
  function px(X){return (X-XC)*S;}function pz(Y){return (YC-Y)*S;}
  var STEEL=0xeeece6,DOOR=0xc3c6c4,STONE=0xe9e5dc,CORE=night?0xfbf4e6:WH,WARM=0xffd9a2;

  /* ---------- 主體 ---------- */
  var CX0=px(8205),CX1=px(17540),CZF=pz(13571),CZB=pz(20923),CH=3.0;   /* x −1.94～3.00、z +1.95～−1.95 */
  box(CX1-CX0,CH,CZF-CZB,CORE,(CX0+CX1)/2,CH/2+.04,(CZF+CZB)/2,{glow:night?WARM:false});
  /* 屋頂邊的鋼框（只做四邊，不蓋住屋頂） */
  box(CX1-CX0+.06,.08,.06,STEEL,(CX0+CX1)/2,CH+.08,CZF);box(CX1-CX0+.06,.08,.06,STEEL,(CX0+CX1)/2,CH+.08,CZB);
  box(.06,.08,CZF-CZB,STEEL,CX0,CH+.08,0);box(.06,.08,CZF-CZB,STEEL,CX1,CH+.08,0);

  /* 門（不鏽鋼，略凸出牆面）。正面兩扇、背面兩扇開向通道；右面兩扇開向小路 */
  function doorZ(x0,x1,z,s){box(x1-x0,2.1,.03,DOOR,(x0+x1)/2,1.09,z+s*.015);}
  function doorX(z0,z1,x){box(.03,2.1,Math.abs(z1-z0),DOOR,x+.015,1.09,(z0+z1)/2);}
  doorZ(px(8698),px(9906),CZF,1);   doorZ(px(11669),px(12877),CZF,1);    /* 小廁間、親子／人工肛門間 */
  doorZ(px(10544),px(11752),CZB,-1);doorZ(px(14331),px(15539),CZB,-1);   /* 兩間含小便斗的廁間 */
  doorX(pz(13791),pz(15648),CX1);   doorX(pz(18007),pz(19175),CX1);      /* 無障礙廁間（拉門）、儲藏室 */
  /* 右面門上的小雨遮與筒燈 */
  [[pz(13791),pz(15648)],[pz(18007),pz(19175)]].forEach(function(d){
    var zc=(d[0]+d[1])/2,w=Math.abs(d[1]-d[0])+.3;
    box(.45,.04,w,STEEL,CX1+.225,2.32,zc);
    cyl(.06,.06,.05,night?0xfff1cf:0xd8d6d0,CX1+.22,2.28,zc,{glow:true},12);
  });

  /* ---------- 地坪與地燈 ---------- */
  box(6.8,.04,7.05,STONE,0,.02,.275);
  for(i=0;i<8;i++)cyl(.055,.055,.012,night?0xfff0c8:0xd6d3cb,-3.15+i*.9,.046,3.5,{glow:true},12);
  for(i=0;i<6;i++)cyl(.055,.055,.012,night?0xfff0c8:0xd6d3cb,-3.22,.046,-2.4+i*.95,{glow:true},12);
  /* 通道地面的上照燈（照亮主體牆） */
  for(i=0;i<4;i++){cyl(.05,.05,.02,night?0xffe2b0:0xcfccc4,-1.4+i*1.4,.05,2.45,{glow:true},10);cyl(.05,.05,.02,night?0xffe2b0:0xcfccc4,-1.4+i*1.4,.05,-2.45,{glow:true},10);}
  for(i=0;i<3;i++)cyl(.05,.05,.02,night?0xffe2b0:0xcfccc4,-2.45,.05,-1.4+i*1.4,{glow:true},10);

  /* ---------- 百葉（三面，每面的片條合成一個幾何） ---------- */
  var L=3.0,DEP=.09,TILT=25*PI/180,Y0=.18,PITCH=.095,N=35;
  function slats(len,place){var list=[],g,m=new T.Matrix4(),q=new T.Quaternion(),e=new T.Euler();
    for(j=0;j<N;j++){g=new T.PlaneGeometry(len,DEP).toNonIndexed();g.rotateX(-PI/2);place(e,Y0+j*PITCH,m);g.applyMatrix4(m);list.push(g);}
    var n=0,off=0,a;list.forEach(function(x){n+=x.attributes.position.array.length;});a=new Float32Array(n);
    list.forEach(function(x){a.set(x.attributes.position.array,off);off+=x.attributes.position.array.length;});
    var out=new T.BufferGeometry();out.setAttribute("position",new T.BufferAttribute(a,3));out.computeVertexNormals();return out;}
  function mat(e,pos,rot){var q=new T.Quaternion().setFromEuler(rot);return new T.Matrix4().compose(pos,q,new T.Vector3(1,1,1));}
  /* 正面：外緣朝 +z 往下斜 */
  /* 片條是薄板（雙面），夜晚被地燈往上打亮，所以給一點暖色自發光 */
  var LO={glow:night?0x9a8f7c:false};
  function lv(m){m.material.side=T.DoubleSide;return m;}
  lv(add(slats(2*L,function(e,y,m){m.copy(mat(e,new T.Vector3(0,y,L-DEP/2),new T.Euler(TILT,0,0)));}),WH,0,0,0,LO));
  /* 背面 */
  lv(add(slats(2*L,function(e,y,m){m.copy(mat(e,new T.Vector3(0,y,-L+DEP/2),new T.Euler(-TILT,0,0)));}),WH,0,0,0,LO));
  /* 左面：片條沿 z，外緣朝 −x 往下斜 */
  lv(add(slats(2*L,function(e,y,m){m.copy(mat(e,new T.Vector3(-L+DEP/2,y,0),new T.Euler(-TILT,PI/2,0,"YXZ")));}),WH,0,0,0,LO));

  /* ---------- 百葉後的鋼骨：柱、頂梁、水平 X 拉桿 ---------- */
  var PY=3.45,IN=L-.16,BY=CH+.12;
  var fx=[-3,-1.5,0,1.5,3],lz=[-1.5,0,1.5];
  fx.forEach(function(x){var xx=Math.max(-IN,Math.min(IN+.08,x));box(.08,PY,.08,STEEL,xx,PY/2,IN);box(.08,PY,.08,STEEL,xx,PY/2,-IN);});
  lz.forEach(function(z){box(.08,PY,.08,STEEL,-IN,PY/2,z);});
  /* 頂梁：從百葉柱跨到主體屋頂邊 */
  [-1.5,0,1.5,2.92].forEach(function(x){
    box(.07,.12,IN-CZF+.3,STEEL,x,BY,(IN+CZF-.3)/2);box(.07,.12,IN-CZF+.3,STEEL,x,BY,-(IN+CZF-.3)/2);});
  lz.forEach(function(z){box(IN+CX0+.3,.12,.07,STEEL,(-IN+CX0+.3)/2,BY,z);});
  /* 水平 X 拉桿（通道頂部，每一跨兩根） */
  function rod(x0,z0,x1,z1){var dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);
    cyl(.012,.012,len,STEEL,(x0+x1)/2,BY+.02,(z0+z1)/2,{rz:PI/2,ry:-Math.atan2(dz,dx)},6);}
  [[-1.5,0],[0,1.5],[1.5,2.92]].forEach(function(b){
    rod(b[0],IN,b[1],CZF);rod(b[0],CZF,b[1],IN);rod(b[0],-IN,b[1],-CZF);rod(b[0],-CZF,b[1],-IN);});
  [[-1.5,0],[0,1.5]].forEach(function(b){rod(-IN,b[0],CX0,b[1]);rod(CX0,b[0],-IN,b[1]);});
  /* 通道頂的吊燈（照片裡掛在梁下） */
  [[-.75,2.4],[.75,2.4],[2.2,2.4],[-.75,-2.4],[.75,-2.4],[2.2,-2.4],[-2.4,-.75],[-2.4,.75]].forEach(function(p){
    cyl(.07,.07,.12,night?0xfff4dc:0xdedcd5,p[0],BY-.14,p[1],{glow:true},12);});
}});
