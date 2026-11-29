/* 第 3 番　幡谷｜Miles Pennington／東大 DLX Design Lab
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(3,{name:"幡谷",by:"Miles Pennington／東大 DLX Design Lab",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  box(1.8,2.8,3,WH,-2,1.4,0);box(1.8,2.8,3,WH,2,1.4,0);box(6.6,.2,3.6,WH,0,2.9,0);box(2,.1,2.6,0xc9cfcb,0,.05,0);
}});
