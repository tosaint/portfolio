/* 第 11 番　神宮通公園｜安藤忠雄
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(11,{name:"神宮通公園",by:"安藤忠雄",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  cyl(2.1,2.1,2.4,0x555b5e,0,1.2,0);cyl(3.6,3.6,.12,0x3d4346,0,2.5,0);
}});
