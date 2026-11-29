/* 第 5 番　西參道｜藤本壯介
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(5,{name:"西參道",by:"藤本壯介",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  add(new THREE.SphereGeometry(1,28,16),WH,0,1.1,0,{sc:[3.4,1.3,2.2]});for(i=0;i<4;i++)cyl(.06,.06,.5+i*.3,0x8d9498,-1.5+i,1.9+i*.15,1.2);
}});
