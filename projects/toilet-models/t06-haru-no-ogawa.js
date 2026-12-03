/* 第 6 番　春之小川社區公園｜坂茂
   狀態：含內部。規格見 README.md。第 6、8 番由同一份樣板產生：兩間幾何相同，只差配色與警示燈；改一間要同步另一間。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；在半徑 5.2 的圓內，比例 1:1（不縮放）。
   依據
   - 外形 5.94 × 2.39 m、三間配置：論文平面圖。
   - 構件與尺寸：Xian 現場照片 17 張（2026-11-30），以外形寬為比例尺量得，誤差約 5–10 cm；與遊戲的擬真版 ../toilet-henro/ban/ 同一套數字。
     三間寬：無障礙 2.13、女 1.66、男 1.60；門高約 1.97 m（無障礙拉門 2.05 m）；門把長 0.45 m、中心約 0.93 m；鎖盒約 0.55 m；天花在門頂高度。
     主屋頂一片＋三片門上鏡面雨遮（出挑約 0.8 m）；管道間正面包有色玻璃。
   - 鏡面隔間：① 右牆、② 兩側、③④ 左牆（平面圖「壁:鏡」標註與公開見學紀錄）。用 kit 的 mirror 假反射。
   - 設備：照片可見的形狀與位置（壁掛便器、不鏽鋼操作台、洗手台、人工肛門設備落地高櫃、嬰兒床與嬰兒椅、白色 L 型與掀式扶手、清潔水槽、小便斗）。
   - 夜晚：公開資料（坂茂事務所與日本財團說明、CNN、Dezeen 等）描述夜裡由室內照明發光、像燈籠；
     2026-12-03 依官方夜景照片（日本財團攝影，Xian 提供 12 張）修正：玻璃頂緣一圈白色燈帶、前面底緣一條細光、
     透過玻璃看到的顏色很淡偏暖（深町：琥珀、鮭粉、淡紫；春之小川：淡水綠、萊姆、淡藍）、室內設備照得很白、門前鋪面一片暖光。
   - 沒有照片、未做：管道間背面、官方圖示（規格不放）。 */
ToiletKit.register(6,{name:"春之小川社區公園",by:"坂茂",level:"含內部",build:function(k){
  var T=k.THREE,N=k.night,add=k.add,box=k.box,cyl=k.cyl;
  var TINT=[0x16a894,0xa9cc12,0x2f86c9];                         /* 青綠、黃綠、藍 */
  var WX=5.935,D=2.386,H=2.42,ZB=-D/2,ZF=D/2,Y0=.05;
  var STEEL=0xc4ccd0,DARK=0x33373a,PORC=0xf7f8f6,PALE=0xeef2f3,BAR=0xf2f2ef;
  var LIT=N?0xa29e94:0;                        /* 夜裡室內白色面被照得很亮（官方夜景） */
  function o(part,x){x=x||{};x.part=part;return x;}
  function lit(part,x){x=o(part,x);if(N)x.glow=LIT;return x;}
  function hideLine(m){if(m&&m.children[0])m.children[0].visible=false;return m;}
  function warm(c,k){return new T.Color(c).lerp(new T.Color(0xfff1dc),k===undefined?.55:k).multiplyScalar(.78).getHex();}  /* 夜裡透過玻璃看到的光：官方夜景裡本色變得很淡、偏暖 */

  /* 地坪、管道間 */
  box(WX,.05,D,0xc9cbc6,0,.025,0,o("floor"));
  [[-0.835,-0.557,0],[1.099,1.370,2]].forEach(function(s){var w=s[1]-s[0],cx=(s[0]+s[1])/2;
    box(w,2.51,D+.02,0x9aa3a8,cx,1.255,0,o("inner",{mirror:.5}));
    box(w,H,.012,TINT[s[2]],cx,H/2+Y0,ZF+.016,o("glass",{op:N?.5:.55,glow:N?warm(TINT[s[2]],.4):false}));});
  /* 鏡面隔間牆：① x=-0.835 朝 -x、② 兩側、③④ x=1.370 朝 +x */
  [[-0.835,-1],[1.099,-1],[-0.557,1],[1.370,1]].forEach(function(m){
    box(.006,H-.1,D-.06,0xe4ecef,m[0]+m[1]*.004,H/2+Y0,0,o("inner",{mirror:true,glow:N?0x7a7c7c:false}));});

  /* 三間的玻璃、門、天花 */
  var B=[{x0:-2.968,x1:-0.835,d:[-2.968,-1.76],slide:true},
         {x0:-0.557,x1:1.099,d:[-0.50,0.28],hinge:-0.50,dir:1},
         {x0:1.370,x1:2.968,d:[2.08,2.83],hinge:2.83,dir:-1}];
  B.forEach(function(b,i){
    var w=b.x1-b.x0,cx=(b.x0+b.x1)/2,d0=b.d[0],d1=b.d[1],tint=TINT[i];
    var GO=function(){return o("glass",{op:N?.42:.3,glow:N?warm(tint):false});};
    var back=box(w,H,.012,tint,cx,H/2+Y0,ZB,GO());
    if(d0-b.x0>.02)box(d0-b.x0,H,.012,tint,(b.x0+d0)/2,H/2+Y0,ZF,GO());
    if(b.x1-d1>.02)box(b.x1-d1,H,.012,tint,(d1+b.x1)/2,H/2+Y0,ZF,GO());
    var DT=b.slide?2.1:2.02;
    box(d1-d0,H+.03-DT,.012,tint,(d0+d1)/2,(DT+.02+H+Y0)/2,ZF,GO());              /* 門上的固定玻璃 */
    if(i!==1){var ex=i===0?b.x0:b.x1;[-1,1].forEach(function(sg){box(.012,H,D/2-.004,tint,ex,H/2+Y0,sg*D/4,GO());});
      box(.008,H,.014,DARK,ex,H/2+Y0,0,o("glass"));}                              /* 端牆兩片，中間一道縫 */
    [b.x0,d0,d1,b.x1].forEach(function(x){box(.03,H,.04,STEEL,x,H/2+Y0,ZF,o("wall"));});
    box(w,.04,.05,STEEL,cx,.07,ZF,o("wall"));box(w,.04,.05,STEEL,cx,.07,ZB,o("wall"));
    box(d1-d0,.03,.05,STEEL,(d0+d1)/2,DT,ZF,o("wall"));
    /* 門片（關著）、門把、鎖盒、門夾 */
    var dw=d1-d0-.01,leafH=DT-.07,lx,lz,hx,ex2;
    if(b.slide){lx=(d0+d1)/2;lz=ZF+.035;hx=lx-(dw/2-.1);ex2=lx-(dw/2-.04);}
    else{lx=b.hinge+b.dir*dw/2;lz=ZF;hx=b.hinge+b.dir*(dw-.1);ex2=b.hinge+b.dir*(dw-.04);}
    box(dw,leafH,.012,tint,lx,.055+leafH/2,lz,GO());
    [1,-1].forEach(function(sg){cyl(.015,.015,.45,STEEL,hx,.98,lz+sg*.07,o("inner",{mirror:.6}),12);});
    box(.085,.17,.05,0x5d6266,ex2,.60,lz,o("inner"));
    var lamp=k.lamp(ex2,.56,lz+.03);lamp.scale.set(.35,.4,1);lamp.userData.part="inner";
    if(!b.slide)[.09,dw-.09].forEach(function(xx){box(.18,.09,.05,DARK,b.hinge+b.dir*xx,DT-.065,lz,o("inner"));});
    k.booth(back,lamp);
    /* 天花在門頂高度，上方深色；兩盞嵌燈 */
    var CEIL=2.07;
    box(w-.02,.01,D-.02,0xf1f5f6,cx,CEIL,0,o("roof",{glow:N?0xfff0d6:false}));
    box(w-.03,H+.03-CEIL,D-.03,N?0x8a8478:0x2a2f33,cx,(CEIL+.005+H+.04)/2,0,o("roof",{glow:N?0x9c968a:false}));   /* 白天是深色帶；夜裡上方燈帶把它照亮 */
    /* 燈帶：玻璃頂緣一圈細長的白光（官方夜景最亮的一條），前面底緣也有一條 */
    if(N){var LS=0xfffaf0;hideLine(box(w-.02,.06,.004,LS,cx,H+.005,ZF-.01,o("roof",{glow:true})));hideLine(box(w-.02,.06,.004,LS,cx,H+.005,ZB+.01,o("roof",{glow:true})));
      if(i!==1){var ex3=i===0?b.x0+.01:b.x1-.01;hideLine(box(.004,.06,D-.04,LS,ex3,H+.005,0,o("roof",{glow:true})));}
      hideLine(box(w-.04,.012,.004,warm(tint,.7),cx,.1,ZF-.01,o("roof",{glow:true})));}
    [-.5,.5].forEach(function(zz){hideLine(cyl(.045,.045,.01,0xfff1c9,cx,CEIL-.008,zz,o("roof",{glow:N?0xfff6e0:false}),16));});
  });

  /* 夜裡門前鋪面的光：一整片由建築邊緣往外漸淡（不是一圈圈圓盤） */
  if(N){var cv=document.createElement("canvas");cv.width=128;cv.height=64;var g2=cv.getContext("2d"),gr=g2.createRadialGradient(64,0,4,64,0,64);
    g2.fillStyle="#000";g2.fillRect(0,0,128,64);gr.addColorStop(0,"#fff");gr.addColorStop(.5,"#777");gr.addColorStop(1,"#000");g2.fillStyle=gr;g2.fillRect(0,0,128,64);
    var avg=new T.Color(0,0,0);TINT.forEach(function(c){avg.add(new T.Color(warm(c,.3)));});avg.multiplyScalar(1/3);
    var pool=hideLine(add(new T.PlaneGeometry(7.4,2.6),avg.getHex(),0,.012,ZF+1.3,o("site",{rx:-Math.PI/2,op:.38,glow:avg.getHex()})));
    pool.material.alphaMap=new T.CanvasTexture(cv);pool.material.needsUpdate=true;}

  /* 屋頂：主屋頂一片＋三片門上鏡面雨遮 */
  box(WX+.12,.09,D+.12,0xdfe5e7,0,2.475,0,o("roof",{mirror:.55}));
  [[-3.30,-1.80,2.60],[-0.62,0.40,2.56],[2.07,3.27,2.60]].forEach(function(c){
    box(c[1]-c[0],.03,1.45,0xdfe5e7,(c[0]+c[1])/2,c[2],ZF+.08,o("roof",{mirror:.55,rx:-.03}));});
  [-1.08,0.56,1.94].forEach(function(x,i){cyl(.12,.12,.26,new T.Color(TINT[i]).lerp(new T.Color(0xffffff),.7).getHex(),x,2.65,-.2,o("roof"),20);});
  box(.12,.1,.12,0x2fbf71,-2.79,2.67,ZF-.3,o("roof",{glow:true}));             /* 警示燈 */

  /* 設備。F(牆x, z, 朝向, 本地座標的零件)：朝向 ±1 是靠管道間牆、面向 ±x；0 是靠背面玻璃、面向 +z */
  function F(x,z,f){
    function P(lx,lz){return f===0?[x+lx,ZB+.01+lz]:(f>0?[x+lz,z-lx]:[x-lz,z+lx]);}
    function S(w,d){return f===0?[w,d]:[d,w];}
    return {
      b:function(w,h,d,c,lx,ly,lz,x2){var p=P(lx,lz),s=S(w,d);return box(s[0],h,s[1],c,p[0],ly+Y0,p[1],x2);},
      c:function(r1,r2,h,c,lx,ly,lz,x2,seg){var p=P(lx,lz);return cyl(r1,r2,h,c,p[0],ly+Y0,p[1],x2,seg||16);},
      /* 沿本地 z（伸進室內）的水平圓桿 */
      bar:function(r,len,c,lx,ly,lz0,x2){var p=P(lx,lz0+len/2);x2=x2||{};if(f===0)x2.rx=Math.PI/2;else x2.rz=Math.PI/2;return cyl(r,r,len,c,p[0],ly+Y0,p[1],x2,12);},
      e:function(sx,sy,sz,c,lx,ly,lz,x2){var p=P(lx,lz),s=S(sx,sz);x2=x2||{};x2.sc=[s[0],sy,s[1]];return add(new T.SphereGeometry(1,18,12),c,p[0],ly+Y0,p[1],x2);}
    };}
  function WC(x,z,f){var q=F(x,z,f);q.b(.36,.27,.2,PORC,0,.34,.1,lit("fixture"));q.e(.185,.135,.27,PORC,0,.33,.31,lit("fixture"));
    q.e(.17,.03,.24,PORC,0,.46,.33,lit("fixture"));q.b(.4,.09,.2,PORC,0,.5,.1,lit("fixture"));}
  function consoleS(x,z,f){var q=F(x,z,f);[-.25,.25].forEach(function(lx){q.b(.05,.76,.28,STEEL,lx,.38,.16,o("fixture"));});
    q.b(.56,.12,.30,STEEL,0,.80,.16,o("fixture",{mirror:.5}));q.b(.56,.48,.03,STEEL,0,1.10,.015,o("fixture",{mirror:.5}));q.b(.26,.15,.04,0xf4f6f6,-.08,1.18,.05,lit("fixture"));}
  function basin(x,z,f){var q=F(x,z,f);q.b(.5,.13,.36,PORC,0,.78,.18,lit("fixture"));q.c(.02,.02,.2,STEEL,0,.62,.2,o("fixture"),10);
    q.c(.016,.016,.3,0xe6eaec,0,1.0,.03,o("fixture",{mirror:.6}),10);q.bar(.016,.17,0xe6eaec,0,1.15,.03,o("fixture",{mirror:.6}));}
  function urinal(x,z,f){var q=F(x,z,f),p=q;var u=p.c(.19,.12,.78,PORC,0,.82,.05,lit("fixture"),18);u.scale.set(f===0?1:1.2,1,f===0?1.2:1);q.c(.03,.03,.02,STEEL,0,1.15,.1,o("fixture"),10);}
  function sinkS(x,z,f){var q=F(x,z,f);q.b(.5,.32,.42,PORC,0,.52,.21,lit("fixture"));q.c(.02,.02,.2,STEEL,0,.85,.04,o("fixture"),10);}
  function ostomate(x,z,f){var q=F(x,z,f);q.b(.46,.72,.3,PORC,0,.36,.15,lit("fixture"));q.b(.46,.12,.42,PORC,0,.78,.21,lit("fixture"));q.b(.46,.5,.1,PORC,0,1.09,.05,lit("fixture"));}
  function grabL(x,z,f){var q=F(x,z,f);q.bar(.018,.7,BAR,0,.72,.05,lit("fixture"));q.c(.018,.018,.7,BAR,0,1.07,.06,lit("fixture"),12);q.b(.07,.07,.06,BAR,0,.72,.03,lit("fixture"));}
  function flipUp(x,z,f){var q=F(x,z,f);q.b(.08,.1,.08,BAR,0,.74,.04,lit("fixture"));[.06,.16].forEach(function(lz){q.c(.018,.018,.66,BAR,0,1.1,lz,lit("fixture"),12);});q.b(.04,.04,.14,BAR,0,1.43,.11,lit("fixture"));}
  /* ① だれでもトイレ */
  WC(-0.835,-0.59,-1);flipUp(-0.835,-0.24,-1);grabL(-0.835,-0.94,-1);basin(-0.835,0.29,-1);ostomate(-0.835,0.85,-1);consoleS(-1.33,0,0);
  (function(){var q=F(-2.12,0,0);q.b(.78,.55,.13,PALE,0,1.1,.065,lit("fixture"));q.b(.38,.8,.28,PALE,0,.4,.14,lit("fixture"));    /* 嬰兒床＋下方白箱 */
   q=F(-2.78,0,0);q.b(.34,1.2,.22,PALE,0,.6,.11,lit("fixture"));})();                                                          /* 嬰兒椅（落地立柱） */
  /* ② 女子トイレ */
  sinkS(1.099,-0.75,-1);consoleS(1.099,-0.30,-1);WC(1.099,0.14,-1);basin(1.099,0.81,-1);
  /* ③④ 男子トイレ */
  WC(1.370,-0.55,1);urinal(1.370,0.03,1);basin(1.370,0.81,1);consoleS(1.90,0,0);
}});
