/* 第 9 番　裏參道｜Marc Newson
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(9,{name:"裏參道",by:"Marc Newson",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  box(4.6,2.2,2.6,CON,0,1.1,0);add(new THREE.ConeGeometry(3.9,1.1,4),0x6f9d8b,0,2.75,0,{ry:Math.PI/4,sc:[1,1,.62]});box(8,.4,4,CON,0,4.6,0);
}});
