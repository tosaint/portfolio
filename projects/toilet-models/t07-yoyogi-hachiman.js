/* 第 7 番　代代木八幡｜伊東豊雄
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(7,{name:"代代木八幡",by:"伊東豊雄",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  [[-2.1,1,2.2],[0,1.3,2.8],[2.2,.9,2.0]].forEach(function(a){cyl(a[1],a[1],a[2],0xd9c7b8,a[0],a[2]/2,0);cyl(a[1]*.7,a[1]*1.3,.5,0xc9b3a2,a[0],a[2]+.25,0);});
}});
