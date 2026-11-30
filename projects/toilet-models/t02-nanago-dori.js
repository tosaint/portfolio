/* 第 2 番　七號通公園｜佐藤カズー（Hi Toilet）
   狀態：含內部。規格見 README.md。
   單位 1 = 1 公尺；原點在球心正下方的地面；正面（兩個入口所在的切面）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 17 張（四周外觀、切面與兩個入口、男廁內部、從男廁往外看）。
   - 現場的觸知平面牌：圓形平面、一道前後向的隔牆、左前是無障礙廁所、左後是設備間、右半是男廁。

   尺寸都是估的（沒有圖面尺寸，以門高約 2.1 公尺和照片透視換算）：
   - 球殼外半徑 2.95、球心高 1.45，所以最寬處直徑 5.9、頂高 4.4；殼厚 0.2。
   - 球在離地 0.25 處截平，底下是內縮的圓形基座（半徑 2.5）。
   - 球殼正面在 z = 1.45 切開，入口牆面退在 z = 0.9，中間是 0.55 深的拱形雨遮。
   - 男廁：弧形矮牆高 1.5、半徑 2.15；管道牆高 2.3；高隔板 2.05、矮隔板 1.25。

   可以掀開的部位：球殼（外皮、內皮、切口與底緣）和隔牆的上半段，userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   沒有做：
   - 標示、牌面文字與螢幕內容（規格：不放標誌與圖示）；立式導覽牌和飲水台在範圍圓之外，沒有放。
   - 球面上的直向模板接縫、外圍的樹與步道。
   - 無障礙廁所內部沒有照片，馬桶、洗手台與扶手是示意，位置是猜的；設備間是空的。
   - 夜晚沒有現場照片，亮法是依白天照片推估：兩盞壁燈、螢幕、男廁矮牆後方的暖色間接光。 */
ToiletKit.register(2,{name:"七號通公園",by:"佐藤カズー",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI,D=PI/180;
  var R=2.95,RI=2.75,HE=1.45,YB=.25,ZC=1.45,ZW=.9,TW=.15;   /* 外半徑、內半徑、球心高、截平高度、切口、入口牆面、牆厚 */
  var RP=2.5,RF=2.35;                                       /* 基座外半徑、室內地坪半徑 */
  var SHELL=0xefede6,FLOOR=0xa9a8a3,GREY=0xcfcdc8,DOOR=0xe3e2dc,MIRROR=0xbfcdd3,WARM=0xffe0a0,METAL=0x9aa0a4,PEBBLE=0xe6e3da;

  /* ---------- 小工具 ---------- */
  function put(g,c,o){return add(g,c,0,0,0,o);}                                   /* 幾何已在最終座標 */
  function roof(m){m.userData.roof=true;m.name="roof";return m;}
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
  /* 球面：裁掉截平面以下與切口以前，法線直接用球心方向，表面才會平滑 */
  function sphere(r,inside){var g=clip(clip(tf(new T.SphereGeometry(r,64,40),{y:HE}),0,-1,0,-YB),0,0,1,ZC);if(inside)flip(g);
    var p=g.attributes.position.array,n=new Float32Array(p.length),i,s=inside?-1/r:1/r;
    for(i=0;i<p.length;i+=3){n[i]=p[i]*s;n[i+1]=(p[i+1]-HE)*s;n[i+2]=p[i+2]*s;}
    g.setAttribute("normal",new T.BufferAttribute(n,3));return g;}
  /* 平面上的形狀（x, z）往上擠出 h；arc 的角度從 +x 軸往 +z 量 */
  function slab(pts,h,y){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return tf(g,{y:y||0});}
  function arcPts(r,a0,a1,n){var o=[],i,a;for(i=0;i<=n;i++){a=(a0+(a1-a0)*i/n)*D;o.push([Math.cos(a)*r,Math.sin(a)*r]);}return o;}
  function arcBand(r0,r1,a0,a1,h,y,n){n=n||Math.max(6,Math.round(Math.abs(a1-a0)/5));return slab(arcPts(r1,a0,a1,n).concat(arcPts(r0,a1,a0,n)),h,y);}
  /* 立面上的形狀（a, y）沿厚度擠出：axis "z" 是面朝 +z 的牆，"x" 是面朝 +x 的牆 */
  function plate(shape,t,axis,pos){var g=new T.ExtrudeGeometry(shape,{depth:t,bevelEnabled:false,curveSegments:40});
    return axis==="x"?tf(g,{ry:PI/2,x:pos}):tf(g,{z:pos});}
  function rect(x0,x1,y0,y1){var p=new T.Path();p.moveTo(x0,y0);p.lineTo(x0,y1);p.lineTo(x1,y1);p.lineTo(x1,y0);p.lineTo(x0,y0);return p;}

  /* ================= 外觀 ================= */
  /* 球殼（可掀）：外皮、內皮、正面切口的環、截平處的底緣 */
  var rimO=Math.sqrt(R*R-ZC*ZC),rimI=Math.sqrt(RI*RI-ZC*ZC),botO=Math.sqrt(R*R-(HE-YB)*(HE-YB)),botI=Math.sqrt(RI*RI-(HE-YB)*(HE-YB));
  roof(put(sphere(R,false),SHELL));
  roof(put(sphere(RI,true),WH));
  roof(put(clip(tf(new T.RingGeometry(rimI,rimO,72),{y:HE,z:ZC}),0,-1,0,-YB),SHELL));
  roof(put(clip(tf(new T.RingGeometry(botI,botO,72),{rx:PI/2,y:YB}),0,0,1,ZC),SHELL));

  /* 內縮的圓形基座（到入口牆面為止）、外圍一圈白色卵石 */
  var aw=Math.asin(ZW/RP)/D;
  put(arcBand(RF,RP,aw,-180-aw,YB,0,48),SHELL);
  put(tf(new T.RingGeometry(RP,3.05,64),{rx:-PI/2,y:.015}),PEBBLE);

  /* 入口牆面：拱形的一整片，左邊是無障礙廁所的拉門，右邊是男廁的門洞 */
  var rw=Math.sqrt(RI*RI-ZW*ZW)+.02,xb=Math.sqrt(rw*rw-(HE-YB)*(HE-YB)),a0=Math.asin((YB-HE)/rw);
  var AD=[-2,-1.05],MD=[1.15,1.95],DH=2.15;                                        /* 兩個門的左右邊、門高 */
  var face=new T.Shape();face.moveTo(-xb,0);face.lineTo(xb,0);face.lineTo(xb,YB);face.absarc(0,HE,rw,a0,PI-a0,false);face.lineTo(-xb,0);
  face.holes.push(rect(AD[0],AD[1],0,DH),rect(MD[0],MD[1],0,DH));
  put(plate(face,TW,"z",ZW-TW),WH);
  /* 兩個門的厚門框 */
  var fr=[];[AD,MD].forEach(function(d){fr.push(bx(d[0]-.13,d[0],0,DH+.13,ZW,ZW+.09),bx(d[1],d[1]+.13,0,DH+.13,ZW,ZW+.09),bx(d[0],d[1],DH,DH+.13,ZW,ZW+.09));});
  put(merge(fr),WH);
  /* 拉門、門上的感應器、門左的按鈕、門檻的格柵 */
  put(bx(AD[0],AD[1],0,DH,ZW-.1,ZW-.06),DOOR);
  put(merge([bx(-1.68,-1.37,DH-.07,DH,ZW-.06,ZW+.06),bx(-2.24,-2.16,.95,1.3,ZW,ZW+.03),
    bx(AD[0],AD[1],0,.02,ZW,ZW+.2),bx(MD[0],MD[1],0,.02,ZW-TW,ZW+.2)]),METAL);
  /* 聲控面板（螢幕不放內容）與兩盞圓筒壁燈 */
  put(bx(-.72,-.12,.95,1.35,ZW,ZW+.03),WH);
  put(bx(-.67,-.17,1.06,1.31,ZW+.03,ZW+.04),0x3a3d40,{glow:0x8a8f84});
  put(merge([cy(.085,.22,{x:-.62,y:2.25,z:ZW+.11},16),cy(.085,.22,{x:.62,y:2.35,z:ZW+.11},16)]),WH,{glow:0x8a7a52});

  /* ================= 內部 ================= */
  put(tf(new T.CylinderGeometry(RF,RF,.02,56),{y:.01}),FLOOR);
  var w=[],g=[],m=[];                       /* 白色、灰色、金屬：各合併成一件 */
  var XD=.15,XU=.6,HW=2.3;                  /* 隔牆的無障礙側、男廁側（中間是管道間）、牆高 */

  /* 中央前後向的管道牆、它上方一直接到球殼的薄牆（可掀） */
  var zb=-Math.sqrt(RF*RF-XU*XU);
  w.push(bx(XD,XU,0,HW,zb,ZW-TW));
  var ru=Math.sqrt(RI*RI-XD*XD),up=new T.Shape(),zu=Math.sqrt(ru*ru-(HW-HE)*(HW-HE));
  up.moveTo(-(ZW-TW),HW);up.lineTo(zu,HW);up.absarc(0,HE,ru,Math.asin((HW-HE)/ru),PI-Math.acos((ZW-TW)/ru),false);up.lineTo(-(ZW-TW),HW);
  roof(put(plate(up,.12,"x",XD+.1),WH));                                            /* 這片牆的橫軸是 -z */

  /* 男廁：弧形矮牆、牆頂的平台、平台後方打在球殼內側的暖光 */
  var af=Math.asin((ZW-TW)/2.15)/D,ab=Math.atan2(-Math.sqrt(2.15*2.15-XU*XU),XU)/D;
  w.push(arcBand(2.07,2.15,af,ab,1.5,0));
  w.push(arcBand(2.07,2.6,af,ab,.04,1.5));
  put(arcBand(2.6,2.72,af,ab,.03,1.5),WARM,{glow:WARM});
  /* 洗手台：一進門左手邊，鏡子貼在管道牆上，上方有一段降板；右邊是圓角的高隔板 */
  w.push(bx(XU,1.15,0,.82,.02,ZW-TW),bx(XU,1.15,2.15,HW,-.03,ZW-TW),bx(.68,1.1,.82,.94,.12,.62));
  put(bx(XU,XU+.015,.95,2.1,.04,ZW-TW-.02),MIRROR);
  m.push(cy(.02,.2,{x:.72,y:1.02,z:.37},8),cy(.025,.16,{x:.72,y:1,z:.2},8));
  function board(x1,y0,y1,r,z){var s=new T.Shape();s.moveTo(XU,y0);s.lineTo(x1,y0);s.lineTo(x1,y1-r);s.absarc(x1-r,y1-r,r,0,PI/2,false);s.lineTo(XU,y1);s.lineTo(XU,y0);return plate(s,.05,"z",z);}
  w.push(board(1.2,0,2.05,.38,-.05),board(1.02,.1,1.25,.1,-.88));
  /* 兩座落地小便斗（側面是上窄下寬的楔形）、牆上的檢修板、盡頭通往設備間的窄門 */
  [-.48,-1.25].forEach(function(z){var s=new T.Shape();s.moveTo(XU,.12);s.lineTo(XU+.36,.12);s.lineTo(XU+.4,.3);s.lineTo(XU+.1,1.12);s.lineTo(XU,1.12);s.lineTo(XU,.12);
    w.push(plate(s,.36,"z",z-.18));m.push(tf(new T.CylinderGeometry(.03,.03,.012,10),{x:XU+.125,y:.98,z:z,rz:PI/2-.35}));});
  g.push(bx(XU,XU+.012,1.15,2.25,-1.05,-.62),bx(XU,XU+.02,0,2.05,zb+.08,-1.62));
  m.push(cy(.06,.012,{x:1.25,y:.026,z:-.75},10));                                   /* 地板落水頭 */

  /* 無障礙廁所與後面的設備間：一道橫牆隔開。裡面的設備是示意 */
  var zx=-1.3,xl=-Math.sqrt(RF*RF-zx*zx);
  w.push(bx(xl,XD,0,HW,zx-.1,zx));
  w.push(tf(new T.CylinderGeometry(.19,.15,.4,14),{x:-.75,y:.2,z:zx+.42}),bx(-.93,-.57,.36,.8,zx,zx+.18),bx(-.25,XD,.7,.84,-.55,-.05));
  m.push(cy(.017,.7,{x:-1.15,y:.7,z:zx+.03,rz:PI/2},6),cy(.017,.7,{x:-1.15,y:.85,z:zx+.35,rx:PI/2},6));

  put(merge(w),WH);put(merge(g),GREY);put(merge(m),METAL);
}});
