/* 第 5 番　西參道｜藤本壯介（2023.3）
   狀態：外觀完成（第一輪）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z（多功能廁所門、拱口與洗手台那一側）。
   整座實際約 13.4 × 4.2 公尺，外接圓半徑約 6.8 公尺，超出範圍圓，等比例縮小為 0.73 倍（SC）。

   設計概念「器・泉」：一圈白色的牆像一只器皿，中央大幅下凹成大家圍著洗手的水場（5 個水龍頭，高低不一）。

   依據：
   - Xian 的現場照片 20 張（白天外觀四個方向、走道、男廁前室與內部、洗手台、觸知平面牌、設計者牌）。
   - 現場觸知平面牌：多功能廁所在「現在地」那一端，往裡依序是女廁、男廁。
   - 這一輪沒有平面圖（論文平面圖第 1 頁）可對照，平面形狀依照片推估。

   尺寸都是估的：
   - 全長 13.4、寬 4.2：依地磚、門寬（約 0.95）與騎腳踏車的路人估。
   - 高端（多功能廁所）3.1；洗手台最低處約 0.8；另一端捲起約 2.6；背面牆 2.7。
   - 男女廁量體深 1.9、高 2.65；走道寬約 1.1 到 1.5。

   代表性特徵：牆頂從高端斜降成洗手台、再在另一端捲起並開一個橢圓洞（整圈牆用一條連續曲面做）。

   沒有做：夜晚的特別亮法（這批沒有夜間照片；現場室內是牆頂四周的暖色間接光、洗手台下方有腳邊燈）、
   內部衛生設備、洗手台的凹槽斷面、標誌與牌面（規格：不放標誌）、周邊鋪面與植栽。 */
ToiletKit.register(5,{name:"西參道",by:"藤本壯介",level:"外觀完成",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI;
  var SC=.73,A=6.6,B=1.9,KB=.03,N=520;             /* 縮放、平面半長、半寬、彎度、外圈牆取樣數 */
  function ss(a,b,x){var t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function bend(x){return -KB*(x*x-A*A/3);}               /* 平面微彎，像一根香蕉 */
  function zLoop(x,side){var q=Math.min(1,Math.abs(x/A));return side*B*Math.pow(1-Math.pow(q,4),.25)+bend(x);}

  /* 牆頂高度：正面從高端斜降到洗手台、再捲起；背面維持較高 */
  function dipH(x){return .8+.05*Math.pow((x-1.1)/2.3,2);}
  function hFront(x){if(x<=-3.6)return 3.1;if(x<=-1.2)return lerp(3.1,dipH(-1.2),ss(-3.6,-1.2,x));if(x<=3.4)return dipH(x);return lerp(dipH(3.4),2.6,ss(3.4,5.9,x));}
  function hBack(x){return x<=3.4?lerp(3.1,2.7,ss(-3.6,-2.2,x)):lerp(2.7,2.6,ss(3.4,5.9,x));}

  /* 開口：每一個開口在牆上某一點回傳它的上下緣 [y0,y1]，沒有開口回傳 null */
  var E=1e-6;
  function arch(x,c){var d=Math.abs(x-c);return d<=.4+E?[0,1.95+Math.sqrt(Math.max(0,.16-d*d))]:null;}
  function loopHole(x,zr){
    if(zr>.8*B){if(x>=-6.1-E&&x<=-5.15+E)return[0,2.2];return arch(x,-4.15);}   /* 多功能廁所門、拱口 */
    if(zr<-.8*B)return arch(x,-4.15);                                            /* 背面拱口 */
    if(x>A-.6){var du=(zr-.2)/.55;if(Math.abs(du)<1){var dy=.6*Math.sqrt(1-du*du);return[1.6-dy,1.6+dy];}}   /* 捲起端的橢圓洞 */
    return null;}
  function rdoor(x,c){var d=Math.abs(x-c);if(d>.45+E)return null;return[0,d<=.15?2.05:1.75+Math.sqrt(Math.max(0,.09-Math.pow(Math.min(d,.45)-.15,2)))];}
  function boothHole(x){return rdoor(x,-1)||rdoor(x,1.6);}
  /* 在中心線上插入開口垂直邊的那一點，讓門邊是直的 */
  function insert(P,closed,cuts){cuts.forEach(function(c){for(var q=0;q<(closed?P.length:P.length-1);q++){var a=P[q],b=P[(q+1)%P.length];
    if((a[0]-c[0])*(b[0]-c[0])<0&&c[1](a)&&c[1](b)){var f=(c[0]-a[0])/(b[0]-a[0]);P.splice(q+1,0,[c[0],lerp(a[1],b[1],f)]);return;}}});return P;}

  /* 一道牆：沿中心線取樣，外面、裡面、牆頂三片曲面；開口處只留上下兩段 */
  function wall(P,closed,want,offFn,hFn,holeFn){
    var n=P.length,i,a,b,nrm=[],O=[],I=[],H=[],HO=[];
    for(i=0;i<n;i++){var p=P[(i-1+n)%n],q=P[(i+1)%n];if(!closed){p=P[Math.max(0,i-1)];q=P[Math.min(n-1,i+1)];}
      var tx=q[0]-p[0],tz=q[1]-p[1],L=Math.hypot(tx,tz),nx=tz/L,nz=-tx/L,w=want(P[i]);
      if(nx*w[0]+nz*w[1]<0){nx=-nx;nz=-nz;}nrm.push([nx,nz]);
      var o=offFn(P[i]);O.push([P[i][0]+nx*o[0],P[i][1]+nz*o[0]]);I.push([P[i][0]+nx*o[1],P[i][1]+nz*o[1]]);
      H.push(hFn(P[i]));HO.push(holeFn(P[i][0],P[i][1]-bend(P[i][0])));}
    var S=closed?n:n-1;
    function surf(F,out){var pos=[],idx=[],col=[];
      for(i=0;i<n;i++){var c={b:pos.length/3};pos.push(F[i][0]*SC,0,F[i][1]*SC);
        if(HO[i]){c.y0=pos.length/3;pos.push(F[i][0]*SC,HO[i][0]*SC,F[i][1]*SC);c.y1=pos.length/3;pos.push(F[i][0]*SC,HO[i][1]*SC,F[i][1]*SC);}
        c.t=pos.length/3;pos.push(F[i][0]*SC,H[i]*SC,F[i][1]*SC);col.push(c);}
      function tri(x,y,z){idx.push(x,y,z);}
      for(i=0;i<S;i++){var A_=col[i],B_=col[(i+1)%n];
        if(A_.y0===undefined&&B_.y0===undefined){tri(A_.b,B_.b,B_.t);tri(A_.b,B_.t,A_.t);}
        else if(A_.y0!==undefined&&B_.y0!==undefined){if(HO[i][0]>0||HO[(i+1)%n][0]>0){tri(A_.b,B_.b,B_.y0);tri(A_.b,B_.y0,A_.y0);}tri(A_.y1,B_.y1,B_.t);tri(A_.y1,B_.t,A_.t);}
        else if(A_.y0!==undefined){tri(A_.b,B_.b,A_.y0);tri(A_.y0,B_.b,B_.t);tri(A_.y0,B_.t,A_.y1);tri(A_.y1,B_.t,A_.t);}
        else{tri(A_.b,B_.b,B_.y0);tri(A_.b,B_.y0,A_.t);tri(A_.t,B_.y0,B_.y1);tri(A_.t,B_.y1,B_.t);}}
      /* 面的方向：外面朝外、裡面朝內 */
      var p0=col[0].b*3,p1=col[1].b*3,ux=pos[p1]-pos[p0],uz=pos[p1+2]-pos[p0+2];
      if((-uz*nrm[0][0]+ux*nrm[0][1]>0)!==out)for(i=0;i<idx.length;i+=3){var t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}
      var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(g,WH,0,0,0);}
    surf(O,true);surf(I,false);
    var pos=[],idx=[];for(i=0;i<n;i++)pos.push(O[i][0]*SC,H[i]*SC,O[i][1]*SC,I[i][0]*SC,H[i]*SC,I[i][1]*SC);
    for(i=0;i<S;i++){a=2*i;b=2*((i+1)%n);idx.push(a,a+1,b+1,a,b+1,b);}
    var ex=pos[3]-pos[0],ez=pos[5]-pos[2],fx=pos[6]-pos[0],fz=pos[8]-pos[2];if(ez*fx-ex*fz<0)for(i=0;i<idx.length;i+=3){var t=idx[i+1];idx[i+1]=idx[i+2];idx[i+2]=t;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();add(g,WH,0,0,0);
    return{P:P,O:O,N:nrm,H:H};}

  /* 外圈牆的中心線：超橢圓加微彎，依弧長重新取樣 */
  var D=[],i,L=[0];for(i=0;i<2000;i++){var th=i/2000*2*PI,c=Math.cos(th),s=Math.sin(th);
    var x=A*Math.sign(c)*Math.pow(Math.abs(c),.5);D.push([x,B*Math.sign(s)*Math.pow(Math.abs(s),.5)+bend(x)]);
    if(i)L.push(L[i-1]+Math.hypot(D[i][0]-D[i-1][0],D[i][1]-D[i-1][1]));}
  var tot=L[1999]+Math.hypot(D[0][0]-D[1999][0],D[0][1]-D[1999][1]),P=[],m=0;
  for(i=0;i<N;i++){var want=i/N*tot;while(m<1998&&L[m+1]<want)m++;var f=(want-L[m])/(L[m+1]-L[m]||1);P.push([lerp(D[m][0],D[m+1][0],f),lerp(D[m][1],D[m+1][1],f)]);}
  function zr(p){return p[1]-bend(p[0]);}
  function front(p){return zr(p)>0;}function back(p){return zr(p)<0;}
  insert(P,true,[[-6.1,front],[-5.15,front],[-4.55,front],[-3.75,front],[-4.55,back],[-3.75,back]]);
  var loop=wall(P,true,function(p){return[p[0]/A*.3,zr(p)];},
    function(p){var w=ss(.5*B,.8*B,zr(p))*ss(-1.6,-.8,p[0])*(1-ss(3.4,4.2,p[0]));return[.11,.11-.22-.36*w];},   /* 洗手台段牆加厚成台面 */
    function(p){return lerp(hBack(p[0]),hFront(p[0]),ss(-.6*B,.6*B,zr(p)));},loopHole);

  /* 男女廁量體：正面一道牆（門洞朝走道）、隔牆、平屋頂 */
  var BP=[];for(i=0;i<=175;i++){var x=-3.6+i*.04;BP.push([x,zLoop(x,-1)+.11+1.9+.1]);}
  insert(BP,false,[[-1.45,back],[-.55,back],[1.15,back],[2.05,back]].map(function(c){return[c[0],function(){return true;}];}));
  var bw=wall(BP,false,function(){return[0,1];},function(){return[.1,-.1];},function(){return 2.65;},boothHole);
  function across(x,z0,z1,h){var s=-2*KB*x,ry=-Math.atan(s);k.box(.18*SC,h*SC,(z1-z0)*SC,WH,x*SC,h/2*SC,(z0+z1)/2*SC,{ry:ry});}
  across(-3.6,zLoop(-3.6,-1)+.11,BP[0][1]+.1,2.65);across(.3,zLoop(.3,-1)+.11,zLoop(.3,-1)+2.11,2.65);across(3.4,zLoop(3.4,-1)+.11,BP[175][1]+.1,2.65);
  across(-4.6,zLoop(-4.6,-1)+.11,zLoop(-4.6,1)-.11,3.1);                     /* 多功能廁所與拱口通道之間的牆 */
  function roof(pts,top){var sh=new T.Shape();sh.moveTo(pts[0][0]*SC,pts[0][1]*SC);for(var q=1;q<pts.length;q++)sh.lineTo(pts[q][0]*SC,pts[q][1]*SC);
    add(new T.ExtrudeGeometry(sh,{depth:.12*SC,bevelEnabled:false}),WH,0,top*SC,0,{rx:PI/2});}
  var R=[];for(i=0;i<=14;i++){var x=-3.6+i*.5;R.push([x,zLoop(x,-1)+.11]);}for(i=14;i>=0;i--){var x=-3.6+i*.5;R.push([x,zLoop(x,-1)+2.11]);}roof(R,2.72);
  R=[];for(i=0;i<=12;i++){var x=-3.6-i*.24;R.push([x,zLoop(x,-1)+.11]);}for(i=12;i>=0;i--){var x=-3.6-i*.24;R.push([x,zLoop(x,1)-.11]);}roof(R,3.08);

  /* 依外圈牆正面的 x 找位置與法線 */
  function at(x,side){var best=0,d=1e9;for(var q=0;q<P.length;q++){var p=P[q];if((zr(p)>0)!==(side>0))continue;var e=Math.abs(p[0]-x);if(e<d){d=e;best=q;}}
    return{o:loop.O[best],n:loop.N[best],h:loop.H[best],ry:-Math.atan2(-loop.N[best][0],loop.N[best][1])};}
  /* 多功能廁所的門（內縮）與門上的小雨庇 */
  var d=at(-5.62,1);k.box(.95*SC,2.15*SC,.05*SC,0xe9e6df,(d.o[0]-d.n[0]*.14)*SC,1.075*SC,(d.o[1]-d.n[1]*.14)*SC,{ry:d.ry});
  k.box(1.15*SC,.05*SC,.3*SC,WH,(d.o[0]+d.n[0]*.15)*SC,2.32*SC,(d.o[1]+d.n[1]*.15)*SC,{ry:d.ry});
  /* 洗手台：5 個水龍頭，高低跟著台面 */
  var CR=0xc3c7cb;[0,.75,1.5,2.25,3].forEach(function(x){var e=at(x,1),px=e.o[0]-e.n[0]*.3,pz=e.o[1]-e.n[1]*.3;
    k.cyl(.022*SC,.03*SC,.24*SC,CR,px*SC,(e.h+.12)*SC,pz*SC,null,10);
    k.box(.03*SC,.03*SC,.13*SC,CR,(px-e.n[0]*.06)*SC,(e.h+.23)*SC,(pz-e.n[1]*.06)*SC,{ry:e.ry});});
  /* 台面上的橄欖樹與白色卵石 */
  var e=at(-.55,1),px=e.o[0]-e.n[0]*.3,pz=e.o[1]-e.n[1]*.3;
  k.cyl(.27*SC,.27*SC,.05*SC,0xe2e0da,px*SC,(e.h+.01)*SC,pz*SC,null,20);
  k.cyl(.035*SC,.06*SC,1.3*SC,0x7b746a,px*SC,(e.h+.65)*SC,pz*SC,null,8);
  [[0,1.6,0,.3],[.22,1.35,.12,.24],[-.2,1.42,-.1,.25],[.05,1.9,-.05,.22],[-.1,1.15,.15,.2]].forEach(function(b){
    add(new T.IcosahedronGeometry(b[3]*SC,0),0x8f9a80,(px+b[0])*SC,(e.h+b[1])*SC,(pz+b[2])*SC);});
}});
