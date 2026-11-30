/* 第 9 番　裏參道｜Marc Newson
   狀態：含內部（精細版）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（入口）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 12 張（主幹道側、入口正面、坡道側、石牆轉角、入口近景、男廁內部兩張）。
   - 入口旁不鏽鋼立牌上的觸知平面圖：入口在短邊正中，進門正對無障礙廁所，左男右女；
     男廁沿長邊一列（洗手台、小便斗兩座、最裡一間隔間與一間設備間），女廁沿另一長邊（洗手台、兩間隔間）。

   尺寸都是估的：
   - 比例基準是入口寬 1.0 公尺；平面牌量得外形長寬比 1.44，換算成 4.6 × 6.6 公尺。
   - 牆高 3.0、室內淨高 2.6、入口高 2.3、屋頂從簷口再升高 1.45、出簷 0.4，都由照片估。
   - 石牆一律做成 0.8 公尺高。現場的地面是斜的：主幹道側與背面較低（轉角處石牆近 2 公尺），
     坡道側幾乎與地坪同高；這裡簡化成同一個高度，坡道側改成一塊同高的鋪面。

   可以掀開的部位：屋頂、簷口、天花板的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   沒有做：
   - 首都高的高架橋與銀杏（依第 1 番的做法，只做公廁本體）。
   - 牌面文字、男女圖示與觸知平面牌的內容（規格：不放標誌與圖示）。
   - 夜晚沒有現場照片，亮法是依白天照片推估：入口與室內的淡黃光、天花板周邊的間接照明帶。
   - 衛生設備是簡化形體；女廁與無障礙廁所的內部只依平面牌的圖示排列，沒有照片可對。 */
ToiletKit.register(9,{name:"裏參道",by:"Marc Newson",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,PI=Math.PI,D=PI/180,night=k.night;
  var F=.8,HW=3.0,HC=2.6,TW=.2;                 /* 地坪高、牆高、室內淨高、外牆厚 */
  var AX=2.3,AZ=3.3,R=.6;                       /* 外牆半寬、半深、轉角半徑 */
  var DW=.5,DH=2.3,DR=.32;                      /* 入口半寬、高、上緣圓角 */
  var CON=0xb4b7b3,MINT=0xcfe1d8,MINT2=0xb7cdc3,CEIL=0x8ea3a1,FLOOR=0xb8bcb7,WH=0xf6f6f2;
  var COP=0x6c3b25,ROOF=0x5f6757,SOFFIT=0x3b3a35,RAIL=0x4b4f50,SS=0xc5c9cb,STONE=0xf2ece0,PAVE=0x85867f,TOPP=0xc4c3bd,VEST=0xf5f2e2,WARM=0xffe7a6;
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
  function roof(m){m.userData.roof=true;m.name="roof";return m;}
  function lit(m,c){m.material.emissive=new T.Color(night?(c||WARM):0x1c2420);m.material.emissiveIntensity=night?.75:1;return m;}

  /* 圓角矩形的輪廓。從正面右端 (ax-r, az) 出發，逆時針（往 +x 側、背面、-x 側）繞回正面左端。
     closed=true 時繞完整圈。每段點數固定，方便屋頂一圈一圈接起來。 */
  function rr(ax,az,r,closed,nArc,nSide){nArc=nArc||7;nSide=nSide||1;r=Math.max(.02,Math.min(r,ax-.001,az-.001));
    var o=[],c=[[ax-r,az-r,0],[ax-r,-(az-r),-90],[-(ax-r),-(az-r),-180],[-(ax-r),az-r,-270]],i,j,a,s,e;
    o.push([ax-r,az]);
    for(i=0;i<4;i++){for(j=1;j<=nArc;j++){a=(90+c[i][2]-90*j/nArc)*D;o.push([c[i][0]+Math.cos(a)*r,c[i][1]+Math.sin(a)*r]);}
      if(i<3||closed){s=o[o.length-1];e=i<3?[c[i+1][0]+Math.cos((90+c[i+1][2])*D)*r,c[i+1][1]+Math.sin((90+c[i+1][2])*D)*r]:[ax-r,az];
        for(j=1;j<=nSide;j++){if(i===3&&j===nSide)break;o.push([s[0]+(e[0]-s[0])*j/nSide,s[1]+(e[1]-s[1])*j/nSide]);}}}
    return o;}

  /* ---------- 程序化貼圖 ---------- */
  function canvasTex(w,h,draw,rx,ry){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w;c.height=h;
    draw(c.getContext("2d"),w,h);var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(rx,ry);return t;}
  /* 清水模：一片模板 0.9 × 1.8 公尺，六個繫結孔 */
  var conTex=canvasTex(128,256,function(g,w,h){var i;g.fillStyle="#f2f2ef";g.fillRect(0,0,w,h);
    for(i=0;i<260;i++){g.fillStyle="rgba("+(rnd()<.5?"90,95,92,":"255,255,255,")+(.03+rnd()*.05)+")";g.fillRect(rnd()*w,rnd()*h,2+rnd()*10,2+rnd()*10);}
    g.fillStyle="rgba(70,72,70,.32)";g.fillRect(0,0,w,1.4);g.fillRect(0,0,1.4,h);
    g.fillStyle="rgba(55,57,55,.55)";[[.17,.17],[.83,.17],[.17,.5],[.83,.5],[.17,.83],[.83,.83]].forEach(function(p){g.beginPath();g.arc(p[0]*w,p[1]*h,3.2,0,7);g.fill();});},1/.9,1/1.8);
  /* 野面積的石牆：一格 2 × 2 公尺 */
  var stoneTex=canvasTex(512,512,function(g,w,h){var N=13,i,j,P=[],c,q,cols=["#e4dccb","#d2c6ad","#c4b899","#ddd5c4","#b8ad97","#d6cdbb","#c9bd9f","#a59b88","#cfc8ba"];
    g.fillStyle="#5b5244";g.fillRect(0,0,w,h);
    for(i=0;i<=N;i++){P[i]=[];for(j=0;j<=N;j++)P[i][j]=[(j+(j%N?(rnd()-.5)*.7:0))*w/N,(i+(i%N?(rnd()-.5)*.7:0))*h/N];}
    function poly(pts){g.beginPath();pts.forEach(function(p,k){var cx=0,cy=0;pts.forEach(function(r){cx+=r[0];cy+=r[1];});cx/=pts.length;cy/=pts.length;
      var x=cx+(p[0]-cx)*.9,y=cy+(p[1]-cy)*.9;if(k)g.lineTo(x,y);else g.moveTo(x,y);});g.closePath();
      g.fillStyle=cols[Math.floor(rnd()*cols.length)];g.fill();g.fillStyle="rgba(255,255,255,"+(rnd()*.12)+")";g.fill();}
    for(i=0;i<N;i++)for(j=0;j<N;j++){q=[P[i][j],P[i][j+1],P[i+1][j+1],P[i+1][j]];c=rnd();
      if(c<.3){poly([q[0],q[1],q[2]]);poly([q[0],q[2],q[3]]);}else if(c<.55){poly([q[0],q[1],q[3]]);poly([q[1],q[2],q[3]]);}else poly(q);}
    for(i=0;i<1400;i++){g.fillStyle="rgba(60,50,40,"+(rnd()*.12)+")";g.fillRect(rnd()*w,rnd()*h,2,2);}},1/1.7,1/1.7);
  /* 銅板瓦：一格 0.9 公尺寬、兩排各 0.3 公尺，上下排錯縫 */
  var roofTex=canvasTex(128,128,function(g,w,h){var i;g.fillStyle="#f4f4f0";g.fillRect(0,0,w,h);
    for(i=0;i<160;i++){g.fillStyle="rgba("+(rnd()<.55?"60,70,55,":"255,255,250,")+(.04+rnd()*.07)+")";g.fillRect(rnd()*w,rnd()*h,3+rnd()*16,2+rnd()*6);}
    g.fillStyle="rgba(25,28,22,.6)";g.fillRect(0,h/2-2,w,2.4);g.fillRect(0,h-2,w,2.4);
    g.fillStyle="rgba(25,28,22,.35)";g.fillRect(w*.25,0,1.4,h/2);g.fillRect(w*.75,h/2,1.4,h/2);},1/.9,1/.6);
  function tex(m,t){if(t){m.material.map=t;m.material.needsUpdate=true;}return m;}

  /* ================= 基座：石牆、階梯、扶手 ================= */
  var ZP=AZ+.6;                                    /* 入口前平台的前緣 */
  var SX0=-.3,SX1=1.1,NS=4,TR=.28;                 /* 階梯左右緣、級數、踏面深 */
  var base=[[-2.55,ZP],[-2.55,-3.55],[2.55,-3.55],[2.55,ZP]];
  tex(add(slab(base,F),STONE,0,0,0),stoneTex);
  add(slab([[-2.5,ZP-.03],[-2.5,-3.5],[2.5,-3.5],[2.5,ZP-.03]],.015),TOPP,0,F,0);
  var i,j,stp=[];
  for(i=0;i<NS;i++)stp.push(bx(SX1-SX0,F*(i+1)/NS,TR,{x:(SX0+SX1)/2,y:F*(i+1)/NS/2,z:ZP+(NS-i-.5)*TR}));
  add(merge(stp),0xcfcfca,0,0,0);
  add(merge([0,1,2,3].map(function(i){return bx(SX1-SX0,.012,.05,{x:(SX0+SX1)/2,y:F*(i+1)/NS+.006,z:ZP+(NS-i-1)*TR+.04});})),0x2b2b29,0,0,0);
  /* 階梯兩側的低石牆 */
  tex(add(slab([[SX0-.35,ZP],[SX0,ZP],[SX0,ZP+NS*TR],[SX0-.35,ZP+NS*TR-.2]],F*.55),STONE,0,0,0),stoneTex);
  tex(add(slab([[SX1,ZP],[SX1+.4,ZP],[SX1+.4,ZP+NS*TR-.25],[SX1,ZP+NS*TR]],F*.45),STONE,0,0,0),stoneTex);
  /* 坡道側（+x）：與地坪同高的鋪面、兩支護柱、不鏽鋼立牌 */
  add(slab([[2.55,ZP+.3],[2.55,-3.55],[3.45,-3.3],[3.45,ZP-.1]],F),PAVE,0,0,0);
  add(slab([[2.55,ZP+.3],[3.45,ZP-.1],[3.45,ZP-.25],[2.55,ZP+.15]],.02),TOPP,0,F,0);
  add(merge([cy(.045,.045,.85,{x:2.05,y:F+.425,z:ZP-.1},12),cy(.045,.045,.85,{x:2.85,y:F+.425,z:ZP-.22},12)]),SS,0,0,0);
  add(merge([bx(.2,1.55,.45,{x:3.0,y:F+.775,z:2.3}),bx(.16,.14,.2,{x:3.0,y:F+1.6,z:2.42})]),SS,0,0,0);
  add(new T.BoxGeometry(.14,.1,.16),0x2e9e6e,3.0,F+1.6,2.42,{glow:true});

  /* 鐵欄杆：上下兩條橫桿加密集的立桿 */
  var rail=[];
  function railing(pts,h){var a,b,L,n,t,q;h=h||1.1;
    for(q=0;q<pts.length-1;q++){a=pts[q];b=pts[q+1];L=Math.hypot(b[0]-a[0],b[2]-a[2]);var ry=Math.atan2(b[0]-a[0],b[2]-a[2]);
      [h,.12].forEach(function(y){rail.push(bx(.035,.035,L+.03,{x:(a[0]+b[0])/2,y:(a[1]+b[1])/2+y,z:(a[2]+b[2])/2,ry:ry}));});
      n=Math.max(1,Math.round(L/.12));for(t=0;t<n;t++){var u=(t+.5)/n;rail.push(bx(.018,h,.018,{x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u+h/2,z:a[2]+(b[2]-a[2])*u}));}}
    pts.forEach(function(p,q){rail.push(cy(.02,.02,h,{x:p[0],y:p[1]+h/2,z:p[2]},6));});}
  /* 平台前緣（左段在角落圓弧收回牆邊）、階梯兩側、平台右段 */
  var arc=[];for(i=0;i<=6;i++){var an=(90+i*15)*D;arc.push([-1.9+Math.cos(an)*.6,F,ZP-.6+Math.sin(an)*.6]);}
  railing([[SX0-.05,F,ZP-.03],[-1.9,F,ZP-.03]].concat(arc.slice(1),[[-2.5,F,AZ-.2],[-2.5,F,1.2]]));
  railing([[SX1+.05,F,ZP-.03],[2.5,F,ZP-.03]]);
  railing([[SX0-.05,F,ZP],[SX0-.05,F*.25,ZP+NS*TR-.1]]);railing([[SX1+.05,F,ZP],[SX1+.05,F*.25,ZP+NS*TR-.1]]);
  add(merge(rail),RAIL,0,0,0);
  /* 階梯下方的不鏽鋼 U 形扶手 */
  add(merge([cy(.025,.025,.85,{x:.05,y:.425,z:ZP+NS*TR+.08},8),cy(.025,.025,.85,{x:.45,y:.425,z:ZP+NS*TR+.08},8),cy(.025,.025,.4,{x:.25,y:.85,z:ZP+NS*TR+.08,rz:PI/2},8)]),SS,0,0,0);

  /* ================= 清水模外殼 ================= */
  var L=AX-R;                                      /* 正面直段的半長 */
  /* 側牆與背面：C 形，從正面右端繞到左端 */
  var outer=rr(AX,AZ,R,false),inner=rr(AX-TW,AZ-TW,R-TW,false);
  tex(add(slab(outer.concat(inner.slice().reverse()),HW),CON,0,F,0),conTex);
  /* 正面：開一個上緣圓角的入口 */
  var door=[[-DW,0],[DW,0],[DW,DH-DR]];
  for(i=1;i<=6;i++){var a1=(-90*i/6)*D;door.push([DW-DR+Math.cos(a1)*DR,DH-DR-Math.sin(a1)*DR]);}
  for(i=1;i<=6;i++){var a2=(-90-90*i/6)*D;door.push([-DW+DR+Math.cos(a2)*DR,DH-DR-Math.sin(a2)*DR]);}
  var fs=new T.Shape();fs.moveTo(-L,0);fs.lineTo(L,0);fs.lineTo(L,HW);fs.lineTo(-L,HW);fs.lineTo(-L,0);
  var dp=new T.Path();door.forEach(function(p,q){if(q)dp.lineTo(p[0],p[1]);else dp.moveTo(p[0],p[1]);});fs.holes.push(dp);
  tex(add(new T.ExtrudeGeometry(fs,{depth:TW,bevelEnabled:false}),CON,0,F,AZ-TW),conTex);
  /* 入口內側的淡黃光（門洞的側壁與頂） */
  var rev=new T.Shape();door.forEach(function(p,q){if(q)rev.lineTo(p[0]*1.001,p[1]);else rev.moveTo(p[0],p[1]);});
  var rin=new T.Path();door.forEach(function(p,q){var x=p[0]*.985,y=Math.min(p[1],DH-.012);if(q)rin.lineTo(x,y);else rin.moveTo(x,y);});rev.holes.push(rin);
  lit(add(new T.ExtrudeGeometry(rev,{depth:TW-.02,bevelEnabled:false}),0xf3efd2,0,F+.001,AZ-TW+.01));
  /* 監視器（左前角、背面右角） */
  add(merge([bx(.08,.08,.22,{x:-AX+.25,y:F+HW-.25,z:AZ+.14}),bx(.04,.1,.04,{x:-AX+.25,y:F+HW-.17,z:AZ+.03})]),0xe8e8e4,0,0,0);
  add(merge([bx(.22,.08,.08,{x:AX+.14,y:F+HW-.25,z:-AZ+.35}),bx(.04,.1,.04,{x:AX+.03,y:F+HW-.17,z:-AZ+.35})]),0xe8e8e4,0,0,0);

  /* ================= 屋頂：銅板，圓潤的寄棟形 ================= */
  var RX=AX+.4,RZ=AZ+.4,RR=R+.45,EY=F+HW;          /* 屋頂底緣的半寬、半深、轉角、高度 */
  /* 簷口：銅褐色的封邊帶，下緣微微內收；簷下是深色的平頂 */
  var fas=rr(RX,RZ,RR,true),fasIn=rr(RX-.03,RZ-.03,RR-.03,true);
  roof(add(slab(fas,.26,[fasIn.slice().reverse()]),COP,0,EY-.18,0));
  roof(add(slab(fas,.02,[rr(AX-.02,AZ-.02,R-.02,true).slice().reverse()]),SOFFIT,0,EY-.17,0));
  /* 屋面：一圈一圈往上縮，剖面是外凸的弧線 */
  var prof=[[0,0],[.28,.1],[.55,.27],[.9,.56],[1.3,.9],[1.7,1.17],[2.05,1.36],[2.35,1.45],[2.6,1.49],[2.69,1.495]];
  var rings=prof.map(function(p){return rr(RX-p[0],RZ-p[0],Math.max(.06,RR-p[0]*.3),true,7,2);});
  var M=rings[0].length,pos=[],uv=[],idx=[],vv=0;
  for(i=0;i<rings.length;i++){
    if(i)vv+=Math.hypot(prof[i][0]-prof[i-1][0],prof[i][1]-prof[i-1][1]);
    var per=0,uu=[0];for(j=1;j<=M;j++){var p0=rings[i][j-1],p1=rings[i][j%M];per+=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]);uu.push(per);}
    for(j=0;j<=M;j++){var pt=rings[i][j%M];pos.push(pt[0],EY+.08+prof[i][1],pt[1]);uv.push(uu[j],vv);}}
  for(i=0;i<rings.length-1;i++)for(j=0;j<M;j++){var a0=i*(M+1)+j,b0=a0+M+1;idx.push(a0,a0+1,b0,a0+1,b0+1,b0);}
  var top=pos.length/3;pos.push(0,EY+.08+1.5,0);uv.push(0,vv+.05);
  for(j=0;j<M;j++){var c0=(rings.length-1)*(M+1)+j;idx.push(c0,c0+1,top);}
  var rg=new T.BufferGeometry();rg.setAttribute("position",new T.Float32BufferAttribute(pos,3));rg.setAttribute("uv",new T.Float32BufferAttribute(uv,2));
  rg.setIndex(idx);rg.computeVertexNormals();
  roof(tex(add(rg,ROOF,0,0,0),roofTex));
  /* 屋面最下一圈的銅褐色收邊 */
  roof(add(slab(rr(RX-.01,RZ-.01,RR,true),.1,[rr(RX-.2,RZ-.2,RR-.05,true).slice().reverse()]),COP,0,EY+.06,0));

  /* ================= 內部 ================= */
  var Y=F+.001,IX=AX-TW,IZ=AZ-TW;
  var inLoop=rr(IX,IZ,R-TW,true);
  add(slab(inLoop,.02),FLOOR,0,F,0);
  /* 內牆面：沿外牆內側一層薄的淡綠色板，正面也留出入口 */
  var lin=[],mint=[],door2=[],wh=[],ss=[],grey=[],mir=[];
  lit(add(slab(inner.concat(rr(IX-.012,IZ-.012,R-TW-.012,false).reverse()),HC),MINT,0,Y,0),0x6d7d6a);
  var fl=new T.Shape();fl.moveTo(-L,0);fl.lineTo(L,0);fl.lineTo(L,HC);fl.lineTo(-L,HC);fl.lineTo(-L,0);
  var fh=new T.Path();door.forEach(function(p,q){if(q)fh.lineTo(p[0],Math.min(p[1],HC-.05));else fh.moveTo(p[0],p[1]);});fl.holes.push(fh);
  lit(add(new T.ExtrudeGeometry(fl,{depth:.012,bevelEnabled:false}),MINT,0,Y,IZ-.012),0x6d7d6a);
  /* 天花板（可掀）與周邊的間接照明帶 */
  roof(add(slab(inLoop,.03),CEIL,0,F+HC,0));
  var cove=add(slab(rr(IX-.012,IZ-.012,R-TW-.012,true),.03,[rr(IX-.06,IZ-.06,R-TW-.06,true).slice().reverse()]),0xfff4d6,0,F+HC-.04,0,{glow:WARM});
  if(!night){cove.material.emissive=new T.Color(0xbfb89c);}roof(cove);
  var dl=[[0,2.3],[-1.6,2.2],[1.6,2.2],[-1.65,.2],[-1.7,-2],[1.68,.2],[1.68,-2],[.25,0]].map(function(p){return cy(.07,.07,.012,{x:p[0],y:F+HC-.008,z:p[1]},12);});
  roof(add(merge(dl),0xfffbe8,0,0,0,{glow:0xfff1c4}));

  /* 隔間牆（到天花板）。座標由平面牌換算 */
  var ZA=1.3,ZB=-1.18,ZC=-2.25,ZE=-IZ,XA=-.71,XB=1.24,XM=-1.3;
  var vest=[wall(-.5,IZ,-.5,2.25,HC,.1,Y),wall(.5,IZ,.5,2.25,HC,.1,Y)];          /* 入口兩側的屏風牆 */
  mint.push(
    wall(-1.36,ZA,XA,ZA,HC,.12,Y),                                                    /* 小便斗前的遮擋牆 */
    wall(XB,ZA,.5,ZA,HC,.12,Y),wall(XA,ZA,-.5,ZA,HC,.12,Y),
    wall(XA,ZA,XA,ZB,HC,.12,Y),wall(XB,ZA,XB,ZB,HC,.12,Y),wall(XM,ZB,XB,ZB,HC,.12,Y), /* 無障礙廁所兩側與背面 */
    wall(0,ZB,0,ZE,HC,.1,Y),wall(XM,ZC,XB,ZC,HC,.1,Y),                                /* 後段四間的中牆與橫牆 */
    wall(XM,ZB,XM,-1.42,HC,.1,Y),wall(XM,-2.08,XM,-2.47,HC,.1,Y),wall(XM,-2.97,XM,ZE,HC,.1,Y),
    wall(XB,ZB,XB,-1.38,HC,.1,Y),wall(XB,-2.04,XB,-2.45,HC,.1,Y),wall(XB,-3.0,XB,ZE,HC,.1,Y),
    wall(XM,-1.42,XM,-2.08,HC-2.05,.1,Y+2.05),wall(XM,-2.47,XM,-2.97,HC-2.05,.1,Y+2.05),
    wall(XB,-1.38,XB,-2.04,HC-2.05,.1,Y+2.05),wall(XB,-2.45,XB,-3.0,HC-2.05,.1,Y+2.05));
  vest.push(wall(-.5,ZA,-.45,ZA,HC,.12,Y),wall(.45,ZA,.5,ZA,HC,.12,Y),wall(-.45,ZA,.45,ZA,HC-2.2,.12,Y+2.2));   /* 無障礙廁所正面（中間是門） */
  /* 門扇（關著）與門邊的按鈕 */
  vest.push(bx(.9,2.2,.04,{x:0,y:Y+1.1,z:ZA+.07}));door2.push(bx(.04,2.04,.66,{x:XM-.06,y:Y+1.02,z:-1.75}),bx(.04,2.04,.5,{x:XM-.06,y:Y+1.02,z:-2.72}),
    bx(.04,2.04,.66,{x:XB+.06,y:Y+1.02,z:-1.71}),bx(.04,2.04,.55,{x:XB+.06,y:Y+1.02,z:-2.72}));
  ss.push(bx(.1,.3,.02,{x:-.53,y:Y+1.05,z:ZA+.07}));

  /* 衛生設備 */
  function urinal(x,z,ry,bar){var c=Math.cos(ry),s=Math.sin(ry);
    wh.push(bx(.34,.82,.12,{x:x+s*.06,y:Y+.68,z:z+c*.06,ry:ry}),bx(.06,.7,.24,{x:x+s*.2-c*.14,y:Y+.62,z:z+c*.2+s*.14,ry:ry}),bx(.06,.7,.24,{x:x+s*.2+c*.14,y:Y+.62,z:z+c*.2-s*.14,ry:ry}),
      cy(.17,.12,.16,{x:x+s*.18,y:Y+.3,z:z+c*.18,ry:ry,s:[1,1,.8]},12),bx(.34,.08,.12,{x:x+s*.06,y:Y+1.12,z:z+c*.06,ry:ry}));
    ss.push(bx(.16,.16,.02,{x:x+s*.01,y:Y+1.45,z:z+c*.01,ry:ry}),cy(.015,.015,.22,{x:x+s*.1,y:Y+1.12,z:z+c*.1,ry:ry,rx:PI/2-ry*0},6));
    if(bar){[[-.32,.4],[.32,.4]].forEach(function(b){ss.push(cy(.018,.018,.6,{x:x+s*.35+c*b[0],y:Y+.85,z:z+c*.35-s*b[0],ry:ry,rx:PI/2},6));});
      ss.push(cy(.018,.018,.66,{x:x+s*.6,y:Y+1.15,z:z+c*.6,ry:ry,rz:PI/2},6));}}
  function toilet(x,z,ry,s){s=s||1;var c=Math.cos(ry),sn=Math.sin(ry);
    wh.push(cy(.19*s,.14*s,.36*s,{x:x+sn*.2,y:Y+.18*s,z:z+c*.2,ry:ry,s:[1,1,1.4]},12),cy(.2*s,.2*s,.04*s,{x:x+sn*.2,y:Y+.38*s,z:z+c*.2,ry:ry,s:[1,1,1.4]},12),
      bx(.38*s,.12*s,.12*s,{x:x-sn*.03,y:Y+.6*s,z:z-c*.03,ry:ry}));}
  function basin(x,z,ry){var c=Math.cos(ry),s=Math.sin(ry);
    wh.push(bx(.5,.18,.38,{x:x+s*.2,y:Y+.76,z:z+c*.2,ry:ry}));grey.push(cy(.05,.05,.62,{x:x+s*.16,y:Y+.36,z:z+c*.16},6),bx(.14,.14,.06,{x:x+s*.04,y:Y+.66,z:z+c*.04,ry:ry}));
    ss.push(cy(.015,.015,.12,{x:x+s*.07,y:Y+.92,z:z+c*.07},6));mir.push(bx(.55,.65,.015,{x:x+s*.01,y:Y+1.5,z:z+c*.01,ry:ry}));}
  /* 男廁：入口端的洗手台（正對走廊盡頭）、遮擋牆後的兩座小便斗（靠外的一座有扶手） */
  basin(-1.3,IZ-.01,PI);
  urinal(XA-.06,.45,-PI/2,false);urinal(XA-.06,-.45,-PI/2,true);
  /* 女廁：洗手台 */
  basin(1.65,IZ-.01,PI);
  /* 後段：男廁隔間（兒童座椅）、設備間、女廁兩間（高齡孕婦優先、兒童座椅） */
  toilet(-.65,ZE,0);toilet(.62,-1.25,PI,1);toilet(.62,ZE,0);
  wh.push(bx(.36,.5,.28,{x:-1.05,y:Y+.9,z:-1.3}),bx(.36,.5,.28,{x:.95,y:Y+.9,z:ZE+.18}));    /* 牆上的兒童座椅 */
  grey.push(bx(1.1,1.6,.5,{x:-.65,y:Y+.8,z:-2.75}),bx(.4,1.1,.4,{x:-.3,y:Y+.55,z:-2.4}));   /* 設備間裡的機櫃 */
  /* 無障礙廁所：馬桶與扶手、造口沖洗槽、洗手台與鏡、折疊尿布台、更衣板 */
  toilet(.55,ZB+.06,0);
  ss.push(cy(.018,.018,.7,{x:.2,y:Y+.72,z:ZB+.45,rx:PI/2},6),cy(.018,.018,.7,{x:.9,y:Y+.72,z:ZB+.45,rx:PI/2},6),cy(.018,.018,.7,{x:XB-.07,y:Y+1.2,z:ZB+.6},6));
  wh.push(bx(.55,.25,.38,{x:XA+.25+.2,y:Y+.75,z:ZB+.25}),bx(.5,.16,.42,{x:XB-.25,y:Y+.76,z:.5}),bx(.06,.6,.9,{x:XA+.1,y:Y+1.2,z:.35}),bx(.9,.04,.5,{x:.1,y:Y+.25,z:ZA-.33}));
  mir.push(bx(.015,.7,.55,{x:XB-.07,y:Y+1.45,z:.5}));
  grey.push(cy(.05,.05,.6,{x:XB-.2,y:Y+.36,z:.5},6));
  add(merge(mint),MINT,0,0,0);var vm=lit(add(merge(vest),VEST,0,0,0),WARM);if(!night)vm.material.emissive=new T.Color(0x5a5236);add(merge(door2),MINT2,0,0,0);add(merge(wh),WH,0,0,0);add(merge(ss),SS,0,0,0);
  add(merge(grey),0x8e9592,0,0,0);add(merge(mir),0xbfd0d4,0,0,0);
}});
