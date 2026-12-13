(function(){
'use strict';
var API='https://script.google.com/macros/s/AKfycbzjeYkfTJ_xzGdJ7Y96Wyu7mFXsn_LhPe8B8-VhxqI4EFlzWZCg1GJL38_AmbWCU1pSPA/exec',NAME='名刺ばこ';
var IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var APPMODE=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
var KEY='',ON=false,CARDS=null,CARDF='',CARDAI=false,LOADT=0;
var NBY={},NV={q:'',view:'new'},THUMB={},NFULL={},NW=null,NCAM=null,MCLOSE=null;
var WD=['日','月','火','水','木','金','土'];
function $(id){return document.getElementById(id);}
function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c];});}
function each(L,f){Array.prototype.forEach.call(L,f);}
function today(){var x=new Date();return x.getFullYear()+'-'+('0'+(x.getMonth()+1)).slice(-2)+'-'+('0'+x.getDate()).slice(-2);}
/* 日付：今年なら 12/13(日)、ほかの年なら 2025/12/13 */
function dj(d){if(!/^\d{4}-\d{2}-\d{2}$/.test(d||''))return '';var p=d.split('-'),x=new Date(d+'T00:00:00'),now=p[0]===today().slice(0,4);
  return (now?'':p[0]+'/')+Number(p[1])+'/'+Number(p[2])+(now?'('+WD[x.getDay()]+')':'');}
function same(a,b){return JSON.stringify(a)===JSON.stringify(b);}
/* 探す・比べるとき：全角と半角、大文字と小文字、カタカナとひらがな、空白とハイフンの違いを無視する */
function nfk(s){return String(s==null?'':s).normalize('NFKC').toLowerCase().replace(/[\s\-‐−–—]/g,'').replace(/[ァ-ヶ]/g,function(c){return String.fromCharCode(c.charCodeAt(0)-0x60);});}
function coKey(s){return String(s==null?'':s).normalize('NFKC').toLowerCase().replace(/\s/g,'');}
function touchDev(){try{return matchMedia('(pointer:coarse)').matches;}catch(e){return false;}}
function camOk(){return !!(navigator.mediaDevices&&navigator.mediaDevices.getUserMedia);}
function telUrl(t){return 'tel:'+String(t).replace(/[^0-9+]/g,'');}
function mapUrl(a){return 'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(a);}

var IC={
  calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  pin:'<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  phone:'<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.8 19.8 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.12 4.18 2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72c.13.96.36 1.9.7 2.81a2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45c.91.34 1.85.57 2.81.7A2 2 0 0 1 22 16.92z"/>',
  phone2:'<rect x="5" y="2" width="14" height="20" rx="2"/><path d="M12 18h.01"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  x:'<path d="M18 6 6 18M6 6l12 12"/>',
  edit:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  trash:'<path d="M3 6h18M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',
  search:'<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  chevL:'<path d="m15 18-6-6 6-6"/>',chevR:'<path d="m9 18 6-6-6-6"/>',
  building:'<rect x="4" y="2" width="16" height="20" rx="2"/><path d="M9 22v-4h6v4M8 6h.01M12 6h.01M16 6h.01M8 10h.01M12 10h.01M16 10h.01M8 14h.01M12 14h.01M16 14h.01"/>',
  alert:'<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
  info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  mail:'<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  refresh:'<path d="M21 12a9 9 0 0 1-15 6.7L3 16"/><path d="M3 12a9 9 0 0 1 15-6.7L21 8"/><path d="M3 21v-5h5M21 3v5h-5"/>',
  login:'<path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4M10 17l5-5-5-5M15 12H3"/>',
  logout:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  copy:'<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  idcard:'<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="11" r="2"/><path d="M6 16c.5-1.3 1.6-2 3-2s2.5.7 3 2M14 10h4M14 14h3"/>',
  camera:'<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/>',
  image:'<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  rotate:'<path d="M21 12a9 9 0 1 1-9-9c2.5 0 4.8 1 6.5 2.7L21 8"/><path d="M21 3v5h-5"/>',
  crop:'<path d="M6 2v14a2 2 0 0 0 2 2h14"/><path d="M18 22V8a2 2 0 0 0-2-2H2"/>',
  zap:'<path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/>',
  folder:'<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  globe:'<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  printer:'<path d="M6 9V2h12v7M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/>'
};
function ic(n,c){return '<svg class="i'+(c?' '+c:'')+'" viewBox="0 0 24 24" aria-hidden="true">'+IC[n]+'</svg>';}
var SK='<div class="sk"></div><div class="sk"></div><div class="sk"></div>';
function empty(i,t){return '<div class="empty"><div class="ic">'+ic(i,'lg')+'</div>'+t+'</div>';}
function segH(id,list,cur){return '<div class="seg" id="'+id+'">'+list.map(function(x){return '<button type="button" data-v="'+esc(x[0])+'"'+(x[0]===cur?' class="on" aria-pressed="true"':' aria-pressed="false"')+'>'+x[1]+'</button>';}).join('')+'</div>';}
function segOn(id,v){each($(id).children,function(b){var on=b.getAttribute('data-v')===v;b.classList.toggle('on',on);b.setAttribute('aria-pressed',on);});}

/* ---- この端末に覚えておくもの（鍵と、前に読んだ一覧） ---- */
function lget(k){try{return localStorage.getItem('meishi_'+k);}catch(e){return null;}}
function lset(k,v){try{if(v==null)localStorage.removeItem('meishi_'+k);else localStorage.setItem('meishi_'+k,v);}catch(e){}}
function keyIn(s){s=String(s||'').trim();var m=s.match(/[#&?]k=([A-Za-z0-9]{16,})/);return m?m[1]:(/^[A-Za-z0-9]{16,}$/.test(s)?s:'');}
/* 専用URL（…#k=鍵）から鍵を受け取る。# より後ろはサーバーに送られない。
   iPhone の Safari だけは、ホーム画面に追加したアイコンに鍵が引き継がれるよう、URL に残しておく */
function takeKey(){var k=keyIn(location.hash);
  if(k){if(k!==lget('k')){lset('boot',null);wipeThumbs();}lset('k',k);if(!(IOS&&!APPMODE))try{history.replaceState(history.state,'',location.pathname+location.search);}catch(e){}}
  KEY=k||lget('k')||'';}
function putBoot(){if(CARDS)lset('boot',JSON.stringify({cards:CARDS,folder:CARDF,ai:CARDAI}));}

var busy=0,tt;
/* サーバーとのやり取り。quiet：読み込み中の線もエラー表示も出さない */
function run(fn,args,ok,ng,quiet){
  if(!quiet){busy++;$('loading').classList.remove('hide');}
  var k=KEY,body=JSON.stringify({fn:fn,key:k,args:args||[]});
  var end=function(){if(!quiet&&--busy<=0)$('loading').classList.add('hide');};
  var fail=function(m){end();if(k!==KEY)return;
    if(/アクセスキー/.test(m)){forget();login('この専用URLでは開けませんでした。新しい専用URLを使ってください。');return;}
    if(!quiet)toast(m,true);if(ng)ng(new Error(m));};
  /* keepalive：保存を押してすぐ閉じても届くように（送れる大きさに限りがあるので、小さいときだけ） */
  fetch(API,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:body,keepalive:(fn==='save'||fn==='cancel')&&body.length<60000})
    .then(function(r){if(!r.ok)throw new Error('HTTP '+r.status);return r.json();})
    .then(function(v){if(v&&v.err!==undefined){fail(v.err);return;}end();if(k===KEY&&ok)ok(v?v.ok:undefined);},
      function(){fail('通信できませんでした。電波のよい所で、もう一度試してください。');});
}
function toast(m,err){var t=$('toast');t.innerHTML=ic(err?'alert':'check')+'<span class="tx">'+esc(m)+'</span><button type="button" class="tx-x" aria-label="閉じる">'+ic('x')+'</button>';t.className=err?'err':'';clearTimeout(tt);
  tt=setTimeout(function(){t.className='hide';},err?7000:Math.min(9000,Math.max(3000,m.length*90)));}

/* ---- 重ねて出す画面（シート・確認・メニュー） ---- */
function closeM(){$('modal').innerHTML='';}
function closeD(){$('dlg').innerHTML='';}
function ovOpen(){return !!($('modal').firstChild||$('dlg').firstChild);}
function openSheet(o,onClose){
  MCLOSE=onClose||closeM;
  $('modal').innerHTML='<div class="modal" id="m_bg"><div class="sheet'+(o.wide?' nsheet':'')+'" role="dialog" aria-modal="true"><div class="sh-h"><div class="sp"><h2>'+o.title+'</h2>'+
    (o.sub?'<div class="sub">'+o.sub+'</div>':'')+'</div><button type="button" class="ib plain" data-close aria-label="閉じる">'+ic('x')+'</button></div>'+
    '<div class="sh-b">'+o.body+'</div>'+(o.foot?'<div class="sh-f">'+o.foot+'</div>':'')+'</div></div>';}
function confirmDlg(o,fn){
  $('dlg').innerHTML='<div class="modal" id="d_bg" style="align-items:center"><div class="dlg" role="alertdialog" aria-modal="true"><h2>'+esc(o.title)+'</h2><p>'+esc(o.msg)+'</p>'+
    '<div class="acts"><button type="button" class="btn sub" id="d_no">やめる</button><button type="button" class="btn'+(o.danger?' danger':'')+'" id="d_ok">'+esc(o.ok)+'</button></div></div></div>';
  $('d_no').onclick=closeD;$('d_bg').onclick=function(e){if(e.target.id==='d_bg')closeD();};
  $('d_ok').onclick=function(){closeD();fn();};$('d_no').focus();}
$('modal').addEventListener('click',function(e){if(e.target.closest('[data-close]'))(MCLOSE||closeM)();});
document.addEventListener('keydown',function(e){if(e.key!=='Escape')return;
  if($('dlg').firstChild)closeD();else if($('modal').firstChild)(MCLOSE||closeM)();});
$('toast').onclick=function(){this.className='hide';};

/* 戻る（Android の戻るボタン・ブラウザの戻る）：開いている画面があれば閉じる。
   開いた画面の数だけ履歴を積む。×などで閉じた分の履歴は、戻るで何も変わらないときに自動でもう1つ戻る */
var HOVN=0,HSKIP=false;
function hPush(){try{history.pushState({ov:1},'');}catch(e){}}
try{if('scrollRestoration' in history)history.scrollRestoration='manual';}catch(e){}
['modal','dlg'].forEach(function(id){new MutationObserver(function(){document.body.classList.toggle('lock',ovOpen());
  var n=($('modal').firstChild?1:0)+($('dlg').firstChild?1:0);while(HOVN<n){hPush();HOVN++;}}).observe($(id),{childList:true});});
window.addEventListener('popstate',function(){var sk=HSKIP;HSKIP=false;
  var stale=HOVN>0&&!ovOpen();if(HOVN>0)HOVN--;
  if($('dlg').firstChild){closeD();return;}
  if($('modal').firstChild){(MCLOSE||closeM)();return;}
  if(stale||sk){HSKIP=true;history.back();setTimeout(function(){HSKIP=false;},300);}});
window.addEventListener('hashchange',function(){var k=keyIn(location.hash);if(k&&k!==KEY)location.reload();else if(k)takeKey();});

/* ---- ホーム画面から開いたとき：下に引っぱって読み直す・iPhone は左端から右へなぞって閉じる ---- */
(function(){if(!APPMODE)return;document.documentElement.classList.add('app');$('ptr').innerHTML=ic('refresh');$('eb').innerHTML=ic('chevL');
  var T=null,ptr=$('ptr'),eb=$('eb'),going=false;
  function setP(d){ptr.style.transition='none';ptr.style.opacity=Math.min(1,d/50);ptr.style.transform='translateY('+(d-70)+'px) rotate('+(d*3)+'deg)';}
  function hideP(){ptr.style.transition='transform .2s,opacity .2s';ptr.style.opacity=0;ptr.style.transform='translateY(-70px)';ptr.classList.remove('go');}
  function setE(dx){eb.style.transition='none';eb.style.opacity=Math.min(1,dx/60);eb.style.transform='translateX('+(Math.min(dx,90)-60)+'px)';eb.classList.toggle('ok',dx>=80);}
  function hideE(){eb.style.transition='transform .2s,opacity .2s';eb.style.opacity=0;eb.style.transform='translateX(-60px)';eb.classList.remove('ok');}
  document.addEventListener('touchstart',function(e){T=null;if(e.touches.length!==1||!ON)return;var t=e.touches[0];
    if(IOS&&t.clientX<24&&ovOpen())T={k:'e',x:t.clientX,y:t.clientY,d:0};
    else if(!going&&!ovOpen()&&window.scrollY<=0&&!(e.target.closest&&e.target.closest('input,textarea')))T={k:'p',x:t.clientX,y:t.clientY,d:0};},{passive:true});
  document.addEventListener('touchmove',function(e){if(!T)return;var t=e.touches[0],dx=t.clientX-T.x,dy=t.clientY-T.y;
    if(T.k==='e'){if(Math.abs(dy)>Math.abs(dx)+10&&T.d<20){T=null;hideE();return;}T.d=Math.max(0,dx);setE(T.d);}
    else{if(window.scrollY>0||dy<=0||(T.d<10&&Math.abs(dx)>Math.abs(dy))){T=null;hideP();return;}T.d=Math.min(90,dy*0.5);setP(T.d);}},{passive:true});
  document.addEventListener('touchend',function(){if(!T)return;var k=T.k,d=T.d;T=null;
    if(k==='e'){hideE();if(d>=80)history.back();return;}
    if(d<60){hideP();return;}
    going=true;ptr.classList.add('go');ptr.style.transition='transform .2s';ptr.style.transform='translateY(0)';ptr.style.opacity=1;
    var t0=Date.now();load(false,function(){setTimeout(function(){going=false;hideP();},Math.max(0,600-(Date.now()-t0)));});},{passive:true});
  document.addEventListener('touchcancel',function(){T=null;hideP();hideE();},{passive:true});
})();

/* ---- 小さい画像をこの端末に覚えておく（IndexedDB） ---- */
var TDB=null;
function tdb(cb){if(TDB!==null){cb(TDB);return;}
  try{var q=indexedDB.open('meishi_bako',1);q.onupgradeneeded=function(){q.result.createObjectStore('t');};
    q.onsuccess=function(){TDB=q.result;cb(TDB);};q.onerror=function(){TDB=false;cb(false);};}catch(e){TDB=false;cb(false);}}
function tget(ids,cb){tdb(function(db){if(!db||!ids.length){cb({});return;}var o={},n=ids.length;
  try{var st=db.transaction('t').objectStore('t');ids.forEach(function(id){var r=st.get(id);
    r.onsuccess=function(){if(r.result)o[id]=r.result;if(--n===0)cb(o);};r.onerror=function(){if(--n===0)cb(o);};});}catch(e){cb(o);}});}
function tput(m){tdb(function(db){if(!db)return;try{var st=db.transaction('t','readwrite').objectStore('t');Object.keys(m).forEach(function(k){if(m[k])st.put(m[k],k);});}catch(e){}});}
function tdel(id){tdb(function(db){if(!db)return;try{db.transaction('t','readwrite').objectStore('t').delete(id);}catch(e){}});}
function wipeThumbs(){tdb(function(db){if(!db)return;try{db.transaction('t','readwrite').objectStore('t').clear();}catch(e){}});}
var NTQ={};  /* 取りに行った（行っている）小さい画像。画像のない名刺を、検索の1文字ごとに取りに行かないため */
function paintThumbs(root){each(root.querySelectorAll('img[data-th]'),function(im){var s=THUMB[im.getAttribute('data-th')];if(s&&im.className!=='on'){im.src=s;im.className='on';}});}
function loadThumbs(root){
  var need=[];each(root.querySelectorAll('img[data-th]'),function(im){var id=im.getAttribute('data-th');if(!THUMB[id]&&!NTQ[id]&&need.indexOf(id)<0)need.push(id);});
  paintThumbs(root);if(!need.length)return;
  need.forEach(function(id){NTQ[id]=1;});
  tget(need,function(got){Object.keys(got).forEach(function(k){THUMB[k]=got[k];});paintThumbs(document);
    var rest=need.filter(function(id){return !THUMB[id];}),parts=[];
    for(var i=0;i<rest.length;i+=30)parts.push(rest.slice(i,i+30));
    /* 上から順に。一度にたくさん頼まない */
    (function next(){var ids=parts.shift();if(!ids)return;run('thumbs',[ids],function(m){
      Object.keys(m).forEach(function(k){if(m[k])THUMB[k]=m[k];});tput(m);paintThumbs(document);next();},
      function(){[ids].concat(parts).forEach(function(L){L.forEach(function(id){delete NTQ[id];});});},true);})();});}
function thumbImg(c){var s=THUMB[c.id];return '<img data-th="'+esc(c.id)+'" alt=""'+(s?' src="'+s+'" class="on"':'')+'>';}

/* ---- 起動・ログイン ---- */
function forget(){CARDS=null;CARDF='';NBY={};THUMB={};NFULL={};NTQ={};NV={q:'',view:'new'};KEY='';ON=false;camStop();NW=null;closeM();closeD();lset('k',null);lset('boot',null);wipeThumbs();}
function start(){
  ON=true;$('who').classList.remove('hide');$('who').innerHTML=ic('menu')+'<span>メニュー</span>';
  $('fab').classList.remove('hide');$('fab').innerHTML=ic('camera')+'名刺を追加';
  var b=null;try{b=JSON.parse(lget('boot')||'null');}catch(e){}
  if(b&&b.cards){CARDS=b.cards;CARDF=b.folder||'';CARDAI=!!b.ai;}
  frame();if(CARDS)draw();load(!!CARDS);
  var g='';try{g=new URLSearchParams(location.search).get('go')||'';if(g)history.replaceState(history.state,'',location.pathname+location.hash);}catch(e){}
  if(g==='add')openCardAdd();
}
/* 一覧を読む。前に読んだ内容があれば先に出しておき、変わっていたら出し直す */
function load(quiet,done){
  run('boot',[],function(r){var u=!same(CARDS,r.cards)||CARDF!==r.folder;CARDS=r.cards;CARDF=r.folder;CARDAI=r.ai;LOADT=Date.now();
    putBoot();if(u||!$('n_body').querySelector('#n_list,.nempty'))draw();if(done)done(true);},
    function(e){if(!CARDS&&$('n_body')){$('n_body').innerHTML=empty('alert','名刺を読み込めませんでした。<br>'+esc(e.message)+'<br><button type="button" class="btn sub" id="n_rl">'+ic('refresh','sm')+'もう一度読み込む</button>');
      $('n_rl').onclick=function(){$('n_body').innerHTML=SK;load();};}if(done)done(false);},!!quiet);}
/* ほかの端末で足した名刺も出るように、しばらくぶりに戻ってきたら読み直す */
document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible'&&ON&&!ovOpen()&&Date.now()-LOADT>180000)load(true);});
function login(msg){
  ON=false;$('who').classList.add('hide');$('fab').classList.add('hide');
  $('main').innerHTML='<div class="login"><img src="icon-192.png" alt=""><h1>'+esc(NAME)+'</h1>'+
    '<p>自分の<b>専用URL</b>を開くと使えます。この画面が出たときは、専用URLを下に貼り付けてください。</p>'+(msg?'<div class="msg">'+esc(msg)+'</div>':'')+
    '<label class="f">専用URL<input id="l_key" type="password" autocomplete="off" placeholder="https://…#k=…"></label>'+
    '<button type="button" class="btn wide" id="l_go" disabled>'+ic('login','sm')+'開く</button>'+
    '<div class="note">専用URLは、名刺アプリのスプレッドシートのメニュー「名刺アプリ」→「② 専用URLを表示」で見られます。</div></div>';
  var go=function(){var k=keyIn($('l_key').value);if(!k)return;lset('k',k);KEY=k;start();};
  $('l_key').oninput=function(){$('l_go').disabled=!keyIn(this.value);};
  $('l_key').onkeydown=function(e){if(e.key==='Enter')go();};
  $('l_go').onclick=go;
}
function openMenu(){
  $('dlg').innerHTML='<div class="modal" id="d_bg"><div class="menu" role="dialog" aria-label="メニュー"><div class="mt"><b>'+esc(NAME)+'</b>読み取り：'+(CARDAI?'AI（Claude）':'無料（Googleドライブ）')+'</div>'+
    (CARDF?'<a target="_blank" rel="noopener" href="'+esc(CARDF)+'">'+ic('folder')+'ドライブのフォルダを開く</a>':'')+
    '<button type="button" data-a="refresh">'+ic('refresh')+'最新の情報に更新</button>'+
    '<button type="button" data-a="home">'+ic('phone2')+'ホーム画面に追加する方法</button>'+
    '<button type="button" data-a="copy">'+ic('copy')+'専用URLをコピー（自分用）</button>'+
    '<button type="button" data-a="out">'+ic('logout')+'この端末から出る</button>'+
    '<button type="button" class="cx" data-a="x">閉じる</button></div></div>';
  $('d_bg').onclick=function(e){if(e.target.id==='d_bg'||e.target.closest('a')){closeD();return;}
    var b=e.target.closest('[data-a]');if(!b)return;var a=b.getAttribute('data-a');closeD();
    if(a==='refresh')load(false,function(ok){if(ok)toast('最新の情報にしました');});
    else if(a==='home')homeHelp();
    else if(a==='copy')confirmDlg({title:'専用URLをコピーしますか？',msg:'自分のほかの端末で開くためのURLです。このURLを知っている人は名刺を全部見られるので、ほかの人には送らないでください。',ok:'コピーする'},function(){
      var u=location.origin+location.pathname+'#k='+KEY,ng=function(){toast('コピーできませんでした。スプレッドシートのメニュー「専用URLを表示」から写してください。',true);};
      try{navigator.clipboard.writeText(u).then(function(){toast('専用URLをコピーしました');},ng);}catch(x){ng();}});
    else if(a==='out')confirmDlg({title:'この端末から出ますか？',msg:'この端末に覚えている鍵と名刺の一覧を消します。名刺のデータはそのまま残り、専用URLを開けばまた使えます。',ok:'出る'},function(){
      forget();try{history.replaceState(null,'',location.pathname);}catch(e){}login('');});};
}
function homeHelp(){
  var os=IOS?'ios':/Android/i.test(navigator.userAgent)?'and':'pc';
  var H={ios:['Safari で自分の専用URLを開きます。','画面の下（または上）の共有ボタン（四角から上向きの矢印）を押します。','「ホーム画面に追加」を選び、「追加」を押します。','ホーム画面にできたアイコンから開きます。専用URLを聞かれたら、1回だけ貼り付けてください。'],
    and:['Chrome で自分の専用URLを開きます。','右上の「⋮」を押します。','「ホーム画面に追加」（または「アプリをインストール」）を選びます。','ホーム画面にできたアイコンから開きます。'],
    pc:['Chrome か Edge で自分の専用URLを開きます。','アドレス欄の右にあるインストールのボタンを押すと、アプリとして開けます。','ブックマークに入れておくだけでも使えます。']};
  var put=function(v){$('mn_b').innerHTML='<ol class="mst">'+H[v].map(function(t){return '<li>'+t+'</li>';}).join('')+'</ol>';};
  openSheet({title:'ホーム画面に追加する方法',body:'<div class="mseg">'+segH('mn_os',[['ios','iPhone'],['and','Android'],['pc','パソコン']],os)+'</div><div id="mn_b"></div>',
    foot:'<span class="nsp"></span><button type="button" class="btn" data-close>閉じる</button>'});
  put(os);$('mn_os').onclick=function(e){var b=e.target.closest('[data-v]');if(!b)return;segOn('mn_os',b.getAttribute('data-v'));put(b.getAttribute('data-v'));};
}

/* ---- 一覧 ---- */
function frame(){
  $('main').innerHTML='<div class="ph"><div><h1>名刺</h1><div class="sub">もらった名刺を撮って、会社ごとに整理します</div></div>'+
    '<div class="nph"><a class="btn sub" id="n_dr" target="_blank" rel="noopener" style="display:none">'+ic('folder','sm')+'ドライブで開く</a>'+
    '<button type="button" class="btn" id="n_add">'+ic('camera','sm')+'名刺を追加</button></div></div><div id="n_body">'+SK+'</div>';
  $('n_add').onclick=function(){openCardAdd();};
  $('main').onclick=function(e){var t=e.target.closest('[data-card]');if(t){openCard(t.getAttribute('data-card'));return;}
    if(e.target.closest('#n_first'))openCardAdd();};
}
function draw(){
  var b=$('n_body');if(!b)return;
  if(CARDF){$('n_dr').href=CARDF;$('n_dr').style.display='';}
  var L=CARDS||[],mon=today().slice(0,7),co={},nm=0;
  L.forEach(function(c){NBY[c.id]=c;if(coKey(c.company))co[coKey(c.company)]=1;if((c.created||'').slice(0,7)===mon)nm++;});
  if(!L.length){
    b.innerHTML='<div class="nempty"><div class="nill"><i></i><i></i></div><b>まだ名刺がありません</b>'+
      '<p>もらった名刺の表と裏を撮ると、文字を読み取って一覧に入れ、Googleドライブの会社ごとのフォルダにしまいます。</p>'+
      '<button type="button" class="btn" id="n_first">'+ic('camera','sm')+'最初の名刺を追加</button>'+
      (touchDev()?'':'<small>名刺の画像をこの画面にドロップするか、スクリーンショットを Ctrl+V で貼り付けても始められます</small>')+'</div>';
    return;}
  /* 検索の途中で一覧が新しくなっても、入力中の欄はそのまま使う */
  if($('n_q')){$('n_c1').textContent=L.length;$('n_c2').textContent=Object.keys(co).length;$('n_c3').textContent=nm;drawList();return;}
  b.innerHTML='<div class="nsum"><div><span>名刺</span><b id="n_c1">'+L.length+'</b><i>枚</i></div><div><span>会社</span><b id="n_c2">'+Object.keys(co).length+'</b><i>社</i></div>'+
    '<div><span>今月に登録</span><b id="n_c3">'+nm+'</b><i>枚</i></div></div>'+
    '<div class="ntool"><label class="nsrch">'+ic('search','sm')+'<input id="n_q" type="search" placeholder="名前・会社・電話・メールで探す" aria-label="名刺を探す" value="'+esc(NV.q)+'" autocomplete="off"></label>'+
    segH('n_view',[['new','新しい順'],['co','会社ごと'],['kana','名前順']],NV.view)+'</div><div id="n_list"></div>'+
    (touchDev()?'':'<div class="ndh">'+ic('image','sm')+'名刺の画像をこの画面にドロップするか、スクリーンショットを Ctrl+V で貼り付けても追加できます</div>');
  $('n_q').oninput=function(){NV.q=this.value;drawList();};
  $('n_view').onclick=function(e){var x=e.target.closest('[data-v]');if(!x)return;NV.view=x.getAttribute('data-v');segOn('n_view',NV.view);drawList();};
  drawList();
}
/* 空白で区切ると、全部に当てはまるものだけになる */
function cardHit(c,qs){if(!qs.length)return true;
  var t=nfk([c.name,c.kana,c.company,c.dept,c.title,c.tel,c.mobile,c.fax,c.email,c.addr,c.url,c.memo].join('|'));return qs.every(function(q){return t.indexOf(q)>=0;});}
function cardTile(c){
  return '<button type="button" class="nc" data-card="'+esc(c.id)+'"><div class="nimg">'+thumbImg(c)+(c.back?'<span class="nbk">裏あり</span>':'')+'</div>'+
    '<div class="nci"><div class="nn"><b>'+esc(c.name||'名前なし')+'</b>'+(c.kana?'<small>'+esc(c.kana)+'</small>':'')+'</div>'+
    (c.title||c.dept?'<div class="nt">'+esc([c.title,c.dept].filter(Boolean).join('・'))+'</div>':'')+
    (c.company?'<div class="nco">'+esc(c.company)+'</div>':'')+(c.date?'<div class="nf nd">'+dj(c.date)+'</div>':'')+'</div></button>';}
function cardRowH(c){
  return '<button type="button" class="nr" data-card="'+esc(c.id)+'"><div class="nimg sm">'+thumbImg(c)+'</div>'+
    '<div class="nci"><div class="nn"><b>'+esc(c.name||'名前なし')+'</b>'+(c.title?'<span class="nt">'+esc(c.title)+'</span>':'')+'</div>'+
    '<div class="ns">'+esc([c.dept,c.tel||c.mobile,c.email].filter(Boolean).join('・'))+'</div></div><span class="nd">'+dj(c.date)+'</span>'+ic('chevR','sm')+'</button>';}
function drawList(){
  var el=$('n_list');if(!el)return;var qs=NV.q.split(/[\s　]+/).map(nfk).filter(Boolean);
  var L=(CARDS||[]).filter(function(c){return cardHit(c,qs);});
  if(!L.length){el.innerHTML=empty('search','「'+esc(NV.q.trim())+'」に合う名刺はありません');return;}
  if(NV.view==='co'){
    var G={},order=[];L.forEach(function(c){var k=coKey(c.company);if(!G[k]){G[k]=[];order.push(k);}G[k].push(c);});
    order=order.filter(Boolean).concat(G['']?['']:[]);  /* 会社名のないものは最後。ほかは新しい順のまま */
    el.innerHTML=order.map(function(k){var g=G[k],p={};g.forEach(function(c){p[nfk(c.name)||c.id]=1;});
      return '<section class="ngp"><div class="ngh"><b>'+(k?esc(g[0].company):'会社名のない名刺')+'</b><span class="ngn">'+Object.keys(p).length+'人・'+g.length+'枚</span></div>'+g.map(cardRowH).join('')+'</section>';}).join('');
  }else{
    if(NV.view==='kana')L=L.slice().sort(function(a,b){return (a.kana||a.name||'￿').localeCompare(b.kana||b.name||'￿','ja');});
    el.innerHTML='<div class="ngrid">'+L.map(cardTile).join('')+'</div>';
  }
  loadThumbs(el);
}

/* ---- 1枚を見る ---- */
function fullImg(id,side,cb,ng){var k=id+side;if(NFULL[k]){cb(NFULL[k]);return;}
  run('img',[id,side],function(r){NFULL[k]=r.src;cb(r.src);},ng||null,true);}
function openCard(id){
  var c=NBY[id];if(!c)return;var side='f';
  var row=function(i,h){return h?'<div>'+ic(i)+'<span>'+h+'</span></div>':'';};
  var a=function(h,t){return '<a href="'+esc(h)+'"'+(/^https?:/i.test(h)?' target="_blank" rel="noopener"':'')+'>'+esc(t)+'</a>';};
  var mates=coKey(c.company)?(CARDS||[]).filter(function(x){return x.id!==c.id&&coKey(x.company)===coKey(c.company);}):[];
  openSheet({title:esc(c.name||'名前なし')+(c.kana?'<small class="nkana">'+esc(c.kana)+'</small>':''),sub:esc([c.title,c.dept].filter(Boolean).join('・')),
    body:'<div class="nview"><button type="button" class="nbig" id="n_big" aria-label="大きく見る"><img id="n_bimg" data-id="'+esc(c.id)+'" alt=""'+(THUMB[c.id]?' src="'+THUMB[c.id]+'"':'')+'>'+
      '<span class="nzh">'+ic('search','sm')+'押すと大きく</span></button>'+(c.back?'<div class="nsd">'+segH('n_side',[['f','表'],['b','裏']],'f')+'</div>':'')+'</div>'+
      '<div class="info ninfo">'+row('building',c.company?esc(c.company):'')+
      row('phone',c.tel?a(telUrl(c.tel),c.tel)+'<small>電話</small>':'')+row('phone2',c.mobile?a(telUrl(c.mobile),c.mobile)+'<small>携帯</small>':'')+
      row('printer',c.fax?esc(c.fax)+'<small>FAX</small>':'')+row('mail',c.email?a('mailto:'+c.email,c.email):'')+
      row('globe',c.url?a(/^https?:/i.test(c.url)?c.url:'https://'+c.url,c.url):'')+
      row('pin',c.addr?(c.zip?'〒'+esc(c.zip)+' ':'')+a(mapUrl(c.addr),c.addr):(c.zip?'〒'+esc(c.zip):''))+
      row('calendar',c.date?'名刺をもらった日 '+dj(c.date):'')+'</div>'+
      (c.memo?'<div class="callout"><b>メモ</b>'+esc(c.memo)+'</div>':'')+
      (mates.length?'<div class="nsame"><h3>同じ会社の名刺</h3><div>'+mates.slice(0,20).map(cardRowH).join('')+'</div></div>':'')+
      '<div class="nmeta">'+esc([c.created?c.created+' に登録':'',c.engine?'読み取り：'+c.engine:''].filter(Boolean).join('・'))+'</div>',
    foot:'<button type="button" class="btn ghost" id="n_del" style="color:var(--red)">'+ic('trash','sm')+'削除</button><span class="nsp"></span>'+
      (/^https:\/\//.test(c.front)?'<a class="btn sub" target="_blank" rel="noopener" href="'+esc(c.front)+'">'+ic('folder','sm')+'ドライブ</a>':'')+
      '<button type="button" class="btn" id="n_edit">'+ic('edit','sm')+'直す</button>'});
  loadThumbs($('modal'));
  var mine=function(){var e=$('n_bimg');return e&&e.getAttribute('data-id')===c.id?e:null;};
  var put=function(s){fullImg(c.id,s,function(src){var e=mine();if(side===s&&e){e.src=src;e.className='on';}},
    function(){if(side!==s||!mine())return;if(s==='f'&&THUMB[c.id])$('n_bimg').className='on';else toast('画像を読み込めませんでした。少しおいて、もう一度開いてください。',true);});};
  put('f');
  if($('n_side'))$('n_side').onclick=function(e){var x=e.target.closest('[data-v]');if(!x)return;side=x.getAttribute('data-v');segOn('n_side',side);
    $('n_bimg').className='';if(side==='f'&&THUMB[c.id])$('n_bimg').src=THUMB[c.id];else $('n_bimg').removeAttribute('src');put(side);};
  $('n_big').onclick=function(){var s=$('n_bimg').getAttribute('src');if(!s)return;
    $('dlg').innerHTML='<div class="modal nzoom" id="d_bg"><img src="'+s+'" alt="名刺の'+(side==='f'?'表':'裏')+'"><button type="button" class="ib" aria-label="閉じる">'+ic('x')+'</button></div>';
    $('d_bg').onclick=closeD;};
  each($('modal').querySelectorAll('.nsame [data-card]'),function(b){b.onclick=function(){openCard(b.getAttribute('data-card'));};});
  $('n_edit').onclick=function(){cardForm({card:c});};
  $('n_del').onclick=function(){
    confirmDlg({title:'名刺を削除しますか？',msg:(c.name?c.name+'さん':'この人')+'の名刺を削除します。ドライブの画像はゴミ箱に移ります（30日のうちなら戻せます）。一覧に書いた内容は戻せません。',ok:'削除する',danger:true},function(){
      $('n_del').disabled=$('n_edit').disabled=true;
      run('del',[c.id],function(){toast('名刺を削除しました');CARDS=(CARDS||[]).filter(function(x){return x.id!==c.id;});delete NBY[c.id];
        delete THUMB[c.id];tdel(c.id);putBoot();if(mine())closeM();draw();},function(){if(mine())$('n_del').disabled=$('n_edit').disabled=false;});});};
}

/* ---- 追加：撮る・選ぶ ---- */
function openCardAdd(file){
  if(NW){if($('n_w'))return;camStop();NW=null;}
  NW={side:'f',step:'cap',f:null,b:null,tmp:null,res:null,vert:false,thumb:''};
  openSheet({title:'名刺を追加',sub:'<span id="n_stp"></span>',body:'<div id="n_w"></div>',foot:'<div class="nwf" id="n_wf"></div>',wide:true},cardAddClose);
  if(file)cardFile(file);else nextCapture();
}
function cardAddClose(){camStop();var w=NW;NW=null;closeM();if(w&&w.tmp&&!w.saved&&!w.saving)run('cancel',[w.tmp],null,null,true);}
function nextCapture(){if(touchDev()&&camOk())camStart();else capPick();}
function stepUI(){var e=$('n_stp');if(!e||!NW)return;
  var st=NW.step==='read'||NW.step==='form'||NW.step==='done'?3:(NW.side==='b'?2:1);
  var nob=st===3&&!NW.b;
  e.innerHTML='<span class="nstps">'+['表',nob?'裏なし':'裏','読み取り・確認'].map(function(t,i){var n=i+1,sk=n===2&&nob,dn=n<st||NW.step==='done';
    return '<i class="'+(sk?'':dn?'dn':n===st?'on':'')+'">'+(sk?'<em>－</em>':dn?ic('check','sm'):'<em>'+n+'</em>')+t+'</i>';}).join('')+'</span>';}
function capFoot(){var b=NW.side==='b';
  $('n_wf').innerHTML=(b?'<button type="button" class="btn sub" id="n_bk">'+ic('chevL','sm')+'表を撮り直す</button>':'<button type="button" class="btn sub" data-close>やめる</button>')+
    '<span class="nsp"></span>'+(b?'<button type="button" class="btn" id="n_skip">裏はない（次へ）</button>':'');
  if(b){$('n_bk').onclick=function(){NW.side='f';NW.f=null;NW.thumb='';nextCapture();};$('n_skip').onclick=function(){NW.b=null;cardRead();};}}
function fileIn(){var i=$('n_file');i.onchange=function(){var f=this.files&&this.files[0];this.value='';if(f)cardFile(f);};i.click();}
var FIN='<input type="file" id="n_file" accept="image/*" hidden>';
function capPick(){
  camStop();NW.step='cap';stepUI();var s=NW.side==='f'?'表':'裏',t=touchDev();
  $('n_w').innerHTML='<div class="nstage pick'+(t?'':' drop')+'" id="n_stage"><div class="npick"><div class="npi">'+ic('idcard','lg')+'</div>'+
    '<b>名刺の'+s+'を'+(t?'撮ってください':'取り込みます')+'</b>'+
    (t?'':'<small>画像をここにドロップするか、スクリーンショットを Ctrl+V で貼り付けてください</small>')+
    '<div class="npb">'+(camOk()?'<button type="button" class="btn'+(t?'':' sub')+'" id="n_cam">'+ic('camera','sm')+'カメラで撮る</button>':'')+
    '<button type="button" class="btn'+(t?' sub':'')+'" id="n_pick">'+ic('image','sm')+'画像を選ぶ</button></div></div></div>'+FIN;
  capFoot();
  if($('n_cam'))$('n_cam').onclick=camStart;
  $('n_pick').onclick=fileIn;
}
var NCAMN=0;  /* カメラを開くたびに増やす。古い呼び出しの返事は使わずに止める */
function camStop(){NCAMN++;if(NCAM){NCAM.getTracks().forEach(function(t){t.stop();});NCAM=null;}window.removeEventListener('resize',sizeGuide);}
function sizeGuide(){var st=$('n_stage'),g=$('n_guide');if(!st||!g||!NW)return;var r=st.getBoundingClientRect(),k=NW.vert?55/91:91/55;
  var w=Math.min(r.width*0.86,r.height*(NW.vert?0.6:0.74)*k),h=w/k;g.style.width=Math.round(w)+'px';g.style.height=Math.round(h)+'px';}
function camStart(){
  if(!NW)return;camStop();var my=NCAMN;NW.step='cap';stepUI();var s=NW.side==='f'?'表':'裏';
  $('n_w').innerHTML='<div class="nstage cam" id="n_stage"><video id="n_vid" playsinline muted autoplay></video>'+
    '<div class="nguide" id="n_guide"><i></i><i></i><i></i><i></i></div><div class="nhint">名刺の'+s+'を枠に合わせる</div>'+
    '<button type="button" class="ncb ntorch" id="n_torch" aria-label="ライト" hidden>'+ic('zap')+'</button>'+
    '<div class="ncamb"><button type="button" class="ncb" id="n_pick">'+ic('image')+'<small>画像</small></button>'+
    '<button type="button" class="nshut" id="n_shut" aria-label="撮る"><i></i></button>'+
    '<button type="button" class="ncb" id="n_rot">'+ic('rotate')+'<small>縦・横</small></button></div></div>'+FIN;
  capFoot();sizeGuide();window.addEventListener('resize',sizeGuide);
  $('n_pick').onclick=fileIn;
  $('n_rot').onclick=function(){NW.vert=!NW.vert;sizeGuide();};
  $('n_shut').onclick=camShot;
  $('n_torch').onclick=function(){var b=this,tr=NCAM&&NCAM.getVideoTracks()[0];if(!tr)return;var on=!b.classList.contains('on');
    tr.applyConstraints({advanced:[{torch:on}]}).then(function(){b.classList.toggle('on',on);},function(){});};
  navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:'environment'},width:{ideal:1920},height:{ideal:1080}},audio:false}).then(function(st){
    if(my!==NCAMN||!NW||!$('n_vid')||NW.step!=='cap'){st.getTracks().forEach(function(t){t.stop();});return;}
    NCAM=st;var v=$('n_vid');v.srcObject=st;var p=v.play();if(p&&p.catch)p.catch(function(){});
    var tr=st.getVideoTracks()[0],cap=tr&&tr.getCapabilities?tr.getCapabilities():{};if(cap&&cap.torch)$('n_torch').hidden=false;
  },function(){if(my!==NCAMN||!NW||NW.step!=='cap')return;toast('カメラを使えませんでした。画像を選んでください。',true);capPick();});
}
/* ほかのアプリに移ってカメラが止まったとき、戻ってきたら開き直す */
document.addEventListener('visibilitychange',function(){if(document.visibilityState!=='visible'||!NW||NW.step!=='cap'||!$('n_vid')||!NCAM)return;
  var tr=NCAM.getVideoTracks()[0];if(!tr||tr.readyState==='ended')camStart();else{var p=$('n_vid').play();if(p&&p.catch)p.catch(function(){});}});
function camShot(){
  var v=$('n_vid'),g=$('n_guide'),st=$('n_stage');if(!v||!v.videoWidth||!g)return;
  var vw=v.videoWidth,vh=v.videoHeight,sr=st.getBoundingClientRect(),gr=g.getBoundingClientRect();
  var sc=Math.max(sr.width/vw,sr.height/vh),ox=(sr.width-vw*sc)/2,oy=(sr.height-vh*sc)/2,m=gr.width*0.05;
  var x=Math.max(0,(gr.left-sr.left-ox-m)/sc),y=Math.max(0,(gr.top-sr.top-oy-m)/sc);
  var w=Math.min(vw-x,(gr.width+2*m)/sc),h=Math.min(vh-y,(gr.height+2*m)/sc);
  var c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d').drawImage(v,x,y,w,h,0,0,c.width,c.height);
  $('n_shut').disabled=true;var w0=NW;
  st.classList.add('flash');setTimeout(function(){if(NW!==w0||!$('n_w'))return;camStop();capEdit(c,true);},140);
}
function cardFile(file){
  if(!file)return;
  if(file.type&&!/^image\//.test(file.type)){toast('画像のファイルを選んでください',true);return;}
  if(!NW){openCardAdd(file);return;}
  if(NW.step!=='cap'&&NW.step!=='edit')return;
  var w0=NW,u=URL.createObjectURL(file),im=new Image();
  var ng=function(){URL.revokeObjectURL(u);toast('この画像は読み込めませんでした。JPEG か PNG の画像を選んでください。',true);if(NW===w0&&$('n_w')&&!$('n_w').firstChild)capPick();};
  im.onload=function(){URL.revokeObjectURL(u);if(NW!==w0||!$('n_w'))return;if(!im.naturalWidth){ng();return;}
    var s=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));c.getContext('2d').drawImage(im,0,0,c.width,c.height);
    camStop();capEdit(c,false);};
  im.onerror=ng;im.src=u;
}
/* 四すみを動かして、名刺の部分だけを切り取る */
function capEdit(c,cam){
  NW.src=c;NW.crop={x:0,y:0,w:1,h:1};NW.step='edit';stepUI();
  $('n_w').innerHTML='<div class="nstage edit" id="n_stage"><div class="ncrop" id="n_cw"><div class="ncvw"><canvas id="n_cv"></canvas><div class="nmask" id="n_mask"></div></div>'+
    '<div class="nbox" id="n_box"><i data-h="nw"></i><i data-h="ne"></i><i data-h="sw"></i><i data-h="se"></i></div></div></div>'+
    '<div class="ntools"><button type="button" class="btn sub sm" id="n_rt">'+ic('rotate','sm')+'90度まわす</button>'+
    '<button type="button" class="btn sub sm" id="n_cr">'+ic('crop','sm')+'切り取りを戻す</button>'+
    '<span class="s">'+(cam?'ずれていたら四すみを動かしてください':'四すみを動かして、名刺の部分だけにしてください')+'</span></div>'+FIN;
  $('n_wf').innerHTML='<button type="button" class="btn sub" id="n_re">'+ic('camera','sm')+(cam?'撮り直す':'選び直す')+'</button><span class="nsp"></span>'+
    '<button type="button" class="btn" id="n_ok">'+(NW.side==='f'?'次へ（裏を撮る）':'次へ（読み取る）')+ic('chevR','sm')+'</button>';
  drawEdit();
  $('n_rt').onclick=function(){var s=NW.src,r=document.createElement('canvas');r.width=s.height;r.height=s.width;var g=r.getContext('2d');
    g.translate(r.width,0);g.rotate(Math.PI/2);g.drawImage(s,0,0);NW.src=r;NW.crop={x:0,y:0,w:1,h:1};drawEdit();};
  $('n_cr').onclick=function(){NW.crop={x:0,y:0,w:1,h:1};boxPos();};
  $('n_re').onclick=function(){if(cam&&camOk())camStart();else{capPick();fileIn();}};
  $('n_ok').onclick=capDone;
  var cw=$('n_cw'),drag=null;
  cw.onpointerdown=function(e){var h=e.target.getAttribute&&e.target.getAttribute('data-h');if(!h&&!e.target.closest('#n_box'))return;
    e.preventDefault();var r=$('n_cv').getBoundingClientRect();drag={h:h||'mv',x:e.clientX,y:e.clientY,r:r,c:{x:NW.crop.x,y:NW.crop.y,w:NW.crop.w,h:NW.crop.h}};
    try{cw.setPointerCapture(e.pointerId);}catch(er){}};
  cw.onpointermove=function(e){if(!drag||!NW)return;var dx=(e.clientX-drag.x)/drag.r.width,dy=(e.clientY-drag.y)/drag.r.height,o=drag.c,k={x:o.x,y:o.y,w:o.w,h:o.h},mn=0.12;
    if(drag.h==='mv'){k.x=Math.min(1-o.w,Math.max(0,o.x+dx));k.y=Math.min(1-o.h,Math.max(0,o.y+dy));}
    else{if(drag.h.indexOf('w')>=0){var nx=Math.min(o.x+o.w-mn,Math.max(0,o.x+dx));k.w=o.w+(o.x-nx);k.x=nx;}
      if(drag.h.indexOf('e')>=0)k.w=Math.min(1-o.x,Math.max(mn,o.w+dx));
      if(drag.h.indexOf('n')>=0){var ny=Math.min(o.y+o.h-mn,Math.max(0,o.y+dy));k.h=o.h+(o.y-ny);k.y=ny;}
      if(drag.h.indexOf('s')>=0)k.h=Math.min(1-o.y,Math.max(mn,o.h+dy));}
    NW.crop=k;boxPos();};
  cw.onpointerup=cw.onpointercancel=function(){drag=null;};
}
function drawEdit(){var cv=$('n_cv'),s=NW.src;cv.width=s.width;cv.height=s.height;cv.getContext('2d').drawImage(s,0,0);fitEdit();boxPos();}
function fitEdit(){var cv=$('n_cv'),st=$('n_stage');if(!cv||!st)return;var aw=st.clientWidth-60,ah=st.clientHeight-60,k=Math.min(1,aw/cv.width,ah/cv.height);
  cv.style.width=Math.max(40,Math.floor(cv.width*k))+'px';cv.style.height=Math.max(40,Math.floor(cv.height*k))+'px';}
window.addEventListener('resize',function(){if(NW&&NW.step==='edit')fitEdit();});
/* 枠（暗くする部分）は画像の上で％、四すみの丸は外側に14pxの余白をとった枠の中で計算 */
function boxPos(){var b=$('n_box'),mk=$('n_mask'),k=NW.crop;if(!b)return;
  var p=function(v){return 'calc(14px + (100% - 28px) * '+v.toFixed(4)+')';},q=function(v){return 'calc((100% - 28px) * '+v.toFixed(4)+')';};
  b.style.left=p(k.x);b.style.top=p(k.y);b.style.width=q(k.w);b.style.height=q(k.h);
  mk.style.left=(k.x*100)+'%';mk.style.top=(k.y*100)+'%';mk.style.width=(k.w*100)+'%';mk.style.height=(k.h*100)+'%';}
function thumbOf(c){var q=[[520,0.74],[440,0.66],[360,0.6],[300,0.5]];
  for(var i=0;i<q.length;i++){var s=Math.min(1,q[i][0]/Math.max(c.width,c.height)),t=document.createElement('canvas');t.width=Math.max(1,Math.round(c.width*s));t.height=Math.max(1,Math.round(c.height*s));
    var g=t.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,t.width,t.height);g.drawImage(c,0,0,t.width,t.height);var u=t.toDataURL('image/jpeg',q[i][1]);if(u.length<48000)return u;}
  return '';}
function capDone(){
  var c=NW.src,k=NW.crop,x=Math.round(k.x*c.width),y=Math.round(k.y*c.height),w=Math.max(1,Math.round(k.w*c.width)),h=Math.max(1,Math.round(k.h*c.height));
  var s=Math.min(1,1600/Math.max(w,h)),o=document.createElement('canvas');o.width=Math.max(1,Math.round(w*s));o.height=Math.max(1,Math.round(h*s));
  var g=o.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);g.drawImage(c,x,y,w,h,0,0,o.width,o.height);
  var url=o.toDataURL('image/jpeg',0.86);NW.src=null;
  if(NW.side==='f'){NW.f=url;NW.thumb=thumbOf(o);NW.side='b';NW.b=null;nextCapture();}
  else{NW.b=url;cardRead();}
}

/* ---- 読み取り ---- */
function cardRead(){
  camStop();NW.step='read';stepUI();
  $('n_w').innerHTML='<div class="nread"><div class="nrimg"><span><img src="'+NW.f+'" alt=""><i class="nscan"></i></span>'+(NW.b?'<span><img src="'+NW.b+'" alt=""><i class="nscan"></i></span>':'')+'</div>'+
    '<b>文字を読み取っています…</b><small>'+(CARDAI?'AIで、':'')+'会社名・氏名・電話などを読み取って入れます（10秒ほど）</small></div>';
  $('n_wf').innerHTML='<button type="button" class="btn sub" data-close>やめる</button>';
  var w=NW;
  run('read',[{f:NW.f,b:NW.b||''}],function(r){
    if(NW!==w){run('cancel',[r.tmp],null,null,true);return;}
    NW.tmp=r.tmp;NW.res=r;cardForm({f:r.f,engine:r.engine,note:r.note});
  },function(e){if(NW!==w)return;
    $('n_w').innerHTML='<div class="nread err"><div class="npi">'+ic('alert','lg')+'</div><b>読み取りができませんでした</b><small>'+esc(e.message)+'</small>'+
      '<div class="npb"><button type="button" class="btn" id="n_rr">'+ic('refresh','sm')+'もう一度読み取る</button><button type="button" class="btn sub" id="n_hand">'+ic('edit','sm')+'手で入力する</button></div></div>';
    $('n_rr').onclick=cardRead;$('n_hand').onclick=function(){cardForm({f:{},engine:'',note:''});};},true);
}

/* ---- 確かめて保存（新しく・直す） ---- */
function cardForm(o){
  var c=o.card||null,edit=!!c,f=edit?c:(o.f||{});
  if(!edit){NW.step='form';stepUI();NW.tok='c'+Date.now().toString(36)+Math.random().toString(36).slice(2,10);}
  var fld=function(k,label,phd,type,cls,ex){return '<label class="f'+(cls?' '+cls:'')+'">'+label+'<input id="nf_'+k+'"'+(type?' type="'+type+'"':'')+' value="'+esc(f[k]||'')+'"'+
    (phd?' placeholder="'+esc(phd)+'"':'')+(ex||'')+' autocomplete="off"></label>';};
  var im=function(s){return s?'<img src="'+s+'" alt="">':'';};
  var imgs=edit?im(NFULL[c.id+'f']||THUMB[c.id])+im(NFULL[c.id+'b']):im(NW.f)+im(NW.b);
  var ban=edit?'':(o.engine==='ai'?'<div class="nban">'+ic('check','sm')+'<span>AIで読み取りました。念のため、名刺と見比べてください。</span></div>'
    :o.engine==='free'&&!/手で入力/.test(o.note||'')?'<div class="nban">'+ic('info','sm')+'<span>文字を読み取って入れました。違うところは直してください。</span></div>':'')+
    (o.note?'<div class="callout" style="margin:0 0 12px">'+esc(o.note)+'</div>':'');
  /* 会社名の欄には、今ある会社名を候補に出す（同じ会社が2つのフォルダに分かれないように） */
  var seen={},cos=(CARDS||[]).filter(function(x){var k=coKey(x.company);if(!k||seen[k])return false;seen[k]=1;return true;}).map(function(x){return '<option value="'+esc(x.company)+'">';}).join('');
  var html='<div class="nform"><div class="nfimg">'+imgs+'</div><div class="nflds">'+ban+
    '<div class="nsec">名前と所属</div><div class="row">'+fld('name','氏名','例：山田 花子')+fld('kana','ふりがな','例：やまだ はなこ')+'</div>'+
    '<div class="row">'+fld('company','会社名','例：株式会社サンプル','','w',' list="nf_cos"')+'</div><datalist id="nf_cos">'+cos+'</datalist>'+
    '<div class="row">'+fld('dept','部署','例：営業部')+fld('title','役職','例：部長')+'</div>'+
    '<div class="nsec">連絡先</div><div class="row">'+fld('tel','電話','','tel')+fld('mobile','携帯','','tel')+'</div>'+
    '<div class="row">'+fld('fax','FAX','','tel')+fld('email','メール','','email','w')+'</div>'+
    '<div class="row">'+fld('zip','郵便番号','000-0000','','z')+fld('addr','住所','','','w')+'</div>'+
    '<div class="row">'+fld('url','ホームページ','','url','w')+'</div>'+
    '<div class="nsec">そのほか</div><div class="row"><label class="f">名刺をもらった日<input type="date" id="nf_date" value="'+esc(edit?c.date:today())+'"></label></div>'+
    '<label class="f" style="margin-top:10px">メモ（任意）<textarea id="nf_memo" placeholder="例：展示会で会った。見積もりの相談">'+esc(edit?c.memo:'')+'</textarea></label></div></div>';
  if(edit){
    openSheet({title:'名刺を直す',sub:esc(c.name||''),body:html,wide:true,foot:'<button type="button" class="btn sub" data-close>戻る</button><span class="nsp"></span><button type="button" class="btn" id="n_save">'+ic('check','sm')+'保存</button>'},function(){openCard(c.id);});
  }else{
    $('n_w').innerHTML=html;$('modal').querySelector('.sh-b').scrollTop=0;
    $('n_wf').innerHTML='<button type="button" class="btn sub" id="n_again">'+ic('camera','sm')+'撮り直す</button><span class="nsp"></span><button type="button" class="btn" id="n_save">'+ic('check','sm')+'保存する</button>';
    $('n_again').onclick=function(){var t=NW.tmp;NW.tmp=null;NW.res=null;if(t)run('cancel',[t],null,null,true);NW.side='f';NW.f=null;NW.b=null;NW.thumb='';nextCapture();};
  }
  $('n_save').onclick=function(){
    var b=this,g=function(k){var e=$('nf_'+k);return e?e.value.trim():'';},F={};
    ['name','kana','company','dept','title','tel','mobile','fax','email','zip','addr','url'].forEach(function(k){F[k]=g(k);});
    if(!F.name&&!F.company){toast('氏名か会社名を入れてください',true);$('nf_name').focus();return;}
    var d={f:F,date:g('date'),memo:g('memo')},w=edit?null:NW;
    if(edit)d.id=c.id;else{d.tmp=w.tmp;d.engine=w.res?w.res.engine:'';d.thumb=w.thumb;d.tok=w.tok;if(!w.tmp)d.img={f:w.f,b:w.b||''};w.saving=true;}
    b.disabled=true;b.innerHTML=ic('refresh','sm')+'保存しています…';if($('n_again'))$('n_again').disabled=true;
    run('save',[d],function(r){var card=r.card;NBY[card.id]=card;
      if(w&&w.thumb){THUMB[card.id]=w.thumb;var m={};m[card.id]=w.thumb;tput(m);}
      if(!CARDS)CARDS=[];
      var i=-1;CARDS.forEach(function(x,j){if(x.id===card.id)i=j;});if(i>=0)CARDS[i]=card;else CARDS.unshift(card);
      putBoot();draw();
      if(edit){toast('名刺を保存しました');if($('n_save')===b)openCard(card.id);}
      else{w.saving=false;w.saved=true;if(NW===w&&$('n_w'))cardDone(card,r.path);else toast('名刺を保存しました');}
    },function(){
      if(w){w.saving=false;if(NW!==w){if(w.tmp)run('cancel',[w.tmp],null,null,true);return;}}
      if($('n_again'))$('n_again').disabled=false;b.disabled=false;b.innerHTML=ic('check','sm')+(edit?'保存':'保存する');});};
}
function cardDone(c,path){
  NW.step='done';stepUI();
  $('n_w').innerHTML='<div class="ndone"><div class="nok">'+ic('check','lg')+'</div><b>保存しました</b>'+
    '<div class="ndc">'+(THUMB[c.id]?'<img src="'+THUMB[c.id]+'" alt="">':'')+'<div><b>'+esc(c.name||'名前なし')+'</b><small>'+esc([c.title,c.company].filter(Boolean).join('・'))+'</small></div></div>'+
    '<div class="npath">'+ic('folder','sm')+'<span>'+esc(path)+'</span></div></div>';
  $('n_wf').innerHTML='<button type="button" class="btn sub" data-close>閉じる</button><span class="nsp"></span><button type="button" class="btn" id="n_more">'+ic('camera','sm')+'続けてもう1枚</button>';
  $('n_more').onclick=function(){var v=NW.vert;NW={side:'f',step:'cap',f:null,b:null,tmp:null,res:null,vert:v,thumb:''};nextCapture();};
}

/* ---- 画面に画像をドロップ・貼り付け（パソコン） ---- */
function dropOk(){return ON&&(NW?(NW.step==='cap'||NW.step==='edit'):!ovOpen());}
document.addEventListener('paste',function(e){if(!dropOk())return;var it=e.clipboardData&&e.clipboardData.items,f=null;
  /* 文字の入る欄に文字を貼るときは、ふつうの貼り付けにする */
  if(e.target&&/^(INPUT|TEXTAREA)$/.test(e.target.tagName)&&Array.prototype.indexOf.call((e.clipboardData&&e.clipboardData.types)||[],'text/plain')>=0)return;
  if(it)for(var i=0;i<it.length;i++)if(it[i].type&&it[i].type.indexOf('image/')===0){f=it[i].getAsFile();break;}
  if(!f)return;e.preventDefault();cardFile(f);});
function hasFiles(e){return !!e.dataTransfer&&Array.prototype.indexOf.call(e.dataTransfer.types||[],'Files')>=0;}
document.addEventListener('dragover',function(e){if(!hasFiles(e))return;e.preventDefault();if(dropOk())document.body.classList.add('ndrag');});
document.addEventListener('dragleave',function(e){if(!e.relatedTarget)document.body.classList.remove('ndrag');});
/* 受け取れないときに落とされても、ブラウザが画像を開いて画面が消えないようにする */
document.addEventListener('drop',function(e){if(!hasFiles(e))return;e.preventDefault();document.body.classList.remove('ndrag');if(!dropOk())return;
  var f=e.dataTransfer.files&&e.dataTransfer.files[0];if(f)cardFile(f);});

/* ---- 新しい版の知らせ（sw.js） ---- */
(function(){if(!('serviceWorker' in navigator)||!window.isSecureContext)return;var want=false;
  function ready(w){if(!w||!navigator.serviceWorker.controller)return;var b=$('upd');
    b.innerHTML=ic('refresh','sm')+'<span>新しい版があります。押して更新</span>';b.className='';
    b.onclick=function(){want=true;b.innerHTML='<span>更新しています…</span>';w.postMessage('skip');setTimeout(function(){location.reload();},4000);};}
  navigator.serviceWorker.register('sw.js').then(function(reg){
    ready(reg.waiting);
    reg.addEventListener('updatefound',function(){var w=reg.installing;if(w)w.addEventListener('statechange',function(){if(w.state==='installed')ready(w);});});
    document.addEventListener('visibilitychange',function(){if(document.visibilityState==='visible')reg.update().catch(function(){});});
  }).catch(function(){});
  navigator.serviceWorker.addEventListener('controllerchange',function(){if(want){want=false;location.reload();}});
})();

/* iPhone は、アプリ情報（manifest）があると開始ページだけが登録され、鍵が引き継がれない。外しておくと今のURLのまま追加される */
if(IOS&&$('mf'))$('mf').remove();
$('who').onclick=openMenu;$('fab').onclick=function(){openCardAdd();};
takeKey();
if(KEY)start();else login('');
})();
