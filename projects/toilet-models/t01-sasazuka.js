/* 第 1 番　笹塚綠道｜小林純子
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(1,{name:"笹塚綠道",by:"小林純子",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  [[-2.4,1,2.3],[0,1.25,2.7],[2.3,.85,2.1]].forEach(function(a){cyl(a[1],a[1],a[2],0x8b4a2b,a[0],a[2]/2,0);cyl(a[1]+.5,a[1]+.5,.1,0xe6b422,a[0],a[2]+.06,0);});
  box(8,.4,3.4,CON,0,4.2,0);box(.6,4,.6,CON,-3.7,2,-1.2);box(.6,4,.6,CON,3.7,2,-1.2);
}});
