/* 藻礁健行趣(2015):從 Flash 原始檔還原的播放器。
   用法:ReefApp(容器元素, {base:'app/'}) → 回傳 {sleep(), wake(), fit()}。容器要有明確的寬高,舞台 480×800 會等比縮放置中。 */
(function(){
var STYLE="\n/* 還原版:舞台固定 480×800,整個等比縮放塞進視窗;周圍只留深色底,不加新的介面。 */\n#frame{\n  color-scheme: dark;\n  --surround:#14181a;\n  --stage-bg:#ffffff;\n  --note:#8b9698;\n  --kai:\"DFKai-SB\",\"BiauKai\",\"標楷體\",\"LXGW WenKai TC\",\"Kaiti TC\",serif;\n  --times:\"Times New Roman\",Times,serif;\n  --arial:Arial,\"Noto Sans TC\",\"PingFang TC\",\"Microsoft JhengHei\",sans-serif;\n}\n#frame{position:relative;flex:none}\n#stage{position:absolute;left:0;top:0;width:480px;height:800px;transform-origin:0 0;background:var(--stage-bg);overflow:hidden;\n  user-select:none;-webkit-user-select:none;touch-action:none;-webkit-tap-highlight-color:transparent}\n#stage *{position:absolute;left:0;top:0;transform-origin:0 0}\n#stage img{display:block;max-width:none;-webkit-user-drag:none;user-drag:none}\n#stage .btn{cursor:pointer}\n#stage .txt{white-space:pre-wrap;word-break:break-all;line-height:1.235}\n#stage .mask{overflow:hidden}\n#stage .fade{transition:opacity .18s linear;opacity:0}\n#stage #spk{left:433px;top:8px;width:39px;height:39px;padding:0;border:0;border-radius:4px;background:#fff;color:#000;cursor:pointer;z-index:4;box-shadow:0 1px 3px #0005}\n#stage #spk svg{position:static;width:27px;height:27px;margin:6px;display:block}\n#stage #spk:focus-visible{outline:2px solid #06c;outline-offset:2px}\n#loading{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:16px/1.6 var(--arial);color:#333;background:#fff;text-align:center}\n#toast{position:absolute;left:50%;top:10px;transform:translateX(-50%);background:#000c;color:#fff;border-radius:99px;padding:5px 14px;font:13px/1.4 var(--arial);white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .2s;z-index:5}\n#toast.on{opacity:1}\n";
window.ReefApp=function(host,opt){
  var base=(opt&&opt.base)||'',api={sleep:function(){},wake:function(){},fit:function(){}};
  if(!document.getElementById('reef-style')){var st=document.createElement('style');st.id='reef-style';st.textContent=STYLE;document.head.appendChild(st)}
  fetch(base+'data.json').then(function(r){return r.json()}).then(function(D){run(D)}).catch(function(){host.textContent='載入失敗,請重新整理頁面。'});
  function run(D){

var frameEl=document.createElement('div');frameEl.id='frame';
var stage=document.createElement('div');stage.id='stage';stage.setAttribute('aria-label','藻礁健行趣(2015 年 Flash 版還原)');
var toastEl=document.createElement('div');toastEl.id='toast';toastEl.setAttribute('role','status');toastEl.textContent='音樂載入中…';
frameEl.appendChild(stage);frameEl.appendChild(toastEl);host.appendChild(frameEl);
var SCALE=1;
function fit(){var w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;SCALE=Math.min(w/D.w,h/D.h);stage.style.transform='scale('+SCALE+')';frameEl.style.width=D.w*SCALE+'px';frameEl.style.height=D.h*SCALE+'px'}
window.addEventListener('resize',fit);if(window.ResizeObserver)new ResizeObserver(fit).observe(host);fit();
function css(m){return 'matrix('+m[0]+','+m[1]+','+m[2]+','+m[3]+','+m[4]+','+m[5]+')'}
function fontOf(face){face=face||'';if(/Kai/i.test(face))return 'var(--kai)';if(/Times/i.test(face))return 'var(--times)';return 'var(--arial)'}

/* ---------- 聲音 ---------- */
var Snd={els:{},unlocked:false,pending:{},
  get:function(n){var u=D.sounds[n];if(!u)return null;if(!this.els[n]){var a=new Audio(base+u);a.preload='none';this.els[n]=a;
      var T=toastEl,on=function(){if(!a.paused)T.classList.add('on')},off=function(){T.classList.remove('on')};
      a.addEventListener('waiting',on);a.addEventListener('loadstart',on);['playing','pause','error','ended'].forEach(function(e){a.addEventListener(e,off)});
      if(n!==Bgm.name)['play','pause','ended','error'].forEach(function(e){a.addEventListener(e,function(){Bgm.update()})})}return this.els[n]},
  play:function(n,restart){var a=this.get(n),self=this;if(!a)return;if(restart){try{a.currentTime=0}catch(e){}}else if(!a.paused)return;
    var p=a.play();self.pending[n]=false;if(p&&p.catch)p.catch(function(){self.pending[n]=true});Bgm.update()},
  stop:function(n){var a=this.els[n];this.pending[n]=false;if(!a)return;a.pause();try{a.currentTime=0}catch(e){}Bgm.update()},
  apply:function(n,sync){if(n===Bgm.name)return;if(/\.wav$/.test(D.sounds[n]||'')){if(sync!=='stop')Tap.play();return}
    if(sync==='stop')this.stop(n);else if(sync==='start')this.play(n,false);else this.play(n,true)},
  unlock:function(){for(var n in this.pending)if(this.pending[n])this.play(n,false)}
};
/* 背景音樂:全程連續循環播放;導覽錄音播放時暫停,播完接著放;右上角喇叭只管這一首,選擇會記住 */
var Bgm={name:'',on:true,btn:null,
  init:function(){for(var k in D.sounds)if(/最後四公里/.test(k))this.name=k;
    try{if(localStorage.getItem('reef2015.bgm')==='off')this.on=false}catch(e){}
    var b=document.createElement('button');b.id='spk';b.type='button';this.btn=b;var self=this;
    b.onclick=function(){self.on=!self.on;try{localStorage.setItem('reef2015.bgm',self.on?'on':'off')}catch(e){}self.draw();self.update()};this.draw()},
  draw:function(){var w='<path d="M3 9v6h4l5 4V5L7 9z" fill="currentColor"/>';
    this.btn.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true">'+w+(this.on?'<path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>':'<path d="M15.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>')+'</svg>';
    this.btn.setAttribute('aria-label',this.on?'背景音樂:開(點一下關閉)':'背景音樂:關(點一下開啟)');this.btn.setAttribute('aria-pressed',this.on?'true':'false')},
  guide:function(){for(var k in Snd.els){if(k===this.name)continue;var a=Snd.els[k];if(!a.paused&&!a.ended)return true}return false},
  asleep:!!(opt&&opt.asleep),
  update:function(){if(!this.name)return;var a=Snd.get(this.name);a.loop=true;
    if(this.on&&!this.asleep&&!this.guide()){if(a.paused){var p=a.play();if(p&&p.catch)p.catch(function(){})}}else if(!a.paused)a.pause()},
  place:function(scene){var g=/^計時/.test(scene);this.btn.style.top=(g?752:8)+'px';stage.appendChild(this.btn)}
};
/* 點擊音效:解碼一次放在記憶體裡,之後每次點擊直接播,沒有延遲 */
var Tap={ctx:null,buf:null,
  init:function(){if(this.ctx)return;var AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;var self=this;this.ctx=new AC();
    fetch(base+'snd/tap.wav').then(function(r){return r.arrayBuffer()}).then(function(b){return new Promise(function(ok,no){self.ctx.decodeAudioData(b,ok,no)})}).then(function(b){self.buf=b}).catch(function(){})},
  play:function(){if(!this.ctx||!this.buf)return;if(this.ctx.state==='suspended')this.ctx.resume();var s=this.ctx.createBufferSource();s.buffer=this.buf;s.connect(this.ctx.destination);s.start()}
};
host.addEventListener('pointerdown',function(){Snd.unlock();Tap.init();Bgm.update()},true);


/* ---------- 迷你時間軸播放器 ---------- */
function Clip(tl,inst){
  this.tl=tl;this.f=0;this.named={};this.el=document.createElement('div');
  if(inst){this.m=inst.m.slice();this.el.style.transform=css(this.m);
    if(inst.alpha!=null)this.el.style.opacity=inst.alpha;
    if(inst.blend==='alpha')this.el.style.opacity=0;}
  this.go(0);
  if(tl.type==='button'||(inst&&inst.btn)){this.el.className='btn';
    if(tl.total>2){var up=null,dn=null;
      tl.layers.forEach(function(L){L.frames.forEach(function(F){if(!F.els[0])return;if(F.i===0)up=F.els[0].m;else if(F.i<=2&&2<F.i+F.d)dn=F.els[0].m})});
      if(up&&dn){var el=this.el,set=function(m){if(el.firstChild)el.firstChild.style.transform=css(m)};
        el.addEventListener('pointerdown',function(){set(dn)});
        ['pointerup','pointerleave','pointercancel'].forEach(function(ev){el.addEventListener(ev,function(){set(up)})});}}}
}
Clip.prototype.setM=function(m){this.m=m;this.el.style.transform=css(m)};
Clip.prototype.key=function(L,f){for(var i=0;i<L.frames.length;i++){var F=L.frames[i];if(f>=F.i&&f<F.i+F.d)return i}return -1};
Clip.prototype.go=function(f,quiet){
  this.f=f;this.named={};this.el.textContent='';
  var Ls=this.tl.layers,li,self=this;
  for(li=Ls.length-1;li>=0;li--){
    var L=Ls[li];if(L.type==='mask'||L.type==='guide'||L.type==='folder')continue;
    var k=this.key(L,f);if(k<0)continue;var F=L.frames[k],host=this.el;
    if(F.snd&&F.i===f&&!quiet)Snd.apply(F.snd,F.sync);
    if(L.parent!=null&&Ls[+L.parent]&&Ls[+L.parent].type==='mask'){
      var ML=Ls[+L.parent],mk=this.key(ML,f),r=mk>=0&&ML.frames[mk].els[0];
      if(r&&r.t==='r'){var w=document.createElement('div');w.className='mask';w.style.cssText='left:'+r.x+'px;top:'+r.y+'px;width:'+r.w+'px;height:'+r.h+'px';
        var inner=document.createElement('div');inner.style.transform='translate('+(-r.x)+'px,'+(-r.y)+'px)';w.appendChild(inner);this.el.appendChild(w);host=inner}
    }
    var N=L.frames[k+1],t=(F.tween&&N&&F.els.length===1&&N.els.length===1)?(f-F.i)/F.d:0;
    F.els.forEach(function(e){
      var m=e.m;if(t&&m){var n=N.els[0].m;m=m.map(function(v,i){return v+(n[i]-v)*t})}
      host.appendChild(self.node(e,m));
    });
  }
};
Clip.prototype.node=function(e,m){
  var n;
  if(e.t==='b'){var b=D.bitmaps[e.lib];n=document.createElement('img');n.src=base+b.u;n.width=b.w;n.height=b.h;n.alt='';n.draggable=false;n.style.transform=css(m)}
  else if(e.t==='r'){n=document.createElement('div');n.style.cssText='left:'+e.x+'px;top:'+e.y+'px;width:'+e.w+'px;height:'+e.h+'px;background:'+e.fill+';opacity:'+e.alpha+';border-radius:'+(e.npts===24?'50%':e.npts===32?'22px':'0')}
  else if(e.t==='t'){n=document.createElement('div');n.className='txt';var r=e.runs[0]||{size:12,color:'#000'};
    n.style.cssText='left:'+(m[4]+e.left)+'px;top:'+(m[5]+e.top)+'px;width:'+(e.w+4)+'px;font-size:'+r.size+'px;color:'+r.color+';font-family:'+fontOf(r.face)+';font-weight:'+(/Bold/i.test(r.face||'')?700:400);
    var str=e.runs.map(function(x){return x.s}).join('').replace(/\r/g,'\n');
    if(e.w<r.size*1.9&&str.length>1)str=Array.from(str.replace(/\n/g,'')).join('\n'); /* 窄長文字框:原版是一字一行的直排 */
    n.textContent=str;
    if(e.name)this.named[e.name]={el:n}}
  else if(e.t==='s'){var c=new Clip(D.symbols[e.lib],{m:m,alpha:e.alpha,blend:e.blend,btn:e.btn});n=c.el;if(e.name)this.named[e.name]=c}
  else n=document.createElement('div');
  return n;
};

/* ---------- 場景控制(照原本的 ActionScript 改寫) ---------- */
var App={clip:null,scene:'',timers:[]};
function later(fn,ms){var id=setTimeout(fn,ms);App.timers.push(id);return id}
function gotoScene(name,f){
  App.timers.forEach(clearTimeout);App.timers=[];
  stage.textContent='';App.scene=name;App.clip=new Clip(D.scenes[name]);stage.appendChild(App.clip.el);
  App.clip.go(f||0);hook();Bgm.place(name);Bgm.update();
}
function hook(){var c=App.clip;if(App.scene==='首頁')home(c);else if(App.scene==='主頁')menu(c);}
function pt(ev){var r=stage.getBoundingClientRect();return {x:(ev.clientX-r.left)/SCALE,y:(ev.clientY-r.top)/SCALE}}

/* 首頁場景:影格 0 首頁、1 地圖、2 導覽、3 遊戲入口、4 關於 */
var guideStatus={};
function stopGuide(c){
  for(var i=1;i<=8;i++){var b=c.named['c_btn_0'+i];if(b)b.go(0);guideStatus[i]=0}
  var d=c.named.d1;if(d){d.el.style.display='none';d.go(0)}
}
function home(c){
  ['a1','a2','a3','a4','a5'].forEach(function(n,i){var b=c.named[n];if(!b)return;b.el.className='btn';
    b.el.onclick=function(){if(c.f===2)stopGuide(c);c.go(i);home(c)}});
  if(c.f===1)mapPage(c);
  if(c.f===2)guidePage(c);
  if(c.f===3&&c.named.g1)c.named.g1.el.onclick=function(){gotoScene('主頁',0)};
}
function mapPage(c){
  var mi=c.named.map_img;if(!mi)return;
  var ML=c.tl.layers.filter(function(l){return l.type==='mask'})[0],R=(ML&&ML.frames[ML.frames.length-1].els[0])||{x:14,y:171,w:459,h:327};
  var inner=D.symbols['元件 11'].layers[0].frames[0].els[0],bm=D.bitmaps[inner.lib],W0=bm.w*inner.m[0],H0=bm.h*inner.m[3];
  var MIN=mi.m[0],MAX=MIN*3,sx,sy,drag=false;
  function clamp(){var s=mi.m[0],W=W0*s,H=H0*s;
    mi.m[4]=W>=R.w?Math.min(R.x,Math.max(R.x+R.w-W,mi.m[4])):R.x+(R.w-W)/2;
    mi.m[5]=H>=R.h?Math.min(R.y,Math.max(R.y+R.h-H,mi.m[5])):R.y+(R.h-H)/2;mi.setM(mi.m)}
  function zoom(k){var s=mi.m[0],n=Math.min(MAX,Math.max(MIN,s*k)),cx=R.x+R.w/2,cy=R.y+R.h/2;
    mi.m[4]=cx-(cx-mi.m[4])*n/s;mi.m[5]=cy-(cy-mi.m[5])*n/s;mi.m[0]=mi.m[3]=n;clamp()}
  mi.el.style.cursor='grab';
  mi.el.onpointerdown=function(ev){var p=pt(ev);drag=true;sx=p.x-mi.m[4];sy=p.y-mi.m[5];try{mi.el.setPointerCapture(ev.pointerId)}catch(e){}ev.preventDefault()};
  mi.el.onpointermove=function(ev){if(!drag)return;var p=pt(ev);mi.m[4]=p.x-sx;mi.m[5]=p.y-sy;clamp()};
  mi.el.onpointerup=mi.el.onpointercancel=function(){drag=false};
  function on(n,fn){var b=c.named[n];if(b)b.el.onclick=fn}
  var STEP=40;
  on('mapUp',function(){mi.m[5]+=STEP;clamp()});on('mapDown',function(){mi.m[5]-=STEP;clamp()});
  on('mapLeft',function(){mi.m[4]+=STEP;clamp()});on('mapRight',function(){mi.m[4]-=STEP;clamp()});
  on('mapb',function(){zoom(1.25)});on('maps',function(){zoom(1/1.25)});
}
function guidePage(c){
  var d=c.named.d1;if(!d)return;d.el.style.display='none';
  d.el.onclick=function(){stopGuide(c)};
  for(var i=1;i<=8;i++)(function(i){
    var b=c.named['c_btn_0'+i];if(!b)return;guideStatus[i]=0;b.el.style.cursor='pointer';
    b.el.onpointerdown=function(){
      if(!guideStatus[i]){stopGuide(c);b.go(1);guideStatus[i]=1;d.el.style.display='';later(function(){d.go(i)},100)}
      else{b.go(0);guideStatus[i]=0;d.el.style.display='none'}
    };
  })(i);
}
function menu(c){
  if(c.named.hh)c.named.hh.el.onclick=function(){game('計時',.3,320,'')};
  if(c.named.dfc)c.named.dfc.el.onclick=function(){game('計時 複製',.5,330,'9')};
  if(c.named.b1)c.named.b1.el.onclick=function(){gotoScene('首頁',3)};
  navBar(c.el);
}
/* 原版只有首頁場景有底部導覽列;選單和遊戲中回不了首頁,這裡補上 */
function navEls(){var L=D.scenes['首頁'].layers.filter(function(l){return l.name==='BTM'})[0];return L?L.frames[0].els:[]}
function navBar(host){navEls().forEach(function(e,i){var b=new Clip(D.symbols[e.lib],{m:e.m});b.el.className='btn';b.el.onclick=function(){gotoScene('首頁',i)};host.appendChild(b.el)})}

/* 掉落遊戲:30 秒,每 320 毫秒掉一個,漏掉一個毒害 +10,到 100 就輸 */
function game(scene,speedInc,every,suffix){
  gotoScene(scene,0);
  var c=App.clip,totalSec=30,score=0,mySpeed=3,objs=[],live=true,last=0;
  function loop(now){
    if(!live)return;var dt=last?Math.min(now-last,100):0;last=now;
    for(var i=0;i<objs.length;i++){var o=objs[i];if(o.hit||o.landed)continue;
      o.y+=o.speed*dt/100;o.el.style.transform='translate3d('+o.x+'px,'+o.y+'px,0)';
      if(o.y>=D.h-100){o.landed=true;o.onland();addScore();if(!live)return}}
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);
  function txt(n,v){var t=c.named[n+suffix];if(t)t.el.textContent=v}
  function end(){live=false;objs.forEach(function(o){if(o.el.parentNode)o.el.parentNode.removeChild(o.el)});objs=[];if(exit&&exit.el.parentNode)exit.el.parentNode.removeChild(exit.el)}
  function win(){end();c.go(1);later(function(){gotoScene('主頁',0)},2000)}
  function lose(){end();var f=2;(function step(){if(f>=c.tl.total-1){gotoScene('主頁',0);return}c.go(f++);later(step,1000/D.fps)})()}
  function addScore(){if(!live)return;if(score===90){score+=10;lose();return}score+=10;txt('score_txt',score)}
  (function tick(){later(function(){if(!live)return;totalSec-=1;txt('sec_txt',''+totalSec);if(totalSec===0)win();else tick()},1000)})();
  /* 左下角放一顆「首頁」,遊戲中隨時可以離開 */
  var exit=null,ne=navEls()[0];
  if(ne){exit=new Clip(D.symbols[ne.lib],{m:ne.m});exit.el.className='btn';exit.el.style.zIndex=3;exit.el.onclick=function(){end();gotoScene('首頁',0)};stage.appendChild(exit.el)}
  var landedList=[],MAX_LANDED=10;
  function drop(o){o.el.classList.add('fade');later(function(){if(o.el.parentNode)o.el.parentNode.removeChild(o.el)},200);var k=objs.indexOf(o);if(k>=0)objs.splice(k,1)}
  function spawn(){
    if(!live)return;
    var cls=(totalSec>=10&&totalSec<20)?'test4':(totalSec<10?'test2':'test1'),sym=D.symbols[D.linkage[cls]];
    var o={el:document.createElement('div'),hit:false,landed:false};
    var s0=new Clip(sym),s1=new Clip(sym);s1.go(1,true);s1.el.style.display='none';o.el.appendChild(s0.el);o.el.appendChild(s1.el);
    o.x=Math.random()*360+10;o.y=Math.random()*-500-100;o.speed=mySpeed+Math.random()*13+1;
    o.el.style.cssText='cursor:pointer;will-change:transform;transform:translate3d('+o.x+'px,'+o.y+'px,0)';
    stage.insertBefore(o.el,exit?exit.el:null);objs.push(o);
    o.el.onpointerdown=function(){if(o.hit||o.landed||!live)return;o.hit=true;s0.el.style.display='none';s1.el.style.display='';Tap.play();drop(o)};
    o.onland=function(){o.el.style.willChange='auto';landedList.push(o);if(landedList.length>MAX_LANDED)drop(landedList.shift())};
    mySpeed+=speedInc;later(spawn,every);
  }
  later(spawn,50);
}

(function boot(){
  var names=Object.keys(D.bitmaps),done=0,started=false,L=document.createElement('div');L.id='loading';stage.appendChild(L);
  function go(){if(started)return;started=true;Bgm.init();gotoScene('首頁',0)}
  function tick(){done++;L.textContent='載入中 '+done+' / '+names.length;if(done>=names.length)go()}
  L.textContent='載入中 0 / '+names.length;
  names.forEach(function(k){var i=new Image();i.onload=i.onerror=tick;i.src=base+D.bitmaps[k].u});
  setTimeout(go,8000);
})();
api.sleep=function(){Bgm.asleep=true;for(var k in Snd.els){if(k!==Bgm.name)Snd.stop(k)}Bgm.update();if(App.clip&&(App.scene!=='首頁'||App.clip.f!==0))gotoScene('首頁',0)};
api.wake=function(){Bgm.asleep=false;Bgm.update()};
api.fit=fit;

  }
  return api;
};
})();
