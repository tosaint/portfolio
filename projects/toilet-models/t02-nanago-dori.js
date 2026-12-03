/* 第 2 番　七號通公園｜佐藤カズー（Hi Toilet）
   狀態：含內部。規格見 README.md。
   單位 1 = 1 公尺；原點在球心正下方的地面；正面（兩個入口所在的切面）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - 官方平面圖（有尺寸）：球殼寬 5,625；前緣到入口牆 535、入口牆到後方橫牆 2,525、橫牆到球殼後緣 1,325；
     室內以弧形矮牆的圓為界，だれでもトイレ 2,520、男子トイレ 2,080。
   - 官方剖面圖（換氣與光線示意）：矮牆頂的燈往上打亮球殼內面；空氣從球殼下緣與矮牆之間進入；中央管道間有爬梯，隔牆一路接到球頂。
   - 2026-12-03 Xian 傳來的夜間照片：傍晚全景、夜晚背面、夜晚斜角、Matterport 入口夜景。
   - 2026-11-30 Xian 的現場照片 17 張（外觀、入口、男廁內部）。

   尺寸：
   - 平面圖的寬、深、隔間分割照圖面；高度沒有標註，依剖面圖等比例量：球心高 1.35、球頂 4.21、球殼下緣離地 0.32、矮牆高 1.52。
   - 殼厚 0.12、管道間寬 0.6、門寬與設備位置是從圖面量的；設備大小是估的。

   夜晚（依夜間照片）：球殼下緣透出白光、灑在腳下的卵石上，球面由下往上漸暗；矮牆頂的燈把球殼內面打亮；入口兩盞壁燈往下照。
   地上的白色圓環是 AR 點，依 Xian 指示不做。

   零件類別：球殼（外皮、內皮、切口、下緣、通到球頂的隔牆）是 roof，可整個掀開俯看內部；入口牆與矮牆是 wall；地坪 floor；卵石 site；
   管道間、橫牆、門是 inner；衛生設備與燈是 fixture。

   沒有做：
   - 標示、牌面文字與螢幕內容（規格：不放標誌與圖示）；導覽牌、飲水台、樹。
   - 球面的直向模板接縫、管道間裡的爬梯。
   - 無障礙廁所與後方小間沒有內部照片，設備依平面圖符號擺放，形體是示意。 */
ToiletKit.register(2,{name:"七號通公園",by:"佐藤カズー",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,D=PI/180,night=k.night;
  var R=2.86,RI=2.74,HE=1.35,YB=.32,ZC=1.55,ZW=1.02,TW=.15;   /* 外半徑、內半徑、球心高、下緣高度、切口、入口牆面、牆厚 */
  var RL0=2.22,RL1=2.34,HL=1.52;                              /* 弧形矮牆的內外半徑與高度 */
  var XC0=.05,XC1=.66,XP=.22,HW=2.25,ZX=-1.55;                /* 管道間左右、通到球頂的隔牆、內牆高、後方橫牆 */
  var SHELL=0xefede6,FLOOR=0xa9a8a3,GREY=0xcfcdc8,DOOR=0xe3e2dc,MIRROR=0xbfcdd3,METAL=0x9aa0a4,PEBBLE=0xe6e3da,LIGHT=0xfff4e2;

  /* ---------- 小工具 ---------- */
  function put(g,c,part,o){return k.tag(add(g,c,0,0,0,o),part);}                /* 幾何已在最終座標 */
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),new T.Vector3(1,1,1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function bx(x0,x1,y0,y1,z0,z1){return tf(new T.BoxGeometry(x1-x0,y1-y0,z1-z0),{x:(x0+x1)/2,y:(y0+y1)/2,z:(z0+z1)/2});}
  function cy(r,h,o,seg){return tf(new T.CylinderGeometry(r,r,h,seg||12),o);}
  function fromArray(a){var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(new Float32Array(a),3));return g;}
  function merge(list){var a=[],i,j,p;for(i=0;i<list.length;i++){p=list[i].attributes.position.array;for(j=0;j<p.length;j++)a.push(p[j]);}
    var g=fromArray(a);g.computeVertexNormals();return g;}
  /* 用平面裁切：只留下 nx*x+ny*y+nz*z <= d 的那一側 */
  function clip(g,nx,ny,nz,d){var p=(g.index?g.toNonIndexed():g).attributes.position.array,out=[],i,j,v,s,a,b,sa,sb,t,poly;
    for(i=0;i<p.length;i+=9){v=[];s=[];for(j=0;j<3;j++){v.push([p[i+j*3],p[i+j*3+1],p[i+j*3+2]]);s.push(nx*v[j][0]+ny*v[j][1]+nz*v[j][2]-d);}
      poly=[];for(j=0;j<3;j++){a=v[j];b=v[(j+1)%3];sa=s[j];sb=s[(j+1)%3];if(sa<=0)poly.push(a);
        if((sa<=0)!==(sb<=0)){if(sa>0){t=a;a=b;b=t;t=sa;sa=sb;sb=t;}t=sa/(sa-sb);poly.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}}
      for(j=1;j+1<poly.length;j++)out.push(poly[0][0],poly[0][1],poly[0][2],poly[j][0],poly[j][1],poly[j][2],poly[j+1][0],poly[j+1][1],poly[j+1][2]);}
    var r=fromArray(out);r.computeVertexNormals();return r;}
  function flip(g){var p=g.attributes.position.array,i,j,t;for(i=0;i<p.length;i+=9)for(j=0;j<3;j++){t=p[i+3+j];p[i+3+j]=p[i+6+j];p[i+6+j]=t;}return g;}
  /* 球面：裁掉下緣以下與切口以前，法線直接用球心方向，表面才會平滑 */
  function sphere(r,inside){var g=clip(clip(tf(new T.SphereGeometry(r,64,40),{y:HE}),0,-1,0,-YB),0,0,1,ZC);if(inside)flip(g);
    var p=g.attributes.position.array,n=new Float32Array(p.length),i,s=inside?-1/r:1/r;
    for(i=0;i<p.length;i+=3){n[i]=p[i]*s;n[i+1]=(p[i+1]-HE)*s;n[i+2]=p[i+2]*s;}
    g.setAttribute("normal",new T.BufferAttribute(n,3));return g;}
  /* 平面上的形狀（x, z）往上擠出 h；arc 的角度從 +x 軸往 +z 量 */
  function slab(pts,h,y){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return tf(g,{y:y||0});}
  function arcPts(r,a0,a1,n){var o=[],i,a;for(i=0;i<=n;i++){a=(a0+(a1-a0)*i/n)*D;o.push([Math.cos(a)*r,Math.sin(a)*r]);}return o;}
  function arcBand(r0,r1,a0,a1,h,y,n){n=n||Math.max(6,Math.round(Math.abs(a1-a0)/5));return slab(arcPts(r1,a0,a1,n).concat(arcPts(r0,a1,a0,n)),h,y);}
  /* 立面上的形狀（a, y）沿厚度擠出：axis "z" 是面朝 +z 的牆，"x" 是面朝 +x 的牆（橫軸是 -z） */
  function plate(shape,t,axis,pos){var g=new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:40});
    return axis==="x"?tf(g,{ry:PI/2,x:pos}):tf(g,{z:pos});}
  function rect(x0,x1,y0,y1){var p=new T.Path();p.moveTo(x0,y0);p.lineTo(x0,y1);p.lineTo(x1,y1);p.lineTo(x1,y0);p.lineTo(x0,y0);return p;}

  /* 夜晚的漸層發光：依高度（axis "y"）或離中心的距離（axis "r"）從 stops 取色。白天不動 */
  function grad(m,axis,v0,v1,stops,dim){if(!night||typeof document==="undefined")return m;
    var g=m.geometry,p=g.attributes.position.array,n=p.length/3,uv=new Float32Array(n*2),i,v;
    for(i=0;i<n;i++){v=axis==="y"?p[i*3+1]:Math.sqrt(p[i*3]*p[i*3]+p[i*3+2]*p[i*3+2]);uv[i*2]=.5;uv[i*2+1]=Math.max(0,Math.min(1,(v-v0)/(v1-v0)));}
    g.setAttribute("uv",new T.BufferAttribute(uv,2));
    var c=document.createElement("canvas");c.width=4;c.height=128;var x=c.getContext("2d"),gr=x.createLinearGradient(0,128,0,0);
    stops.forEach(function(s){gr.addColorStop(s[0],s[1]);});x.fillStyle=gr;x.fillRect(0,0,4,128);
    var mt=m.material;mt.color.multiplyScalar(dim===undefined?.35:dim);mt.emissive=new T.Color(0xffffff);mt.emissiveMap=new T.CanvasTexture(c);mt.emissiveIntensity=1;
    if(dim===0){mt.alphaMap=mt.emissiveMap;mt.transparent=true;mt.opacity=1;mt.depthWrite=false;}   /* 只發光、越暗越透明，用在地上的光 */
    mt.needsUpdate=true;return m;}

  var awL=Math.asin(ZW/RL1)/D;                                 /* 矮牆在入口牆後面的那段角度 */

  /* ================= 球殼（roof：可掀） ================= */
  var rimO=Math.sqrt(R*R-ZC*ZC),rimI=Math.sqrt(RI*RI-ZC*ZC),botO=Math.sqrt(R*R-(HE-YB)*(HE-YB)),botI=Math.sqrt(RI*RI-(HE-YB)*(HE-YB));
  /* 外皮：夜晚下緣最亮、往上漸暗 */
  grad(put(sphere(R,false),SHELL,"roof"),"y",YB,HE+R,[[0,"#f3f1ea"],[.07,"#bdbbb5"],[.22,"#56575a"],[.5,"#2c2e32"],[1,"#1d1f23"]]);
  /* 內皮：夜晚被矮牆頂的燈打亮，越往球頂越暗 */
  grad(put(sphere(RI,true),WH,"roof"),"y",HL,HE+RI,[[0,"#fbf7ee"],[.45,"#e3ded2"],[1,"#a7a398"]],.3);
  grad(put(clip(tf(new T.RingGeometry(rimI,rimO,72),{y:HE,z:ZC}),0,-1,0,-YB),SHELL,"roof"),"y",YB,HE+R,[[0,"#f3f1ea"],[.4,"#77787a"],[1,"#3a3c40"]]);
  put(clip(tf(new T.RingGeometry(botI,botO,72),{rx:PI/2,y:YB}),0,0,1,ZC),SHELL,"roof",{glow:0xd9d6ce});
  /* 通到球頂的中央隔牆（剖面圖上那條線） */
  var ru=Math.sqrt(RI*RI-XP*XP),up=new T.Shape(),zu=Math.sqrt(ru*ru-(HW-HE)*(HW-HE));
  up.moveTo(-ZW,HW);up.lineTo(zu,HW);up.absarc(0,HE,ru,Math.asin((HW-HE)/ru),PI-Math.acos(ZW/ru),false);up.lineTo(-ZW,HW);
  grad(put(plate(up,.08,"x",XP+.04),WH,"roof"),"y",HW,HE+RI,[[0,"#ece8de"],[1,"#9e9a90"]],.3);

  /* ================= 地面 ================= */
  /* 卵石一圈、入口前的鋪面（地上的 AR 點圓環不做） */
  put(tf(new T.RingGeometry(RL1,3.05,72),{rx:-PI/2,y:.012}),PEBBLE,"site");
  put(slab(arcPts(RL1,awL,180-awL,24),.012),0xc9c6bd,"site");
  /* 夜晚：球殼下緣透出的光灑在卵石上，越往外越淡 */
  if(night){var pool=put(tf(new T.RingGeometry(RL1,3.9,72,2),{rx:-PI/2,y:.02}),0x000000,"site");
    grad(pool,"r",RL1,3.9,[[0,"#f2efe6"],[.25,"#a9a69c"],[.6,"#3c3b37"],[1,"#000000"]],0);
    pool.children[0].visible=false;}
  put(slab(arcPts(RL0,awL,-180-awL,48),.02),FLOOR,"floor",{glow:0x4f4e4a});

  /* ================= 入口牆與矮牆（wall） ================= */
  /* 弧形矮牆：從地面到 1.52，下半段在球殼下緣外露；牆頂外側的燈條 */
  put(arcBand(RL0,RL1,awL,-180-awL,HL,0,48),WH,"wall",{glow:0x8d8a83});
  put(arcBand(RL1,RL1+.006,awL,-180-awL,YB,0,48),WH,"wall",{glow:0xf3f1ea});      /* 球殼下緣外露的那一段，夜晚最亮 */
  put(arcBand(RL0,2.5,awL,-180-awL,.05,HL,48),WH,"wall");
  put(arcBand(2.44,2.5,awL,-180-awL,.04,HL+.05,48),LIGHT,"fixture",{glow:true});
  /* 入口牆：一整片，左邊是無障礙廁所的拉門，右邊是男廁的門洞 */
  var rw=Math.sqrt(RI*RI-ZW*ZW)+.02,xb=Math.sqrt(rw*rw-(HE-YB)*(HE-YB)),xg=Math.sqrt(RL1*RL1-ZW*ZW),a0=Math.asin((YB-HE)/rw);
  var AD=[-1.9,-.96],MD=[1.1,1.95],DH=2.1;
  var face=new T.Shape();face.moveTo(-xg,0);face.lineTo(xg,0);face.lineTo(xg,YB);face.lineTo(xb,YB);face.absarc(0,HE,rw,a0,PI-a0,false);face.lineTo(-xg,YB);face.lineTo(-xg,0);
  face.holes.push(rect(AD[0],AD[1],0,DH),rect(MD[0],MD[1],0,DH));
  put(plate(face,TW,"z",ZW-TW),WH,"wall",{glow:0x4a4a4c});
  /* 門與門之間微微凸出的牆板、兩個門的厚門框 */
  var fr=[bx(AD[1]+.08,MD[0]-.08,0,2.2,ZW,ZW+.07)];
  [AD,MD].forEach(function(d){fr.push(bx(d[0]-.09,d[0],0,DH+.09,ZW,ZW+.11),bx(d[1],d[1]+.09,0,DH+.09,ZW,ZW+.11),bx(d[0],d[1],DH,DH+.09,ZW,ZW+.11));});
  put(merge(fr),WH,"wall",{glow:0x58585a});
  /* 拉門、門上的感應器、門左的按鈕、門檻的格柵 */
  put(bx(AD[0],AD[1],0,DH,ZW-.11,ZW-.07),DOOR,"inner");
  put(merge([bx(-1.58,-1.28,DH-.07,DH,ZW-.07,ZW+.04),bx(-2.14,-2.06,.95,1.3,ZW,ZW+.03),
    bx(AD[0],AD[1],0,.02,ZW,ZW+.22),bx(MD[0],MD[1],0,.02,ZW-TW,ZW+.22)]),METAL,"fixture");
  /* 聲控面板（螢幕不放內容）與兩盞往下照的圓筒壁燈 */
  put(bx(-.3,.3,.98,1.38,ZW+.07,ZW+.1),WH,"fixture");
  put(bx(-.25,.25,1.08,1.34,ZW+.1,ZW+.11),0x3a3d40,"fixture",{glow:0xb9c2c8});
  put(merge([cy(.075,.2,{x:-.62,y:2.42,z:ZW+.1},16),cy(.075,.2,{x:.8,y:2.42,z:ZW+.1},16)]),WH,"fixture",{glow:0x8f8d86});
  put(merge([cy(.06,.01,{x:-.62,y:2.315,z:ZW+.1},16),cy(.06,.01,{x:.8,y:2.315,z:ZW+.1},16)]),LIGHT,"fixture",{glow:true});

  /* ================= 內部 ================= */
  var w=[],fx=[],gy=[],mt=[],mr=[];          /* 隔間（白）、設備（白）、灰色板、金屬、鏡子 */
  /* 中央管道間：男廁那側在洗手台處退縮；最後面開一個通道進後方小間 */
  var zb=-Math.sqrt(RL0*RL0-XC1*XC1),zp=[-2.05,-1.6];
  w.push(bx(XC0,XC1,0,HW,zp[1],.35),bx(XC0,.49,0,HW,.35,ZW-TW),bx(XC0,XC1,0,HW,zb,zp[0]),bx(XC0,XC1,2,HW,zp[0],zp[1]));
  /* 無障礙廁所與後方小間之間的橫牆 */
  w.push(bx(-Math.sqrt(RL0*RL0-ZX*ZX),XC0,0,HW,ZX-.1,ZX));

  /* 男廁：洗手台（鏡子貼在管道間）、圓角的高隔板、兩座落地小便斗與矮隔板、地板落水頭 */
  fx.push(bx(.49,1.1,0,.82,.12,.72),bx(.49,1.12,.82,.9,.1,.74));
  mr.push(bx(.49,.505,.98,2,.15,.7));
  mt.push(cy(.02,.2,{x:.62,y:.98,z:.42},8),cy(.025,.14,{x:.62,y:.96,z:.27},8));
  function board(x0,x1,y0,y1,r,z){var s=new T.Shape();s.moveTo(x0,y0);s.lineTo(x1,y0);s.lineTo(x1,y1-r);s.absarc(x1-r,y1-r,r,0,PI/2,false);s.lineTo(x0,y1);s.lineTo(x0,y0);return plate(s,.05,"z",z);}
  w.push(board(.49,1.2,0,2.05,.38,.06),board(XC1,1.08,.1,1.25,.1,-.63));
  [-.23,-.98].forEach(function(z){var s=new T.Shape();s.moveTo(XC1,.12);s.lineTo(XC1+.36,.12);s.lineTo(XC1+.4,.3);s.lineTo(XC1+.1,1.12);s.lineTo(XC1,1.12);s.lineTo(XC1,.12);
    fx.push(plate(s,.36,"z",z-.18));mt.push(tf(new T.CylinderGeometry(.03,.03,.012,10),{x:XC1+.125,y:.98,z:z,rz:PI/2-.35}));});
  gy.push(bx(XC1,XC1+.012,1.15,2.15,-1.25,-.75));
  mt.push(cy(.06,.012,{x:1.3,y:.026,z:-.6},10));

  /* 馬桶：x, z 是座位中心，ry 是面向（0＝朝 +z） */
  function toilet(x,z,ry){var c=Math.cos(ry),s=Math.sin(ry);
    fx.push(tf(new T.CylinderGeometry(.19,.15,.4,14),{x:x,y:.2,z:z}),bx(-.2,.2,.36,.78,-.09,.09).applyMatrix4(new T.Matrix4().makeRotationY(ry)).translate(x-s*.33,0,z-c*.33));}
  /* だれでもトイレ：靠管道間的馬桶與扶手、造口沖洗台、靠橫牆的洗手台與鏡子、摺疊尿布台 */
  toilet(-.3,-.76,-PI/2);
  mt.push(cy(.017,.7,{x:-.3,y:.72,z:-1.08,rz:PI/2},6),cy(.017,.6,{x:-.3,y:.72,z:-.44,rz:PI/2},6),cy(.017,.6,{x:-.62,y:.72,z:-1.08,rx:PI/2},6));
  fx.push(bx(-.55,XC0,.6,.9,.15,.62),bx(-.5,XC0,.9,1.05,.2,.58));
  fx.push(bx(-1.68,-1.18,.72,.86,ZX,ZX+.45),bx(-1.6,-1.26,.4,.72,ZX,ZX+.12));
  mr.push(bx(-1.68,-1.18,1,1.75,ZX,ZX+.015));
  gy.push(bx(-1.1,-.35,.75,1.55,ZX,ZX+.12));
  /* 後方小間：從男廁穿過管道間進去，裡面一座馬桶 */
  toilet(-.55,-1.95,0);
  mt.push(cy(.017,.7,{x:-1.05,y:.72,z:-1.95,rx:PI/2},6));

  put(merge(w),WH,"inner");put(merge(fx),WH,"fixture");put(merge(gy),GREY,"inner");put(merge(mt),METAL,"fixture");
  put(merge(mr),MIRROR,"fixture",{mirror:.6});
}});
