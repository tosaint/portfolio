/* 第 14 番　惠比壽公園｜片山正通／Wonderwall
   狀態：含內部（第二輪）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z（現場觸知平面牌「現在位置」那一側）。
   實際外接圓半徑約 7.0 公尺，超出範圍圓，整座等比例縮小為 0.72 倍（scale）。

   依據：
   - 牆的平面：Xian 整理的論文平面圖第 17 頁（Akdağ 2026），直接取它的外框座標。
   - 方位與各室配置：現場觸知平面牌（男子 WC、女子 WC、だれでもWC、管道間、各設備的位置與「現在位置」）。
   - 屋頂：官方空拍（一室一片白色平屋頂，牆頭高出屋頂一截，入口通道沒有屋頂）。
   - 夜景：Xian 的現場照片 20 張與官方夜景照（通道內側整面牆被牆腳的燈洗亮、牆端有垂直光縫）。
   - 室內：官方室內照（女廁兩間、女廁洗手台、男廁、だれでもWC 的拉門與天井）與 Xian 的男廁照片。

   尺寸都是估的：
   - 平面圖沒有比例尺。以牆厚 0.24 公尺換算（圖上牆厚約 10.6 單位），隔間門寬約 0.65 公尺、三室屋頂合計約 48 平方公尺，都在合理範圍。
   - 牆高 3.3 公尺；正面那片長牆 3.6、入口旁那片窄牆（正面看像一根高柱）3.9。依照片目測，可再修正。
   - 屋頂頂面 3.0、天花 2.7 公尺。
   - 各隔間的門、男廁隔間的隔板、だれでもWC 的拉門位置，依平面牌推估；設備是簡化形體。
   - だれでもWC 拉門外是露天的小天井（Xian 確認）。

   零件類別：外牆、光縫、洗牆光 wall；屋頂連天花、天花間接照明 roof；室內地板 floor；隔板、門 inner；衛生設備 fixture；地上的光暈 site。

   沒有做：男女標誌與牌面（規格：不放標誌）、點字、按鈕、紙巾架等小配件、周邊植栽。 */
ToiletKit.register(14,{name:"惠比壽公園",by:"片山正通／Wonderwall",level:"含內部",scale:.72,build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,night=k.night,PI=Math.PI;
  var SC=.72,F=.864;                         /* SC：實際公尺換畫面；F：平面座標換畫面（= 1.2 × SC） */
  var U=.2/10.6,PHI=40*PI/180,CX=2.563,CZ=8.879;   /* 圖面單位換平面座標、旋轉角、外接圓圓心 */
  var H=3.3,ROOF=3.0,RT=.3;                  /* 牆高、屋頂頂面、屋頂厚（實際公尺） */
  var CONC=0xd2cec5,FLOOR=0xb3b0a9,STEEL=0xb9bcbd,DOOR=0x9a9d9e,MIR=0xc9d4d8,SLIT_DAY=0x3a3835,WARM=0xffc46b,COVE=0xfff0cf;

  /* 平面圖第 17 頁的牆外框（圖面座標，一圈封閉） */
  var P=[[114.5,318],[107.4,319],[107.7,321.8],[109.1,321.6],[109.4,323.9],[101.2,325],[99.5,313.7],[206.8,295.8],[207.2,297.9],[204.4,298.4],[205.5,301.5],[217.6,298.9],[109.8,186],[118,178.4],[142.6,205],[140.9,206.5],[139.1,204.9],[137.5,206.5],[142.6,212],[279.9,63.6],[287.7,70.8],[279.4,80.1],[277.7,78.6],[279.4,76.7],[277.6,75.2],[269.6,83.2],[549.8,84.1],[549.7,86.5],[547.3,86.5],[547.2,89.3],[555.1,89.4],[555.6,65.3],[566.8,65.6],[570.2,248.1],[568,248.1],[568.1,245.8],[564.8,245.8],[564.7,254.5],[713.6,231.9],[714.8,242.6],[528.5,270.8],[526.8,259.9],[554.1,255.8],[557.3,100],[460.9,98.2],[460.2,106],[463,105.9],[463.3,103.5],[465.6,103.8],[464.3,117.5],[453.3,117],[454.7,97.8],[376.6,96.2],[375.4,155.2],[451,156.8],[451.8,146],[462,146.7],[460.5,175.8],[449.5,175.2],[450.4,164.6],[386.3,163.3],[385.1,249.5],[443.9,250.4],[444.9,250.4],[448,204.6],[458.3,204.8],[452.5,291.9],[459.6,295.6],[460.7,293.4],[458.6,292],[460,290],[560.5,356.9],[656.8,315.3],[661.3,325.9],[389.2,441.5],[385,431.3],[410.6,420.4],[407.7,416.4],[417.3,409.5],[421.7,415.6],[547.9,362.4],[393.7,269],[359.6,325.5],[387.4,368],[379.3,374.3],[346.4,324.7],[341.8,333.1],[344.3,335.3],[345.7,333],[347.3,334.3],[287.3,434],[292.8,440.4],[294.3,438.2],[292.9,436.3],[294.4,434.4],[406.2,570.1],[397.8,577.4],[241.7,397.8],[249.9,390.8],[279.6,425.1],[373.6,253.7],[350,96.3],[266.2,93.7],[153.2,216.8],[217.6,275.3],[235.3,236.5],[245.5,241.1],[222.9,290.3],[234,302.5],[240.5,301.1],[239.8,297.9],[238,297.7],[237.5,296],[246.4,294.6],[247.9,306.4],[131.7,325],[136.4,333.3],[139,331.8],[137.9,329.4],[139.9,328.5],[250.9,518.4],[241.4,523.3]];
  /* 牆端之間的細縫（平面圖上的小鉤子）＝垂直光縫 */
  var SLITS=[[108.2,321.6],[206,298.4],[140.5,207],[278.5,77.6],[549.8,87.2],[567.2,248.5],[462.6,103.5],[458.3,292.6],[344.8,333.9],[292.3,436.7],[239.4,298.3],[138.3,330.8]];

  /* ---------- 座標 ---------- */
  function m0(p){var x=p[0]*U,z=p[1]*U,c=Math.cos(PHI),s=Math.sin(PHI);return [x*c-z*s-CX,x*s+z*c-CZ];}   /* 圖面 → 平面座標 */
  var Q=P.map(m0);
  function W(p){return [p[0]*F,p[1]*F];}                                  /* 平面座標 → 畫面 */

  /* ---------- 小工具 ---------- */
  function shape(pts){var sh=new T.Shape(),i,q;for(i=0;i<pts.length;i++){q=W(pts[i]);if(i)sh.lineTo(q[0],-q[1]);else sh.moveTo(q[0],-q[1]);}return sh;}
  function slab(pts,y0,h,raw){var g=new T.ExtrudeGeometry(shape(raw?pts:pts),{depth:h*SC,bevelEnabled:false});g.rotateX(-PI/2);g.translate(0,y0*SC,0);return g;}
  function merge(list){var n=0,i,p,off=0,a,hasUV=true;for(i=0;i<list.length;i++){if(list[i].index)list[i]=list[i].toNonIndexed();n+=list[i].attributes.position.array.length;if(!list[i].attributes.uv)hasUV=false;}
    a=new Float32Array(n);for(i=0;i<list.length;i++){p=list[i].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));
    if(hasUV){var b=new Float32Array(n/3*2);off=0;for(i=0;i<list.length;i++){p=list[i].attributes.uv.array;b.set(p,off);off+=p.length;}g.setAttribute("uv",new T.BufferAttribute(b,2));}
    g.computeVertexNormals();return g;}
  /* 一件設備的零件：在本地座標（實際公尺，正面朝 +z）建好，再轉到平面上的 p 點、面向 n */
  function piece(w,h,d,x,y,z){var g=new T.BoxGeometry(w,h,d);g.translate(x,y,z);return g;}
  function place(list,p,n,off){var th=Math.atan2(n[0],n[1]),q=W(p);
    return list.map(function(g){g.translate(0,0,off||0);g.rotateY(th);g.scale(SC,SC,SC);g.translate(q[0],0,q[1]);return g;});}
  function along(a,b,t){return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];}
  function nrm(a,b,side){var dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);return side>0?[dz/L,-dx/L]:[-dz/L,dx/L];}
  function inside(pt,poly){var c=false,i,j;for(i=0,j=poly.length-1;i<poly.length;j=i++){var a=poly[i],b=poly[j];
    if(((a[1]>pt[1])!==(b[1]>pt[1]))&&(pt[0]<(b[0]-a[0])*(pt[1]-a[1])/(b[1]-a[1])+a[0]))c=!c;}return c;}

  /* ---------- 杉板模清水混凝土貼圖（一張代表 1.2 × 1.2 公尺） ---------- */
  var seed=14;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
  function canvas(w,h,draw){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"));return new T.CanvasTexture(c);}
  var tex=canvas(256,256,function(g){var i,j,y,x,bh=32;g.fillStyle="#f3f1ec";g.fillRect(0,0,256,256);
    for(i=0;i<8;i++){y=i*bh;g.fillStyle="rgba(90,84,74,"+(.03+rnd()*.07)+")";g.fillRect(0,y,256,bh);
      for(j=0;j<5;j++){var y0=y+4+rnd()*(bh-8),a=1.5+rnd()*3,f=.02+rnd()*.05,ph=rnd()*6;
        g.strokeStyle="rgba(70,64,56,"+(.18+rnd()*.2)+")";g.lineWidth=.8;g.beginPath();
        for(x=0;x<=256;x+=8){var yy=y0+Math.sin(x*f+ph)*a;if(x)g.lineTo(x,yy);else g.moveTo(x,yy);}g.stroke();}
      if(rnd()<.6){g.strokeStyle="rgba(70,64,56,.25)";g.beginPath();g.ellipse(rnd()*256,y+bh/2,10+rnd()*14,4+rnd()*4,0,0,7);g.stroke();}
      g.fillStyle="rgba(60,56,50,.45)";g.fillRect(0,y,256,1.2);}
    g.fillStyle="rgba(40,38,34,.75)";for(i=0;i<2;i++)for(j=0;j<2;j++){g.beginPath();g.arc(64+i*128,48+j*128,3.2,0,7);g.fill();}});
  if(tex){tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(1/(1.2*SC),1/(1.2*SC));}
  function skin(m){if(tex){m.material.map=tex;m.material.needsUpdate=true;}return m;}
  /* 夜晚洗牆光：靠光縫的一端與牆腳最亮 */
  var washTex=night?canvas(128,128,function(g){var x,y,im=g.createImageData(128,128),d=im.data;
    for(y=0;y<128;y++)for(x=0;x<128;x++){var u=x/127,v=1-y/127,a=Math.pow(1-u,1.4)*(.3+.7*Math.pow(1-v,1.3)),o=(y*128+x)*4;d[o]=255;d[o+1]=200;d[o+2]=120;d[o+3]=Math.round(a*235);}g.putImageData(im,0,0);}):null;
  var poolTex=night?canvas(64,64,function(g){var gr=g.createRadialGradient(32,32,0,32,32,32);gr.addColorStop(0,"rgba(255,205,130,.85)");gr.addColorStop(1,"rgba(255,205,130,0)");g.fillStyle=gr;g.fillRect(0,0,64,64);}):null;
  function alphaTex(m,t){if(t){m.material.map=t;m.material.transparent=true;m.material.depthWrite=false;m.material.needsUpdate=true;}m.children.forEach(function(c){c.visible=false;});return m;}

  /* ---------- 牆 ---------- */
  k.tag(skin(add(slab(P.map(m0),0,H),CONC,0,0,0)),"wall");
  k.tag(skin(add(slab(P.slice(71,81).map(m0),H,.3),CONC,0,0,0)),"wall");   /* 正面長牆加高到 3.6 */
  k.tag(skin(add(slab(P.slice(94,99).map(m0),H,.6),CONC,0,0,0)),"wall");   /* 入口旁的窄牆加高到 3.9 */

  /* ---------- 三個房間：地板、屋頂連天花、天花間接照明 ---------- */
  var ROOMS=[
    [[-3.1,-4.1],[.6,-4.5],[1.45,-3.2],[0,-.75],[-3.75,.65],[-3.75,-.2],[-2.75,-1.5],[-3.05,-1.95]],   /* 男廁 */
    [[1.45,-3.2],[4.75,-1.1],[2.55,1.6],[.55,.95],[0,-.7]],                                             /* 女廁 */
    [[-.05,-.5],[1.05,3.05],[-1.55,2.2],[-1.45,1.15],[-1.4,.1]]];                                        /* だれでもWC */
  var floors=[],roofs=[],cove=[];
  ROOMS.forEach(function(r){var cx=0,cz=0;r.forEach(function(p){cx+=p[0]/r.length;cz+=p[1]/r.length;});
    floors.push(slab(r,0,.03));roofs.push(slab(r,ROOF-RT,RT));
    r.forEach(function(a,i){var b=r[(i+1)%r.length],L=Math.hypot(b[0]-a[0],b[1]-a[1]),n=nrm(a,b,1);
      if(n[0]*(cx-a[0])+n[1]*(cz-a[1])<0)n=[-n[0],-n[1]];
      var mid=[(a[0]+b[0])/2+n[0]*.17,(a[1]+b[1])/2+n[1]*.17],g=new T.BoxGeometry(L*1.2*.8,.05,.06);
      g.rotateY(-Math.atan2(b[1]-a[1],b[0]-a[0]));g.scale(SC,SC,SC);g.translate(mid[0]*F,(ROOF-RT-.06)*SC,mid[1]*F);cove.push(g);});});
  k.tag(add(merge(floors),FLOOR,0,0,0),"floor");
  k.tag(add(merge(roofs),WH,0,0,0),"roof");
  k.tag(add(merge(cove),night?WARM:COVE,0,0,0,{glow:true}),"roof");

  /* ---------- 衛生設備（本地座標，實際公尺） ---------- */
  var white=[],steel=[],mirror=[],doors=[];
  function toilet(p,n,bars){white.push.apply(white,place([piece(.38,.36,.52,0,.18,.06),piece(.4,.06,.5,0,.4,.08),piece(.42,.34,.18,0,.6,-.2)],p,n,.32));
    if(bars)steel.push.apply(steel,place([piece(.035,.035,.7,-.42,.72,.05),piece(.035,.035,.7,.42,.72,.05)],p,n,.32));}
  function urinal(p,n){white.push.apply(white,place([piece(.38,1.08,.34,0,.54,0)],p,n,.2));
    steel.push.apply(steel,place([piece(.035,.9,.035,-.3,.55,.32),piece(.035,.9,.035,.3,.55,.32),piece(.035,.035,.32,-.3,1,.16),piece(.035,.035,.32,.3,1,.16)],p,n,.2));}
  function sink(p,n){white.push.apply(white,place([piece(.5,.15,.42,0,.8,.2)],p,n,0));
    steel.push.apply(steel,place([piece(.36,.66,.3,0,.36,.15)],p,n,0));
    mirror.push.apply(mirror,place([piece(.45,1,.02,0,1.5,.015)],p,n,0));}
  /* 隔間門：開著，從鉸鍊那一端（a）轉 80 度 */
  function door(a,b,swing){var L=Math.hypot(b[0]-a[0],b[1]-a[1])*1.2,th=-Math.atan2(b[1]-a[1],b[0]-a[0]),q=W(a);
    var g=new T.BoxGeometry(L,2.1,.04);g.translate(L/2,1.05,0);g.rotateY(th+80*PI/180*swing);g.scale(SC,SC,SC);g.translate(q[0],0,q[1]);doors.push(g);}

  /* 男廁：小便斗兩座（貼著三角牆）、洗手台兩座（貼著隔牆）、隔間一間（左上角） */
  var A=Q[100],B=Q[101],nU=nrm(A,B,1);
  [.32,.53].forEach(function(t){urinal(along(A,B,t),nU);});
  var C=Q[99],D=Q[100],nS=nrm(C,D,1);
  [.33,.6].forEach(function(t){sink(along(C,D,t),nS);});
  toilet([-2.4,-3.97],[.13,.99]);
  doors.push.apply(doors,place([piece(.06,2.1,1.2,0,1.05,0)],[-1.78,-3.55],[0,1],0));            /* 隔間的隔板（灰色金屬） */
  door([-1.78,-3.05],[-1.98,-2.58],1);
  /* 女廁：兩間隔間、洗手台兩座（貼著右側長牆） */
  toilet(along(Q[52],Q[53],.5),nrm(Q[52],Q[53],1));
  toilet(along(Q[60],Q[61],.45),nrm(Q[60],Q[61],1));
  door(Q[50],Q[55],1);door(Q[58],Q[64],1);
  var E=Q[42],G=Q[43],nW=nrm(E,G,1);
  [.42,.66].forEach(function(t){sink(along(E,G,t),nW);});
  /* だれでもWC：馬桶與扶手、造口清洗台、洗手台、摺疊尿布台、大型多功能台、拉門 */
  toilet([-.6,-.06],[.33,.94],true);
  var I=Q[81],J=Q[80],nD=nrm(I,J,-1);
  sink(along(I,J,.63),nD);
  white.push.apply(white,place([piece(.55,.32,.45,0,.78,.25)],along(I,J,.44),nD,0));            /* 造口清洗台 */
  steel.push.apply(steel,place([piece(.5,.62,.38,0,.31,.2)],along(I,J,.44),nD,0));
  white.push.apply(white,place([piece(.85,.1,.55,0,.85,.3),piece(.85,.5,.04,0,.6,.02)],along(I,J,.25),nD,0));  /* 摺疊尿布台（打開） */
  var K=Q[79],L2=Q[80],nB=nrm(K,L2,1);
  white.push.apply(white,place([piece(1.45,.07,.62,0,.5,.34)],along(K,L2,.45),nB,0));           /* 大型多功能台 */
  steel.push.apply(steel,place([piece(.04,.47,.04,-.65,.24,.6),piece(.04,.47,.04,.65,.24,.6)],along(K,L2,.45),nB,0));
  doors.push.apply(doors,place([piece(1.15,2.2,.04,0,1.1,0)],along(Q[82],Q[83],.55),nrm(Q[82],Q[83],1),.06));   /* 拉門（拉開，貼著牆） */

  k.tag(add(merge(white),0xf7f7f4,0,0,0),"fixture");
  k.tag(add(merge(steel),STEEL,0,0,0,{mirror:.4}),"fixture");
  k.tag(add(merge(mirror),MIR,0,0,0,{mirror:true}),"fixture");
  k.tag(add(merge(doors),DOOR,0,0,0),"inner");

  /* ---------- 光縫、洗牆光、地上的光暈 ---------- */
  var slits=[],wash=[],pools=[];
  SLITS.forEach(function(s){var p=m0(s),q=W(p),best=null,bd=1e9;
    var g=new T.BoxGeometry(.1,(H-.15)*SC,.1);g.translate(q[0],(H-.15)/2*SC,q[1]);slits.push(g);
    /* 找最近的一段長牆面，洗牆光貼在它朝外的那一面，從光縫往牆身延伸 */
    Q.forEach(function(a,i){var b=Q[(i+1)%Q.length],dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz);if(L<.9)return;
      var t=Math.max(0,Math.min(1,((p[0]-a[0])*dx+(p[1]-a[1])*dz)/(L*L))),d=Math.hypot(a[0]+dx*t-p[0],a[1]+dz*t-p[1]);
      if(d<bd){bd=d;best={a:a,b:b,t:t,L:L};}});
    if(!best||bd>.4)return;
    var a=best.a,b=best.b,u=[(b[0]-a[0])/best.L,(b[1]-a[1])/best.L],mid=[(a[0]+b[0])/2,(a[1]+b[1])/2],foot=along(a,b,best.t);
    if(u[0]*(mid[0]-foot[0])+u[1]*(mid[1]-foot[1])<0)u=[-u[0],-u[1]];
    var n=nrm(a,b,1);if(inside([foot[0]+n[0]*.05,foot[1]+n[1]*.05],Q))n=[-n[0],-n[1]];
    var len=1.6,c=[foot[0]+u[0]*len/2/1.2+n[0]*.025,foot[1]+u[1]*len/2/1.2+n[1]*.025],w=new T.PlaneGeometry(len,H-.1);
    w.translate(0,(H-.1)/2,0);w.rotateY(Math.atan2(-u[1],u[0]));w.scale(SC,SC,SC);var cq=W(c);w.translate(cq[0],0,cq[1]);wash.push(w);
    var pl=new T.PlaneGeometry(1.8,1.8);pl.rotateX(-PI/2);pl.scale(SC,SC,SC);var pq=W([foot[0]+n[0]*.45+u[0]*.3,foot[1]+n[1]*.45+u[1]*.3]);pl.translate(pq[0],.035,pq[1]);pools.push(pl);});
  k.tag(add(merge(slits),night?WARM:SLIT_DAY,0,0,0,{glow:true}),"wall");
  if(night){
    k.tag(alphaTex(add(merge(wash),0xffffff,0,0,0,{op:1,glow:WARM}),washTex),"wall");
    k.tag(alphaTex(add(merge(pools),0xffffff,0,0,0,{op:1,glow:WARM}),poolTex),"site");
  }
}});
