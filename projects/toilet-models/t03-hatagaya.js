/* 第 3 番　幡谷｜Miles Pennington／東大 DLX Design Lab
   狀態：含內部。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（中央大廳的開口）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 12 張（路口對面的正面三張、左前與右前、大廳內部、V 形長椅、男廁的洗手台與小便斗）。
   - 現場的觸知平面牌：外形、大廳、三間廁所與管道間的位置都照它排。平面座標直接用牌面的像素，再乘上比例。
   - 官方照片 16 張（2026-12-03）：白天正面與側面、左側長牆、傍晚與夜晚各角度、從大廳往外看、長椅近景、兩間多功能廁所內部。

   尺寸都是估的：
   - 比例基準是中央大廳寬 4.2 公尺（由門寬約 0.9 公尺與照片比例估），換算牌面 1 像素 = 1.2 公分；
     整座約寬 9.2、深 7.6 公尺。
   - 高度由照片估：大廳左前角最高 4.0，正面右端 3.4，背後尖端 2.8，左翼尖端 2.6。
   - 屋頂是兩個斜面，屋脊沿大廳左牆往後，碰到左後長牆的地方最高；這面長牆在官方照片裡中段隆起、兩端較低，
     依它調了屋脊後端的高度。

   夜晚（依官方傍晚與夜晚照片）：
   - 天花板上的小聚光燈打在大廳三面白牆上，牆面留下一個個由上往下的光斑；天花板本身也被照亮。
   - 大廳地面最亮，往廣場淡出。門上的霧玻璃只是微亮，牆角細窗是暗的，外牆不發光。

   可以掀開的部位：屋頂、天花板與小燈標成 roof。零件類別都已標上。

   沒有做：
   - 右前方通往路口的階梯、扶手與階梯旁的地燈，正前方與右側的植栽帶（會超出範圍圓）。
   - 門上的圖示、牌面文字、牆上的按鈕與監視器（規格：不放標誌與圖示）。
   - 屋頂沖孔鋼板的小孔；只做了淺灰色的頂面與深色的細邊。
   - 廣場與大廳地上的不鏽鋼圓蓋（長椅可以移位插入的座）：傍晚照片裡外側幾個透出金色，夜晚照片裡是銀色，
     不確定是不是燈，先不讓它發光。
   - 兩間多功能廁所的設備依官方照片的組成（不鏽鋼矮櫃、馬桶與扶手、洗手台與鏡子、造口沖洗台、尿布台、通氣管）
     沿牆排，位置是推的；男廁是依 Xian 的照片。 */
ToiletKit.register(3,{name:"幡谷",by:"Miles Pennington／東大 DLX Design Lab",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,night=k.night,tag=k.tag;
  var S=.012,CX=690,CY=693;                 /* 牌面像素 → 公尺；(CX,CY) 是外形外接圓的圓心 */
  var EDGE=0x3a3c40,ROOFTOP=0xc9cbcb,STONE=0xd2d4d4,TILE=0xb4b3ae,WOOD=0x8a5232,STEEL=0xb4b8ba,FROST=0xc3cdc8,SLIT=0x8fa29c,
      WARM=0xffe2b8,DOOR=0xe7e5df,SOIL=0x5c4c3c,MIRROR=0xd4dde0,BLACK=0x26272a;
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 小工具 ---------- */
  function X(p){return (p-CX)*S;}function Z(p){return (p-CY)*S;}
  /* 屋頂高度：右斜面蓋住大廳、後側與男廁；左斜面蓋住左翼；屋脊在大廳左牆 x=470 上，碰到左後長牆（RG）時最高 */
  function HR(x,y){return 4-(x-470)*.001034+(y-912)*.001395;}
  function HL(x,y){return 4+(x-470)*.00591+(y-912)*.001395;}
  function H(x,y){return Math.min(HR(x,y),HL(x,y));}
  function val(f,p){return typeof f==="function"?f(p[0],p[1]):f;}
  /* 凸多邊形柱體：pts 是牌面像素座標，底與頂可以是數字或高度函式（所以牆頂能跟著屋頂斜） */
  function prism(pts,yb,yt){var a=0,i,j,n=pts.length,v=[],b=[],t=[];
    for(i=0;i<n;i++){j=(i+1)%n;a+=pts[i][0]*pts[j][1]-pts[j][0]*pts[i][1];}
    if(a>0)pts=pts.slice().reverse();
    for(i=0;i<n;i++){b.push([X(pts[i][0]),val(yb,pts[i]),Z(pts[i][1])]);t.push([X(pts[i][0]),val(yt,pts[i]),Z(pts[i][1])]);}
    function tri(p,q,r){v.push(p[0],p[1],p[2],q[0],q[1],q[2],r[0],r[1],r[2]);}
    for(i=1;i<n-1;i++){tri(t[0],t[i],t[i+1]);tri(b[0],b[i+1],b[i]);}
    for(i=0;i<n;i++){j=(i+1)%n;tri(b[i],t[j],t[i]);tri(b[i],b[j],t[j]);}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(v),3));g.computeVertexNormals();return g;}
  function wall(p,q,t,yb,yt){t=(t||.15)/S/2;var dx=q[0]-p[0],dy=q[1]-p[1],L=Math.sqrt(dx*dx+dy*dy),nx=-dy/L*t,ny=dx/L*t;
    return prism([[p[0]+nx,p[1]+ny],[q[0]+nx,q[1]+ny],[q[0]-nx,q[1]-ny],[p[0]-nx,p[1]-ny]],yb||0,yt===undefined?H:yt);}
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,i,p,off=0,a;for(i=0;i<list.length;i++)n+=list[i].attributes.position.array.length;
    a=new Float32Array(n);for(i=0;i<list.length;i++){p=list[i].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||14),o);}
  function put(g,c,part,o){return tag(add(g,c,0,0,0,o),part);}
  function slab(pts,h){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(X(pts[i][0]),-Z(pts[i][1]));else s.moveTo(X(pts[i][0]),-Z(pts[i][1]));}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}
  function canvasTex(w,h,draw){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w;c.height=h;
    draw(c.getContext("2d"),w,h);return new T.CanvasTexture(c);}

  /* ---------- 平面上的定位點（牌面像素） ---------- */
  var FL=[470,912],FR=[825,912],BR=[1050,912],L=[285,690],TP=[720,278],RG=[470,515];   /* 左前、右前、右端、左翼尖、背後尖端、屋脊後端 */
  var BK=560,MW=950;                                                                 /* 大廳後牆、男廁與管道間的隔牆 */
  function ceil(x,y){return H(x,y)-.12;}

  /* ================= 外觀 ================= */
  var w=[],inner=[],door=[],frost=[],slit=[];
  /* 外牆：左前斜牆、左後長牆（在屋脊處分兩段，牆頂才會跟著屋頂折）、右後斜牆、正面右段 */
  w.push(wall(FL,L,.18),wall(L,RG,.18),wall(RG,TP,.18),wall(TP,BR,.18),wall(FR,BR,.18));

  /* 大廳左牆：前端的牆墩、門（上方是通到天花板的霧玻璃）、實牆 */
  w.push(wall([470,912],[470,872]),wall([470,792],[470,BK]));
  door.push(wall([470,872],[470,792],.06,0,2.1));
  w.push(wall([470,872],[470,792],.15,2.1,2.32));
  frost.push(wall([470,872],[470,792],.04,2.32,ceil));
  w.push(wall([470,872],[470,792],.15,ceil,H));

  /* 大廳後牆：左角細窗、門與霧玻璃、實牆、右角細窗 */
  slit.push(wall([478,BK],[494,BK],.04));
  w.push(wall([494,BK],[502,BK]),wall([578,BK],[806,BK]));
  door.push(wall([502,BK],[578,BK],.06,0,2.1));
  w.push(wall([502,BK],[578,BK],.15,2.1,2.32));
  frost.push(wall([502,BK],[578,BK],.04,2.32,ceil));
  w.push(wall([502,BK],[578,BK],.15,ceil,H));
  slit.push(wall([806,BK],[823,BK],.04));

  /* 大廳右牆：後段留給男廁的入口，整個開到天花板 */
  w.push(wall([825,912],[825,690]));
  put(merge(w),WH,"wall");

  /* 外牆上的兩個黑色小燈盒與一支白色細管（左後長牆）、左前斜牆上一個 */
  var bk=[],on=[-237/344,-250/344];                         /* 左後長牆朝外的法線（牌面像素） */
  function onLong(f){var p=[L[0]+(TP[0]-L[0])*f,L[1]+(TP[1]-L[1])*f];return [X(p[0]+on[0]*9),Z(p[1]+on[1]*9)];}
  var ry=-Math.atan2(Z(TP[1])-Z(L[1]),X(TP[0])-X(L[0]));
  [.27,.86].forEach(function(f){var q=onLong(f);bk.push(bx(.22,.15,.07,{x:q[0],y:2.05,z:q[1],ry:ry}));});
  (function(){var q=onLong(.78);put(cy(.03,.03,2.6,{x:q[0],y:1.3,z:q[1]},8),WH,"wall");})();
  (function(){var f=.82,p=[FL[0]+(L[0]-FL[0])*f,FL[1]+(L[1]-FL[1])*f],r2=-Math.atan2(Z(L[1])-Z(FL[1]),X(L[0])-X(FL[0]));
    bk.push(bx(.22,.15,.07,{x:X(p[0]-9*.77),y:2.05,z:Z(p[1]+9*.64),ry:r2}));})();
  put(merge(bk),BLACK,"wall");

  /* 內部隔牆：左側多功能廁所的後牆、後側多功能廁所的斜牆、男廁的管道間 */
  inner.push(wall([470,650],[300,712],.1),wall([690,BK],[810,452],.1),wall([MW,912],[MW,810],.1),wall([MW,735],[MW,722],.1));
  door.push(wall([MW,810],[MW,735],.05,0,2));
  inner.push(wall([MW,810],[MW,735],.1,2,H));
  put(merge(inner),WH,"inner");
  put(merge(door),DOOR,"inner");
  put(merge(frost),FROST,"glass",{op:.93,glow:0x58625e});
  put(merge(slit),SLIT,"glass",{op:.5});

  /* 屋頂（可掀）：沖孔鋼板的淺灰頂面、深色細邊，兩個斜面，四周微微外挑；底下是白色天花板 */
  function grow(p,d){var dx=p[0]-655,dy=p[1]-700,l=Math.sqrt(dx*dx+dy*dy);return [p[0]+dx/l*d,p[1]+dy/l*d];}
  function outline(d){var a=grow(FL,d),b=grow(L,d),c=grow(TP,d),e=grow(BR,d),r=[a[0],grow(RG,d)[1]];return {FL:a,L:b,TP:c,BR:e,RG:r};}
  function lift(f,dy){return function(x,y){return f(x,y)+dy;};}
  var o1=outline(10),o2=outline(6);
  put(merge([prism([o1.FL,o1.L,o1.RG],HL,lift(HL,.08)),prism([o1.FL,o1.RG,o1.TP,o1.BR],HR,lift(HR,.08))]),EDGE,"roof");
  put(merge([prism([o2.FL,o2.L,o2.RG],lift(HL,.08),lift(HL,.095)),prism([o2.FL,o2.RG,o2.TP,o2.BR],lift(HR,.08),lift(HR,.095))]),ROOFTOP,"roof");
  put(merge([prism([FL,L,RG],lift(HL,-.03),HL),prism([FL,RG,TP,BR],lift(HR,-.03),HR)]),WH,"roof",{glow:0x7c7466});

  /* ================= 大廳 ================= */
  /* 石材鋪面：淺灰底、白與深灰的流紋、不規則拼接（程序化貼圖），鋪到大廳前的小廣場 */
  var stoneTex=canvasTex(256,256,function(g2){var i,j,x0,y0,an,sh;
    g2.fillStyle="#b4b8ba";g2.fillRect(0,0,256,256);
    for(i=0;i<16;i++){x0=rnd()*256;y0=rnd()*256;an=rnd()*PI;sh=rnd();g2.save();g2.translate(x0,y0);g2.rotate(an);
      g2.beginPath();g2.moveTo(-90,-40);g2.lineTo(80,-60*rnd());g2.lineTo(60*rnd(),70);g2.closePath();
      g2.fillStyle=sh<.5?"rgba(96,100,104,.32)":"rgba(226,227,224,.45)";g2.fill();g2.clip();
      for(j=0;j<9;j++){g2.strokeStyle=rnd()<.6?"rgba(244,244,240,.55)":"rgba(70,74,78,.35)";g2.lineWidth=1+rnd()*5;g2.beginPath();
        g2.moveTo(-100,-60+rnd()*130);g2.bezierCurveTo(-30,-60+rnd()*130,30,-60+rnd()*130,100,-60+rnd()*130);g2.stroke();}
      g2.restore();}});
  if(stoneTex){stoneTex.wrapS=stoneTex.wrapT=T.RepeatWrapping;stoneTex.repeat.set(.32,.32);}
  var plaza=put(slab([[476,566],[819,566],[819,912],[1050,914],[992,1000],[480,1010],[452,914],[476,914]],.03),STONE,"site");
  if(stoneTex){plaza.material.map=stoneTex;plaza.material.needsUpdate=true;}

  /* 兩張 V 形長椅：木方條架在不鏽鋼矮柱上（柱子插在地上的圓座裡，可以移位）；地上其他的圓座空著 */
  var wood=[],site=[];
  function post(p){site.push(cy(.085,.085,.36,{x:X(p[0]),y:.21,z:Z(p[1])}),cy(.11,.11,.1,{x:X(p[0]),y:.44,z:Z(p[1])}));}
  function beam(p,q){var dx=X(q[0])-X(p[0]),dz=Z(q[1])-Z(p[1]),len=Math.sqrt(dx*dx+dz*dz);
    wood.push(bx(len-.2,.17,.19,{x:(X(p[0])+X(q[0]))/2,y:.4,z:(Z(p[1])+Z(q[1]))/2,ry:-Math.atan2(dz,dx)}));}
  function bench(a,v,b){post(a);post(v);post(b);beam(a,v);beam(v,b);}
  bench([520,742],[612,700],[588,800]);
  bench([792,716],[700,752],[736,846]);
  [[545,640],[660,620],[770,640],[650,820],[540,860],[780,880],[640,930],[560,960],[760,960],[880,950]].forEach(function(p){
    site.push(cy(.1,.1,.012,{x:X(p[0]),y:.037,z:Z(p[1])},16));});
  site.push(bx(.5,1.35,.09,{x:X(398),y:.675,z:Z(940)}));          /* 觸知平面牌的不鏽鋼立板（不放文字） */
  put(merge(site),STEEL,"site");put(merge(wood),WOOD,"site");

  /* 天花板上散布的小聚光燈（跟屋頂一起掀開） */
  var lamps=[],lp=[[505,890],[560,860],[640,885],[720,870],[790,892],[530,790],[610,760],[690,800],[770,770],[800,700],
    [520,690],[600,640],[680,680],[750,620],[540,600],[640,590],[790,600],[705,725]];
  lp.forEach(function(p){lamps.push(cy(.05,.05,.13,{x:X(p[0]),y:HR(p[0],p[1])-.095,z:Z(p[1])},10));});
  put(merge(lamps),0xf2f0ea,"roof",{glow:WARM});

  /* 左前的植栽：沿著左前斜牆的一小塊，牌子立在它前面 */
  put(prism([[296,706],[288,800],[332,914],[452,914]],0,.06),SOIL,"plant");
  var leaf=[[],[],[]],stem=[];
  function shrub(p,h){var n=7+Math.floor(rnd()*4),j,r;for(j=0;j<n;j++){r=.09+rnd()*.1;
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(r,0),{x:X(p[0])+(rnd()-.5)*.5,y:.2+rnd()*h*.85,z:Z(p[1])+(rnd()-.5)*.5,ry:rnd()*6,rx:rnd()*3,s:[1,.8+rnd()*.5,1]}));}
    stem.push(cy(.012,.02,h*.8,{x:X(p[0]),y:h*.4,z:Z(p[1])},5));}
  [[[322,752],.9],[[330,822],.7],[[365,872],.85],[[420,896],.6],[[372,822],.55],[[318,790],.5]].forEach(function(s){shrub(s[0],s[1]);});
  put(merge(leaf[0]),0x5f8a3c,"plant");put(merge(leaf[1]),0x7da04a,"plant");put(merge(leaf[2]),0x3f6b33,"plant");put(merge(stem),0x6f9a45,"plant");

  /* ---------- 夜晚：聚光燈打在大廳白牆上的光斑、地面的光暈 ---------- */
  function glowPlane(gw,gh,tex,x,y,z,ry0,part,flat){if(!tex)return;
    var m=add(new T.PlaneGeometry(gw,gh),0x000000,x,y,z,{op:.99,ry:ry0,rx:flat?-PI/2:0}),mm=m.material;
    mm.emissive=new T.Color(flat?0xffffff:0x9a9a9a);mm.emissiveMap=tex;mm.blending=T.AdditiveBlending;mm.side=T.FrontSide;mm.needsUpdate=true;
    m.children[0].visible=false;tag(m,part);return m;}
  /* 一面牆的光斑貼圖：整面淡淡的底光，加上幾個由天花往下的扇形光斑。spots 是 [沿牆位置 0–1, 中心高度（公尺）, 寬（公尺）] */
  function washTex(gw,gh,spots){return canvasTex(256,Math.round(256*gh/gw),function(g,cw,ch){var s=cw/gw;
    var base=g.createLinearGradient(0,0,0,ch);base.addColorStop(0,"rgb(58,52,42)");base.addColorStop(1,"rgb(26,23,19)");g.fillStyle=base;g.fillRect(0,0,cw,ch);
    g.globalCompositeOperation="lighter";
    spots.forEach(function(p){var cx=p[0]*cw,cyy=ch-p[1]*s,r=p[2]*s;g.save();g.translate(cx,cyy);g.scale(.62,1);
      var rg=g.createRadialGradient(0,-r*.25,0,0,0,r*1.25);rg.addColorStop(0,"rgba(255,232,198,.85)");rg.addColorStop(.45,"rgba(200,176,140,.38)");rg.addColorStop(1,"rgba(0,0,0,0)");
      g.fillStyle=rg;g.beginPath();g.arc(0,0,r*1.25,0,PI*2);g.fill();g.restore();});});}
  if(night){
    var bw=X(823)-X(478),bh=3.15;
    glowPlane(bw,bh,washTex(bw,bh,[[.58,2.45,.75],[.8,2.45,.75],[.28,2.6,.6]]),(X(478)+X(823))/2,bh/2,Z(BK)+.085,0,"wall");
    var rw=Z(912)-Z(690),rh=3.35;
    glowPlane(rw,rh,washTex(rw,rh,[[.35,2.55,.8],[.78,2.6,.7]]),X(825)-.085,rh/2,(Z(690)+Z(912))/2,-PI/2,"wall");
    var lw=Z(792)-Z(BK),lh=3.3;
    glowPlane(lw,lh,washTex(lw,lh,[[.25,2.6,.75],[.7,2.55,.7]]),X(470)+.085,lh/2,(Z(BK)+Z(792))/2,PI/2,"wall");
    var halo=canvasTex(256,256,function(g){var rg=g.createRadialGradient(128,118,0,128,128,128);
      rg.addColorStop(0,"rgba(120,108,88,1)");rg.addColorStop(.5,"rgba(86,76,62,1)");rg.addColorStop(.8,"rgba(30,27,22,1)");rg.addColorStop(1,"rgba(0,0,0,1)");
      g.fillStyle=rg;g.fillRect(0,0,256,256);});
    glowPlane(6.2,5.4,halo,X(648),.045,Z(780),0,"site",true);
  }

  /* ================= 內部 ================= */
  put(prism([FL,L,TP,BR],0,.02),TILE,"floor");                       /* 三間廁所的地磚（大廳的石材蓋在上面） */

  var wt=[],st=[],mr=[];                                             /* 白色設備、不鏽鋼、鏡面：各合併成一件 */
  function toiletAt(x,z,fx,fz){var ry=Math.atan2(fx,fz);
    wt.push(cy(.19,.15,.36,{x:x+fx*.16,y:.22,z:z+fz*.16,ry:ry,s:[1,1,1.35]}),cy(.2,.2,.04,{x:x+fx*.16,y:.42,z:z+fz*.16,ry:ry,s:[1,1,1.35]}),
      bx(.4,.22,.18,{x:x-fx*.1,y:.5,z:z-fz*.1,ry:ry}));}

  /* 男廁：貼著大廳右牆背面的不鏽鋼矮櫃，上面是洗手台、鏡子與兩座小便斗（後一座有扶手） */
  var mx=X(825)+.075;
  st.push(bx(.2,1.1,2.1,{x:mx+.1,y:.57,z:Z(805)}));
  wt.push(bx(.42,.16,.45,{x:mx+.41,y:.78,z:Z(742)}));
  mr.push(bx(.02,.85,.55,{x:mx+.011,y:1.75,z:Z(742)}));
  [800,862].forEach(function(py,n){wt.push(cy(.17,.13,.72,{x:mx+.3,y:.6,z:Z(py),s:[.8,1,1]},12));
    if(n)st.push(cy(.017,.017,.5,{x:mx+.45,y:1.05,z:Z(py)-.26,rz:PI/2},6),cy(.017,.017,.5,{x:mx+.45,y:1.05,z:Z(py)+.26,rz:PI/2},6),cy(.017,.017,.52,{x:mx+.7,y:1.05,z:Z(py),rx:PI/2},6));});

  /* 兩間多功能廁所（依官方照片）：沿一面牆的不鏽鋼矮櫃，馬桶靠在櫃前、兩側扶手，
     洗手台櫃與上方的鏡子，造口沖洗台，角落的通氣管；側牆上摺起的尿布台 */
  function suite(a,b,inside,th,o){var A=[X(a[0]),Z(a[1])],B=[X(b[0]),Z(b[1])],dx=B[0]-A[0],dz=B[1]-A[1],len=Math.sqrt(dx*dx+dz*dz),
      u=[dx/len,dz/len],n=[-u[1],u[0]],c=[X(inside[0])-A[0],Z(inside[1])-A[1]],ry=Math.atan2(-u[1],u[0]),off=th/2;
    if(n[0]*c[0]+n[1]*c[1]<0)n=[-n[0],-n[1]];
    function at(t,d){return [A[0]+u[0]*len*t+n[0]*(off+d),A[1]+u[1]*len*t+n[1]*(off+d)];}
    var fr=Math.atan2(n[0],n[1]),p;
    p=at(.5,.11);st.push(bx(len*.94,.95,.22,{x:p[0],y:.475,z:p[1],ry:ry}));                 /* 不鏽鋼矮櫃 */
    p=at(o.toilet,.22);toiletAt(p[0],p[1],n[0],n[1]);
    [-.38,.38].forEach(function(s){var q=at(o.toilet+s/len,.5);st.push(cy(.018,.018,.7,{x:q[0],y:.72,z:q[1],rx:PI/2,ry:fr},6),cy(.018,.018,.5,{x:q[0]-n[0]*.33,y:.47,z:q[1]-n[1]*.33},6));});
    p=at(o.sink,.3);st.push(bx(.62,.82,.42,{x:p[0],y:.41,z:p[1],ry:ry}));wt.push(bx(.58,.12,.46,{x:p[0]+n[0]*.03,y:.86,z:p[1]+n[1]*.03,ry:ry}));
    p=at(o.sink,.005);mr.push(bx(.55,.85,.015,{x:p[0],y:1.6,z:p[1],ry:ry}));
    p=at(o.ost,.17);wt.push(bx(.42,1.15,.3,{x:p[0],y:.75,z:p[1],ry:ry}),bx(.36,.1,.24,{x:p[0]+n[0]*.14,y:.7,z:p[1]+n[1]*.14,ry:ry}));
    p=at(o.pipe,.1);st.push(cy(.055,.055,2.7,{x:p[0],y:1.35,z:p[1]},10));}
  function babyBed(a,b,t,inside,th){var A=[X(a[0]),Z(a[1])],B=[X(b[0]),Z(b[1])],dx=B[0]-A[0],dz=B[1]-A[1],len=Math.sqrt(dx*dx+dz*dz),
      u=[dx/len,dz/len],n=[-u[1],u[0]],c=[X(inside[0])-A[0],Z(inside[1])-A[1]];if(n[0]*c[0]+n[1]*c[1]<0)n=[-n[0],-n[1]];
    var x=A[0]+u[0]*len*t+n[0]*(th/2+.07),z=A[1]+u[1]*len*t+n[1]*(th/2+.07);wt.push(bx(.95,.6,.14,{x:x,y:1.1,z:z,ry:Math.atan2(-u[1],u[0])}));}
  /* 左側：櫃子沿著與管道間之間的牆，尿布台在左前斜牆上 */
  suite([462,653],[312,708],[380,800],.1,{toilet:.5,sink:.82,ost:.17,pipe:.03});
  babyBed(FL,L,.45,[380,800],.18);
  /* 後側：櫃子沿著左後長牆，尿布台在右側斜牆上 */
  suite([503,484],[700,298],[640,460],.18,{toilet:.52,sink:.84,ost:.2,pipe:.03});
  babyBed([690,BK],[810,452],.45,[640,460],.1);

  put(merge(st),STEEL,"fixture",{mirror:.2});put(merge(wt),WH,"fixture");put(merge(mr),MIRROR,"fixture",{mirror:true});
}});
