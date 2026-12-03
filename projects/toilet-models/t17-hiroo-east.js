/* 第 17 番　廣尾東公園｜後智仁（Monumentum）
   狀態：含內部（寫實版）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（兩扇門的入口側）朝 +z，發光牆朝 -z；
   整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 15 張（入口側與階梯、發光牆四個角度的夜景、案內圖觸知牌三張、無障礙廁所內部三張）。
   - 官方照片 9 張（2026-12-03 Xian 提供）：發光牆白天、傍晚、夜晚，入口側白天與夜晚，兩間室內，花台近景。
     依此修正：光點放大成 34 × 10 格、白天不見光點、玻璃內地面改淺色、花台改粗石加白色壓頂且高低起伏、
     清水模與地磚調淺、門洞內側整圈白色且夜裡發光、牆腳白邊、立牌移到左前角，兩間室內依照片分開配置。
     芒草穗依 Xian 指示保留秋天的樣子（官方照片是夏天）；光點維持藍白，不做傍晚的綠色。
   - 零件已標類別（site、wall、inner、floor、roof、glass、fixture、plant）。
   - 論文平面圖 12 號（長條矩形、兩間並排的無障礙廁所、兩端各一間管道間、
     發光牆外有一層玻璃外皮）；案內圖確認兩間的設備與門的位置。
   - 官方說明：79 億種燈光圖案，白天像樹葉縫隙的陽光，夜晚像月光或飄浮的螢火蟲，不會重複。

   尺寸都是估的（平面圖沒有比例尺）：
   - 比例基準：每間便間長約 3.5、門洞約 1.1 公尺，得到平面圖 1 單位 = 0.00038 公尺。
   - 本體 7.68 × 2.89，連玻璃外皮總深 3.48；牆高 2.85、屋頂鋼板頂 2.99、室內天花 2.6。
   - 發光板約 6.0 × 1.6 公尺、離地 0.65；玻璃外皮與發光板相距約 0.85。
   - 植栽帶深約 0.9，石砌花台高 0.38；芒草高 1.9 到 2.7。

   寫實版的作法（與其他白模不同）：
   - 依 Xian 指示走寫實：材質用 MeshStandardMaterial、不加線稿，所以零件直接加進群組，沒有經過 k.add。
   - 環境反射用程式畫的小方塊貼圖；清水模、地磚、芒草都是程式畫的貼圖，不載入外部圖檔。
   - 發光牆是一個著色器：48 × 13 格光點依緩慢漂移的雜訊亮滅，每次載入的亂數都不同。
     只多一片面，不拖慢速度。時間由 onBeforeRender 自己更新，頁面不必另外呼叫。
   - 鏡牆：屋頂隱藏時（userData.roof 的零件被頁面隱藏）才即時算真的反射；
     屋頂蓋著時看不到室內，鏡面只用環境反射，不多花效能。

   可以掀開的部位：屋頂、屋頂下的通風帶、天花的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   沒有做：
   - 門與牆上的圖示牌、案內牌上的圖與點字（規格：不放標誌與圖示）；案內牌只做不鏽鋼立牌。
   - 階梯、扶手、高柱時鐘、販賣機、後方的大樓與樹（照片說明環境，3D 只做公廁本體與門前植栽）。
   - 管道間內部；門都畫成關著。
   - 白天沒有現場照片：發光牆白天只淡淡亮，依官方「木漏れ日」的說法推估。 */
ToiletKit.register(17,{name:"廣尾東公園",by:"後智仁",level:"含內部",build:function(k){
  var T=k.THREE,night=k.night,G=k.group,PI=Math.PI;
  var seed=(Math.random()*1e6|0)||17;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 尺寸 ---------- */
  var L=3.839,EI=3.618,CP=3.0,ZB0=-1.151,ZF=1.739,ZFI=1.503,ZP=-0.865,ZW=-0.70,ZG=-1.727,XG=3.81;
  var HW=2.85,HC=2.6,HR=2.93,HT=2.99,DH=2.2,BAND=2.15;
  var DOORS=[[-2.925,-1.817],[1.813,2.926]];
  var PX0=-3.01,PX1=3.01,PY0=.65,PY1=2.25;

  /* ---------- 幾何小工具 ---------- */
  function tf(g,o){o=o||{};g=g.index?g.toNonIndexed():g.clone();
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1)));
    if(o.c){var n=g.attributes.position.count,a=new Float32Array(n*3),c=new T.Color(o.c);
      for(var i=0;i<n;i++){a[i*3]=c.r;a[i*3+1]=c.g;a[i*3+2]=c.b;}g.setAttribute("color",new T.BufferAttribute(a,3));}
    return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function rect(x0,x1,y0,y1,z0,z1,o){o=o||{};o.x=(x0+x1)/2;o.y=(y0+y1)/2;o.z=(z0+z1)/2;return bx(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||16),o);}
  function pl(w,h,o){return tf(new T.PlaneGeometry(w,h),o);}
  /* 依世界座標給 UV（清水模、地磚的貼圖才會照實際尺寸） */
  function wuv(g,su,sv){var p=g.attributes.position.array,n=p.length/3,uv=new Float32Array(n*2),A=new T.Vector3(),B=new T.Vector3(),C=new T.Vector3();
    for(var i=0;i<n;i+=3){A.fromArray(p,i*3);B.fromArray(p,i*3+3);C.fromArray(p,i*3+6);
      var nn=B.clone().sub(A).cross(C.clone().sub(A)),ax=Math.abs(nn.x),ay=Math.abs(nn.y),az=Math.abs(nn.z);
      for(var j=0;j<3;j++){var x=p[(i+j)*3],y=p[(i+j)*3+1],z=p[(i+j)*3+2],u,v;
        if(ay>=ax&&ay>=az){u=x;v=z;}else if(ax>=az){u=z;v=y;}else{u=x;v=y;}
        uv[(i+j)*2]=u/su;uv[(i+j)*2+1]=v/sv;}}
    g.setAttribute("uv",new T.BufferAttribute(uv,2));return g;}
  function merge(list,col){var n=0,i;for(i=0;i<list.length;i++)n+=list[i].attributes.position.count;
    var P=new Float32Array(n*3),N=new Float32Array(n*3),U=new Float32Array(n*2),C=col?new Float32Array(n*3):null,o=0;
    for(i=0;i<list.length;i++){var g=list[i],c=g.attributes.position.count;if(!g.attributes.normal)g.computeVertexNormals();
      P.set(g.attributes.position.array,o*3);N.set(g.attributes.normal.array,o*3);
      if(g.attributes.uv)U.set(g.attributes.uv.array,o*2);
      if(C){if(g.attributes.color)C.set(g.attributes.color.array,o*3);else C.fill(1,o*3,(o+c)*3);}
      o+=c;}
    var m=new T.BufferGeometry();m.setAttribute("position",new T.BufferAttribute(P,3));m.setAttribute("normal",new T.BufferAttribute(N,3));
    m.setAttribute("uv",new T.BufferAttribute(U,2));if(C)m.setAttribute("color",new T.BufferAttribute(C,3));return m;}
  function put(list,mat,part){if(!list.length)return null;var m=new T.Mesh(merge(list,mat.vertexColors),mat);G.add(m);
    if(part){k.tag(m,part);if(part==="roof")m.name="roof";}return m;}

  /* ---------- 程式畫的貼圖 ---------- */
  function cvs(w,h,draw,rep){var c=document.createElement("canvas");c.width=w;c.height=h;draw(c.getContext("2d"),w,h);
    var t=new T.CanvasTexture(c);if(rep){t.wrapS=t.wrapT=T.RepeatWrapping;}t.anisotropy=4;return t;}
  function rr(){return rnd();}
  /* 清水模：一張 1.8 × 3.6 公尺（兩片 0.9 寬的模板），垂直接縫、螺栓孔、斑駁 */
  var concTex=cvs(512,1024,function(c,w,h){c.fillStyle="#c8c9c5";c.fillRect(0,0,w,h);var i;
    for(i=0;i<700;i++){var r=4+rr()*30,v=rr()<.5?255:60;c.fillStyle="rgba("+v+","+v+","+(v-4)+","+(.008+rr()*.016)+")";c.beginPath();c.arc(rr()*w,rr()*h,r,0,7);c.fill();}
    for(i=0;i<4000;i++){var v2=rr()<.5?250:70;c.fillStyle="rgba("+v2+","+v2+","+v2+",.06)";c.fillRect(rr()*w,rr()*h,1.5,1.5);}
    c.fillStyle="rgba(70,70,68,.35)";c.fillRect(0,0,2,h);c.fillRect(255,0,2,h);
    var px=w/1.8,yy=[.3,.9,1.5,2.1,2.7,3.3],xx=[.15,.75,1.05,1.65];
    for(i=0;i<xx.length;i++)for(var j=0;j<yy.length;j++){var cx=xx[i]*px,cy2=h-yy[j]*px;
      c.fillStyle="rgba(60,60,58,.55)";c.beginPath();c.arc(cx,cy2,5,0,7);c.fill();
      c.fillStyle="rgba(150,150,146,1)";c.beginPath();c.arc(cx,cy2,3.2,0,7);c.fill();}
  },true);
  /* 地磚：斜向的長方磚，灰褐色 */
  var paveTex=cvs(512,512,function(c,w,h){c.fillStyle="#8e8f8c";c.fillRect(0,0,w,h);c.save();c.translate(w/2,h/2);c.rotate(PI/6);
    var bw=46,bh=23,y,x;for(y=-30;y<30;y++)for(x=-30;x<30;x++){var s=168+rr()*26|0;c.fillStyle="rgb("+s+","+s+","+(s-3)+")";
      c.fillRect(x*bw+(y%2?bw/2:0)-w,y*bh-h/2,bw-2.5,bh-2.5);}c.restore();},true);
  /* 芒草的穗：中軸加細毛，透明背景 */
  var plumeTex=cvs(64,256,function(c,w,h){c.lineCap="round";for(var i=0;i<520;i++){var t=rr(),y=8+t*(h-12),wid=Math.sin(Math.min(1,t*1.25)*PI)*(w*.46);
    var dir=rr()<.5?-1:1,len=wid*(.4+rr()*.6);c.strokeStyle="rgba(255,255,255,"+(.25+rr()*.55)+")";c.lineWidth=.8+rr();
    c.beginPath();c.moveTo(w/2,y);c.quadraticCurveTo(w/2+dir*len*.5,y-6,w/2+dir*len,y-14-rr()*10);c.stroke();}
    c.strokeStyle="rgba(255,255,255,.9)";c.lineWidth=2;c.beginPath();c.moveTo(w/2,4);c.lineTo(w/2,h);c.stroke();});
  /* 草叢：由下往外彎的細長葉 */
  var grassTex=cvs(256,256,function(c,w,h){for(var i=0;i<110;i++){var a=(rr()-.5)*2.2,len=h*(.45+rr()*.55),x0=w/2+(rr()-.5)*30;
    var g2=90+rr()*80|0;c.strokeStyle="rgba("+(g2-30)+","+g2+","+(g2-50)+",.95)";c.lineWidth=1.2+rr()*1.8;c.beginPath();c.moveTo(x0,h);
    c.quadraticCurveTo(x0+Math.sin(a)*len*.3,h-len*.7,x0+Math.sin(a)*len*.9,h-len*Math.cos(a)*.9);c.stroke();}});

  /* 環境反射：程式畫的六面小方塊（天空、樹影、地面），白天與夜晚各一組，所有模型共用快取 */
  var cache=ToiletKit._t17||(ToiletKit._t17={});
  function env(nt){var key=nt?"n":"d";if(cache[key])return cache[key];
    var face=function(kind){var c=document.createElement("canvas");c.width=c.height=64;var x=c.getContext("2d"),gr;
      if(kind==="top"){x.fillStyle=nt?"#0d1222":"#dfe7ee";x.fillRect(0,0,64,64);}
      else if(kind==="bot"){x.fillStyle=nt?"#14130f":"#6d6a62";x.fillRect(0,0,64,64);}
      else{gr=x.createLinearGradient(0,0,0,64);
        if(nt){gr.addColorStop(0,"#0b1020");gr.addColorStop(.45,"#1a2032");gr.addColorStop(.52,"#10150f");gr.addColorStop(1,"#15140f");}
        else{gr.addColorStop(0,"#cfdbe6");gr.addColorStop(.42,"#eef2f2");gr.addColorStop(.5,"#8a8d84");gr.addColorStop(.62,"#6b6e66");gr.addColorStop(1,"#7a7770");}
        x.fillStyle=gr;x.fillRect(0,0,64,64);
        if(nt){x.fillStyle="rgba(255,214,150,.9)";x.fillRect(10+rr()*40,26,3,3);}}
      return c;};
    var t=new T.CubeTexture([face("s"),face("s"),face("top"),face("bot"),face("s"),face("s")]);t.needsUpdate=true;
    return cache[key]=t;}
  var ENV=env(night);
  function M(o){var ei=o.ei,ue=o.env!==false;delete o.ei;delete o.env;var m=new T.MeshStandardMaterial(o);if(ue){m.envMap=ENV;m.envMapIntensity=ei!==undefined?ei:.35;}return m;}

  var mConc=M({color:0xffffff,map:concTex,roughness:.88,metalness:0,ei:.15});
  var mConcIn=M({color:0xf2f3f0,map:concTex,roughness:.82,metalness:0,ei:.2});
  var mFloor=M({color:0xa8a8a3,roughness:.55,ei:.3});
  var mSteel=M({color:0x2c2f33,roughness:.42,metalness:.55,ei:.6});
  var mDark=M({color:0x1d1f23,roughness:.6,metalness:.3,ei:.4});
  var mCeil=M({color:0xcfe2de,roughness:.85,ei:.1});
  var mGlass=M({color:0xdbe6ea,transparent:true,opacity:night?.07:.14,roughness:.04,metalness:.15,ei:night?.7:1.1,depthWrite:false,side:T.DoubleSide});
  var mDoor=M({color:0xf0f0ec,roughness:.45,ei:.3});
  var mTrim=M({color:0xf2f1ec,emissive:0xffdcaa,emissiveIntensity:night?.5:0,roughness:.5,ei:.2});
  var mRecess=new T.MeshBasicMaterial({color:night?0xffe4b8:0xd8d6ce});
  var mSS=M({color:0xc6c9ca,roughness:.4,metalness:.3,ei:.9});
  var mPor=M({color:0xf5f5f2,roughness:.16,metalness:0,ei:.6});
  var mChrome=M({color:0xe4e4e4,roughness:.1,metalness:1,ei:1.2});
  var mMirror=M({color:0xd3d8d9,roughness:.03,metalness:1,ei:1.4});
  var mBand=M({color:0xeef2ee,emissive:0xe6ece6,emissiveIntensity:night?.95:.75,roughness:.6,ei:.1});
  var mDown=new T.MeshBasicMaterial({color:0xffffff});
  var mGround=M({color:0x8d887e,roughness:1,ei:0,env:false});
  var mPave=M({color:0xffffff,map:paveTex,roughness:.9,ei:.05});
  var mCav=M({color:0xbfc2be,roughness:.45,ei:.5});
  var mCap=M({color:0xd8d7d0,roughness:.8,ei:.1});
  var mSoil=M({color:0x4d453b,roughness:1,env:false});
  var mStone=M({color:0xffffff,vertexColors:true,roughness:.95,flatShading:true,ei:.05});
  var mPlume=M({color:night?0xd9d2dc:0xd9cbab,emissive:night?0x3a3640:0,map:plumeTex,transparent:false,alphaTest:.3,side:T.DoubleSide,roughness:.9,env:false});
  var mStem=M({color:night?0x8f8a7c:0xb7ab88,roughness:.9,env:false});
  var mGrass=M({color:0xffffff,map:grassTex,alphaTest:.4,side:T.DoubleSide,roughness:.85,env:false});
  var mShrub=M({color:0xffffff,vertexColors:true,roughness:.9,flatShading:true,env:false});
  var mSSb=M({color:0xc4c7c8,roughness:.45,metalness:.6,ei:.7});
  var mWin=M({color:0x8c8f9c,emissive:0x6f7286,emissiveIntensity:night?.5:0,roughness:.5,ei:.2});

  /* ---------- 地面 ---------- */
  var ground=new T.Mesh(new T.CircleGeometry(5.12,64),mGround);ground.rotation.x=-PI/2;ground.position.y=-.006;G.add(ground);k.tag(ground,"site");
  var pv=[];var pz0=ZF,pz1=3.3;pv.push(wuv(rect(-3.9,3.9,-.004,.012,pz0,pz1),2,2));put(pv,mPave,"site");
  put([rect(-XG,XG,0,.03,ZG,ZP)],mCav,"site");          /* 玻璃與發光板之間的淺色地面，夜裡反光 */

  /* ---------- 清水模本體 ---------- */
  var conc=[],concIn=[];
  function cw(x0,x1,y0,y1,z0,z1,list){(list||conc).push(wuv(rect(x0,x1,y0,y1,z0,z1),1.8,3.6));}
  cw(-L,-EI,0,HW,ZB0,ZF);cw(EI,L,0,HW,ZB0,ZF);                                   /* 兩端牆 */
  var xs=[-EI,DOORS[0][0],DOORS[0][1],DOORS[1][0],DOORS[1][1],EI];               /* 入口牆，留兩個門洞 */
  cw(xs[0],xs[1],0,HW,ZFI,ZF);cw(xs[2],xs[3],0,HW,ZFI,ZF);cw(xs[4],xs[5],0,HW,ZFI,ZF);
  cw(xs[1],xs[2],DH,HW,ZFI,ZF);cw(xs[3],xs[4],DH,HW,ZFI,ZF);
  cw(-.108,.114,0,HC,ZW,ZFI,concIn);                                             /* 兩間之間的隔牆 */
  cw(-CP,CP,0,BAND,ZP+.02,ZW,concIn);                                            /* 室內背牆（發光牆的背面） */
  cw(-EI,-CP-.03,0,HC,ZP,ZFI,concIn);cw(CP+.03,EI,0,HC,ZP,ZFI,concIn);             /* 管道間 */
  conc.push(rect(-L,L,0,.05,ZF,ZF+.025));                                       /* 牆腳白色細邊（下面另放一次材質） */
  put(conc.slice(0,-1),mConc,"wall");put(concIn,mConcIn,"inner");put([conc[conc.length-1]],mTrim,"wall");

  /* 發光牆的框：板上方與下方是深色的鋼板，兩端管道間的背面也是 */
  var dark=[];dark.push(rect(PX0,PX1,PY1,HW,ZP-.04,ZP+.02));dark.push(rect(PX0,PX1,0,PY0,ZP-.04,ZP+.02));
  dark.push(rect(-EI,PX0,0,HW,ZP-.04,ZP+.02));dark.push(rect(PX1,EI,0,HW,ZP-.04,ZP+.02));
  dark.push(rect(-L,L,0,.05,ZG-.03,ZG+.03));                                     /* 玻璃下緣的溝槽 */
  put(dark,mDark,"wall");
  /* 管道間背面的小霧窗 */
  put([rect(-3.47,-3.17,1.0,2.1,ZP-.05,ZP-.04),rect(3.17,3.47,1.0,2.1,ZP-.05,ZP-.04)],mWin,"wall");

  /* ---------- 屋頂：薄鋼板，發光牆那側挑出；下方一條深色通風帶 ---------- */
  put([rect(-3.96,3.96,HR,HT,-2.1,1.76)],mSteel,"roof");
  put([rect(-L+.02,L-.02,HW,HR,ZB0+.02,ZF-.025),rect(-XG,XG,HW,HR,ZG+.01,ZB0)],mDark,"roof");
  put([rect(-EI,EI,HC,HW,ZP,ZFI)],mCeil,"roof");

  /* ---------- 玻璃外皮：三片長邊加兩端轉角 ---------- */
  var gl=[];gl.push(rect(-XG,XG,.04,HR,ZG-.006,ZG+.006));gl.push(rect(-XG-.006,-XG+.006,.04,HR,ZG,ZB0));gl.push(rect(XG-.006,XG+.006,.04,HR,ZG,ZB0));
  var gm=put(gl,mGlass,"glass");gm.renderOrder=2;
  var js=[];[-1.27,1.27].forEach(function(x){js.push(rect(x-.006,x+.006,.04,HR,ZG-.008,ZG+.008));});
  js.push(rect(-XG-.01,-XG+.01,.04,HR,ZG-.01,ZG+.01));js.push(rect(XG-.01,XG+.01,.04,HR,ZG-.01,ZG+.01));
  put(js,mDark,"glass");

  /* ---------- 發光板（著色器） ---------- */
  var U={uT:{value:0},uN:{value:night?1:0},uS:{value:rnd()*97}};
  var panel=new T.Mesh(new T.PlaneGeometry(PX1-PX0,PY1-PY0),new T.ShaderMaterial({uniforms:U,
    vertexShader:"varying vec2 vUv;void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
    fragmentShader:[
      "uniform float uT,uN,uS;varying vec2 vUv;",
      "float h(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}",
      "float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+vec2(1.,1.)),f.x),f.y);}",
      "float lit(vec2 c){float a=n(c*vec2(.38,.52)+vec2(uT*.06+uS,-uT*.04));float b=n(c*vec2(.9,1.1)+vec2(-uT*.035,uT*.055)+uS*1.7);",
      " float tw=.5+.5*sin(uT*(.35+h(c)*.9)+h(c+7.)*6.283);float v=a*.55+b*.35+h(c+uS)*.32+.06*tw;return smoothstep(.64,.8,v);}",
      "void main(){vec2 GD=vec2(34.,10.);vec2 p=vUv*GD;vec2 c=floor(p);vec2 f=fract(p)-.5;float core=0.,glow=0.;",
      " for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){vec2 cc=c+vec2(float(i),float(j));",
      "  if(cc.x<0.||cc.y<0.||cc.x>=GD.x||cc.y>=GD.y)continue;float L=lit(cc);if(L<=0.)continue;",
      "  vec2 d=f-vec2(float(i),float(j));vec2 q=abs(d)-vec2(.13,.15);float sd=length(max(q,0.))+min(max(q.x,q.y),0.)-.1;",
      "  core+=L*exp(-max(sd+.06,0.)*8.);glow+=L*exp(-max(sd,0.)*2.)*.7;}",
      " float edge=smoothstep(0.,.03,vUv.x)*smoothstep(0.,.03,1.-vUv.x)*smoothstep(0.,.07,vUv.y)*smoothstep(0.,.07,1.-vUv.y);",
      " vec3 nb=vec3(.48,.5,.64)*(.88+.12*vUv.y)*(.75+.25*edge);",
      " vec3 nc=nb+glow*vec3(.42,.46,.9)*.5+min(core,1.3)*vec3(.66,.68,.74);",
      " vec3 dc=vec3(.83,.88,.87)*(.95+.05*vUv.y);",
      " gl_FragColor=vec4(min(mix(dc,nc,uN),vec3(1.)),1.);}"].join("\n")}));
  panel.position.set((PX0+PX1)/2,(PY0+PY1)/2,ZP-.045);panel.rotation.y=PI;G.add(panel);k.tag(panel,"wall");
  panel.onBeforeRender=function(){U.uT.value=performance.now()/1000;};

  /* 夜晚：發光牆的藍紫光照到芒草與屋簷底，門洞頂的暖光照到門前 */
  if(night){[-2,2].forEach(function(x){var l=new T.PointLight(0xaab8ff,1.15,5.5,2);l.position.set(x,1.45,-1.3);G.add(l);});
    DOORS.forEach(function(d){var l=new T.PointLight(0xffd7a0,.45,2.6,2);l.position.set((d[0]+d[1])/2,2.05,2.05);G.add(l);});}

  /* ---------- 門：內凹的門洞、白色框、拉門、門頂燈 ---------- */
  var trim=[],door=[],rec=[],ss=[];
  DOORS.forEach(function(d,i){var a=d[0],b=d[1];
    trim.push(rect(a,a+.03,0,DH,ZFI,ZF-.004));trim.push(rect(b-.03,b,0,DH,ZFI,ZF-.004));trim.push(rect(a,b,DH-.03,DH,ZFI,ZF-.004));
    door.push(rect(a+.03,b-.03,.01,DH-.04,1.56,1.6));
    var hx=i?a+.14:b-.14;ss.push(rect(hx-.012,hx+.012,.85,1.15,1.6,1.63));
    rec.push(rect(a+.05,b-.05,DH-.045,DH-.035,1.62,1.7));});
  put(trim,mTrim,"wall");put(door,mDoor,"inner");put(rec,mRecess,"wall");

  /* ---------- 室內 ---------- */
  put([rect(-EI,EI,0,.02,ZP,ZFI)],mFloor,"floor");
  put([rect(-CP,CP,BAND,HC,ZW-.02,ZW),rect(-CP-.03,-CP+.03,BAND,HC,ZW,ZFI),rect(CP-.03,CP+.03,BAND,HC,ZW,ZFI)],mBand,"inner");
  var por=[],chrome=[],down=[],mir=[];
  /* 兩間的設備依官方室內照片分開配置。u 是離中央隔牆的距離，sx = -1 左間、+1 右間 */
  function room(sx){
    function X(a,b){return [sx*a,sx*b].sort(function(p,q){return p-q;});}
    function R(a,b,y0,y1,z0,z1,list){var x=X(a,b);list.push(rect(x[0],x[1],y0,y1,z0,z1));}
    function toilet(u,bar){                                                       /* 不鏽鋼背板、壁掛馬桶、背靠、掀式扶手、捲紙器 */
      R(u-.48,u+.48,0,1.0,ZW,ZW+.2,ss);ss.push(rect(sx*u-.49,sx*u+.49,.99,1.01,ZW-.005,ZW+.215));
      var lathe=new T.LatheGeometry([new T.Vector2(.0,.24),new T.Vector2(.13,.25),new T.Vector2(.19,.31),new T.Vector2(.2,.38),new T.Vector2(.19,.42),new T.Vector2(.0,.42)],20);
      por.push(tf(lathe,{x:sx*u,z:ZW+.49,s:[1,1,1.35]}));por.push(cy(.2,.2,.03,{x:sx*u,y:.435,z:ZW+.51,s:[1,1,1.32]},24));
      por.push(rect(sx*u-.17,sx*u+.17,.66,.84,ZW+.2,ZW+.27));
      var gx=sx*bar;chrome.push(rect(gx-.02,gx+.02,.7,.74,ZW+.2,ZW+.82));chrome.push(rect(gx-.02,gx+.02,.62,.98,ZW+.8,ZW+.84));
      ss.push(rect(gx-.07,gx+.07,.45,.62,ZW+.2,ZW+.32));}
    function cabinet(u0,u1){                                                      /* 不鏽鋼小洗手箱：操作面板、L 形扶手、頂上小洗手盆 */
      R(u0,u1,0,.95,ZW,ZW+.4,ss);R(u0+.06,u1-.06,.93,.99,ZW+.06,ZW+.34,por);
      var c=(u0+u1)/2;R(c-.15,c+.15,.7,.86,ZW+.4,ZW+.41,chrome);
      R(u0+.02,u1-.02,.78,.82,ZW+.44,ZW+.48,chrome);var lx=sx*(u0+.04);chrome.push(rect(lx-.02,lx+.02,.8,1.62,ZW+.44,ZW+.48));
      R(c-.03,c+.03,.99,1.12,ZW+.1,ZW+.14,chrome);}
    function baby(u0,z0,onSide){                                                  /* 嬰兒椅：白色立板加座杯 */
      if(onSide){R(.108,.16,.15,1.35,z0,z0+.4,por);R(.16,.46,.62,.78,z0+.02,z0+.38,por);}
      else{R(u0,u0+.36,.15,1.35,ZW,ZW+.05,por);R(u0+.02,u0+.34,.62,.78,ZW+.05,ZW+.33,por);}}
    if(sx<0){
      /* 左間：隔牆側是造口設備洗台與大鏡；馬桶的掀式扶手在隔牆側；另一側小洗手箱、嬰兒椅、小便器 */
      R(.108,.66,0,.86,-.62,.2,por);R(.108,.66,.86,.9,-.62,.2,por);R(.2,.24,.9,1.04,-.25,-.17,chrome);
      R(.108,.12,1.02,2.0,-.62,.2,mir);
      toilet(1.25,.85);cabinet(1.77,2.27);baby(2.36,0,false);
      R(2.72,2.97,.35,1.25,ZW,ZW+.32,por);
    }else{
      /* 右間：隔牆上嬰兒椅；小洗手箱、馬桶（掀式扶手在外側）、大型尿布台 */
      baby(0,-.35,true);cabinet(.45,.97);toilet(1.45,1.83);
      R(2.05,2.8,0,.8,ZW,ZW+.47,por);R(2.05,2.8,.83,1.55,ZW,ZW+.45,por);R(2.1,2.75,1.55,1.62,ZW,ZW+.4,por);
    }
    /* 洗手台：掛在鏡牆上，方形 */
    R(2.42,2.97,.66,.82,-.1,.38,por);R(2.88,2.94,.82,1.0,.1,.16,chrome);R(2.74,2.9,.96,1.0,.11,.15,chrome);
    mirror(sx);
    [[1.3,.1],[2.3,.6],[.9,1.0]].forEach(function(p){down.push(cy(.06,.06,.01,{x:sx*p[0],y:HC-.004,z:p[1]}));});
  }

  /* ---------- 鏡牆：屋頂掀開時才算即時反射 ---------- */
  var roofs=[],busy={on:false};
  function mirror(sx){var w=ZFI-ZW-.02,h=BAND-.04,x=sx*(CP-.035);
    var fall=new T.Mesh(new T.PlaneGeometry(w,h),mMirror);fall.position.set(x,.02+h/2,(ZW+ZFI)/2);fall.rotation.y=sx<0?PI/2:-PI/2;G.add(fall);k.tag(fall,"inner");
    var rt=null,tm=new T.Matrix4(),vc=new T.PerspectiveCamera(),rp=new T.Plane(),nm=new T.Vector3(),wp=new T.Vector3(),cp=new T.Vector3(),
        rm=new T.Matrix4(),la=new T.Vector3(),cl=new T.Vector4(),vw=new T.Vector3(),tg=new T.Vector3(),q=new T.Vector4(),rmat=null;
    function shader(){rt=new T.WebGLRenderTarget(512,512,{minFilter:T.LinearFilter,magFilter:T.LinearFilter});
      rmat=new T.ShaderMaterial({uniforms:{tD:{value:rt.texture},tM:{value:tm},bg:{value:new T.Color(night?0x1a2030:0xd8dcd8)}},
        vertexShader:"uniform mat4 tM;varying vec4 vU;void main(){vU=tM*vec4(position,1.0);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}",
        fragmentShader:"uniform sampler2D tD;uniform vec3 bg;varying vec4 vU;void main(){vec4 t=texture2DProj(tD,vU);gl_FragColor=vec4(mix(bg,t.rgb,t.a)*vec3(.9,.93,.93),1.);}"});}
    fall.onBeforeRender=function(r,scene,cam){
      var open=roofs.length&&!roofs[0].visible;
      wp.setFromMatrixPosition(fall.matrixWorld);cp.setFromMatrixPosition(cam.matrixWorld);rm.extractRotation(fall.matrixWorld);nm.set(0,0,1).applyMatrix4(rm);
      vw.subVectors(wp,cp);
      if(!open||busy.on||vw.dot(nm)>0){if(fall.material!==mMirror)fall.material=mMirror;return;}
      if(!rmat)shader();if(fall.material!==rmat){fall.material=rmat;}
      vw.reflect(nm).negate();vw.add(wp);rm.extractRotation(cam.matrixWorld);la.set(0,0,-1).applyMatrix4(rm).add(cp);
      tg.subVectors(wp,la);tg.reflect(nm).negate();tg.add(wp);
      vc.position.copy(vw);vc.up.set(0,1,0).applyMatrix4(rm).reflect(nm);vc.lookAt(tg);vc.far=cam.far;vc.updateMatrixWorld();
      vc.projectionMatrix.copy(cam.projectionMatrix);
      tm.set(.5,0,0,.5,0,.5,0,.5,0,0,.5,.5,0,0,0,1);tm.multiply(vc.projectionMatrix);tm.multiply(vc.matrixWorldInverse);tm.multiply(fall.matrixWorld);
      rp.setFromNormalAndCoplanarPoint(nm,wp);rp.applyMatrix4(vc.matrixWorldInverse);cl.set(rp.normal.x,rp.normal.y,rp.normal.z,rp.constant);
      var e=vc.projectionMatrix.elements;q.x=(Math.sign(cl.x)+e[8])/e[0];q.y=(Math.sign(cl.y)+e[9])/e[5];q.z=-1;q.w=(1+e[10])/e[14];
      cl.multiplyScalar(2/cl.dot(q));e[2]=cl.x;e[6]=cl.y;e[10]=cl.z+1-.003;e[14]=cl.w;
      busy.on=true;fall.visible=false;var cur=r.getRenderTarget(),xr=r.xr.enabled,sh=r.shadowMap.autoUpdate;
      r.xr.enabled=false;r.shadowMap.autoUpdate=false;r.setRenderTarget(rt);r.state.buffers.depth.setMask(true);var cc=r.getClearColor(new T.Color()),ca=r.getClearAlpha();r.setClearColor(0,0);r.clear();
      r.render(scene,vc);r.setClearColor(cc,ca);r.xr.enabled=xr;r.shadowMap.autoUpdate=sh;r.setRenderTarget(cur);
      if(cam.viewport!==undefined)r.state.viewport(cam.viewport);fall.visible=true;busy.on=false;};
  }
  room(-1);room(1);
  put(ss,mSS,"fixture");put(por,mPor,"fixture");put(chrome,mChrome,"fixture");put(mir,mMirror,"fixture");put(down,mDown,"roof");
  G.children.forEach(function(m){if(m.userData.roof)roofs.push(m);});

  /* ---------- 植栽：發光牆前的石砌花台（粗石塊加連續的白色混凝土壓頂，高低起伏）、芒草（依 Xian 秋天的照片保留穗）、
     銀白灌木與矮草；入口左側一小塊花壇與案內立牌，右前角一叢芒草 ---------- */
  var stones=[],caps=[],soil=[],plumes=[],stems=[],grass=[],shrubs=[];
  var SZ0=-2.62,SZ1=-2.9;
  function wallH(x){return .36+.1*Math.sin(x*.9+.6)+.05*Math.sin(x*2.3)+Math.max(0,x-2.6)*.22;}
  function stoneRow(x0,x1,z0,z1,alongZ){var len=Math.abs(x1-x0),dir=x1>x0?1:-1;
    for(var t=0;t<len;){var w=.22+rnd()*.28;if(t+w>len)w=len-t;if(w<.05)break;var xc=x0+dir*(t+w/2);
      var top=alongZ?wallH(alongZ*3.95):wallH(xc),hh=top-.07,rows=hh>.42?2:1;
      for(var r=0;r<rows;r++){var y0=r*hh/rows,y1=(r+1)*hh/rows-.012,s=.34+rnd()*.12,o2={c:new T.Color(s,s*.96,s*.9),ry:(rnd()-.5)*.06};
        if(alongZ){o2.x=(z0+z1)/2;o2.y=(y0+y1)/2;o2.z=xc;stones.push(tf(new T.BoxGeometry(Math.abs(z1-z0)+(rnd()-.5)*.04,y1-y0,w-.02),o2));}
        else{o2.x=xc;o2.y=(y0+y1)/2;o2.z=(z0+z1)/2+(rnd()-.5)*.03;stones.push(tf(new T.BoxGeometry(w-.02,y1-y0,Math.abs(z1-z0)+(rnd()-.5)*.04),o2));}}
      var cl=w+.002;if(alongZ)caps.push(bx(Math.abs(z1-z0)+.05,.07,cl,{x:(z0+z1)/2,y:top-.035,z:xc}));
      else caps.push(bx(cl,.07,Math.abs(z1-z0)+.05,{x:xc,y:top-.035,z:(z0+z1)/2}));t+=w;}}
  stoneRow(-3.95,3.95,SZ0,SZ1,false);
  stoneRow(-2.9,ZG,3.82,3.95,1);stoneRow(-2.9,ZG,-3.95,-3.82,-1);
  for(var x=-3.82;x<3.82;x+=.4){var hs=wallH(x+.2)-.1;soil.push(rect(x,x+.4,0,hs,SZ0,ZG-.01));}
  function shrub(x,y,z,r,silver){for(var i=0;i<7;i++){var a=rnd()*PI*2,d=rnd()*r*.8,g2=.22+rnd()*.12,c=silver?new T.Color(.5+g2*.5,.56+g2*.5,.5+g2*.45):new T.Color(g2*.8,g2*1.25,g2*.7);
    shrubs.push(tf(new T.IcosahedronGeometry(r*(.4+rnd()*.3),1),{x:x+Math.cos(a)*d,y:y+r*.4+rnd()*r*.4,z:z+Math.sin(a)*d*.7,c:c}));}}
  function clump(cx,cz,n,hmin,hmax,gs,y0){var i;y0=y0===undefined?.3:y0;
    for(i=0;i<3;i++)grass.push(pl(1.1*gs,1.05*gs,{x:cx,y:y0-.02+.52*gs,z:cz,ry:i*PI/3+rnd()}));
    for(i=0;i<n;i++){var hh=hmin+rnd()*(hmax-hmin),a=rnd()*PI*2,t=.05+rnd()*.12,ox=Math.cos(a)*.12,oz=Math.sin(a)*.12;
      var rx=Math.sin(a)*t,rz=-Math.cos(a)*t,len=hh-y0,eu=new T.Euler(rx,0,rz,"YXZ"),bx0=cx+ox,bz0=cz+oz;
      var mid=new T.Vector3(0,len/2,0).applyEuler(eu),top=new T.Vector3(0,len-.12,0).applyEuler(eu);
      stems.push(cy(.007,.009,len,{x:bx0+mid.x,y:y0+mid.y,z:bz0+mid.z,rx:rx,rz:rz},4));
      var ph=.5+rnd()*.2,po={x:bx0+top.x,y:y0+top.y-ph/2+.12,z:bz0+top.z,rx:rx,rz:rz},r0=rnd()*PI;
      plumes.push(tf(pl(.13,ph,{ry:r0}),po));plumes.push(tf(pl(.13,ph,{ry:r0+PI/2}),po));}}
  [[-3.3,-2.05],[-1.95,-2.2],[-.6,-2.0],[.6,-2.25],[1.75,-2.05],[3.1,-2.2]].forEach(function(p){clump(p[0],p[1],5+(rnd()*4|0),1.9,2.75,1,wallH(p[0])-.1);});
  [[-2.65,-2.3],[-1.25,-2.4],[1.15,-2.35],[2.45,-2.3]].forEach(function(p,i){shrub(p[0],wallH(p[0])-.12,p[1],.3,i%2===0);
    grass.push(pl(.8,.6,{x:p[0]+.35,y:wallH(p[0])+.18,z:p[1]+.12,ry:rnd()*PI}));});
  /* 入口左側的小花壇（銀白灌木）、案內立牌、右前角一叢芒草 */
  var fx0=-3.9,fx1=-3.05,fz0=1.9,fz1=2.55;
  [[fx0,fx1,fz1-.08,fz1],[fx0,fx0+.08,fz0,fz1],[fx1-.08,fx1,fz0,fz1],[fx0,fx1,fz0,fz0+.08]].forEach(function(r){var s=.4+rnd()*.06;stones.push(rect(r[0],r[1],0,.3,r[2],r[3],{c:new T.Color(s,s*.96,s*.9)}));});
  soil.push(rect(fx0+.08,fx1-.08,0,.26,fz0+.08,fz1-.08));
  shrub(-3.45,.2,2.2,.28,true);clump(-3.7,2.1,0,0,0,.7,.26);clump(3.55,2.15,4,1.7,2.3,.8,0);
  put(stones,mStone,"site");put(caps,mCap,"site");put(soil,mSoil,"site");put(plumes,mPlume,"plant");put(stems,mStem,"plant");put(grass,mGrass,"plant");put(shrubs,mShrub,"plant");

  /* ---------- 案內立牌（不鏽鋼，空白牌面） ---------- */
  put([tf(new T.BoxGeometry(.42,1.25,.1),{x:-3.0,y:.625,z:2.85,ry:.2})],mSSb,"site");
  if(night){var up=new T.Mesh(new T.PlaneGeometry(.3,.06),new T.MeshBasicMaterial({color:0xfff0d0}));up.rotation.x=-PI/2;up.position.set(-2.97,.015,3.0);up.rotation.z=.2;G.add(up);k.tag(up,"site");}
}});
