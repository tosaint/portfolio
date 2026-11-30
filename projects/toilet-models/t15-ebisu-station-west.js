/* 第 15 番　惠比壽站西口｜佐藤可士和（2021.7）
   狀態：含內部（第一輪，內部是簡化設備）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（站前廣場側）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   形體：白色主體（各間）外面圍一圈白色鋁百葉，百葉與主體之間留約 1 公尺的通道；
   百葉只圍三面（正面、左面、靠鐵道的背面），右面（+x，靠鐵道擋土牆的小路）不圍，主體的門直接開在那裡。

   依據：
   - Xian 的現場照片 15 張（廣場側白天與夜晚、通道內往上看的鋼骨與拉桿、右側小路、無障礙廁間內部）。
   - 現場的平面告示牌：各間用途與門的位置（左排兩間含小便斗、右排無障礙廁間＋親子間＋小廁間、一間儲藏室）。
   - 論文平面圖第 9 號：主體、隔牆、門洞與外圍百葉的相對位置都照它排。
   - TOTO 施工實例：建築面積 19.25 平方公尺；設備有壁掛馬桶、小便斗、多功能廁間與造口沖洗設備。

   可以掀開的部位：主體屋頂與屋頂邊鋼框的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。
   內部：前排（正面）左起小廁間、親子／人工肛門間、無障礙廁間（照護床、拉門開向右面）；
   後排左起兩間含小便斗的廁間、儲藏室。隔牆與門洞照平面圖第 9 號，設備位置照現場告示牌的圖示。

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
   - 內部只有一張照片（無障礙廁間），其餘各間的設備位置是依告示牌圖示推的，形體都簡化；扶手、捲紙架、按鈕面板沒做。
   - 儲藏室內容是猜的（清潔水槽與層架）；右面儲藏室門旁的第二個開口當成通風格柵。
   - 背面通道外的鐵道擋土牆、圍籬與周邊建物。 */
ToiletKit.register(15,{name:"惠比壽站西口",by:"佐藤可士和",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,night=k.night,PI=Math.PI,i,j;
  var S=5.296e-4,XC=11866,YC=17246.5;                  /* 平面圖座標 → 公尺 */
  function px(X){return (X-XC)*S;}function pz(Y){return (YC-Y)*S;}
  var STEEL=0xeeece6,DOOR=0xc3c6c4,STONE=0xe9e5dc,CORE=night?0xfbf4e6:WH,WARM=0xffd9a2;

  /* ---------- 主體 ---------- */
  var CX0=px(8205),CX1=px(17540),CZF=pz(13571),CZB=pz(20923),CH=3.0;   /* x −1.94～3.00、z +1.95～−1.95 */
  var Y0F=.04,WT=.12,PT=.075,DH=2.15,WO={glow:night?WARM:false};   /* 主體底、外牆厚、隔牆厚、門洞高 */
  function roof(m){m.userData.roof=true;m.name="roof";return m;}
  /* 沿 x 的牆：z 固定，x 從 a 到 b；h0～h1 是高度範圍 */
  function wx(a,b,z,t,h0,h1){return box(b-a,h1-h0,t,CORE,(a+b)/2,Y0F+(h0+h1)/2,z,WO);}
  function wz(a,b,x,t,h0,h1){return box(t,h1-h0,Math.abs(b-a),CORE,x,Y0F+(h0+h1)/2,(a+b)/2,WO);}
  /* 外牆（留門洞，門洞上方補過梁） */
  var zf=CZF-WT/2,zb=CZB+WT/2,xl=CX0+WT/2,xr=CX1-WT/2;
  function runX(z,cuts){var a=CX0;cuts.forEach(function(c){wx(a,c[0],z,WT,0,CH);wx(c[0],c[1],z,WT,DH,CH);a=c[1];});wx(a,CX1,z,WT,0,CH);}
  runX(zf,[[px(8698),px(9906)],[px(11669),px(12877)]]);
  runX(zb,[[px(10544),px(11752)],[px(14331),px(15539)]]);
  wz(CZF,CZB,xl,WT,0,CH);
  wz(CZF,pz(13791),xr,WT,0,CH);wz(pz(13791),pz(15648),xr,WT,DH,CH);wz(pz(15648),pz(18007),xr,WT,0,CH);
  wz(pz(18007),pz(19175),xr,WT,DH,CH);wz(pz(19175),CZB,xr,WT,0,CH);
  box(.02,.62,.62,DOOR,CX1+.01,1.5,pz(19840));                           /* 儲藏室旁的通風格柵 */
  /* 地板與屋頂（屋頂可掀開俯看內部） */
  box(CX1-CX0-2*WT,.03,CZF-CZB-2*WT,0xb5b6b2,(CX0+CX1)/2,Y0F+.015,(CZF+CZB)/2,{glow:night?0x6e6c66:false});
  roof(box(CX1-CX0,.12,CZF-CZB,CORE,(CX0+CX1)/2,Y0F+CH-.06,(CZF+CZB)/2,WO));
  /* 屋頂邊的鋼框 */
  roof(box(CX1-CX0+.06,.08,.06,STEEL,(CX0+CX1)/2,CH+.08,CZF));roof(box(CX1-CX0+.06,.08,.06,STEEL,(CX0+CX1)/2,CH+.08,CZB));
  roof(box(.06,.08,CZF-CZB,STEEL,CX0,CH+.08,0));roof(box(.06,.08,CZF-CZB,STEEL,CX1,CH+.08,0));

  /* ---------- 內部：隔牆（平面圖第 9 號） ---------- */
  var ZS=(pz(17587)+pz(17728))/2;                                         /* 前後兩排之間的中牆 z≈−0.22 */
  wx(CX0+WT,CX1-WT,ZS,PT,0,CH-.12);
  wz(zf-WT/2,ZS,(px(10305)+px(10444))/2,PT,0,CH-.12);                    /* 前排：小廁間｜親子間｜無障礙廁間 */
  wz(zf-WT/2,ZS,(px(13399)+px(13538))/2,PT,0,CH-.12);
  wz(ZS,zb+WT/2,(px(12085)+px(12224))/2,PT,0,CH-.12);                    /* 後排：A 間｜B 間｜儲藏室 */
  wz(ZS,zb+WT/2,(px(15862)+px(16001))/2,PT,0,CH-.12);

  /* ---------- 內部：設備（位置依現場告示牌的圖示） ---------- */
  var SAN=0xfbfbf8,GREY=0xb9bcbc,MIR=0xb8c7cc,BED=0xc9cbc8,FL=Y0F+.03,IG=night?0x8a877f:false;
  function at(x,z,ry,off,side){return [x+Math.sin(ry)*off+Math.cos(ry)*(side||0),z+Math.cos(ry)*off-Math.sin(ry)*(side||0)];}
  /* 壁掛馬桶：ry 是馬桶朝向（0＝朝 +z），x,z 是靠牆的點 */
  function toilet(x,z,ry){var a=at(x,z,ry,.12),b=at(x,z,ry,.38);
    box(.42,.85,.24,SAN,a[0],FL+.425,a[1],{glow:IG,ry:ry});cyl(.19,.15,.26,SAN,b[0],FL+.3,b[1],{glow:IG,ry:ry,sc:[1,1,1.35]},14);
    cyl(.2,.2,.04,SAN,b[0],FL+.45,b[1],{glow:IG,ry:ry,sc:[1,1,1.35]},14);}
  function urinal(x,z,ry){var a=at(x,z,ry,.16);cyl(.17,.13,.62,SAN,a[0],FL+.72,a[1],{glow:IG,ry:ry,sc:[1,1,.85]},12);}
  function sink(x,z,ry,w){var a=at(x,z,ry,.2),m=at(x,z,ry,.01);box(w||.45,.12,.4,SAN,a[0],FL+.76,a[1],{glow:IG,ry:ry});box((w||.45)+.1,.6,.01,MIR,m[0],FL+1.35,m[1],{glow:IG,ry:ry});}
  function panel(x,z,ry,off,w,h,d,y,c){var a=at(x,z,ry,off);return box(w,h,d,c,a[0],FL+y,a[1],{glow:IG,ry:ry});}
  var IZF=zf-WT/2,IZB=zb+WT/2,IXL=CX0+WT,IXR=CX1-WT;
  /* 小廁間（前排左）：馬桶靠中牆朝門，洗手器在右前角 */
  toilet(-1.33,ZS+PT/2,0);sink(px(10305)-.01,1.45,-PI/2,.32);
  /* 親子／人工肛門間：馬桶靠中牆，造口沖洗台、嬰兒床、嬰兒椅靠左牆 */
  toilet(.45,ZS+PT/2,0);sink(px(13399)-.01,1.4,-PI/2,.36);
  panel(px(10444),.45,PI/2,.2,.5,.42,.36,.55,SAN);                       /* 造口沖洗台 */
  panel(px(10444),1.25,PI/2,.09,.85,.55,.16,1.05,GREY);                  /* 摺疊嬰兒床（收起） */
  panel(-.25,ZS+PT/2,0,.1,.36,.5,.18,.85,GREY);                          /* 嬰兒椅 */
  /* 無障礙廁間：馬桶靠中牆，洗手台在右，照護床收在左牆，拉門在右面 */
  toilet(1.75,ZS+PT/2,0);sink(2.55,ZS+PT/2,0,.55);
  panel(px(13538),1.05,PI/2,.17,1.3,1.25,.32,.7,BED);                    /* 照護床（收起） */
  cyl(.017,.017,.7,GREY,1.45,FL+.72,ZS+.42,{glow:IG,rx:PI/2},6);cyl(.017,.017,.7,GREY,2.05,FL+.72,ZS+.42,{glow:IG,rx:PI/2},6);   /* 兩側扶手 */
  /* A 間（後排左）：馬桶靠左牆朝 +x，小便斗在後牆，洗手器靠中牆 */
  toilet(IXL,-.75,PI/2);urinal(-1.35,IZB,PI);sink(-.3,ZS-PT/2,PI,.36);
  /* B 間：同樣的配置 */
  toilet(px(12224),-.75,PI/2);urinal(.65,IZB,PI);sink(1.85,ZS-PT/2,PI,.36);
  /* 儲藏室：清潔用水槽與層架 */
  panel(IXR,-1.4,-PI/2,.25,.5,.75,.45,.38,GREY);panel(px(16001),-1.0,PI/2,.15,.9,1.8,.28,.9,GREY);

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
