/* 第 4 番　西原一丁目公園｜坂倉竹之助
   狀態：含內部（簡化設備）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（三扇門）朝 +z。
   比例：實際約 11.0 × 3.6 公尺，超出半徑 5.2 的圓，整座等比例縮為 0.89（最後一步統一縮放）。

   依據：
   - 平面圖編號 16 的牆線（假定單位為公釐：外框 10.98 × 3.61、三間各約 3.3 × 3.2、牆厚 0.19，和照片吻合）。
   - Xian 的現場照片 7 張：正面兩張、右前方一張、點字觸知導覽牌、右間內部三張。
   - 導覽牌：三間並排、門都在正面且偏右；左右兩間男女共用、中間誰でもトイレ；設備位置照牌面排。
   - Xian 確認：左右兩端整面都是印樹影的淺綠霧面玻璃。

   估的尺寸：牆高 3.0、門高 2.4、雨遮 2.47 與外挑 0.42，由照片中門與人的比例估。
   內部設備只有右間有照片，左間依導覽牌鏡像；中間那間只依導覽牌，位置與造型都是推估。

   沒有做：門上的人形圖示（規格：不放圖示）、點字與牌面文字、外牆面板的精確分割、
   中間那間右牆兩個未標示的方形符號（暫做一片折疊台）。
   夜晚沒有現場照片：推估為兩端樹影玻璃像燈籠一樣透光、三個雨遮下有嵌燈。

   可以掀開的部位：屋頂的 userData.roof 是 true。 */
ToiletKit.register(4,{name:"西原一丁目公園",by:"坂倉竹之助",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,night=k.night,S=.89,i;
  var SKIN=0xd3e4e0,GREEN=0x2f9a3e,LINE=0xd9d4c6,FLOOR=0xd8d6d0,STEEL=0x9ea3a6,MIRROR=0xbfcdd3,WARM=0xffe2a8;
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
  /* 以範圍建方塊：x0..x1、y0..y1、z0..z1 */
  function rb(x0,x1,y0,y1,z0,z1){return bx(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),{x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2});}
  function put(list,c,o){return list.length?add(merge(list),c,0,0,0,o):null;}

  /* ---------- 平面圖上的位置（公尺，已置中） ---------- */
  var H=3,ZF=1.8025,ZFi=1.6135,ZB=-1.8025,ZBi=-1.6135,XE=5.4895,XEi=5.3005;
  var PL=[-1.8135,-1.6245],PR=[1.6485,1.8375];                 /* 兩道隔間牆 */
  var DOORS=[[-3.1435,-1.8135],[.3095,1.6485],[3.6675,5.0015]];  /* 三個門洞（都偏右） */
  var ROOMS=[[-XEi,PL[0]],[PL[1],PR[0]],[PR[1],XEi]];             /* 三間的內側 x 範圍 */
  var DH=2.4;                                                   /* 門洞高 */

  /* ================= 外觀 ================= */
  /* 外牆面板：留 6 公釐縫，讓線稿看得出分割 */
  var skin=[],G=.006;
  function panels(x0,x1,z0,z1,n,y0,y1){var w=(x1-x0)/n,j;for(j=0;j<n;j++)skin.push(rb(x0+j*w+(j?G/2:0),x0+(j+1)*w-(j<n-1?G/2:0),y0||0,y1||H,z0,z1));}
  panels(-XEi,XEi,ZB,ZBi,9);                                    /* 背牆 */
  panels(-XEi,DOORS[0][0],ZFi,ZF,2);                            /* 正面：左間 */
  panels(DOORS[0][1],DOORS[1][0],ZFi,ZF,2);                     /* 正面：中間（含隔間牆端） */
  panels(DOORS[1][1],DOORS[2][0],ZFi,ZF,2);                     /* 正面：右間 */
  panels(DOORS[2][1],XEi,ZFi,ZF,1);
  DOORS.forEach(function(d){skin.push(rb(d[0],d[1],DH+.06,H,ZFi,ZF));});   /* 門洞上方 */
  skin.push(rb(PL[0],PL[1],0,H,ZBi,ZFi),rb(PR[0],PR[1],0,H,ZBi,ZFi));      /* 隔間牆 */
  put(skin,SKIN);

  /* 兩端的轉角白柱與樹影玻璃 */
  var wf=[];[-1,1].forEach(function(s){wf.push(rb(s*XEi,s*XE,0,H,ZB,ZB+.19),rb(s*XEi,s*XE,0,H,ZF-.19,ZF));});

  /* 樹影：程序化貼圖，兩端共用 */
  var treeTex=null;
  if(typeof document!=="undefined"){var c=document.createElement("canvas");c.width=512;c.height=256;var g=c.getContext("2d");
    var grd=g.createLinearGradient(0,0,0,256);grd.addColorStop(0,"#d9efe6");grd.addColorStop(1,"#b9dccd");g.fillStyle=grd;g.fillRect(0,0,512,256);
    function branch(x,y,a,len,w,d){if(d>5||len<4)return;var x2=x+Math.cos(a)*len,y2=y-Math.sin(a)*len;
      g.strokeStyle="rgba(60,110,85,"+(.28+d*.03)+")";g.lineWidth=w;g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);g.stroke();
      if(d>=2){var j;for(j=0;j<5;j++){g.fillStyle="rgba(55,105,80,"+(.10+rnd()*.12)+")";g.beginPath();
        g.ellipse(x2+(rnd()-.5)*22,y2+(rnd()-.5)*16,4+rnd()*7,2+rnd()*4,rnd()*3,0,7);g.fill();}}
      branch(x2,y2,a+.35+rnd()*.35,len*(.62+rnd()*.2),w*.68,d+1);branch(x2,y2,a-.35-rnd()*.35,len*(.62+rnd()*.2),w*.68,d+1);
      if(rnd()<.5)branch(x2,y2,a+(rnd()-.5)*.3,len*.7,w*.6,d+1);}
    [[60,70],[175,95],[290,64],[390,88],[470,72]].forEach(function(t){branch(t[0],258,PI/2+(rnd()-.5)*.15,t[1],5,0);});
    treeTex=new T.CanvasTexture(c);}
  [-1,1].forEach(function(s){
    var m=add(new T.BoxGeometry(.05,H,ZF-ZB-.38),0xeef8f2,s*(XEi+.095),H/2,0,{op:.93,glow:0xcdeede});
    if(treeTex){m.material.map=treeTex;if(night)m.material.emissiveMap=treeTex;m.material.needsUpdate=true;}
    if(!night)m.material.emissive=new T.Color(0x2c3430);                    /* 白天背光面不要變灰 */
  });

  /* 門洞：白色門框、內退的綠色拉門、右側的開關按鈕、薄薄的白色雨遮與嵌燈 */
  var door=[],plate=[],lamp=[];
  DOORS.forEach(function(d){
    wf.push(rb(d[0],d[0]+.1,0,DH+.06,ZFi,ZF),rb(d[1]-.22,d[1],0,DH+.06,ZFi,ZF),rb(d[0],d[1],DH,DH+.06,ZFi,ZF));
    door.push(rb(d[0]+.1,d[1]-.22,0,DH,ZFi+.04,ZFi+.08));
    plate.push(rb(d[1]-.17,d[1]-.05,.95,1.4,ZF,ZF+.012));
    wf.push(rb(d[0]-.05,d[1]+.05,DH+.06,DH+.11,ZF,ZF+.42));
    lamp.push(rb(d[0]+.4,d[1]-.4,DH+.055,DH+.06,ZF+.12,ZF+.3));
  });
  put(wf,WH);put(door,GREEN);put(plate,0x6d7275);
  put(lamp,night?WARM:0xeeeeea,{glow:true});

  /* 屋頂（可掀）：白色薄板 */
  var roof=add(new T.BoxGeometry(2*XE+.04,.1,ZF-ZB+.04),WH,0,H+.05,0);roof.userData.roof=true;roof.name="roof";

  /* 門前的淺色地磚帶、左前方彎曲的植栽帶、中間門前的觸知導覽牌 */
  function slab(pts,h,y){var s=new T.Shape();pts.forEach(function(p,j){if(j)s.lineTo(p[0],-p[1]);else s.moveTo(p[0],-p[1]);});
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:6});g.rotateX(-PI/2);g.translate(0,y||0,0);return g;}
  add(slab([[-XE,ZF],[XE,ZF],[XE,2],[4.6,2.9],[-4.6,2.9],[-XE,2]],.02),0xe8e3d6,0,0,0);
  var bed=[[-4.3,2.95],[-.8,2.95],[-.55,3.1],[-.6,3.35],[-1.2,3.55],[-3.6,3.75],[-4.25,3.5]];
  add(slab(bed,.06),0x5c4c3c,0,0,0);
  add(slab([[-4.3,2.9],[-.75,2.9],[-.45,3.1],[-.55,3.42],[-1.2,3.62],[-1.2,3.55],[-.6,3.35],[-.55,3.1],[-.8,2.95],[-4.3,2.95]],.12),0xc9c6bd,0,0,0);
  add(merge([cy(.025,.025,.95,{x:.55,y:.475,z:2.35},8)]),0xdfe0de,0,0,0);
  add(new T.BoxGeometry(.62,.03,.55),0x5f9a5a,.55,1.0,2.35,{rx:-.85});

  var leaf=[[],[],[]],wood=[];
  function shrub(x,z,h,r){var n=7+Math.floor(rnd()*4),j,q;for(j=0;j<n;j++){q=(r||.1)*(.8+rnd()*.7);
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(q,0),{x:x+(rnd()-.5)*.5,y:.15+rnd()*h,z:z+(rnd()-.5)*.4,ry:rnd()*6,rx:rnd()*3}));}}
  function tree(x,z,h){wood.push(cy(.025,.04,h,{x:x,y:h/2,z:z},6));var j,a,r;for(j=0;j<14;j++){a=rnd()*PI*2;r=.15+rnd()*.45;
    leaf[Math.floor(rnd()*3)].push(tf(new T.IcosahedronGeometry(.13+rnd()*.12,0),{x:x+Math.cos(a)*r,y:h*.55+rnd()*h*.5,z:z+Math.sin(a)*r,ry:rnd()*6}));}}
  [[-3.9,3.3,.55],[-3.3,3.4,.7],[-2.6,3.3,.6],[-1.9,3.25,.75],[-1.2,3.25,.6],[-.85,3.15,.5]].forEach(function(p){shrub(p[0],p[1],p[2],.11);});
  tree(-3.2,3.25,2.8);tree(-1.6,3.2,2.3);
  put(leaf[0],0x5f8a3c);put(leaf[1],0x7da04a);put(leaf[2],0x3f6b33);put(wood,0x6b5a48);

  /* ================= 內部 ================= */
  var flo=[],lin=[];
  ROOMS.forEach(function(r){flo.push(rb(r[0],r[1],0,.02,ZBi,ZFi));
    lin.push(rb(r[0],r[1],.02,H-.02,ZBi,ZBi+.012),rb(r[0],r[1],.02,H-.02,ZFi-.012,ZFi));});
  lin.push(rb(PL[0]-.012,PL[0],.02,H-.02,ZBi,ZFi),rb(PL[1],PL[1]+.012,.02,H-.02,ZBi,ZFi),
           rb(PR[0]-.012,PR[0],.02,H-.02,ZBi,ZFi),rb(PR[1],PR[1]+.012,.02,H-.02,ZBi,ZFi));
  put(flo,FLOOR);put(lin,LINE);

  var w=[],st=[],mr=[],cab=[];
  var zc=ZBi+.22;                                     /* 管道矮櫃的前緣 */
  function toilet(x,z){w.push(cy(.19,.15,.28,{x:x,y:.33,z:z+.2,s:[1,1,1.45]},14),cy(.2,.2,.04,{x:x,y:.47,z:z+.2,s:[1,1,1.45]},14),
      bx(.38,.18,.08,{x:x,y:.72,z:z+.04}));}        /* 壁掛馬桶與靠背 */
  function urinal(x,z){w.push(cy(.17,.12,.72,{x:x,y:.68,z:z+.13,s:[1,1,.75]},12));}
  function bar(x0,y0,z0,x1,y1,z1){var dx=x1-x0,dy=y1-y0,dz=z1-z0,L=Math.sqrt(dx*dx+dy*dy+dz*dz),
      g=new T.CylinderGeometry(.018,.018,L,6);g.translate(0,L/2,0);
      g.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/L,dy/L,dz/L))));
      g.translate(x0,y0,z0);w.push(g.index?g.toNonIndexed():g);}

  /* 左右兩間：靠背牆一排矮櫃，馬桶、有扶手的小便斗、靠玻璃端的洗手台與長鏡。右間有照片，左間鏡像 */
  [[ROOMS[2],1],[ROOMS[0],-1]].forEach(function(R){var r=R[0],s=R[1],a=s>0?r[0]:r[1],e=s>0?r[1]:r[0];  /* a：隔間側；e：玻璃端 */
    function X(d){return a+s*d;}
    var xt=X(.78),xu=X(1.75),xs=X(2.82);
    cab.push(rb(X(.38),X(1.3),0,.9,ZBi,zc),rb(X(1.3),X(2.2),0,1.2,ZBi,zc),rb(X(2.2),e,0,.95,ZBi,zc));
    w.push(rb(X(.38),X(1.3),.9,.93,ZBi,zc+.02),rb(X(1.3),X(2.2),1.2,1.23,ZBi,zc+.02),rb(X(2.2),e,.95,.98,ZBi,zc+.04));
    toilet(xt,zc);urinal(xu,zc);
    w.push(bx(.52,.16,.42,{x:xs,y:.78,z:zc+.21}));
    mr.push(rb(xs-.24,xs+.24,1.05,2.05,ZBi+.012,ZBi+.02));
    bar(X(.03),.72,zc+.15,X(.03),.72,zc+.75);bar(X(.03),.72,zc+.75,X(.03),1.45,zc+.75);   /* 隔間牆上的 L 型扶手 */
    bar(X(1.12),.72,zc,X(1.12),.72,zc+.72);                                                /* 馬桶旁的可掀扶手 */
    bar(X(1.37),1.25,zc+.22,X(2.13),1.25,zc+.22);bar(X(1.37),1.25,zc+.22,X(1.37),.75,zc+.22);bar(X(2.13),1.25,zc+.22,X(2.13),.75,zc+.22);
    st.push(rb(X(.012),X(.14),.68,.82,zc+.05,zc+.6),rb(X(.05),X(.35),0,.35,ZBi+.012,ZBi+.24));  /* 捲紙器、汙物桶 */
  });

  /* 中間：誰でもトイレ。馬桶在左後、造口沖洗槽與嬰兒座椅靠背牆、左牆兩座洗手台、右牆一片折疊台（只依導覽牌） */
  var m0=ROOMS[1][0],m1=ROOMS[1][1];
  cab.push(rb(m0,m0+1.3,0,.9,ZBi,zc));w.push(rb(m0,m0+1.3,.9,.93,ZBi,zc+.02));
  toilet(m0+.78,zc);
  bar(m0+.03,.72,zc+.15,m0+.03,.72,zc+.8);bar(m0+.03,.72,zc+.8,m0+.03,1.45,zc+.8);
  bar(m0+1.12,.72,zc,m0+1.12,.72,zc+.72);
  w.push(bx(.55,.3,.42,{x:m0+2.1,y:.7,z:ZBi+.22}),bx(.55,.5,.04,{x:m0+2.1,y:1.05,z:ZBi+.03}));
  w.push(bx(.42,.55,.32,{x:m0+2.78,y:.78,z:ZBi+.17}));
  [-.41,.46].forEach(function(z){w.push(bx(.42,.16,.52,{x:m0+.22,y:.78,z:z}));mr.push(rb(m0+.012,m0+.02,1.15,2.05,z-.25,z+.25));});
  cab.push(rb(m1-.12,m1-.012,.55,1.45,-.5,.45));
  st.push(rb(m0+.012,m0+.14,.68,.82,zc+.25,zc+.75));

  /* 各間門內的開關按鈕柱 */
  [[DOORS[0][1]-.35,.95],[DOORS[1][1]-.35,.95],[DOORS[2][1]-.05,.95]].forEach(function(p){w.push(bx(.1,1.15,.1,{x:p[0],y:.575,z:p[1]}));});

  put(w,WH);put(cab,0xe6e3da);put(st,STEEL);put(mr,MIRROR);

  /* 天花板嵌燈（夜晚亮） */
  var dl=[];ROOMS.forEach(function(r){var c=(r[0]+r[1])/2;dl.push(cy(.07,.07,.01,{x:c-.7,y:H-.005,z:-.4},12),cy(.07,.07,.01,{x:c+.7,y:H-.005,z:.6},12));});
  put(dl,night?WARM:0xf6f4ee,{glow:true});

  /* 整座等比例縮為 S */
  k.group.children.forEach(function(m){m.position.multiplyScalar(S);m.scale.multiplyScalar(S);});
}});
