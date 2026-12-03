/* 第 11 番　神宮通公園｜安藤忠雄（あまやどり）
   狀態：含內部。規格見 README.md。
   單位 1 = 1 公尺；原點在筒身中心的地面；正面（有だれでも WC 門的入口）朝 +z。
   整座等比例縮小為 0.81 倍才放得進半徑 5.2 的圓（實際屋簷最遠約 6.3 公尺）。下面寫的都是縮小前的實際尺寸。

   依據：
   - Xian 的現場照片 16 張（白天正面、側面、格柵近照，夜晚四個方向）。
   - 現場的觸知案內圖：外圈兩段弧形格柵、正對的兩個出入口（可穿越），中間的核心被斜牆分成男、だれでも、女三間。
   - 公開資料：延床面積 54.47 ㎡；屋簷朝澀谷車站那一側伸得比較遠（縁側）。

   尺寸都是估的：
   - 格柵圓筒：底部半徑 4.0（約合延床面積），往上外傾約 9.5 度；格柵高到屋簷底約 3.5（照片裡約是門高的 1.7 倍）。
   - 直條格柵：寬 0.05、深 0.11、間距約 0.11（照片數的）。
   - 兩個出入口各寬約 2.6、高 2.7；門洞上方格柵照樣延續到屋簷。
   - 屋簷半徑 6.0（照片裡約是筒身頂寬的 1.3 倍），圓心往正面偏 0.3；底面從半徑 4.4 起往外上斜，簷口厚約 0.1。
     哪一側才是車站側沒有照片能確認，先假設是正面。
   - 核心：半徑 2.35、高 2.7，頂上一圈暖色燈帶；走廊天花板也在 2.7。核心外殼開三個口（正面だれでも、左右走廊的男女入口）和兩個洗手台凹龕。

   內部（2026-12-03 第二次修正：依 Xian 補的官方照片 13 張與高解析案內圖重排；男女廁仍沒有內部照片）：
   - 案內圖量出來：前後軸就是中央牆的方向；だれでも WC 偏右（x -0.9～1.3），男廁前室在左側、女廁前室在右側，
     後半由中央牆分成左男、右女的馬桶間（男 1 間、女 2 間），門朝後方的通道。
   - 入口照片：拉門左右兩片核心牆板，門左邊看得到男廁那一側的洗手台凹龕；男廁入口在左側走廊、女廁入口在右側走廊。
   - だれでも WC（灰色牆板）：背牆左是洗手台和鏡子、右是壁掛馬桶、兩支可掀扶手與操作面板；
     右牆靠裡是オストメイト，左牆是摺疊尿布台，左前角一座小洗手台。
   - 男廁前室：兩座小便斗掛在だれでも WC 左牆的外側。
   - 走廊洗手台：嵌在核心外殼的凹龕裡（案內圖上洗手台畫在核心圓內），順著核心彎的不鏽鋼檯面。
   - 核心外殼是深灰的不鏽鋼板，拉門是亮面不鏽鋼。案內圖上的牆是斜的，這裡簡化成正交。

   可以掀開的部位：屋簷、簷下嵌燈、走廊與核心的天花板 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   夜晚依現場夜間照片：光從格柵和核心之間的縫透出來（核心牆面、天花板、燈帶加 glow，外層格柵不加），屋簷底下一圈嵌燈。

   沒有做：
   - 標示與圖示、案內圖立牌、周圍的櫻花樹；嬰兒椅。
   - 入口旁那片斜得特別多的格柵面，先用兩片外傾的平板代替。 */
ToiletKit.register(11,{name:"神宮通公園",by:"安藤忠雄",level:"含內部",scale:.81,view:0,build:function(k){
  var T=k.THREE,add=k.add,PI=Math.PI,D=PI/180;
  var S=.81;                                         /* 整座縮放 */
  var R0=4.0,R1=4.5,H=3.0;                           /* 格柵底部半徑、3 公尺高處半徑（約外傾 9.5 度） */
  var RC=2.35,HC=2.7;                                /* 核心半徑、核心與天花板高 */
  var RR=6.0,RZ=.3;                                  /* 屋簷半徑、屋簷圓心往 +z 偏 */
  var WH=k.WHITE;
  function roof(m){k.tag(m,"roof");m.name="roof";return m;}
  var ALU=0x9ea3a5,PANEL=0xb7bbbc,ROOF=0xa6abad,STEEL=0x7c7f80,PAVE=0xcfcdc6,CEIL=0xd8d6d0;
  var lean=Math.atan((R1-R0)/H);
  function rAt(y){return R0+(R1-R0)*y/H;}

  /* ---------- 小工具 ---------- */
  var SM=new T.Matrix4().makeScale(S,S,S);
  function put(g,c,o){g.applyMatrix4(SM);return add(g,c,0,0,0,o);}
  function tf(g,pos,rx,ry){var m=new T.Matrix4().compose(new T.Vector3(pos[0],pos[1],pos[2]),
      new T.Quaternion().setFromEuler(new T.Euler(rx||0,ry||0,0,"YXZ")),new T.Vector3(1,1,1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var a=[],i,j,p;for(i=0;i<list.length;i++){p=list[i].attributes.position.array;for(j=0;j<p.length;j++)a.push(p[j]);}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(a),3));g.computeVertexNormals();return g;}
  /* 沿外傾的圓錐面放一片直立的板：φ 從 +z 往 +x 量，w 是切線方向寬、d 是徑向深、off 是往外推 */
  function onCone(phi,y0,y1,w,d,off){var ym=(y0+y1)/2,r=rAt(ym)+(off||0),len=(y1-y0)/Math.cos(lean);
    return tf(new T.BoxGeometry(w,len,d),[r*Math.sin(phi),ym,r*Math.cos(phi)],lean,phi);}

  /* ================= 地坪 ================= */
  k.tag(put(tf(new T.CylinderGeometry(5.6,5.6,.04,72),[0,.02,.2]),PAVE),"site");

  /* ================= 格柵圓筒 ================= */
  var HALF=1.3/R0;                                   /* 門洞半寬（弧度） */
  var TOP=3.65,DOOR=HC,PITCH=.11/R0,sl=[],n=Math.round(2*PI/PITCH),i,phi,inGap;
  for(i=0;i<n;i++){phi=i*2*PI/n;
    inGap=Math.abs(Math.atan2(Math.sin(phi),Math.cos(phi)))<HALF||Math.abs(Math.atan2(Math.sin(phi-PI),Math.cos(phi-PI)))<HALF;
    sl.push(onCone(phi,inGap?DOOR:.04,TOP,.05,.11));}
  var slats=k.tag(put(merge(sl),ALU),"wall");
  if(k.night)slats.children[0].visible=false;        /* 夜裡格柵太密，藏起線稿，讓縫裡的暖光透出來 */
  /* 門洞兩側的寬平板（不鏽鋼色），比格柵再往外傾一點 */
  var pl=[];[HALF+.05,-HALF-.05,PI+HALF+.05,PI-HALF-.05].forEach(function(p){pl.push(onCone(p,.04,TOP,.38,.06,.1));});
  k.tag(put(merge(pl),PANEL),"wall");

  /* ================= 屋簷：上面平、底面往外上斜的薄圓盤 ================= */
  var prof=[[.01,3.5],[4.4,3.5],[RR,3.72],[RR,3.82],[.01,3.86]].map(function(p){return new T.Vector2(p[0],p[1]);});
  roof(put(tf(new T.LatheGeometry(prof,72),[0,0,RZ]),ROOF));
  /* 簷下一圈嵌燈 */
  var dl=[];for(i=0;i<12;i++){phi=(i+.5)*PI/6;dl.push(tf(new T.CylinderGeometry(.07,.07,.02,12),[5.3*Math.sin(phi),3.6,RZ+5.3*Math.cos(phi)]));}
  roof(put(merge(dl),0xf4f1e8,{glow:0xffe2b0}));

  /* ================= 核心：外殼與走廊天花板 ================= */
  /* 平面上的形狀 [x, z] 往上擠出 h */
  function slab(pts,h,y){var sh=new T.Shape(),j;for(j=0;j<pts.length;j++){if(j)sh.lineTo(pts[j][0],-pts[j][1]);else sh.moveTo(pts[j][0],-pts[j][1]);}
    var g=new T.ExtrudeGeometry(sh,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return tf(g,[0,y||0,0]);}
  function arcPts(r,p0,p1,m){var o=[],j,q;for(j=0;j<=m;j++){q=p0+(p1-p0)*j/m;o.push([r*Math.sin(q),r*Math.cos(q)]);}return o;}
  function arcBand(r0,r1,p0,p1,h,y){var m=Math.max(4,Math.round(Math.abs(p1-p0)/(5*D)));return slab(arcPts(r1,p0,p1,m).concat(arcPts(r0,p1,p0,m)),h,y);}
  /* 核心外殼開口（2026-12-03 依官方照片與高解析案內圖重排）：
     正面だれでも WC 的拉門（寬 1.0）；男廁入口在左側走廊（φ -75°）、女廁入口在右側走廊（φ +55°），寬 0.9，口高 2.1。
     走廊洗手台的凹龕：男 φ -45°、女 φ +82°（案內圖上洗手台在核心圓內，所以是嵌進核心外殼的凹龕）。 */
  var RI=RC-.12,HD=2.1;
  var OP=[[0,.5/RC],[-75*D,.45/RC],[55*D,.45/RC]].map(function(o){return [o[0]-o[1],o[0]+o[1]];});
  var NI=[[-45*D,.55/RC],[82*D,.55/RC]].map(function(o){return [o[0]-o[1],o[0]+o[1]];});
  var holes=OP.concat(NI).map(function(o){return [(o[0]+2*PI)%(2*PI),(o[1]+2*PI)%(2*PI)];}).sort(function(p,q){return p[0]-q[0];});
  var sh=[];
  for(i=0;i<holes.length;i++){var e0=holes[i][1],e1=holes[(i+1)%holes.length][0];if(e1<e0)e1+=2*PI;sh.push(arcBand(RI,RC,e0,e1,HC,0));}
  OP.forEach(function(o){sh.push(arcBand(RI,RC,o[0],o[1],HC-HD,HD));});
  /* 凹龕：洗手台以上 0.85–2.1 往內退 0.35，退進去的背板與頂板 */
  var nk=[];NI.forEach(function(o){sh.push(arcBand(RI,RC,o[0],o[1],HC-HD,HD));
    nk.push(arcBand(RC-.4,RC-.35,o[0],o[1],HD,0),arcBand(RC-.4,RC,o[0],o[1],.05,HD-.05));});
  k.tag(put(merge(sh),STEEL,{glow:0x8c6a42,mirror:.3}),"wall");
  k.tag(put(merge(nk),0xb4b8b9,{mirror:.5}),"wall");
  k.tag(put(arcBand(RC,RC+.03,0,2*PI-.001,.06,HC-.11),STEEL,{glow:0xffcf8a}),"wall");                          /* 燈帶 */
  roof(put(tf(new T.RingGeometry(RC,rAt(HC)-.06,64),[0,HC,0],PI/2),CEIL,{glow:0x5e4a32}));       /* 走廊天花板（朝下） */
  roof(put(tf(new T.CylinderGeometry(RC,RC,.05,56),[0,HC+.025,0]),CEIL));                        /* 核心天花板 */
  k.tag(put(tf(new T.CylinderGeometry(RI,RI,.03,56),[0,.055,0]),0xb3b2ad),"floor");              /* 核心地坪 */
  /* 正面：だれでも WC 的拉門（亮面不鏽鋼）與門框；背面入口正中的隔板（中央牆一路延伸到格柵） */
  k.tag(put(merge([tf(new T.BoxGeometry(1.0,HD,.05),[0,HD/2,RC+.03]),tf(new T.BoxGeometry(1.3,.1,.07),[0,HD+.05,RC+.04]),
    tf(new T.BoxGeometry(.1,HD,.07),[-.6,HD/2,RC+.04]),tf(new T.BoxGeometry(.1,HD,.07),[.6,HD/2,RC+.04])]),PANEL,{mirror:.4}),"inner");
  k.tag(put(tf(new T.BoxGeometry(.08,HC,R0-RC-.1),[.1,HC/2,-(RC+R0)/2+.05]),PANEL),"wall");

  /* ================= 走廊洗手台：嵌在凹龕裡、順著核心彎的不鏽鋼檯面與圓盆 ================= */
  var cnt=[],tap=[];
  NI.forEach(function(o){var pm=(o[0]+o[1])/2,rb=RC-.12;
    cnt.push(arcBand(RC-.35,RC+.12,o[0],o[1],.05,.78),arcBand(RC-.35,RC+.05,o[0],o[1],.6,.18));
    tap.push(tf(new T.CylinderGeometry(.17,.12,.06,18),[rb*Math.sin(pm),.81,rb*Math.cos(pm)]),
      tf(new T.CylinderGeometry(.018,.018,.22,8),[(RC-.3)*Math.sin(pm),.94,(RC-.3)*Math.cos(pm)]),
      tf(new T.CylinderGeometry(.015,.015,.14,8),[(RC-.24)*Math.sin(pm),1.04,(RC-.24)*Math.cos(pm)],PI/2,pm));});
  k.tag(put(merge(cnt),0xb4b8b9,{mirror:.35}),"fixture");
  k.tag(put(merge(tap),0x9aa0a4),"fixture");

  /* ================= 內部（依高解析案內圖量的位置；男女廁沒有內部照片，設備是推估） =================
     中間是だれでも WC（x -0.9～1.3、z -0.5～前緣，約 2.2 × 2.5）；
     左側是男廁前室（小便斗），右側是女廁前室；後半由中央牆（x 0.1）分成左男、右女的馬桶間，門朝後方的通道。 */
  var w=[],wg=[],f=[],mt=[],XL=-.9,XR=1.3,ZB=-.5,XM=.1;
  function edgeZ(x){return Math.sqrt(Math.max(0,RI*RI-x*x));}
  function wall(x0,x1,z0,z1,h,y){h=h||HC;return tf(new T.BoxGeometry(x1-x0,h,z1-z0),[(x0+x1)/2,(y||0)+h/2,(z0+z1)/2]);}
  wg.push(wall(XL-.1,XR+.1,ZB-.1,ZB));                                   /* だれでも WC 背牆（前後分隔） */
  wg.push(wall(XL-.1,XL,ZB,edgeZ(XL)),wall(XR,XR+.1,ZB,edgeZ(XR)));      /* だれでも WC 兩側牆 */
  w.push(wall(XM-.05,XM+.05,-RI,ZB-.1));                                 /* 中央牆 */
  /* 壁掛馬桶：碗、座、背後的水箱面板，面朝 dir（1＝朝 +z，-1＝朝 -z） */
  function wc(x,z,dir){f.push(tf(new T.BoxGeometry(.36,.3,.5),[x,.42,z+dir*.25]),tf(new T.BoxGeometry(.38,.04,.44),[x,.59,z+dir*.27]),
    tf(new T.BoxGeometry(.4,.75,.12),[x,.48,z+dir*.06]));}

  /* だれでも WC（照片）：背牆左是洗手台與鏡子、右是壁掛馬桶和兩支可掀扶手與操作面板；
     右牆靠裡是オストメイト，左牆是摺疊尿布台，左前角一座小洗手台 */
  f.push(wall(-.65,0,ZB,ZB+.42,.3,.66));                                 /* 洗手台 */
  k.tag(put(wall(-.55,-.1,ZB,ZB+.02,.75,1.05),0xd9e0e3,{mirror:true}),"fixture");   /* 鏡子 */
  wc(.6,ZB,1);
  f.push(wall(.05,.35,ZB,ZB+.03,.3,.95));                                /* 操作面板 */
  mt.push(tf(new T.CylinderGeometry(.02,.02,.7,6),[.27,.74,ZB+.38],PI/2),tf(new T.CylinderGeometry(.02,.02,.7,6),[.93,.74,ZB+.38],PI/2),
    tf(new T.CylinderGeometry(.018,.018,.9,6),[.1,1.3,ZB+.04]));
  f.push(wall(XR-.5,XR,ZB+.15,ZB+.75,.32,.62),wall(XR-.12,XR,ZB+.15,ZB+.75,.55,.95));   /* オストメイト */
  f.push(wall(XL,XL+.24,ZB+.7,ZB+1.6,.95,.62));                          /* 摺疊尿布台 */
  f.push(wall(XL,XL+.42,ZB+1.85,ZB+2.3,.2,.7));                          /* 左前的小洗手台 */
  mt.push(tf(new T.CylinderGeometry(.02,.02,.5,6),[XL+.46,.78,ZB+2.07],PI/2));

  /* 男廁：前室在左側，兩座小便斗掛在だれでも WC 的左牆外側（中間一片隔板）；後方一間馬桶，門朝後 */
  [.75,-.05].forEach(function(z){f.push(tf(new T.BoxGeometry(.32,.6,.34),[XL-.27,.8,z]));});
  w.push(wall(XL-.5,XL-.1,.33,.37,1.0,.45));
  var ZS=-1.55;                                                          /* 馬桶間的門那一道牆 */
  w.push(wall(XL,XL+.12,ZS-.05,ZS),wall(XM-.15,XM-.05,ZS-.05,ZS),wall(XL,XL+.1,ZS,ZB-.1,2.0));
  f.push(tf(new T.BoxGeometry(.7,1.9,.03),[(XL+XM)/2,1.0,ZS-.03]));
  wc((XL+XM)/2,ZB-.1,-1);
  /* 女廁：前室在右側；後方兩間馬桶，門朝後，右邊留通道 */
  var XW=1.55;
  w.push(wall(XM+.05,XM+.12,ZS-.05,ZS),wall(.83,.87,ZS-.05,ZS),wall(XW-.07,XW,ZS-.05,ZS),wall(.83,.87,ZS,ZB-.1,2.0),wall(XW-.07,XW,ZS,ZB-.1,2.0));
  f.push(tf(new T.BoxGeometry(.7,1.9,.03),[(XM+.12+.83)/2,1.0,ZS-.03]),tf(new T.BoxGeometry(.6,1.9,.03),[(.87+XW-.07)/2,1.0,ZS-.03]));
  wc((XM+.87)/2,ZB-.1,-1);wc((.87+XW)/2,ZB-.1,-1);
  k.tag(put(merge(w),WH),"inner");k.tag(put(merge(wg),0x8e908f),"inner");
  k.tag(put(merge(f),0xeeede9),"fixture");k.tag(put(merge(mt),0x9aa0a4),"fixture");
}});
