/* 第 15 番　惠比壽站西口｜佐藤可士和（2021.7）
   狀態：含內部（第一輪，內部是簡化設備）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（站前廣場側）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   形體：白色主體（各間）外面圍一圈白色鋁百葉，百葉與主體之間留約 1 公尺的通道；
   百葉只圍三面（正面、左面、靠鐵道的背面），右面（+x，靠鐵道擋土牆的小路）不圍，主體的門直接開在那裡。

   依據：
   - Xian 的現場照片 15 張（廣場側白天與夜晚、通道內往上看的鋼骨與拉桿、右側小路、無障礙廁間內部）。
   - 2026-12-03 加：TOTO 施工實例的夜景 3 張、通道內部往上看的照片 1 張。
   - 現場的平面告示牌：各間用途與門的位置（左排兩間含小便斗、右排無障礙廁間＋親子間＋小廁間、一間儲藏室）。
   - 論文平面圖第 9 號：主體、隔牆、門洞與外圍百葉的相對位置都照它排。
   - TOTO 施工實例：建築面積 19.25 平方公尺；設備有壁掛馬桶、小便斗、多功能廁間與造口沖洗設備。

   零件類別：百葉、百葉柱、主體外牆是 wall；屋頂、屋頂鋼框、通道頂梁與拉桿是 roof；隔牆與門是 inner；
   設備與燈是 fixture；室內地板是 floor；地坪、地燈、通道地面是 site。屋頂類可以掀開俯看內部。
   內部：前排（正面）左起小廁間、親子／人工肛門間、無障礙廁間（照護床、拉門開向右面）；
   後排左起兩間含小便斗的廁間、儲藏室。隔牆與門洞照平面圖第 9 號，設備位置照現場告示牌的圖示。

   尺寸都是估的：
   - 比例基準：把平面圖上主體的面積當作 19.25 平方公尺換算（1 圖面單位約 0.53 公釐）。
     結果主體 4.94 × 3.89 公尺、通道約 1.07 公尺、百葉外圍約 6.0 × 6.0 公尺，與照片裡路人的比例相符。
   - 高度由照片估：主體 3.0、百葉頂 3.45、百葉底離地 0.3（夜景照片看得到下緣的縫）。
     TOTO 的夜景照片看起來比例更高（高寬比近 0.85），Xian 自己的照片以路人比對約 3.3～3.9 公尺，先用 3.45。
   - 百葉片數（每面 35 片）、斜角 25°、每面 4 片面板，是照片目測。
   - 地坪範圍與地燈位置是照片目測。

   夜晚：依 Xian 的現場夜間照片與 TOTO 施工實例的三張夜景（2026-12-03 加）。
   光源是百葉腳下、通道地面的一排上照燈：百葉內面被打出一道道下亮上暗的暖色光束（每面 6 道），
   百葉下緣離地約 0.3 公尺，縫裡看得到被照亮的通道地面；主體外牆也是下亮上暗。
   做法：百葉與主體外牆用「依高度的發光貼圖」（參考 t12 的 upLit），百葉的貼圖另外畫上光束；
   通道地面、門口地面發暖光；地坪外緣的小地燈、通道頂梁下的筒燈、右面門上的筒燈發光。
   通道（2026-12-03 依 Xian 的通道內部照片加細）：百葉柱改成較粗的方鋼、柱頂一圈水平梁、
   頂梁跨到主體屋頂邊，梁下掛筒燈，頂部水平 X 拉桿。

   沒有做：
   - 百葉上的使用者圖示與門邊的銘牌（規格：不放標誌與圖示）。
   - 內部只有一張照片（無障礙廁間），其餘各間的設備位置是依告示牌圖示推的，形體都簡化；扶手、捲紙架、按鈕面板沒做。
   - 儲藏室內容是猜的（清潔水槽與層架）；右面儲藏室門旁的第二個開口當成通風格柵。
   - 背面通道外的鐵道擋土牆、圍籬與周邊建物。 */
ToiletKit.register(15,{name:"惠比壽站西口",by:"佐藤可士和",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,night=k.night,PI=Math.PI,i,j;
  var S=5.296e-4,XC=11866,YC=17246.5;                  /* 平面圖座標 → 公尺 */
  function px(X){return (X-XC)*S;}function pz(Y){return (YC-Y)*S;}
  var STEEL=0xeeece6,DOOR=0xc3c6c4,STONE=0xe9e5dc,WARM=0xffd9a2,DOC=typeof document!=="undefined";
  function P(part,o){o=o||{};o.part=part;return o;}

  /* 夜晚的「依高度發光貼圖」：v＝0 在 y0、v＝1 在 y1；beams 有值時在貼圖上畫光束（u 沿著牆面 0～1） */
  function glowTex(beams,hot){var c=document.createElement("canvas");c.width=256;c.height=128;var x=c.getContext("2d");
    var g=x.createLinearGradient(0,128,0,0);g.addColorStop(0,hot?"#a8865c":"#9b7c56");g.addColorStop(.35,"#6b5a45");g.addColorStop(1,"#3a352f");x.fillStyle=g;x.fillRect(0,0,256,128);
    x.globalCompositeOperation="lighter";
    (beams||[]).forEach(function(u){x.save();x.translate(u*256,128*.62);x.scale(1,5.2);
      var r=x.createRadialGradient(0,0,0,0,0,15);r.addColorStop(0,"rgba(255,206,140,.85)");r.addColorStop(.5,"rgba(255,190,120,.35)");r.addColorStop(1,"rgba(255,190,120,0)");
      x.fillStyle=r;x.beginPath();x.arc(0,0,15,0,PI*2);x.fill();x.restore();});
    var t=new T.CanvasTexture(c);t.wrapS=T.RepeatWrapping;return t;}
  /* 幾何的 uv：u 由 uf(世界座標) 算，v 由高度算 */
  function setUV(m,uf,y0,y1){var g=m.geometry,p=g.attributes.position.array,n=p.length/3,uv=new Float32Array(n*2),v=new T.Vector3();
    for(i=0;i<n;i++){v.set(p[i*3],p[i*3+1],p[i*3+2]).add(m.position);uv[i*2]=uf(v);uv[i*2+1]=Math.max(0,Math.min(1,(v.y-y0)/(y1-y0)));}
    g.setAttribute("uv",new T.BufferAttribute(uv,2));}
  function upLit(m,tex,uf,y0,y1){if(!night||!DOC)return m;setUV(m,uf||function(){return .5;},y0,y1);
    m.material.color.set(0x8c8a84);m.material.emissive=new T.Color(0xffffff);m.material.emissiveMap=tex;m.material.emissiveIntensity=1;m.material.needsUpdate=true;return m;}
  var WALLTEX=night&&DOC?glowTex(null,true):null;

  /* ---------- 主體 ---------- */
  var CX0=px(8205),CX1=px(17540),CZF=pz(13571),CZB=pz(20923),CH=3.0;   /* x −1.94～3.00、z +1.95～−1.95 */
  var Y0F=.04,WT=.12,PT=.075,DH=2.15;                                      /* 主體底、外牆厚、隔牆厚、門洞高 */
  /* 外牆：沿 x 的牆 z 固定；夜晚下亮上暗 */
  function wx(a,b,z,t,h0,h1){return upLit(box(b-a,h1-h0,t,WH,(a+b)/2,Y0F+(h0+h1)/2,z,P("wall")),WALLTEX,null,0,CH+.3);}
  function wz(a,b,x,t,h0,h1){return upLit(box(t,h1-h0,Math.abs(b-a),WH,x,Y0F+(h0+h1)/2,(a+b)/2,P("wall")),WALLTEX,null,0,CH+.3);}
  var zf=CZF-WT/2,zb=CZB+WT/2,xl=CX0+WT/2,xr=CX1-WT/2;
  function runX(z,cuts){var a=CX0;cuts.forEach(function(c){wx(a,c[0],z,WT,0,CH);wx(c[0],c[1],z,WT,DH,CH);a=c[1];});wx(a,CX1,z,WT,0,CH);}
  runX(zf,[[px(8698),px(9906)],[px(11669),px(12877)]]);
  runX(zb,[[px(10544),px(11752)],[px(14331),px(15539)]]);
  wz(CZF,CZB,xl,WT,0,CH);
  wz(CZF,pz(13791),xr,WT,0,CH);wz(pz(13791),pz(15648),xr,WT,DH,CH);wz(pz(15648),pz(18007),xr,WT,0,CH);
  wz(pz(18007),pz(19175),xr,WT,DH,CH);wz(pz(19175),CZB,xr,WT,0,CH);
  box(.02,.62,.62,DOOR,CX1+.01,1.5,pz(19840),P("wall"));                  /* 儲藏室旁的通風格柵 */
  /* 地板與屋頂（屋頂可掀開俯看內部） */
  box(CX1-CX0-2*WT,.03,CZF-CZB-2*WT,0xb5b6b2,(CX0+CX1)/2,Y0F+.015,(CZF+CZB)/2,P("floor",{glow:night?0x6e6c66:false}));
  box(CX1-CX0,.12,CZF-CZB,WH,(CX0+CX1)/2,Y0F+CH-.06,(CZF+CZB)/2,P("roof",{glow:night?0x3a3631:false}));
  box(CX1-CX0+.06,.08,.06,STEEL,(CX0+CX1)/2,CH+.08,CZF,P("roof"));box(CX1-CX0+.06,.08,.06,STEEL,(CX0+CX1)/2,CH+.08,CZB,P("roof"));
  box(.06,.08,CZF-CZB,STEEL,CX0,CH+.08,0,P("roof"));box(.06,.08,CZF-CZB,STEEL,CX1,CH+.08,0,P("roof"));

  /* ---------- 內部：隔牆（平面圖第 9 號） ---------- */
  var IN_C=night?0xf2efe8:WH,IO=P("inner",{glow:night?0x9c978c:false});
  var ZS=(pz(17587)+pz(17728))/2;                                         /* 前後兩排之間的中牆 z≈−0.22 */
  function ix(a,b,z){box(b-a,CH-.12,PT,IN_C,(a+b)/2,Y0F+(CH-.12)/2,z,IO);}
  function iz(a,b,x){box(PT,CH-.12,Math.abs(b-a),IN_C,x,Y0F+(CH-.12)/2,(a+b)/2,IO);}
  ix(CX0+WT,CX1-WT,ZS);
  iz(zf-WT/2,ZS,(px(10305)+px(10444))/2);iz(zf-WT/2,ZS,(px(13399)+px(13538))/2);   /* 前排：小廁間｜親子間｜無障礙廁間 */
  iz(ZS,zb+WT/2,(px(12085)+px(12224))/2);iz(ZS,zb+WT/2,(px(15862)+px(16001))/2);   /* 後排：A 間｜B 間｜儲藏室 */

  /* ---------- 內部：設備（位置依現場告示牌的圖示） ---------- */
  var SAN=0xfbfbf8,GREY=0xb9bcbc,MIR=0xb8c7cc,BED=0xc9cbc8,FL=Y0F+.03,IG=night?0x8a877f:false;
  function F(o){o.glow=IG;o.part="fixture";return o;}
  function at(x,z,ry,off,side){return [x+Math.sin(ry)*off+Math.cos(ry)*(side||0),z+Math.cos(ry)*off-Math.sin(ry)*(side||0)];}
  /* 壁掛馬桶：ry 是馬桶朝向（0＝朝 +z），x,z 是靠牆的點 */
  function toilet(x,z,ry){var a=at(x,z,ry,.12),b=at(x,z,ry,.38);
    box(.42,.85,.24,SAN,a[0],FL+.425,a[1],F({ry:ry}));cyl(.19,.15,.26,SAN,b[0],FL+.3,b[1],F({ry:ry,sc:[1,1,1.35]}),14);
    cyl(.2,.2,.04,SAN,b[0],FL+.45,b[1],F({ry:ry,sc:[1,1,1.35]}),14);}
  function urinal(x,z,ry){var a=at(x,z,ry,.16);cyl(.17,.13,.62,SAN,a[0],FL+.72,a[1],F({ry:ry,sc:[1,1,.85]}),12);}
  function sink(x,z,ry,w){var a=at(x,z,ry,.2),m=at(x,z,ry,.01);box(w||.45,.12,.4,SAN,a[0],FL+.76,a[1],F({ry:ry}));box((w||.45)+.1,.6,.01,MIR,m[0],FL+1.35,m[1],F({ry:ry,mirror:.6}));}
  function panel(x,z,ry,off,w,h,d,y,c){var a=at(x,z,ry,off);return box(w,h,d,c,a[0],FL+y,a[1],F({ry:ry}));}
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
  cyl(.017,.017,.7,GREY,1.45,FL+.72,ZS+.42,F({rx:PI/2}),6);cyl(.017,.017,.7,GREY,2.05,FL+.72,ZS+.42,F({rx:PI/2}),6);   /* 兩側扶手 */
  /* A 間（後排左）：馬桶靠左牆朝 +x，小便斗在後牆，洗手器靠中牆 */
  toilet(IXL,-.75,PI/2);urinal(-1.35,IZB,PI);sink(-.3,ZS-PT/2,PI,.36);
  /* B 間：同樣的配置 */
  toilet(px(12224),-.75,PI/2);urinal(.65,IZB,PI);sink(1.85,ZS-PT/2,PI,.36);
  /* 儲藏室：清潔用水槽與層架 */
  panel(IXR,-1.4,-PI/2,.25,.5,.75,.45,.38,GREY);panel(px(16001),-1.0,PI/2,.15,.9,1.8,.28,.9,GREY);

  /* 門（不鏽鋼，略凸出牆面）。正面兩扇、背面兩扇開向通道；右面兩扇開向小路 */
  function doorZ(x0,x1,z,s){box(x1-x0,2.1,.03,DOOR,(x0+x1)/2,1.09,z+s*.015,P("inner",{mirror:.25}));}
  function doorX(z0,z1,x){box(.03,2.1,Math.abs(z1-z0),DOOR,x+.015,1.09,(z0+z1)/2,P("inner",{mirror:.25}));}
  doorZ(px(8698),px(9906),CZF,1);   doorZ(px(11669),px(12877),CZF,1);    /* 小廁間、親子／人工肛門間 */
  doorZ(px(10544),px(11752),CZB,-1);doorZ(px(14331),px(15539),CZB,-1);   /* 兩間含小便斗的廁間 */
  doorX(pz(13791),pz(15648),CX1);   doorX(pz(18007),pz(19175),CX1);      /* 無障礙廁間（拉門）、儲藏室 */
  /* 右面門上的小雨遮與筒燈 */
  [[pz(13791),pz(15648)],[pz(18007),pz(19175)]].forEach(function(d){
    var zc=(d[0]+d[1])/2,w=Math.abs(d[1]-d[0])+.3;
    box(.45,.04,w,STEEL,CX1+.225,2.32,zc,P("wall"));
    cyl(.06,.06,.05,night?0xfff1cf:0xd8d6d0,CX1+.22,2.28,zc,P("fixture",{glow:true}),12);
  });

  /* ---------- 地坪、通道地面與燈 ---------- */
  box(6.8,.04,7.05,STONE,0,.02,.275,P("site"));
  /* 通道地面（U 字形，夜晚被上照燈打亮；百葉下緣的縫裡看得到） */
  var CG=P("site",{glow:night?0xb8925e:false}),L=3.0;
  box(2*L-.04,.012,L-CZF-.02,STONE,0,.046,(L+CZF)/2,CG);box(2*L-.04,.012,L-CZF-.02,STONE,0,.046,-(L+CZF)/2,CG);
  box(L+CX0-.02,.012,2*CZF,STONE,(-L+CX0)/2,.046,0,CG);
  /* 右面門口的地面暖光 */
  if(night)box(.36,.006,3.2,WARM,CX1+.2,.045,.2,P("site",{op:.28,glow:0xe0a868}));
  /* 地坪外緣的小地燈 */
  for(i=0;i<8;i++)cyl(.055,.055,.012,night?0xfff0c8:0xd6d3cb,-3.15+i*.9,.046,3.5,P("site",{glow:true}),12);
  for(i=0;i<6;i++)cyl(.055,.055,.012,night?0xfff0c8:0xd6d3cb,-3.22,.046,-2.4+i*.95,P("site",{glow:true}),12);

  /* ---------- 百葉（三面，每面的片條合成一個幾何） ---------- */
  var DEP=.1,TILT=25*PI/180,Y0=.32,PY=3.45,PITCH=.095,N=Math.round((PY-.04-Y0)/PITCH)+1;
  var UP=[1/12,3/12,5/12,7/12,9/12,11/12];                               /* 每面 6 道上照燈 */
  function slats(len,place){var list=[],g,m=new T.Matrix4();
    for(j=0;j<N;j++){g=new T.PlaneGeometry(len,DEP).toNonIndexed();g.rotateX(-PI/2);place(Y0+j*PITCH,m);g.applyMatrix4(m);list.push(g);}
    var n=0,off=0,a;list.forEach(function(x){n+=x.attributes.position.array.length;});a=new Float32Array(n);
    list.forEach(function(x){a.set(x.attributes.position.array,off);off+=x.attributes.position.array.length;});
    var out=new T.BufferGeometry();out.setAttribute("position",new T.BufferAttribute(a,3));out.computeVertexNormals();return out;}
  function mat(pos,rot){return new T.Matrix4().compose(pos,new T.Quaternion().setFromEuler(rot),new T.Vector3(1,1,1));}
  var BEAMTEX=night&&DOC?glowTex(UP):null;
  /* 片條是薄板（雙面）；夜晚用畫了光束的發光貼圖 */
  function lv(geo,uf){var m=add(geo,WH,0,0,0,P("wall"));m.material.side=T.DoubleSide;return upLit(m,BEAMTEX,uf,Y0-.05,PY);}
  lv(slats(2*L,function(y,m){m.copy(mat(new T.Vector3(0,y,L-DEP/2),new T.Euler(TILT,0,0)));}),function(v){return (v.x+L)/(2*L);});          /* 正面：外緣朝 +z 往下斜 */
  lv(slats(2*L,function(y,m){m.copy(mat(new T.Vector3(0,y,-L+DEP/2),new T.Euler(-TILT,0,0)));}),function(v){return (L-v.x)/(2*L);});        /* 背面 */
  lv(slats(2*L,function(y,m){m.copy(mat(new T.Vector3(-L+DEP/2,y,0),new T.Euler(-TILT,PI/2,0,"YXZ")));}),function(v){return (v.z+L)/(2*L);}); /* 左面 */
  /* 百葉腳下的上照燈（每道光束一顆） */
  UP.forEach(function(u){var a=-L+u*2*L,o=P("fixture",{glow:night?0xffe2b0:false});
    cyl(.045,.05,.05,0xcfccc4,a,.07,L-.22,o,10);cyl(.045,.05,.05,0xcfccc4,a,.07,-L+.22,o,10);
    cyl(.045,.05,.05,0xcfccc4,-L+.22,.07,a,o,10);});

  /* ---------- 百葉後的鋼骨（通道內部照片）：方鋼柱、柱頂水平梁、頂梁、梁下筒燈、水平 X 拉桿 ---------- */
  var IN=L-.17,BY=CH+.12,CS=.13;
  var fx=[-IN,-1.5,0,1.5,IN+.1],lz=[-1.5,0,1.5];
  var PO=P("wall",{glow:night?0x6e6558:false});                          /* 柱子夜晚被上照燈帶到一點光 */
  fx.forEach(function(x){box(CS,PY,CS,STEEL,x,PY/2,IN,PO);box(CS,PY,CS,STEEL,x,PY/2,-IN,PO);});
  lz.forEach(function(z){box(CS,PY,CS,STEEL,-IN,PY/2,z,PO);});
  /* 柱頂一圈水平梁（沿百葉內側） */
  box(2*IN+.1,.14,.1,STEEL,.05,PY-.07,IN,P("roof"));box(2*IN+.1,.14,.1,STEEL,.05,PY-.07,-IN,P("roof"));box(.1,.14,2*IN,STEEL,-IN,PY-.07,0,P("roof"));
  /* 頂梁：從百葉柱跨到主體屋頂邊，梁下掛筒燈 */
  var DL=night?0xfff4dc:0xdedcd5;
  [-1.5,0,1.5].forEach(function(x){
    box(.09,.14,IN-CZF+.3,STEEL,x,BY,(IN+CZF-.3)/2,P("roof"));box(.09,.14,IN-CZF+.3,STEEL,x,BY,-(IN+CZF-.3)/2,P("roof"));
    cyl(.07,.07,.14,DL,x,BY-.15,(IN+CZF)/2,P("fixture",{glow:true}),12);cyl(.07,.07,.14,DL,x,BY-.15,-(IN+CZF)/2,P("fixture",{glow:true}),12);});
  box(.09,.14,IN-CZF+.3,STEEL,IN+.1,BY,(IN+CZF-.3)/2,P("roof"));box(.09,.14,IN-CZF+.3,STEEL,IN+.1,BY,-(IN+CZF-.3)/2,P("roof"));
  lz.forEach(function(z){box(IN+CX0+.3,.14,.09,STEEL,(-IN+CX0+.3)/2,BY,z,P("roof"));cyl(.07,.07,.14,DL,(-IN+CX0)/2,BY-.15,z,P("fixture",{glow:true}),12);});
  /* 水平 X 拉桿（通道頂部，每一跨兩根） */
  function rod(x0,z0,x1,z1){var dx=x1-x0,dz=z1-z0,len=Math.hypot(dx,dz);
    cyl(.012,.012,len,STEEL,(x0+x1)/2,BY+.02,(z0+z1)/2,P("roof",{rz:PI/2,ry:-Math.atan2(dz,dx)}),6);}
  [[-1.5,0],[0,1.5],[1.5,IN+.1]].forEach(function(b){
    rod(b[0],IN,b[1],CZF);rod(b[0],CZF,b[1],IN);rod(b[0],-IN,b[1],-CZF);rod(b[0],-CZF,b[1],-IN);});
  [[-1.5,0],[0,1.5]].forEach(function(b){rod(-IN,b[0],CX0,b[1]);rod(CX0,b[0],-IN,b[1]);});
}});
