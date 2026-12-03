/* 第 7 番　代代木八幡｜伊東豊雄
   狀態：含內部（第二輪加細）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面（路口側）朝 +z；整座在半徑 5.2 的圓內，比例 1:1，未縮小。

   依據：
   - Xian 的現場照片 14 張（路口遠景、正面、左前、右前、女廁與無障礙廁所之間的內院、男廁小便斗凹室兩向）。
   - 2026-12-03 加的 4 張：夜景全景與女廁入口近景各一（夜間亮法），女廁背面與男廁背面的廣角各一（屋簷外挑、牆腳、磁磚地坪的輪廓）。
   - 2026-12-03 下午加的官方照片（白天全景、內院、牆腳近景、屋簷仰視、夜景、無障礙廁所內部、高窗內側）：
     屋蓋頂面與屋簷是淺灰白（不是棕色），直櫺是白色細桿，高窗是淡奶黃；磁磚漸層偏灰紫，白色勾縫；
     牆腳外攤的那一段又漸漸變淺，接到淺米粉色的磁磚地坪；夜裡牆面是均勻的灰白；
     無障礙廁所的洗手台在一道平直的高牆前，鏡子是直立長方形。
   - 現場的觸知平面牌：三座圓筒的位置與大小、各間隔間、門的方向、設備位置都照它排。
     平面牌下方＝正面（「現在地」在男廁正面）。

   尺寸都是估的：
   - 比例基準：男廁圓筒直徑約 3.1 公尺（由正面照片的門高 2 公尺推算），其餘依平面牌等比例換算，
     得到無障礙圓筒直徑約 3.8、女廁兩個圓瓣各約 2.2 公尺。
   - 高度由照片估：磁磚牆 2.6、高窗帶 0.4、屋蓋外挑 0.42、門與開口高 2.1、牆腳外攤半徑 0.36。
   - 圓形磁磚地坪沿著各座外擴約 0.55 公尺，在內院連成一片；外緣是照片目測。
   - 磁磚漸層分六條色帶，比例照正面照片目測。

   零件類別（kit.js 的 part）：site 地坪、floor 室內地板、wall 磁磚外殼與牆的內面、roof 屋蓋、glass 高窗帶與直櫺、
   inner 隔牆、管道櫃與門、fixture 衛生設備與燈。屋蓋同時是 userData.roof，頁面隱藏它就能俯看內部。

   沒有做：
   - 男廁後方的清水模彎牆、洗手台與壁燈，男廁旁的清水模方柱，以及那段半戶外通道的牆（依 Xian 指示）。
   - 後方代代木八幡宮的石階、石垣、樹（現場照片說明環境，3D 只做公廁本體）。
   - 門上與牆上的標示、觸知平面牌上的文字（規格：不放標誌與圖示），只留空白牌面。
   - 夜晚依 2026-12-03 的兩張夜景：屋蓋底被高窗帶往上的光打得很亮、高窗帶整圈暖光、磁磚牆上緣被屋蓋底反光照亮往下漸暗、
     牆腳與內院地坪有暖色光暈、門口與室內透出暖光。地上的 AR 點圓環依 Xian 指示不做。
   - 衛生設備是簡化形體；門都畫成關著。 */
ToiletKit.register(7,{name:"代代木八幡",by:"伊東豊雄",level:"含內部",build:function(k){
  var T=k.THREE,add=k.add,PI=Math.PI,D=PI/180,night=k.night,i,j;
  var H=2.6,HG=.4,HD=2.1,TW=.14,FR=.36,UT=1.28;   /* 牆高、高窗帶、開口高、牆厚、牆腳外攤半徑、磁磚貼圖一格的寬 */
  var WH=0xf6f3ec,CREAM=0xf2ead9,GREY=0xc9c6c0,DARK=0x6c6864,STEEL=0xb9bcbd,MIRROR=0xbfcdd3,WARM=0xffd98a;
  var ROOF=0xd3d1cc,RIM=0xbebbb5,SOFFIT=0xf4f2ed;

  /* 三座圓筒（女廁是兩個圓瓣）：圓心與半徑由平面牌換算 */
  var MP={x:-.065,z:-2.15,r:1.89},WB={x:-3.57,z:.65,r:1.1},WF={x:-2.61,z:1.55,r:1.1},MN={x:2.45,z:1.96,r:1.55};

  /* ---------- 幾何小工具 ---------- */
  function tf(g,o){o=o||{};g=g.clone();g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(o.x||0,o.y||0,o.z||0),
      new T.Quaternion().setFromEuler(new T.Euler(o.rx||0,o.ry||0,o.rz||0,"YXZ")),new T.Vector3(o.s?o.s[0]:1,o.s?o.s[1]:1,o.s?o.s[2]:1)));return g;}
  function merge(list){var nv=0,ni=0,l,g,c;for(l=0;l<list.length;l++){g=list[l];if(!g.attributes.normal)g.computeVertexNormals();
      c=g.attributes.position.count;nv+=c;ni+=g.index?g.index.count:c;}
    var P=new Float32Array(nv*3),N=new Float32Array(nv*3),U=new Float32Array(nv*2),I=new Uint32Array(ni),ov=0,oi=0;
    for(l=0;l<list.length;l++){g=list[l];c=g.attributes.position.count;P.set(g.attributes.position.array,ov*3);N.set(g.attributes.normal.array,ov*3);
      if(g.attributes.uv)U.set(g.attributes.uv.array,ov*2);
      if(g.index){for(j=0;j<g.index.count;j++)I[oi+j]=g.index.array[j]+ov;oi+=g.index.count;}else{for(j=0;j<c;j++)I[oi+j]=j+ov;oi+=c;}ov+=c;}
    var m=new T.BufferGeometry();m.setAttribute("position",new T.BufferAttribute(P,3));m.setAttribute("normal",new T.BufferAttribute(N,3));
    m.setAttribute("uv",new T.BufferAttribute(U,2));m.setIndex(new T.BufferAttribute(I,1));return m;}
  function slab(pts,h){var s=new T.Shape();pts.forEach(function(p,n){if(n)s.lineTo(p[0],-p[1]);else s.moveTo(p[0],-p[1]);});
    var g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false});g.rotateX(-PI/2);return g;}
  function bx(w,h,d,o){return tf(new T.BoxGeometry(w,h,d),o);}
  function cy(rt,rb,h,o,seg){return tf(new T.CylinderGeometry(rt,rb,h,seg||14),o);}
  function on(C,a,off){return [C.x+Math.cos(a*D)*(C.r+(off||0)),C.z+Math.sin(a*D)*(C.r+(off||0))];}
  function arcPts(C,off,a0,a1,n){var o=[];n=n||Math.max(3,Math.ceil(Math.abs(a1-a0)/6));for(var q=0;q<=n;q++)o.push(on(C,a0+(a1-a0)*q/n,off));return o;}
  function roof(m){k.tag(m,"roof");m.name="roof";return m;}
  function tag(m,p){return k.tag(m,p);}

  /* 沿著平面輪廓取點：每點帶外法線與弧長（弧長給磁磚貼圖用） */
  function path(arcs){var o=[],s=0,last=null;arcs.forEach(function(A){var C=A[0],n=Math.max(2,Math.ceil((A[2]-A[1])/4)),q,a,p;
      for(q=0;q<=n;q++){a=(A[1]+(A[2]-A[1])*q/n)*D;p={x:C.x+Math.cos(a)*C.r,z:C.z+Math.sin(a)*C.r,nx:Math.cos(a),nz:Math.sin(a)};
        if(last)s+=Math.hypot(p.x-last.x,p.z-last.z);p.s=s;o.push(p);last=p;}});return o;}
  /* 沿輪廓掃出一片牆面。rows 是剖面上的點 [離牆面的距離, 高度]，out 決定面朝外或朝內 */
  function sweep(pth,rows,out){var P=[],U=[],I=[],a,b,c,d,nr=rows.length;
    pth.forEach(function(p){rows.forEach(function(r){P.push(p.x+p.nx*r[0],r[1],p.z+p.nz*r[0]);U.push(p.s/UT,r[1]/H);});});
    for(i=0;i<pth.length-1;i++)for(j=0;j<nr-1;j++){a=i*nr+j;b=(i+1)*nr+j;c=b+1;d=a+1;if(out)I.push(a,c,b,a,d,c);else I.push(a,b,c,a,c,d);}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setAttribute("uv",new T.Float32BufferAttribute(U,2));
    g.setIndex(I);g.computeVertexNormals();return g;}
  /* 開口兩側的門框面（含外攤的牆腳剖面） */
  function jamb(p,prof){var P=[],I=[];prof.forEach(function(r){P.push(p.x+p.nx*r[0],r[1],p.z+p.nz*r[0]);});
    for(i=1;i<prof.length-1;i++)I.push(0,i,i+1);var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(P,3));g.setIndex(I);g.computeVertexNormals();return g;}
  /* 水平的帶狀面：牆頂與開口上緣 */
  function strip(pth,y,o0,o1){return sweep(pth.map(function(p){return p;}),[[o0,y],[o1,y]],true);}

  var flare=[];for(i=0;i<=6;i++){var t=i/6*PI/2;flare.push([FR-FR*Math.sin(t),FR-FR*Math.cos(t)]);}
  var lowRows=flare.concat([[0,HD]]),jProf=[[-TW,0]].concat(lowRows,[[-TW,HD]]);

  /* ---------- 磁磚：程序化貼圖（白→可可棕的六條色帶，圓形小磁磚） ---------- */
  function canvasTex(w,h,draw){if(typeof document==="undefined")return null;var c=document.createElement("canvas");c.width=w;c.height=h;
    draw(c.getContext("2d"));var t=new T.CanvasTexture(c);t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=4;return t;}
  function dots(g,x0,y0,w,h,pitch,rowH,rad,dot,grout){g.fillStyle=grout;g.fillRect(x0,y0,w,h);g.fillStyle=dot;
    for(var y=y0+rowH/2,row=0;y<y0+h+rowH;y+=rowH,row++)for(var x=(row%2?pitch/2:0);x<=w+pitch;x+=pitch){g.beginPath();g.arc(x0+x,y,rad,0,7);g.fill();}}
  /* 由上到下：白、灰米、米粉、灰粉、灰褐、最深；最後三段是外攤的牆腳，又漸漸變淺，接到地坪 */
  var BANDS=[[0,.3,"#f5f4f1","#cfcdc9"],[.3,.43,"#e4ddd7","#ece8e4"],[.43,.56,"#cfbfb5","#e4ddd8"],[.56,.68,"#b9a59a","#dad1cb"],[.68,.78,"#a48e84","#d0c6bf"],[.78,.862,"#927b72","#c8bdb6"],[.862,.92,"#a69289","#d0c6bf"],[.92,.96,"#b8a69d","#dad1cb"],[.96,1,"#c7b7ae","#e2dad4"]];
  var wallTex=canvasTex(512,1024,function(g){g.save();BANDS.forEach(function(b){var y0=Math.round(b[0]*1024),y1=Math.round(b[1]*1024);
      g.save();g.beginPath();g.rect(0,y0,512,y1-y0);g.clip();dots(g,0,y0,512,y1-y0,16,14,6.4,b[2],b[3]);g.restore();});g.restore();});
  var padTex=canvasTex(256,256,function(g){dots(g,0,0,256,256,16,14,6.4,"#bba89d","#dcd3cd");});
  if(padTex)padTex.repeat.set(1/.64,1/.64);
  /* 夜晚的牆：屋蓋底反光把磁磚上緣打亮、往下漸暗，牆腳被地上的光暈微微照亮（同一張磁磚圖乘上明暗漸層，磁磚點點仍看得見） */
  var wallGlow=night&&wallTex?canvasTex(512,1024,function(g){g.drawImage(wallTex.image,0,0);g.globalCompositeOperation="multiply";
    var gr=g.createLinearGradient(0,0,0,1024);gr.addColorStop(0,"#e0e0e0");gr.addColorStop(.15,"#a8a8a8");gr.addColorStop(.5,"#7a7a7a");
    gr.addColorStop(.85,"#6a6a6a");gr.addColorStop(1,"#8a8a8a");g.fillStyle=gr;g.fillRect(0,0,512,1024);}):null;
  function tiled(m,tex){if(tex){m.material.map=tex;m.material.needsUpdate=true;}else m.material.color.set(0xc9b5aa);return m;}

  /* ================= 三座圓筒的外殼 ================= */
  /* 每座：loop＝整圈輪廓（上段牆、高窗、牆頂用），lower＝開口以外的下段（含外攤牆腳），open＝開口 */
  function cusps(A,B){var dx=B.x-A.x,dz=B.z-A.z,d=Math.hypot(dx,dz),a=d/2,h=Math.sqrt(A.r*A.r-a*a),mx=A.x+dx/2,mz=A.z+dz/2,px=-dz/d,pz=dx/d;
    var p=[[mx+px*h,mz+pz*h],[mx-px*h,mz-pz*h]];return p[0][1]<p[1][1]?p:[p[1],p[0]];}   /* [後側（東北）, 前側（西南）] */
  var cu=cusps(WB,WF),NE=cu[0],SW=cu[1];
  function ang(C,p){return Math.atan2(p[1]-C.z,p[0]-C.x)/D;}
  var aF1=ang(WF,NE),aF2=ang(WF,SW),aB1=ang(WB,SW),aB2=ang(WB,NE);if(aB2<aB1)aB2+=360;if(aF2<aF1)aF2+=360;
  var vols=[
    {name:"MP",loop:[[MP,0,360]],lower:[[[MP,108,432]]],open:[[[MP,72,108]]]},
    {name:"MN",loop:[[MN,0,360]],lower:[[[MN,200,252]],[[MN,322,528]]],open:[[[MN,168,200]],[[MN,252,322]]]},
    {name:"W",loop:[[WF,aF1,aF2],[WB,aB1,aB2]],lower:[[[WF,-19,aF2],[WB,aB1,298]],[[WB,342,aB2],[WF,aF1,-61]]],open:[[[WB,298,342]],[[WF,-61,-19]]]}
  ];
  var outer=[],white=[],glass=[],frame=[];
  vols.forEach(function(v){var L=path(v.loop);
    white.push(strip(L,H,0,-TW));
    glass.push(sweep(L,[[-.06,H],[-.06,H+HG]],true));
    var last=-9;L.forEach(function(p){if(p.s-last>.78){last=p.s;frame.push(bx(.035,HG,.05,{x:p.x-p.nx*.06,y:H+HG/2,z:p.z-p.nz*.06,ry:Math.atan2(p.nx,p.nz)}));}});
    frame.push(sweep(L,[[-.03,H+.005],[-.09,H+.005]],true));
    /* 開口以外的牆從地面一路到牆頂（下緣外攤），開口上方只做門楣以上；兩段在開口邊緣接起來，牆面不會多一條橫線 */
    v.lower.forEach(function(arcs){var Q=path(arcs);outer.push(sweep(Q,lowRows.concat([[0,H]]),true));white.push(sweep(Q,[[-TW,0],[-TW,H]],false),jamb(Q[0],jProf),jamb(Q[Q.length-1],jProf));});
    v.open.forEach(function(arcs){var Q=path(arcs);outer.push(sweep(Q,[[0,HD],[0,H]],true));white.push(sweep(Q,[[-TW,HD],[-TW,H]],false),strip(Q,HD,0,-TW));});
  });
  var shell=tag(tiled(add(merge(outer),0xffffff,0,0,0),wallTex),"wall");
  if(wallGlow){shell.material.emissive=new T.Color(0x75736f);shell.material.emissiveMap=wallGlow;shell.material.needsUpdate=true;}

  /* 高窗帶：暖色霧玻璃與細直櫺 */
  var gl=add(merge(glass),night?0xfff0c8:0xf2e6b8,0,0,0,{op:night?.94:.9,glow:0xfff0cc,part:"glass"});if(!night){gl.material.emissive=new T.Color(0x4a4128);}   /* 淡奶黃的高窗，白天也透出一點室內的光 */
  add(merge(frame),0xeeece6,0,0,0,{part:"glass"});

  /* 屋蓋：每個圓各一片外挑的薄蓋，頂面微微隆起；女廁的兩片相疊成兩瓣 */
  var caps=[],rims=[],unders=[];
  [[MP,.42,.26,0],[MN,.42,.24,0],[WB,.4,.18,.004],[WF,.4,.18,0]].forEach(function(R){var C=R[0],rr=C.r+R[1],rise=R[2],y=H+HG+R[3],Rs=(rr*rr+rise*rise)/(2*rise);
    rims.push(tf(new T.CylinderGeometry(rr,rr,.11,56,1,true),{x:C.x,y:y+.055,z:C.z}));
    unders.push(tf(new T.CircleGeometry(rr,56),{x:C.x,y:y,z:C.z,rx:PI/2}));
    caps.push(tf(new T.SphereGeometry(Rs,56,5,0,PI*2,0,Math.asin(rr/Rs)),{x:C.x,y:y+.11-(Rs-rise),z:C.z}));});
  roof(add(merge(caps),ROOF,0,0,0));roof(add(merge(rims),RIM,0,0,0));
  var so=roof(add(merge(unders),SOFFIT,0,0,0,{glow:0xf2ddb6}));   /* 夜裡屋蓋底是整座最亮的面 */so.material.side=T.DoubleSide;

  /* 地坪：圓筒四周與內院的圓形磁磚鋪面 */
  /* 從中心往外每 2 度找最遠的邊界：各座外擴 0.55 的圓，加上四個圓心圍出的內院；再稍微順一下 */
  var discs=[[MP,.55],[MN,.55],[WB,.5],[WF,.55]],court=[[MP.x,MP.z],[MN.x,MN.z],[WF.x,WF.z],[WB.x,WB.z]],rho=[],NR=180;
  for(i=0;i<NR;i++){var th=i/NR*PI*2,dx=Math.cos(th),dz=Math.sin(th),best=0;
    discs.forEach(function(q){var C=q[0],R=C.r+q[1],b=dx*C.x+dz*C.z,c2=C.x*C.x+C.z*C.z-R*R,disc=b*b-c2;if(disc>=0)best=Math.max(best,b+Math.sqrt(disc));});
    for(j=0;j<4;j++){var A=court[j],B=court[(j+1)%4],ex=B[0]-A[0],ez=B[1]-A[1],den=dx*ez-dz*ex;if(Math.abs(den)<1e-9)continue;
      var t=(A[0]*ez-A[1]*ex)/den,u=(A[0]*dz-A[1]*dx)/den;if(t>0&&u>=0&&u<=1)best=Math.max(best,t);}
    rho.push(best);}
  var hull=[];for(i=0;i<NR;i++){var sm=0;for(j=-4;j<=4;j++)sm+=rho[(i+j+NR)%NR];sm=Math.min(5.15,Math.max(rho[i]-.06,sm/9));hull.push([Math.cos(i/NR*PI*2)*sm,Math.sin(i/NR*PI*2)*sm]);}
  tag(tiled(add(slab(hull,.015),0xffffff,0,0,0),padTex),"site");
  /* 夜晚：牆腳一圈暖色光暈、門口嵌燈下的光斑，畫在一張貼圖上，疊在地坪上方 */
  if(night&&typeof document!=="undefined"){var SZ=10.4,gt=canvasTex(256,256,function(g){var im=g.createImageData(256,256),d=im.data,px,py,x,z,v,q;
      var spots=[[MP,90,.55],[MN,184,.4],[WB,320,.4],[WF,-40,.4]].map(function(p){return on(p[0],p[1],.35).concat([p[2]]);});
      for(py=0;py<256;py++)for(px=0;px<256;px++){x=(px+.5)/256*SZ-SZ/2;z=(py+.5)/256*SZ-SZ/2;v=0;
        [MP,MN,WB,WF].forEach(function(C){var e=Math.hypot(x-C.x,z-C.z)-C.r;if(e>-.05)v+=.3*Math.exp(-Math.max(0,e)/.45);});
        spots.forEach(function(p){q=Math.hypot(x-p[0],z-p[1]);v+=p[2]*Math.exp(-q*q/.5);});
        v=Math.min(.8,v);q=(py*256+px)*4;d[q]=255*v;d[q+1]=205*v;d[q+2]=140*v;d[q+3]=255;}
      g.putImageData(im,0,0);});
    gt.wrapS=gt.wrapT=T.ClampToEdgeWrapping;gt.repeat.set(1/SZ,1/SZ);gt.offset.set(.5,.5);
    var halo=tag(add(slab(hull,.003),0x000000,0,.016,0,{op:.99}),"site"),hm=halo.material;
    hm.emissive=new T.Color(0xffffff);hm.emissiveMap=gt;hm.blending=T.AdditiveBlending;hm.needsUpdate=true;halo.children[0].visible=false;}

  /* ================= 內部 ================= */
  var w=[],fx=[],g=[],st=[],mr=[],dk=[],lt=[];   /* 白色隔牆與櫃、白色設備、淺灰、不鏽鋼、鏡面、深色、燈 */
  function chordBox(p0,p1,h,t,y0,col){var dx=p1[0]-p0[0],dz=p1[1]-p0[1];col.push(bx(Math.hypot(dx,dz),h,t,{x:(p0[0]+p1[0])/2,y:(y0||0)+h/2,z:(p0[1]+p1[1])/2,ry:-Math.atan2(dz,dx)}));}
  function lining(C,a0,a1,h){w.push(slab(arcPts(C,-TW-.005,a0,a1),h));}            /* 弧牆與弦之間的管道櫃（上面當檯面） */
  function face(C,a){return (a+180)*D;}                                            /* 從牆邊朝向圓心 */
  function toilet(x,z,f){var c=Math.cos(f),s=Math.sin(f);
    fx.push(cy(.19,.15,.36,{x:x+c*.3,y:.2,z:z+s*.3,ry:-f,s:[1.35,1,1]},16),cy(.2,.2,.04,{x:x+c*.3,y:.4,z:z+s*.3,ry:-f,s:[1.35,1,1]},16),bx(.2,.12,.42,{x:x+c*.06,y:.44,z:z+s*.06,ry:-f}));}
  function basin(x,z,f,y){var c=Math.cos(f),s=Math.sin(f);fx.push(cy(.2,.14,.13,{x:x+c*.18,y:(y||.78)-.06,z:z+s*.18,ry:-f,s:[1,1,.8]},16));
    st.push(cy(.015,.015,.16,{x:x+c*.05,y:(y||.78)+.08,z:z+s*.05},8),cy(.012,.012,.12,{x:x+c*.11,y:(y||.78)+.15,z:z+s*.11,rz:PI/2,ry:-f},8));}
  function rail(x,z,f,len,y){st.push(cy(.017,.017,len,{x:x,y:y,z:z,ry:-f,rz:PI/2},6));}

  /* 地板：隔間內深灰，男廁小便斗凹室更深 */
  [[MP,0],[WB,.001],[WF,.002]].forEach(function(R){dk.push(tf(new T.CircleGeometry(R[0].r-TW,40),{x:R[0].x,y:.03+R[1],z:R[0].z,rx:-PI/2}));});
  dk.push(slab(arcPts(MN,-TW,14,204.5),.03));
  add(merge([slab(arcPts(MN,-TW,204.5,374),.026)]),0x45423f,0,0,0,{part:"floor"});

  /* 無障礙圓筒：後方一道平直高牆（洗手台與直立長方形鏡子）、三段管道櫃、左側馬桶與扶手、右側折疊照護床、電動門 */
  lining(MP,200,318,H-.2);lining(MP,125,200,1.05);lining(MP,318,387,1.05);lining(MP,30,66,1.05);
  toilet.apply(null,on(MP,162,-TW-.62).concat([face(MP,162)]));
  (function(){var p=on(MP,162,-TW-.62),f=face(MP,162),c=Math.cos(f),s=Math.sin(f),px=-s,pz=c;
    rail(p[0]+c*.35+px*.42,p[1]+s*.35+pz*.42,f,.7,.7);rail(p[0]+c*.35-px*.42,p[1]+s*.35-pz*.42,f,.7,.7);
    st.push(cy(.017,.017,.7,{x:p[0]+c*.68+px*.42,y:.35,z:p[1]+s*.68+pz*.42},6));})();
  (function(){var A=on(MP,200,-TW-.005),B=on(MP,318,-TW-.005),dx=B[0]-A[0],dz=B[1]-A[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=-uz,nz=ux;
    if(nx*(MP.x-A[0])+nz*(MP.z-A[1])<0){nx=-nx;nz=-nz;}var f=Math.atan2(nz,nx);
    [.36,.7].forEach(function(t,n){var x=A[0]+dx*t,z=A[1]+dz*t;basin(x,z,f,n?.82:.8);w.push(bx(.6,.1,.5,{x:x+nx*.25,y:(n?.82:.8)-.1,z:z+nz*.25,ry:-Math.atan2(uz,ux)}));
      mr.push(bx(.5,.8,.015,{x:x+nx*.012,y:1.45,z:z+nz*.012,ry:-Math.atan2(uz,ux)}));});})();
  (function(){var p=on(MP,352,-TW-.36);g.push(bx(.06,.9,.95,{x:p[0],y:1.45,z:p[1],ry:-352*D}));})();
  chordBox(on(MP,72,-.12),on(MP,108,-.12),HD,.05,0,w);
  (function(){var p=on(MP,66,.015);g.push(bx(.1,.3,.03,{x:p[0],y:1.05,z:p[1],ry:PI/2-66*D}));
    var s=on(MN,80,.012);g.push(bx(.34,.34,.02,{x:s[0],y:1.35,z:s[1],ry:PI/2-80*D}));})();   /* 門邊的按鈕面板、男廁正面的觸知平面牌（空白） */

  /* 女廁：兩瓣之間的隔牆，各一間：管道櫃、馬桶、轉角洗手台；前面那間有嬰兒座椅 */
  chordBox(NE,SW,H,.1,0,w);
  lining(WB,101,189,1);lining(WF,99.5,172,1);
  [[WB,145,232,.78],[WF,136,42,.78]].forEach(function(R){var C=R[0],p=on(C,R[1],-TW-.42);toilet(p[0],p[1],face(C,R[1]));
    var b=on(C,R[2],-TW-.06);basin(b[0],b[1],face(C,R[2]),R[3]);});
  (function(){var m=[(NE[0]+SW[0])/2+.08,(NE[1]+SW[1])/2+.08];w.push(bx(.36,.48,.16,{x:m[0],y:1.05,z:m[1],ry:-Math.atan2(SW[1]-NE[1],SW[0]-NE[0])}));})();
  chordBox(on(WB,298,-.1),on(WB,342,-.1),HD-.04,.045,.02,w);chordBox(on(WF,-61,-.1),on(WF,-19,-.1),HD-.04,.045,.02,w);

  /* 男廁：斜隔牆分成隔間與小便斗凹室 */
  var mA=on(MN,14,-TW/2),mB=on(MN,204.5,-TW/2);chordBox(mB,mA,H,.1,0,w);
  lining(MN,14,77,1);
  (function(){var p=on(MN,45,-TW-.42);toilet(p[0],p[1],face(MN,45));var b=on(MN,126,-TW-.06);basin(b[0],b[1],face(MN,126),.78);})();
  chordBox(on(MN,168,-.1),on(MN,200,-.1),HD-.04,.045,.02,w);
  /* 凹室：沿隔牆的檯面（1.1 公尺高）、兩座落地長形小便斗，右邊那座有扶手；地上的排水溝 */
  (function(){var dx=mA[0]-mB[0],dz=mA[1]-mB[1],L=Math.hypot(dx,dz),ux=dx/L,uz=dz/L,nx=uz,nz=-ux,f=Math.atan2(nz,nx),q;
    function P(t,o){return [mB[0]+ux*L*t+nx*o,mB[1]+uz*L*t+nz*o];}
    w.push(slab([P(.1,.05),P(.92,.05),P(.92,.34),P(.1,.34)],1.1));
    [.42,.7].forEach(function(t,n){q=P(t,.5);fx.push(cy(.17,.12,.74,{x:q[0],y:.72,z:q[1],ry:-f,s:[1.25,1,1]},14));
      if(n){var a=P(t-.12,.36),b=P(t+.12,.36);[a,b].forEach(function(e){st.push(cy(.017,.017,.5,{x:e[0]+nx*.25,y:.9,z:e[1]+nz*.25,ry:-f,rz:PI/2},6));});}});
    var d0=P(.1,.95),d1=P(.92,.95);st.push(bx(Math.hypot(d1[0]-d0[0],d1[1]-d0[1]),.012,.1,{x:(d0[0]+d1[0])/2,y:.035,z:(d0[1]+d1[1])/2,ry:-Math.atan2(d1[1]-d0[1],d1[0]-d0[0])}));
    var c=P(.5,.18);lt.push(bx(.16,.03,.16,{x:c[0],y:H-.02,z:c[1]}));})();

  /* 門上的嵌燈 */
  [[MP,90],[MN,184],[MN,287],[WB,320],[WF,-40]].forEach(function(R){var p=on(R[0],R[1],-TW/2);lt.push(cy(.06,.06,.02,{x:p[0],y:HD-.012,z:p[1]},12));});

  var wm=add(merge(white),CREAM,0,0,0,{glow:0x9a8460,part:"wall"});wm.material.side=T.DoubleSide;if(!night)wm.material.emissive=new T.Color(0x3d3527);   /* 室內白天也是暖黃的燈光；夜裡從門口透出 */
  add(merge(w),WH,0,0,0,{glow:0x5c4e38,part:"inner"});add(merge(fx),WH,0,0,0,{glow:0x4a3f2e,part:"fixture"});add(merge(g),GREY,0,0,0,{part:"fixture"});
  add(merge(st),STEEL,0,0,0,{part:"fixture"});add(merge(mr),MIRROR,0,0,0,{mirror:.6,part:"fixture"});add(merge(dk),DARK,0,0,0,{part:"floor"});
  add(merge(lt),night?0xfff1c9:0xe9e4d8,0,0,0,{glow:0xffe7b0,part:"fixture"});
}});
