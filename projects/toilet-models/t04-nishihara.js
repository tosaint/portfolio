/* 第 4 番　西原一丁目公園｜坂倉竹之助
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(4,{name:"西原一丁目公園",by:"坂倉竹之助",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  box(6.4,2.7,2.2,0xdfe9e4,0,1.35,0,{glow:0x8f9a8c});box(6.7,.1,2.5,WH,0,2.75,0);
  [-2.1,.3,2.3].forEach(function(x){box(.95,2.05,.08,0x2f9a3e,x,1.03,1.12);box(1.15,.07,.5,WH,x,2.15,1.3);});
}});
