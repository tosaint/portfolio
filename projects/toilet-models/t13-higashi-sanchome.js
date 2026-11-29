/* 第 13 番　東三丁目｜田村奈穗
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(13,{name:"東三丁目",by:"田村奈穗",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  cyl(2.6,2.6,2.8,0xc5302a,0,1.4,0,{sc:[1.3,1,.8],ry:.5},3);
}});
