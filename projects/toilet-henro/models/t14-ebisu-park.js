/* 第 14 番　惠比壽公園｜片山正通／Wonderwall
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(14,{name:"惠比壽公園",by:"片山正通／Wonderwall",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  [[-3,.2,0,3],[-2,-.6,.4,2.6],[-1,.5,-.2,3.2],[0,-.3,.1,2.8],[1,.6,.5,3],[2,-.5,-.3,2.6],[3,.2,.2,3.1],[.5,1.3,1.57,2.7]].forEach(function(a){box(.35,a[3],2.4,CON,a[0],a[3]/2,a[1],{ry:a[2]});});
}});
