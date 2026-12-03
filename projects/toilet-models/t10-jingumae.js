/* 第 10 番　神宮前｜NIGO
   狀態：含內部（第二輪加細，2026-12-03 依官方照片修正）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（三個入口那一側）朝 +z。
   整座連柵欄的外接圓半徑約 5.75 公尺，超出範圍圓，等比例縮小為 0.9 倍（SC，登記資料的 scale）。

   依據：
   - Xian 的現場照片 8 張（左前、正面、右側山牆、男廁內部三張、洗手台、觸知平面牌）。
   - Xian 提供的官方照片 16 張（正立面、左右斜角、俯瞰街角；男廁洗手台、小便斗與門扇；
     だれでもトイレ內部；女廁洗手台與坐式隔間；多功能入口近景）。
   - 現場的觸知平面牌：左男廁、中だれでもトイレ、右女廁。
   - 論文平面圖第 4 頁（Akdağ 2026）：隔間牆的位置取它的座標，平面轉 90 度讓入口朝 +z。

   尺寸：
   - 長度以平面圖換算約 9.73 公尺；官方正立面照片量出的總長與此相符，門窗位置與高度都改依正立面量：
     兩扇窗等大（約 1.19 × 1.16 公尺，窗台 1.41），門洞高約 2.5、門框頂約 2.59，牆高（簷口）約 3.35，
     混凝土踢腳約 0.42。屋頂坡度 33 度、出簷 0.35 是目測。
   - 煙囪依正立面照片的透視換算，各對準一間（男、多功能、女）。

   代表性特徵：玫瑰紅褐的雙斜瓦屋頂與屋脊上三支薄荷綠四坡頂蓋的煙囪、薄荷綠門框（框面窄、內側整圈包綠）
   與六格夾網玻璃窗、多功能廁所入口的白色長條磁磚凹室、簷下暖黃色燈帶、兩端雨鏈、
   白色尖頭柵欄與紅磚花台；室內是外露的白色鋼桁架（水平繫梁、中柱、斜撐）、斜向燈管、吊扇。

   零件類別都已標上（part）。屋頂、天花內襯、桁架、燈管與吊扇是 roof，隱藏它們就能俯看內部。

   推估、沒有照片的部分：
   - 背面沒有照片。平面圖上女廁比另外兩間淺，外殼照樣做成完整的長方體，女廁後面當成進不去的空間；
     背牆上的橫窗與百葉依男廁、多功能廁所的室內照片；屋脊天窗放在背坡。
   - 夜晚沒有夜間照片，亮法依傍晚照片：簷下燈帶發光、窗與高窗透出暖光、室內燈管亮。
   - だれでもトイレ的設備位置依官方照片推回平面；女廁坐式隔間裡的設備只看得到嬰兒椅。
   - 不放男女標誌、牌面文字、點字與監視器。花台裡依照片鋪碎石、不種植栽。 */
ToiletKit.register(10,{name:"神宮前",by:"NIGO",level:"含內部",scale:.9,build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,D=PI/180,night=k.night,i,x,z;
  var SC=.9,S=.00085;                       /* 整體縮放；平面圖單位換算成公尺 */
  var H=3.35,PT=33*D,TN=Math.tan(PT),CS=Math.cos(PT);
  var ZO=1.843,ZI=1.748,XO=4.865,XI=4.769,ZW=-.91;   /* 外牆面、內牆面、山牆、女廁後牆 */
  var RID=H+ZO*TN,EV=.35,GV=.25,RT=.12;              /* 屋脊下緣高、出簷、山牆出挑、屋頂厚 */
  var TEAL=0x67c6b6,GLASS=0xeef0dc,WARM=0xffd98a,LED=0xffbe55;
  var BASE=0xcfcdc6,BRICK=0xb36a4c,PAVE=0xc4957f,FLOOR=0xa6a9ab,STONE=0xbdb29c,MIRROR=0xc4d0d4,STEEL=0xa9adb0;
  var seed=10;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  function px(Y){return (Y-11266)*S;}function pz(X){return (X-8540)*S;}   /* 平面圖座標 → 公尺 */

  /* ---------- 小工具（幾何先用實際尺寸建，放進場景前才縮放） ---------- */
  function P(g,c,o){g.scale(SC,SC,SC);return add(g,c,0,0,0,o);}
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,a,off=0,p;list.forEach(function(g){n+=g.attributes.position.array.length;});
    a=new Float32Array(n);list.forEach(function(g){p=g.attributes.position.array;a.set(p,off);off+=p.length;});
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||12),o);}
  function rod(a,b,r,seg){var dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],L=Math.sqrt(dx*dx+dy*dy+dz*dz);
    var g=new T.CylinderGeometry(r,r,L,seg||6);g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/L,dy/L,dz/L))));
    g.translate((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);return g.index?g.toNonIndexed():g;}
  function slab(pts,h,y){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return tf(g,{y:y||0});}
  function rect(x0,x1,z0,z1,h,y){return bx(x1-x0,h,z1-z0,{x:(x0+x1)/2,y:(y||0)+h/2,z:(z0+z1)/2});}
  /* 立面牆：outline 是 [x,y] 點，holes 是 [x0,x1,y0,y1]；牆面從 z0 往 +z 厚 t */
  function face(outline,holes,z0,t){var s=new T.Shape();outline.forEach(function(p,i){if(i)s.lineTo(p[0],p[1]);else s.moveTo(p[0],p[1]);});
    (holes||[]).forEach(function(h){var q=new T.Path();q.moveTo(h[0],h[2]);q.lineTo(h[1],h[2]);q.lineTo(h[1],h[3]);q.lineTo(h[0],h[3]);q.lineTo(h[0],h[2]);s.holes.push(q);});
    return tf(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}),{z:z0});}
  /* 山牆形的橫牆：pts 是 [z,y]，牆從 x0 往 +x 厚 t */
  function gable(pts,x0,t){var s=new T.Shape();pts.forEach(function(p,i){if(i)s.lineTo(-p[0],p[1]);else s.moveTo(-p[0],p[1]);});
    return tf(new T.ExtrudeGeometry(s,{depth:t,bevelEnabled:false}),{x:x0,ry:PI/2});}
  function peak(z0,z1){return [[z0,0],[z1,0],[z1,H+(ZO-z1)*TN],[0,RID],[z0,H+(ZO+z0)*TN]];}
  function under(z){return H+(ZO-Math.abs(z))*TN;}          /* 坡上一點的屋頂下緣高度 */
  function noLines(m){if(m.children[0])m.remove(m.children[0]);return m;}
  function lit(m,c){if(!night){m.material.emissive=new T.Color(c||0x57544b);}return m;}

  /* 依「類別｜顏色」收集幾何，最後各合併成一塊 */
  var BK={},ORDER=[];
  function q(part,col){var key=part+"|"+col;if(!BK[key]){BK[key]=[];ORDER.push(key);}
    for(var a=2;a<arguments.length;a++)BK[key].push(arguments[a]);}

  /* 程序化貼圖：瓦片、白色長條磁磚、簷下燈帶的光暈 */
  function canvasTex(draw,rx,ry,w,h){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w||256;c.height=h||256;
    draw(c.getContext("2d"),c.width,c.height);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t;}
  var shingle=canvasTex(function(g){var r,c,o;g.fillStyle="#7a5150";g.fillRect(0,0,256,256);
    for(r=0;r<4;r++){o=(r%2)*32;for(c=-1;c<5;c++){g.fillStyle="rgba("+(110+rnd()*22|0)+","+(76+rnd()*12|0)+","+(76+rnd()*12|0)+",.55)";g.fillRect(c*64+o+2,r*64+2,60,58);}
      g.fillStyle="rgba(58,32,30,.6)";g.fillRect(0,r*64+58,256,6);for(c=-1;c<5;c++)g.fillRect(c*64+o,r*64,2,60);}},(2*(XO+GV))/1.2,((ZO+EV)/CS)/.6);
  function tileTex(w,h){return canvasTex(function(g){var r,c,o;g.fillStyle="#fbfbf8";g.fillRect(0,0,256,256);g.fillStyle="rgba(150,158,158,.65)";
    for(r=0;r<8;r++){g.fillRect(0,r*32,256,2);o=(r%2)*42;for(c=-1;c<4;c++)g.fillRect(c*85+o,r*32,2,32);}},w/.6,h/.6);}
  var glowTex=canvasTex(function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"rgba(255,206,120,.95)");gr.addColorStop(.25,"rgba(255,214,140,.5)");gr.addColorStop(1,"rgba(255,224,170,0)");
    g.fillStyle=gr;g.fillRect(0,0,w,h);},1,1,8,64);
  function tex(m,t){if(t){m.material.map=t;m.material.needsUpdate=true;}return m;}
  function tiled(geo,w,h,part){return tex(P(geo,0xffffff,{part:part||"wall"}),tileTex(w,h));}

  /* ---------- 定位：正面依官方正立面照片，隔間依平面圖 ---------- */
  var FF=.09,DH=2.5,FH=2.59;                                 /* 門框框面寬、門洞高、門框頂 */
  var MD=[-2.515,-1.535],WD=[1.865,2.845];                   /* 男廁、女廁門洞 */
  var MF=[-1.015,1.345],PIER=[-1.015,-.285],MO=[-.285,1.345]; /* 多功能：框內淨寬、磁磚牆、門洞 */
  var WL=[-4.275,-3.085,1.41,2.57],WR=[3.415,4.595,1.41,2.57];/* 左右兩扇窗 */
  var P1=[px(9675),px(9787)],P2=[px(13226),px(13339)];       /* 男｜多功能、多功能｜女 的隔間牆 */
  var ZS=pz(9064);                                           /* 男女廁入口內的屏風牆中心線 */
  var ZR=ZO-.75;                                             /* 多功能入口凹室的內牆面 */

  /* ================= 外殼 ================= */
  q("wall",WH,face([[-XO,0],[XO,0],[XO,H],[-XO,H]],[[MD[0],MD[1],0,DH],[MO[0],MO[1],0,DH],[WD[0],WD[1],0,DH],[WL[0],WL[1],WL[2],WL[3]],[WR[0],WR[1],WR[2],WR[3]]],ZI,ZO-ZI));
  /* 背面：男廁與多功能廁所上方的高窗與百葉 */
  var HI=[[-2.9,-1.75],[.2,1.3]],LV=[[-3.5,-3.05],[-.4,-.02]],HY=[2.62,2.98];
  var bh=[];HI.concat(LV).forEach(function(h){bh.push([h[0],h[1],HY[0],HY[1]]);});
  q("wall",WH,face([[-XO,0],[XO,0],[XO,H],[-XO,H]],bh,-ZO,ZO-ZI));
  q("wall",WH,gable(peak(-ZO,ZO),-XO,.096),gable(peak(-ZO,ZO),XI,.096));

  /* 牆面分格縫 */
  var seams=[],holesX=[[MD[0]-FF,MD[1]+FF],[MF[0]-FF,MF[1]+FF],[WD[0]-FF,WD[1]+FF],[WL[0]-.08,WL[1]+.08],[WR[0]-.08,WR[1]+.08]];
  for(x=-4.4;x<4.8;x+=.91){(function(x){var hit=holesX.some(function(h){return x>h[0]-.02&&x<h[1]+.02;});
    if(!hit)seams.push(bx(.012,H-.46,.01,{x:x,y:.42+(H-.46)/2,z:ZO+.004}));
    else seams.push(bx(.012,H-FH-.08,.01,{x:x,y:FH+.04+(H-FH-.08)/2,z:ZO+.004}));})(x);}
  [-1,1].forEach(function(sx){for(z=-1.37;z<1.8;z+=.91){var hh=under(z)-.46;seams.push(bx(.01,hh,.012,{x:sx*(XO+.004),y:.42+hh/2,z:z}));}});
  q("wall",0xdedad1,merge(seams));

  /* 混凝土踢腳：正面避開門框 */
  [[-XO,MD[0]-FF],[MD[1]+FF,MF[0]-FF],[MF[1]+FF,WD[0]-FF],[WD[1]+FF,XO]].forEach(function(s){q("wall",BASE,rect(s[0],s[1],ZO,ZO+.014,.42));});
  q("wall",BASE,rect(-XO-.014,-XO,-ZO,ZO+.014,.42),rect(XO,XO+.014,-ZO,ZO+.014,.42),rect(-XO,XO,-ZO-.014,-ZO,.42));

  /* ---------- 門框：窄框面凸出牆面，門洞內側整圈包綠 ---------- */
  function frame(x0,x1,top,rev){var zf=ZO+.025,rz=ZO-rev/2+.03;
    q("wall",TEAL,bx(FF,top,.05,{x:x0-FF/2,y:top/2,z:zf}),bx(FF,top,.05,{x:x1+FF/2,y:top/2,z:zf}),bx(x1-x0+2*FF,top-DH,.05,{x:(x0+x1)/2,y:(DH+top)/2,z:zf}));
    return rz;}
  function reveal(x0,x1,d,sides){var rz=ZO-d/2+.03;
    if(sides[0])q("wall",TEAL,bx(.02,DH,d,{x:x0+.01,y:DH/2,z:rz}));
    if(sides[1])q("wall",TEAL,bx(.02,DH,d,{x:x1-.01,y:DH/2,z:rz}));
    q("wall",TEAL,bx(x1-x0,.02,d,{x:(x0+x1)/2,y:DH-.01,z:rz}));}
  frame(MD[0],MD[1],FH);reveal(MD[0],MD[1],.32,[1,1]);
  frame(WD[0],WD[1],FH);reveal(WD[0],WD[1],.32,[1,1]);
  frame(MF[0],MF[1],FH);reveal(MO[0],MO[1],.3,[0,1]);

  /* 多功能入口：左邊白色長條磁磚牆、右邊凹室（三面磁磚），凹室底是白框拉門 */
  tiled(bx(PIER[1]-PIER[0],DH,.02,{x:(PIER[0]+PIER[1])/2,y:DH/2,z:ZO+.012}),PIER[1]-PIER[0],DH);
  q("wall",STEEL,bx(.1,.1,.012,{x:(PIER[0]+PIER[1])/2,y:.55,z:ZO+.026}));          /* 磁磚牆上的小銘板 */
  q("inner",WH,rect(MO[1],P2[0],ZR,ZI,H),rect(MO[0],MO[1],ZR,ZI,H-DH,DH));
  tiled(bx(.012,DH,ZI-ZR,{x:MO[0]+.006,y:DH/2,z:(ZR+ZI)/2}),ZI-ZR,DH,"inner");
  tiled(bx(.012,DH,ZO-.27-ZR,{x:MO[1]-.006,y:DH/2,z:(ZR+ZO-.27)/2}),ZO-.27-ZR,DH,"inner");
  var ID=[-.15,1.0];                                                                 /* 凹室底的門洞 */
  q("inner",WH,rect(MO[0],ID[0],ZR,ZR+.05,DH),rect(ID[1],MO[1],ZR,ZR+.05,DH),rect(ID[0],ID[1],ZR,ZR+.05,DH-2.2,2.2));
  q("inner",0xf3f3f0,bx(ID[1]-ID[0]+.16,.08,.07,{x:(ID[0]+ID[1])/2,y:2.24,z:ZR+.06}),bx(.08,2.2,.07,{x:ID[0]-.04,y:1.1,z:ZR+.06}),bx(.08,2.2,.07,{x:ID[1]+.04,y:1.1,z:ZR+.06}));
  q("inner",WH,bx(.62,2.18,.04,{x:ID[0]+.31,y:1.09,z:ZR-.04}));                    /* 拉門，開著靠左 */
  q("inner",STEEL,rod([ID[0]+.56,.75,ZR-.08],[ID[0]+.56,1.6,ZR-.08],.012));

  /* ---------- 窗：框面加一圈包綠的窗洞，六格夾網霧面玻璃 ---------- */
  function win(w,cols){var x0=w[0],x1=w[1],y0=w[2],y1=w[3],m=.03,c,d=.22,rz=ZO-d/2+.03;
    q("wall",TEAL,bx(x1-x0+2*FF,FF,.05,{x:(x0+x1)/2,y:y0-FF/2,z:ZO+.025}),bx(x1-x0+2*FF,FF,.05,{x:(x0+x1)/2,y:y1+FF/2,z:ZO+.025}),
      bx(FF,y1-y0,.05,{x:x0-FF/2,y:(y0+y1)/2,z:ZO+.025}),bx(FF,y1-y0,.05,{x:x1+FF/2,y:(y0+y1)/2,z:ZO+.025}),
      bx(.02,y1-y0,d,{x:x0+.01,y:(y0+y1)/2,z:rz}),bx(.02,y1-y0,d,{x:x1-.01,y:(y0+y1)/2,z:rz}),bx(x1-x0,.02,d,{x:(x0+x1)/2,y:y1-.01,z:rz}),bx(x1-x0,.02,d,{x:(x0+x1)/2,y:y0+.01,z:rz}));
    for(c=1;c<cols;c++)q("wall",TEAL,bx(m,y1-y0,.04,{x:x0+(x1-x0)*c/cols,y:(y0+y1)/2,z:ZO-.06}));
    for(c=1;c<3;c++)q("wall",TEAL,bx(x1-x0,m,.04,{x:(x0+x1)/2,y:y0+(y1-y0)*c/3,z:ZO-.06}));
    /* 室內側的窗洞也包綠 */
    q("wall",TEAL,bx(.02,y1-y0,.14,{x:x0+.01,y:(y0+y1)/2,z:ZI-.06}),bx(.02,y1-y0,.14,{x:x1-.01,y:(y0+y1)/2,z:ZI-.06}),bx(x1-x0,.02,.14,{x:(x0+x1)/2,y:y1-.01,z:ZI-.06}));}
  win(WL,2);win(WR,2);
  var warmG=[bx(WL[1]-WL[0],WL[3]-WL[2],.012,{x:(WL[0]+WL[1])/2,y:(WL[2]+WL[3])/2,z:ZO-.08}),bx(WR[1]-WR[0],WR[3]-WR[2],.012,{x:(WR[0]+WR[1])/2,y:(WR[2]+WR[3])/2,z:ZO-.08})];
  var frostG=[];
  HI.forEach(function(h){frostG.push(bx(h[1]-h[0],HY[1]-HY[0],.012,{x:(h[0]+h[1])/2,y:(HY[0]+HY[1])/2,z:-ZO+.05}));});
  LV.forEach(function(h){for(i=0;i<5;i++)q("wall",0xe2e2de,bx(h[1]-h[0],.025,.06,{x:(h[0]+h[1])/2,y:HY[0]+.05+i*.07,z:-ZO+.05,rx:-.5}));});

  /* ---------- 門扇（官方照片：上段兩格玻璃、下段七根直格柵，向內開到貼著側牆） ---------- */
  function leaf(hx,hz,ang,w){var parts=[],gl=[],j;
    parts.push(bx(.07,DH-.02,.045,{x:.035,y:DH/2}),bx(.07,DH-.02,.045,{x:w-.035,y:DH/2}),bx(w,.07,.045,{x:w/2,y:DH-.045}),
      bx(w,.08,.045,{x:w/2,y:1.17}),bx(w,.06,.045,{x:w/2,y:1.8}),bx(w,.09,.045,{x:w/2,y:.06}));
    for(j=1;j<=7;j++)parts.push(bx(.03,1.02,.035,{x:.07+j*(w-.14)/8,y:.62}));
    gl.push(bx(w-.14,.58,.012,{x:w/2,y:1.5}),bx(w-.14,.58,.012,{x:w/2,y:2.13}));
    parts.forEach(function(g){q("inner",TEAL,tf(g,{x:hx,z:hz,ry:ang}));});
    gl.forEach(function(g){frostG.push(tf(g,{x:hx,z:hz,ry:ang}));});}
  leaf(MD[1]-.01,ZI-.03,PI-88*D,MD[1]-MD[0]-.03);          /* 男廁：右側鉸鏈 */
  leaf(WD[0]+.01,ZI-.03,88*D,WD[1]-WD[0]-.03);             /* 女廁：左側鉸鏈 */

  /* ================= 屋頂（part: roof，可掀） ================= */
  var RL=(ZO+EV)/CS,RW=2*(XO+GV);
  [-1,1].forEach(function(sd){var zc=sd*(ZO+EV)/2;tex(P(bx(RW,RT,RL,{y:under(zc)+RT/2/CS,z:zc,rx:sd*PT}),shingle?0xffffff:0x7c4c4a,{part:"roof"}),shingle);});
  q("roof",0x5a3735,bx(RW,.07,.22,{y:RID+RT/CS+.02}));
  /* 山牆封簷板（深灰、寬）、前後簷溝、簷底 */
  [-1,1].forEach(function(sx){[-1,1].forEach(function(sd){var zc=sd*(ZO+EV)/2;q("roof",0x4a4749,bx(.07,.26,RL,{x:sx*(XO+GV),y:under(zc)+.0,z:zc,rx:sd*PT}));});});
  q("roof",0xc3c0ba,bx(2*XO+.45,.17,.15,{y:H-EV*TN-.05,z:ZO+EV-.05}),bx(2*XO+.45,.17,.15,{y:H-EV*TN-.05,z:-ZO-EV+.05}));
  q("roof",0xe9e6e0,bx(2*XO,.03,EV,{y:H-.1,z:ZO+EV/2}),bx(2*XO,.03,EV,{y:H-.1,z:-ZO-EV/2}));
  /* 三支煙囪：白色筒身、薄荷綠四坡頂蓋，各對準一間 */
  [-2.95,.15,3.25].forEach(function(cx){q("roof",WH,bx(.78,.72,.78,{x:cx,y:RID+.16}));
    q("roof",TEAL,bx(.98,.06,.98,{x:cx,y:RID+.55}),tf(new T.ConeGeometry(.66,.2,4),{x:cx,y:RID+.68,ry:PI/4}));});
  /* 背坡近屋脊的天窗帶 */
  var SKY=[[-4.5,-3.45],[-2.45,-1.7],[-1.0,-.35],[.65,1.45],[2.05,2.8],[3.75,4.5]],sky=[],skyIn=[];
  SKY.forEach(function(s){sky.push(bx(s[1]-s[0],.03,.5,{x:(s[0]+s[1])/2,y:under(-.24)+RT/CS+.02,z:-.24,rx:-PT}));
    skyIn.push(bx(s[1]-s[0],.01,.44,{x:(s[0]+s[1])/2,y:under(-.24)-.03,z:-.24,rx:-PT}));});
  P(merge(sky),0x8da3aa,{op:.8,glow:WARM,part:"roof"});

  /* 簷下燈帶：燈條本身與打在牆上的光暈 */
  P(bx(2*XO-.1,.03,.05,{y:H-.13,z:ZO+.04}),LED,{glow:true,part:"wall"});
  noLines(tex(P(tf(new T.PlaneGeometry(2*XO-.08,.62),{y:H-.43,z:ZO+.006}),0xffe0a8,{op:night?.999:.7,glow:0xffb244,part:"wall"}),glowTex));

  /* 雨鏈：兩端的簷溝出水口各一條，地上圓形集水盤 */
  var links=[];[-XO+.08,XO-.08].forEach(function(cx){var zc=ZO+EV-.07;q("roof",0xc3c0ba,bx(.12,.12,.12,{x:cx,y:H-EV*TN-.2,z:zc}));
    for(i=0;i<36;i++)links.push(tf(new T.TorusGeometry(.026,.007,4,8),{x:cx,y:.1+i*.08,z:zc,ry:i%2?PI/2:0}));
    q("site",STEEL,cy(.14,.14,.015,{x:cx,y:.008,z:zc},20));});
  P(merge(links),0xb9bcbe,{part:"wall"});

  /* ================= 室內 ================= */
  q("floor",FLOOR,rect(-XI,P2[1],-ZI,ZI,.02),rect(P2[1],XI,ZW+.1,ZI,.02),rect(MO[0],MO[1],ZR,ZO,.02));
  /* 室內隔間牆頂到屋頂 */
  q("inner",WH,gable(peak(-ZI,ZI),P1[0],P1[1]-P1[0]),gable(peak(-ZO,ZI),P2[0],P2[1]-P2[0]));
  /* 天花內襯、鋼桁架（斜梁、水平繫梁、中柱、斜撐）、屋脊梁、斜向燈管 */
  [-1,1].forEach(function(sd){q("roof",WH,bx(2*XI,.02,ZI/CS,{y:under(sd*ZI/2)-.012,z:sd*ZI/2,rx:sd*PT}));});
  var si=P(merge(skyIn),0xf2f4f2,{glow:0xe8e2cc,part:"roof"});lit(si,0xbfc6c8);
  var rooms=[[-XI,P1[0]],[P1[1],P2[0]],[P2[1],XI]];
  rooms.forEach(function(r){var L=r[1]-r[0],n=Math.max(2,Math.round(L/1.2)),xs=[],j;
    for(j=0;j<=n;j++)xs.push(r[0]+.08+(L-.16)*j/n);
    xs.forEach(function(rx,j){var ty=H-.02;
      [-1,1].forEach(function(sd){q("roof",WH,bx(.08,.17,ZI/CS,{x:rx,y:under(sd*ZI/2)-.1,z:sd*ZI/2,rx:sd*PT}));
        q("roof",WH,rod([rx,ty,sd*.85],[rx,under(sd*.4)-.17,sd*.4],.025),rod([rx,ty,sd*.85],[rx,under(sd*1.35)-.17,sd*1.35],.025));
        if(j<n)q("roof",0xf6f7ff,bx(.05,.04,1.4,{x:rx+.3,y:under(sd*.95)-.05,z:sd*.95,rx:sd*PT}));});
      q("roof",WH,bx(.08,.16,2*ZI,{x:rx,y:ty}),bx(.08,RID-ty-.1,.08,{x:rx,y:(ty+RID-.1)/2}));});
    q("roof",WH,bx(L-.06,.1,.1,{x:(r[0]+r[1])/2,y:RID-.1}));});
  /* 吊扇（男廁、女廁） */
  function fan(fx,fz){var y=H-.32,j;q("roof",0xeeeeea,cy(.012,.012,.4,{x:fx,y:y+.25,z:fz},6),cy(.1,.12,.12,{x:fx,y:y+.04,z:fz},14),cy(.11,.11,.05,{x:fx,y:y-.04,z:fz},14));
    for(j=0;j<3;j++)q("roof",0xeeeeea,bx(.62,.012,.11,{x:fx+Math.cos(j*2*PI/3+.4)*.39,y:y,z:fz-Math.sin(j*2*PI/3+.4)*.39,ry:j*2*PI/3+.4}));}
  fan(-2.55,-.55);fan(3.0,.2);

  /* 坐式馬桶（壁掛）與通用小工具 */
  function toilet(x,z,ry){var c=Math.cos(ry),sn=Math.sin(ry);
    q("fixture",WH,cy(.19,.15,.32,{x:x+sn*.22,y:.27,z:z+c*.22,ry:ry,s:[1,1,1.35]},14),cy(.2,.2,.04,{x:x+sn*.22,y:.44,z:z+c*.22,ry:ry,s:[1,1,1.35]},14),
      bx(.42,.75,.14,{x:x-sn*.02,y:.55,z:z-c*.02,ry:ry}));}
  function counterL(sx,zs,xEnd){ /* L 形人造石檯面：沿山牆一段（水槽）、沿窗下一段（窄平台，端部圓角） */
    var e=sx*XI,ix=e-sx*.58,a=Math.min(e,ix),b=Math.max(e,ix),c0=Math.min(ix,xEnd),c1=Math.max(ix,xEnd);
    q("fixture",STONE,rect(a,b,zs,ZI,.06,.78),rect(a,b,zs,zs+.03,.14,.84),rect(c0,c1,ZI-.3,ZI,.06,.78),cy(.15,.15,.06,{x:xEnd,y:.81,z:ZI-.15},16));
    q("fixture",WH,bx(.42,.03,.34,{x:e-sx*.3,y:.845,z:(zs+ZI)/2}));
    q("fixture",STEEL,cy(.012,.012,.18,{x:e-sx*.06,y:.92,z:(zs+ZI)/2},6),cy(.022,.026,.12,{x:e-sx*.06,y:.9,z:(zs+ZI)/2-.12},8),cy(.02,.02,.6,{x:e-sx*.3,y:.4,z:(zs+ZI)/2},6),cy(.05,.05,.3,{x:e-sx*.3,y:.15,z:zs+.15},10));
    return bx(.012,1.05,ZI-zs-.05,{x:e-sx*.008,y:1.45,z:(zs+ZI)/2});}

  /* ---------- 男廁 ---------- */
  var MB=[px(6992),px(7105)];
  q("inner",WH,rect(MB[0],MB[1],pz(7642),ZS+.048,2.3),rect(MB[0],MB[1],-ZI,pz(6762),2.3));   /* 坐式隔間（白色亮面箱體） */
  q("inner",WH,rect(-XI,MB[1],ZS-.048,ZS+.048,2.3));
  q("inner",STEEL,rect(MB[0]-.005,MB[1]+.005,pz(7642),ZS+.05,.1),rect(-XI,MB[1]+.005,ZS-.053,ZS+.053,.1));  /* 不鏽鋼踢腳 */
  q("inner",WH,bx(.04,2.0,pz(7642)-pz(6762),{x:(MB[0]+MB[1])/2+.06,y:1.05,z:(pz(6762)+pz(7642))/2}));     /* 隔間門 */
  q("inner",WH,rect(px(8131),MD[1],ZS-.048,ZS+.048,2.6));                                   /* 入口內的屏風牆 */
  q("inner",STEEL,rect(px(8131)-.05,px(8131),ZS-.06,ZS+.06,2.6));                         /* 屏風牆端的鋁包角 */
  q("inner",WH,rect(MD[1],MO[0],ZS+.048,ZI,H));                                           /* 門與多功能入口之間的實體（管道間） */
  toilet(-XI+.02,-1.15,PI/2);
  var mir=[counterL(-1,ZS+.05,-2.75)];
  /* 小便斗：靠隔間牆兩座、中間隔板、上方人造石平台、近門那座有門形扶手 */
  q("fixture",STONE,rect(P1[0]-.24,P1[0],-ZI,ZS-.05,.03,1.2));
  q("fixture",WH,rect(P1[0]-.2,P1[0],-ZI,ZS-.05,1.2));
  [-1.35,-.55].forEach(function(uz,n){var ux=P1[0]-.33;
    q("fixture",WH,cy(.16,.08,.7,{x:ux,y:.62,z:uz,s:[1,1,.9],rz:-.12},12));
    if(n){var bx0=ux-.2,y0=.95;q("fixture",WH,rod([bx0,y0,uz-.32],[bx0,y0,uz+.32],.018),rod([bx0,y0,uz-.32],[P1[0]-.2,y0,uz-.32],.018),rod([bx0,y0,uz+.32],[P1[0]-.2,y0,uz+.32],.018),
      rod([bx0,y0,uz-.32],[P1[0]-.2,.6,uz-.32],.018),rod([bx0,y0,uz+.32],[P1[0]-.2,.6,uz+.32],.018));}});
  q("fixture",WH,bx(.45,1.1,.03,{x:P1[0]-.43,y:.95,z:-.95}));
  q("floor",0x2f2f30,rect(P1[0]-.75,P1[0]-.2,-ZI,ZS-.05,.012,.02));                      /* 小便斗下的深色地坪 */

  /* ---------- だれでもトイレ（官方照片：壁掛馬桶靠背牆、左牆造口沖洗台、右邊小洗手台與鏡子、背牆高窗與百葉） ---------- */
  var mt=-.45;
  q("fixture",WH,rect(P1[1],P1[1]+.95,-ZI,-ZI+.22,1.05),rect(P1[1],P1[1]+.22,-ZI,-ZI+.95,1.05));   /* 背牆與左牆的設備腰牆 */
  toilet(mt,-ZI+.2,0);
  q("fixture",WH,rod([mt-.38,.72,-ZI+.25],[mt-.38,.72,-ZI+.85],.018),rod([mt+.38,.72,-ZI+.25],[mt+.38,.72,-ZI+.85],.018),
    rod([mt+.75,.72,-ZI+.05],[mt+.75,1.35,-ZI+.05],.018),rod([mt+.45,.72,-ZI+.05],[mt+.75,.72,-ZI+.05],.018));
  q("fixture",WH,rect(P1[1]+.02,P1[1]+.5,-1.15,-.55,.95),cy(.2,.14,.3,{x:P1[1]+.3,y:.75,z:-.85,s:[1,1,1.2]},12));   /* 造口沖洗台 */
  q("fixture",WH,rect(.65,1.15,-ZI,-ZI+.42,.18,.72),rect(.68,1.12,-ZI,-ZI+.4,.6,.12));    /* 小洗手台 */
  mir.push(bx(.5,1.0,.012,{x:.9,y:1.55,z:-ZI+.008}));
  q("fixture",0xd9d9d6,bx(.05,.75,.9,{x:P2[0]-.03,y:1.3,z:.55}),bx(.04,.18,.75,{x:P2[0]-.08,y:1.6,z:.55}));   /* 折疊式尿布台（收起） */

  /* ---------- 女廁（官方照片：L 形洗手台在山牆側、坐式隔間在後方、隔間裡有嬰兒椅） ---------- */
  var WX=px(14896);
  q("inner",WH,rect(WX,XI,ZS-.048,ZS+.048,2.3),rect(P2[1],1.85,ZS-.048,ZS+.048,2.3),rect(P2[1],1.85,ZS+.048,ZI,H));
  q("inner",WH,rect(WX-.048,WX+.048,ZW+.1,-.35,2.3),bx(.04,2.0,.6,{x:WX+.25,y:1.05,z:-.05,ry:-1.1}));  /* 隔間側牆、門向內開著 */
  q("inner",STEEL,rect(WX-.053,WX+.053,ZW+.1,-.35,.1),rect(WX,XI,ZS-.053,ZS+.053,.1));
  toilet(XI-.02,-.3,-PI/2);
  q("fixture",WH,bx(.32,.5,.22,{x:3.4,y:.9,z:ZW+.21}),bx(.3,.2,.05,{x:3.4,y:.55,z:ZW+.3}));   /* 嬰兒椅 */
  mir.push(counterL(1,ZS+.05,WR[0]-.1));
  frostG.push(bx(1.1,.36,.012,{x:3.9,y:2.8,z:ZW+.105}));                                  /* 隔間裡的高窗 */

  /* ================= 外部：柵欄、花台、鋪面、平面牌（part: site） ================= */
  var pick=[];
  function fence(a,b){var dx=b[0]-a[0],dz=b[1]-a[1],L=Math.sqrt(dx*dx+dz*dz),n=Math.floor(L/.15),ry=Math.atan2(-dz,dx),j,t;
    q("site",BRICK,bx(L+.2,.3,.22,{x:(a[0]+b[0])/2,y:.15,z:(a[1]+b[1])/2,ry:ry}));
    for(j=0;j<=n;j++){t=j/n;pick.push(bx(.08,.62,.022,{x:a[0]+dx*t,y:.61,z:a[1]+dz*t,ry:ry}),tf(new T.ConeGeometry(.057,.1,4),{x:a[0]+dx*t,y:.97,z:a[1]+dz*t,ry:ry+PI/4,s:[1,1,.28]}));}
    [.5,.82].forEach(function(yy){pick.push(bx(L,.05,.022,{x:(a[0]+b[0])/2,y:yy,z:(a[1]+b[1])/2-.02,ry:ry}));});}
  fence([-5.45,-1.75],[-5.45,1.45]);fence([-5.45,1.45],[-XO-.05,1.45]);
  fence([5.45,-1.75],[5.45,1.2]);fence([5.45,1.2],[XO+.05,1.2]);
  q("site",0xf7f6f2,merge(pick));
  q("site",0x606264,slab([[-5.35,-1.7],[-XO,-1.7],[-XO,1.35],[-5.35,1.35]],.24),slab([[XO,-1.7],[5.35,-1.7],[5.35,1.1],[XO,1.1]],.24));   /* 花台裡的碎石 */
  q("site",0x3a3c3e,bx(.5,.01,.35,{x:-5.1,y:.245,z:.4}));                                 /* 花台裡的通風格柵 */
  q("site",PAVE,slab([[-XO-.3,ZO],[XO+.6,ZO],[XO+.6,ZO+.72],[-XO-.3,ZO+.72]],.03));       /* 入口前的磚鋪面 */
  q("site",0xdcdad4,slab([[-XO-.3,ZO+.72],[XO+.6,ZO+.72],[XO+.6,ZO+.8],[-XO-.3,ZO+.8]],.035));
  q("site",0x4c4e51,slab([[-XO-.3,ZO+.8],[XO+.6,ZO+.8],[XO+.6,ZO+1.05],[-XO-.3,ZO+1.05]],.02));   /* 鋪面外緣的碎石帶 */
  q("site",STEEL,cy(.03,.03,1.0,{x:5.15,y:.5,z:1.95},8));
  q("site",0xd6d8d8,bx(.6,.012,.45,{x:5.15,y:1.03,z:1.98,rx:.6}));                        /* 觸知平面牌（不放圖面與文字） */

  /* ---------- 合併輸出 ---------- */
  ORDER.forEach(function(key){var s=key.split("|");P(merge(BK[key]),+s[1],{part:s[0]});});
  P(merge(mir),MIRROR,{part:"fixture",mirror:.6});
  lit(P(merge(warmG),night?GLASS:0xd5ddd8,{op:.94,glow:WARM,part:"glass"}),0x3c403e);
  lit(P(merge(frostG),0xe7eef0,{op:.7,glow:0xf2e6c8,part:"glass"}),0x55595a);
}});
