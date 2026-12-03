/* 第 1 番　笹塚綠道｜小林純子
   狀態：含內部（第二輪加細）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（街道側）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 11 張（正面、左前、右側、高架橋下的背面、男廁內部、兒童廁所與洗手台）。
   - 現場的觸知平面牌（隔間、圓筒、植栽的位置都照它排）。
   - 官方 Matterport 的截圖（女廁、無障礙廁所內部；娃娃屋視角的面積標註）。
   - 官方說明：耐候鋼板、高低不一的圓筒、懸浮的黃色橢圓大棚。

   尺寸都是估的：
   - 比例基準是無障礙圓筒 5.3 平方公尺，換算半徑 1.3 公尺；其餘位置由平面牌等比例換算。
   - 高度由照片估：牆 2.85、中央圓筒 3.05、棚底 3.55、兒童圓筒 2.05 與 2.4。
   - 大棚的橢圓 6.8 × 5.8 公尺與它的中心位置是照片目測。

   可以掀開的部位：屋頂、大棚與支柱的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   零件類別（kit.js 的 part，2026-12-03 標，形狀沒有動）：wall 鏽鋼牆板、窗框與門框、兒童圓筒的筒身與門；
   glass 霧玻璃與圓窗；roof 屋頂、圓筒頂、黃色大棚與細柱、兒童圓筒的蓋；site 前庭鋪面、觸知平面牌、兒童圓筒的白色基座；
   plant 花台與植栽；floor 室內地坪；inner 白色那一件（隔間牆、門片和馬桶、洗手檯合併在一起，只能標一類）、
   紅色牆板、圓筒的磁磚內壁；fixture 戶外洗手台、灰色設備、鏡子。

   沒有做：
   - 高架橋（依 Xian 指示，只做公廁本體）。
   - 圓窗裡的兔子、月亮標示與牌面文字（規格：不放標誌與圖示）。
   - 夜晚沒有現場照片，亮法是依白天照片裡窗帶透出的暖光推估：霧玻璃與圓窗發光、棚底微亮。
   - 衛生設備是簡化形體；植栽是靜止的。 */
ToiletKit.register(1,{name:"笹塚綠道",by:"小林純子",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,D=PI/180,night=k.night;
  var OX=.45,OZ=-.2;                       /* 平面牌的原點在無障礙圓筒中心；整體平移後才置中 */
  var H=2.85,HC=3.05,TW=.08;               /* 牆高、中央圓筒高、牆厚 */
  var RUST=0x86452a,FRAME=0x4b3527,YEL=0xc6b643,GLASS=0xf1efe6,WARM=0xffd98a,PLINTH=0xe4dfd2;
  var FLOOR=0xa9a8a3,GREY=0xcfcdc8,LAV=0xb9b6c8,RED=0xb0222a,SOIL=0x5c4c3c,MIRROR=0xbfcdd3;
  var seed=11;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 小工具 ---------- */
  function put(g,c,y,o){return add(g,c,OX,y||0,OZ,o);}                       /* 幾何已在平面座標 */
  function at(g,c,x,y,z,o){return add(g,c,x+OX,y,z+OZ,o);}
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,i,p,off=0,a;for(i=0;i<list.length;i++)n+=list[i].attributes.position.array.length;
    a=new Float32Array(n);for(i=0;i<list.length;i++){p=list[i].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function slab(pts,h){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}
  function arcPts(cx,cz,r,a0,a1,n){var o=[],i,a;for(i=0;i<=n;i++){a=(a0+(a1-a0)*i/n)*D;o.push([cx+Math.cos(a)*r,cz+Math.sin(a)*r]);}return o;}
  function arcWall(cx,cz,r,t,a0,a1,h,n){n=n||Math.max(4,Math.round(Math.abs(a1-a0)/6));return slab(arcPts(cx,cz,r,a0,a1,n).concat(arcPts(cx,cz,r-t,a1,a0,n)),h);}
  function wall(x0,z0,x1,z1,h,t){t=t||TW;var dx=x1-x0,dz=z1-z0,L=Math.sqrt(dx*dx+dz*dz),nx=-dz/L*t/2,nz=dx/L*t/2;
    return slab([[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz],[x0-nx,z0-nz]],h);}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||16),o);}
  function disc(list,x,z,phi,y,r,th){list.push(cy(r,r,th,{x:x,y:y,z:z,rx:PI/2,ry:PI/2-phi*D},20));}   /* 貼在牆上的圓片，phi 是牆的朝向 */
  function roof(m){k.tag(m,"roof");m.name="roof";return m;}

  /* 耐候鋼的鏽痕與白磁磚：程序化貼圖，整座共用 */
  function canvasTex(draw,rx,ry){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=c.height=256;
    draw(c.getContext("2d"));var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t;}
  var rustTex=canvasTex(function(g){var i,x,w,v;g.fillStyle="#f6f0ea";g.fillRect(0,0,256,256);
    for(i=0;i<70;i++){x=rnd()*256;w=2+rnd()*22;v=rnd();g.fillStyle=v<.5?"rgba(70,34,18,"+(.05+rnd()*.13)+")":"rgba(255,170,90,"+(.05+rnd()*.12)+")";g.fillRect(x,rnd()*120-20,w,90+rnd()*200);}
    for(i=0;i<26;i++){g.fillStyle="rgba(60,28,16,"+(.04+rnd()*.07)+")";g.beginPath();g.arc(rnd()*256,rnd()*256,8+rnd()*30,0,7);g.fill();}
    g.fillStyle="rgba(50,24,14,.16)";g.fillRect(0,0,256,10);},.5,.34);
  var tileTex=canvasTex(function(g){var i;g.fillStyle="#ffffff";g.fillRect(0,0,256,256);g.fillStyle="rgba(120,140,130,.55)";
    for(i=0;i<16;i++)g.fillRect(i*16,0,1.6,256);for(i=0;i<4;i++)g.fillRect(0,i*64,256,1.6);},2,1);
  function rust(m){if(rustTex){m.material.map=rustTex;m.material.needsUpdate=true;}return m;}
  function tile(m){if(tileTex){m.material.map=tileTex;m.material.needsUpdate=true;}return m;}
  function steel(g,y){return k.tag(rust(put(g,RUST,y)),"wall");}      /* 鏽鋼牆板：外殼 */
  var frost={op:.96,glow:WARM};
  function lit(m){k.tag(m,"glass");if(!night){m.material.emissive=new T.Color(0x57544b);}return m;}   /* 白天的霧玻璃不要因背光變灰 */

  /* ---------- 平面上的幾個定位點 ---------- */
  var C1=[-2,-1.4],R1=2;        /* 男廁後左的弧牆（窗帶） */
  var C2=[-1.9,0],R2=2.05;      /* 男廁前左的弧牆（圓窗） */
  var RA=1.3;                   /* 無障礙圓筒，圓心在平面原點 */
  var ZB=-3.33,XR=3.16,ZS=-1.92;/* 後牆、右牆、隔間門面 */
  var K1=[1.36,3.05,.6,2.05],K2=[2.6,3.05,.64,2.4];   /* 兒童圓筒：x, z, 半徑, 高 */

  /* ================= 外觀 ================= */
  /* 後牆與右牆（右牆中段是四片霧玻璃） */
  steel(wall(-2.49,ZB,XR+.04,ZB,H));
  steel(wall(XR,ZB,XR,-1.85,H));steel(wall(XR,.75,XR,1.75,H));
  steel(wall(XR,-1.85,XR,.75,.3));steel(wall(XR,-1.85,XR,.75,H-2.5),2.5);
  lit(at(new T.BoxGeometry(.03,2.2,2.6),GLASS,XR,1.4,-.55,frost));
  var fr=[],i,a;
  for(i=0;i<5;i++)fr.push(bx(.1,2.2,.06,{x:XR,y:1.4,z:-1.85+i*.65}));
  fr.push(bx(.1,.06,2.6,{x:XR,y:.33,z:-.55}),bx(.1,.06,2.6,{x:XR,y:2.47,z:-.55}));
  steel(bx(.07,.62,.62,{x:XR,y:.66,z:-1.52}));                               /* 第一片窗下的檢修板 */

  /* 女廁正面的斜牆、屏風牆與入口楣 */
  steel(wall(XR,1.75,1.81,1.58,H));steel(wall(1.24,.51,2.09,.51,H));
  steel(wall(1.81,1.58,1,.84,H-2.45),2.45);

  /* 男廁：後左弧牆（下段、上段、弧形窗帶） */
  steel(arcWall(C1[0],C1[1],R1,TW,-104.2,-171.5,1));
  steel(arcWall(C1[0],C1[1],R1,TW,-104.2,-171.5,H-2.35),2.35);
  lit(put(arcWall(C1[0],C1[1],R1-.025,.03,-104.2,-171.5,1.35,16),GLASS,1,frost));
  for(i=0;i<=8;i++){a=-104.2-(67.3*i/8);fr.push(bx(.06,1.35,.1,{x:C1[0]+Math.cos(a*D)*(R1-.04),y:1.675,z:C1[1]+Math.sin(a*D)*(R1-.04),ry:PI/2-a*D}));}
  k.tag(put(merge(fr),FRAME),"wall");
  /* 左側進不去的管道間、前左弧牆、入口旁的平板牆與入口楣 */
  steel(slab([[-3.98,-1.7],[-2.8,-1.7],[-2.8,0],[-3.98,0]],H));
  steel(arcWall(C2[0],C2[1],R2,TW,180,95.2,H));
  steel(wall(-2.25,.85,-1.1,.72,H));
  steel(wall(-2.09,2.09,-2.25,.85,H-2.45),2.45);

  /* 中央的無障礙圓筒：留出正面的門，門是上下兩段霧玻璃 */
  steel(arcWall(0,0,RA,TW,112,428,HC,52));
  steel(arcWall(0,0,RA,TW,68,112,HC-2.6),2.6);
  lit(at(new T.BoxGeometry(.9,2.5,.03),GLASS,0,1.3,1.22,frost));
  k.tag(put(merge([bx(.06,2.6,.1,{x:-.48,y:1.3,z:1.22}),bx(.06,2.6,.1,{x:.48,y:1.3,z:1.22}),bx(1,.06,.1,{x:0,y:2.57,z:1.22}),
    bx(1,.05,.1,{x:0,y:1.78,z:1.22}),bx(1,.05,.1,{x:0,y:.03,z:1.22})]),FRAME),"wall");

  /* 屋頂（可掀）：男廁、女廁、圓筒頂 */
  var mPoly=[[0,ZB],[-2.49,ZB]].concat(arcPts(C1[0],C1[1],R1,-104.2,-171.5,12),[[-3.98,0]],arcPts(C2[0],C2[1],R2,180,95.2,14),[[-2.25,.85],[-1.1,.72]],arcPts(0,0,RA,147,270,14));
  var wPoly=[[0,ZB],[XR+.04,ZB],[XR+.04,1.75],[1.81,1.58]].concat(arcPts(0,0,RA,40,-90,14));
  roof(steel(slab(mPoly,.06),H));roof(steel(slab(wPoly,.06),H));
  roof(steel(new T.CylinderGeometry(RA,RA,.06,40).translate(0,HC+.03,0)));

  /* 懸浮的黃色橢圓大棚與四根細柱（可掀） */
  var el=[];for(i=0;i<56;i++){a=i/56*PI*2;el.push([.5+Math.cos(a)*3.4,.9+Math.sin(a)*2.9]);}
  var canopy=roof(put(slab(el,.1),YEL,3.55,{glow:0x7a6e1c}));canopy.name="canopy";
  roof(put(merge([cy(.035,.035,.5,{x:-.55,y:3.3,z:-.55},8),cy(.035,.035,.5,{x:.55,y:3.3,z:-.55},8),cy(.035,.035,.5,{x:-.55,y:3.3,z:.55},8),cy(.035,.035,.5,{x:.55,y:3.3,z:.55},8)]),YEL));

  /* 兩座兒童圓筒：白色基座、鏽鋼筒身、黃色環圈、外挑的鏽鋼蓋 */
  [K1,K2].forEach(function(K,n){var x=K[0],z=K[1],r=K[2],h=K[3];
    k.tag(at(new T.CylinderGeometry(r+.03,r+.03,.18,28),PLINTH,x,.09,z),"site");
    steel(arcWall(x,z,r,.05,-55,235,h-.18,30),.18);
    steel(arcWall(x,z,r,.05,235,305,h-1.93),1.93);
    roof(at(new T.CylinderGeometry(r-.06,r-.06,.14,28),YEL,x,h+.07,z,{glow:0x7a6e1c}));
    roof(rust(at(new T.CylinderGeometry(r+.13,r+.13,.03,32),RUST,x,h+.155,z)));
    var door=at(new T.BoxGeometry(2*r*Math.sin(35*D),1.75,.04),n?YEL:RUST,x,1.055,z-r*Math.cos(35*D));if(!n)rust(door);k.tag(door,"wall");
  });

  /* 圓窗：霧面玻璃一件、深色窗框一件 */
  var pg=[],pr=[];
  function port(x,z,phi,y,r){disc(pg,x,z,phi,y,r,TW+.03);disc(pr,x,z,phi,y,r+.035,TW+.012);}
  port(-.48,ZB,-90,1.55,.24);port(1.21,ZB,-90,1.55,.24);port(2.42,ZB,-90,1.55,.24);            /* 三間隔間的背牆 */
  [[176,.78],[164,1.88],[141,1.25],[119,1.82]].forEach(function(p){port(C2[0]+Math.cos(p[0]*D)*(R2-.04),C2[1]+Math.sin(p[0]*D)*(R2-.04),p[0],p[1],.15);});
  port(-1.9,.81,90,1.78,.13);port(-1.45,.76,90,1.3,.13);                                        /* 男廁入口旁的平板牆 */
  port(K1[0]+Math.cos(200*D)*(K1[2]-.025),K1[1]+Math.sin(200*D)*(K1[2]-.025),200,1.02,.22);
  port(K2[0],K2[1]-K2[2]*Math.cos(35*D),-90,1.3,.15);                                           /* 黃門上的圓窗 */
  k.tag(put(merge(pr),FRAME),"wall");lit(put(merge(pg),GLASS,0,frost));

  /* 兒童圓筒旁的白磁磚洗手台 */
  k.tag(tile(at(new T.CylinderGeometry(.33,.33,.6,24),WH,.23,.3,2.94)),"fixture");
  k.tag(at(new T.CylinderGeometry(.35,.35,.05,24),WH,.23,.625,2.94),"fixture");
  k.tag(put(merge([cy(.2,.2,.012,{x:.23,y:.656,z:2.94},18),cy(.02,.02,.16,{x:.23,y:.73,z:3.08},8)]),0x9aa0a4),"fixture");

  /* 前庭鋪面、立柱式的圓形觸知平面牌（不放文字） */
  put(slab([[-2.15,2.1],[-2.25,.85],[-1.1,.72],[-.49,1.2],[.49,1.2],[1,.84],[1.81,1.58],[XR,1.75],[3.3,2.45],[.1,2.6],[-.6,3.6],[-1.6,3.2]],.02),0xb9b8b2).userData.part="site";
  k.tag(put(merge([cy(.02,.02,.75,{x:-3.7,y:.375,z:1.52},8),cy(.25,.25,.02,{x:-3.72,y:.8,z:1.55,rx:.95,ry:-.75},22)]),0xdfe0de),"site");

  /* ---------- 植栽：前左的月牙形花台、兒童圓筒腳邊的帶狀花台 ---------- */
  put(slab(arcPts(C2[0],C2[1],R2+.04,100,170,12).concat(arcPts(-2.937,1.037,1.224,213.4,56.6,16)),.05),SOIL).userData.part="plant";
  k.tag(put(slab([[-.6,3.62],[.05,2.62],[3.3,2.47],[3.3,3.7]],.05),SOIL),"plant");
  var leaf=[[],[],[]],blade=[];
  function shrub(x,z,h){var n=8+Math.floor(rnd()*4),j,r;for(j=0;j<n;j++){r=.08+rnd()*.09;
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(r,0),{x:x+(rnd()-.5)*.42,y:.2+rnd()*h*.85,z:z+(rnd()-.5)*.42,ry:rnd()*6,rx:rnd()*3,s:[1,.8+rnd()*.5,1]}));}
    blade.push(cy(.012,.02,h*.8,{x:x,y:h*.4,z:z},5));}
  function grass(x,z,n){var j,h;for(j=0;j<n;j++){h=.18+rnd()*.26;blade.push(tf(new T.ConeGeometry(.022,h,3,1,true),{x:x+(rnd()-.5)*.3,y:.05+h/2,z:z+(rnd()-.5)*.3,ry:rnd()*6,rx:(rnd()-.5)*.7,rz:(rnd()-.5)*.7}));}}
  [[108,.28,.75],[124,.42,.95],[140,.36,.8],[153,.3,1],[164,.16,.6]].forEach(function(p){shrub(C2[0]+Math.cos(p[0]*D)*(R2+p[1]),C2[1]+Math.sin(p[0]*D)*(R2+p[1]),p[2]);});
  [[112,.5],[118,.6],[130,.68],[136,.55],[147,.62],[158,.42],[168,.2],[104,.2]].forEach(function(p){grass(C2[0]+Math.cos(p[0]*D)*(R2+p[1]),C2[1]+Math.sin(p[0]*D)*(R2+p[1]),7);});
  [[-.1,3.3,.7],[.75,3.45,.95],[1.95,3.52,.85],[3.1,3.5,1],[3.12,2.72,.8],[.62,2.72,.55]].forEach(function(p){shrub(p[0],p[1],p[2]);});
  [[-.35,3.5],[.3,3.55],[1.2,3.62],[1.6,3.6],[2.4,3.62],[2.8,3.62],[3.2,3.1],[.1,2.95],[.9,3.05]].forEach(function(p){grass(p[0],p[1],7);});
  [put(merge(leaf[0]),0x5f8a3c),put(merge(leaf[1]),0x7da04a),put(merge(leaf[2]),0x3f6b33),put(merge(blade),0x6f9a45)].forEach(function(m){k.tag(m,"plant");});

  /* ================= 內部 ================= */
  /* 地坪 */
  [put(slab(mPoly,.03),FLOOR),put(slab(wPoly,.03),FLOOR),at(new T.CylinderGeometry(RA-.02,RA-.02,.03,40),FLOOR,0,.015,0)].forEach(function(m){k.tag(m,"floor");});

  var w=[],g=[],lv=[],mr=[];        /* 白色、灰色、淺灰紫、鏡面：各合併成一件 */
  function toilet(x,z,ry,s){s=s||1;var c=Math.cos(ry||0),sn=Math.sin(ry||0);
    w.push(cy(.19*s,.14*s,.3*s,{x:x+sn*.14*s,y:.3*s,z:z+c*.14*s,ry:ry,s:[1,1,1.4]},14),cy(.2*s,.2*s,.04*s,{x:x+sn*.14*s,y:.47*s,z:z+c*.14*s,ry:ry,s:[1,1,1.4]},14),
      bx(.36*s,.1*s,.1*s,{x:x-sn*.14*s,y:.5*s,z:z-c*.14*s,ry:ry}));}
  function leafDoor(hx,hz,ry,wd){w.push(bx(wd,1.95,.03,{x:hx+Math.cos(ry)*wd/2,y:1.08,z:hz-Math.sin(ry)*wd/2,ry:ry}));}

  /* 男女廁之間的牆、後排三間隔間與管道間 */
  w.push(wall(0,ZB,0,-1.3,H-.02));
  w.push(wall(-.96,ZB,-.96,ZS,2.2,.04),wall(.73,ZB,.73,ZS,2.2,.04),wall(1.69,ZB,1.69,ZS,2.2,.04));
  w.push(wall(-.96,ZS,-.72,ZS,2.2,.04),wall(.04,ZS,.85,ZS,2.2,.04),wall(1.55,ZS,1.83,ZS,2.2,.04),wall(2.95,ZS,XR-.04,ZS,2.2,.04));
  leafDoor(-.04,ZS,105*D,.66);leafDoor(1.55,ZS,105*D,.68);leafDoor(2.95,ZS,105*D,.68);
  lv.push(bx(.24,.3,.012,{x:-.84,y:1.15,z:ZS+.028}),bx(.81,.3,.012,{x:.445,y:1.15,z:ZS+.028}),bx(.28,.3,.012,{x:1.69,y:1.15,z:ZS+.028}),bx(.17,.3,.012,{x:3.035,y:1.15,z:ZS+.028}));
  g.push(bx(.88,.95,.24,{x:-.5,y:.5,z:ZB+.17}),bx(.9,.95,.24,{x:1.21,y:.5,z:ZB+.17}),bx(1.38,.95,.24,{x:2.41,y:.5,z:ZB+.17}));
  toilet(-.48,ZB+.4,0);toilet(1.21,ZB+.4,0);toilet(2.42,ZB+.4,0);
  k.tag(put(bx(.012,H-.05,.6,{x:.048,y:(H-.05)/2,z:-1.61}),RED),"inner");                                      /* 女廁最裡側的紅色牆板 */

  /* 男廁：窗下的置物檯、腰牆、兩座小便斗（其中一座有扶手） */
  w.push(tf(slab(arcPts(C1[0],C1[1],R1-TW,-106,-170,14).concat(arcPts(C1[0],C1[1],R1-.36,-170,-106,14)),.05),{y:.98}));
  g.push(tf(arcWall(C1[0],C1[1],R1-TW,.04,-106,-170,.95,14),{y:.03}));
  [-124,-150].forEach(function(an,n){var r=R1-.3,x=C1[0]+Math.cos(an*D)*r,z=C1[1]+Math.sin(an*D)*r,ry=Math.atan2(-Math.cos(an*D),-Math.sin(an*D));
    w.push(cy(.17,.13,.72,{x:x,y:.6,z:z,ry:ry,s:[1,1,.8]},12));
    if(n)w.push(cy(.017,.017,.56,{x:x,y:1.08,z:z,ry:ry,rz:PI/2},6),cy(.017,.017,.6,{x:x+Math.cos(ry)*.28,y:.8,z:z-Math.sin(ry)*.28},6),cy(.017,.017,.6,{x:x-Math.cos(ry)*.28,y:.8,z:z+Math.sin(ry)*.28},6));});

  /* 女廁：貼著圓筒的弧形洗手檯與兩面圓鏡 */
  w.push(tf(slab(arcPts(0,0,RA+.01,-58,26,14).concat(arcPts(0,0,RA+.52,20,-52,12)),.08),{y:.78}));
  put(tf(slab(arcPts(0,0,RA+.01,-54,22,14).concat(arcPts(0,0,RA+.3,18,-50,12)),.34),{y:.44}),0x3a3330).userData.part="fixture";
  [-36,4].forEach(function(an){g.push(cy(.15,.15,.012,{x:Math.cos(an*D)*(RA+.27),y:.866,z:Math.sin(an*D)*(RA+.27),s:[1,1,1.3],ry:PI/2-an*D},16));
    disc(mr,Math.cos(an*D)*(RA+.03),Math.sin(an*D)*(RA+.03),an,1.5,.24,.03);});

  /* 無障礙圓筒：白色直條磁磚內壁、靠後的設備矮櫃、馬桶與扶手、造口沖洗槽、洗手台與圓鏡、照護床 */
  k.tag(tile(put(arcWall(0,0,RA-TW,.015,112,428,2.58,52),0xe9ece6,.03)),"inner");
  w.push(tf(slab(arcPts(0,0,RA-TW-.02,218,322,14),1.05),{y:.03}));
  toilet(.12,-.72,0);
  w.push(bx(.34,.42,.3,{x:-.52,y:.72,z:-.56}),bx(.22,.16,.2,{x:.66,y:.9,z:-.62}),bx(.26,.3,.24,{x:.92,y:.5,z:-.5}));
  w.push(cy(.017,.017,.75,{x:-.2,y:.95,z:-.68},6),cy(.017,.017,.62,{x:.44,y:.72,z:-.42,rx:PI/2},6),cy(.017,.017,.5,{x:.44,y:.95,z:-.7},6));
  w.push(cy(.27,.27,.1,{x:.96,y:.8,z:.2,s:[1,1,.8]},16),bx(.62,.9,.06,{x:-1.08,y:.95,z:.32,ry:PI/2-165*D}));
  disc(mr,Math.cos(12*D)*(RA-TW-.03),Math.sin(12*D)*(RA-TW-.03),12,1.5,.26,.02);

  /* 兒童圓筒：白色內壁、小馬桶與小便斗 */
  w.push(tf(arcWall(K1[0],K1[1],K1[2]-.05,.012,-55,235,K1[3]-.2,24),{y:.18}),tf(arcWall(K2[0],K2[1],K2[2]-.05,.012,-55,235,K2[3]-.2,24),{y:.18}));
  w.push(cy(.13,.1,.5,{x:K1[0],y:.6,z:K1[1]+.42,s:[1,1,.8]},10));
  toilet(K2[0],K2[1]+.12,PI,.72);

  /* 零件類別：白色那一件把隔間牆、門片和衛生設備合併在一起，只能標一類，標 inner；灰色與鏡面是設備 */
  k.tag(put(merge(w),WH,.001),"inner");k.tag(put(merge(g),GREY,.001),"fixture");k.tag(put(merge(lv),LAV),"inner");k.tag(put(merge(mr),MIRROR),"fixture");
}});
