/* 第 9 番　裏參道｜Marc Newson
   狀態：含內部（精細版，2026-12-03 依官方照片修正）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（入口）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 12 張（主幹道側、入口正面、坡道側、石牆轉角、入口近景、男廁內部兩張）。
   - 入口旁不鏽鋼立牌上的觸知平面圖：入口在短邊正中，進門正對無障礙廁所，左男右女；
     男廁沿長邊一列（洗手台、小便斗兩座、最裡一間隔間與一間設備間），女廁沿另一長邊（洗手台、兩間隔間）。
   - 官方照片 15 張（2026-12-03 加入）：開幕時的新銅屋頂與簷口、白天與夜晚全景、簷口燈帶近景、
     入口正面與無障礙廁所的圓角雙拉門、無障礙廁所內部、男廁走廊、石牆與階梯近景。

   屋頂顏色：用官方照片裡開幕時的新銅色（Xian 2026-12-03 選定）。現場的銅已經氧化成暗橄欖綠、簷口紅褐。

   夜晚（依官方夜景）：混凝土牆頂、銅簷底下一圈暖白燈帶，光沿牆面上緣往下淡出；銅簷底面映成金色；
   入口透出淡綠白光。屋面、石牆、地面不亮。白天燈帶也微微亮著。

   尺寸都是估的：
   - 比例基準是入口寬 1.0 公尺；平面牌量得外形長寬比 1.44，換算成 4.6 × 6.6 公尺。
   - 牆高 3.0、室內淨高 2.6、入口高 2.3、屋頂從簷口升高約 1.65、出簷 0.4、簷口銅帶約 0.4，都由照片估。
   - 石牆一律做成 0.8 公尺高。現場的地面是斜的：主幹道側與背面較低（轉角處石牆近 2 公尺），
     坡道側幾乎與地坪同高；這裡簡化成同一個高度，坡道側改成一塊同高的鋪面。

   可以掀開的部位：屋頂、簷口、天花板標成 roof。零件類別都已標上（site、floor、wall、roof、inner、fixture）。

   沒有做：
   - 首都高的高架橋與銀杏（依第 1 番的做法，只做公廁本體）。
   - 牌面文字、男女圖示、門邊直排的圖示、地上的輪椅圖案與觸知平面牌的內容（規格：不放標誌與圖示）。
   - 女廁沒有照片，只依平面牌的圖示排列；衛生設備是簡化形體。 */
ToiletKit.register(9,{name:"裏參道",by:"Marc Newson",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,PI=Math.PI,D=PI/180,night=k.night,tag=k.tag;
  var F=.8,HW=3.0,HC=2.6,TW=.2;                 /* 地坪高、牆高、室內淨高、外牆厚 */
  var AX=2.3,AZ=3.3,R=.6;                       /* 外牆半寬、半深、轉角半徑 */
  var DW=.5,DH=2.3,DR=.32;                      /* 入口半寬、高、上緣圓角 */
  var CON=0xb9bcb8,MINT=0x9fcbbb,MINT2=0x8cbcaa,CEIL=0x86b9ab,FLOOR=0xbcd8cd,WH=0xf6f6f2;
  var COP=0xbb7752,COP2=0xd48d64,COPD=0x8a5236,RAIL=0xa9adaf,SS=0xc5c9cb,STONE=0xf2ece0,PAVE=0x8f908a,TOPP=0xcfcfca;
  var LED=0xfff0cf,GLOWM=0xc8f0e0;
  var seed=9;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 小工具（同第 1 番） ---------- */
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,i,p,off=0,a;for(i=0;i<list.length;i++)n+=list[i].attributes.position.array.length;
    a=new Float32Array(n);for(i=0;i<list.length;i++){p=list[i].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function shape(pts,holes){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    (holes||[]).forEach(function(h){var p=new T.Path();h.forEach(function(q,j){if(j)p.lineTo(q[0],-q[1]);else p.moveTo(q[0],-q[1]);});s.holes.push(p);});return s;}
  function slab(pts,h,holes){var g=new T.ExtrudeGeometry(shape(pts,holes),{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||14),o);}
  function wall(x0,z0,x1,z1,h,t,y){t=t||.1;var dx=x1-x0,dz=z1-z0,L=Math.sqrt(dx*dx+dz*dz),nx=-dz/L*t/2,nz=dx/L*t/2;
    return tf(slab([[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz],[x0-nx,z0-nz]],h),{y:y||0});}
  /* 室內的面：白天微微自亮（照片裡室內一直是亮的），夜晚整片發淡綠白光 */
  function lit(m,c,day){m.material.emissive=new T.Color(night?(c||GLOWM):(day||0x1d2b26));m.material.emissiveIntensity=night?.7:1;return m;}
  /* 上緣圓角的拱形輪廓（入口、無障礙廁所的門），在 xy 平面 */
  function arch(w,h,r,n){var p=[[-w,0],[w,0],[w,h-r]],i,a;n=n||6;
    for(i=1;i<=n;i++){a=(-90*i/n)*D;p.push([w-r+Math.cos(a)*r,h-r-Math.sin(a)*r]);}
    for(i=1;i<=n;i++){a=(-90-90*i/n)*D;p.push([-w+r+Math.cos(a)*r,h-r-Math.sin(a)*r]);}return p;}
  function xyShape(pts,holes){var s=new T.Shape();pts.forEach(function(p,q){if(q)s.lineTo(p[0],p[1]);else s.moveTo(p[0],p[1]);});
    (holes||[]).forEach(function(h){var hp=new T.Path();h.forEach(function(p,q){if(q)hp.lineTo(p[0],p[1]);else hp.moveTo(p[0],p[1]);});s.holes.push(hp);});return s;}
  function xyPlate(pts,d,holes){return new T.ExtrudeGeometry(xyShape(pts,holes),{depth:d,bevelEnabled:false});}

  /* 圓角矩形的輪廓。從正面右端 (ax-r, az) 出發，逆時針（往 +x 側、背面、-x 側）繞回正面左端。
     closed=true 時繞完整圈。每段點數固定，方便屋頂一圈一圈接起來。 */
  function rr(ax,az,r,closed,nArc,nSide){nArc=nArc||7;nSide=nSide||1;r=Math.max(.02,Math.min(r,ax-.001,az-.001));
    var o=[],c=[[ax-r,az-r,0],[ax-r,-(az-r),-90],[-(ax-r),-(az-r),-180],[-(ax-r),az-r,-270]],i,j,a,s,e;
    o.push([ax-r,az]);
    for(i=0;i<4;i++){for(j=1;j<=nArc;j++){a=(90+c[i][2]-90*j/nArc)*D;o.push([c[i][0]+Math.cos(a)*r,c[i][1]+Math.sin(a)*r]);}
      if(i<3||closed){s=o[o.length-1];e=i<3?[c[i+1][0]+Math.cos((90+c[i+1][2])*D)*r,c[i+1][1]+Math.sin((90+c[i+1][2])*D)*r]:[ax-r,az];
        for(j=1;j<=nSide;j++){if(i===3&&j===nSide)break;o.push([s[0]+(e[0]-s[0])*j/nSide,s[1]+(e[1]-s[1])*j/nSide]);}}}
    return o;}
  /* 一圈一圈的圓角矩形接成曲面。prof 是 [往內縮, 高度] 的序列；u 是沿周長的公尺數、v 是沿剖面的公尺數 */
  function loft(ax,az,r0,shrink,prof,y0,cap){
    var rings=prof.map(function(p){return rr(ax-p[0],az-p[0],Math.max(.06,r0-p[0]*shrink),true,8,2);});
    var M=rings[0].length,pos=[],uv=[],idx=[],vv=0,i,j;
    for(i=0;i<rings.length;i++){if(i)vv+=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]);
      var per=0,uu=[0];for(j=1;j<=M;j++){var p0=rings[i][j-1],p1=rings[i][j%M];per+=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);uu.push(per);}
      for(j=0;j<=M;j++){var pt=rings[i][j%M];pos.push(pt[0],y0+prof[i][1],pt[1]);uv.push(uu[j],vv);}}
    for(i=0;i<rings.length-1;i++)for(j=0;j<M;j++){var a=i*(M+1)+j,b=a+M+1;idx.push(a,a+1,b,a+1,b+1,b);}
    if(cap){var top=pos.length/3,last=prof[prof.length-1];pos.push(0,y0+last[1]+.01,0);uv.push(0,vv+.05);
      for(j=0;j<M;j++){var c0=(rings.length-1)*(M+1)+j;idx.push(c0,c0+1,top);}}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
    g.setIndex(idx);g.computeVertexNormals();return g;}

  /* ---------- 程序化貼圖 ---------- */
  function canvasTex(w,h,draw,rx,ry){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w;c.height=h;
    draw(c.getContext("2d"),w,h);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t;}
  /* 清水模：一片模板 0.9 × 1.8 公尺，六個繫結孔 */
  var conTex=canvasTex(128,256,function(g,w,h){var i;g.fillStyle="#f2f2ef";g.fillRect(0,0,w,h);
    for(i=0;i<260;i++){g.fillStyle="rgba("+(rnd()<.5?"90,95,92,":"255,255,255,")+(.03+rnd()*.05)+")";g.fillRect(rnd()*w,rnd()*h,2+rnd()*10,2+rnd()*10);}
    g.fillStyle="rgba(70,72,70,.32)";g.fillRect(0,0,w,1.4);g.fillRect(0,0,1.4,h);
    g.fillStyle="rgba(55,57,55,.55)";[[.17,.17],[.83,.17],[.17,.5],[.83,.5],[.17,.83],[.83,.83]].forEach(function(p){g.beginPath();g.arc(p[0]*w,p[1]*h,3.2,0,7);g.fill();});},1/.9,1/1.8);
  /* 野面積的石牆：大小不一的粗石，縫深而暗；一格 2.2 × 2.2 公尺 */
  var stoneTex=canvasTex(512,512,function(g,w,h){var N=7,i,j,P=[],c,q,cols=["#d9cfb8","#c8b997","#bdb08f","#d3c8b0","#ab9f86","#cbbfa3","#c2b28e","#9d927c","#c6bda9"];
    g.fillStyle="#3f382e";g.fillRect(0,0,w,h);
    for(i=0;i<=N;i++){P[i]=[];for(j=0;j<=N;j++)P[i][j]=[(j+(j%N?(rnd()-.5)*.75:0))*w/N,(i+(i%N?(rnd()-.5)*.6:0))*h/N];}
    function poly(pts){var cx=0,cy=0;pts.forEach(function(r){cx+=r[0];cy+=r[1];});cx/=pts.length;cy/=pts.length;
      g.beginPath();pts.forEach(function(p,k){var x=cx+(p[0]-cx)*.88,y=cy+(p[1]-cy)*.88;if(k)g.lineTo(x,y);else g.moveTo(x,y);});g.closePath();
      g.fillStyle=cols[Math.floor(rnd()*cols.length)];g.fill();
      var gr=g.createLinearGradient(cx,cy-40,cx,cy+40);gr.addColorStop(0,"rgba(255,255,245,.16)");gr.addColorStop(1,"rgba(40,32,24,.22)");g.fillStyle=gr;g.fill();
      for(var s=0;s<40;s++){g.fillStyle="rgba("+(rnd()<.5?"70,60,48,":"255,250,235,")+(rnd()*.18)+")";g.fillRect(cx+(rnd()-.5)*50,cy+(rnd()-.5)*40,2+rnd()*3,2+rnd()*3);}}
    for(i=0;i<N;i++)for(j=0;j<N;j++){q=[P[i][j],P[i][j+1],P[i+1][j+1],P[i+1][j]];c=rnd();
      if(c<.22){poly([q[0],q[1],q[2]]);poly([q[0],q[2],q[3]]);}else if(c<.4){poly([q[0],q[1],q[3]]);poly([q[1],q[2],q[3]]);}else poly(q);}},1/2.2,1/2.2);
  /* 銅板瓦：一格 0.9 公尺寬、兩排各 0.22 公尺；每排上緣一條亮的立邊，上下排錯縫 */
  var roofTex=canvasTex(128,128,function(g,w,h){var i;g.fillStyle="#f6f1ee";g.fillRect(0,0,w,h);
    for(i=0;i<120;i++){g.fillStyle="rgba("+(rnd()<.5?"120,70,50,":"255,250,245,")+(.04+rnd()*.08)+")";g.fillRect(rnd()*w,rnd()*h,6+rnd()*26,2+rnd()*8);}
    [0,h/2].forEach(function(y){g.fillStyle="rgba(60,25,12,.75)";g.fillRect(0,y+h/2-4,w,3);g.fillStyle="rgba(255,228,205,1)";g.fillRect(0,y+h/2-1,w,2);});
    g.fillStyle="rgba(90,45,25,.3)";g.fillRect(w*.3,0,1.2,h/2);g.fillRect(w*.8,h/2,1.2,h/2);},1/.9,1/.44);
  /* 簷口的銅帶：大片的拋光銅板，有水波般的明暗 */
  var bandTex=canvasTex(256,64,function(g,w,h){var i;g.fillStyle="#f7efe9";g.fillRect(0,0,w,h);
    for(i=0;i<40;i++){g.fillStyle="rgba("+(rnd()<.5?"130,70,45,":"255,240,225,")+(.06+rnd()*.12)+")";g.beginPath();g.ellipse(rnd()*w,rnd()*h,10+rnd()*30,3+rnd()*8,rnd()*3,0,7);g.fill();}
    g.fillStyle="rgba(80,40,22,.45)";for(i=0;i<4;i++)g.fillRect(i*w/4,0,1.2,h);g.fillRect(0,h/2,w,1);},1/2.4,1/.42);
  function tex(m,t){if(t){m.material.map=t;m.material.needsUpdate=true;}return m;}
  /* 只在夜晚出現的光：加法混合、依 uv 的 v 由上往下淡出，不畫線稿 */
  function wash(geo,c,a,x,y,z,part){if(!night||typeof document==="undefined")return null;var m=add(geo,0x000000,x,y,z);
    var cv=document.createElement("canvas");cv.width=4;cv.height=128;var g=cv.getContext("2d"),gr=g.createLinearGradient(0,0,0,128);
    gr.addColorStop(0,"#fff");gr.addColorStop(.12,"#c8c8c8");gr.addColorStop(.4,"#6a6a6a");gr.addColorStop(.75,"#2c2c2c");gr.addColorStop(1,"#141414");g.fillStyle=gr;g.fillRect(0,0,4,128);
    var mt=m.material;mt.emissive=new T.Color(c);mt.emissiveIntensity=1;mt.alphaMap=new T.CanvasTexture(cv);mt.transparent=true;mt.opacity=a;
    mt.blending=T.AdditiveBlending;mt.depthWrite=false;mt.side=T.DoubleSide;mt.needsUpdate=true;
    for(var q=m.children.length-1;q>=0;q--)m.remove(m.children[q]);return tag(m,part||"wall");}
  /* 沿著一圈輪廓、從 y1 往下到 y0 的光幕（v：上 0、下 1） */
  function band(pts,y0,y1,closed){var pos=[],uv=[],idx=[],n=pts.length,i,M=closed?n+1:n;
    for(i=0;i<M;i++){var p=pts[i%n];pos.push(p[0],y1,p[1],p[0],y0,p[1]);uv.push(0,0,0,1);}
    for(i=0;i<M-1;i++){var a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setAttribute("uv",new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;}

  /* ================= 基座：石牆、階梯、扶手 ================= */
  var ZP=AZ+.6;                                    /* 入口前平台的前緣 */
  var SX0=-.3,SX1=1.1,NS=4,TR=.28;                 /* 階梯左右緣、級數、踏面深 */
  var base=[[-2.55,ZP],[-2.55,-3.55],[2.55,-3.55],[2.55,ZP]];
  tex(add(slab(base,F),STONE,0,0,0,{part:"site"}),stoneTex);
  add(slab([[-2.5,ZP-.03],[-2.5,-3.5],[2.5,-3.5],[2.5,ZP-.03]],.015),TOPP,0,F,0,{part:"site"});
  var i,j,stp=[];
  for(i=0;i<NS;i++)stp.push(bx(SX1-SX0,F*(i+1)/NS,TR,{x:(SX0+SX1)/2,y:F*(i+1)/NS/2,z:ZP+(NS-i-.5)*TR}));
  add(merge(stp),0xdcdcd7,0,0,0,{part:"site"});
  add(merge([0,1,2,3].map(function(i){return bx(SX1-SX0,.014,.05,{x:(SX0+SX1)/2,y:F*(i+1)/NS+.007,z:ZP+(NS-i-1)*TR+.03});})),0x1f1f1d,0,0,0,{part:"site"});
  /* 階梯兩側的低石牆 */
  tex(add(slab([[SX0-.35,ZP],[SX0,ZP],[SX0,ZP+NS*TR],[SX0-.35,ZP+NS*TR-.2]],F*.55),STONE,0,0,0,{part:"site"}),stoneTex);
  tex(add(slab([[SX1,ZP],[SX1+.4,ZP],[SX1+.4,ZP+NS*TR-.25],[SX1,ZP+NS*TR]],F*.45),STONE,0,0,0,{part:"site"}),stoneTex);
  /* 坡道側（+x）：與地坪同高的鋪面、兩支護柱、不鏽鋼立牌（頂上綠色的緊急燈） */
  add(slab([[2.55,ZP+.3],[2.55,-3.55],[3.45,-3.3],[3.45,ZP-.1]],F),PAVE,0,0,0,{part:"site"});
  add(slab([[2.55,ZP+.3],[3.45,ZP-.1],[3.45,ZP-.25],[2.55,ZP+.15]],.02),TOPP,0,F,0,{part:"site"});
  add(merge([cy(.045,.045,.85,{x:2.05,y:F+.425,z:ZP-.1},12),cy(.045,.045,.85,{x:2.85,y:F+.425,z:ZP-.22},12)]),SS,0,0,0,{part:"site"});
  add(merge([bx(.2,1.55,.45,{x:3.0,y:F+.775,z:2.3}),bx(.16,.14,.2,{x:3.0,y:F+1.6,z:2.42})]),SS,0,0,0,{part:"site",mirror:.3});
  add(new T.BoxGeometry(.14,.1,.16),0x2e9e6e,3.0,F+1.6,2.42,{glow:true,part:"site"});

  /* 鍍鋅欄杆：上下兩條橫桿加密集的立桿 */
  var rail=[];
  function railing(pts,h){var a,b,L,n,t,q;h=h||1.1;
    for(q=0;q<pts.length-1;q++){a=pts[q];b=pts[q+1];L=Math.hypot(b[0]-a[0],b[2]-a[2]);var ry=Math.atan2(b[0]-a[0],b[2]-a[2]);
      [h,.12].forEach(function(y){rail.push(bx(.035,.035,L+.03,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2+y,z:(a[2]+b[2])/2,ry:ry}));});
      n=Math.max(1,Math.round(L/.12));for(t=0;t<n;t++){var u=(t+.5)/n;rail.push(bx(.018,h,.018,{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u+h/2,z:a[2]+(b[2]-a[2])*u}));}}
    pts.forEach(function(p){rail.push(cy(.02,.02,h,{x:p[0],y:p[1]+h/2,z:p[2]},6));});}
  /* 平台前緣（左段在角落圓弧收回牆邊）、階梯兩側、平台右段 */
  var arc=[];for(i=0;i<=6;i++){var an=(90+i*15)*D;arc.push([-1.9+Math.cos(an)*.6,F,ZP-.6+Math.sin(an)*.6]);}
  railing([[SX0-.05,F,ZP-.03],[-1.9,F,ZP-.03]].concat(arc.slice(1),[[-2.5,F,AZ-.2],[-2.5,F,1.2]]));
  railing([[SX1+.05,F,ZP-.03],[2.5,F,ZP-.03]]);
  railing([[SX0-.05,F,ZP],[SX0-.05,F*.25,ZP+NS*TR-.1]]);railing([[SX1+.05,F,ZP],[SX1+.05,F*.25,ZP+NS*TR-.1]]);
  add(merge(rail),RAIL,0,0,0,{part:"site"});
  /* 階梯下方的不鏽鋼 U 形扶手 */
  add(merge([cy(.025,.025,.85,{x:.05,y:.425,z:ZP+NS*TR+.08},8),cy(.025,.025,.85,{x:.45,y:.425,z:ZP+NS*TR+.08},8),cy(.025,.025,.4,{x:.25,y:.85,z:ZP+NS*TR+.08,rz:PI/2},8)]),SS,0,0,0,{part:"site"});

  /* ================= 清水模外殼 ================= */
  var L=AX-R;                                      /* 正面直段的半長 */
  var outer=rr(AX,AZ,R,false),inner=rr(AX-TW,AZ-TW,R-TW,false);
  /* 側牆與背面：C 形，從正面右端繞到左端 */
  tex(add(slab(outer.concat(inner.slice().reverse()),HW),CON,0,F,0,{part:"wall"}),conTex);
  /* 正面：開一個上緣圓角的入口，外圍一圈凸起的圓角框 */
  var door=arch(DW,DH,DR);
  tex(add(xyPlate([[-L,0],[L,0],[L,HW],[-L,HW]],TW,[door]),CON,0,F,AZ-TW,{part:"wall"}),conTex);
  add(xyPlate(arch(DW+.09,DH+.09,DR+.09),.035,[arch(DW,DH+.001,DR)]),0xc2c4bf,0,F,AZ,{part:"wall"});
  /* 門洞的側壁與頂：淡綠，白天也亮 */
  var rin=door.map(function(p){return [p[0]*.985,Math.min(p[1],DH-.012)];});
  lit(add(xyPlate(door,TW-.02,[rin]),0xd5ece3,0,F+.001,AZ-TW+.01,{part:"wall"}),0xe3fff2,0x3e5249);
  /* 監視器（左前角、背面右角） */
  add(merge([bx(.08,.08,.22,{x:-AX+.25,y:F+HW-.5,z:AZ+.14}),bx(.04,.1,.04,{x:-AX+.25,y:F+HW-.42,z:AZ+.03})]),0xe8e8e4,0,0,0,{part:"wall"});
  add(merge([bx(.22,.08,.08,{x:AX+.14,y:F+HW-.5,z:-AZ+.35}),bx(.04,.1,.04,{x:AX+.03,y:F+HW-.42,z:-AZ+.35})]),0xe8e8e4,0,0,0,{part:"wall"});

  /* ================= 屋頂：新銅，圓滑往下包的簷口加直斜面的寄棟 ================= */
  var RX=AX+.4,RZ=AZ+.4,RR=R+.45,EY=F+HW;          /* 屋頂外緣的半寬、半深、轉角、牆頂高度 */
  var SY=EY-.3;                                    /* 簷底（燈帶）的高度 */
  /* 簷口：下緣微微內收的銅帶，往上圓滑地翻成屋面 */
  var eave=[[.05,-.3],[-.01,-.2],[-.02,-.02],[0,.08],[.06,.17],[.17,.25]];
  tag(tex(add(loft(RX,RZ,RR,.3,eave,EY,false),COP2,0,0,0,{mirror:.35,glow:night?0x6e4022:false}),bandTex),"roof");
  /* 屋面：直的斜面，頂端收成短脊 */
  var slope=[[.17,.25],[.4,.37],[.85,.63],[1.35,.92],[1.85,1.2],[2.3,1.45],[2.55,1.59],[2.67,1.64]];
  tag(tex(add(loft(RX,RZ,RR,.3,slope,EY,true),COP,0,0,0,{mirror:.22}),roofTex),"roof");
  /* 簷底：從牆面到銅帶下緣的平頂，夜裡映著燈帶的光 */
  tag(add(slab(rr(RX-.05,RZ-.05,RR-.05,true),.02,[rr(AX+.01,AZ+.01,R+.01,true).slice().reverse()]),COPD,0,SY+.01,0,{mirror:.4,glow:night?0x8a5a2c:false}),"roof");
  /* 牆頂的燈帶：一圈細細的暖白光，白天也微微亮 */
  var led=add(slab(rr(AX+.035,AZ+.035,R+.035,true),.05,[rr(AX+.002,AZ+.002,R+.002,true).slice().reverse()]),LED,0,SY-.045,0,{glow:true});
  if(!night)led.material.emissive=new T.Color(0x8c8370);tag(led,"roof");
  /* 夜晚：燈帶的光沿牆面上緣往下淡出 */
  wash(band(rr(AX+.006,AZ+.006,R+.006,true),F+.02,SY-.04,true),0xffe2b4,.6,0,0,0,"wall");

  /* ================= 內部 ================= */
  var Y=F+.001,IX=AX-TW,IZ=AZ-TW;
  var inLoop=rr(IX,IZ,R-TW,true);
  add(slab(inLoop,.02),FLOOR,0,F,0,{part:"floor"});
  /* 內牆面：沿外牆內側一層薄的薄荷綠板（光澤），正面也留出入口 */
  lit(add(slab(inner.concat(rr(IX-.012,IZ-.012,R-TW-.012,false).reverse()),HC),MINT,0,Y,0,{part:"wall"}));
  lit(add(xyPlate([[-L,0],[L,0],[L,HC],[-L,HC]],.012,[door.map(function(p){return [p[0],Math.min(p[1],HC-.05)];})]),MINT,0,Y,IZ-.012,{part:"wall"}));
  /* 天花板（可掀）、周邊的間接照明帶、嵌燈 */
  tag(add(slab(inLoop,.03),CEIL,0,F+HC,0),"roof");
  var cove=[];
  function strip(x0,z0,x1,z1){cove.push(wall(x0,z0,x1,z1,.035,.05,F+HC-.06));}
  var CL=rr(IX-.035,IZ-.035,R-TW-.035,true);for(i=0;i<CL.length;i++){var p0=CL[i],p1=CL[(i+1)%CL.length];strip(p0[0],p0[1],p1[0],p1[1]);}
  strip(-.66,1.24,-.66,-1.12);strip(1.31,1.24,1.31,-1.12);strip(-1.36,-1.24,-1.36,-3.0);strip(1.31,-1.24,1.31,-3.0);
  strip(-.45,-1.1,1.18,-1.1);
  var cv=add(merge(cove),0xfff6df,0,0,0,{glow:0xfff1d2});if(!night)cv.material.emissive=new T.Color(0xc9c2ad);tag(cv,"roof");
  var dl=[[0,2.3],[-1.6,2.2],[1.6,2.2],[-1.65,.2],[-1.7,-2],[1.68,.2],[1.68,-2],[.25,0]].map(function(p){return cy(.07,.07,.012,{x:p[0],y:F+HC-.008,z:p[1]},12);});
  tag(add(merge(dl),0xfffbe8,0,0,0,{glow:0xfff1c4}),"roof");

  /* 隔間牆（到天花板）。座標由平面牌換算 */
  var ZA=1.3,ZB=-1.18,ZC=-2.25,ZE=-IZ,XA=-.71,XB=1.24,XM=-1.3;
  var mint=[
    wall(-.5,IZ,-.5,2.25,HC,.1,Y),wall(.5,IZ,.5,2.25,HC,.1,Y),                        /* 入口兩側的屏風牆 */
    wall(-1.36,ZA,XA,ZA,HC,.12,Y),                                                    /* 小便斗前的遮擋牆 */
    wall(XB,ZA,.5,ZA,HC,.12,Y),wall(XA,ZA,-.5,ZA,HC,.12,Y),                            /* 無障礙廁所正面兩側 */
    wall(XA,ZA,XA,ZB,HC,.12,Y),wall(XB,ZA,XB,ZB,HC,.12,Y),wall(XM,ZB,XB,ZB,HC,.12,Y), /* 無障礙廁所兩側與背面 */
    wall(0,ZB,0,ZE,HC,.1,Y),wall(XM,ZC,XB,ZC,HC,.1,Y),                                /* 後段四間的中牆與橫牆 */
    wall(XM,ZB,XM,-1.42,HC,.1,Y),wall(XM,-2.08,XM,-2.47,HC,.1,Y),wall(XM,-2.97,XM,ZE,HC,.1,Y),
    wall(XB,ZB,XB,-1.38,HC,.1,Y),wall(XB,-2.04,XB,-2.45,HC,.1,Y),wall(XB,-3.0,XB,ZE,HC,.1,Y),
    wall(XM,-1.42,XM,-2.08,HC-2.05,.1,Y+2.05),wall(XM,-2.47,XM,-2.97,HC-2.05,.1,Y+2.05),
    wall(XB,-1.38,XB,-2.04,HC-2.05,.1,Y+2.05),wall(XB,-2.45,XB,-3.0,HC-2.05,.1,Y+2.05)];
  /* 無障礙廁所的正面：開一個上緣圓角的門洞（照片裡門框是圓的） */
  var ad=arch(.46,2.15,.22);
  mint.push(tf(xyPlate([[-.5,0],[.5,0],[.5,HC],[-.5,HC]],.12,[ad]),{x:0,y:Y,z:ZA-.06}));
  lit(tag(add(merge(mint),MINT,0,0,0),"inner"));
  /* 門扇：無障礙廁所是上緣圓角的雙拉門（中間一道縫），其餘四間是平開門 */
  var dr=[tf(xyPlate(arch(.45,2.14,.21),.04),{x:0,y:Y,z:ZA+.01}),
    bx(.04,2.04,.66,{x:XM-.06,y:Y+1.02,z:-1.75}),bx(.04,2.04,.5,{x:XM-.06,y:Y+1.02,z:-2.72}),
    bx(.04,2.04,.66,{x:XB+.06,y:Y+1.02,z:-1.71}),bx(.04,2.04,.55,{x:XB+.06,y:Y+1.02,z:-2.72})];
  lit(tag(add(merge(dr),MINT2,0,0,0),"inner"));
  var ss=[bx(.012,2.1,.01,{x:0,y:Y+1.05,z:ZA+.055}),bx(.12,.34,.02,{x:-.56,y:Y+1.05,z:ZA+.07})];

  /* 衛生設備 */
  var wh=[],grey=[],mir=[];
  function urinal(x,z,ry,bar){var c=Math.cos(ry),s=Math.sin(ry);
    wh.push(bx(.34,.82,.12,{x:x+s*.06,y:Y+.68,z:z+c*.06,ry:ry}),bx(.06,.7,.24,{x:x+s*.2-c*.14,y:Y+.62,z:z+c*.2+s*.14,ry:ry}),bx(.06,.7,.24,{x:x+s*.2+c*.14,y:Y+.62,z:z+c*.2-s*.14,ry:ry}),
      cy(.17,.12,.16,{x:x+s*.18,y:Y+.3,z:z+c*.18,ry:ry,s:[1,1,.8]},12),bx(.34,.08,.12,{x:x+s*.06,y:Y+1.12,z:z+c*.06,ry:ry}));
    ss.push(bx(.16,.16,.02,{x:x+s*.01,y:Y+1.45,z:z+c*.01,ry:ry}),cy(.015,.015,.22,{x:x+s*.1,y:Y+1.12,z:z+c*.1,ry:ry,rx:PI/2},6));
    if(bar){[-.32,.32].forEach(function(b){ss.push(cy(.018,.018,.6,{x:x+s*.35+c*b,y:Y+.85,z:z+c*.35-s*b,ry:ry,rx:PI/2},6));});
      ss.push(cy(.018,.018,.66,{x:x+s*.6,y:Y+1.15,z:z+c*.6,ry:ry,rz:PI/2},6));}}
  function toilet(x,z,ry,s,hung){s=s||1;var c=Math.cos(ry),sn=Math.sin(ry),y0=hung?.12:0;
    wh.push(cy(.19*s,.15*s,.3*s,{x:x+sn*.2,y:Y+y0+.2*s,z:z+c*.2,ry:ry,s:[1,1,1.4]},12),cy(.2*s,.2*s,.04*s,{x:x+sn*.2,y:Y+y0+.37*s,z:z+c*.2,ry:ry,s:[1,1,1.4]},12),
      bx(.38*s,.12*s,.12*s,{x:x-sn*.03,y:Y+.6*s,z:z-c*.03,ry:ry}));}
  /* 壁掛的洗手盆：圓角正面，下方露出兩支鍍鉻的給排水管；上方一面圓角鏡 */
  function basin(x,z,ry){var c=Math.cos(ry),s=Math.sin(ry);
    wh.push(bx(.46,.2,.34,{x:x+s*.18,y:Y+.78,z:z+c*.18,ry:ry}),cy(.17,.17,.2,{x:x+s*.3,y:Y+.78,z:z+c*.3,ry:ry,s:[1.3,1,.6]},16));
    ss.push(cy(.02,.02,.66,{x:x+s*.12+c*.08,y:Y+.34,z:z+c*.12-s*.08},6),cy(.02,.02,.66,{x:x+s*.12-c*.08,y:Y+.34,z:z+c*.12+s*.08},6),
      cy(.015,.015,.1,{x:x+s*.08,y:Y+.92,z:z+c*.08},6),bx(.12,.12,.08,{x:x+s*.05-c*.33,y:Y+.62,z:z+c*.05+s*.33,ry:ry}));
    mir.push(tf(xyPlate(arch(.25,.6,.08),.015),{x:x+s*.012,y:Y+1.2,z:z+c*.012,ry:ry+PI}));}
  /* 男廁：入口端的洗手台（正對走廊盡頭）、遮擋牆後的兩座小便斗（靠外的一座有扶手） */
  basin(-1.3,IZ-.015,PI);
  urinal(XA-.06,.45,-PI/2,false);urinal(XA-.06,-.45,-PI/2,true);
  /* 女廁：洗手台 */
  basin(1.65,IZ-.015,PI);
  /* 後段：男廁隔間（兒童座椅）、設備間、女廁兩間（高齡孕婦優先、兒童座椅） */
  toilet(-.65,ZE,0);toilet(.62,-1.25,PI,1);toilet(.62,ZE,0);
  wh.push(bx(.36,.5,.28,{x:-1.05,y:Y+.9,z:-1.3}),bx(.36,.5,.28,{x:.95,y:Y+.9,z:ZE+.18}));
  grey.push(bx(1.1,1.6,.5,{x:-.65,y:Y+.8,z:-2.75}),bx(.4,1.1,.4,{x:-.3,y:Y+.55,z:-2.4}));
  /* 無障礙廁所（依官方照片）：背牆一整排白色檯面，左段洗手台、中段操作面板與扶手；
     轉角是壁掛馬桶，右牆上兒童座椅與造口沖洗槽；左牆折疊尿布台 */
  var ZW=ZB+.06;
  wh.push(bx(1.25,.82,.38,{x:XA+.06+.625,y:Y+.41,z:ZW+.19}),bx(1.3,.04,.42,{x:XA+.06+.65,y:Y+.84,z:ZW+.21}),
    bx(.4,.12,.3,{x:XA+.3,y:Y+.92,z:ZW+.2}),bx(.4,.3,.03,{x:XA+.9,y:Y+1.0,z:ZW+.02}));
  toilet(1.0,ZW+.02,0,1,true);
  wh.push(bx(.28,.5,.3,{x:XB-.2,y:Y+1.05,z:ZW+.55}),bx(.36,.3,.34,{x:XB-.24,y:Y+.62,z:ZW+1.05}),bx(.06,.6,.9,{x:XA+.1,y:Y+1.2,z:.35}));
  wh.push(cy(.022,.022,.8,{x:XA+.5,y:Y+1.25,z:ZW+.05},8),cy(.022,.022,.75,{x:XA+.88,y:Y+.95,z:ZW+.05,rz:PI/2},8),
    cy(.022,.022,.6,{x:.72,y:Y+1.05,z:ZW+.42},8),cy(.022,.022,.55,{x:.72,y:Y+.75,z:ZW+.6,rx:PI/2},8));
  grey.push(bx(.1,.06,.12,{x:XA+.55,y:Y+.7,z:ZW+.4}),bx(.1,.06,.12,{x:XA+.67,y:Y+.7,z:ZW+.4}));
  tag(add(merge(wh),WH,0,0,0),"fixture");tag(add(merge(ss),SS,0,0,0),"fixture");
  tag(add(merge(grey),0x8e9592,0,0,0),"fixture");tag(add(merge(mir),0xcfdcdc,0,0,0,{mirror:true}),"fixture");
}});
