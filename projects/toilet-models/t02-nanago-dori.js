/* 第 2 番　七號通公園｜佐藤カズー
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(2,{name:"七號通公園",by:"佐藤カズー",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  add(new THREE.SphereGeometry(2.2,24,14),WH,0,1.8,0);
}});
