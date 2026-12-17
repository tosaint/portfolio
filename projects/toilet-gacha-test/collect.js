/* 東京公共トイレ：收藏記錄、留言牆、收藏頁。
   獨立模組：伺服器沒回應、或這個檔案沒載到，扭蛋機照常能玩（進度仍以這台裝置上的為準）。
   API 留空時是「預覽模式」：記錄與留言只存在這台裝置，不會上傳。 */
(function(){
"use strict";
var API="https://script.google.com/macros/s/AKfycbxZtO6kBHI0LuUjGyxXxIRJe0nEHlxVkX5ujUu0NE5v8NhYg167rgn3QAEwAQdN52IwuA/exec";   /* Apps Script 網頁應用程式的網址（結尾是 /exec） */
var D=document,W=window;
function $(i){return D.getElementById(i);}
function ls(k,v){try{if(v===undefined)return localStorage.getItem(k);if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v);}catch(e){}return null;}
function lj(k,d){try{var v=JSON.parse(ls(k)||"null");return v==null?d:v;}catch(e){return d;}}
function el(tag,cls,txt){var e=D.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e;}
function pad(n){return (n<10?"0":"")+n;}
function G(){return W.__gc||null;}
function haveList(){var g=G();if(!g)return lj("gachaHave",[]);return Object.keys(g.have()).map(Number);}
function rand(n){var c="abcdefghjkmnpqrstuvwxyz23456789",s="",a=new Uint32Array(n);try{W.crypto.getRandomValues(a);}catch(e){for(var j=0;j<n;j++)a[j]=Math.floor(Math.random()*1e9);}
 for(var i=0;i<n;i++)s+=c.charAt(a[i]%c.length);return s;}
var ID=ls("gachaId");if(!/^[a-z0-9]{8,16}$/.test(ID||"")){ID=rand(8);ls("gachaId",ID);}
function name(){return ls("gachaName")||"";}
function setName(v){v=String(v||"").replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,20);if(v)ls("gachaName",v);return v;}
function mine(){return lj("gachaMsg",{});}

/* ---------- 節氣（頁面上不寫日期） ---------- */
var TERMS=["春分","清明","穀雨","立夏","小滿","芒種","夏至","小暑","大暑","立秋","處暑","白露","秋分","寒露","霜降","立冬","小雪","大雪","冬至","小寒","大寒","立春","雨水","驚蟄"];
function term(d){d=d instanceof Date?d:new Date(d);if(isNaN(d))return "";var n=d.getTime()/86400000+2440587.5-2451545,L=280.460+.9856474*n,g=(357.528+.9856003*n)*Math.PI/180,l=((L+1.915*Math.sin(g)+.020*Math.sin(2*g))%360+360)%360;return TERMS[Math.floor(l/15)];}

/* ---------- 伺服器（或預覽用的本機假資料） ---------- */
function mock(){return lj("gachaMock",[]);}
function post(o){
 if(!API){var r=mock(),k=-1;r.forEach(function(x,i){if(x.id===o.id&&x.n===o.n)k=i;});
  if(k<0)r.push({id:o.id,name:o.name,n:o.n,msg:o.msg||"",t:new Date().toISOString()});else{r[k].name=o.name;if(o.msg!=null)r[k].msg=o.msg;}
  ls("gachaMock",JSON.stringify(r));return Promise.resolve({ok:true});}
 return fetch(API,{method:"POST",headers:{"Content-Type":"text/plain;charset=utf-8"},body:JSON.stringify(o)}).then(function(r){return r.json();});}
function get(a,p){
 if(!API){var r=mock();
  if(a==="wall")return Promise.resolve({ok:true,wall:r.filter(function(x){return x.n===p.n&&x.msg;}).reverse().map(function(x){return {name:x.name,msg:x.msg,t:x.t};})});
  if(a==="me")return Promise.resolve({ok:true,name:name(),have:r.filter(function(x){return x.id===p.id;}).map(function(x){return x.n;})});
  var per=[],msgs=[],who={},i;for(i=0;i<=17;i++){per.push(0);msgs.push(0);}
  r.forEach(function(x){per[x.n]++;if(x.msg)msgs[x.n]++;var w=who[x.id]||(who[x.id]={c:0,name:"",t:""});w.c++;w.name=x.name;if(x.t>w.t)w.t=x.t;});
  var people=0,total=0,done=[];Object.keys(who).forEach(function(k){people++;total+=who[k].c;if(who[k].c===17)done.push({name:who[k].name,t:who[k].t});});
  return Promise.resolve({ok:true,people:people,total:total,per:per,msgs:msgs,done:done});}
 var q="?a="+a;if(p)Object.keys(p).forEach(function(k){q+="&"+k+"="+encodeURIComponent(p[k]);});
 return fetch(API+q).then(function(r){return r.json();});}

/* ---------- 待送的記錄：送不出去就留著，下次再補送 ---------- */
var sending=false;
function queue(){return lj("gachaQ",[]);}
function enqueue(o){var q=queue();if(o.msg===undefined){if(q.some(function(x){return x.n===o.n;}))return;}else q=q.filter(function(x){return x.n!==o.n;});q.push(o);ls("gachaQ",JSON.stringify(q));}
function flush(){
 if(sending||!name())return Promise.resolve();var q=queue();if(!q.length)return Promise.resolve();
 sending=true;var o=q[0],body={id:ID,name:name(),n:o.n};if(o.msg!==undefined)body.msg=o.msg;
 return post(body).then(function(r){sending=false;if(!r||!r.ok)throw new Error("rejected");
  var rest=queue().filter(function(x){return !(x.n===o.n&&x.msg===o.msg);});ls("gachaQ",JSON.stringify(rest));
  var s=lj("gachaSent",[]);if(s.indexOf(o.n)<0){s.push(o.n);ls("gachaSent",JSON.stringify(s));}
  return flush();}).catch(function(){sending=false;});}
/* 這個功能上線前就收下的，也補記一筆 */
function backfill(){var s=lj("gachaSent",[]),q=queue();haveList().forEach(function(n){if(s.indexOf(n)<0&&!q.some(function(x){return x.n===n;}))enqueue({n:n});});}

/* ---------- 樣式 ---------- */
var css=''
+'#infoIn .cm{margin:0 14px 6px}#infoIn .cm input,#infoIn .cm textarea,#book input,#cask input{font-size:16px;line-height:1.5;font-family:inherit;color:var(--ink);background:color-mix(in srgb,var(--ink) 5%,transparent);border:1px solid color-mix(in srgb,var(--ink) 30%,transparent);border-radius:3px;padding:7px 9px;width:100%;-webkit-user-select:text;user-select:text}'
+'#infoIn .cm textarea{display:block;resize:none;margin-top:6px}#infoIn .cm .rw{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:6px;font-size:12px;color:var(--soft)}'
+'#infoIn .cm button{font-size:13px;padding:4px 14px}#infoIn .cw{margin:10px 14px 0}#infoIn .cw .it{padding:9px 0;border-top:1px solid color-mix(in srgb,var(--ink) 12%,transparent);font-size:14px;line-height:1.75;word-break:break-word;-webkit-user-select:text;user-select:text}'
+'#infoIn .cw .it b{display:block;font-weight:400;font-size:12px;color:var(--soft);letter-spacing:.06em}#infoIn .cw .no{font-size:12.5px;color:var(--soft);padding:6px 0}'
+'#cnt{pointer-events:auto;cursor:pointer}'
+'#cbk{position:fixed;left:16px;bottom:calc(88px + min(50vw,300px)*.84);z-index:3;border:0;background:none;padding:4px;display:flex;flex-direction:column;align-items:center;gap:4px;font-size:11px;letter-spacing:.2em;text-indent:.2em;color:var(--ink);text-shadow:0 0 8px var(--paper),0 0 8px var(--paper);touch-action:none;transition:opacity .4s}'
+'#cbk i{display:block;width:40px;height:40px;border-radius:50%;border:1.5px solid var(--ink);background:linear-gradient(to bottom,rgba(255,255,255,.55) 0,rgba(255,255,255,.22) 47%,var(--ink) 47%,var(--ink) 50.5%,#f6f3ec 50.5%,#e6e2d8 100%);box-shadow:0 4px 10px rgba(30,28,24,.2),inset 6px 5px 0 -4px rgba(255,255,255,.55)}'
+'#cbk.fly{transition:transform .42s cubic-bezier(.2,.7,.3,1),opacity .42s}#cbk.back{transition:transform .3s cubic-bezier(.3,1.4,.5,1)}body.rev #cbk{opacity:0;pointer-events:none}'
+'#cbk:focus-visible{outline:2px solid var(--ink);outline-offset:3px;border-radius:8px}'
+'#book{position:fixed;inset:0;z-index:40;background:var(--paper);color:var(--ink);overflow-y:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;opacity:0;transform:scale(.92);transition:opacity .3s,transform .35s cubic-bezier(.2,.8,.2,1);padding:0 0 40px}'
+'#book.on{opacity:1;transform:none}#book[hidden]{display:none}#book .in{max-width:520px;margin:0 auto;padding:0 16px}'
+'#book .tp{position:sticky;top:0;z-index:2;display:flex;justify-content:space-between;align-items:center;padding:10px 16px;background:color-mix(in srgb,var(--paper) 90%,transparent);font-size:12px;letter-spacing:.2em}'
+'#book .tp button{width:32px;height:32px;padding:0;border-radius:50%;display:grid;place-items:center;font-size:16px;line-height:1}'
+'#bkImg{display:block;width:100%;height:auto;aspect-ratio:4/5;background:#EDF0EC;border:1px solid color-mix(in srgb,var(--ink) 14%,transparent);-webkit-touch-callout:default;-webkit-user-select:auto;user-select:auto}'
+'#book .bt{display:flex;gap:10px;align-items:center;margin:12px 0 4px;flex-wrap:wrap}#book .sm{font-size:12px;color:var(--soft);line-height:1.7;margin:4px 0}'
+'#book h3{font-size:12px;font-weight:400;letter-spacing:.3em;color:var(--soft);margin:26px 0 8px}#book .tot{font-size:15px;letter-spacing:.06em}'
+'#book .rw{display:flex;gap:8px;align-items:center;margin:6px 0}#book .rw input{flex:1;min-width:0}#book .rw button{white-space:nowrap;font-size:13px;padding:6px 12px}'
+'#book .code{font:400 14px "IBM Plex Mono",ui-monospace,Menlo,monospace;letter-spacing:.14em;-webkit-user-select:all;user-select:all}'
+'#book ol{list-style:none;margin:0;padding:0}#book ol li{display:flex;gap:10px;align-items:baseline;padding:5px 0;border-top:1px solid color-mix(in srgb,var(--ink) 10%,transparent);font-size:14px}'
+'#book ol li i{font:400 11px "IBM Plex Mono",ui-monospace,Menlo,monospace;font-style:normal;color:var(--soft);min-width:2.2em}#book ol li span{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#book ol li em{font-style:normal;font-size:12px;color:var(--soft);white-space:nowrap}'
+'#book .bar{flex:0 0 34%;height:6px;background:color-mix(in srgb,var(--ink) 9%,transparent);border-radius:3px;overflow:hidden}#book .bar b{display:block;height:100%;background:var(--ink)}'
+'#cask{position:fixed;inset:0;z-index:45;display:none;align-items:center;justify-content:center;background:color-mix(in srgb,var(--paper) 72%,transparent);padding:20px}#cask.on{display:flex}'
+'#cask .in{width:min(320px,100%);background:var(--paper);border:1px solid color-mix(in srgb,var(--ink) 20%,transparent);border-radius:6px;padding:18px 18px 14px;box-shadow:0 14px 40px rgba(30,28,24,.2)}'
+'#cask h2{margin:0 0 4px;font-size:15px;font-weight:400;letter-spacing:.12em}#cask p{margin:0 0 10px;font-size:12.5px;color:var(--soft);line-height:1.7}#cask .bt{display:flex;justify-content:flex-end;gap:8px;margin-top:12px}#cask button{font-size:13px;padding:5px 14px}';
var st=el("style");st.textContent=css;D.head.appendChild(st);

/* 在輸入框裡打字時，按鍵不要傳到扭蛋機（Enter、方向鍵在那邊各有用途） */
function quiet(e){e.addEventListener("keydown",function(ev){ev.stopPropagation();});}

/* ---------- 暱稱：第一次收下時問一次 ---------- */
var ask=el("div");ask.id="cask";ask.setAttribute("role","dialog");ask.setAttribute("aria-label","取一個暱稱");
ask.innerHTML='<div class="in"><h2>取一個暱稱</h2><p>會出現在留言和收齊名冊上。不需要帳號，也不會收集其他資料。</p><input id="caskIn" maxlength="20" autocomplete="nickname" aria-label="暱稱"><div class="bt"><button id="caskNo">先不要</button><button id="caskOk" class="main">好</button></div></div>';
D.body.appendChild(ask);quiet($("caskIn"));
function askName(){if(name())return;ask.classList.add("on");setTimeout(function(){try{$("caskIn").focus();}catch(e){}},50);}
function askDone(v){ask.classList.remove("on");setName(v||"名無し");flush();if(bookOpen)refreshBook();}
$("caskOk").onclick=function(){askDone($("caskIn").value);};$("caskNo").onclick=function(){askDone("");};

/* ---------- 說明欄裡的留言框與留言牆 ---------- */
function info(n,inf){
 var g=G(),got=g&&g.have()[n],who=g?g.CRD[n][0]:"",h=el("h3",null,"留言");inf.appendChild(h);
 var box=el("div","cm"),nm=el("input"),ta=el("textarea"),rw=el("div","rw"),left=el("span",null,"0／150"),send=el("button",null,"送出"),note=el("div","rw");
 send.id="cSend";nm.id="cName";nm.maxLength=20;nm.placeholder="暱稱";nm.setAttribute("aria-label","暱稱");nm.autocomplete="nickname";nm.value=name()==="名無し"?"":name();
 ta.id="cMsg";ta.maxLength=150;ta.rows=3;ta.placeholder="寫一句話給 "+who+"（可以不寫）";ta.setAttribute("aria-label","留言，150 字以內");ta.value=mine()[n]||"";
 function cnt(){left.textContent=ta.value.length+"／150";}ta.addEventListener("input",cnt);cnt();
 note.textContent=got?"":"按下「収蔵」時會一起送出";
 rw.appendChild(left);if(got)rw.appendChild(send);box.appendChild(nm);box.appendChild(ta);box.appendChild(rw);if(!got)box.appendChild(note);inf.appendChild(box);quiet(nm);quiet(ta);
 var wall=el("div","cw");wall.id="cWall";inf.appendChild(wall);if(!API)wall.appendChild(el("div","no","預覽模式：尚未連線，留言只存在這台裝置。"));
 var lst=el("div");wall.appendChild(lst);
 function load(){get("wall",{n:n}).then(function(r){lst.textContent="";var a=(r&&r.wall)||[];if(!a.length){lst.appendChild(el("div","no","這一間還沒有留言。"));return;}
   a.forEach(function(m){var it=el("div","it");it.appendChild(el("b",null,m.name+(m.t?"　"+term(m.t):"")));it.appendChild(D.createTextNode(m.msg));lst.appendChild(it);});
  }).catch(function(){lst.textContent="";lst.appendChild(el("div","no","留言牆暫時讀不到。"));});}
 load();
 send.onclick=function(){var m=ta.value.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,150);if(nm.value.trim())setName(nm.value);
  var o=mine();if(m)o[n]=m;else delete o[n];ls("gachaMsg",JSON.stringify(o));enqueue({n:n,msg:m});
  if(!name()){askName();send.textContent="取好暱稱後送出";return;}
  send.disabled=true;send.textContent="送出中";flush().then(function(){send.disabled=false;send.textContent=queue().length?"稍後補送":"已送出";load();setTimeout(function(){send.textContent="送出";},2200);});};}

/* 按下「収蔵」：記一筆，留言框有字就一起送 */
function keep(n){
 var nm=$("cName"),ta=$("cMsg"),o={n:n};if(nm&&nm.value.trim())setName(nm.value);
 var m=ta?ta.value.replace(/[\u0000-\u001f\u007f]/g," ").trim().slice(0,150):"";
 if(m){o.msg=m;var mm=mine();mm[n]=m;ls("gachaMsg",JSON.stringify(mm));}
 enqueue(o);if(name())flush();else setTimeout(askName,2800);}

/* ---------- 收藏頁：地圖（4:5，可以存成圖片） ---------- */
/* 每間：[位置點 x, y, 小圖底邊中心 x, y, 小圖寬, 高]，畫布 1080×1350，北方朝上；位置依實際座標，擠在一起的幾間把小圖推開、用細線連回原位 */
var LAY=[[145,554,145,571,94,70],[259,449,258,449,62,56],[197,474,168,457,93,73],[330,473,360,472,114,77],[499,365,499,365,128,84],[495,569,510,547,70,51],[449,586,413,587,95,71],[488,619,509,641,70,51],[683,427,683,424,92,80],[740,568,740,554,118,86],[654,708,654,692,120,94],[504,798,504,798,96,78],[755,983,700,905,99,64],[726,1015,620,1040,140,92],[758,1010,790,1085,98,79],[788,1000,850,950,153,99],[935,912,975,840,102,72]];
var PARK=[[587,451],[652,433],[660,549],[631,629],[573,682],[500,646],[508,558],[544,495]];
var RAIL=[[[638,300],[652,380],[663,607],[647,824],[770,1026],[794,1065]],[[573,300],[424,415],[279,483],[148,547],[87,561]]];
var SERIF='"Noto Serif JP","Noto Serif TC","Hiragino Mincho ProN","Songti TC","PMingLiU",serif',MONO='"IBM Plex Mono",ui-monospace,Menlo,monospace';
var imgs=null,sils=[];
function loadImgs(){if(imgs)return imgs;var a=[];for(var n=1;n<=17;n++)a.push(new Promise(function(ok){var im=new Image();im.onload=function(){ok(im);};im.onerror=function(){ok(null);};im.src="../toilet-gacha/img/b"+pad(n)+".png";}));
 imgs=Promise.all(a);return imgs;}
function sil(im,i){if(sils[i])return sils[i];var c=D.createElement("canvas");c.width=im.width;c.height=im.height;var g=c.getContext("2d");g.drawImage(im,0,0);g.globalCompositeOperation="source-in";g.fillStyle="#D0D6D1";g.fillRect(0,0,c.width,c.height);sils[i]=c;return c;}
function poly(g,p,close){g.beginPath();p.forEach(function(v,i){if(i)g.lineTo(v[0],v[1]);else g.moveTo(v[0],v[1]);});if(close)g.closePath();}
function drawCard(list){
 var have={};list.forEach(function(n){have[n]=1;});var k=list.length,JN=(G()&&G().JN)||[];
 var fonts=D.fonts&&D.fonts.load?Promise.race([Promise.all([D.fonts.load('600 56px "Noto Serif JP"',"東京公共トイレ"+JN.join("")),D.fonts.load('400 20px "IBM Plex Mono"',"0123456789/")]),new Promise(function(ok){setTimeout(ok,2500);})]).catch(function(){}):Promise.resolve();
 return Promise.all([loadImgs(),fonts]).then(function(r){var im=r[0],c=D.createElement("canvas");c.width=1080;c.height=1350;var g=c.getContext("2d"),INK="#2B2A26",SOFT="#5E6763";
  g.fillStyle="#EDF0EC";g.fillRect(0,0,1080,1350);
  g.fillStyle=SOFT;g.font="400 20px "+MONO;g.textBaseline="alphabetic";g.fillText("T O S A I N T",60,84);
  g.fillStyle=INK;g.font="600 56px "+SERIF;g.fillText("東京公共トイレ",58,152);
  g.textAlign="right";g.font="400 76px "+SERIF;g.fillText(k+" / 17",1020,152);g.fillStyle=SOFT;g.font="400 20px "+SERIF;g.fillText("収 蔵",1020,84);g.textAlign="left";
  g.strokeStyle="#C9D0CC";g.lineWidth=2;g.beginPath();g.moveTo(60,190);g.lineTo(1020,190);g.stroke();
  poly(g,PARK,true);g.fillStyle="#D5DED3";g.fill();
  g.strokeStyle="#C3CBC7";g.lineWidth=7;g.lineJoin="round";g.lineCap="round";RAIL.forEach(function(l){poly(g,l);g.stroke();});
  g.fillStyle=SOFT;g.font="400 18px "+SERIF;g.fillText("京王線",62,612);g.fillText("山手線",664,286);
  /* 指北 */
  g.save();g.translate(990,270);g.fillStyle=SOFT;g.beginPath();g.moveTo(0,-22);g.lineTo(11,12);g.lineTo(0,3);g.lineTo(-11,12);g.closePath();g.fill();g.font="400 18px "+MONO;g.textAlign="center";g.fillText("N",0,38);g.restore();
  /* 小圖被推開的，從實際位置拉一條細線到小圖邊上，並在實際位置畫一個點；沒推開的，小圖本身就是位置 */
  LAY.forEach(function(v,i){var ex=Math.max(v[2]-v[4]/2,Math.min(v[0],v[2]+v[4]/2)),ey=Math.max(v[3]-v[5],Math.min(v[1],v[3]));if(Math.hypot(v[0]-ex,v[1]-ey)<7)return;
   var on=have[i+1];g.strokeStyle=on?"rgba(43,42,38,.5)":"rgba(43,42,38,.22)";g.lineWidth=1.5;g.beginPath();g.moveTo(v[0],v[1]);g.lineTo(ex,ey);g.stroke();g.fillStyle=on?INK:"#A7AFA9";g.beginPath();g.arc(v[0],v[1],4.5,0,7);g.fill();});
  LAY.forEach(function(v,i){var m=im[i];if(m)g.drawImage(have[i+1]?m:sil(m,i),v[2]-v[4]/2,v[3]-v[5],v[4],v[5]);
   g.fillStyle=have[i+1]?INK:"#8B948E";g.font="400 19px "+MONO;g.textAlign="center";g.fillText(pad(i+1),v[2],v[3]+24);});
  g.textAlign="left";
  if(k===17){g.save();g.translate(200,930);g.rotate(-.14);g.strokeStyle="#C8372D";g.fillStyle="#C8372D";g.lineWidth=5;g.beginPath();g.arc(0,0,92,0,7);g.stroke();g.lineWidth=2;g.beginPath();g.arc(0,0,78,0,7);g.stroke();
   g.textAlign="center";g.font="600 66px "+SERIF;g.fillText("17",0,14);g.font="400 22px "+SERIF;g.fillText("全て収蔵",0,50);g.restore();}
  g.strokeStyle="#C9D0CC";g.lineWidth=2;g.beginPath();g.moveTo(60,1126);g.lineTo(1020,1126);g.stroke();
  for(var n=1;n<=17;n++){var col=Math.floor((n-1)/6),row=(n-1)%6,x=[60,420,740][col],y=1162+row*26;g.fillStyle=have[n]?SOFT:"#A3ABA6";g.font="400 17px "+MONO;g.fillText(pad(n),x,y);
   g.fillStyle=have[n]?INK:"#A3ABA6";g.font="400 20px "+SERIF;g.fillText(JN[n]||"",x+34,y);}
  g.fillStyle=SOFT;g.font="400 18px "+SERIF;var nm=name()&&name()!=="名無し"?name()+"　":"";g.fillText(nm+term(new Date()),60,1326);g.textAlign="right";g.font="400 17px "+MONO;g.fillText("tosaint.com",1020,1326);g.textAlign="left";
  return new Promise(function(ok){c.toBlob(function(b){ok(b);},"image/png");});});}

var book=null,bookOpen=false,blob=null,url="";
function build(){
 book=el("div");book.id="book";book.hidden=true;book.setAttribute("role","dialog");book.setAttribute("aria-label","收藏頁");
 book.innerHTML='<div class="tp"><span lang="ja">収蔵</span><button id="bkX" aria-label="關閉收藏頁">×</button></div><div class="in">'
 +'<img id="bkImg" alt="十七間公廁的地圖：收下的是彩色，還沒收的是剪影">'
 +'<div class="bt"><button id="bkSave" class="main">存成圖片</button><span class="sm" id="bkTip"></span></div>'
 +'<p class="tot" id="bkTot"></p>'
 +'<h3>暱稱與代碼</h3><div class="rw"><input id="bkName" maxlength="20" aria-label="暱稱" placeholder="暱稱"><button id="bkNameOk">更新</button></div>'
 +'<p class="sm">這台裝置的代碼：<span class="code" id="bkCode"></span>　換手機時，在新手機輸入這組代碼就能接著收。</p>'
 +'<div class="rw"><input id="bkIn" maxlength="16" aria-label="輸入代碼" placeholder="輸入代碼" autocapitalize="off" autocomplete="off"><button id="bkInOk">取回</button></div><p class="sm" id="bkInTip"></p>'
 +'<h3>收齊名冊</h3><ol id="bkDone"></ol><h3>最多人收的</h3><ol id="bkPop"></ol></div>';
 D.body.appendChild(book);quiet($("bkName"));quiet($("bkIn"));
 $("bkX").onclick=close;$("bkSave").onclick=save;
 $("bkNameOk").onclick=function(){var v=setName($("bkName").value);if(!v)return;haveList().forEach(function(n){enqueue({n:n});});flush().then(refreshBook);this.textContent="已更新";var b=this;setTimeout(function(){b.textContent="更新";},1800);};
 $("bkInOk").onclick=function(){var c=$("bkIn").value.trim().toLowerCase(),tip=$("bkInTip");if(!/^[a-z0-9]{8,16}$/.test(c)){tip.textContent="代碼是 8 個英數字。";return;}
  tip.textContent="查詢中";get("me",{id:c}).then(function(r){if(!r||!r.ok||!r.have||!r.have.length){tip.textContent="找不到這組代碼的記錄。";return;}
   ID=c;ls("gachaId",c);if(r.name)setName(r.name);var s=lj("gachaSent",[]);r.have.forEach(function(n){if(s.indexOf(n)<0)s.push(n);});ls("gachaSent",JSON.stringify(s));
   if(G())G().merge(r.have);backfill();flush();tip.textContent="已取回 "+r.have.length+" 間。";refreshBook();}).catch(function(){tip.textContent="現在連不上，請稍後再試。";});};}
function refreshBook(){
 var list=haveList();$("bkCode").textContent=ID;$("bkName").value=name()==="名無し"?"":name();
 $("bkTip").textContent=/Line\//i.test(navigator.userAgent)?"在 LINE 裡請長按圖片儲存。":"也可以長按圖片儲存。";
 drawCard(list).then(function(b){if(!b)return;blob=b;if(url)URL.revokeObjectURL(url);url=URL.createObjectURL(b);$("bkImg").src=url;}).catch(function(){});
 get("all").then(function(r){if(!r||!r.ok)return;var JN=(G()&&G().JN)||[];
  $("bkTot").textContent="目前共有 "+r.people+" 個人，收藏了 "+r.total+" 顆。"+(API?"":"（預覽模式：只算這台裝置）");
  var dn=$("bkDone");dn.textContent="";if(!r.done.length)dn.appendChild(el("li",null,"還沒有人收齊。"));
  r.done.forEach(function(d,i){var li=el("li");li.appendChild(el("i",null,String(i+1)));li.appendChild(el("span",null,d.name));li.appendChild(el("em",null,term(d.t)));dn.appendChild(li);});
  var pp=$("bkPop");pp.textContent="";var a=[],mx=1;for(var n=1;n<=17;n++){a.push([n,r.per[n]||0,r.msgs[n]||0]);if(r.per[n]>mx)mx=r.per[n];}
  a.sort(function(x,y){return y[1]-x[1]||x[0]-y[0];});
  a.forEach(function(x){var li=el("li");li.appendChild(el("i",null,pad(x[0])));var sp=el("span",null,JN[x[0]]||"");sp.lang="ja";li.appendChild(sp);var bar=el("div","bar"),bb=el("b");bb.style.width=(x[1]/mx*100)+"%";bar.appendChild(bb);li.appendChild(bar);li.appendChild(el("em",null,x[1]+" 人"+(x[2]?"・"+x[2]+" 則":"")));pp.appendChild(li);});
 }).catch(function(){$("bkTot").textContent="統計暫時讀不到。";});}
function open(){if(bookOpen)return;if(!book)build();bookOpen=true;book.hidden=false;book.scrollTop=0;void book.offsetWidth;book.classList.add("on");refreshBook();}
function close(){if(!bookOpen)return;bookOpen=false;book.classList.remove("on");setTimeout(function(){if(!bookOpen)book.hidden=true;},360);}
function save(){if(!blob)return;var fn="tokyo-toilet-"+haveList().length+".png",f=null;try{f=new File([blob],fn,{type:"image/png"});}catch(e){}
 if(f&&W.matchMedia&&matchMedia("(pointer:coarse)").matches&&navigator.canShare&&navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(){});return;}
 var a=el("a");a.href=url;a.download=fn;D.body.appendChild(a);a.click();a.remove();}
D.addEventListener("keydown",function(e){if(ask.classList.contains("on")){e.stopPropagation();if(e.key==="Escape")askDone("");else if(e.key==="Enter")askDone($("caskIn").value);return;}if(!bookOpen)return;e.stopPropagation();if(e.key==="Escape")close();},true);

/* ---------- 收藏用的扭蛋：往上甩（或點一下）就打開收藏頁 ---------- */
var cb=el("button");cb.id="cbk";cb.setAttribute("aria-label","打開收藏頁（往上甩，或點一下）");cb.innerHTML='<i></i><span lang="ja">収蔵帳</span>';D.body.appendChild(cb);
(function(){var y0=0,x0=0,t0=0,dy=0,dx=0,on=false,ly=0,lt=0,vy=0;
 function set(x,y,s,r){cb.style.transform="translate("+x+"px,"+y+"px) scale("+s+") rotate("+r+"deg)";}
 function fly(){var b=cb.getBoundingClientRect(),tx=W.innerWidth/2-(b.left+b.width/2)+dx,ty=W.innerHeight*.36-(b.top+b.height/2)+dy;cb.classList.add("fly");set(tx,ty,2.6,300);cb.style.opacity="0";
  setTimeout(function(){open();setTimeout(function(){cb.classList.remove("fly");cb.style.transform="";cb.style.opacity="";},420);},330);}
 cb.addEventListener("pointerdown",function(e){if(e.button)return;on=true;y0=ly=e.clientY;x0=e.clientX;t0=lt=performance.now();dy=dx=vy=0;cb.classList.remove("back","fly");try{cb.setPointerCapture(e.pointerId);}catch(er){}});
 cb.addEventListener("pointermove",function(e){if(!on)return;var t=performance.now();dy=Math.min(0,e.clientY-y0);dx=(e.clientX-x0)*.5;if(t>lt){vy=(e.clientY-ly)/(t-lt);ly=e.clientY;lt=t;}set(dx,dy,1+Math.min(.25,-dy/600),dy*.4);});
 function up(){if(!on)return;on=false;var tap=Math.abs(dy)<8&&performance.now()-t0<600;if(tap){dx=dy=0;fly();return;}
  if(dy<-70||vy<-.55){fly();return;}cb.classList.add("back");cb.style.transform="";}
 cb.addEventListener("pointerup",up);cb.addEventListener("pointercancel",function(){on=false;cb.classList.add("back");cb.style.transform="";});
 cb.addEventListener("keydown",function(e){if(e.key==="Enter"||e.key===" "){e.preventDefault();e.stopPropagation();open();}});
})();
var cn=$("cnt");if(cn){cn.setAttribute("role","button");cn.tabIndex=0;cn.addEventListener("click",open);}
var dn=D.querySelector("#done .bt");if(dn){var b2=el("button",null,"看收藏頁");b2.onclick=function(){$("done").classList.remove("on");open();};dn.insertBefore(b2,dn.firstChild);}

W.Collect={info:info,keep:keep,open:open,close:close,flush:flush};
function start(){backfill();flush();}
if(G())start();else W.addEventListener("load",function(){setTimeout(start,800);});
W.addEventListener("online",function(){flush();});
})();
