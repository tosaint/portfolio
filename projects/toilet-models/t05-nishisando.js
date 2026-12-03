/* 第 5 番　西參道｜藤本壯介（2023.3）
   狀態：含內部（第二輪：夜晚、拱門、洗手台下的內凹、門廳、各間室內）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z（洗手台「器」那一側，也就是人行道）。
   整座實際約 12.5 × 6.4 公尺，外接圓半徑約 6.8 公尺，超出範圍圓，等比例縮小為 0.745 倍（SC）。

   設計概念「器・泉」：廁所量體前面立著一只細長的「器」，頂面中央大幅下凹成大家圍著洗手的水場（5 個水龍頭，高低不一），
   兩端翹高到和量體同高，並以拱跨過走道，形成走道兩端的拱門。

   依據：
   - 平面：Xian 整理的論文平面圖第 1 頁（Akdağ 2026），直接取它的向量座標（圖面單位）。
     左邊是廁所量體（由下而上：多功能、小間、女廁兩間、男廁），右邊的透鏡形是「器」，兩者之間是走道。
   - 方位：現場照片。多功能廁所的門在量體的端面，旁邊是走道的拱門；男女廁門廳朝走道。
   - 外觀：Xian 的現場照片 20 張（白天外觀四個方向、走道、男廁前室與內部、洗手台、觸知平面牌）。
   - 第二輪（2026-12-03）：Xian 提供的夜間照片 2 張（人行道正面全景、走道內往拱門看）與 Matterport 截圖 3 張
     （從男廁端看「器」的外側、多功能廁所端面、走道與男廁門廳）。

   - 室內（2026-12-03）：Xian 提供的室內照片 5 張（多功能廁所、女廁兩間、走道、男廁小便間）。
     各間的牆直接用平面圖的牆線圍出來；男廁門廳通小便間（無門）與男廁一間，女廁門廳通兩間（一間有嬰兒椅、一間窄的），
     多功能廁所的門開在量體端面。屋頂（含各間天花）標成 roof，可以掀開看裡面。
     設備：小便斗兩座（一座附扶手）、小洗手台與圓鏡、馬桶與背後的管道台、不鏽鋼捲紙架、嬰兒椅、扶手、
     多功能廁所的造口清洗台（オストメイト）、大洗手台與鏡子、折疊式尿布台。位置依照片推到平面上，尺寸是估的。

   夜晚（依夜間照片）：
   - 整座白牆被均勻打亮、偏冷白，「器」的內側淺盤與走道地面最亮；男女廁門廳整個透出暖白光，開口兩側的側壁各有一道直立的光。
   - 「器」外側下緣的內凹裡有腳邊燈（TOTO 施工實例），在地上留一道光帶。
   - 牆面的亮用依高度漸層的自發光表現（下亮上略暗），做法同第 12 番的 upLit。

   尺寸都是估的：
   - 平面圖沒有比例尺，以 1 圖面單位 = 0.018 公尺換算（女廁小間約 2.0 × 1.4、男廁約 2.4 × 2.8、門廳寬約 0.8）。
   - 量體與「器」兩端高 3.0；洗手台外緣最低約 0.8，往走道那側向下傾斜成淺盤；拱門寬約 1.05、置於量體角與「器」尖端之間的正中，起拱高 1.9。
   - 拱門是有深度的短隧道（約 0.7，Matterport 端面照片）；實物邊緣是圓的，這裡沒有倒圓。
   - 洗手台段外側下緣內凹約 0.3、高約 0.5，往兩端漸漸收掉。
   - 門廳開口高 2.3；門廳兩側各一扇門、天花一盞筒燈。

   沒有做：男廁那一間沒有照片，設備位置是推的；門片都畫成關著、貼在門廳牆上；門廳開口的圓角、量體頂邊與拱門邊緣的倒圓、標誌與牌面（規格：不放標誌）。 */
ToiletKit.register(5,{name:"西參道",by:"藤本壯介",level:"含內部",scale:.745,build:function(k){
  var T=k.THREE,add=k.add,WH=k.WHITE,PI=Math.PI;
  var SC=.745,K=.018*SC,CX=255,CY=392;                   /* 縮放；圖面單位換成模型公尺；平面圖上的中心 */
  var HB=3*SC;                                            /* 量體高 */
  function W(px,py){return[-(py-CY)*K,(px-CX)*K];}        /* 平面圖（x 向右、y 向下）→ 模型（x, z），「器」朝 +z */
  function ss(a,b,x){var t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}
  function lerp(a,b,t){return a+(b-a)*t;}
  function mesh(pos,idx,i0,ref){                          /* 用第 i0 個三角形檢查面的方向，必要時整片翻面 */
    var a=idx[i0]*3,b=idx[i0+1]*3,c=idx[i0+2]*3,ux=pos[b]-pos[a],uy=pos[b+1]-pos[a+1],uz=pos[b+2]-pos[a+2],vx=pos[c]-pos[a],vy=pos[c+1]-pos[a+1],vz=pos[c+2]-pos[a+2];
    var nx=uy*vz-uz*vy,ny=uz*vx-ux*vz,nz=ux*vy-uy*vx;
    if(nx*ref[0]+ny*ref[1]+nz*ref[2]<0)for(var q=0;q<idx.length;q+=3){var t=idx[q+1];idx[q+1]=idx[q+2];idx[q+2]=t;}
    var g=new T.BufferGeometry();g.setAttribute("position",new T.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return add(g,WH,0,0,0);}
  /* 夜晚：依世界座標的高度，在 y0 到 y1 之間由 c0 漸到 c1 自發光（同第 12 番的 upLit） */
  function lit(m,y0,y1,c0,c1){if(!k.night||typeof document==="undefined")return m;m.updateMatrix();
    var g=m.geometry,p=g.attributes.position.array,n=p.length/3,uv=new Float32Array(n*2),v=new T.Vector3(),q;
    for(q=0;q<n;q++){v.set(p[q*3],p[q*3+1],p[q*3+2]).applyMatrix4(m.matrix);uv[q*2]=.5;uv[q*2+1]=Math.max(0,Math.min(1,(v.y-y0)/(y1-y0)));}
    g.setAttribute("uv",new T.BufferAttribute(uv,2));
    var c=document.createElement("canvas");c.width=4;c.height=64;var x=c.getContext("2d"),gr=x.createLinearGradient(0,64,0,0);
    gr.addColorStop(0,c0);gr.addColorStop(1,c1);x.fillStyle=gr;x.fillRect(0,0,4,64);
    m.material.color.multiplyScalar(.3);m.material.emissive=new T.Color(0xffffff);m.material.emissiveMap=new T.CanvasTexture(c);m.material.emissiveIntensity=1;m.material.needsUpdate=true;return m;}
  var tag=k.tag,WARM=0xfff0d4;
  function prism(pts,y0,y1,c){var sh=new T.Shape(),p=W(pts[0][0],pts[0][1]);sh.moveTo(p[0],p[1]);
    for(var q=1;q<pts.length;q++){p=W(pts[q][0],pts[q][1]);sh.lineTo(p[0],p[1]);}
    return add(new T.ExtrudeGeometry(sh,{depth:y1-y0,bevelEnabled:false,curveSegments:6}),c||WH,0,y1,0,{rx:PI/2});}

  /* ── 廁所量體：平面圖的外框，門廳挖進去 ── */
  /* 牆：平面圖的牆線直接圍出各間（男廁小便間、男廁、女廁兩間、多功能），門廳與各間連通；多功能廁所的門開在端面 */
  var CEIL=HB-.12*SC,CURVE=[[240.7,297.5],[240.1,306],[239.3,322.8],[238.9,339.7],[239.1,356.6],[239.7,373.5],[240.8,390.4],[242.2,407.2],[244.2,424],[246.7,440.7],[249.5,457.4],[252.9,473.9],[254.7,482.2]];
  var R2C=[[222.7,378.9],[222.2,369.9],[221.9,360.8],[221.7,351.8],[221.7,342.8],[221.8,333.8],[222,324.8],[222.3,315.8],[222.8,306.8]];
  var R3C=[[235.3,474],[233.5,465.6],[232,457.2],[230.5,448.8],[229.1,440.4],[227.9,431.9],[226.7,423.4],[225.7,415],[224.8,406.5],[224,397.9],[223.3,389.4]];
  var TOPL=[[105.7,61.7],[112,54],[120,48.5],[129,45.8],[273.9,45.8],[278.5,50.5],[281.3,60.4],[246.9,245.7]],
      ENDL=[[130.9,738.4],[118,732],[109,725],[105.7,721]];
  var WALLS=TOPL.concat([[193.4,245.7],[193.4,235],[230.7,235],[260.2,80.5],[124.8,80.5],[124.8,378.9]],R2C,[[219.6,301.8],[147.8,301.8],[147.8,291.2],[234.1,291.2],[238.9,293]],CURVE,
    [[249.4,486.7],[147.8,486.7],[147.8,476.1],[233.7,476.1]],R3C,[[124.8,389.4],[124.8,589],[257.2,589],[260.2,586.2],[247.6,541],[147.8,541],[147.8,530.4],[264.9,530.4],[318.3,730.1],[312.1,738.4],
    [258,738.4],[258,726.6],[293.3,726.6],[297.8,721.2],[264.7,602.5],[261.1,599.5],[124.8,599.5],[124.8,721],[132.3,726.6],[206,726.6],[206,738.4]],ENDL);
  tag(lit(prism(WALLS,0,CEIL),0,HB,"#c4c8ca","#8c9194"),"wall");
  /* 屋頂：整座外框（門廳除外），可以掀開看裡面 */
  tag(lit(prism(TOPL.concat([[147.8,245.7],[147.8,291.2],[234.1,291.2],[238.9,293]],CURVE,[[249.4,486.7],[147.8,486.7],[147.8,530.4],[264.9,530.4],[318.3,730.1],[312.1,738.4]],ENDL),CEIL,HB),CEIL,HB,"#8c9194","#8c9194"),"roof");
  /* 門廳上方的楣（開口高 2.3） */
  var VM=[[246.9,245.7],[147.8,245.7],[147.8,291.2],[234.1,291.2],[240.7,297.5]],VW=[[254.7,482.2],[249.4,486.7],[147.8,486.7],[147.8,530.4],[264.9,530.4]];
  [VM,VW].forEach(function(v){tag(lit(prism(v,2.3*SC,HB),2.3*SC,HB,"#a9acae","#8c9194"),"wall");});
  /* 各間的天花與地面：夜晚天花是牆頂四周的暖色間接光，整片微亮 */
  [[[124.8,80.5],[260.2,80.5],[230.7,235],[124.8,235]],[[124.8,245.7],[147.8,245.7],[147.8,301.8],[219.6,301.8],[222.8,306.8],[222.7,378.9],[124.8,378.9]],
   [[124.8,389.4],[223.3,389.4],[235.3,474],[233.7,476.1],[147.8,476.1],[147.8,541],[247.6,541],[260.2,586.2],[257.2,589],[124.8,589]],
   [[124.8,599.5],[261.1,599.5],[297.8,721.2],[293.3,726.6],[132.3,726.6],[124.8,721]]].forEach(function(r){
    var m=tag(prism(r,CEIL-.012,CEIL,WH),"roof"),f=tag(prism(r,0,.012,0xe9e6df),"floor");
    if(k.night){m.material.emissive=new T.Color(0xf3e4c8);m.material.emissiveIntensity=.85;f.material.emissive=new T.Color(0x9c958a);}});
  /* 門廳：地面、天花、筒燈、隔間門；夜晚整個透出暖白光，開口兩側各一道直立的光 */
  [[VM,245.7,291.2,238],[VW,486.7,530.4,252]].forEach(function(v){var mid=(v[1]+v[2])/2,a=W(150,mid),b=W(v[3],mid),wd=(v[2]-v[1])*K,H=2.3*SC;
    var f=tag(prism(v[0],0,.012,WH),"floor"),c=tag(prism(v[0],H-.012,H,WH),"roof");
    if(k.night){f.material.emissive=new T.Color(0xdcd4c4);c.material.emissive=new T.Color(0xfff0d4);c.material.emissiveIntensity=.95;}
    [-1,1].forEach(function(sd){k.box(.02,H*.92,.03,WH,b[0]+sd*(wd/2-.02),H*.46,b[1]-.05,k.night?{glow:0xfff6e4,part:"fixture"}:{part:"fixture"});});
    k.cyl(.05*SC,.05*SC,.07*SC,WH,a[0],H-.04,a[1]+.6*SC,k.night?{glow:0xfff8ea,part:"fixture"}:{part:"fixture"},12);});
  [[169,290.7],[169,487.2],[169,529.9]].forEach(function(d){var p=W(d[0],d[1]);     /* 男廁、女廁兩間的門（門廳側牆上） */
    k.box(.025,2*SC,34*K,0xe6e3dc,p[0],SC,p[1],k.night?{glow:0xe9dcc2,part:"inner"}:{part:"inner"});});

  /* ── 衛生設備（依 Xian 的室內照片；尺寸與位置是估的）──
     fx(px,py,方向,零件)：在平面圖點 (px,py) 的牆上，面朝平面圖方向 (dx,dy)；零件座標以公尺計，z 是離牆的距離 */
  var CH=0xf7f6f2,ST=0xb8b2a4,CR2=0xc3c7cb;
  function fx(px,py,dx,dy,parts){var o=W(px,py),L=Math.hypot(dx,dy),wx=-dy/L,wz=dx/L,ry=Math.atan2(wx,wz),c=Math.cos(ry),sn=Math.sin(ry);
    parts.forEach(function(q){var lx=q[1]*SC,ly=q[2]*SC,lz=q[3]*SC,X=o[0]+lx*c+lz*sn,Z=o[1]-lx*sn+lz*c,opt={ry:ry,part:"fixture"};if(q[6])for(var kk in q[6])opt[kk]=q[6][kk];
      if(q[0]==="b")k.box(q[4][0]*SC,q[4][1]*SC,q[4][2]*SC,q[5],X,ly,Z,opt);
      else if(q[0]==="c")k.cyl(q[4][0]*SC,q[4][1]*SC,q[4][2]*SC,q[5],X,ly,Z,opt,20);
      else if(q[0]==="m"){opt.mirror=.85;k.add(new T.CylinderGeometry(q[4][0]*SC,q[4][0]*SC,.01*SC,32).rotateX(PI/2),0xdfe6ea,X,ly,Z,opt);}});}
  function toilet(dz){dz=dz||0;return[["b",0,.5,.1+dz,[.4,.42,.2],CH],["c",0,.21,.36+dz,[.19,.16,.42],CH],["b",0,.44,.37+dz,[.38,.04,.48],CH]];}
  var URINAL=[["b",0,.65,.16,[.36,.7,.32],CH]],BARS=[["b",-.33,.78,.3,[.035,.035,.6],CH],["b",.33,.78,.3,[.035,.035,.6],CH],["b",-.33,.55,.3,[.035,.035,.6],CH],["b",.33,.55,.3,[.035,.035,.6],CH]];
  var SINK=[["b",0,.78,.13,[.3,.14,.25],CH],["b",0,.9,.05,[.03,.08,.08],CR2],["b",0,.4,.05,[.04,.7,.04],CR2]],PAPER=[["b",0,.72,.07,[.32,.1,.14],ST]];
  /* 男廁小便間：靠背牆一座附扶手的小便斗、盡頭牆一座小便斗、斜牆上小洗手台與圓鏡 */
  fx(124.8,165,1,0,URINAL.concat(BARS));fx(212,80.5,0,1,URINAL);fx(237.4,200,-.982,-.187,SINK.concat([["m",0,1.45,.01,[.22]]]));
  /* 男廁：馬桶、捲紙架、嬰兒椅 */
  fx(124.8,345,1,0,toilet().concat([["b",.55,.7,.07,[.04,.04,.3],CH]]));fx(150,378.9,0,-1,PAPER);fx(195,301.8,0,1,[["b",0,1,.04,[.32,.45,.08],CH]]);
  /* 女廁（嬰兒椅那間）：馬桶前一道矮的管道牆、捲紙架、門邊小洗手台、嬰兒椅 */
  fx(124.8,432,1,0,[["b",0,.43,.11,[1.5,.86,.22],CH]].concat(toilet(.22)));fx(165,476.1,0,-1,PAPER);fx(205,389.4,0,1,SINK);fx(165,389.4,0,1,[["b",0,1,.04,[.32,.45,.08],CH]]);
  /* 女廁（窄的那間）：馬桶、扶手、捲紙架與按鈕面板、角落小洗手台與圓鏡 */
  fx(124.8,565,1,0,toilet());fx(150,541,0,1,PAPER.concat([["b",.45,1,.05,[.04,.7,.04],CH],["b",.1,1,.02,[.3,.12,.02],0xd9d6cf]]));fx(222,589,0,-1,SINK.concat([["m",0,1.45,.01,[.18]]]));
  /* 多功能廁所：馬桶與背後的管道台、扶手、造口清洗台（オストメイト）、大洗手台與鏡子、折疊式尿布台 */
  fx(175,599.5,0,1,[["b",.35,.43,.11,[1.9,.86,.22],CH]].concat(toilet(.22),[["b",-.45,.85,.6,[.04,.04,.7],CH],["b",.42,1,.25,[.04,.9,.04],CH]]));
  fx(240,599.5,0,1,[["b",0,.72,.42,[.42,.42,.36],CH],["b",0,1.3,.24,[.42,.36,.02],0xd9d6cf]]);
  fx(124.8,680,1,0,[["b",0,.8,.27,[1.1,.16,.54],CH],["b",0,.36,.25,[1.05,.62,.5],0xebe9e3],["b",0,1.5,.01,[.9,1,.01],0xdfe6ea,{mirror:.85}],["b",-.2,.95,.12,[.03,.12,.12],CR2]]);
  fx(275.2,640,-.963,.269,[["b",0,1.15,.07,[.85,.62,.14],CH]]);

  /* ── 「器」：透鏡形平面，頂面外緣是洗手台的邊，往走道那側下傾成淺盤，兩端翹到 3 公尺 ── */
  var TAB=[[90.5,374.4,398.3],[110.6,370.5,405.6],[130.7,366.8,412.4],[150.8,363.5,418.7],[170.9,360.7,424.5],[191,358.1,429.8],[211.1,355.8,434.7],[231.2,353.9,439.2],[251.3,352.4,443.1],[271.4,351.1,446.7],[291.5,350.2,449.8],[311.6,349.7,452.5],[331.7,349.5,454.8],[351.8,349.6,456.6],[371.9,350.1,458],[392,350.9,459],[412,352,459.6],[432.1,353.5,459.8],[452.2,355.4,459.5],[472.3,357.5,458.8],[492.4,360,457.7],[512.5,362.8,456.2],[532.6,366,454.2],[552.7,369.6,451.8],[572.8,373.5,449],[592.9,377.7,445.8],[613,382.3,442.1],[633.1,387.3,438],[653.2,392.7,433.4],[673.3,398.4,428.4],[693.4,404.5,422.9]];
  var Y0=84.6,Y1=698.1;                                   /* 透鏡兩端 */
  function rim(py){var t=(py-Y0)/(Y1-Y0),up=Math.max(ss(.36,0,t),ss(.64,1,t));return .8+.06*Math.pow((t-.5)/.15,2)*(1-up)+2.2*up;}
  function edge(py){var q=0;while(q<TAB.length-2&&TAB[q+1][0]<py)q++;var f=(py-TAB[q][0])/(TAB[q+1][0]-TAB[q][0]);return[lerp(TAB[q][1],TAB[q+1][1],f),lerp(TAB[q][2],TAB[q+1][2],f)];}
  function lensTop(py,f){var e=edge(py),h=rim(py),w=(e[1]-e[0])*.018,drop=Math.max(0,Math.min(h-.2,(w-.45)*.4));
    return{x:lerp(e[1],e[0],f),y:(h-drop*Math.pow(f,1.3))*SC};}      /* f=0 外緣，f=1 走道側 */
  /* 洗手台段外側下緣的內凹（輪椅可以靠近；夜晚裡面有腳邊燈），往兩端收掉 */
  function recess(py){var t=(py-Y0)/(Y1-Y0);return .3*SC*(1-Math.max(ss(.4,.05,t),ss(.6,.95,t)));}
  var YR=[0,.1,.2,.3,.4,.5],R=72,J=6,Q=YR.length,i,j,top=[],ou=[],inn=[],ft=[],ti=[],oi=[],ii=[],fi=[];
  for(i=0;i<=R;i++){var py=lerp(TAB[0][0],TAB[TAB.length-1][0],i/R);
    for(j=0;j<=J;j++){var s=lensTop(py,j/J),p=W(s.x,py);top.push(p[0],s.y,p[1]);}
    var e=edge(py),po=W(e[1],py),pi=W(e[0],py),ho=lensTop(py,0).y,hi=lensTop(py,1).y,r=recess(py),L=Math.hypot(pi[0]-po[0],pi[1]-po[1]),ux=(pi[0]-po[0])/L,uz=(pi[1]-po[1])/L;
    YR.forEach(function(y){var d=r*Math.pow(1-y/.5,2);ou.push(po[0]+ux*d,y*SC,po[1]+uz*d);});ou.push(po[0],ho,po[1]);
    inn.push(pi[0],0,pi[1],pi[0],hi,pi[1]);ft.push(po[0]+ux*r,.004,po[1]+uz*r,po[0]-ux*r*.35,.004,po[1]-uz*r*.35);}
  for(i=0;i<R;i++){for(j=0;j<J;j++){var a=i*(J+1)+j,b=a+J+1;ti.push(a,b,b+1,a,b+1,a+1);}
    for(j=0;j<Q;j++){var a2=i*(Q+1)+j,b2=a2+Q+1;oi.push(a2,b2,b2+1,a2,b2+1,a2+1);}
    ii.push(2*i,2*i+2,2*i+3,2*i,2*i+3,2*i+1);fi.push(2*i,2*i+2,2*i+3,2*i,2*i+3,2*i+1);}
  tag(lit(mesh(top,ti,R/2*J*6,[0,1,0]),0,3*SC,"#eee8dc","#c2beb5"),"wall");
  tag(lit(mesh(ou,oi,(R/2*Q+Q-1)*6,[0,0,1]),0,3*SC,"#c9cdcf","#959a9d"),"wall");
  tag(lit(mesh(inn,ii,R/2*6,[0,0,-1]),0,3*SC,"#ece6da","#b5b2aa"),"wall");
  if(k.night){var fm=mesh(ft,fi,R/2*6,[0,1,0]);fm.material.color.set(0x3a3530);fm.material.emissive=new T.Color(0x8f7f66);fm.material.emissiveIntensity=1;tag(fm,"floor");}   /* 腳邊燈灑在地上的光帶 */
  [[0,[1,0,0]],[R,[-1,0,0]]].forEach(function(cp){var r=cp[0],pos=[],idx=[];   /* 兩端的端面 */
    pos.push(ou[r*(Q+1)*3],0,ou[r*(Q+1)*3+2]);for(j=0;j<=J;j++)pos.push(top[(r*(J+1)+j)*3],top[(r*(J+1)+j)*3+1],top[(r*(J+1)+j)*3+2]);pos.push(inn[r*6],0,inn[r*6+2]);
    for(j=0;j<=J;j++)idx.push(J+2,j,j+1);tag(lit(mesh(pos,idx,0,cp[1]),0,3*SC,"#c9cdcf","#959a9d"),"wall");});
  /* 走道地面：量體與「器」之間，夜晚最亮 */
  var FL=[[318.3,730.1],[264.9,530.4],[254.7,482.2],[249.5,457.4],[244.2,424],[240.8,390.4],[239.1,356.6],[239.3,322.8],[240.7,297.5],[246.9,245.7],[281.3,60.4],[277,50],[386,86]];
  for(i=0;i<TAB.length;i++)FL.push([TAB[i][1],TAB[i][0]]);FL.push([414,697]);
  tag(prism(FL,0,.012,WH),"floor");if(k.night){var fl=k.group.children[k.group.children.length-1];fl.material.color.set(0x6a6660);fl.material.emissive=new T.Color(0xcfc9bd);fl.material.emissiveIntensity=1;}

  /* ── 走道兩端的拱門：從量體的角跨到「器」的尖端 ── */
  function gate(A,B){var a=W(A[0],A[1]),b=W(B[0],B[1]),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),r=Math.min((L-.3*SC)/2,.525*SC),c=L/2,sp=1.9*SC,th=.7*SC;
    var sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(c-r,0);sh.lineTo(c-r,sp);sh.absarc(c,sp,r,PI,0,true);sh.lineTo(c+r,0);sh.lineTo(L,0);sh.lineTo(L,HB);sh.lineTo(0,HB);sh.lineTo(0,0);
    var g=new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false,curveSegments:16});g.translate(0,0,-th/2);
    tag(lit(add(g,WH,a[0],0,a[1],{ry:Math.atan2(-dz,dx)}),0,HB,"#cdd1d3","#969b9e"),"wall");}
  gate([277,50],[386,86]);gate([316,733],[414,697]);

  /* ── 多功能廁所的門（量體下端的端面）與門上的小雨庇 ── */
  var d=W(232,733.5);tag(lit(k.box(.04*SC,2.15*SC,.95*SC,0xe6e3dc,d[0]-.015,1.075*SC,d[1]),0,HB,"#c4c8ca","#a9adb0"),"inner");tag(lit(k.box(.32*SC,.05*SC,1.15*SC,WH,d[0]-.25*SC,2.32*SC,d[1]),0,HB,"#c4c8ca","#c4c8ca"),"wall");

  /* ── 洗手台：5 個水龍頭（裝在外緣、朝走道），台面高低跟著「器」 ── */
  var CR=0xc3c7cb;[300,348,396,444,492].forEach(function(py){var s=lensTop(py,.16),p=W(s.x,py);
    k.cyl(.022*SC,.03*SC,.24*SC,CR,p[0],s.y+.12*SC,p[1],{part:"fixture"},10);k.box(.03*SC,.03*SC,.13*SC,CR,p[0],s.y+.23*SC,p[1]-.06*SC,{part:"fixture"});});
  /* 橄欖樹與白色卵石（女廁門廳旁） */
  var s=lensTop(532,.35),p=W(s.x,532);
  k.cyl(.27*SC,.27*SC,.05*SC,0xe2e0da,p[0],s.y+.01,p[1],{part:"plant"},20);
  k.cyl(.035*SC,.06*SC,1.3*SC,0x7b746a,p[0],s.y+.65*SC,p[1],{part:"plant"},8);
  [[0,1.6,0,.3],[.22,1.35,.12,.24],[-.2,1.42,-.1,.25],[.05,1.9,-.05,.22],[-.1,1.15,.15,.2]].forEach(function(b){
    add(new T.IcosahedronGeometry(b[3]*SC,0),0x8f9a80,p[0]+b[0]*SC,s.y+b[1]*SC,p[1]+b[2]*SC,{part:"plant"});});
}});
