/* 第 10 番　神宮前｜NIGO
   狀態：粗量體（待依現場照片重建）。規格見 README.md。
   單位 1 = 1 公尺；原點在地面中心；正面朝 +z；整座要放進半徑 5.2 的圓內。 */
ToiletKit.register(10,{name:"神宮前",by:"NIGO",level:"粗量體",build:function(k){
  var THREE=k.THREE,add=k.add,box=k.box,cyl=k.cyl,WH=k.WHITE,CON=k.CONCRETE,i;
  box(4,2.2,3,WH,0,1.1,0);var rg=new THREE.CylinderGeometry(2.5,2.5,4.4,3);rg.rotateY(Math.PI/2);add(rg,0x3f7f78,0,2.75,0,{rz:Math.PI/2,sc:[.55,1,.87]});
  for(i=0;i<12;i++)box(.08,.8,.08,WH,-3.2+i*.58,.4,2.3);
}});
