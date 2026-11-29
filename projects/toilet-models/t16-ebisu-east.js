/* 第 16 番　惠比壽東公園｜槇文彥
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(16,{name:"惠比壽東公園",by:"槇文彥",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  [[-3,1.6,2.2],[-.9,1.4,2.4],[1.1,1.5,2.2],[3,1.4,2.3]].forEach(function(a,j){box(1.5,a[2],a[1]+.6,WH,a[0],a[2]/2,0);box(2.2,.07,3,WH,a[0],2.9,0,{rz:(j%2?1:-1)*.12});});
}});
