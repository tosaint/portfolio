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
 return {group:g,glass:glass,lamps:lamps};
};
})();
