/* 第 12 番　鍋島松濤公園「森のコミチ」｜隈研吾
   狀態：含內部（第二輪加細）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（公園步道側）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 10 張（步道側正面三張、主階梯與無障礙廁所入口兩張、
     階梯上方通往雙門小便斗間的小徑一張、無障礙廁所內部兩張、仰角一張）。
   - 公開資料：五棟分開的小屋以階梯小徑相連；外裝是隨機角度的耳付吉野杉；
     RC 造平屋，建築面積合計 24.19 平方公尺；兩間相鄰的小便斗間；
     一間「だれでもトイレ」（輪椅、嬰兒、造口設備），內裝用相模原津久井產的櫻、枹櫟。

   尺寸都是估的（這一輪沒有平面圖 15 號可對，配置依照片推估）：
   - 門寬 0.8、無障礙門 0.9、門高 2.1 當比例尺；小屋牆高 2.6，木板頂端 2.9 到 3.7。
   - 後半部的平台比步道高 0.9 公尺（六階、每階 0.15）。
   - 五棟的位置與大小：無障礙廁所在主階梯右側、平地進出；左前兩棟與後方兩棟在平台上；
     最後面是雙門的小便斗間。建築面積合計約 22 平方公尺，與公開的 24.19 接近。

   可以掀開的部位：屋頂與天花板的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   沒有做：
   - 門旁的直排使用者圖示與牌面文字（規格：不放標誌與圖示）。
   - 無障礙廁所以外的四間沒有內部照片：設備依公開資料推估，內牆顏色是猜的。
   - 夜晚依 Xian 提供的兩張夜間實景（階梯小徑、轉角與階梯）：杉木板被植栽裡的地燈由下往上打亮，
     越往上越暗；小徑砂石地面與門口有暖光；植栽被照亮；地面與階梯平台上有白色圓環（白天照片看不到，當成夜間才亮的環形地燈）。
     地燈與圓環的數量、位置是照兩張照片的範圍推到全座的。
   - 木板的耳邊（樹皮邊）只用長短、寬窄與傾角表現；植栽是靜止的簡化形體。 */
ToiletKit.register(12,{name:"鍋島松濤公園",by:"隈研吾",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,night=k.night;
  var PL=.9,H=2.6,TW=.15;                  /* 平台高、小屋牆高、RC 牆厚 */
  var CORE=0x5e5b56,DOOR=0x66645f,STEEL=0x3f3e3b,STEP=0x6d6c69,GRAVEL=0xcbc5b8,PATH=0xa7a49d;
  var FLOOR=0x8f8d89,GREEN=0xa9b57c,WARM=0xffd98a,MIRROR=0xbfcdd3;
  var CEDAR=[0xbcb5a6,0xa9a191,0xc8c2b4,0xcdbd98];               /* 風化的灰杉、新換的黃杉 */
  var LOG=[0xd9ab70,0xc48f56,0x9a6a40];
  var tag=k.tag||function(m){return m;};
  var seed=12;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 小工具（同第 1 番） ---------- */
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,i,p,off=0,a;for(i=0;i<list.length;i++)n+=list[i].attributes.position.array.length;
    a=new Float32Array(n);for(i=0;i<list.length;i++){p=list[i].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function dim(m){if(night)m.material.color.multiplyScalar(.5);return m;}
  /* 夜晚的杉木板：依世界高度給 uv，配一張下亮上暗的發光貼圖＝植栽裡的地燈往上打 */
  function upLit(m,y0,y1){if(!night||typeof document==="undefined")return m;var g=m.geometry,p=g.attributes.position.array,n=p.length/3,uv=new Float32Array(n*2),i;
    for(i=0;i<n;i++){uv[i*2]=.5;uv[i*2+1]=Math.max(0,Math.min(1,(p[i*3+1]-y0)/(y1-y0)));}
    g.setAttribute("uv",new T.BufferAttribute(uv,2));
    var c=document.createElement("canvas");c.width=4;c.height=128;var x=c.getContext("2d"),gr=x.createLinearGradient(0,128,0,0);
    gr.addColorStop(0,"#c9813d");gr.addColorStop(.25,"#9a5f2c");gr.addColorStop(.6,"#3e2a1a");gr.addColorStop(1,"#17110c");x.fillStyle=gr;x.fillRect(0,0,4,128);
    m.material.color.multiplyScalar(.35);m.material.emissive=new T.Color(0xffffff);m.material.emissiveMap=new T.CanvasTexture(c);m.material.emissiveIntensity=1;m.material.needsUpdate=true;return m;}
  function slab(pts,h){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||16),o);}
  function put(g,c,o){return add(g,c,0,0,0,o);}
  function roof(m){m.userData.roof=true;m.name="roof";return m;}
  function rect(x0,x1,z0,z1,y0,y1){return bx(x1-x0,y1-y0,z1-z0,{x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2});}

  /* 收集清單：最後每一類合併成一個零件，控制零件數 */
  var core=[],door=[],steel=[],roofs=[],ceil=[],ceilG=[],floor=[],gravel=[],steps=[],white=[],fix=[],mirror=[];
  var lining={},boards=[[],[],[],[]],logs=[[],[],[]],leaf=[[],[],[]],trunk=[],lights=[],pools=[];
  function lin(c){return lining[c]||(lining[c]=[]);}

  /* ---------- 小屋：RC 牆（外深灰、內襯一層內裝色），開口自動留出 ---------- */
  /* ops：{f:"s"前 "n"後 "e"右 "w"左, c:沿牆中心, w:寬, h:高, sill:窗台高} */
  function hut(x0,x1,z0,z1,y0,inner,ops,ceilColor){
    var F={s:{a0:x0,a1:x1,z:z1,ax:"x",n:1},n:{a0:x0,a1:x1,z:z0,ax:"x",n:-1},
           e:{a0:z0,a1:z1,x:x1,ax:"z",n:1},w:{a0:z0,a1:z1,x:x0,ax:"z",n:-1}};
    Object.keys(F).forEach(function(f){
      var fc=F[f],list=ops.filter(function(o){return o.f===f;}).sort(function(a,b){return a.c-b.c;}),cur=fc.a0,pcs=[];
      list.forEach(function(o){var s0=o.c-o.w/2,s1=o.c+o.w/2;
        if(s0>cur)pcs.push([cur,s0,0,H]);
        pcs.push([s0,s1,(o.sill||0)+o.h,H]);if(o.sill)pcs.push([s0,s1,0,o.sill]);cur=s1;});
      if(fc.a1>cur)pcs.push([cur,fc.a1,0,H]);
      pcs.forEach(function(p){
        var L=p[1]-p[0],m=(p[0]+p[1])/2,yy=y0+(p[2]+p[3])/2,hh=p[3]-p[2];
        if(fc.ax==="x"){core.push(bx(L,hh,TW,{x:m,y:yy,z:fc.z-fc.n*TW/2}));
          lin(inner).push(bx(L,hh,.02,{x:m,y:yy,z:fc.z-fc.n*(TW+.011)}));}
        else{core.push(bx(TW,hh,L,{x:fc.x-fc.n*TW/2,y:yy,z:m}));
          lin(inner).push(bx(.02,hh,L,{x:fc.x-fc.n*(TW+.011),y:yy,z:m}));}
      });
      /* 門：關著的深灰鋼門＋門頂薄鋼板雨遮＋一盞小筒燈；窗：鏡面玻璃 */
      list.forEach(function(o){
        var dx=fc.ax==="x",pos=dx?fc.z:fc.x,n=fc.n;
        function P(a,y,d){return dx?{x:a,y:y,z:pos+n*d}:{x:pos+n*d,y:y,z:a};}
        if(o.sill){mirror.push(tf(new T.BoxGeometry(dx?o.w:.02,o.h,dx?.02:o.w),P(o.c,y0+o.sill+o.h/2,-TW/2)));return;}
        var leaves=o.two?[[o.c-o.w/4,o.w/2-.01],[o.c+o.w/4,o.w/2-.01]]:[[o.c,o.w]];
        leaves.forEach(function(l){door.push(tf(new T.BoxGeometry(dx?l[1]:.05,o.h,dx?.05:l[1]),P(l[0],y0+o.h/2,-.05)));
          steel.push(cy(.012,.012,.14,{x:P(l[0]+l[1]*.36,0,0).x,y:y0+1.0,z:P(l[0]+l[1]*.36,0,0).z,rz:dx?PI/2:0,rx:dx?0:PI/2},6));});
        steel.push(tf(new T.BoxGeometry(dx?o.w+.3:.42,.02,dx?.42:o.w+.3),P(o.c,y0+o.h+.06,.13)));
        lights.push(cy(.04,.04,.14,P(o.c+o.w/2+.08,y0+o.h+.2,.12),10));
        pools.push(cy(.62,.62,.01,P(o.c,y0+.012,.5),24));
        floor.push(tf(new T.BoxGeometry(dx?o.w:TW,.02,dx?TW:o.w),P(o.c,y0+.01,-TW/2)));
      });
    });
    floor.push(rect(x0+TW,x1-TW,z0+TW,z1-TW,y0,y0+.02));
    roofs.push(rect(x0-.06,x1+.06,z0-.06,z1+.06,y0+H,y0+H+.12));
    (ceilColor?ceilG:ceil).push(rect(x0+TW,x1-TW,z0+TW,z1-TW,y0+H-.03,y0+H-.01));
  }

  /* ---------- 杉木板外皮：長短、寬窄、前後兩層、傾角都不一樣 ---------- */
  /* 沿 (ax,az)→(bx,bz) 排一道；n 是朝外的法線；y0 底、top 平均頂高；
     o.gaps：[[起,迄,底高]] 這段只在底高以上放板（門洞）；o.yb(s)：底高隨位置變（階梯旁） */
  function clad(ax,az,bx_,bz,nx,nz,y0,top,o){
    o=o||{};var dx=bx_-ax,dz=bz-az,L=Math.sqrt(dx*dx+dz*dz),ux=dx/L,uz=dz/L,ry=Math.atan2(-uz,ux),s=.02;
    while(s<L-.08){
      var w=.13+rnd()*.22,c=s+w/2,b=o.yb?o.yb(c):y0,t=top+(rnd()-.35)*.75,d=.05+(rnd()<.45?.08:0)+rnd()*.04,i;
      if(o.top)t=o.top(c)+(rnd()-.4)*.4;
      if(o.gaps)for(i=0;i<o.gaps.length;i++)if(c>o.gaps[i][0]-.05&&c<o.gaps[i][1]+.05)b=Math.max(b,o.gaps[i][2]);
      if(rnd()<.25&&!o.yb)b+=rnd()*.45;
      var pieces=[];
      if(t-b>1.3&&rnd()<.7){var cut=b+(t-b)*(.3+rnd()*.45);pieces.push([b,cut-.03-rnd()*.18]);pieces.push([cut,t]);}
      else pieces.push([b,t]);
      pieces.forEach(function(p,j){var h=p[1]-p[0];if(h<.25)return;
        var tilt=(rnd()-.5)*(rnd()<.14?.2:.08),dd=d+(j?.035*(rnd()<.5?1:-1):0);
        boards[rnd()<.12?3:Math.floor(rnd()*3)].push(bx(w,h,.045,{x:ax+ux*c+nx*dd,y:(p[0]+p[1])/2,z:az+uz*c+nz*dd,ry:ry,rz:tilt}));});
      s+=w*(.85+rnd()*.6);
    }
    /* 板後的深色鋼橫料（照片裡掛木板的托架） */
    if(!o.noRail)[y0+.45,top-.75].forEach(function(y){if(y>y0+.2)steel.push(bx(L,.05,.03,{x:(ax+bx_)/2+nx*.03,y:y,z:(az+bz)/2+nz*.03,ry:ry}));});
  }

  /* ================= 地形：步道、平台、兩道階梯 ================= */
  gravel.push(tf(slab([[-4.3,1.0],[.75,1.0],[.75,-3.6],[-3.3,-3.6],[-4.3,-2.8]],PL),{}));
  core.push(tf(slab([[-4.3,1.05],[.75,1.05],[.75,1.0],[-4.3,1.0]],PL-.01),{}));
  floor.push(rect(.75,2.45,.4,2.7,0,.02));                       /* 無障礙廁所前的砂石前庭 */
  [[-.6,.6],[-2.85,-2.05]].forEach(function(r){var i;            /* 六階、每階 0.15 × 0.27，鋼板踢腳 */
    for(i=1;i<=6;i++){steps.push(rect(r[0],r[1],1.0,2.62-.27*(i-1),0,.15*i));
      steel.push(rect(r[0],r[1],2.62-.27*(i-1)-.004,2.62-.27*(i-1)+.004,.15*(i-1),.15*i));}
    white.push(rect(r[0]+.05,r[1]-.05,2.66,3.0,0,.012));});    /* 階梯前的導盲磚 */
  white.push(rect(1.1,2.0,2.72,3.02,0,.012));
  /* 扶手：主階梯兩側、左階梯外側 */
  [[-.5,1],[.5,1],[-2.75,1]].forEach(function(r){var x=r[0];
    steel.push(tf(new T.CylinderGeometry(.02,.02,1.85,8),{x:x,y:1.3,z:1.81,rx:-Math.atan2(1.62,.9)}));
    steel.push(cy(.02,.02,1.2,{x:x,y:PL+.85,z:.4,rx:PI/2},8));
    steel.push(cy(.02,.02,.85,{x:x,y:.42,z:2.7},8));});

  /* ================= 五棟小屋 ================= */
  /* ① 無障礙（だれでもトイレ）：主階梯右側，平地進出，門前有紅色旋轉警示燈 */
  hut(.95,3.75,-1.9,.4,0,WH,[{f:"s",c:1.55,w:.9,h:2.1},{f:"n",c:2.95,w:.62,h:1.15,sill:1.0}],true);
  /* ② 左前：平台上，門朝左階梯 */
  hut(-4.3,-3.0,-1.0,1.0,PL,0xe2cfae,[{f:"e",c:-.35,w:.8,h:2.1}]);
  /* ③ 中前（換衣間）：平台上，門朝主階梯上的小徑 */
  hut(-1.95,-.75,-1.4,1.0,PL,0xd9bf95,[{f:"e",c:-.55,w:.8,h:2.1}]);
  /* ④ 最後面：兩間相鄰的小便斗間，雙門 */
  hut(-1.3,1.3,-3.5,-2.2,PL,WH,[{f:"s",c:-.42,w:.8,h:2.1},{f:"s",c:.42,w:.8,h:2.1}]);
  core.push(rect(-.06,.06,-3.35,-2.35,PL,PL+H));
  /* ⑤ 左後：平台上，門朝左側小徑 */
  hut(-3.7,-2.0,-3.2,-1.9,PL,0xcfae84,[{f:"s",c:-2.55,w:.8,h:2.1}]);

  /* 紅色旋轉警示燈（無障礙廁所） */
  var redLamp=add(new T.CylinderGeometry(.06,.07,.13,14),0xc8241c,2.2,2.25,.47,{glow:0xff3020,part:"fixture"});

  /* ---------- 外皮 ---------- */
  var Y1=3.2;                                                     /* 平均頂高（地面起算） */
  clad(-4.3,1.0,-2.85,1.0,0,1,0,Y1+.2);                           /* 正面左段（含平台擋土與②正面） */
  clad(-2.05,1.0,-.6,1.0,0,1,0,Y1+.35);                           /* 正面中段（③正面） */
  clad(-4.3,-2.8,-4.3,1.0,-1,0,0,Y1);                             /* 左側 */
  clad(-3.7,-3.25,-2.0,-3.25,0,-1,PL,PL+H+.4);                    /* ⑤背面 */
  clad(-3.7,-1.85,-3.05,-1.85,0,1,PL,PL+H+.35);                   /* ⑤正面門左 */
  clad(-2.0,-3.2,-2.0,-1.9,1,0,PL,PL+H+.3);                       /* ⑤右側 */
  clad(-3.0,-.8,-3.0,1.0,1,0,PL,PL+H+.3,{gaps:[[-.35-.4+.8,-.35+.4+.8,PL+2.3]]});   /* ②朝左階梯一面（門上方才有板） */
  clad(-1.95,-1.4,-1.95,1.0,-1,0,PL,PL+H+.3);                     /* ③朝左小徑 */
  clad(-.75,-1.4,-.75,1.0,1,0,PL,PL+H+.4,{gaps:[[.45,1.25,PL+2.3]]});            /* ③朝主小徑 */
  clad(-1.3,-3.55,1.3,-3.55,0,-1,PL,PL+H+.4);                     /* ④背面 */
  clad(-1.3,-2.15,-.85,-2.15,0,1,PL,PL+H+.45);clad(.85,-2.15,1.3,-2.15,0,1,PL,PL+H+.45);
  clad(-.82,-2.15,.82,-2.15,0,1,PL,PL+H+.4,{gaps:[[0,1.64,PL+2.3]],noRail:true}); /* 雙門上方 */
  clad(1.3,-3.5,1.3,-2.2,1,0,PL,PL+H+.3);clad(-1.3,-3.5,-1.3,-2.2,-1,0,PL,PL+H+.3);
  /* ①：正面門右、右側、背面（窗口留空）、朝主階梯的左側 */
  clad(2.1,.45,3.75,.45,0,1,0,Y1+.2);
  clad(3.8,-1.9,3.8,.4,1,0,0,Y1);
  clad(.95,-1.95,2.55,-1.95,0,-1,0,Y1);clad(3.35,-1.95,3.75,-1.95,0,-1,0,Y1);
  clad(2.55,-1.95,3.35,-1.95,0,-1,2.25,Y1,{noRail:true});
  clad(.9,-1.9,.9,.4,-1,0,0,Y1+.2);
  /* 前庭右側那片獨立的屏風（照片裡與①分開的右段） */
  clad(2.45,1.15,3.95,1.15,0,1,0,2.9);
  /* 階梯兩側的矮板，順著階梯一階一階升高 */
  function stairY(c){return Math.max(0,Math.min(PL,(2.62-c)/.27*.15));}
  clad(.65,2.62,.65,1.0,1,0,0,0,{yb:function(c){return stairY(2.62-c)-.05;},top:function(c){return stairY(2.62-c)+1.15;},noRail:true});
  clad(-2.0,2.62,-2.0,1.0,1,0,0,0,{yb:function(c){return stairY(2.62-c)-.05;},top:function(c){return stairY(2.62-c)+1.0;},noRail:true});
  /* 平台背面與左後斜邊的擋土，也用低矮的木板包住 */
  clad(.75,-3.62,-3.3,-3.62,0,-1,0,PL+.5,{noRail:true});clad(-3.3,-3.62,-4.32,-2.8,-.62,-.78,0,PL+.5,{noRail:true});
  clad(.77,-1.95,.77,-3.6,1,0,0,PL+.5,{noRail:true});
  /* 平台上小徑邊、①屋頂旁的矮板 */
  clad(.75,1.0,.75,-1.9,1,0,PL-.2,PL+1.1,{noRail:true});
  clad(-2.0,-1.45,-.75,-1.45,0,-1,PL,PL+1.1,{noRail:true});

  /* ================= 室內 ================= */
  /* ① 無障礙：後牆與右牆滿貼年輪切片，天花淺綠；壁掛馬桶、整排設備櫃、洗手台在窗下 */
  var IX0=1.1,IX1=3.6,IZ0=-1.75,IZ1=.25;
  function logWall(a0,a1,y0,y1,place,avoid){var pts=[],tries=0,r,a,y,ok,i,p;
    while(tries++<1400){r=.045+Math.pow(rnd(),1.6)*.17;a=a0+r+rnd()*(a1-a0-2*r);y=y0+r+rnd()*(y1-y0-2*r);ok=true;
      if(avoid&&a>avoid[0]-r&&a<avoid[1]+r&&y>avoid[2]-r&&y<avoid[3]+r)ok=false;
      for(i=0;ok&&i<pts.length;i++){p=pts[i];if((p[0]-a)*(p[0]-a)+(p[1]-y)*(p[1]-y)<(p[2]+r+.012)*(p[2]+r+.012))ok=false;}
      if(ok){pts.push([a,y,r]);logs[r>.13?1:Math.floor(rnd()*3)].push(place(a,y,r,.03+rnd()*.05));}}}
  logWall(IX0+.35,IX1,.95,H-.02,function(a,y,r,t){return cy(r,r*.96,t,{x:a,y:y,z:IZ0+.01+t/2,rx:PI/2},16);},[2.62,3.28,.98,2.17]);
  logWall(-1.75,.1,.3,H-.02,function(a,y,r,t){return cy(r,r*.96,t,{x:IX1-.01-t/2,y:y,z:a,rz:PI/2},16);});
  logWall(IX0+.35,2.55,.95,H-.02,function(){return null;});       /* 佔位，讓兩面牆的亂數不同步 */
  logs.forEach(function(l){for(var i=l.length-1;i>=0;i--)if(!l[i])l.splice(i,1);});
  /* 設備櫃（後牆）、操作面板、紙捲、掃除口 */
  fix.push(rect(IX0+.02,2.55,IZ0,IZ0+.2,0,.95));fix.push(rect(IX0+.02,IX0+.32,IZ0,IZ1-.9,.6,.95));
  steel.push(rect(1.85,2.2,IZ0+.2,IZ0+.205,.62,.82));
  steel.push(rect(2.15,2.25,IZ0+.2,IZ0+.23,.5,.58));steel.push(rect(2.3,2.4,IZ0+.2,IZ0+.23,.5,.58));
  /* 壁掛馬桶與扶手 */
  white.push(tf(new T.CylinderGeometry(.2,.17,.34,18),{x:1.65,y:.42,z:IZ0+.5,s:[1,1,1.35]}));
  white.push(rect(1.47,1.83,IZ0+.2,IZ0+.32,.25,.6));
  white.push(tf(new T.CylinderGeometry(.21,.21,.03,18),{x:1.65,y:.6,z:IZ0+.52,s:[1,1,1.3]}));
  white.push(cy(.022,.022,.8,{x:2.0,y:.98,z:IZ0+.06,rz:PI/2},8));white.push(cy(.022,.022,.7,{x:2.4,y:1.33,z:IZ0+.06},8));
  white.push(cy(.022,.022,.6,{x:1.32,y:.78,z:IZ0+.52,rx:PI/2},8));white.push(cy(.022,.022,.6,{x:1.32,y:.78,z:IZ0+.52,rx:PI/2,s:[1,1,1]}));
  white.push(cy(.022,.022,.62,{x:1.98,y:.78,z:IZ0+.52,rx:PI/2},8));
  /* 洗手台（窗下）與小洗手盆、兩支水龍頭 */
  white.push(rect(2.6,3.3,IZ0,IZ0+.42,.62,.86));white.push(rect(2.65,3.25,IZ0,IZ0+.06,.2,.62));
  white.push(rect(2.0,2.5,IZ0,IZ0+.25,.95,1.02));
  [[2.72,.9],[3.18,.9],[2.42,1.02]].forEach(function(p){steel.push(cy(.012,.012,.14,{x:p[0],y:p[1]+.07,z:IZ0+.06},6));});
  mirror.push(rect(2.62,3.28,IZ0+.005,IZ0+.012,1.0,2.15));
  /* 左牆：嬰兒椅、造口洗淨台 */
  white.push(rect(IX0,IX0+.32,-1.15,-.65,.6,1.15));white.push(rect(IX0,IX0+.2,-.45,.05,.0,1.05));
  white.push(rect(IX0,IX0+.38,-.42,.02,.72,.82));

  /* ② 一般廁所（推估）；③ 換衣間（推估：換衣板、全身鏡）；⑤ 一般廁所（推估） */
  function wc(x,z,face,y0){var r=face==="e"?-PI/2:face==="w"?PI/2:face==="n"?PI:0;
    white.push(tf(new T.CylinderGeometry(.19,.16,.4,16),{x:x,y:y0+.2,z:z,s:[1,1,1.3]}));
    white.push(tf(new T.BoxGeometry(.4,.75,.18),{x:x-Math.sin(r)*.33,y:y0+.62,z:z-Math.cos(r)*.33,ry:r}));}
  wc(-3.95,.45,"s",PL);white.push(rect(-4.12,-3.7,-.82,-.62,PL+.75,PL+.88));
  wc(-1.62,.55,"s",PL);fix.push(rect(-1.75,-1.0,-1.22,-.82,PL+.42,PL+.48));mirror.push(rect(-1.78,-1.77,-.8,.3,PL+.4,PL+2.0));
  wc(-2.82,-2.82,"n",PL);white.push(rect(-3.52,-3.3,-2.9,-2.5,PL+.75,PL+.88));
  /* ④ 兩個壁掛小便斗與小洗手盆 */
  [-.65,.65].forEach(function(x){white.push(tf(new T.CylinderGeometry(.17,.13,.6,14,1,false,0,PI),{x:x,y:PL+.75,z:-3.33,ry:PI/2,s:[1,1,.8]}));
    white.push(rect(x+(x<0?.3:-.5),x+(x<0?.5:-.3),-3.35,-3.2,PL+.78,PL+.88));});

  /* ================= 植栽 ================= */
  /* 門前幾株細瘦的小喬木（照片裡像四照花），樹冠用幾團小葉叢表示 */
  function tree(x,z,h,r){var i,a,rr,d;trunk.push(cy(.025,.045,h,{x:x,y:h/2,z:z},7));
    for(i=0;i<9;i++){a=rnd()*PI*2;d=r*(.25+rnd()*.75);rr=r*(.28+rnd()*.22);
      leaf[i%3].push(tf(new T.IcosahedronGeometry(rr,1),{x:x+Math.cos(a)*d,y:h-r*.35+rnd()*r*.8,z:z+Math.sin(a)*d,s:[1,.6,1],ry:rnd()*3}));}}
  function bush(x,z,y,r){leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(r,1),{x:x,y:y+r*.4,z:z,s:[1.3,.7,1.2],ry:rnd()*3}));}
  tree(-1.3,1.85,2.8,.6);tree(1.0,1.9,2.5,.5);tree(4.05,.3,3.0,.6);
  [[-3.9,1.6],[-3.3,1.8],[-1.7,1.6],[-.95,1.55],[.95,2.4],[2.7,1.65],[3.5,1.75],[3.95,-.9],[4.1,-1.8],[1.95,.85],[3.25,.82]].forEach(function(p){bush(p[0],p[1],0,.2+rnd()*.14);});
  [[-.95,-1.8],[-2.55,-1.45],[-2.55,.3],[.1,-1.55],[-3.85,-1.45],[-4.0,-2.5],[.55,-3.0]].forEach(function(p){bush(p[0],p[1],PL,.17+rnd()*.12);});

  /* ================= 合併成零件 ================= */
  tag(put(merge(core),CORE),"wall");tag(put(merge(steps),STEP),"site");tag(put(merge(steel),STEEL),"wall");
  tag(put(merge(gravel),GRAVEL),"site");tag(put(merge(floor),FLOOR),"floor");tag(put(merge(door),DOOR),"wall");
  tag(put(merge(white),WH),"fixture");tag(put(merge(fix),0xe9e7e2),"fixture");tag(put(merge(mirror),MIRROR,{op:.85}),"glass");
  Object.keys(lining).forEach(function(c){tag(put(merge(lining[c]),+c),"inner");});
  boards.forEach(function(b,i){if(b.length)tag(upLit(put(merge(b),CEDAR[i]),-.1,4.3),"wall");});
  logs.forEach(function(l,i){if(l.length)tag(put(merge(l),LOG[i]),"inner");});
  leaf.forEach(function(l,i){if(l.length)tag(dim(put(merge(l),[0x5f8a3c,0x7da04a,0x3f6b33][i],{glow:night?[0x2c3c12,0x3f5216,0x1f2e0e][i]:false})),"plant");});
  tag(put(merge(trunk),0x5a4a3a),"plant");
  tag(put(merge(roofs),CORE),"roof");tag(roof(put(merge(ceil),0xf0eee8,{glow:night?0x6b6556:false})),"roof");tag(roof(put(merge(ceilG),GREEN,{glow:night?0x4f5a33:false})),"roof");
  tag(put(merge(lights),0xd8d4c8,{glow:WARM}),"fixture");

  /* ---------- 夜間照片裡看到的：植栽裡的地燈、地面白色圓環、小徑地面的暖光 ---------- */
  var ups=[],rings=[];
  [[-3.9,1.3],[-3.2,1.35],[-1.6,1.3],[-1.0,1.3],[.85,1.2],[2.7,1.4],[3.5,1.4],[4.0,-1.0],[4.05,-.2],[1.1,-2.15],[-2.0,-3.85],[-4.5,-1.2],[-4.5,.4],
   [-.55,-.4,PL],[.6,-1.2,PL],[-2.1,-.6,PL],[-2.9,-1.6,PL],[-.7,-2.0,PL]].forEach(function(p){
    ups.push(cy(.035,.045,.08,{x:p[0],y:(p[2]||0)+.04,z:p[1]},8));pools.push(cy(.4,.4,.01,{x:p[0],y:(p[2]||0)+.014,z:p[1]},18));});
  [[0,3.35,0],[-3.4,2.9,0],[2.8,2.55,0],[1.7,1.95,0],[0,.55,PL],[0,-1.1,PL],[-2.45,.45,PL],[-2.45,-1.3,PL]].forEach(function(p){
    rings.push(tf(new T.RingGeometry(.24,.3,28).rotateX(-PI/2),{x:p[0],y:p[2]+.016,z:p[1]}));});
  pools.push(rect(-.55,.55,-2.15,1.0,PL+.006,PL+.012));pools.push(rect(-2.95,-2.0,-1.85,1.0,PL+.006,PL+.012));
  tag(put(merge(ups),0x3a3936,{glow:WARM}),"site");
  if(night)tag(put(merge(rings),0xf2efe6,{glow:0xbab6aa}),"site");      /* 白天照片裡看不到圓環，當成夜間才亮的環形地燈 */
  if(night)tag(put(merge(pools),WARM,{op:.3,glow:0xe0a050}),"site");
  void redLamp;
}});
