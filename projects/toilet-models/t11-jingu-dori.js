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
   - 核心：半徑 2.35、高 2.7，頂上一圈暖色燈帶；走廊天花板也在 2.7。核心外殼開三個口（正面だれでも、背面兩側男女），口高 2.1。

   內部（2026-12-03 依 Xian 補的第二張案內圖、だれでも WC 與走廊洗手台的官方照片修正；男女廁仍沒有內部照片）：
   - 核心半徑改為 2.35（案內圖上核心約是格柵圈的 0.57 倍），走廊因此寬約 1.6。
   - 前半中間是だれでも WC（約 2.1 × 2.0，灰色牆板）：背牆左是洗手台和鏡子、右是壁掛馬桶、兩支可掀扶手與操作面板；
     右牆靠裡是オストメイト，左牆是摺疊尿布台，左前角一座小洗手台。
   - 後半由中央牆分成左男（-x）右女（+x），中央牆一路延伸成背面入口正中的隔板（案內圖如此）。
     男廁兩座小便斗、一間馬桶；女廁兩間馬桶。隔間的位置與大小是推估的。
   - 洗手台在走廊上：男女各一座，順著核心彎的不鏽鋼檯面，在各自入口靠正面那一側（依走廊照片）。
   - 前半兩側的小角落當作設備間，沒有開口。案內圖上的隔牆是斜的，這裡簡化成正交。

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
  var ALU=0x9ea3a5,PANEL=0xb7bbbc,ROOF=0xa6abad,STEEL=0xc6c9c9,PAVE=0xcfcdc6,CEIL=0xd8d6d0;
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
  /* 核心外殼開三個口：正面 だれでも（寬 1.0）、背面兩側男（-x）與女（+x）的入口（寬 0.9），口高 2.1 */
  var RI=RC-.12,HD=2.1,OP=[[0,.5/RC],[-150*D,.45/RC],[150*D,.45/RC]].map(function(o){return [o[0]-o[1],o[0]+o[1]];});
  var cut=[OP[0][1],OP[2][0],OP[2][1],OP[1][0]+2*PI,OP[1][1]+2*PI,OP[0][0]+2*PI],sh=[];
  for(i=0;i<6;i+=2)sh.push(arcBand(RI,RC,cut[i],cut[i+1],HC,0));
  OP.forEach(function(o){sh.push(arcBand(RI,RC,o[0],o[1],HC-HD,HD));});
  k.tag(put(merge(sh),STEEL,{glow:0x8c6a42}),"wall");
  k.tag(put(arcBand(RC,RC+.03,0,2*PI-.001,.06,HC-.11),STEEL,{glow:0xffcf8a}),"wall");                          /* 燈帶 */
  roof(put(tf(new T.RingGeometry(RC,rAt(HC)-.06,64),[0,HC,0],PI/2),CEIL,{glow:0x5e4a32}));       /* 走廊天花板（朝下） */
  roof(put(tf(new T.CylinderGeometry(RC,RC,.05,56),[0,HC+.025,0]),CEIL));                        /* 核心天花板 */
  k.tag(put(tf(new T.CylinderGeometry(RI,RI,.03,56),[0,.055,0]),0xb3b2ad),"floor");                              /* 核心地坪 */
  /* 正面：だれでも WC 的拉門與門框；背面入口正中的隔板（案內圖上它是中央牆一路延伸到格柵，左女右男） */
  k.tag(put(merge([tf(new T.BoxGeometry(1.0,HD,.05),[0,HD/2,RC+.03]),tf(new T.BoxGeometry(1.3,.1,.07),[0,HD+.05,RC+.04]),
    tf(new T.BoxGeometry(.1,HD,.07),[-.6,HD/2,RC+.04]),tf(new T.BoxGeometry(.1,HD,.07),[.6,HD/2,RC+.04])]),PANEL),"inner");
  k.tag(put(tf(new T.BoxGeometry(.08,HC,R0-RC-.1),[0,HC/2,-(RC+R0)/2+.05]),PANEL),"wall");

  /* ================= 走廊上的洗手台（照片：男廁標誌旁，順著核心彎的不鏽鋼檯面，嵌一個圓盆） =================
     男女各一座，在各自入口靠正面那一側；後方是核心外殼上的一段退縮凹龕 */
  var cnt=[],tap=[],niche=[];
  [-1,1].forEach(function(sg){var p0=sg*112*D,p1=sg*88*D,pm=(p0+p1)/2,rb=RC+.28;
    cnt.push(arcBand(RC,RC+.5,Math.min(p0,p1),Math.max(p0,p1),.05,.78));                         /* 檯面 */
    cnt.push(arcBand(RC,RC+.46,Math.min(p0,p1),Math.max(p0,p1),.6,.18));                          /* 檯下的櫃 */
    niche.push(arcBand(RC,RC+.02,Math.min(p0,p1),Math.max(p0,p1),1.2,.83));                       /* 檯後的不鏽鋼背板 */
    tap.push(tf(new T.CylinderGeometry(.17,.12,.06,18),[rb*Math.sin(pm),.81,rb*Math.cos(pm)]),
      tf(new T.CylinderGeometry(.018,.018,.22,8),[(RC+.08)*Math.sin(pm),.94,(RC+.08)*Math.cos(pm)]),
      tf(new T.CylinderGeometry(.015,.015,.14,8),[(RC+.14)*Math.sin(pm),1.04,(RC+.14)*Math.cos(pm)],PI/2,pm));});
  k.tag(put(merge(cnt),STEEL,{mirror:.35}),"fixture");
  k.tag(put(merge(niche),0xb4b8b9,{mirror:.5}),"fixture");
  k.tag(put(merge(tap),0x9aa0a4),"fixture");

  /* ================= 內部（隔牆依兩張案內圖推估，だれでも WC 依官方照片） =================
     前半中間是だれでも WC；後半由中央牆分成左男（-x）右女（+x）；前半兩側的小角落當作設備間。 */
  var w=[],wg=[],f=[],mt=[],ZB=-.2,XC=1.05,zc=Math.sqrt(RI*RI-XC*XC);
  function wall(x0,x1,z0,z1,h,y){h=h||HC;return tf(new T.BoxGeometry(x1-x0,h,z1-z0),[(x0+x1)/2,(y||0)+h/2,(z0+z1)/2]);}
  w.push(wall(-RI,RI,ZB-.1,ZB));                         /* 前後分隔牆 */
  w.push(wall(-.05,.05,-RI,ZB-.1));                      /* 男女之間的中央牆 */
  wg.push(wall(-XC-.1,-XC,ZB,zc),wall(XC,XC+.1,ZB,zc));  /* だれでも WC 兩側牆（灰色面板） */
  /* 壁掛馬桶：碗、座、背後的水箱面板，面朝 dir（1＝朝 +z，-1＝朝 -z） */
  function wc(x,z,dir){f.push(tf(new T.BoxGeometry(.36,.3,.5),[x,.42,z+dir*.25]),tf(new T.BoxGeometry(.38,.04,.44),[x,.59,z+dir*.27]),
    tf(new T.BoxGeometry(.4,.75,.12),[x,.48,z+dir*.06]));}

  /* だれでも WC（照片）：背牆左是洗手台與鏡子、右是壁掛馬桶和兩側扶手與操作面板；右牆靠裡是オストメイト；
     左牆是摺疊尿布台；左前角一座附扶手的小洗手台 */
  f.push(wall(-.95,-.3,ZB,ZB+.42,.3,.66));                              /* 洗手台 */
  k.tag(put(wall(-.85,-.4,ZB,ZB+.02,.75,1.05),0xd9e0e3,{mirror:true}),"fixture");   /* 鏡子 */
  wc(.35,ZB,1);
  f.push(wall(-.25,.1,ZB,ZB+.03,.3,.95));                               /* 操作面板 */
  mt.push(tf(new T.CylinderGeometry(.02,.02,.7,6),[.02,.74,ZB+.38],PI/2),tf(new T.CylinderGeometry(.02,.02,.7,6),[.68,.74,ZB+.38],PI/2),
    tf(new T.CylinderGeometry(.018,.018,.9,6),[-.2,1.3,ZB+.04]));       /* 兩支可掀扶手、背牆的直扶手 */
  f.push(wall(XC-.5,XC,ZB+.1,ZB+.7,.32,.62),wall(XC-.12,XC,ZB+.1,ZB+.7,.55,.95));   /* オストメイト */
  f.push(wall(-XC,-XC+.24,ZB+.6,ZB+1.5,.95,.62));                       /* 摺疊尿布台 */
  f.push(wall(-XC,-XC+.42,zc-.75,zc-.3,.2,.7));                         /* 左前的小洗手台 */
  mt.push(tf(new T.CylinderGeometry(.02,.02,.5,6),[-XC+.46,.78,zc-.52],PI/2));

  /* 男廁：中央牆上兩座小便斗（中間一片隔板）、一間馬桶 */
  [-1.0,-1.6].forEach(function(z){f.push(tf(new T.BoxGeometry(.34,.6,.32),[-.22,.8,z]));});
  w.push(wall(-.45,-.05,-1.32,-1.28,1.0,.45));
  w.push(wall(-1.77,-1.65,-1.37,-1.32,2.0),wall(-1.05,-.95,-1.37,-1.32,2.0),wall(-1.0,-.95,-1.32,ZB-.1,2.0));
  f.push(tf(new T.BoxGeometry(.6,1.9,.03),[-1.35,1.0,-1.345]));
  wc(-1.35,ZB-.1,-1);
  /* 女廁：兩間馬桶 */
  w.push(wall(.05,.15,-1.37,-1.32,2.0),wall(.8,.95,-1.37,-1.32,2.0),wall(1.6,1.77,-1.37,-1.32,2.0),wall(.85,.9,-1.32,ZB-.1,2.0));
  f.push(tf(new T.BoxGeometry(.65,1.9,.03),[.475,1.0,-1.345]),tf(new T.BoxGeometry(.65,1.9,.03),[1.275,1.0,-1.345]));
  wc(.45,ZB-.1,-1);wc(1.3,ZB-.1,-1);
  k.tag(put(merge(w),WH),"inner");k.tag(put(merge(wg),0x8e908f),"inner");
  k.tag(put(merge(f),0xeeede9),"fixture");k.tag(put(merge(mt),0x9aa0a4),"fixture");
}});
