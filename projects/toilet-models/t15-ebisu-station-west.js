/* 第 15 番　惠比壽站西口｜佐藤可士和
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(15,{name:"惠比壽站西口",by:"佐藤可士和",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  box(4,2.6,2.6,WH,0,1.3,0,{glow:0xcfcab8});for(i=0;i<15;i++){box(.06,2.9,.5,WH,-2.4+i*.343,1.45,1.5);box(.06,2.9,.5,WH,-2.4+i*.343,1.45,-1.5);}
}});
