/* 第 10 番　神宮前｜NIGO
   狀態：含內部（第二輪加細）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（三個入口那一側）朝 +z。
   整座連柵欄的外接圓半徑約 5.75 公尺，超出範圍圓，等比例縮小為 0.9 倍（SC）。

   依據：
   - Xian 的現場照片 8 張（左前、正面、右側山牆、男廁內部三張、洗手台、觸知平面牌）。
   - 現場的觸知平面牌：左男廁、中だれでもトイレ、右女廁，設備位置照它排。
   - 論文平面圖第 4 頁（Akdağ 2026）：牆與隔間的位置直接取它的座標，平面轉 90 度讓入口朝 +z。

   尺寸都是估的：
   - 平面圖沒有比例尺，以男廁門洞約 0.95 公尺換算（圖上 1114 單位），整座約 9.7 × 3.7 公尺（未縮小時）；
     換算後牆厚約 0.1 公尺，和照片相符。
   - 牆高（簷口）3.0 公尺、屋頂坡度 33 度、屋脊約 4.2 公尺、出簷 0.35 公尺：照片目測，門框高約 2.3 公尺當基準。
   - 三支煙囪的位置與大小、門窗寬度是照片目測。

   代表性特徵：雙斜瓦屋頂與屋脊上三支薄荷綠頂蓋的煙囪、薄荷綠的門框與六格夾網玻璃窗、
   簷下暖黃色燈帶、轉角雨鏈、白色尖頭柵欄與紅磚花台；室內是外露的白色鋼桁架、屋脊天窗、吊扇。

   可以掀開的部位：屋頂、煙囪、桁架的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   推估、沒有照片的部分：
   - 背面沒有照片。平面圖上女廁比另外兩間淺，這一版外殼照樣做成完整的長方體，女廁後面當成進不去的空間；
     背牆上的橫窗與百葉依男廁室內照片；屋脊天窗放在背坡（正面照片看不到玻璃，室內照片看得到亮帶）。
   - 門扇的開向依照片推估：男廁右側鉸鏈、女廁左側鉸鏈，都向內開；多功能廁所是拉門。
   - 夜晚沒有現場照片，亮法依傍晚照片：簷下燈帶發光、窗與天窗透出暖光、室內燈管亮。
   - だれでもトイレ與女廁沒有室內照片，設備依平面牌簡化擺放。
   - 不放男女標誌、牌面文字與監視器。植栽是靜止的示意。 */
ToiletKit.register(10,{name:"神宮前",by:"NIGO",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,D=PI/180,night=k.night,i,j,x,z;
  var SC=.9,S=.00085;                       /* 整體縮放；平面圖單位換算成公尺 */
  var H=3,PT=33*D,TN=Math.tan(PT),CS=Math.cos(PT),SN=Math.sin(PT);
  var ZO=1.843,ZI=1.748,XO=4.865,XI=4.769,ZW=-.91;   /* 外牆面、內牆面、山牆、女廁後牆 */
  var RID=H+ZO*TN,EV=.35,GV=.25;                     /* 屋脊下緣高、出簷、山牆出挑 */
  var TEAL=0x5fc3b2,ROOF=0x5b3632,GLASS=0xeeeac4,WARM=0xffd98a,LED=0xffbe55;
  var BASE=0xc9c7c0,BRICK=0xa35f4b,PAVE=0xb07a62,FLOOR=0xb8bab8,STONE=0xbcab92,MIRROR=0xbfcdd3,GREY=0x9aa0a4;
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
  /* 坡上一點的屋頂下緣高度 */
  function under(z){return H+(ZO-Math.abs(z))*TN;}
  function onSlope(len,w,th,zc,side,extra){var o=extra||{};return bx(w,th,len,{x:o.x||0,y:under(zc)+(o.dy||0),z:zc,rx:side*PT});}
  function roofy(m){m.userData.roof=true;m.name="roof";return m;}
  function noLines(m){if(m.children[0])m.remove(m.children[0]);return m;}
  function lit(m,c){if(!night){m.material.emissive=new T.Color(c||0x57544b);}return m;}

  /* 程序化貼圖：瓦片、白色長條磁磚、簷下燈帶的光暈 */
  function canvasTex(draw,rx,ry,w,h){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w||256;c.height=h||256;
    draw(c.getContext("2d"),c.width,c.height);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t;}
  var shingle=canvasTex(function(g){var r,c,o;g.fillStyle="#5f3b36";g.fillRect(0,0,256,256);
    for(r=0;r<4;r++){o=(r%2)*32;for(c=-1;c<5;c++){g.fillStyle="rgba("+(82+rnd()*26|0)+","+(48+rnd()*14|0)+","+(44+rnd()*12|0)+",.6)";g.fillRect(c*64+o+2,r*64+2,60,58);}
      g.fillStyle="rgba(40,20,16,.7)";g.fillRect(0,r*64+58,256,6);for(c=-1;c<5;c++)g.fillRect(c*64+o,r*64,2,60);}},10.24/1.2,2.62/.6);
  var tiles=canvasTex(function(g){var r,c,o;g.fillStyle="#fbfbf8";g.fillRect(0,0,256,256);g.fillStyle="rgba(140,150,150,.6)";
    for(r=0;r<16;r++){g.fillRect(0,r*16,256,1.5);o=(r%2)*32;for(c=0;c<5;c++)g.fillRect(c*64+o,r*16,1.5,16);}},.89/.8,2.15/.6);
  var glowTex=canvasTex(function(g,w,h){var gr=g.createLinearGradient(0,0,0,h);gr.addColorStop(0,"rgba(255,206,120,.95)");gr.addColorStop(.25,"rgba(255,214,140,.5)");gr.addColorStop(1,"rgba(255,224,170,0)");
    g.fillStyle=gr;g.fillRect(0,0,w,h);},1,1,8,64);
  function tex(m,t){if(t){m.material.map=t;m.material.needsUpdate=true;}return m;}

  /* ---------- 平面上的定位（平面圖座標換算） ---------- */
  var MD=[px(8225),px(9339)],PIER=[px(9339),px(11012)],MO=[px(11012),px(12964)],WD=[px(13638),px(14855)];
  var P1=[px(9675),px(9787)],P2=[px(13226),px(13339)];  /* 男｜多功能、多功能｜女 的隔間牆 */
  var ZS=pz(9064);                                      /* 男女廁入口內的屏風牆中心線 */
  var FJ=.15,DH=2.15,FH=2.3;                            /* 門框寬、門洞高、門框頂 */
  var WL=[-4.45,-3.3,1.05,2.2],WR=[3.35,4.2,1.05,2.2];  /* 左右兩扇窗 */

  var white=[],teal=[],dark=[],grey=[],stone=[],frostG=[],warmG=[];

  /* ================= 外殼 ================= */
  /* 正面：挖出門洞與窗洞；多功能廁所的門洞在磁磚牆右邊 */
  white.push(face([[-XO,0],[XO,0],[XO,H],[-XO,H]],[[MD[0],MD[1],0,DH],[MO[0],MO[1]-FJ,0,DH],[WD[0],WD[1],0,DH],[WL[0],WL[1],WL[2],WL[3]],[WR[0],WR[1],WR[2],WR[3]]],ZI,ZO-ZI));
  /* 背面：男廁上方的橫窗與百葉；女廁的後牆往前退 */
  var BW=[-2.9,-1.75,2.25,2.65],BL=[-3.5,-3.05,2.25,2.65];
  white.push(face([[-XO,0],[XO,0],[XO,H],[-XO,H]],[[BW[0],BW[1],BW[2],BW[3]],[BL[0],BL[1],BL[2],BL[3]]],-ZO,ZO-ZI));
  white.push(rect(P2[0],XO,ZW,ZW+.096,H));
  /* 兩端山牆 */
  white.push(gable(peak(-ZO,ZO),-XO,.096),gable(peak(-ZO,ZO),XI,.096));
  /* 室內隔間牆頂到屋頂 */
  white.push(gable(peak(-ZI,ZI),P1[0],P1[1]-P1[0]),gable(peak(-ZO,ZI),P2[0],P2[1]-P2[0]));

  /* 牆面分格縫（正面與山牆） */
  var seams=[],holesX=[[MD[0]-FJ,MD[1]+FJ],[PIER[0],MO[1]],[WD[0]-FJ,WD[1]+FJ],[WL[0]-.08,WL[1]+.08],[WR[0]-.08,WR[1]+.08]];
  for(x=-4.4;x<4.8;x+=.91){var hit=holesX.some(function(h){return x>h[0]-.02&&x<h[1]+.02;});
    if(!hit)seams.push(bx(.012,H-.36,.01,{x:x,y:.32+(H-.36)/2,z:ZO+.004}));
    else if(!(x>PIER[0]&&x<MO[1]))seams.push(bx(.012,H-FH-.08,.01,{x:x,y:FH+.04+(H-FH-.08)/2,z:ZO+.004}));}
  [-1,1].forEach(function(sx){for(z=-1.37;z<1.8;z+=.91){var hh=under(z)-.36;seams.push(bx(.01,hh,.012,{x:sx*(XO+.004),y:.32+hh/2,z:z}));}});
  P(merge(seams),0xdedad1);

  /* 混凝土踢腳：正面避開門框 */
  [[-XO,MD[0]-FJ],[MD[1]+FJ,PIER[0]+.38],[MO[1],WD[0]-FJ],[WD[1]+FJ,XO]].forEach(function(s){grey.push(rect(s[0],s[1],ZO,ZO+.014,.32));});
  grey.push(rect(-XO-.014,-XO,-ZO,ZO+.014,.32),rect(XO,XO+.014,-ZO,ZO+.014,.32),rect(-XO,XO,-ZO-.014,-ZO,.32));
  P(merge(grey),BASE);grey=[];

  /* ---------- 門框（薄荷綠，凸出牆面並包進門洞） ---------- */
  function portal(x0,x1,top){var d=.24,zc=ZO-d/2+.05;
    teal.push(bx(FJ,top,d,{x:x0-FJ/2,y:top/2,z:zc}),bx(FJ,top,d,{x:x1+FJ/2,y:top/2,z:zc}),bx(x1-x0+2*FJ,FH-DH+.0,d,{x:(x0+x1)/2,y:(DH+FH)/2,z:zc}));}
  portal(MD[0],MD[1],FH);portal(WD[0],WD[1],FH);
  /* 多功能：一個大框包住左邊的白磁磚牆與右邊的門洞 */
  var MF0=P1[0],MF1=MO[1];
  teal.push(bx(FJ,FH,.24,{x:MF0+FJ/2,y:FH/2,z:ZO-.07}),bx(FJ,FH,.24,{x:MF1-FJ/2,y:FH/2,z:ZO-.07}),bx(MF1-MF0,FH-DH,.24,{x:(MF0+MF1)/2,y:(DH+FH)/2,z:ZO-.07}));
  tex(P(bx(MO[0]-MF0-FJ,DH,.03,{x:(MF0+FJ+MO[0])/2,y:DH/2,z:ZO-.02}),0xffffff),tiles);
  grey.push(bx(.12,.12,.012,{x:(MF0+FJ+MO[0])/2,y:1.05,z:ZO+.0}));   /* 磁磚牆上的小方盒 */

  /* ---------- 窗：六格，夾網霧面玻璃 ---------- */
  function win(w,cols){var x0=w[0],x1=w[1],y0=w[2],y1=w[3],zc=ZO-.03,f=.07,m=.035,c;
    teal.push(bx(x1-x0+2*f,f,.16,{x:(x0+x1)/2,y:y0-f/2,z:zc}),bx(x1-x0+2*f,f,.16,{x:(x0+x1)/2,y:y1+f/2,z:zc}),
      bx(f,y1-y0,.16,{x:x0-f/2,y:(y0+y1)/2,z:zc}),bx(f,y1-y0,.16,{x:x1+f/2,y:(y0+y1)/2,z:zc}));
    for(c=1;c<cols;c++)teal.push(bx(m,y1-y0,.05,{x:x0+(x1-x0)*c/cols,y:(y0+y1)/2,z:ZO-.05}));
    for(c=1;c<3;c++)teal.push(bx(x1-x0,m,.05,{x:(x0+x1)/2,y:y0+(y1-y0)*c/3,z:ZO-.05}));
    warmG.push(bx(x1-x0,y1-y0,.012,{x:(x0+x1)/2,y:(y0+y1)/2,z:ZO-.07}));}
  win(WL,2);win(WR,2);
  frostG.push(bx(BW[1]-BW[0],BW[3]-BW[2],.012,{x:(BW[0]+BW[1])/2,y:(BW[2]+BW[3])/2,z:-ZO+.05}));
  for(i=0;i<6;i++)grey.push(bx(BL[1]-BL[0],.025,.06,{x:(BL[0]+BL[1])/2,y:BL[2]+.04+i*.065,z:-ZO+.05,rx:-.5}));

  /* ---------- 門扇 ---------- */
  function leaf(hx,hz,ang,w,parts){parts.forEach(function(p){p[0].push(tf(p[1],{x:hx,z:hz,ry:ang}));});}
  /* 男廁：右側鉸鏈、向內開到貼著右牆，上段三格霧玻璃、下段直格柵 */
  var ml=[],mg=[],a=PI-86*D,LW=MD[1]-MD[0]-.04;
  ml.push(bx(.06,DH-.02,.04,{x:.03,y:DH/2}),bx(.06,DH-.02,.04,{x:LW-.03,y:DH/2}),bx(LW,.06,.04,{x:LW/2,y:DH-.04}),bx(LW,.08,.04,{x:LW/2,y:1.1}),bx(LW,.06,.04,{x:LW/2,y:.05}));
  for(i=1;i<3;i++)ml.push(bx(LW-.12,.03,.03,{x:LW/2,y:1.14+i*(DH-1.2)/3}));
  for(i=1;i<6;i++)ml.push(bx(.035,1.02,.03,{x:.06+i*(LW-.12)/6,y:.57}));
  mg.push(bx(LW-.12,DH-1.2,.012,{x:LW/2,y:1.14+(DH-1.2)/2}));
  leaf(MD[1]-.02,ZI-.02,a,LW,ml.map(function(g){return [teal,g];}).concat(mg.map(function(g){return [frostG,g];})));
  /* 女廁：左側鉸鏈、向內開，整片薄荷綠 */
  var b=84*D,WLW=WD[1]-WD[0]-.04;
  leaf(WD[0]+.02,ZI-.02,b,WLW,[[teal,bx(WLW,DH-.03,.04,{x:WLW/2,y:DH/2})]]);
  /* 多功能：白色拉門，半開 */
  white.push(bx(.8,DH-.05,.04,{x:MO[0]-.05,y:DH/2,z:ZI-.12}));
  grey.push(bx(.03,.3,.03,{x:MO[0]+.3,y:1.05,z:ZI-.09}));

  /* ================= 屋頂（可掀） ================= */
  var RL=(ZO+EV)/CS,RW=2*(XO+GV),RT=.12;
  [-1,1].forEach(function(sd){var zc=sd*(ZO+EV)/2,m=P(bx(RW,RT,RL,{y:under(zc)+RT/2/CS,z:zc,rx:sd*PT}),shingle?0xffffff:ROOF);roofy(tex(m,shingle));});
  roofy(P(merge([bx(RW,.07,.22,{y:RID+RT/CS+.02})]),0x4a2b28));
  /* 山牆封簷板、前後簷溝、簷底 */
  var fas=[];[-1,1].forEach(function(sx){[-1,1].forEach(function(sd){var zc=sd*(ZO+EV)/2;fas.push(bx(.06,.22,RL,{x:sx*(XO+GV),y:under(zc)+.02,z:zc,rx:sd*PT}));});});
  roofy(P(merge(fas),0x4a4749));
  roofy(P(merge([bx(2*XO+.3,.15,.14,{y:H-EV*TN-.04,z:ZO+EV-.05}),bx(2*XO+.3,.15,.14,{y:H-EV*TN-.04,z:-ZO-EV+.05})]),0xb3aea6));
  roofy(P(merge([bx(2*XO,.03,EV,{y:H-.1,z:ZO+EV/2}),bx(2*XO,.03,EV,{y:H-.1,z:-ZO-EV/2})]),0xe6e2da));
  /* 三支煙囪：白色筒身、薄荷綠頂蓋 */
  var ch=[],cc=[];[-2.95,.15,3.25].forEach(function(cx){ch.push(bx(.52,.7,.52,{x:cx,y:RID+.3}));cc.push(bx(.68,.08,.68,{x:cx,y:RID+.69}),bx(.56,.05,.56,{x:cx,y:RID+.755}));});
  roofy(P(merge(ch),WH));roofy(P(merge(cc),TEAL));
  /* 背坡近屋脊的天窗帶 */
  var sky=[],SKY=[[-4.5,-3.35],[-2.55,-1.7],[-1.0,-.25],[.55,1.45],[2.05,2.9],[3.6,4.5]];SKY.forEach(function(s){sky.push(bx(s[1]-s[0],.03,.5,{x:(s[0]+s[1])/2,y:under(-.24)+RT/CS+.02,z:-.24,rx:-PT}));});
  roofy(P(merge(sky),0x8da3aa,{op:.8,glow:WARM}));

  /* 簷下燈帶：燈條本身與打在牆上的光暈 */
  P(bx(2*XO-.1,.03,.05,{y:H-.13,z:ZO+.04}),LED,{glow:true});
  var halo=P(tf(new T.PlaneGeometry(2*XO-.08,.62),{y:H-.43,z:ZO+.006}),0xffe0a8,{op:night?.999:.7,glow:0xffb244});noLines(tex(halo,glowTex));

  /* 雨鏈：兩端各一條，地上有圓形集水盤 */
  var links=[];[-4.45,4.45].forEach(function(cx){for(i=0;i<34;i++)links.push(tf(new T.TorusGeometry(.026,.007,4,8),{x:cx,y:.1+i*.078,z:ZO+EV-.06,ry:i%2?PI/2:0}));
    grey.push(cy(.13,.13,.015,{x:cx,y:.008,z:ZO+EV-.06},20));});
  P(merge(links),0xb9bcbe);

  /* ================= 室內 ================= */
  /* 地坪 */
  P(merge([rect(-XI,P2[1],-ZI,ZI,.02),rect(P2[1],XI,ZW+.1,ZI,.02),rect(MO[0],MO[1],ZI,ZO,.02)]),FLOOR);
  /* 天花內襯（白色斜面）、鋼桁架、燈管 */
  var lin=[],truss=[],tube=[],light=[];
  [-1,1].forEach(function(sd){lin.push(bx(2*XI,.02,ZI/CS,{y:under(sd*ZI/2)-.012,z:sd*ZI/2,rx:sd*PT}));});
  roofy(P(merge(lin),WH));
  var skyIn=[];SKY.forEach(function(s){skyIn.push(bx(s[1]-s[0],.01,.44,{x:(s[0]+s[1])/2,y:under(-.24)-.03,z:-.24,rx:-PT}));});
  var si=roofy(P(merge(skyIn),0xf2f4f2,{glow:0xe8e2cc}));lit(si,0xbfc6c8);
  var rooms=[[-XI,P1[0]],[P1[1],P2[0]],[P2[1],XI]];
  rooms.forEach(function(r){var L=r[1]-r[0],n=Math.max(2,Math.round(L/1.15)),xs=[],q;
    for(q=0;q<=n;q++)xs.push(r[0]+.06+(L-.12)*q/n);
    xs.forEach(function(rx,q){[-1,1].forEach(function(sd){truss.push(bx(.07,.15,ZI/CS,{x:rx,y:under(sd*ZI/2)-.1,z:sd*ZI/2,rx:sd*PT}));
      tube.push(rod([rx,RID-.72,0],[rx,under(1.25)-.17,sd*1.25],.022));
      if(q<n&&q%2===0)light.push(bx(.05,.04,1.3,{x:rx+.22,y:under(sd*.95)-.05,z:sd*.95,rx:sd*PT}));});});
    truss.push(bx(L-.06,.08,.08,{x:(r[0]+r[1])/2,y:RID-.12}),bx(L-.06,.07,.07,{x:(r[0]+r[1])/2,y:RID-.72}));
    for(q=0;q<xs.length-1;q++){var xm=(xs[q]+xs[q+1])/2;tube.push(rod([xs[q],RID-.7,0],[xm,RID-.14,0],.022),rod([xm,RID-.14,0],[xs[q+1],RID-.7,0],.022));}});
  roofy(P(merge(truss),WH));roofy(P(merge(tube),WH));roofy(P(merge(light),0xf6f7ff,{glow:true}));

  /* 吊扇（男廁） */
  var fan=[cy(.012,.012,.55,{x:-2.55,y:RID-1.0,z:-.55},6),cy(.1,.12,.12,{x:-2.55,y:RID-1.33,z:-.55},14),cy(.11,.11,.05,{x:-2.55,y:RID-1.42,z:-.55},14)];
  for(i=0;i<3;i++)fan.push(bx(.6,.012,.11,{x:-2.55+Math.cos(i*2*PI/3+.4)*.38,y:RID-1.36,z:-.55-Math.sin(i*2*PI/3+.4)*.38,ry:i*2*PI/3+.4}));
  P(merge(fan),0xeeeeea);

  /* ---------- 男廁 ---------- */
  var MB=[px(6992),px(7105)];                                       /* 隔間側牆 */
  white.push(rect(MB[0],MB[1],pz(7642),pz(9121),2.3),rect(MB[0],MB[1],-ZI,pz(6762),2.3));   /* 坐式隔間的側牆（門洞在中間） */
  white.push(rect(-XI,MB[1],ZS-.048,ZS+.048,1.25));                 /* 洗手台後的矮牆，上面一片霧玻璃 */
  frostG.push(bx(MB[1]+XI,.95,.02,{x:(-XI+MB[1])/2,y:1.75,z:ZS}));
  white.push(rect(px(8131),PIER[0],ZS-.048,ZS+.048,2.3));          /* 入口內的屏風牆 */
  white.push(rect(PIER[0],P1[0],ZS+.048,ZI,H),rect(PIER[0],MO[0],pz(9121),ZI,H));   /* 入口右邊的管道間與磁磚牆背後的小室 */
  white.push(bx(.04,2.0,pz(7642)-pz(6762),{x:(MB[0]+MB[1])/2+.06,y:1.05,z:(pz(6762)+pz(7642))/2}));   /* 隔間門 */
  function toilet(x,z,ry,s){s=s||1;var c=Math.cos(ry),sn=Math.sin(ry);
    white.push(cy(.19*s,.14*s,.36*s,{x:x+sn*.16*s,y:.18*s,z:z+c*.16*s,ry:ry,s:[1,1,1.4]},14),cy(.2*s,.2*s,.04*s,{x:x+sn*.16*s,y:.4*s,z:z+c*.16*s,ry:ry,s:[1,1,1.4]},14),
      bx(.38*s,.12*s,.16*s,{x:x-sn*.1*s,y:.45*s,z:z-c*.1*s,ry:ry}));}
  toilet(-XI+.12,-1.15,PI/2);
  /* 洗手台：L 形人造石檯面（沿山牆一段、沿窗下一段）、方形水槽、鏡子 */
  stone.push(rect(-XI,-XI+.6,ZS+.05,ZI,.06,.78),rect(-XI+.6,-2.9,ZI-.36,ZI,.06,.78),rect(-XI,-XI+.6,ZS+.05,ZI,.2,.84),rect(-XI+.6,-2.9,ZI-.36,ZI-.33,.2,.84));
  white.push(bx(.4,.03,.34,{x:-XI+.28,y:.845,z:1.05}));
  grey.push(cy(.012,.012,.18,{x:-XI+.06,y:.92,z:1.05},6),cy(.025,.03,.14,{x:-XI+.06,y:.9,z:.85},8),cy(.02,.02,.5,{x:-XI+.3,y:.5,z:1.05},6));
  var mir=[bx(.012,.95,1.15,{x:-XI+.01,y:1.55,z:1.1})];
  /* 小便斗：靠隔間牆兩座、中間一片隔板、上方人造石平台、一座有扶手 */
  stone.push(rect(P1[0]-.22,P1[0],-ZI,ZS-.05,.04,1.15));
  white.push(rect(P1[0]-.2,P1[0],-ZI,ZS-.05,1.15));
  [-1.35,-.55].forEach(function(uz,n){var ux=P1[0]-.36;white.push(cy(.17,.12,.62,{x:ux,y:.68,z:uz,s:[1.1,1,.95]},12));
    if(n){white.push(rod([ux-.16,.95,uz-.3],[ux-.16,.95,uz+.3],.017),rod([ux-.16,.95,uz-.3],[P1[0]-.22,.95,uz-.3],.017),rod([ux-.16,.95,uz+.3],[P1[0]-.22,.95,uz+.3],.017),
      rod([ux-.16,.95,uz-.3],[ux-.16,.35,uz-.3],.017),rod([ux-.16,.95,uz+.3],[ux-.16,.35,uz+.3],.017));}});
  white.push(bx(.42,1.15,.03,{x:P1[0]-.42,y:.95,z:-.95}));
  dark.push(rect(P1[0]-.75,P1[0]-.2,-ZI,ZS-.05,.012,.02));          /* 小便斗下的深色地墊 */

  /* ---------- だれでもトイレ ---------- */
  toilet(P1[1]+.12,-1.05,PI/2);
  white.push(rod([P1[1]+.08,.75,-.55],[P1[1]+.7,.75,-.55],.018),rod([P1[1]+.7,.75,-.55],[P1[1]+.7,.75,-.25],.018),rod([P1[1]+.05,.7,-1.55],[P1[1]+.05,1.4,-1.55],.018));
  stone.push(rect(P2[0]-1.0,P2[0],-ZI,-ZI+.5,.05,.75));white.push(bx(.42,.03,.32,{x:P2[0]-.5,y:.805,z:-ZI+.25}));
  mir.push(bx(.8,.8,.012,{x:P2[0]-.5,y:1.45,z:-ZI+.01}));
  white.push(rect(.0,.45,-ZI,-ZI+.35,.7),bx(.08,.9,1.0,{x:P2[0]-.05,y:1.25,z:.15}));   /* 造口沖洗台、折疊式尿布台 */

  /* ---------- 女廁 ---------- */
  var WX=px(14896);
  white.push(rect(WX,XI,ZS-.048,ZS+.048,2.3),rect(P2[1],px(13902),ZS-.048,ZS+.048,2.3),rect(P2[1],px(13526),ZS+.048,ZI,H));
  white.push(rect(WX-.04,WX+.04,ZW+.1,-.05,2.3),bx(.04,2.0,.45,{x:WX,y:1.05,z:.17}));   /* 坐式隔間的側牆與門 */
  toilet(XI-.12,ZW+.62,-PI/2);
  stone.push(rect(XI-.55,XI,ZS+.05,ZI,.06,.78),rect(WR[0]-.2,XI-.55,ZI-.34,ZI,.06,.78));
  white.push(bx(.36,.03,.34,{x:XI-.28,y:.845,z:1.1}));
  mir.push(bx(.012,.9,1.0,{x:XI-.01,y:1.55,z:1.1}));
  white.push(bx(.4,.5,.25,{x:2.3,y:.95,z:ZW+.23}),bx(.6,.04,.4,{x:P2[1]+.45,y:.02,z:-.25}));   /* 嬰兒椅、更衣踏板 */

  /* ================= 外部：柵欄、花台、鋪面、平面牌 ================= */
  var pick=[],rail=[],curb=[];
  function fence(a,b){var dx=b[0]-a[0],dz=b[1]-a[1],L=Math.sqrt(dx*dx+dz*dz),n=Math.floor(L/.15),ry=Math.atan2(-dz,dx),q,t;
    curb.push(bx(L+.2,.22,.2,{x:(a[0]+b[0])/2,y:.11,z:(a[1]+b[1])/2,ry:ry}));
    for(q=0;q<=n;q++){t=q/n;pick.push(bx(.075,.6,.022,{x:a[0]+dx*t,y:.52,z:a[1]+dz*t,ry:ry}),tf(new T.ConeGeometry(.053,.09,4),{x:a[0]+dx*t,y:.865,z:a[1]+dz*t,ry:ry+PI/4,s:[1,1,.3]}));}
    [.4,.72].forEach(function(ry2){rail.push(bx(L,.05,.022,{x:(a[0]+b[0])/2,y:ry2,z:(a[1]+b[1])/2-Math.cos(ry)*.0,ry:ry}));});}
  fence([-5.45,-1.75],[-5.45,1.45]);fence([-5.45,1.45],[-XO-.05,1.45]);
  fence([5.45,-1.75],[5.45,1.2]);fence([5.45,1.2],[XO+.05,1.2]);
  P(merge(curb),BRICK);P(merge(pick.concat(rail)),0xf7f6f2);
  P(merge([slab([[-5.4,-1.7],[-XO,-1.7],[-XO,1.4],[-5.4,1.4]],.18),slab([[XO,-1.7],[5.4,-1.7],[5.4,1.15],[XO,1.15]],.18)]),0x4f4a42);
  var leaf3=[[],[]];function shrub(x,z,h){var n=6+Math.floor(rnd()*4),q,r;for(q=0;q<n;q++){r=.09+rnd()*.1;
    leaf3[Math.floor(rnd()*2)].push(tf(new T.IcosahedronGeometry(r,0),{x:x+(rnd()-.5)*.35,y:.2+rnd()*h,z:z+(rnd()-.5)*.35,ry:rnd()*6,rx:rnd()*3}));}}
  [[-5.15,-1.2,.5],[-5.15,-.2,.8],[-5.15,.8,.6],[5.15,-1.3,.7],[5.15,-.3,.5],[5.15,.6,.6]].forEach(function(p){shrub(p[0],p[1],p[2]);});
  P(merge(leaf3[0]),0x5f8a3c);P(merge(leaf3[1]),0x3f6b33);
  /* 前方的紅磚鋪面帶 */
  P(slab([[-XO-.4,ZO],[XO+.4,ZO],[XO+.4,ZO+.62],[-XO-.4,ZO+.62]],.02),PAVE);
  /* 女廁端的觸知平面牌（不放圖面與文字） */
  grey.push(cy(.025,.025,.95,{x:4.98,y:.475,z:1.75},8));
  P(bx(.55,.012,.45,{x:4.98,y:.98,z:1.78,rx:.6}),0xd6d8d8);

  /* ---------- 合併輸出 ---------- */
  P(merge(white),WH);P(merge(teal),TEAL);P(merge(stone),STONE);P(merge(grey),GREY);P(merge(dark),0x2f2f30);P(merge(mir),MIRROR);
  lit(P(merge(warmG),GLASS,{op:.94,glow:WARM}),0x6a6650);
  lit(P(merge(frostG),0xe7eef0,{op:.7,glow:0xf2e6c8}),0x55595a);
}});
