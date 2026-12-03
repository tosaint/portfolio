/* 第 13 番　東三丁目｜田村奈穗（2020）
   狀態：含內部（精細版）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（街道側）朝 +z；整座在半徑 5.2 的圓內。

   依據：
   - Xian 的現場照片 19 張：白天正面、斜看長向立面、無障礙廁所那一端、街道對面的正立面、
     女廁那一端、無障礙廁所內部；夜晚正面、斜看、入口近景、女廁那一端。
   - 現場的觸知案內圖（「案内図 Guide Map」）。平面的輪廓、隔間、器具位置都從這張圖量取：
     下面 R() 裡的數字就是照片中案內圖的像素座標（mx＝案內圖橫向，my＝案內圖縱向）。

   平面怎麼讀：
   - 細長的直角梯形。前面（街道側）是三片前後錯開的紅色牆板，後面是一道斜牆，整座從無障礙那端的
     約 3.7 公尺深，收到女廁那端的約 0.4 公尺。
   - 由左到右（面向建築）：無障礙廁所（門開在左端短邊）、男廁、女廁。
   - 男廁、女廁的入口在牆板錯開的地方，朝向左（-x），前面立一片霧面不鏽鋼板遮視線。
   - 屋頂是一整片薄板，前緣是一條斜直線，剛好擦過三片牆板的左端；所以每片牆板上方都露出一塊
     越往右越寬的三角形簷底，這是這座最明顯的特徵（夜晚會整片發出橘光）。

   尺寸都是估的：
   - 比例基準：無障礙廁所的拉門寬約 1.07 公尺，換算案內圖 1 像素 = 0.0079 公尺。
     得到總長約 8.4 公尺、無障礙那端深約 3.7 公尺。案內圖是觸知圖，比例可能有簡化。
   - 高度由照片估：牆板與屋頂 3.2 公尺、入口 2.2 公尺、室內天花 2.7 公尺。
   - 整體略向前後挪動置中，讓最遠的兩角（左後角與右前簷角）都在範圍圓內，沒有縮小。

   可以掀開的部位：屋頂、簷底發光板、室內天花的 userData.roof 是 true，頁面把它們隱藏就能俯看內部。

   零件類別（kit.js 的 part，2026-12-03 標，形狀沒有動）：wall 紅色牆板、端牆與門、斜後牆、入口的混凝土門頭、
   不鏽鋼遮屏；roof 屋頂、簷底發光板、室內天花；site 人行鋪面、導盲磚、站名柱、上照燈；floor 室內地坪；
   inner 白色那一件（隔間牆、內襯和馬桶、洗手台合併在一起，只能標一類）；fixture 灰色設備、扶手、鏡子。

   沒有做：
   - 背後的鐵道邊坡、竹叢、旁邊的防災倉庫與計程車（照片交代就好）。
   - 門上的男女與無障礙標示、站名柱上的字（規格：不放文字與圖示）。
   - 男廁、女廁入口內的實際隔間門片位置是依案內圖推估；女廁最尖端那一間很窄，照圖做。
   - 牆板在照片裡略呈鋸齒狀斜放，這裡依案內圖做成平行。 */
ToiletKit.register(13,{name:"東三丁目",by:"田村奈穗",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,box=k.box,WH=k.WHITE,CON=k.CONCRETE,PI=Math.PI,night=k.night;
  var S=.0079,H=3.2,HC=2.7,HD=2.2,TP=.1,TW=.06;      /* 比例、牆板高、天花、入口高、牆板厚、隔間厚 */
  var RED=0xcf3b2b,DOORRED=0xb8322a,STEEL=0xc4c7c8,FLOOR=0x8e8f8b,PAVE=0x6f706d,GREY=0xd8d8d4,TACT=0xc9a63a,MIRROR=0xbfcdd3;

  /* ---------- 案內圖座標 → 公尺 ---------- */
  function R0(mx,my){return [(my-1493)*S,-(mx-789.5)*S];}
  var A0=R0(1120,960),W1c=R0(646,960),W3c=R0(459,1686),TB0=R0(513,2026);
  /* 屋頂前緣：一條斜直線，擦過三片牆板的左端，略往前 */
  var e0=[W1c[0],W1c[1]+.06],e1=[W3c[0],W3c[1]+.01],eS=(e1[1]-e0[1])/(e1[0]-e0[0]);
  function eaveZ(x){return e0[1]+(x-e0[0])*eS;}
  var XL=A0[0],XR=TB0[0];
  var OX=0,OZ=-(A0[1]-.03+eaveZ(XR+.04))/2;               /* 置中：左後角與右前簷角對稱 */
  function R(mx,my){var p=R0(mx,my);return [p[0]+OX,p[1]+OZ];}
  function EZ(x){return eaveZ(x-OX)+OZ;}

  /* ---------- 小工具（同第 1 番） ---------- */
  function tf(g,o){o=o||{};var m=new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),
      new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1));
    var n=g.index?g.toNonIndexed():g.clone();n.applyMatrix4(m);return n;}
  function merge(list){var n=0,i,p,off=0,a;for(i=0;i<list.length;i++)n+=list[i].attributes.position.array.length;
    a=new Float32Array(n);for(i=0;i<list.length;i++){p=list[i].attributes.position.array;a.set(p,off);off+=p.length;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.BufferAttribute(a,3));g.computeVertexNormals();return g;}
  function slab(pts,h){var s=new T.Shape(),i;for(i=0;i<pts.length;i++){if(i)s.lineTo(pts[i][0],-pts[i][1]);else s.moveTo(pts[i][0],-pts[i][1]);}
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}
  function wall(x0,z0,x1,z1,h,t){t=t||TW;var dx=x1-x0,dz=z1-z0,L=Math.sqrt(dx*dx+dz*dz),nx=-dz/L*t/2,nz=dx/L*t/2;
    return slab([[x0+nx,z0+nz],[x1+nx,z1+nz],[x1-nx,z1-nz],[x0-nx,z0-nz]],h);}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||14),o);}
  function roof(m){return k.tag(m,"roof");}

  /* 夜晚牆板被地面上照燈打亮：下緣最亮、往上漸暗、近簷底又被反光提亮 */
  var washTex=null;
  if(night&&typeof document!=="undefined"){var c=document.createElement("canvas");c.width=4;c.height=128;var g2=c.getContext("2d"),gr=g2.createLinearGradient(0,128,0,0);
    gr.addColorStop(0,"#ffc48c");gr.addColorStop(.1,"#f0702f");gr.addColorStop(.4,"#9a2f17");gr.addColorStop(.8,"#6e2010");gr.addColorStop(1,"#b23c18");
    g2.fillStyle=gr;g2.fillRect(0,0,4,128);washTex=new T.CanvasTexture(c);}
  function wash(m){k.tag(m,"wall");if(washTex){m.material.emissive=new T.Color(0xffffff);m.material.emissiveMap=washTex;m.material.emissiveIntensity=.6;m.material.needsUpdate=true;}return m;}
  function redPanel(x0,x1,z,o){o=o||{};var w=x1-x0;return wash(box(w,o.h||H,TP,RED,(x0+x1)/2,(o.h||H)/2+(o.y||0),z));}

  /* ---------- 平面上的定位點 ---------- */
  var P={E0:R(646,960),E1:R(1120,960),TB:R(513,2026),TF:R(459,2026),
    W1e:R(646,1306),W2s:R(546,1326),W2e:R(546,1679),W3s:R(459,1686)};
  var ZW1=P.E0[1],ZW2=P.W2s[1],ZW3=P.W3s[1];          /* 三片牆板的外面 */
  var Xa=R(0,1192)[0],Xs=R(0,1432)[0],Xw=R(0,1552)[0],Xf=R(0,1679)[0];
  var Zb=R(959,0)[1],Zs=R(733,0)[1],Zsd=R(659,0)[1];
  function rearZ(x){return P.E1[1]+(x-P.E1[0])/(P.TB[0]-P.E1[0])*(P.TB[1]-P.E1[1]);}
  var stepX1=(P.W1e[0]+P.W2s[0])/2,stepX2=(P.W2e[0]+P.W3s[0])/2;

  /* ================= 外觀 ================= */
  /* 三片前牆板（紅、薄、到屋頂），各自內縮半個板厚 */
  redPanel(XL,P.W1e[0],ZW1-TP/2);
  redPanel(P.W2s[0],P.W2e[0],ZW2-TP/2);
  redPanel(P.W3s[0],XR,ZW3-TP/2);

  /* 左端短邊（無障礙廁所的門在靠街角那一段）：牆、門楣、紅色拉門與把手、門框凹槽 */
  var dZ1=ZW1-.16,dZ0=dZ1-1.07,eZ=P.E1[1];
  wash(box(TP,H,dZ0-eZ,RED,XL+TP/2,H/2,(dZ0+eZ)/2));
  wash(box(TP,H,ZW1-dZ1,RED,XL+TP/2,H/2,(dZ1+ZW1)/2));
  wash(box(TP,H-HD,dZ1-dZ0,RED,XL+TP/2,(H+HD)/2,(dZ0+dZ1)/2));
  wash(box(.04,HD,1.07,DOORRED,XL+.07,HD/2,(dZ0+dZ1)/2));
  add(merge([bx(.04,.9,.03,{x:XL+.03,y:1.05,z:dZ1-.12}),bx(.04,.03,.03,{x:XL+.04,y:1.48,z:dZ1-.12}),bx(.04,.03,.03,{x:XL+.04,y:.62,z:dZ1-.12})]),0x2a2a2a,0,0,0,{part:"wall"});

  /* 斜後牆與右端的窄牆 */
  add(wall(P.E1[0],P.E1[1],P.TB[0],P.TB[1],H,TP),RED,0,0,0,{part:"wall"});
  box(TP,H,P.TF[1]-P.TB[1],RED,XR-TP/2,H/2,(P.TB[1]+P.TF[1])/2,{part:"wall"});

  /* 牆板錯開處的入口：清水混凝土的門頭與門側，門洞本身留空 */
  [[stepX1,ZW1,ZW2],[stepX2,ZW2,ZW3]].forEach(function(s){var x=s[0],z0=s[1]-TP,z1=s[2]-TP,w=z1-z0;
    box(.14,H-HD,w,CON,x,(H+HD)/2,(z0+z1)/2,{part:"wall"});
    box(.14,HD,.06,CON,x,HD/2,z0+.03,{part:"wall"});box(.14,HD,.06,CON,x,HD/2,z1-.03,{part:"wall"});
  });

  /* 霧面不鏽鋼遮屏：立在入口左前方，從地面到簷底，擋住從左邊看進門的視線；
     夜晚映著簷底的橘光、門裡的白光 */
  [[stepX1,ZW1,ZW2],[stepX2,ZW2,ZW3]].forEach(function(s){var x=s[0]-.72,z0=s[1]+.3,z1=s[2]-.02;
    add(new T.BoxGeometry(.025,H-.06,z1-z0),STEEL,x,(H-.06)/2+.01,(z0+z1)/2,{glow:night?0x6f5a52:false,part:"wall"});
  });

  /* 屋頂：一整片薄紅板。前緣是斜直線，在每片牆板上方露出三角形簷底 */
  var rp=[[XL-.05,EZ(XL-.05)],[XR+.04,EZ(XR+.04)],[XR+.04,P.TB[1]-.02],[XL-.05,P.E1[1]-.03]];
  roof(add(slab(rp,.06),RED,0,H,0));
  /* 簷底：只在室外那一塊（簷口到牆板之間的三角形），夜晚整片發橘光 */
  var sp=[[XL-.04,EZ(XL-.04)],[XR+.03,EZ(XR+.03)],[XR,ZW3-TP],[P.W3s[0],ZW3-TP],[stepX2,ZW2-TP],[P.W2s[0],ZW2-TP],[stepX1,ZW1-TP],[XL,ZW1-TP]];
  roof(add(slab(sp,.012),0xd9472f,0,H-.013,0,{glow:0xff5a1c}));

  /* 地面：前面的人行鋪面、無障礙門前的導盲磚、左前角的不鏽鋼站名柱（不放字）、上照燈 */
  add(slab([[XL-.1,EZ(XL)+.15],[XR+.1,EZ(XR)+.15],[XR+.1,ZW3-TP],[P.W3s[0],ZW3-TP],[stepX2,ZW2-TP],[P.W2s[0],ZW2-TP],[stepX1,ZW1-TP],[XL,ZW1-TP]],.02),PAVE,0,0,0,{part:"site"});
  add(merge([bx(.3,.012,.3,{x:XL-.25,y:.006,z:dZ1-.2}),bx(.3,.012,.3,{x:XL-.25,y:.006,z:dZ1-.52}),bx(.3,.012,.3,{x:XL-.57,y:.006,z:dZ1-.2}),bx(.3,.012,.3,{x:XL-.57,y:.006,z:dZ1-.52})]),TACT,0,0,0,{part:"site"});
  box(.12,1.35,.12,STEEL,XL-.25,.675,ZW1+.25,{part:"site"});
  var ul=[],xs=[[XL+.3,P.W1e[0]-.2,ZW1],[P.W2s[0]+.25,P.W2e[0]-.2,ZW2],[P.W3s[0]+.25,XR-.3,ZW3]];
  xs.forEach(function(r){var n=Math.max(2,Math.round((r[1]-r[0])/1.1)),i;for(i=0;i<=n;i++)ul.push(cy(.045,.045,.02,{x:r[0]+(r[1]-r[0])*i/n,y:.012,z:r[2]+.12},10));});
  ul.push(cy(.045,.045,.02,{x:XL-.12,y:.012,z:dZ0-.25},10),cy(.045,.045,.02,{x:XL-.12,y:.012,z:dZ1+.05},10));
  ul.push(cy(.045,.045,.02,{x:stepX1-.4,y:.012,z:ZW1+.15},10),cy(.045,.045,.02,{x:stepX2-.4,y:.012,z:ZW2+.15},10));
  add(merge(ul),0xf3efe4,0,0,0,{glow:0xfff2d6,part:"site"});

  /* ================= 內部 ================= */
  /* 地坪：灰色粉光水泥 */
  var fl=[[XL+TP,ZW1-TP],[stepX1,ZW1-TP],[stepX1,ZW2-TP],[stepX2,ZW2-TP],[stepX2,ZW3-TP],[XR-TP,ZW3-TP],[XR-TP,rearZ(XR)+.02],[XL+TP,rearZ(XL)+.06]];
  add(slab(fl,.03),FLOOR,0,0,0,{part:"floor"});
  /* 室內天花（可掀），夜晚微亮 */
  roof(add(slab(fl,.04),WH,0,HC,0,{glow:night?0x9a978e:false}));

  var w=[],g=[],st=[],mr=[];        /* 白色、淺灰、不鏽鋼、鏡面：各合併成一件 */
  function wl(x0,z0,x1,z1,h){w.push(wall(x0,z0,x1,z1,h||HC));}
  function toilet(x,z,ry,s){s=s||1;var c=Math.cos(ry||0),sn=Math.sin(ry||0);
    w.push(cy(.19*s,.14*s,.36*s,{x:x+sn*.2*s,y:.2*s,z:z+c*.2*s,ry:ry,s:[1,1,1.35]},14),cy(.2*s,.2*s,.04*s,{x:x+sn*.2*s,y:.4*s,z:z+c*.2*s,ry:ry,s:[1,1,1.35]},14),
      bx(.4*s,.32*s,.14*s,{x:x-sn*.05*s,y:.58*s,z:z-c*.05*s,ry:ry}));}
  function bar(x0,y0,z0,x1,y1,z1){var dx=x1-x0,dy=y1-y0,dz=z1-z0,L=Math.sqrt(dx*dx+dy*dy+dz*dz),m=new T.Matrix4();
    var q=new T.Quaternion().setFromUnitVectors(new T.Vector3(0,1,0),new T.Vector3(dx/L,dy/L,dz/L));
    var c2=new T.CylinderGeometry(.017,.017,L,6);c2.applyMatrix4(m.compose(new T.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q,new T.Vector3(1,1,1)));st.push(c2.toNonIndexed());}

  /* 無障礙廁所：與男廁的隔牆、後牆（後面是管道間）；
     馬桶靠後牆、右牆一字排開造口沖洗槽與洗手台，上方鏡子；兩側扶手；門內側的全身鏡 */
  wl(Xa,ZW1-TP,Xa,rearZ(Xa));
  wl(XL+TP,Zb,Xa,Zb);
  var tx=R(0,1092)[0];
  toilet(tx,Zb+.13,0);
  g.push(bx(.62,1.05,.16,{x:tx,y:.55,z:Zb+.11}));                              /* 馬桶後的設備矮牆 */
  w.push(bx(.5,.35,.36,{x:Xa-.22,y:.62,z:R(786,0)[1]}),bx(.42,.06,.38,{x:Xa-.22,y:.82,z:R(866,0)[1]}),bx(.2,.36,.1,{x:Xa-.08,y:.62,z:R(866,0)[1]}));
  mr.push(bx(.012,.7,.55,{x:Xa-.035,y:1.45,z:R(866,0)[1]}),bx(.6,1.5,.012,{x:XL+.9,y:1.15,z:ZW1-TP-.02}));
  bar(tx-.38,.95,Zb+.08,tx-.38,.95,Zb+.62);bar(tx-.38,.95,Zb+.62,tx-.38,.3,Zb+.62);
  bar(tx+.38,.75,Zb+.1,tx+.38,.75,Zb+.6);bar(tx+.38,.75,Zb+.1,tx+.38,1.5,Zb+.1);
  bar(Xa-.05,.85,R(786,0)[1]+.35,Xa-.05,.85,R(866,0)[1]-.3);

  /* 男廁：三座小便斗貼著無障礙的隔牆、靠前的一間（馬桶貼著前牆板）、後側洗手台 */
  [713,793,873].forEach(function(mx){var z=R(mx,0)[1];
    w.push(cy(.17,.13,.62,{x:Xa+.17,y:.78,z:z,ry:PI/2,s:[1,1,.8]},12));g.push(bx(.02,.55,.36,{x:Xa+.04,y:1.25,z:z}));});
  g.push(bx(.02,1.1,.04,{x:Xa+.38,y:1.05,z:(R(713,0)[1]+R(793,0)[1])/2}),bx(.02,1.1,.04,{x:Xa+.38,y:1.05,z:(R(793,0)[1]+R(873,0)[1])/2}));  /* 小便斗間的隔板 */
  w.push(wall(Xs,ZW2-TP,Xs,Zsd,2.1,.04),wall(Xs,Zs,Xw,Zs,2.1,.04));
  w.push(bx(.03,1.95,Zsd-Zs-.05,{x:Xs+.25,y:1.05,z:(Zs+Zsd)/2-.02,ry:-.6}));            /* 微開的隔間門 */
  toilet((Xs+Xw)/2,ZW2-TP-.13,PI);
  var sz=(rearZ(Xs)+Zs)/2;
  g.push(slab([[Xs,Zs],[Xw-.03,Zs],[Xw-.03,rearZ(Xw)+.05],[Xs,rearZ(Xs)+.05]],.82));          /* 斜線區：洗手台座 */
  w.push(bx(.42,.05,.36,{x:(Xs+Xw)/2,y:.845,z:sz}));
  st.push(cy(.016,.016,.2,{x:(Xs+Xw)/2,y:.95,z:sz-.12},8));
  mr.push(bx(.5,.6,.012,{x:(Xs+Xw)/2,y:1.45,z:rearZ((Xs+Xw)/2)+.09}));

  /* 男女之間的隔牆 */
  wl(Xw,ZW2-TP,Xw,rearZ(Xw));

  /* 女廁：入口內側第一間（門朝右，馬桶靠後）、洗手台貼前牆、最尖端一間 */
  wl(Xf,rearZ(Xf),Xf,R(693,0)[1]);                                                     /* 第一間的右側半牆，其餘是門 */
  w.push(bx(.03,1.95,ZW2-TP-R(646,0)[1]-.04,{x:Xf-.02,y:1.05,z:(ZW2-TP+R(646,0)[1])/2}));
  toilet(R(0,1599)[0],rearZ(R(0,1599)[0])+.16,0);
  w.push(bx(.42,.05,.32,{x:R(0,1572)[0],y:.8,z:R(586,0)[1]}));
  var sx=R(0,1819)[0];
  w.push(bx(.46,.05,.3,{x:sx,y:.8,z:ZW3-TP-.17}),bx(.36,.3,.14,{x:sx,y:.65,z:ZW3-TP-.09}));
  mr.push(bx(.42,.55,.012,{x:sx,y:1.42,z:ZW3-TP-.02}));
  var Xt=R(0,1880)[0];
  w.push(wall(Xt,rearZ(Xt),Xt,rearZ(Xt)+.12,HC),wall(Xt,ZW3-TP-.06,Xt,ZW3-TP,HC));
  w.push(bx(.03,1.95,ZW3-TP-.06-rearZ(Xt)-.12,{x:Xt,y:1.05,z:(ZW3-TP-.06+rearZ(Xt)+.12)/2}));
  var tz=(rearZ(R(0,1932)[0])+ZW3-TP)/2;
  toilet(R(0,1932)[0]-.12,tz,PI/2,.92);
  bar(Xt+.2,.75,ZW3-TP-.05,XR-.3,.75,ZW3-TP-.05);

  /* 前牆板、端牆、斜後牆的室內面：白色內襯 */
  w.push(bx(P.W1e[0]-XL-TP,HC,.02,{x:(XL+TP+P.W1e[0])/2,y:HC/2,z:ZW1-TP-.011}),
    bx(P.W2e[0]-P.W2s[0],HC,.02,{x:(P.W2s[0]+P.W2e[0])/2,y:HC/2,z:ZW2-TP-.011}),
    bx(XR-TP-P.W3s[0],HC,.02,{x:(P.W3s[0]+XR-TP)/2,y:HC/2,z:ZW3-TP-.011}),
    bx(.02,HC,dZ0-Zb,{x:XL+TP+.011,y:HC/2,z:(Zb+dZ0)/2}),bx(.02,HC-HD,dZ1-dZ0,{x:XL+TP+.011,y:(HC+HD)/2,z:(dZ0+dZ1)/2}),bx(.02,HC,ZW1-TP-dZ1,{x:XL+TP+.011,y:HC/2,z:(dZ1+ZW1-TP)/2}));
  (function(){var dx=P.TB[0]-P.E1[0],dz=P.TB[1]-P.E1[1],L=Math.sqrt(dx*dx+dz*dz),nx=-dz/L*(TP/2+.012),nz=dx/L*(TP/2+.012);
    w.push(wall(Xa+nx,rearZ(Xa)+nz,XR-.2+nx,rearZ(XR-.2)+nz,HC,.02));})();
  /* 牆裡的入口內側也是白色；夜晚室內燈亮，從門洞看得到白光 */
  /* 零件類別：白色那一件把隔間牆、內襯和衛生設備合併在一起，只能標一類，標 inner；其餘三件是設備 */
  add(merge(w),WH,0,.001,0,{glow:night?0xa9a69d:false,part:"inner"});
  add(merge(g),GREY,0,.001,0,{part:"fixture"});
  if(st.length)add(merge(st),0xb9bdbf,0,0,0,{part:"fixture"});
  add(merge(mr),MIRROR,0,0,0,{glow:night?0x5d676b:false,part:"fixture"});
}});
