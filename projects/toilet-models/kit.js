/* ToiletKit：17 座公廁模型的共用工具。每座模型一個檔案，用 ToiletKit.register(番號, {...}) 登記。
   規格與寫法見同資料夾的 README.md。單位：1 = 1 公尺；原點在地面中心；正面朝 +z。 */
(function(){
"use strict";
var Kit=window.ToiletKit={models:{},WHITE:0xf4f2ec,CONCRETE:0xa9aeac,RADIUS:5.2};
/* 零件類別。頁面依類別決定透明時誰變淡、爆炸圖時誰往哪裡移。沒有標的零件 partOf 回傳 null，頁面要當作「不知道」處理。 */
Kit.PARTS=["site","floor","wall","roof","glass","inner","fixture","plant"];
/* 登記一間。def 除了 name、by、level、build，還可以寫：
   scale：為了放進範圍圓而縮小的比例（沒縮就不寫，等於 1）；view：建議把哪一面轉向鏡頭，單位是度（group.rotation.y 轉這麼多度後，最好看的那一面朝 +z） */
Kit.register=function(n,def){def.n=n;Kit.models[n]=def;};
/* 讀第 n 番的登記資料，缺的補上預設值 */
Kit.info=function(n){var d=Kit.models[n]||{};return {n:n,name:d.name||"",by:d.by||"",level:d.level||"",scale:d.scale||1,view:d.view||0};};
/* 這個零件屬於哪一類。舊檔只標了 userData.roof 的，算 roof */
Kit.partOf=function(mesh){var u=mesh&&mesh.userData||{};return u.part||(u.roof?"roof":null);};
/* 鏡面用的環境貼圖：上天空、下地面的簡單漸層（白天、夜晚各一張，共用） */
Kit._env={};
Kit.env=function(THREE,night){var key=night?"n":"d";if(Kit._env[key])return Kit._env[key];
 var C=night?["#141b2c","#2c3346","#3a3a3c","#17181b"]:["#bcd3e2","#eef2f1","#a3a69c","#7d8077"];
 function face(kind){var c=document.createElement("canvas");c.width=c.height=64;var g=c.getContext("2d");
  if(kind==="up"){g.fillStyle=C[0];g.fillRect(0,0,64,64);}else if(kind==="down"){g.fillStyle=C[3];g.fillRect(0,0,64,64);}
  else{var gr=g.createLinearGradient(0,0,0,64);gr.addColorStop(0,C[0]);gr.addColorStop(.5,C[1]);gr.addColorStop(.52,C[2]);gr.addColorStop(1,C[3]);g.fillStyle=gr;g.fillRect(0,0,64,64);}return c;}
 var t=new THREE.CubeTexture([face(),face(),face("up"),face("down"),face(),face()]);t.needsUpdate=true;Kit._env[key]=t;return t;};
/* 建出第 n 番的模型。opts: {night:是否夜晚, line:線稿顏色}。回傳 {group, glass:[可點的玻璃], lamps:[門上指示燈]} */
Kit.build=function(THREE,n,opts){
 opts=opts||{};var night=!!opts.night,g=new THREE.Group(),glass=[],lamps=[];
 var LM=new THREE.LineBasicMaterial({color:opts.line!==undefined?opts.line:(night?0x8b95ad:0x2b2a26)});
 var k={THREE:THREE,night:night,group:g,WHITE:Kit.WHITE,CONCRETE:Kit.CONCRETE};
 /* 標上零件類別（Kit.PARTS 其中之一）。自己合併幾何、沒辦法從選項帶 part 的零件用這個。標成 roof 的同時會設 userData.roof，舊頁面照樣能掀屋頂 */
 k.tag=function(mesh,part){if(mesh&&part){mesh.userData.part=part;if(part==="roof")mesh.userData.roof=true;}return mesh;};
 /* add(幾何, 顏色, x,y,z, 選項)。選項：op 透明度；glow 夜晚自發光（true＝用本色，或給一個顏色）；rx ry rz 旋轉；sc [x,y,z] 縮放；part 零件類別；
    mirror 鏡面或拋光金屬（true＝0.85，或給 0–1 的反射度）：映出天空與地面的漸層，是假反射，不會映出建築本身 */
 k.add=function(geo,c,x,y,z,o){o=o||{};var base={color:c,transparent:!!o.op,opacity:o.op||1,side:o.op?THREE.DoubleSide:THREE.FrontSide,depthWrite:!o.op},m;
  if(o.mirror){base.envMap=Kit.env(THREE,night);base.combine=THREE.MixOperation;base.reflectivity=o.mirror===true?.85:o.mirror;base.shininess=80;m=new THREE.MeshPhongMaterial(base);}
  else m=new THREE.MeshLambertMaterial(base);
  if(o.glow&&night){m.emissive=new THREE.Color(o.glow===true?c:o.glow);m.emissiveIntensity=.95;}
  var me=new THREE.Mesh(geo,m);me.position.set(x,y,z);if(o.ry)me.rotation.y=o.ry;if(o.rz)me.rotation.z=o.rz;if(o.rx)me.rotation.x=o.rx;if(o.sc)me.scale.set(o.sc[0],o.sc[1],o.sc[2]);
  me.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo,25),LM));g.add(me);if(o.part)k.tag(me,o.part);return me;};
 k.box=function(w,h,d,c,x,y,z,o){return k.add(new THREE.BoxGeometry(w,h,d),c,x,y,z,o);};
 k.cyl=function(rt,rb,h,c,x,y,z,o,seg){return k.add(new THREE.CylinderGeometry(rt,rb,h,seg||28),c,x,y,z,o);};
 /* 門上的小指示燈（藍＝空，紅＝使用中） */
 k.lamp=function(x,y,z){var l=new THREE.Mesh(new THREE.BoxGeometry(.22,.12,.04),new THREE.MeshBasicMaterial({color:0x3a7bd5}));l.position.set(x,y,z);g.add(l);return l;};
 /* 把一片玻璃登記成「可以點進去上鎖」的隔間；上鎖時玻璃會霧化、指示燈轉紅 */
 k.booth=function(mesh,lamp){var u=mesh.userData;u.i=glass.length;u.base=mesh.material.color.clone();u.op0=mesh.material.opacity;glass.push(mesh);lamps.push(lamp||null);return mesh;};
 var def=Kit.models[n];
 if(def&&def.build)def.build(k);else k.box(3,2.4,2,Kit.WHITE,0,1.2,0);
 return {group:g,glass:glass,lamps:lamps};
};
})();
