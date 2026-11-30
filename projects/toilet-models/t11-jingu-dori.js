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
   - 核心：半徑 2.6、高 2.7，頂上一圈暖色燈帶；走廊天花板也在 2.7。核心外殼開三個口（正面だれでも、背面兩側男女），口高 2.1。

   內部（依案內圖示意，沒有內部照片，隔牆位置與設備位置都是估的）：
   - 前半中間是だれでも WC（約 2.4 × 2.5）：馬桶、扶手、洗手台、オストメイト、尿布台、嬰兒椅。
   - 後半由中央牆分成左男（-x）右女（+x）：男廁兩座小便斗、一間馬桶、洗手台；女廁兩間馬桶、洗手台。
   - 前半兩側的小角落當作設備間，沒有開口。
   - 案內圖上的隔牆是斜的，這裡簡化成正交。

   可以掀開的部位：屋簷、簷下嵌燈、走廊與核心的天花板 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   夜晚依現場夜間照片：光從格柵和核心之間的縫透出來（核心牆面、天花板、燈帶加 glow，外層格柵不加），屋簷底下一圈嵌燈。

   沒有做：
   - 走廊上的洗手台、標示與圖示、案內圖立牌、周圍的櫻花樹。
   - 入口旁那片斜得特別多的格柵面，先用兩片外傾的平板代替。 */
ToiletKit.register(11,{name:"神宮通公園",by:"安藤忠雄",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,PI=Math.PI,D=PI/180;
  var S=.81;                                         /* 整座縮放 */
  var R0=4.0,R1=4.5,H=3.0;                           /* 格柵底部半徑、3 公尺高處半徑（約外傾 9.5 度） */
  var RC=2.6,HC=2.7;                                 /* 核心半徑、核心與天花板高 */
  var RR=6.0,RZ=.3;                                  /* 屋簷半徑、屋簷圓心往 +z 偏 */
  var WH=k.WHITE;
  function roof(m){m.userData.roof=true;m.name="roof";return m;}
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
  put(tf(new T.CylinderGeometry(5.6,5.6,.04,72),[0,.02,.2]),PAVE);

  /* ================= 格柵圓筒 ================= */
  var HALF=1.3/R0;                                   /* 門洞半寬（弧度） */
  var TOP=3.65,DOOR=HC,PITCH=.11/R0,sl=[],n=Math.round(2*PI/PITCH),i,phi,inGap;
  for(i=0;i<n;i++){phi=i*2*PI/n;
    inGap=Math.abs(Math.atan2(Math.sin(phi),Math.cos(phi)))<HALF||Math.abs(Math.atan2(Math.sin(phi-PI),Math.cos(phi-PI)))<HALF;
    sl.push(onCone(phi,inGap?DOOR:.04,TOP,.05,.11));}
  var slats=put(merge(sl),ALU);
  if(k.night)slats.children[0].visible=false;        /* 夜裡格柵太密，藏起線稿，讓縫裡的暖光透出來 */
  /* 門洞兩側的寬平板（不鏽鋼色），比格柵再往外傾一點 */
  var pl=[];[HALF+.05,-HALF-.05,PI+HALF+.05,PI-HALF-.05].forEach(function(p){pl.push(onCone(p,.04,TOP,.38,.06,.1));});
  put(merge(pl),PANEL);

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
  put(merge(sh),STEEL,{glow:0x8c6a42});
  put(arcBand(RC,RC+.03,0,2*PI-.001,.06,HC-.11),STEEL,{glow:0xffcf8a});                          /* 燈帶 */
  roof(put(tf(new T.RingGeometry(RC,rAt(HC)-.06,64),[0,HC,0],PI/2),CEIL,{glow:0x5e4a32}));       /* 走廊天花板（朝下） */
  roof(put(tf(new T.CylinderGeometry(RC,RC,.05,56),[0,HC+.025,0]),CEIL));                        /* 核心天花板 */
  put(tf(new T.CylinderGeometry(RI,RI,.03,56),[0,.055,0]),0xb3b2ad);                              /* 核心地坪 */
  /* 正面：だれでも WC 的拉門與門框；背面入口正中的隔板（左女右男） */
  put(merge([tf(new T.BoxGeometry(1.0,HD,.05),[0,HD/2,RC+.03]),tf(new T.BoxGeometry(1.3,.1,.07),[0,HD+.05,RC+.04]),
    tf(new T.BoxGeometry(.1,HD,.07),[-.6,HD/2,RC+.04]),tf(new T.BoxGeometry(.1,HD,.07),[.6,HD/2,RC+.04])]),PANEL);
  put(tf(new T.BoxGeometry(.08,HC,R0-RC-.1),[0,HC/2,-(RC+R0)/2+.05]),PANEL);

  /* ================= 內部（依案內圖示意，隔牆位置是估的） =================
     前半中間是だれでも WC；後半由中央牆分成左男（-x）右女（+x）；前半兩側的小角落當作設備間。 */
  var w=[],f=[],mt=[],ZB=-.2,XC=1.2,zc=Math.sqrt(RI*RI-XC*XC);
  function wall(x0,x1,z0,z1,h){return tf(new T.BoxGeometry(x1-x0,h||HC,z1-z0),[(x0+x1)/2,(h||HC)/2,(z0+z1)/2]);}
  w.push(wall(-RI,RI,ZB-.1,ZB));                         /* 前後分隔牆 */
  w.push(wall(-.05,.05,-RI,ZB-.1));                      /* 男女之間的中央牆 */
  w.push(wall(-XC-.1,-XC,ZB,zc),wall(XC,XC+.1,ZB,zc));   /* だれでも WC 兩側牆 */
  /* 馬桶：底座、座、水箱，面朝 dir（1＝朝 +z，-1＝朝 -z） */
  function wc(x,z,dir){f.push(tf(new T.CylinderGeometry(.19,.15,.4,14),[x,.2,z+dir*.12]),tf(new T.BoxGeometry(.38,.32,.16),[x,.56,z-dir*.08]));}
  function basin(x,z,ry){f.push(tf(new T.BoxGeometry(.48,.14,.38),[0,0,0],0,ry).translate(x,.8,z));mt.push(tf(new T.CylinderGeometry(.02,.02,.18,8),[x,.95,z]));}
  /* だれでも WC：馬桶靠後牆、洗手台在左牆、オストメイト在右牆、尿布台摺在右牆、扶手 */
  wc(.45,ZB+.05,1);
  basin(-XC+.3,1.0,PI/2);
  f.push(wall(XC-.45,XC,.25,.85,.95),wall(XC-.12,XC,1.1,1.95,.6).translate(0,.8,0),tf(new T.BoxGeometry(.3,.3,.3),[-XC+.25,1.0,.35]));
  mt.push(tf(new T.CylinderGeometry(.018,.018,.7,6),[.1,.75,.25],PI/2),tf(new T.CylinderGeometry(.018,.018,.7,6),[.8,.75,.25],PI/2));
  /* 男廁：中央牆上兩座小便斗、一間馬桶、靠近入口的洗手台 */
  [-.75,-1.35].forEach(function(z){f.push(tf(new T.BoxGeometry(.36,.62,.34),[-.23,.82,z]));});
  w.push(wall(-2.0,-1.9,-1.45,-1.4,2.0),wall(-1.1,-.95,-1.45,-1.4,2.0),wall(-1.0,-.95,-1.4,ZB,2.0));
  f.push(tf(new T.BoxGeometry(.8,1.9,.03),[-1.5,1.0,-1.43]));
  wc(-1.5,ZB+.05,-1);
  basin(-.4,-2.05,0);
  /* 女廁：兩間馬桶、洗手台 */
  w.push(wall(.05,.15,-1.45,-1.4,2.0),wall(.9,1.2,-1.45,-1.4,2.0),wall(1.95,2.0,-1.45,-1.4,2.0),wall(1.0,1.05,-1.4,ZB,2.0));
  f.push(tf(new T.BoxGeometry(.75,1.9,.03),[.525,1.0,-1.43]),tf(new T.BoxGeometry(.75,1.9,.03),[1.575,1.0,-1.43]));
  wc(.525,ZB+.05,-1);wc(1.575,ZB+.05,-1);
  basin(.4,-2.05,0);
  put(merge(w),WH);put(merge(f),0xe9e8e3);put(merge(mt),0x9aa0a4);
}});
