/* 第 3 番　幡谷｜Miles Pennington／東大 DLX Design Lab
   狀態：含內部（外觀與中央大廳為主，三間廁所內部是簡化的）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（中央大廳的開口）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 12 張（路口對面的正面三張、左前與右前、大廳內部、V 形長椅、男廁的洗手台與小便斗）。
   - 現場的觸知平面牌：外形、大廳、三間廁所與管道間的位置都照它排。平面座標直接用牌面的像素，再乘上比例。

   尺寸都是估的：
   - 比例基準是中央大廳寬 4.2 公尺（由門寬約 0.9 公尺與照片比例估），換算牌面 1 像素 = 1.2 公分；
     整座約寬 9.2、深 7.6 公尺。
   - 高度由照片估：大廳左前角最高 4.0，正面右端 3.4，背後尖端 2.9，左翼最低 2.5。
   - 屋頂假設成兩個斜面，屋脊沿大廳左牆往後；背面沒有照片，屋頂後半是推測的。

   可以掀開的部位：屋頂的 userData.roof 是 true，頁面把它隱藏就能俯看內部。

   沒有做：
   - 右前方通往路口的階梯、扶手，正前方與右側的植栽帶（會超出範圍圓）。
   - 門上的圖示、牌面文字、牆上的按鈕與監視器（規格：不放標誌與圖示）。
   - 夜晚沒有現場照片；先依白天照片裡已經亮著的天花板小燈，讓小燈、門上的霧玻璃與牆角細窗發暖光。
   - 廁所內部只有牆、門、衛生設備的簡化形體；左側與後側兩間多功能廁所沒有內部照片，設備位置照平面牌。 */
ToiletKit.register(3,{name:"幡谷",by:"Miles Pennington／東大 DLX Design Lab",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,night=k.night;
  var S=.012,CX=690,CY=693;                 /* 牌面像素 → 公尺；(CX,CY) 是外形外接圓的圓心 */
  var ROOF=0x34363a,STONE=0xd2d4d4,TILE=0xb9b5ab,WOOD=0x7a4026,STEEL=0xaeb2b4,FROST=0xc3cdc8,SLIT=0x9fb9b2,WARM=0xffd9a0,DOOR=0xe7e5df,SOIL=0x5c4c3c,MIRROR=0xbfcdd3;
  var seed=7;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 小工具 ---------- */
  function X(p){return (p-CX)*S;}function Z(p){return (p-CY)*S;}
  /* 屋頂高度：右斜面蓋住大廳、後側與男廁；左斜面蓋住左翼；屋脊在大廳左牆 x=470 上 */
  function HR(x,y){return 4-(x-470)*.001034+(y-912)*.001327;}
  function HL(x,y){return 4+(x-470)*.00651+(y-912)*.001327;}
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
  function put(g,c,o){return add(g,c,0,0,0,o);}
  function roof(m){m.userData.roof=true;m.name="roof";return m;}
  function slab(pts,h){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(X(pts[i][0]),-Z(pts[i][1]));else s.moveTo(X(pts[i][0]),-Z(pts[i][1]));}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}

  /* ---------- 平面上的定位點（牌面像素） ---------- */
  var FL=[470,912],FR=[825,912],BR=[1050,912],L=[285,690],TP=[720,278],RG=[470,515];   /* 左前、右前、右端、左翼尖、背後尖端、屋脊後端 */
  var BK=560,MW=950;                                                                 /* 大廳後牆、男廁與管道間的隔牆 */

  /* ================= 外觀 ================= */
  var w=[],door=[],frost=[],slit=[];
  /* 外牆四道：左前斜牆、左後斜牆、右後斜牆、正面右段 */
  w.push(wall(FL,L,.18),wall(L,RG,.18),wall(RG,TP,.18),wall(TP,BR,.18),wall(FR,BR,.18));   /* 左後斜牆在屋脊處分兩段，牆頂才會跟著屋頂折 */

  /* 大廳左牆：前端的牆墩、門（上方是通到天花板的霧玻璃）、實牆 */
  w.push(wall([470,912],[470,872]),wall([470,792],[470,BK]));
  door.push(wall([470,872],[470,792],.06,0,2.1));
  w.push(wall([470,872],[470,792],.15,2.1,2.32));
  frost.push(wall([470,872],[470,792],.04,2.32,function(x,y){return H(x,y)-.12;}));
  w.push(wall([470,872],[470,792],.15,function(x,y){return H(x,y)-.12;},H));

  /* 大廳後牆：左角細窗、門與霧玻璃、實牆、右角細窗 */
  slit.push(wall([478,BK],[494,BK],.04));
  w.push(wall([494,BK],[502,BK]),wall([578,BK],[806,BK]));
  door.push(wall([502,BK],[578,BK],.06,0,2.1));
  w.push(wall([502,BK],[578,BK],.15,2.1,2.32));
  frost.push(wall([502,BK],[578,BK],.04,2.32,function(x,y){return H(x,y)-.12;}));
  w.push(wall([502,BK],[578,BK],.15,function(x,y){return H(x,y)-.12;},H));
  slit.push(wall([806,BK],[823,BK],.04));

  /* 大廳右牆：後段留給男廁的入口，整個開到天花板 */
  w.push(wall([825,912],[825,690]));

  /* 內部隔牆：左側多功能廁所的後牆、後側多功能廁所的斜牆、男廁的管道間 */
  w.push(wall([470,650],[300,712],.1),wall([690,BK],[810,452],.1),wall([MW,912],[MW,810],.1),wall([MW,735],[MW,722],.1));
  door.push(wall([MW,810],[MW,735],.05,0,2));
  w.push(wall([MW,810],[MW,735],.1,2,H));
  put(merge(w),WH);
  put(merge(door),DOOR);
  put(merge(frost),FROST,{op:.93,glow:WARM});
  put(merge(slit),SLIT,{op:k.night?.8:.4,glow:WARM});

  /* 屋頂（可掀）：深色薄板，兩個斜面，四周微微外挑 */
  function grow(p){var dx=p[0]-655,dy=p[1]-700,d=Math.sqrt(dx*dx+dy*dy);return [p[0]+dx/d*10,p[1]+dy/d*10];}
  var gFL=grow(FL),gL=grow(L),gT=grow(TP),gBR=grow(BR),gRG=[gFL[0],grow(RG)[1]];
  function top(f){return function(x,y){return f(x,y)+.09;};}
  roof(put(merge([prism([gFL,gL,gRG],HL,top(HL)),prism([gFL,gRG,gT,gBR],HR,top(HR))]),ROOF));
  function under(f){return function(x,y){return f(x,y)-.03;};}
  roof(put(merge([prism([FL,L,RG],under(HL),HL),prism([FL,RG,TP,BR],under(HR),HR)]),WH));        /* 白色天花板 */

  /* ================= 大廳 ================= */
  /* 石材鋪面：灰底白紋、不規則拼接（程序化貼圖），鋪到大廳前的小廣場 */
  var stoneTex=null;
  if(typeof document!=="undefined"){var c=document.createElement("canvas");c.width=c.height=256;var g2=c.getContext("2d"),i,j,x0,y0,an,sh;
    g2.fillStyle="#a3a7a9";g2.fillRect(0,0,256,256);
    for(i=0;i<16;i++){x0=rnd()*256;y0=rnd()*256;an=rnd()*PI;sh=rnd();g2.save();g2.translate(x0,y0);g2.rotate(an);
      g2.beginPath();g2.moveTo(-90,-40);g2.lineTo(80,-60*rnd());g2.lineTo(60*rnd(),70);g2.closePath();
      g2.fillStyle=sh<.5?"rgba(84,88,92,.38)":"rgba(214,215,212,.42)";g2.fill();g2.clip();
      for(j=0;j<9;j++){g2.strokeStyle=rnd()<.6?"rgba(238,238,234,.5)":"rgba(52,56,60,.4)";g2.lineWidth=1+rnd()*5;g2.beginPath();
        g2.moveTo(-100,-60+rnd()*130);g2.bezierCurveTo(-30,-60+rnd()*130,30,-60+rnd()*130,100,-60+rnd()*130);g2.stroke();}
      g2.restore();}
    stoneTex=new T.CanvasTexture(c);stoneTex.wrapS=stoneTex.wrapT=T.RepeatWrapping;stoneTex.repeat.set(.32,.32);}
  var plaza=put(slab([[476,566],[819,566],[819,912],[1050,914],[992,1000],[480,1010],[452,914],[476,914]],.03),STONE);
  if(stoneTex){plaza.material.map=stoneTex;plaza.material.needsUpdate=true;}

  /* 兩張 V 形長椅：深色木方條架在不鏽鋼矮柱上；地上還有幾個備用的圓形插座 */
  var wood=[],steel=[];
  function post(p){steel.push(cy(.085,.085,.36,{x:X(p[0]),y:.21,z:Z(p[1])}),cy(.11,.11,.1,{x:X(p[0]),y:.44,z:Z(p[1])}));}
  function beam(p,q){var dx=X(q[0])-X(p[0]),dz=Z(q[1])-Z(p[1]),len=Math.sqrt(dx*dx+dz*dz);
    wood.push(bx(len-.2,.17,.19,{x:(X(p[0])+X(q[0]))/2,y:.4,z:(Z(p[1])+Z(q[1]))/2,ry:-Math.atan2(dz,dx)}));}
  function bench(a,v,b){post(a);post(v);post(b);beam(a,v);beam(v,b);}
  bench([520,742],[612,700],[588,800]);
  bench([792,716],[700,752],[736,846]);
  [[545,640],[660,620],[770,640],[650,820],[540,860],[780,880],[640,930],[560,960],[760,960],[880,950]].forEach(function(p){
    steel.push(cy(.1,.1,.012,{x:X(p[0]),y:.037,z:Z(p[1])},16));});
  /* 觸知平面牌的不鏽鋼立板（不放文字） */
  steel.push(bx(.5,1.35,.09,{x:X(398),y:.675,z:Z(940)}));
  put(merge(wood),WOOD);

  /* 天花板上散布的小聚光燈 */
  var lamps=[],lp=[[505,890],[560,860],[640,885],[720,870],[790,892],[530,790],[610,760],[690,800],[770,770],[800,700],
    [520,690],[600,640],[680,680],[750,620],[540,600],[640,590],[790,600],[705,725]];
  lp.forEach(function(p){lamps.push(cy(.05,.05,.13,{x:X(p[0]),y:HR(p[0],p[1])-.095,z:Z(p[1])},10));});
  roof(put(merge(lamps),0xf2f0ea,{glow:WARM}));                       /* 跟屋頂一起掀開 */

  /* 左前的植栽：沿著左前斜牆的一小塊，牌子立在它前面 */
  put(prism([[296,706],[288,800],[332,914],[452,914]],0,.06),SOIL);
  var leaf=[[],[],[]],stem=[];
  function shrub(p,h){var n=7+Math.floor(rnd()*4),j,r;for(j=0;j<n;j++){r=.09+rnd()*.1;
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(r,0),{x:X(p[0])+(rnd()-.5)*.5,y:.2+rnd()*h*.85,z:Z(p[1])+(rnd()-.5)*.5,ry:rnd()*6,rx:rnd()*3,s:[1,.8+rnd()*.5,1]}));}
    stem.push(cy(.012,.02,h*.8,{x:X(p[0]),y:h*.4,z:Z(p[1])},5));}
  [[[322,752],.9],[[330,822],.7],[[365,872],.85],[[420,896],.6],[[372,822],.55],[[318,790],.5]].forEach(function(s){shrub(s[0],s[1]);});
  put(merge(leaf[0]),0x5f8a3c);put(merge(leaf[1]),0x7da04a);put(merge(leaf[2]),0x3f6b33);put(merge(stem),0x6f9a45);

  /* ================= 內部 ================= */
  put(prism([FL,L,TP,BR],0,.02),TILE);                                  /* 三間廁所的地磚（大廳的石材蓋在上面） */

  var wt=[],mr=[];                                                     /* 白色設備、鏡面：各合併成一件 */
  function toilet(p,ry){var x=X(p[0]),z=Z(p[1]),c=Math.cos(ry||0),sn=Math.sin(ry||0);
    wt.push(cy(.19,.14,.3,{x:x+sn*.14,y:.3,z:z+c*.14,ry:ry,s:[1,1,1.4]}),cy(.2,.2,.04,{x:x+sn*.14,y:.47,z:z+c*.14,ry:ry,s:[1,1,1.4]}),
      bx(.36,.1,.1,{x:x-sn*.14,y:.5,z:z-c*.14,ry:ry}));}
  function basin(p,ry){wt.push(bx(.45,.16,.4,{x:X(p[0]),y:.8,z:Z(p[1]),ry:ry||0}));}

  /* 男廁：貼著大廳右牆背面的不鏽鋼矮櫃，上面是洗手台、鏡子與兩座小便斗（後一座有扶手） */
  var mx=X(825)+.075;
  steel.push(bx(.2,1.1,2.1,{x:mx+.1,y:.57,z:Z(805)}));
  wt.push(bx(.42,.16,.45,{x:mx+.41,y:.78,z:Z(742)}));
  mr.push(bx(.02,.85,.55,{x:mx+.011,y:1.75,z:Z(742)}));
  [800,862].forEach(function(py,n){wt.push(cy(.17,.13,.72,{x:mx+.3,y:.6,z:Z(py),s:[.8,1,1]},12));
    if(n)steel.push(cy(.017,.017,.5,{x:mx+.45,y:1.05,z:Z(py)-.26,rz:PI/2},6),cy(.017,.017,.5,{x:mx+.45,y:1.05,z:Z(py)+.26,rz:PI/2},6),cy(.017,.017,.52,{x:mx+.7,y:1.05,z:Z(py),rx:PI/2},6));});

  /* 左側與後側的多功能廁所：馬桶與洗手台（位置照平面牌） */
  toilet([385,712],PI*.12);basin([338,748],PI*.25);
  toilet([640,400],PI*.75);basin([728,455],-PI*.3);

  put(merge(steel),STEEL);put(merge(wt),WH);put(merge(mr),MIRROR);
}});
