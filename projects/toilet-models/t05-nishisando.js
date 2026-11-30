/* 第 5 番　西參道｜藤本壯介（2023.3）
   狀態：外觀完成（第一輪）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z（洗手台「器」那一側，也就是人行道）。
   整座實際約 12.5 × 6.4 公尺，外接圓半徑約 6.8 公尺，超出範圍圓，等比例縮小為 0.745 倍（SC）。

   設計概念「器・泉」：廁所量體前面立著一只細長的「器」，頂面中央大幅下凹成大家圍著洗手的水場（5 個水龍頭，高低不一），
   兩端翹高到和量體同高，並以拱跨過走道，形成走道兩端的拱門。

   依據：
   - 平面：Xian 整理的論文平面圖第 1 頁（Akdağ 2026），直接取它的向量座標（圖面單位）。
     左邊是廁所量體（由下而上：多功能、小間、女廁兩間、男廁），右邊的透鏡形是「器」，兩者之間是走道。
   - 方位：現場照片。多功能廁所的門在量體的端面，旁邊是走道的拱門；男女廁門廳朝走道。
   - 外觀：Xian 的現場照片 20 張（白天外觀四個方向、走道、男廁前室與內部、洗手台、觸知平面牌）。

   尺寸都是估的：
   - 平面圖沒有比例尺，以 1 圖面單位 = 0.018 公尺換算（女廁小間約 2.0 × 1.4、男廁約 2.4 × 2.8、門廳寬約 0.8）。
   - 量體與「器」兩端高 3.0；洗手台外緣最低約 0.8，往走道那側向下傾斜成淺盤；拱門寬約 1.05、置於量體角與「器」尖端之間的正中，起拱高 1.9。
   - 門廳開口高 2.3。

   沒有做：夜晚的特別亮法（這批沒有夜間照片；現場室內是牆頂四周的暖色間接光、洗手台下方有腳邊燈）、
   「器」外側下緣的內凹（輪椅可以靠近的腳邊空間）、門廳開口的圓角、內部衛生設備、標誌與牌面（規格：不放標誌）。 */
ToiletKit.register(5,{name:"西參道",by:"藤本壯介",level:"外觀完成",build:function(k){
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
  function prism(pts,y0,y1,c){var sh=new T.Shape(),p=W(pts[0][0],pts[0][1]);sh.moveTo(p[0],p[1]);
    for(var q=1;q<pts.length;q++){p=W(pts[q][0],pts[q][1]);sh.lineTo(p[0],p[1]);}
    return add(new T.ExtrudeGeometry(sh,{depth:y1-y0,bevelEnabled:false,curveSegments:6}),c||WH,0,y1,0,{rx:PI/2});}

  /* ── 廁所量體：平面圖的外框，門廳挖進去 ── */
  prism([[105.7,61.7],[112,54],[120,48.5],[129,45.8],[273.9,45.8],[278.5,50.5],[281.3,60.4],[246.9,245.7],[147.8,245.7],[147.8,291.2],[234.1,291.2],[238.9,293],[240.7,297.5],
    [240.1,306],[239.3,322.8],[238.9,339.7],[239.1,356.6],[239.7,373.5],[240.8,390.4],[242.2,407.2],[244.2,424],[246.7,440.7],[249.5,457.4],[252.9,473.9],[254.7,482.2],[249.4,486.7],
    [147.8,486.7],[147.8,530.4],[264.9,530.4],[318.3,730.1],[312.1,738.4],[130.9,738.4],[118,732],[109,725],[105.7,721]],0,HB);
  /* 門廳上方的楣（開口高 2.3） */
  prism([[246.9,245.7],[147.8,245.7],[147.8,291.2],[234.1,291.2],[240.7,297.5]],2.3*SC,HB);
  prism([[254.7,482.2],[249.4,486.7],[147.8,486.7],[147.8,530.4],[264.9,530.4]],2.3*SC,HB);

  /* ── 「器」：透鏡形平面，頂面外緣是洗手台的邊，往走道那側下傾成淺盤，兩端翹到 3 公尺 ── */
  var TAB=[[90.5,374.4,398.3],[110.6,370.5,405.6],[130.7,366.8,412.4],[150.8,363.5,418.7],[170.9,360.7,424.5],[191,358.1,429.8],[211.1,355.8,434.7],[231.2,353.9,439.2],[251.3,352.4,443.1],[271.4,351.1,446.7],[291.5,350.2,449.8],[311.6,349.7,452.5],[331.7,349.5,454.8],[351.8,349.6,456.6],[371.9,350.1,458],[392,350.9,459],[412,352,459.6],[432.1,353.5,459.8],[452.2,355.4,459.5],[472.3,357.5,458.8],[492.4,360,457.7],[512.5,362.8,456.2],[532.6,366,454.2],[552.7,369.6,451.8],[572.8,373.5,449],[592.9,377.7,445.8],[613,382.3,442.1],[633.1,387.3,438],[653.2,392.7,433.4],[673.3,398.4,428.4],[693.4,404.5,422.9]];
  var Y0=84.6,Y1=698.1;                                   /* 透鏡兩端 */
  function rim(py){var t=(py-Y0)/(Y1-Y0),up=Math.max(ss(.36,0,t),ss(.64,1,t));return .8+.06*Math.pow((t-.5)/.15,2)*(1-up)+2.2*up;}
  function edge(py){var q=0;while(q<TAB.length-2&&TAB[q+1][0]<py)q++;var f=(py-TAB[q][0])/(TAB[q+1][0]-TAB[q][0]);return[lerp(TAB[q][1],TAB[q+1][1],f),lerp(TAB[q][2],TAB[q+1][2],f)];}
  function lensTop(py,f){var e=edge(py),h=rim(py),w=(e[1]-e[0])*.018,drop=Math.max(0,Math.min(h-.2,(w-.45)*.4));
    return{x:lerp(e[1],e[0],f),y:(h-drop*Math.pow(f,1.3))*SC};}      /* f=0 外緣，f=1 走道側 */
  var R=72,J=6,i,j,top=[],ou=[],inn=[],ti=[],oi=[],ii=[];
  for(i=0;i<=R;i++){var py=lerp(TAB[0][0],TAB[TAB.length-1][0],i/R);
    for(j=0;j<=J;j++){var s=lensTop(py,j/J),p=W(s.x,py);top.push(p[0],s.y,p[1]);}
    var e=edge(py),po=W(e[1],py),pi=W(e[0],py),ho=lensTop(py,0).y,hi=lensTop(py,1).y;
    ou.push(po[0],0,po[1],po[0],ho,po[1]);inn.push(pi[0],0,pi[1],pi[0],hi,pi[1]);}
  for(i=0;i<R;i++){for(j=0;j<J;j++){var a=i*(J+1)+j,b=a+J+1;ti.push(a,b,b+1,a,b+1,a+1);}
    oi.push(2*i,2*i+2,2*i+3,2*i,2*i+3,2*i+1);ii.push(2*i,2*i+2,2*i+3,2*i,2*i+3,2*i+1);}
  mesh(top,ti,R/2*J*6,[0,1,0]);mesh(ou,oi,R/2*6,[0,0,1]);mesh(inn,ii,R/2*6,[0,0,-1]);
  [[0,[1,0,0]],[R,[-1,0,0]]].forEach(function(cp){var r=cp[0],pos=[],idx=[];   /* 兩端的端面 */
    pos.push(ou[r*6],0,ou[r*6+2]);for(j=0;j<=J;j++)pos.push(top[(r*(J+1)+j)*3],top[(r*(J+1)+j)*3+1],top[(r*(J+1)+j)*3+2]);pos.push(inn[r*6],0,inn[r*6+2]);
    for(j=0;j<=J;j++)idx.push(J+2,j,j+1);mesh(pos,idx,0,cp[1]);});

  /* ── 走道兩端的拱門：從量體的角跨到「器」的尖端 ── */
  function gate(A,B){var a=W(A[0],A[1]),b=W(B[0],B[1]),dx=b[0]-a[0],dz=b[1]-a[1],L=Math.hypot(dx,dz),r=Math.min((L-.3*SC)/2,.525*SC),c=L/2,sp=1.9*SC,th=.25*SC;
    var sh=new T.Shape();sh.moveTo(0,0);sh.lineTo(c-r,0);sh.lineTo(c-r,sp);sh.absarc(c,sp,r,PI,0,true);sh.lineTo(c+r,0);sh.lineTo(L,0);sh.lineTo(L,HB);sh.lineTo(0,HB);sh.lineTo(0,0);
    var g=new T.ExtrudeGeometry(sh,{depth:th,bevelEnabled:false,curveSegments:16});g.translate(0,0,-th/2);
    add(g,WH,a[0],0,a[1],{ry:Math.atan2(-dz,dx)});}
  gate([277,50],[386,86]);gate([316,733],[414,697]);

  /* ── 多功能廁所的門（量體下端的端面）與門上的小雨庇 ── */
  var d=W(232,738.4);k.box(.04*SC,2.15*SC,.95*SC,0xe6e3dc,d[0]-.015,1.075*SC,d[1]);k.box(.32*SC,.05*SC,1.15*SC,WH,d[0]-.16*SC,2.32*SC,d[1]);

  /* ── 洗手台：5 個水龍頭（裝在外緣、朝走道），台面高低跟著「器」 ── */
  var CR=0xc3c7cb;[300,348,396,444,492].forEach(function(py){var s=lensTop(py,.16),p=W(s.x,py);
    k.cyl(.022*SC,.03*SC,.24*SC,CR,p[0],s.y+.12*SC,p[1],null,10);k.box(.03*SC,.03*SC,.13*SC,CR,p[0],s.y+.23*SC,p[1]-.06*SC);});
  /* 橄欖樹與白色卵石（女廁門廳旁） */
  var s=lensTop(532,.35),p=W(s.x,532);
  k.cyl(.27*SC,.27*SC,.05*SC,0xe2e0da,p[0],s.y+.01,p[1],null,20);
  k.cyl(.035*SC,.06*SC,1.3*SC,0x7b746a,p[0],s.y+.65*SC,p[1],null,8);
  [[0,1.6,0,.3],[.22,1.35,.12,.24],[-.2,1.42,-.1,.25],[.05,1.9,-.05,.22],[-.1,1.15,.15,.2]].forEach(function(b){
    add(new T.IcosahedronGeometry(b[3]*SC,0),0x8f9a80,p[0]+b[0]*SC,s.y+b[1]*SC,p[1]+b[2]*SC);});
}});
