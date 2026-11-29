/* 第 8 番　代代木深町小公園｜坂茂
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(8,{name:"代代木深町小公園",by:"坂茂",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  var cs=[0xef8a3c,0xe65a8d,0x9a5fc0]; /* 暖色：橘、紅、紫 */
  for(i=0;i<3;i++){var x=-2.2+i*2.2;box(1.2,.9,.5,WH,x,.45,-.5);k.booth(box(2,2.5,2,cs[i],x,1.25,0,{op:k.night?.5:.28,glow:true}),k.lamp(x,2.25,1.03));}
  box(7,.14,2.6,WH,0,2.6,0);
}});
