/* 第 17 番　廣尾東公園｜後智仁
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(17,{name:"廣尾東公園",by:"後智仁",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  box(5,2.6,2,0x3f4649,0,1.3,0);box(5.4,3,.12,0xffffff,0,1.5,-1.1,{glow:0xf2f2ea});
}});
