/* 第 4 番　西原一丁目公園｜坂倉竹之助
   狀態：含內部（三間都依照片做到細部）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（三扇門）朝 +z。
   比例：實際約 11.0 × 3.6 公尺，超出半徑 5.2 的圓，整座等比例縮為 0.89（scale 欄位；最後一步統一縮放）。

   依據：
   - 平面圖編號 16 的牆線（假定單位為公釐：外框 10.98 × 3.61、三間各約 3.3 × 3.2、牆厚 0.19，和照片吻合）。
   - Xian 的現場照片：正面兩張、右前方一張、點字觸知導覽牌、右間內部三張、夜間外觀一張。
   - 官方 Matterport 截圖三張：左間、中間（誰でもトイレ）、右間的內部。
   - Xian 確認：左右兩端整面都是印樹影的淺綠霧面玻璃；中間那間後牆的樹影玻璃窗從外面也看得到。

   室內：
   - 左右兩間互為鏡像：靠背牆一排高低不同的設備櫃（馬桶段 0.95、小便斗段 1.25、洗手台段 0.95），
     壁掛馬桶附靠背與可掀扶手，小便斗外框 U 形扶手，靠玻璃端掛洗手台與長鏡；
     隔間牆上有 L 形扶手、不鏽鋼捲紙架、操作面板，地上有汙物桶。
     左間的開關按鈕貼在隔間牆上，右間是立在玻璃旁的按鈕柱。
   - 中間：後牆中央一大片樹影玻璃窗（窗台 0.95 到 2.75）；左牆整排設備櫃台，前端是洗手台與鏡子；
     馬桶在後方偏左，附靠背、L 形扶手與立起的可掀扶手；右後方是造口沖洗槽（オストメイト）
     與掛著嬰兒座椅的白色立板；右牆靠門有按鈕面板。中間那扇門打開（拉門滑進室內左側）。
   - 牆是米灰色大磁磚、地是暖米色大地磚，都是 0.6 × 0.3 錯縫，用程序化貼圖畫縫。

   估的尺寸：牆高 3.0、門高 2.4、雨遮 2.47 與外挑 0.42、各設備的位置與高度，都由照片比例估。

   夜晚：依夜間照片，整圈外牆面板像燈籠一樣均勻透光，綠門是暗的；兩端與後窗的樹影玻璃透光；
   室內亮著（從打開的門看得到）；雨遮下有嵌燈。

   沒有做：門上的人形圖示、點字與牌面文字、操作面板上的按鈕細節、扶手的彎角、水龍頭以外的配管。

   零件類別：外牆、門框、雨遮＝wall；樹影玻璃＝glass；屋頂、天花嵌燈＝roof；隔間牆與它的磁磚、門＝inner；
   地板＝floor；設備、扶手、鏡子＝fixture；地磚帶與花台＝site；植栽＝plant。 */
ToiletKit.register(4,{name:"西原一丁目公園",by:"坂倉竹之助",level:"含內部",scale:.89,build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,night=k.night,S=.89;
  var SKIN=0xd3e4e0,GREEN=0x2f9a3e,STEEL=0xa7abad,MIRROR=0xbfd3d6,CAB=0xece9e1,WARM=0xffe2a8;
  var seed=4;function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}

  /* ---------- 小工具（幾何先以實際公尺建，最後整座乘 S） ---------- */
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,j,p,off=0,a;for(j=0;j<list.length;j++)n+=list[j].attributes.position.array.length;
    a=new Float32Array(n);for(j=0;j<list.length;j++){p=list[j].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||14),o);}
  function rb(x0,x1,y0,y1,z0,z1){return bx(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),{x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2});}
  function put(list,c,part,o){if(!list.length)return null;o=o||{};o.part=part;return add(merge(list),c,0,0,0,o);}
  /* 依面的朝向投影出貼圖座標：一格貼圖 = 1.2 × 0.6 公尺（兩塊磁磚寬、兩塊高） */
  function wuv(g){var p=g.attributes.position,nm=g.attributes.normal,uv=new Float32Array(p.count*2),j,nx,ny,nz,u,v;
    for(j=0;j<p.count;j++){nx=Math.abs(nm.getX(j));ny=Math.abs(nm.getY(j));nz=Math.abs(nm.getZ(j));
      if(ny>.7){u=p.getX(j);v=p.getZ(j);}else if(nx>nz){u=p.getZ(j);v=p.getY(j);}else{u=p.getX(j);v=p.getY(j);}
      uv[j*2]=u/1.2;uv[j*2+1]=v/.6;}
    g.setAttribute("uv",new T.BufferAttribute(uv,2));return g;}
  function tileTex(base,line){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=256;c.height=128;
    var g=c.getContext("2d"),j;g.fillStyle=base;g.fillRect(0,0,256,128);
    for(j=0;j<220;j++){g.fillStyle="rgba(120,110,95,"+(rnd()*.05)+")";g.fillRect(rnd()*256,rnd()*128,2+rnd()*10,2+rnd()*6);}
    g.fillStyle=line;g.fillRect(0,0,256,2);g.fillRect(0,64,256,2);g.fillRect(0,0,2,64);g.fillRect(128,0,2,64);g.fillRect(64,64,2,64);g.fillRect(192,64,2,64);
    var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;return t;}
  function tiled(list,c,part,tex,glow){if(!list.length)return null;var m=add(wuv(merge(list)),c,0,0,0,{part:part,glow:glow});
    if(tex){m.material.map=tex;m.material.needsUpdate=true;}return m;}

  /* ---------- 平面圖上的位置（公尺，已置中） ---------- */
  var H=3,ZF=1.8025,ZFi=1.6135,ZB=-1.8025,ZBi=-1.6135,XE=5.4895,XEi=5.3005;
  var PL=[-1.8135,-1.6245],PR=[1.6485,1.8375];                 /* 兩道隔間牆 */
  var DOORS=[[-3.1435,-1.8135],[.3095,1.6485],[3.6675,5.0015]];  /* 三個門洞（都偏右） */
  var ROOMS=[[-XEi,PL[0]],[PL[1],PR[0]],[PR[1],XEi]];             /* 三間的內側 x 範圍 */
  var DH=2.4;                                                   /* 門洞高 */
  var WX=[-1.0,1.45],WY=[.95,2.75];                             /* 中間那間後牆的樹影玻璃窗 */

  /* ================= 外觀 ================= */
  /* 外牆面板：留 6 公釐縫讓線稿看得出分割；夜晚整圈均勻透光 */
  var skin=[],G=.006;
  function panels(x0,x1,z0,z1,n,y0,y1){var w=(x1-x0)/n,j;for(j=0;j<n;j++)skin.push(rb(x0+j*w+(j?G/2:0),x0+(j+1)*w-(j<n-1?G/2:0),y0||0,y1||H,z0,z1));}
  panels(-XEi,WX[0],ZB,ZBi,4);panels(WX[1],XEi,ZB,ZBi,4);          /* 背牆，中間留窗 */
  skin.push(rb(WX[0],WX[1],0,WY[0],ZB,ZBi),rb(WX[0],WX[1],WY[1],H,ZB,ZBi));
  panels(-XEi,DOORS[0][0],ZFi,ZF,2);                            /* 正面：左間 */
  panels(DOORS[0][1],DOORS[1][0],ZFi,ZF,2);                     /* 正面：中間（含隔間牆端） */
  panels(DOORS[1][1],DOORS[2][0],ZFi,ZF,2);                     /* 正面：右間 */
  panels(DOORS[2][1],XEi,ZFi,ZF,1);
  DOORS.forEach(function(d){skin.push(rb(d[0],d[1],DH+.06,H,ZFi,ZF));});   /* 門洞上方 */
  put(skin,SKIN,"wall",{glow:0xe8e1cc});

  /* 樹影：程序化貼圖，兩端與後窗共用 */
  var treeTex=null;
  if(typeof document!=="undefined"){var c=document.createElement("canvas");c.width=512;c.height=256;var g=c.getContext("2d");
    var grd=g.createLinearGradient(0,0,0,256);grd.addColorStop(0,"#d9efe6");grd.addColorStop(1,"#b9dccd");g.fillStyle=grd;g.fillRect(0,0,512,256);
    var branch=function(x,y,a,len,w,d){if(d>5||len<4)return;var x2=x+Math.cos(a)*len,y2=y-Math.sin(a)*len;
      g.strokeStyle="rgba(60,110,85,"+(.28+d*.03)+")";g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
      if(d>=2){var j;for(j=0;j<5;j++){g.fillStyle="rgba(55,105,80,"+(.10+rnd()*.12)+")";g.beginPath();
        g.ellipse(x2+(rnd()-.5)*22,y2+(rnd()-.5)*16,4+rnd()*7,2+rnd()*4,rnd()*3,0,7);g.fill();}}
      branch(x2,y2,a+.35+rnd()*.35,len*(.62+rnd()*.2),w*.68,d+1);branch(x2,y2,a-.35-rnd()*.35,len*(.62+rnd()*.2),w*.68,d+1);
      if(rnd()<.5)branch(x2,y2,a+(rnd()-.5)*.3,len*.7,w*.6,d+1);};
    [[60,70],[175,95],[290,64],[390,88],[470,72]].forEach(function(t){branch(t[0],258,PI/2+(rnd()-.5)*.15,t[1],5,0);});
    treeTex=new T.CanvasTexture(c);}
  function treeGlass(geo,x,y,z){var m=add(geo,0xeef8f2,x,y,z,{op:.93,glow:0xcdeede,part:"glass"});
    if(treeTex){m.material.map=treeTex;if(night)m.material.emissiveMap=treeTex;m.material.needsUpdate=true;}
    if(!night)m.material.emissive=new T.Color(0x2c3430);                 /* 白天背光面不要變灰 */
    return m;}
  [-1,1].forEach(function(s){treeGlass(new T.BoxGeometry(.05,H,ZF-ZB-.38),s*(XEi+.095),H/2,0);});
  treeGlass(new T.BoxGeometry(WX[1]-WX[0],WY[1]-WY[0],.04),(WX[0]+WX[1])/2,(WY[0]+WY[1])/2,(ZB+ZBi)/2);

  /* 轉角白柱、後窗白框、白色門框、薄雨遮；綠色拉門（中間那扇打開，滑進室內左側）、門外右側的開關按鈕、雨遮下的嵌燈 */
  var wf=[],door=[],plate=[],lamp=[];
  [-1,1].forEach(function(s){wf.push(rb(s*XEi,s*XE,0,H,ZB,ZB+.19),rb(s*XEi,s*XE,0,H,ZF-.19,ZF));});
  wf.push(rb(WX[0]-.04,WX[1]+.04,WY[0]-.04,WY[0],ZB-.01,ZBi),rb(WX[0]-.04,WX[1]+.04,WY[1],WY[1]+.04,ZB-.01,ZBi),
          rb(WX[0]-.04,WX[0],WY[0],WY[1],ZB-.01,ZBi),rb(WX[1],WX[1]+.04,WY[0],WY[1],ZB-.01,ZBi));
  DOORS.forEach(function(d,j){
    wf.push(rb(d[0],d[0]+.1,0,DH+.06,ZFi,ZF),rb(d[1]-.22,d[1],0,DH+.06,ZFi,ZF),rb(d[0],d[1],DH,DH+.06,ZFi,ZF));
    var open=j===1,sh=open?-(d[1]-d[0]-.32):0;                         /* 打開的那扇整片往左滑進室內 */
    door.push(open?rb(d[0]+.1+sh,d[1]-.22+sh,.01,DH,ZFi-.09,ZFi-.05):rb(d[0]+.1,d[1]-.22,.01,DH,ZFi+.04,ZFi+.08));
    plate.push(rb(d[1]-.17,d[1]-.05,.95,1.4,ZF,ZF+.012));
    wf.push(rb(d[0]-.05,d[1]+.05,DH+.06,DH+.11,ZF,ZF+.42));
    lamp.push(rb(d[0]+.4,d[1]-.4,DH+.055,DH+.06,ZF+.12,ZF+.3));
  });
  put(wf,WH,"wall");put(door,GREEN,"inner");put(plate,0x6d7275,"wall");
  put(lamp,night?WARM:0xeeeeea,"wall",{glow:true});

  /* 屋頂（可掀）：白色薄板 */
  add(new T.BoxGeometry(2*XE+.04,.1,ZF-ZB+.04),WH,0,H+.05,0,{part:"roof"}).name="roof";

  /* 門前的淺色地磚帶、左前方彎曲的植栽帶、中間門前的觸知導覽牌 */
  function slab(pts,h,y){var s=new T.Shape();pts.forEach(function(p,j){if(j)s.lineTo(p[0],-p[1]);else s.moveTo(p[0],-p[1]);});
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:6});g.rotateX(-PI/2);g.translate(0,y||0,0);return g;}
  add(slab([[-XE,ZF],[XE,ZF],[XE,2],[4.6,2.9],[-4.6,2.9],[-XE,2]],.02),0xe8e3d6,0,0,0,{part:"site"});
  add(slab([[-4.3,2.95],[-.8,2.95],[-.55,3.1],[-.6,3.35],[-1.2,3.55],[-3.6,3.75],[-4.25,3.5]],.06),0x5c4c3c,0,0,0,{part:"site"});
  add(slab([[-4.3,2.9],[-.75,2.9],[-.45,3.1],[-.55,3.42],[-1.2,3.62],[-1.2,3.55],[-.6,3.35],[-.55,3.1],[-.8,2.95],[-4.3,2.95]],.12),0xc9c6bd,0,0,0,{part:"site"});
  put([cy(.025,.025,.95,{x:.55,y:.475,z:2.35},8)],0xdfe0de,"site");
  add(new T.BoxGeometry(.62,.03,.55),0x5f9a5a,.55,1.0,2.35,{rx:-.85,part:"site"});

  var leaf=[[],[],[]],wood=[];
  function shrub(x,z,h,r){var n=7+Math.floor(rnd()*4),j,q;for(j=0;j<n;j++){q=(r||.1)*(.8+rnd()*.7);
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(q,0),{x:x+(rnd()-.5)*.5,y:.15+rnd()*h,z:z+(rnd()-.5)*.4,ry:rnd()*6,rx:rnd()*3}));}}
  function tree(x,z,h){wood.push(cy(.025,.04,h,{x:x,y:h/2,z:z},6));var j,a,r;for(j=0;j<14;j++){a=rnd()*PI*2;r=.15+rnd()*.45;
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(.13+rnd()*.12,0),{x:x+Math.cos(a)*r,y:h*.55+rnd()*h*.5,z:z+Math.sin(a)*r,ry:rnd()*6}));}}
  [[-3.9,3.3,.55],[-3.3,3.4,.7],[-2.6,3.3,.6],[-1.9,3.25,.75],[-1.2,3.25,.6],[-.85,3.15,.5]].forEach(function(p){shrub(p[0],p[1],p[2],.11);});
  tree(-3.2,3.25,2.8);tree(-1.6,3.2,2.3);
  put(leaf[0],0x5f8a3c,"plant");put(leaf[1],0x7da04a,"plant");put(leaf[2],0x3f6b33,"plant");put(wood,0x6b5a48,"plant");

  /* ================= 內部 ================= */
  var wallTex=tileTex("#e1dccf","#c3bcae"),floorTex=tileTex("#e7dcc6","#c6b89d");
  var flo=[],linO=[],linI=[];
  ROOMS.forEach(function(r,j){flo.push(rb(r[0],r[1],0,.02,ZBi,ZFi));
    var d=DOORS[j];                                                       /* 正面內襯在門洞處留開口 */
    linO.push(rb(r[0],d[0]+.1,.02,H-.02,ZFi-.012,ZFi),rb(d[0]+.1,d[1]-.22,DH,H-.02,ZFi-.012,ZFi));
    if(r[1]>d[1]-.22)linO.push(rb(d[1]-.22,r[1],.02,H-.02,ZFi-.012,ZFi));
    if(j===1)linO.push(rb(r[0],WX[0],.02,H-.02,ZBi,ZBi+.012),rb(WX[1],r[1],.02,H-.02,ZBi,ZBi+.012),
                       rb(WX[0],WX[1],.02,WY[0],ZBi,ZBi+.012),rb(WX[0],WX[1],WY[1],H-.02,ZBi,ZBi+.012));
    else linO.push(rb(r[0],r[1],.02,H-.02,ZBi,ZBi+.012));});
  linI.push(rb(PL[0],PL[1],0,H,ZBi,ZFi),rb(PR[0],PR[1],0,H,ZBi,ZFi));     /* 隔間牆本體，兩面都是磁磚 */
  tiled(flo,0xffffff,"floor",floorTex,0x7a7264);
  tiled(linO,0xffffff,"wall",wallTex,0x8a8478);
  tiled(linI,0xffffff,"inner",wallTex,0x8a8478);

  var w=[],st=[],mr=[],cab=[],pan=[];
  var zc=ZBi+.22;                                     /* 設備櫃的前緣 */
  function toilet(x,z){w.push(cy(.19,.15,.28,{x:x,y:.33,z:z+.22,s:[1,1,1.45]},14),cy(.2,.2,.04,{x:x,y:.47,z:z+.22,s:[1,1,1.45]},14),
      cy(.16,.16,.03,{x:x,y:.5,z:z+.2,s:[1,1,1.35]},14),bx(.36,.2,.07,{x:x,y:.78,z:z+.035}));}   /* 壁掛馬桶、座、靠背 */
  function urinal(x,z){w.push(cy(.17,.11,.78,{x:x,y:.68,z:z+.13,s:[1,1,.72]},12),bx(.3,.06,.18,{x:x,y:1.1,z:z+.1}));
    st.push(cy(.025,.025,.02,{x:x,y:1.0,z:z+.02,rx:PI/2},8));}
  function sink(x,y,z,ry){w.push(bx(.52,.15,.42,{x:x,y:y,z:z,ry:ry||0}));
    var c=Math.cos(ry||0),s=Math.sin(ry||0);
    st.push(cy(.016,.016,.2,{x:x-s*.16-c*.1,y:y+.17,z:z-c*.16+s*.1},8),cy(.016,.016,.2,{x:x-s*.16+c*.1,y:y+.17,z:z-c*.16-s*.1},8),
            cy(.022,.022,.32,{x:x,y:y-.24,z:z-c*.05+s*.05},8));}
  function bar(x0,y0,z0,x1,y1,z1){var dx=x1-x0,dy=y1-y0,dz=z1-z0,L=Math.sqrt(dx*dx+dy*dy+dz*dz),
      g=new T.CylinderGeometry(.018,.018,L,6);g.translate(0,L/2,0);
      g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/L,dy/L,dz/L))));
      g.translate(x0,y0,z0);w.push(g.index?g.toNonIndexed():g);}

  /* 左右兩間：右間依照片，左間鏡像（a：隔間側，e：玻璃端） */
  [[ROOMS[2],1],[ROOMS[0],-1]].forEach(function(R){var r=R[0],s=R[1],a=s>0?r[0]:r[1],e=s>0?r[1]:r[0];
    function X(d){return a+s*d;}
    var xt=X(.78),xu=X(1.75),xs=X(2.85);
    /* 設備櫃：馬桶段、小便斗高段、洗手台段，各有檯面 */
    cab.push(rb(X(.012),X(1.3),0,.95,ZBi,zc),rb(X(1.3),X(2.2),0,1.25,ZBi,zc),rb(X(2.2),e,0,.95,ZBi,zc));
    cab.push(rb(X(1.3),X(1.42),0,1.25,zc,zc+.02),rb(X(2.08),X(2.2),0,1.25,zc,zc+.02));         /* 小便斗兩側的立板 */
    w.push(rb(X(.012),X(1.3),.95,.98,ZBi,zc+.02),rb(X(1.3),X(2.2),1.25,1.28,ZBi,zc+.03),rb(X(2.2),e,.95,.98,ZBi,zc+.04));
    toilet(xt,zc);urinal(xu,zc);sink(xs,.82,zc+.21);
    mr.push(rb(X(2.72),X(3.2),1.08,2.1,ZBi+.012,ZBi+.022));                                    /* 長鏡 */
    /* 扶手：隔間牆上的 L 形、馬桶旁可掀的、小便斗外框的 U 形 */
    bar(X(.03),.72,zc+.15,X(.03),.72,zc+.78);bar(X(.03),.72,zc+.78,X(.03),1.5,zc+.78);
    bar(X(1.15),.72,zc+.02,X(1.15),.72,zc+.7);bar(X(1.15),.72,zc+.02,X(1.15),.98,zc+.02);
    bar(X(1.4),1.32,zc+.2,X(2.1),1.32,zc+.2);bar(X(1.4),1.32,zc+.2,X(1.4),.78,zc+.2);bar(X(2.1),1.32,zc+.2,X(2.1),.78,zc+.2);
    bar(X(1.4),.78,zc+.2,X(1.28),.78,zc+.45);bar(X(2.1),.78,zc+.2,X(2.22),.78,zc+.45);
    /* 隔間牆上：捲紙架、操作面板；地上：汙物桶 */
    st.push(rb(X(.012),X(.14),.76,.9,zc+.2,zc+.72),rb(X(.05),X(.36),0,.32,zc+.12,zc+.42));
    pan.push(rb(X(.012),X(.04),1.0,1.16,zc+.28,zc+.62));
    /* 開關按鈕：右間是玻璃旁的立柱，左間貼在隔間牆上 */
    if(s>0)w.push(bx(.12,1.15,.12,{x:X(3.0),y:.575,z:.85}));
    else pan.push(rb(X(.012),X(.04),.95,1.45,1.05,1.25));
  });

  /* 中間：誰でもトイレ */
  var m0=ROOMS[1][0],m1=ROOMS[1][1],xt2=m0+1.05;
  cab.push(rb(m0,m0+.45,0,.8,ZBi,.95),rb(m0+.45,m0+1.6,0,.82,ZBi,zc));                      /* 左牆長櫃台、馬桶後的矮櫃 */
  w.push(rb(m0,m0+.47,.8,.84,ZBi,.97),rb(m0+.45,m0+1.6,.82,.85,ZBi,zc+.02),rb(m0+1.6,m1-.65,.9,.93,ZBi,ZBi+.16));  /* 檯面、窗下的窄台 */
  pan.push(rb(m0+.08,m0+.4,.84,.87,-1.1,-.75),rb(m0+.45,m0+.47,.3,.7,-.6,-.1));             /* 櫃台上的操作面板、櫃門上的面板 */
  toilet(xt2,zc);
  bar(m0+.48,.95,zc+.1,m0+.48,.95,zc+.7);bar(m0+.48,.95,zc+.7,m0+.48,1.6,zc+.7);              /* 左側 L 形扶手 */
  bar(xt2+.4,.8,zc+.04,xt2+.4,1.55,zc+.04);bar(xt2+.4,1.55,zc+.04,xt2+.4,1.55,zc+.2);           /* 立起的可掀扶手 */
  sink(m0+.25,.86,.7,PI/2);mr.push(rb(m0+.012,m0+.022,1.1,2.05,.35,1.05));                     /* 前端洗手台與鏡子 */
  /* 右後方：造口沖洗槽、掛嬰兒座椅的白色立板 */
  w.push(cy(.21,.15,.32,{x:m1-.95,y:.62,z:ZBi+.3},16),cy(.1,.12,.46,{x:m1-.95,y:.23,z:ZBi+.25},10));
  cab.push(rb(m1-.62,m1-.36,0,1.55,ZBi,ZBi+.9));w.push(rb(m1-.64,m1-.34,1.55,1.58,ZBi,ZBi+.92));
  w.push(bx(.42,.6,.26,{x:m1-.49,y:.95,z:ZBi+.9+.13}),bx(.34,.06,.2,{x:m1-.49,y:.68,z:ZBi+.9+.2}));
  st.push(rb(m0+.5,m0+.8,0,.32,.2,.5));                                                       /* 汙物桶 */
  pan.push(rb(m1-.04,m1-.012,.95,1.45,1.05,1.25));                                            /* 右牆靠門的按鈕面板 */

  put(w,WH,"fixture");put(cab,CAB,"fixture");put(st,STEEL,"fixture");put(mr,MIRROR,"fixture");put(pan,0x7d8286,"fixture");

  /* 天花板嵌燈（夜晚亮） */
  var dl=[];ROOMS.forEach(function(r){var c=(r[0]+r[1])/2;dl.push(cy(.07,.07,.01,{x:c-.7,y:H-.005,z:-.4},12),cy(.07,.07,.01,{x:c+.7,y:H-.005,z:.6},12));});
  put(dl,night?WARM:0xf6f4ee,"roof",{glow:true});

  /* 整座等比例縮為 S */
  k.group.children.forEach(function(m){m.position.multiplyScalar(S);m.scale.multiplyScalar(S);});
}});
