/* ToiletKit：17 座公廁模型的共用工具。每座模型一個檔案，用 ToiletKit.register(番號, {...}) 登記。
   規格與寫法見同資料夾的 README.md。單位：1 = 1 公尺；原點在地面中心；正面朝 +z。 */
(function(){
"use strict";
var Kit=window.ToiletKit={models:{},WHITE:0xf4f2ec,CONCRETE:0xa9aeac,RADIUS:5.2};
Kit.register=function(n,def){def.n=n;Kit.models[n]=def;};
/* 建出第 n 番的模型。opts: {night:是否夜晚, line:線稿顏色}。回傳 {group, glass:[可點的玻璃], lamps:[門上指示燈]} */
Kit.build=function(THREE,n,opts){
 opts=opts||{};var night=!!opts.night,g=new THREE.Group(),glass=[],lamps=[];
 var LM=new THREE.LineBasicMaterial({color:opts.line!==undefined?opts.line:(night?0x8b95ad:0x2b2a26)});
 var k={THREE:THREE,night:night,group:g,WHITE:Kit.WHITE,CONCRETE:Kit.CONCRETE};
 /* add(幾何, 顏色, x,y,z, 選項)。選項：op 透明度；glow 夜晚自發光（true＝用本色，或給一個顏色）；rx ry rz 旋轉；sc [x,y,z] 縮放 */
 k.add=function(geo,c,x,y,z,o){o=o||{};var m=new THREE.MeshLambertMaterial({color:c,transparent:!!o.op,opacity:o.op||1,side:o.op?THREE.DoubleSide:THREE.FrontSide,depthWrite:!o.op});
  if(o.glow&&night){m.emissive=new THREE.Color(o.glow===true?c:o.glow);m.emissiveIntensity=.95;}
  var me=new THREE.Mesh(geo,m);me.position.set(x,y,z);if(o.ry)me.rotation.y=o.ry;if(o.rz)me.rotation.z=o.rz;if(o.rx)me.rotation.x=o.rx;if(o.sc)me.scale.set(o.sc[0],o.sc[1],o.sc[2]);
  me.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),LM));g.add(me);return me;};
 k.box=function(w,h,d,c,x,y,z,o){return k.add(new THREE.BoxGeometry(w,h,d),c,x,y,z,o);};
 k.cyl=function(rt,rb,h,c,x,y,z,o,seg){return k.add(new THREE.CylinderGeometry(rt,rb,h,seg||28),c,x,y,z,o);};
 /* 門上的小指示燈（藍＝空，紅＝使用中） */
 k.lamp=function(x,y,z){var l=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,.04),new THREE.MeshBasicMaterial({color:0x3a7bd5}));l.position.set(x,y,z);g.add(l);return l;};
 /* 把一片玻璃登記成「可以點進去上鎖」的隔間；上鎖時玻璃會霧化、指示燈轉紅 */
 k.booth=function(mesh,lamp){mesh.userData={i:glass.length,base:mesh.material.color.clone(),op0:mesh.material.opacity};glass.push(mesh);lamps.push(lamp||null);return mesh;};
 var def=Kit.models[n];
 if(def&&def.build)def.build(k);else k.box(3,2.4,2,Kit.WHITE,0,1.2,0);
 /* 周邊樹木：放在獨立的 env 群組，模型本身的尺寸讀數不算它 */
 var env=new THREE.Group();env.userData.env=true;g.add(env);
 if(opts.trees!==false)(Kit.TREES[n]||[]).forEach(function(t){Kit.tree(THREE,env,t,night);});
 return {group:g,glass:glass,lamps:lamps,env:env};
};
/* 周邊樹木：淡綠半透明、細淺線稿，不擋視線。t = [種類, x, z, 大小(倍數), 旋轉]
   種類：b 闊葉樹、c 錐形樹（針葉、銀杏）、s 灌木、h 綠籬（大小＝長度公尺）、l 路燈。 */
Kit.tree=function(THREE,parent,t,night){
 var kind=t[0],x=t[1],z=t[2],s=t[3]||1,ry=t[4]||0;
 var LEAF=night?0x5f7563:0xcfe2bd,TRUNK=night?0x6b685f:0xd3cbbb,LINE=night?0x4a5a50:0x9db492,OP=night?.35:.55;
 var LM=new THREE.LineBasicMaterial({color:LINE,transparent:true,opacity:.8});
 function put(geo,c,px,py,pz,op,sc){var m=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({color:c,transparent:!!op,opacity:op||1,depthWrite:!op}));
  m.position.set(px,py,pz);m.rotation.y=ry;if(sc)m.scale.set(sc[0],sc[1],sc[2]);m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,20),LM));m.renderOrder=1;parent.add(m);return m;}
 if(kind==="b"){var h=2.3*s,r=1.35*s;put(new THREE.CylinderGeometry(.07*s,.11*s,h,7),TRUNK,x,h/2,z);
  put(new THREE.IcosahedronGeometry(r,0),LEAF,x,h+r*.55,z,OP,[1,.8,1]);
  put(new THREE.IcosahedronGeometry(r*.7,0),LEAF,x+r*.55,h+r*.2,z-r*.3,OP,[1,.8,1]);}
 else if(kind==="c"){var hc=4.6*s;put(new THREE.CylinderGeometry(.06*s,.09*s,1.2*s,7),TRUNK,x,.6*s,z);
  put(new THREE.ConeGeometry(1.0*s,hc-1*s,7),LEAF,x,1*s+(hc-1*s)/2,z,OP);}
 else if(kind==="s"){put(new THREE.IcosahedronGeometry(.6*s,0),LEAF,x,.38*s,z,.6,[1.25,.65,1.1]);}
 else if(kind==="h"){put(new THREE.BoxGeometry(s,.8,.6),LEAF,x,.4,z,OP);}
 else if(kind==="l"){put(new THREE.CylinderGeometry(.05,.07,4.2,8),0xd9dcd8,x,2.1,z);put(new THREE.CylinderGeometry(.32,.08,.12,10),0xd9dcd8,x,4.2,z);}
};
/* 各番的樹：依遊戲裡的現場照片點綴（img/p01–p17 與 Xian 補拍的照片），位置是示意。正面朝 +z。 */
Kit.TREES={
 1:[["s",-5.4,1.6,1.1],["s",-5.8,-1.2,.9],["s",5.6,1.4,1],["s",5.4,-2,.8]],                                  /* 高架橋下：只有灌木 */
 2:[["b",-5.4,-2.6,1.2],["c",-2.2,-5.6,1.1],["b",2.6,-5.4,1.3],["c",5.6,-1.8,1],["b",-5.8,2.4,1],["s",4.6,3.4,1]],   /* 公園大樹圍繞 */
 3:[["s",-2.4,5.6,1.2],["s",-.2,5.9,1.3],["s",2.2,5.7,1.1],["s",4.2,5.2,.9],["b",6.2,-3.4,1.2]],              /* 正面花草＋右後一棵樹 */
 4:[["b",-6,2.2,.8],["s",-4.6,3.8,1.1],["s",-2.8,4.2,.9],["b",6.2,.4,1.1],["b",5.8,-3,1]],                    /* 左前小樹與灌木、右端大樹 */
 5:[["b",-4.2,-4.8,1],["b",-6.2,-1.6,1.1],["b",2.8,-5.2,.9],["s",6.2,-1.4,.9]],                              /* 後方圍牆外的樹 */
 6:[["b",-4.6,-3.8,1.3],["b",-1.2,-4.6,1.2],["c",2.2,-4.4,1],["b",5.2,-3.2,1.2],["b",-5.6,.8,1.1],["b",5.4,.9,.9]], /* 後方一排銀杏與櫻花、兩端各一棵 */
 7:[["b",-6,-1.6,1.4],["b",-4.4,-4.8,1.5],["c",-.8,-6.2,1.2],["b",2.8,-5.6,1.5],["b",5.8,-2.6,1.3],["c",-6.4,1.8,1]], /* 八幡宮的樹林 */
 8:[["b",-4.8,-4,1.4],["b",-1.8,-4.8,1.5],["b",1.6,-4.8,1.4],["b",4.8,-4,1.4],["h",0,-2.3,6.4],["c",-5.6,.4,1],["c",5.6,.8,1],["l",-4.2,1.4]], /* 後方樹林陡坡、綠籬、兩旁銀杏、路燈 */
 9:[["b",-5.4,-3.6,1],["s",-4.2,4.6,.8]],                                                                     /* 高速道路下：少量 */
 10:[["b",-6.2,-1.6,1.4],["b",-4,-4.4,1.2],["b",6.2,-2,1.4],["b",6.4,1.4,1.1]],                               /* 兩端大樹 */
 11:[["b",-5.2,-4.2,1.3],["b",4.6,-4.8,1.3],["b",-6.4,2,1.2],["b",6,2.8,1.2],["s",-3.8,5.6,1],["s",3.4,5.8,1]], /* 櫻花樹圍繞、植栽 */
 12:[["c",-5.2,-4.4,1.3],["b",1,-6,1.3],["c",5.8,-3.6,1.2]],                                                  /* 後方松樹與大樹（門前小樹已在模型裡） */
 13:[["b",-6,2.2,1.3],["b",-5,-4,1.1],["h",5.8,-.4,5.2,Math.PI/2]],                                           /* 左前大樹、右側沿路綠籬 */
 14:[["b",-4.4,-5,1.3],["b",1.8,-5.8,1.2],["b",6,-1.6,1.2],["b",6,2.6,1],["b",-6.2,1.2,1]],                   /* 公園的樹 */
 15:[],                                                                                                         /* 車站前廣場，照片裡沒有樹 */
 16:[["b",-5.6,-2.4,1.3],["b",-3.6,-5,1.2],["b",4.2,-4.8,1.3],["b",6,-1,1.1],["h",-2.8,5.4,3.4]],              /* 後方兩側的樹、正面綠籬 */
 17:[["b",-6.2,-2.8,1.3],["b",-2.2,-6.4,1.2],["b",3,-6.2,1.3],["b",6.4,-2,1.2],["b",-6.4,2.6,1.1],["b",6.2,3.2,1]] /* 公園樹林 */
};
})();
