/* 第 12 番　鍋島松濤公園｜隈研吾
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(12,{name:"鍋島松濤公園",by:"隈研吾",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  [[-3,0],[-1.4,.9],[.2,-.3],[1.8,.8],[3.2,-.2]].forEach(function(a,j){box(1.3,2.4,1.5,0x8a6f50,a[0],1.2,a[1]);
   for(i=0;i<6;i++)box(.1,2.9,.34,0xb08d62,a[0]-.6+i*.24,1.45,a[1]+.86,{rz:((i+j)%3-1)*.14,rx:-.08});});
}});
