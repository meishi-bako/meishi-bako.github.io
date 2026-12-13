(function(){
'use strict';
var API='https://script.google.com/macros/s/AKfycbzjeYkfTJ_xzGdJ7Y96Wyu7mFXsn_LhPe8B8-VhxqI4EFlzWZCg1GJL38_AmbWCU1pSPA/exec',NAME='名刺ばこ';
var IOS=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
var APPMODE=(window.matchMedia&&matchMedia('(display-mode: standalone)').matches)||navigator.standalone===true;
var KEY='',ON=false,CARDS=null,CARDF='',CARDAI=false,LOADT=0;
var NBY={},NV={q:'',view:'new',fav:false,tag:''},THUMB={},NFULL={},NW=null,NB=null,NCAM=null,MCLOSE=null,NLIST=[],QN=0;
/* ---- 写真の中の名刺を見つける・斜めをまっすぐに直す（この端末の中だけで計算する） ---- */
/* 四すみは左上から時計まわりに {x,y}（0〜1）。見つからない・自信がないときは null */
function quadFull(){return [{x:0,y:0},{x:1,y:0},{x:1,y:1},{x:0,y:1}];}
function quadArea(q,w,h){var a=0;for(var i=0;i<4;i++){var b=q[(i+1)%4];a+=q[i].x*w*b.y*h-b.x*w*q[i].y*h;}return a/2;}
function quadOk(q){for(var i=0;i<4;i++){var a=q[i],b=q[(i+1)%4],c=q[(i+2)%4];if((b.x-a.x)*(c.y-b.y)-(b.y-a.y)*(c.x-b.x)<=0.002)return false;}return true;}
function quadIsFull(q){return q.every(function(p,i){var f=quadFull()[i];return Math.abs(p.x-f.x)<0.004&&Math.abs(p.y-f.y)<0.004;});}
function quadFind(src){
  var S=240,k=S/Math.max(src.width,src.height),w=Math.max(8,Math.round(src.width*k)),h=Math.max(8,Math.round(src.height*k));
  var c=document.createElement('canvas');c.width=w;c.height=h;var g=c.getContext('2d',{willReadFrequently:true});g.imageSmoothingQuality='high';g.drawImage(src,0,0,w,h);
  var d;try{d=g.getImageData(0,0,w,h).data;}catch(e){return null;}
  /* まわりの色（机など）を3つまでにまとめ、そこからどれだけ違う色かを見る */
  var B=[],x,y,i,j,n=w*h,m=Math.max(2,Math.round(S*0.015));
  for(y=0;y<h;y++)for(x=0;x<w;x++)if(x<m||y<m||x>=w-m||y>=h-m){i=(y*w+x)*4;B.push([d[i],d[i+1],d[i+2]]);}
  B.sort(function(a,b){return (a[0]+a[1]+a[2])-(b[0]+b[1]+b[2]);});
  var C=[0.15,0.5,0.85].map(function(t){return B[Math.floor(t*(B.length-1))].slice();});
  var dist=function(a,r,gg,b){var p=a[0]-r,q=a[1]-gg,s=a[2]-b;return Math.sqrt(p*p+q*q+s*s);};
  for(var it=0;it<6;it++){var sm=C.map(function(){return [0,0,0,0];});B.forEach(function(p){var bi=0,bd=1e9;C.forEach(function(q,z){var e=dist(q,p[0],p[1],p[2]);if(e<bd){bd=e;bi=z;}});var t=sm[bi];t[0]+=p[0];t[1]+=p[1];t[2]+=p[2];t[3]++;});
    C=C.map(function(q,z){var t=sm[z];return t[3]?[t[0]/t[3],t[1]/t[3],t[2]/t[3]]:q;});}
  var D=new Uint8Array(n),H=new Float64Array(256);
  for(i=0;i<n;i++){var mn=1e9;for(j=0;j<3;j++){var e=dist(C[j],d[i*4],d[i*4+1],d[i*4+2]);if(e<mn)mn=e;}D[i]=Math.min(255,Math.round(mn));H[D[i]]++;}
  var tot=0,wB=0,sB=0,best=-1,th=0;for(i=0;i<256;i++)tot+=i*H[i];
  for(i=0;i<256;i++){wB+=H[i];if(!wB)continue;var wF=n-wB;if(!wF)break;sB+=i*H[i];var df=sB/wB-(tot-sB)/wF,v=wB*wF*df*df;if(v>best){best=v;th=i;}}
  if(th<10)th=10;
  /* 違う色のかたまりのうち、いちばん大きいもの */
  var M=new Uint8Array(n),L=new Int32Array(n),big=0,bn=0,lab=0,st=new Int32Array(n);
  for(i=0;i<n;i++)M[i]=D[i]>th?1:0;
  for(i=0;i<n;i++){if(!M[i]||L[i])continue;lab++;var sp=0,cnt=0;st[sp++]=i;L[i]=lab;while(sp){var p=st[--sp];cnt++;x=p%w;y=(p-x)/w;
      if(x>0&&M[p-1]&&!L[p-1]){L[p-1]=lab;st[sp++]=p-1;}if(x<w-1&&M[p+1]&&!L[p+1]){L[p+1]=lab;st[sp++]=p+1;}
      if(y>0&&M[p-w]&&!L[p-w]){L[p-w]=lab;st[sp++]=p-w;}if(y<h-1&&M[p+w]&&!L[p+w]){L[p+w]=lab;st[sp++]=p+w;}}
    if(cnt>bn){bn=cnt;big=lab;}}
  if(bn<n*0.1)return null;
  /* 細い出っぱり（影など）を除く：まわり3×3の多数決を1回 */
  var pts=[];for(y=0;y<h;y++){var lo=-1,hi=-1;for(x=0;x<w;x++)if(L[y*w+x]===big){var nb=0;for(var dy=-1;dy<=1;dy++)for(var dx=-1;dx<=1;dx++){var X=x+dx,Y=y+dy;if(X>=0&&Y>=0&&X<w&&Y<h&&L[Y*w+X]===big)nb++;}
      if(nb>=4){if(lo<0)lo=x;hi=x;}}
    if(lo>=0){pts.push([lo,y],[hi+1,y],[lo,y+1],[hi+1,y+1]);}}
  if(pts.length<16)return null;
  pts.sort(function(a,b){return a[0]-b[0]||a[1]-b[1];});
  var cr=function(o,a,b){return (a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);},half=function(P){var o=[];P.forEach(function(p){while(o.length>1&&cr(o[o.length-2],o[o.length-1],p)<=0)o.pop();o.push(p);});o.pop();return o;};
  var hull=half(pts).concat(half(pts.slice().reverse())),area=function(P){var a=0;for(var i=0;i<P.length;i++){var q=P[(i+1)%P.length];a+=P[i][0]*q[1]-q[0]*P[i][1];}return Math.abs(a/2);};
  var hA=area(hull);
  while(hull.length>22){var mi=0,ma=1e9;for(i=0;i<hull.length;i++){var t3=Math.abs(cr(hull[(i+hull.length-1)%hull.length],hull[i],hull[(i+1)%hull.length]));if(t3<ma){ma=t3;mi=i;}}hull.splice(mi,1);}
  var N=hull.length,qb=null,qa=0;if(N<4)return null;
  for(var a0=0;a0<N-3;a0++)for(var b0=a0+1;b0<N-2;b0++)for(var c0=b0+1;c0<N-1;c0++)for(var d0=c0+1;d0<N;d0++){var ar=area([hull[a0],hull[b0],hull[c0],hull[d0]]);if(ar>qa){qa=ar;qb=[hull[a0],hull[b0],hull[c0],hull[d0]];}}
  /* 名刺らしいか：四角にぴったり近い・中が詰まっている・大きさ・縦横の比 */
  if(!qb||hA/qa>1.1||bn/qa<0.6||qa<n*0.12||qa>n*0.97)return null;
  var len=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);},s=[len(qb[0],qb[1]),len(qb[1],qb[2]),len(qb[2],qb[3]),len(qb[3],qb[0])];
  if(Math.max(s[0],s[2])/Math.min(s[0],s[2])>1.5||Math.max(s[1],s[3])/Math.min(s[1],s[3])>1.5)return null;
  var rt=(s[0]+s[2])/(s[1]+s[3]);if(rt<1)rt=1/rt;if(rt<1.2||rt>2.3)return null;
  /* 左上から時計まわりに並べ、ふちの机の色が入らないよう、ほんの少し内側へ */
  var q=qb.map(function(p){return {x:p[0]/w,y:p[1]/h};});if(quadArea(q,w,h)<0)q.reverse();
  var f=0,fv=1e9;q.forEach(function(p,i){var v=p.x*w+p.y*h;if(v<fv){fv=v;f=i;}});q=q.slice(f).concat(q.slice(0,f));
  var cx=(q[0].x+q[1].x+q[2].x+q[3].x)/4,cy=(q[0].y+q[1].y+q[2].y+q[3].y)/4;
  q=q.map(function(p){return {x:Math.min(1,Math.max(0,p.x+(cx-p.x)*0.008)),y:Math.min(1,Math.max(0,p.y+(cy-p.y)*0.008))};});
  return quadOk(q)?q:null;
}
/* 四すみで囲んだ所を、まっすぐな長方形にして返す */
function quadCut(src,q,max){
  var W=src.width,Hh=src.height,P=q.map(function(p){return [p.x*W,p.y*Hh];}),L=function(a,b){return Math.hypot(a[0]-b[0],a[1]-b[1]);};
  var w=Math.max(L(P[0],P[1]),L(P[3],P[2])),h=Math.max(L(P[0],P[3]),L(P[1],P[2])),e=Math.max(2,Math.max(W,Hh)*0.003);
  var rect=Math.abs(P[0][1]-P[1][1])<e&&Math.abs(P[3][1]-P[2][1])<e&&Math.abs(P[0][0]-P[3][0])<e&&Math.abs(P[1][0]-P[2][0])<e;
  /* 斜めから撮ると縦横の比が少しくずれる。日本の名刺（91×55）に近ければ合わせる */
  if(!rect){var r=w/h,R=91/55;if(Math.abs(r/R-1)<0.14)h=w/R;else if(Math.abs(r*R-1)<0.14)w=h/R;}
  var s=Math.min(1,max/Math.max(w,h)),o=document.createElement('canvas');o.width=Math.max(1,Math.round(w*s));o.height=Math.max(1,Math.round(h*s));
  var g=o.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,o.width,o.height);
  if(rect){g.drawImage(src,P[0][0],P[0][1],Math.max(1,P[1][0]-P[0][0]),Math.max(1,P[3][1]-P[0][1]),0,0,o.width,o.height);return o;}
  /* 長方形(0〜1) → 写真の四すみ への射影 */
  var x0=P[0][0],y0=P[0][1],x1=P[1][0],y1=P[1][1],x2=P[2][0],y2=P[2][1],x3=P[3][0],y3=P[3][1],dx1=x1-x2,dx2=x3-x2,sx=x0-x1+x2-x3,dy1=y1-y2,dy2=y3-y2,sy=y0-y1+y2-y3,dn=dx1*dy2-dx2*dy1;
  var G=(sx*dy2-dx2*sy)/dn,I=(dx1*sy-sx*dy1)/dn,a=x1-x0+G*x1,b=x3-x0+I*x3,dd=y1-y0+G*y1,ee=y3-y0+I*y3;
  var sg=src.getContext('2d'),sd=sg.getImageData(0,0,W,Hh).data,out=g.createImageData(o.width,o.height),t=out.data,n=0;
  for(var y=0;y<o.height;y++){var v=(y+0.5)/o.height;for(var x=0;x<o.width;x++,n+=4){var u=(x+0.5)/o.width,z=G*u+I*v+1,X=(a*u+b*v+x0)/z-0.5,Y=(dd*u+ee*v+y0)/z-0.5;
      X=X<0?0:X>W-1.001?W-1.001:X;Y=Y<0?0:Y>Hh-1.001?Hh-1.001:Y;var ix=X|0,iy=Y|0,fx=X-ix,fy=Y-iy,p=(iy*W+ix)*4,r1=W>1?4:0,r2=Hh>1?W*4:0;
      for(var c=0;c<3;c++)t[n+c]=(sd[p+c]*(1-fx)+sd[p+r1+c]*fx)*(1-fy)+(sd[p+r2+c]*(1-fx)+sd[p+r2+r1+c]*fx)*fy;t[n+3]=255;}}
  g.putImageData(out,0,0);return o;
}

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
  star:'<path d="m12 2.6 2.9 5.9 6.5.9-4.7 4.6 1.1 6.4-5.8-3-5.8 3 1.1-6.4L2.6 9.4l6.5-.9z"/>',
  userplus:'<path d="M15 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="8.5" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  clock:'<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  download:'<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  frame:'<path d="m5 7 14-2 1 13-15 1z"/><circle cx="5" cy="7" r="1.500"/><circle cx="19" cy="5" r="1.500"/><circle cx="20" cy="18" r="1.500"/><circle cx="5" cy="19" r="1.500"/>',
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
/* ---- 読み取り待ちの名刺（電波がないとき・まとめて取り込む途中）。保存が終わるまで、画像をこの端末に残しておく ---- */
var QDB=null;
function qdb(cb){if(QDB!==null){cb(QDB);return;}
  try{var q=indexedDB.open('meishi_wait',1);q.onupgradeneeded=function(){q.result.createObjectStore('q',{keyPath:'id'});};
    q.onsuccess=function(){QDB=q.result;cb(QDB);};q.onerror=function(){QDB=false;cb(false);};}catch(e){QDB=false;cb(false);}}
function qid(){return Date.now().toString(36)+Math.random().toString(36).slice(2,8);}
function qrun(f,cb){qdb(function(db){if(!db){if(cb)cb(false);return;}try{var t=db.transaction('q','readwrite');f(t.objectStore('q'));t.oncomplete=function(){waitLoad();if(cb)cb(true);};t.onerror=t.onabort=function(){if(cb)cb(false);};}catch(e){if(cb)cb(false);}});}
function qput(L,cb){qrun(function(s){L.forEach(function(x){s.put({id:x.id,f:x.f,b:x.b||'',thumb:x.thumb||''});});},cb);}
function qdel(id){if(id)qrun(function(s){s.delete(id);});}
function qall(cb){qdb(function(db){if(!db){cb([]);return;}try{var r=db.transaction('q').objectStore('q').getAll();r.onsuccess=function(){cb(r.result||[]);};r.onerror=function(){cb([]);};}catch(e){cb([]);}});}
function waitLoad(){qall(function(L){QN=L.length;waitDraw();});}
function waitDraw(){var e=$('n_wait');if(!e)return;
  e.innerHTML=QN&&!NB?'<div class="nwait">'+ic('clock')+'<span><b>読み取り待ちの名刺が'+QN+'枚あります</b><small>画像はこの端末にあります</small></span><button type="button" class="btn sm" id="n_wgo">続ける</button></div>':'';
  if($('n_wgo'))$('n_wgo').onclick=function(){qall(function(L){if(L.length)openCardAdd({wait:L});});};}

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
function forget(){CARDS=null;CARDF='';NBY={};THUMB={};NFULL={};NTQ={};NV={q:'',view:'new',fav:false,tag:''};KEY='';ON=false;camStop();NW=null;NB=null;closeM();closeD();lset('k',null);lset('boot',null);lset('view',null);wipeThumbs();qrun(function(s){s.clear();});}
function start(){
  ON=true;$('who').classList.remove('hide');$('who').innerHTML=ic('menu')+'<span>メニュー</span>';
  $('fab').classList.remove('hide');$('fab').innerHTML=ic('camera')+'名刺を追加';
  NV.view=/^(new|co|kana)$/.test(lget('view')||'')?lget('view'):'new';
  var b=null;try{b=JSON.parse(lget('boot')||'null');}catch(e){}
  if(b&&b.cards){CARDS=b.cards;CARDF=b.folder||'';CARDAI=!!b.ai;}
  frame();if(CARDS)draw();load(!!CARDS);waitLoad();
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
    (CARDS&&CARDS.length?'<button type="button" data-a="csv">'+ic('download')+'一覧をCSVで保存</button>':'')+
    '<button type="button" data-a="home">'+ic('phone2')+'ホーム画面に追加する方法</button>'+
    '<button type="button" data-a="copy">'+ic('copy')+'専用URLをコピー（自分用）</button>'+
    '<button type="button" data-a="out">'+ic('logout')+'この端末から出る</button>'+
    '<button type="button" class="cx" data-a="x">閉じる</button></div></div>';
  $('d_bg').onclick=function(e){if(e.target.id==='d_bg'||e.target.closest('a')){closeD();return;}
    var b=e.target.closest('[data-a]');if(!b)return;var a=b.getAttribute('data-a');closeD();
    if(a==='refresh')load(false,function(ok){if(ok)toast('最新の情報にしました');});
    else if(a==='csv')csvSave();
    else if(a==='home')homeHelp();
    else if(a==='copy')confirmDlg({title:'専用URLをコピーしますか？',msg:'自分のほかの端末で開くためのURLです。このURLを知っている人は名刺を全部見られるので、ほかの人には送らないでください。',ok:'コピーする'},function(){
      var u=location.origin+location.pathname+'#k='+KEY,ng=function(){toast('コピーできませんでした。スプレッドシートのメニュー「専用URLを表示」から写してください。',true);};
      try{navigator.clipboard.writeText(u).then(function(){toast('専用URLをコピーしました');},ng);}catch(x){ng();}});
    else if(a==='out')confirmDlg({title:'この端末から出ますか？',msg:'この端末に覚えている鍵と名刺の一覧を消します。名刺のデータはそのまま残り、専用URLを開けばまた使えます。'+(QN?'ただし、読み取り待ちの'+QN+'枚は、この端末にしかないので消えます。':''),ok:'出る'},function(){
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
    '<button type="button" class="btn" id="n_add">'+ic('camera','sm')+'名刺を追加</button></div></div><div id="n_wait"></div><div id="n_body">'+SK+'</div>';
  $('n_add').onclick=function(){openCardAdd();};
  $('main').onclick=function(e){var t=e.target.closest('[data-card]');if(t){openCard(t.getAttribute('data-card'));return;}
    if(e.target.closest('#n_first'))openCardAdd();};
  waitDraw();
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
  if($('n_q')){$('n_c1').textContent=L.length;$('n_c2').textContent=Object.keys(co).length;$('n_c3').textContent=nm;drawFl();drawList();return;}
  b.innerHTML='<div class="nsum"><div><span>名刺</span><b id="n_c1">'+L.length+'</b><i>枚</i></div><div><span>会社</span><b id="n_c2">'+Object.keys(co).length+'</b><i>社</i></div>'+
    '<div><span>今月に登録</span><b id="n_c3">'+nm+'</b><i>枚</i></div></div>'+
    '<div class="ntool"><label class="nsrch">'+ic('search','sm')+'<input id="n_q" type="search" placeholder="名前・会社・電話・メールで探す" aria-label="名刺を探す" value="'+esc(NV.q)+'" autocomplete="off"></label>'+
    segH('n_view',[['new','新しい順'],['co','会社ごと'],['kana','名前順']],NV.view)+'</div><div class="nchs" id="n_fl"></div><div id="n_list"></div>'+
    (touchDev()?'':'<div class="ndh">'+ic('image','sm')+'名刺の画像をこの画面にドロップするか、スクリーンショットを Ctrl+V で貼り付けても追加できます</div>');
  $('n_q').oninput=function(){NV.q=this.value;drawList();};
  $('n_view').onclick=function(e){var x=e.target.closest('[data-v]');if(!x)return;NV.view=x.getAttribute('data-v');lset('view',NV.view);segOn('n_view',NV.view);drawList();};
  $('n_fl').onclick=function(e){var x=e.target.closest('[data-t]');if(!x)return;var t=x.getAttribute('data-t');if(t==='*')NV.fav=!NV.fav;else NV.tag=NV.tag===t?'':t;drawFl();drawList();};
  drawFl();drawList();
}
/* よく使うタグから順に */
function tagList(){var n={};(CARDS||[]).forEach(function(c){(c.tags||[]).forEach(function(t){n[t]=(n[t]||0)+1;});});
  return Object.keys(n).sort(function(a,b){return n[b]-n[a]||a.localeCompare(b,'ja');}).map(function(t){return [t,n[t]];});}
function chip(v,h,on,n){return '<button type="button" class="nch'+(on?' on':'')+'" data-t="'+esc(v)+'" aria-pressed="'+!!on+'">'+h+(n?'<small>'+n+'</small>':'')+'</button>';}
function drawFl(){var e=$('n_fl');if(!e)return;var T=tagList(),f=(CARDS||[]).filter(function(c){return c.fav;}).length;
  if(!f)NV.fav=false;if(NV.tag&&!T.some(function(t){return t[0]===NV.tag;}))NV.tag='';
  e.innerHTML=(f?chip('*',ic('star','sm')+'お気に入り',NV.fav,f):'')+T.map(function(t){return chip(t[0],esc(t[0]),NV.tag===t[0],t[1]);}).join('');e.style.display=f||T.length?'':'none';}
/* 空白で区切ると、全部に当てはまるものだけになる */
function cardHit(c,qs){if(!qs.length)return true;
  var t=nfk([c.name,c.kana,c.company,c.dept,c.title,c.tel,c.mobile,c.fax,c.email,c.addr,c.url,c.memo].concat(c.tags||[]).join('|'));return qs.every(function(q){return t.indexOf(q)>=0;});}
function cardTile(c){
  return '<button type="button" class="nc" data-card="'+esc(c.id)+'"><div class="nimg">'+thumbImg(c)+(c.back?'<span class="nbk">裏あり</span>':'')+'</div>'+
    '<div class="nci"><div class="nn"><b>'+esc(c.name||'名前なし')+'</b>'+(c.fav?'<i class="nsf">'+ic('star','sm')+'</i>':'')+(c.kana?'<small>'+esc(c.kana)+'</small>':'')+'</div>'+
    (c.title||c.dept?'<div class="nt">'+esc([c.title,c.dept].filter(Boolean).join('・'))+'</div>':'')+
    (c.company?'<div class="nco">'+esc(c.company)+'</div>':'')+'<div class="nf">'+(c.date?'<span class="nd">'+dj(c.date)+'</span>':'')+(c.tags||[]).slice(0,2).map(function(t){return '<span class="ntg">'+esc(t)+'</span>';}).join('')+'</div></div></button>';}
function cardRowH(c){
  return '<button type="button" class="nr" data-card="'+esc(c.id)+'"><div class="nimg sm">'+thumbImg(c)+'</div>'+
    '<div class="nci"><div class="nn"><b>'+esc(c.name||'名前なし')+'</b>'+(c.fav?'<i class="nsf">'+ic('star','sm')+'</i>':'')+(c.title?'<span class="nt">'+esc(c.title)+'</span>':'')+'</div>'+
    '<div class="ns">'+esc([c.dept,c.tel||c.mobile,c.email].filter(Boolean).join('・'))+'</div></div><span class="nd">'+dj(c.date)+'</span>'+ic('chevR','sm')+'</button>';}
function drawList(){
  var el=$('n_list');if(!el)return;var qs=NV.q.split(/[\s　]+/).map(nfk).filter(Boolean);
  var L=(CARDS||[]).filter(function(c){return cardHit(c,qs)&&(!NV.fav||c.fav)&&(!NV.tag||(c.tags||[]).indexOf(NV.tag)>=0);});
  if(!L.length){NLIST=[];el.innerHTML=empty('search',(qs.length?'「'+esc(NV.q.trim())+'」に合う名刺はありません':'当てはまる名刺はありません')+(NV.fav||NV.tag?'<br><button type="button" class="btn sub" id="n_fx">しぼり込みをやめる</button>':''));
    if($('n_fx'))$('n_fx').onclick=function(){NV.fav=false;NV.tag='';drawFl();drawList();};return;}
  if(NV.view==='co'){
    var G={},order=[];L.forEach(function(c){var k=coKey(c.company);if(!G[k]){G[k]=[];order.push(k);}G[k].push(c);});
    order=order.filter(Boolean).concat(G['']?['']:[]);  /* 会社名のないものは最後。ほかは新しい順のまま */
    L=[];order.forEach(function(k){L=L.concat(G[k]);});
    el.innerHTML=order.map(function(k){var g=G[k],p={};g.forEach(function(c){p[nfk(c.name)||c.id]=1;});
      return '<section class="ngp"><div class="ngh"><b>'+(k?esc(g[0].company):'会社名のない名刺')+'</b><span class="ngn">'+Object.keys(p).length+'人・'+g.length+'枚</span></div>'+g.map(cardRowH).join('')+'</section>';}).join('');
  }else{
    if(NV.view==='kana')L=L.slice().sort(function(a,b){return (a.kana||a.name||'￿').localeCompare(b.kana||b.name||'￿','ja');});
    el.innerHTML='<div class="ngrid">'+L.map(cardTile).join('')+'</div>';
  }
  NLIST=L.map(function(c){return c.id;});
  loadThumbs(el);
}

/* ---- 1枚を見る ---- */
function fullImg(id,side,cb,ng){var k=id+side;if(NFULL[k]){cb(NFULL[k]);return;}
  run('img',[id,side],function(r){NFULL[k]=r.src;cb(r.src);},ng||null,true);}
function zoom(s,t){$('dlg').innerHTML='<div class="modal nzoom" id="d_bg"><img src="'+s+'" alt="'+t+'"><button type="button" class="ib" aria-label="閉じる">'+ic('x')+'</button></div>';$('d_bg').onclick=closeD;}
function openCard(id){
  var c=NBY[id];if(!c)return;var side='f';
  var row=function(i,h){return h?'<div>'+ic(i)+'<span>'+h+'</span></div>':'';};
  var a=function(h,t){return '<a href="'+esc(h)+'"'+(/^https?:/i.test(h)?' target="_blank" rel="noopener"':'')+'>'+esc(t)+'</a>';};
  var mates=coKey(c.company)?(CARDS||[]).filter(function(x){return x.id!==c.id&&coKey(x.company)===coKey(c.company);}):[];
  var at=NLIST.indexOf(c.id),nav=function(d,t,i){var to=at<0?'':NLIST[at+d]||'';return '<button type="button" class="ib" data-nav="'+esc(to)+'" aria-label="'+t+'" title="'+t+'"'+(to?'':' disabled')+'>'+ic(i)+'</button>';};
  var act=function(h,i,t){return h?'<a href="'+esc(h)+'"'+(/^https?:/.test(h)?' target="_blank" rel="noopener"':'')+'>'+ic(i)+t+'</a>':'<span>'+ic(i)+t+'</span>';};
  openSheet({title:esc(c.name||'名前なし')+(c.kana?'<small class="nkana">'+esc(c.kana)+'</small>':''),sub:esc([c.title,c.dept].filter(Boolean).join('・')),
    body:'<div class="nview"><button type="button" class="nbig" id="n_big" aria-label="大きく見る"><img id="n_bimg" data-id="'+esc(c.id)+'" alt=""'+(THUMB[c.id]?' src="'+THUMB[c.id]+'"':'')+'>'+
      '<span class="nzh">'+ic('search','sm')+'押すと大きく</span></button>'+'<div class="nsd">'+nav(-1,'前の名刺','chevL')+(c.back?segH('n_side',[['f','表'],['b','裏']],'f'):'<span></span>')+nav(1,'次の名刺','chevR')+'</div></div>'+
      '<div class="nact">'+act(c.mobile||c.tel?telUrl(c.mobile||c.tel):'','phone','電話')+act(c.email?'mailto:'+c.email:'','mail','メール')+act(c.addr?mapUrl(c.addr):'','pin','地図')+
      '<button type="button" id="n_vc">'+ic('userplus')+'連絡先</button><button type="button" id="n_fv" class="'+(c.fav?'on':'')+'" aria-pressed="'+!!c.fav+'">'+ic('star')+'お気に入り</button></div>'+
      ((c.tags||[]).length?'<div class="nchs">'+c.tags.map(function(t){return '<button type="button" class="nch" data-tg="'+esc(t)+'">'+esc(t)+'</button>';}).join('')+'</div>':'')+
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
    zoom(s,'名刺の'+(side==='f'?'表':'裏'));};
  each($('modal').querySelectorAll('.nsame [data-card]'),function(b){b.onclick=function(){openCard(b.getAttribute('data-card'));};});
  each($('modal').querySelectorAll('[data-nav]'),function(b){b.onclick=function(){openCard(b.getAttribute('data-nav'));};});
  each($('modal').querySelectorAll('[data-tg]'),function(b){b.onclick=function(){NV.tag=b.getAttribute('data-tg');NV.fav=false;NV.q='';if($('n_q'))$('n_q').value='';closeM();drawFl();drawList();window.scrollTo(0,0);};});
  $('n_vc').onclick=function(){vcSave(c);};
  $('n_fv').onclick=function(){var b=this,on=!b.classList.contains('on'),put=function(v){c.fav=v;if(NBY[c.id])NBY[c.id].fav=v;if($('n_fv')===b){b.classList.toggle('on',v);b.setAttribute('aria-pressed',v);}putBoot();drawFl();drawList();};
    put(on);b.disabled=true;run('fav',[c.id,on],function(){b.disabled=false;},function(e){b.disabled=false;put(!on);toast(e.message,true);},true);};
  $('n_edit').onclick=function(){cardForm({card:c});};
  $('n_del').onclick=function(){
    confirmDlg({title:'名刺を削除しますか？',msg:(c.name?c.name+'さん':'この人')+'の名刺を削除します。ドライブの画像はゴミ箱に移ります（30日のうちなら戻せます）。一覧に書いた内容は戻せません。',ok:'削除する',danger:true},function(){
      $('n_del').disabled=$('n_edit').disabled=true;
      run('del',[c.id],function(){toast('名刺を削除しました');CARDS=(CARDS||[]).filter(function(x){return x.id!==c.id;});delete NBY[c.id];
        delete THUMB[c.id];tdel(c.id);putBoot();if(mine())closeM();draw();},function(){if(mine())$('n_del').disabled=$('n_edit').disabled=false;});});};
}

/* ---- 連絡先・CSV ---- */
function saveFile(name,type,text){var u=URL.createObjectURL(new Blob([text],{type:type})),a=document.createElement('a');a.href=u;a.download=name;document.body.appendChild(a);a.click();a.remove();setTimeout(function(){URL.revokeObjectURL(u);},60000);}
function fname(s){return String(s||'').replace(/[\\/:*?"<>|\s]+/g,'_').slice(0,40)||'名刺';}
/* 連絡先のファイル（vCard）。メモとタグは自分用なので入れない */
function vcard(c){var e=function(s){return String(s||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/([,;])/g,'\\$1');},L=['BEGIN:VCARD','VERSION:3.0'];
  var sp=function(s){var p=String(s||'').trim().split(/[\s　]+/);return [p[0]||'',p.slice(1).join(' ')];},n=sp(c.name),k=sp(c.kana),add=function(h,v){if(v)L.push(h+':'+e(v));};
  L.push('N:'+e(n[0])+';'+e(n[1])+';;;');L.push('FN:'+e(c.name||c.company));add('X-PHONETIC-LAST-NAME',k[0]);add('X-PHONETIC-FIRST-NAME',k[1]);
  if(c.company||c.dept)L.push('ORG:'+e(c.company)+(c.dept?';'+e(c.dept):''));add('TITLE',c.title);add('TEL;TYPE=CELL',c.mobile);add('TEL;TYPE=WORK,VOICE',c.tel);add('TEL;TYPE=WORK,FAX',c.fax);add('EMAIL;TYPE=WORK',c.email);
  if(c.addr||c.zip)L.push('ADR;TYPE=WORK:;;'+e(c.addr)+';;;'+e(c.zip)+';');add('URL',c.url?(/^https?:/i.test(c.url)?c.url:'https://'+c.url):'');
  return L.concat('END:VCARD','').join('\r\n');}
function vcSave(c){var name=fname(c.name||c.company)+'.vcf',t=vcard(c),down=function(){saveFile(name,'text/vcard;charset=utf-8',t);toast('連絡先のファイルを作りました。開くと、連絡先に追加できます。');};
  if(touchDev()&&navigator.canShare)try{var f=new File([t],name,{type:'text/vcard'});if(navigator.canShare({files:[f]})){navigator.share({files:[f]}).catch(function(e){if(!e||e.name!=='AbortError')down();});return;}}catch(e){}
  down();}
function csvSave(){var H=[['name','氏名'],['kana','ふりがな'],['company','会社名'],['dept','部署'],['title','役職'],['tel','電話'],['mobile','携帯'],['fax','FAX'],['email','メール'],['zip','郵便番号'],['addr','住所'],['url','ホームページ'],['date','もらった日'],['tags','タグ'],['memo','メモ']];
  /* Excel で計算式として動かないよう、= や @ などで始まるものは ' を付ける（電話番号の + はそのまま） */
  var q=function(v){v=Array.isArray(v)?v.join('、'):String(v==null?'':v);if(/^[=@\t\r]|^[+-](?![\d\s()-]+$)/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};
  var T=[H.map(function(h){return q(h[1]);}).join(',')].concat((CARDS||[]).map(function(c){return H.map(function(h){return q(c[h[0]]);}).join(',');}));
  saveFile('名刺一覧_'+today()+'.csv','text/csv;charset=utf-8','\ufeff'+T.join('\r\n')+'\r\n');toast('名刺'+(CARDS||[]).length+'枚の一覧を保存しました');}

/* ---- 追加：撮る・選ぶ ---- */
/* o：なし＝撮る所から、ファイルの並び＝取り込む、{wait:[…]}＝読み取り待ちの続き */
function openCardAdd(o){
  if(NW){if($('n_w'))return;camStop();NW=null;NB=null;}
  NW={side:'f',step:'cap',f:null,b:null,tmp:null,res:null,vert:false,thumb:''};
  openSheet({title:'名刺を追加',sub:'<span id="n_stp"></span>',body:'<div id="n_w"></div>',foot:'<div class="nwf" id="n_wf"></div>',wide:true},cardAddClose);
  if(o&&o.wait)batchGo(o.wait);else if(o&&o.length)filesIn(o);else nextCapture();
}
function cardAddClose(){camStop();var w=NW,B=NB;NW=null;NB=null;closeM();if(w&&w.tmp&&!w.saved&&!w.saving)run('cancel',[w.tmp],null,null,true);
  if(!B||!B.L)return;
  B.L.forEach(function(c){if(c.tmp&&(!w||c.id!==w.qid))run('cancel',[c.tmp],null,null,true);});
  var n=B.L.filter(function(c){return c.st!=='done'&&!(w&&c.id===w.qid&&(w.saving||w.saved));}).length;if(n&&ON)toast('残りの'+n+'枚は、あとで続けられます');waitLoad();}
function nextCapture(){if(touchDev()&&camOk())camStart();else capPick();}
function stepUI(){var e=$('n_stp');if(!e||!NW)return;
  if(NB){e.textContent=NB.L?'全'+NB.L.length+'枚のうち'+NB.L.filter(function(c){return c.st==='done';}).length+'枚すみ':'まとめて取り込む';return;}
  var st=NW.step==='read'||NW.step==='form'||NW.step==='done'?3:(NW.side==='b'?2:1);
  var nob=st===3&&!NW.b;
  e.innerHTML='<span class="nstps">'+['表',nob?'裏なし':'裏','読み取り・確認'].map(function(t,i){var n=i+1,sk=n===2&&nob,dn=n<st||NW.step==='done';
    return '<i class="'+(sk?'':dn?'dn':n===st?'on':'')+'">'+(sk?'<em>－</em>':dn?ic('check','sm'):'<em>'+n+'</em>')+t+'</i>';}).join('')+'</span>';}
function capFoot(){var b=NW.side==='b';
  $('n_wf').innerHTML=(b?'<button type="button" class="btn sub" id="n_bk">'+ic('chevL','sm')+'表を撮り直す</button>':'<button type="button" class="btn sub" data-close>やめる</button>')+
    '<span class="nsp"></span>'+(b?'<button type="button" class="btn" id="n_skip">裏はない（次へ）</button>':'');
  if(b){$('n_bk').onclick=function(){NW.side='f';NW.f=null;NW.thumb='';nextCapture();};$('n_skip').onclick=function(){NW.b=null;cardRead();};}}
function fileIn(){var i=$('n_file');i.multiple=NW.side==='f';i.onchange=function(){var L=Array.prototype.slice.call(this.files||[]);this.value='';if(L.length)filesIn(L);};i.click();}
/* 1つなら切り取りの画面へ、2つ以上ならまとめて取り込む */
function filesIn(L){var M=Array.prototype.filter.call(L,function(f){return !f.type||/^image\//.test(f.type);});
  if(!M.length){toast('画像のファイルを選んでください',true);if(NW&&$('n_w')&&!$('n_w').firstChild)capPick();return;}
  if(!NW){openCardAdd(M);return;}
  if(M.length===1||NW.side==='b')cardFile(M[0]);else if(NW.step==='cap'||NW.step==='edit')batchPick(M);}
var FIN='<input type="file" id="n_file" accept="image/*" hidden>';
function capPick(){
  camStop();NW.step='cap';stepUI();var s=NW.side==='f'?'表':'裏',t=touchDev();
  $('n_w').innerHTML='<div class="nstage pick'+(t?'':' drop')+'" id="n_stage"><div class="npick"><div class="npi">'+ic('idcard','lg')+'</div>'+
    '<b>名刺の'+s+'を'+(t?'撮ってください':'取り込みます')+'</b>'+
    (t?'':'<small>画像をここにドロップするか、スクリーンショットを Ctrl+V で貼り付けてください。'+(s==='表'?'何枚かいっしょに選ぶと、まとめて取り込めます。':'')+'</small>')+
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
  var sc=Math.max(sr.width/vw,sr.height/vh),ox=(sr.width-vw*sc)/2,oy=(sr.height-vh*sc)/2,m=gr.width*0.09;
  var x=Math.max(0,(gr.left-sr.left-ox-m)/sc),y=Math.max(0,(gr.top-sr.top-oy-m)/sc);
  var w=Math.min(vw-x,(gr.width+2*m)/sc),h=Math.min(vh-y,(gr.height+2*m)/sc);
  var c=document.createElement('canvas');c.width=Math.round(w);c.height=Math.round(h);c.getContext('2d',{willReadFrequently:true}).drawImage(v,x,y,w,h,0,0,c.width,c.height);
  /* 名刺の形が見つからないときは、画面の枠の所で切る */
  var fx=function(a){return Math.min(1,Math.max(0,((a-sr.left-ox)/sc-x)/w));},fy=function(a){return Math.min(1,Math.max(0,((a-sr.top-oy)/sc-y)/h));},gx=fx(gr.left),hx=fx(gr.right),gy=fy(gr.top),hy=fy(gr.bottom);
  var gq=[{x:gx,y:gy},{x:hx,y:gy},{x:hx,y:hy},{x:gx,y:hy}];
  $('n_shut').disabled=true;var w0=NW;
  st.classList.add('flash');setTimeout(function(){if(NW!==w0||!$('n_w'))return;camStop();capEdit(c,true,gq);},140);
}
function cardFile(file){
  if(!file)return;
  if(file.type&&!/^image\//.test(file.type)){toast('画像のファイルを選んでください',true);return;}
  if(!NW){openCardAdd([file]);return;}
  if(NW.step!=='cap'&&NW.step!=='edit')return;
  var w0=NW;loadImg(file,function(c){if(NW!==w0||!$('n_w'))return;camStop();capEdit(c,false);},
    function(){toast('この画像は読み込めませんでした。JPEG か PNG の画像を選んでください。',true);if(NW===w0&&$('n_w')&&!$('n_w').firstChild)capPick();});
}
function loadImg(file,ok,ng){var u=URL.createObjectURL(file),im=new Image();
  im.onload=function(){URL.revokeObjectURL(u);if(!im.naturalWidth){ng();return;}
    var s=Math.min(1,2400/Math.max(im.naturalWidth,im.naturalHeight)),c=document.createElement('canvas');
    c.width=Math.max(1,Math.round(im.naturalWidth*s));c.height=Math.max(1,Math.round(im.naturalHeight*s));c.getContext('2d',{willReadFrequently:true}).drawImage(im,0,0,c.width,c.height);ok(c);};
  im.onerror=function(){URL.revokeObjectURL(u);ng();};im.src=u;}
/* 名刺の形を自動で見つけて囲む。四すみはそれぞれ動かせる（斜めに写っていても、まっすぐに直る） */
function capEdit(c,cam,gq){
  NW.src=c;NW.auto=quadFind(c);NW.quad=NW.auto||(gq&&quadOk(gq)?gq:quadFull());NW.step='edit';stepUI();
  $('n_w').innerHTML='<div class="nstage edit" id="n_stage"><div class="ncrop" id="n_cw"><div class="ncvw"><canvas id="n_cv"></canvas></div>'+
    '<svg id="n_qs" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path class="m" fill-rule="evenodd"/><path class="l"/></svg>'+
    '<div class="nbox" id="n_box"><i data-h="0"></i><i data-h="1"></i><i data-h="2"></i><i data-h="3"></i></div></div><canvas class="nlp" id="n_lp" width="232" height="232" hidden></canvas></div>'+
    '<div class="ntools"><button type="button" class="btn sub sm" id="n_rt">'+ic('rotate','sm')+'90度まわす</button>'+
    '<button type="button" class="btn sub sm" id="n_au"'+(NW.auto?'':' hidden')+'>'+ic('frame','sm')+'自動で合わせる</button>'+
    '<button type="button" class="btn sub sm" id="n_cr">'+ic('crop','sm')+'全体にする</button>'+
    '<span class="s">'+(NW.auto?'名刺の形に合わせました。ずれていたら四すみを動かしてください':'四すみを動かして、名刺の角に合わせてください')+'</span></div>'+FIN;
  $('n_wf').innerHTML='<button type="button" class="btn sub" id="n_re">'+ic('camera','sm')+(cam?'撮り直す':'選び直す')+'</button><span class="nsp"></span>'+
    '<button type="button" class="btn" id="n_ok">'+(NW.side==='f'?'次へ（裏を撮る）':'次へ（読み取る）')+ic('chevR','sm')+'</button>';
  drawEdit();
  $('n_rt').onclick=function(){var s=NW.src,r=document.createElement('canvas');r.width=s.height;r.height=s.width;var g=r.getContext('2d',{willReadFrequently:true});
    g.translate(r.width,0);g.rotate(Math.PI/2);g.drawImage(s,0,0);NW.src=r;
    var t=function(q){return q&&[q[3],q[0],q[1],q[2]].map(function(p){return {x:1-p.y,y:p.x};});};NW.quad=t(NW.quad);NW.auto=t(NW.auto);drawEdit();};
  $('n_au').onclick=function(){if(NW.auto){NW.quad=NW.auto.slice();boxPos();}};
  $('n_cr').onclick=function(){NW.quad=quadFull();boxPos();};
  $('n_re').onclick=function(){if(cam&&camOk())camStart();else{capPick();fileIn();}};
  $('n_ok').onclick=capDone;
  var cw=$('n_cw'),drag=null;
  cw.onpointerdown=function(e){var h=e.target.getAttribute&&e.target.getAttribute('data-h');if(!h&&!e.target.closest('#n_box'))return;
    e.preventDefault();drag={h:h?+h:-1,x:e.clientX,y:e.clientY,r:$('n_cv').getBoundingClientRect(),q:NW.quad.slice()};if(h)loupe(+h);
    try{cw.setPointerCapture(e.pointerId);}catch(er){}};
  cw.onpointermove=function(e){if(!drag||!NW||!NW.src)return;var dx=(e.clientX-drag.x)/drag.r.width,dy=(e.clientY-drag.y)/drag.r.height,k=drag.q.slice();
    if(drag.h<0){var X=k.map(function(p){return p.x;}),Y=k.map(function(p){return p.y;});dx=Math.min(1-Math.max.apply(0,X),Math.max(-Math.min.apply(0,X),dx));dy=Math.min(1-Math.max.apply(0,Y),Math.max(-Math.min.apply(0,Y),dy));
      k=k.map(function(p){return {x:p.x+dx,y:p.y+dy};});}
    else{var o=k[drag.h];k[drag.h]={x:Math.min(1,Math.max(0,o.x+dx)),y:Math.min(1,Math.max(0,o.y+dy))};}
    if(!quadOk(k))return;NW.quad=k;boxPos();if(drag.h>=0)loupe(drag.h);};
  cw.onpointerup=cw.onpointercancel=function(){drag=null;if($('n_lp'))$('n_lp').hidden=true;};
}
/* 指でかくれる角を、画面のすみに大きく出す */
function loupe(i){var c=$('n_lp'),p=NW.quad[i],s=NW.src,g=c.getContext('2d'),r=c.width,k=r/(Math.max(s.width,s.height)*0.16),x=p.x*s.width,y=p.y*s.height;
  c.hidden=false;c.className='nlp'+(i===0||i===3?' r':'');g.fillStyle='#0b1220';g.fillRect(0,0,r,r);g.drawImage(s,r/2-x*k,r/2-y*k,s.width*k,s.height*k);
  g.lineWidth=4;g.strokeStyle='#14b8a6';g.beginPath();[(i+3)%4,i,(i+1)%4].forEach(function(j,n){var q=NW.quad[j];g[n?'lineTo':'moveTo'](r/2+(q.x*s.width-x)*k,r/2+(q.y*s.height-y)*k);});g.stroke();}
function drawEdit(){var cv=$('n_cv'),s=NW.src;cv.width=s.width;cv.height=s.height;cv.getContext('2d').drawImage(s,0,0);fitEdit();boxPos();}
function fitEdit(){var cv=$('n_cv'),st=$('n_stage');if(!cv||!st)return;var aw=st.clientWidth-60,ah=st.clientHeight-60,k=Math.min(1,aw/cv.width,ah/cv.height);
  cv.style.width=Math.max(40,Math.floor(cv.width*k))+'px';cv.style.height=Math.max(40,Math.floor(cv.height*k))+'px';}
window.addEventListener('resize',function(){if(NW&&NW.step==='edit')fitEdit();});
function boxPos(){var b=$('n_box'),q=NW.quad;if(!b)return;var d='M'+q.map(function(p){return (p.x*100).toFixed(2)+' '+(p.y*100).toFixed(2);}).join('L')+'Z',P=$('n_qs').querySelectorAll('path');
  P[0].setAttribute('d','M0 0H100V100H0Z'+d);P[1].setAttribute('d',d);each(b.children,function(i,n){i.style.left=(q[n].x*100)+'%';i.style.top=(q[n].y*100)+'%';});}
function thumbOf(c){var q=[[520,0.74],[440,0.66],[360,0.6],[300,0.5]];
  for(var i=0;i<q.length;i++){var s=Math.min(1,q[i][0]/Math.max(c.width,c.height)),t=document.createElement('canvas');t.width=Math.max(1,Math.round(c.width*s));t.height=Math.max(1,Math.round(c.height*s));
    var g=t.getContext('2d');g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,t.width,t.height);g.drawImage(c,0,0,t.width,t.height);var u=t.toDataURL('image/jpeg',q[i][1]);if(u.length<48000)return u;}
  return '';}
function capDone(){
  var b=$('n_ok'),w=NW;if(b.disabled)return;b.disabled=true;b.textContent='整えています…';setTimeout(function(){if(NW===w&&NW.step==='edit'&&NW.src)capCut();},30);
}
function capCut(){
  var o=quadCut(NW.src,NW.quad,1600),url=o.toDataURL('image/jpeg',0.86);NW.src=null;
  if(NW.side==='f'){NW.f=url;NW.thumb=thumbOf(o);NW.side='b';NW.b=null;nextCapture();}
  else{NW.b=url;cardRead();}
}

/* ---- まとめて取り込む ---- */
var BMAX=30;
/* 1）選んだ画像を並べて見せる */
function batchPick(files){
  camStop();if(files.length>BMAX){toast('一度に取り込めるのは'+BMAX+'枚までです。最初の'+BMAX+'枚を取り込みます。',true);files=files.slice(0,BMAX);}
  var S=files.map(function(){return {st:'load'};}),B=NB={I:S.slice(),mode:'f',L:null};NW.step='batch';stepUI();
  $('n_w').innerHTML='<div class="nbh">'+segH('n_md',[['f','表だけ（1枚＝1人）'],['fb','表と裏が交互']],'f')+'<span class="s" id="n_bt"></span></div><div class="nbg" id="n_bg"></div>'+FIN;
  $('n_wf').innerHTML='<button type="button" class="btn sub" data-close>やめる</button><span class="nsp"></span><button type="button" class="btn" id="n_bgo" disabled></button>';
  $('n_md').onclick=function(e){var x=e.target.closest('[data-v]');if(!x)return;B.mode=x.getAttribute('data-v');segOn('n_md',B.mode);batchDraw();};
  $('n_bg').onclick=function(e){var x=e.target.closest('[data-x]');if(!x)return;B.I.splice(+x.getAttribute('data-x'),1);if(!B.I.length){NB=null;capPick();return;}batchDraw();};
  $('n_bgo').onclick=function(){var I=B.I.filter(function(x){return x.st==='ok';}),L=[],n=B.mode==='fb'?2:1,t=Date.now().toString(36);
    for(var i=0;i<I.length;i+=n)L.push({id:t+('00'+i).slice(-3)+Math.random().toString(36).slice(2,6),f:I[i].url,thumb:I[i].thumb,b:n===2&&I[i+1]?I[i+1].url:''});batchGo(L,true);};
  batchDraw();
  (function next(i){if(NB!==B||i>=files.length)return;var me=S[i];if(B.I.indexOf(me)<0){next(i+1);return;}
    loadImg(files[i],function(c){if(NB!==B)return;var o=quadCut(c,quadFind(c)||quadFull(),1600);me.url=o.toDataURL('image/jpeg',0.86);me.thumb=thumbOf(o);me.st='ok';batchDraw();setTimeout(function(){next(i+1);},0);},
      function(){if(NB!==B)return;me.st='ng';batchDraw();next(i+1);});})(0);
}
function batchDraw(){var B=NB,g=$('n_bg');if(!B||!g)return;var fb=B.mode==='fb',ok=0,ld=0;
  g.innerHTML=B.I.map(function(x,i){var t=x.st==='ng'?'読めない画像':'準備中…',bk=false;
    if(x.st==='ok'){bk=fb&&ok%2===1;t=fb?(Math.floor(ok/2)+1)+'人目の'+(bk?'裏':'表'):(ok+1)+'人目';ok++;}else if(x.st==='load')ld++;
    return '<div class="nbi'+(bk?' bk':'')+'"><div class="nimg">'+(x.thumb?'<img class="on" alt="" src="'+x.thumb+'">':'')+'</div><span>'+t+'</span>'+
      '<button type="button" class="ib" data-x="'+i+'" aria-label="この画像を外す">'+ic('x','sm')+'</button></div>';}).join('');
  var n=fb?Math.ceil(ok/2):ok;$('n_bgo').disabled=!!ld||!ok;$('n_bgo').innerHTML=ld?'準備しています…':n+'人分を読み取る'+ic('chevR','sm');
  $('n_bt').textContent=fb&&!ld&&ok%2?'画像が奇数なので、最後の人は裏なしになります':'名刺の形に合わせて、自動で切り取ります';}
/* 2）裏で読み取りながら、できたものから1枚ずつ確かめて保存する。保存が終わるまで画像は端末に残る */
function batchGo(L,fresh){
  NB={L:L.map(function(x){return {id:x.id,f:x.f,b:x.b||'',thumb:x.thumb||'',st:'wait',tmp:null,res:null};}),on:0,ok:0,tags:null,date:'',wait:false};
  if(fresh)qput(NB.L);waitDraw();batchRead();batchNext();}
function batchRead(){var B=NB;if(!B)return;
  B.L.forEach(function(c){if(c.st!=='wait'||B.on>=2)return;c.st='read';B.on++;
    run('read',[{f:c.f,b:c.b}],function(r){B.on--;if(NB!==B||c.st!=='read'){run('cancel',[r.tmp],null,null,true);batchRead();return;}c.tmp=r.tmp;c.res=r;c.st='ready';batchRead();if(B.wait)batchNext();},
      function(e){B.on--;c.err=e.message;if(c.st==='read')c.st='err';if(NB===B){batchRead();if(B.wait)batchNext();}},true);});}
function batchNext(){var B=NB;if(!B||!$('n_w'))return;B.wait=false;
  var L=B.L.filter(function(c){return c.st!=='done'&&c.st!=='later';}),pick=function(s){return L.filter(function(x){return s.indexOf(x.st)>=0;})[0];},c=pick(['ready']);
  var now=function(step){NW={side:'f',step:step,f:c.f,b:c.b||null,tmp:c.tmp,res:c.res,vert:false,thumb:c.thumb,qid:c.id};stepUI();};
  if(c){now('form');c.tmp=null;cardForm({f:c.res.f,engine:c.res.engine,note:c.res.note});return;}
  if(!L.length){batchEnd();return;}
  if((c=pick(['read','wait']))){B.wait=true;now('read');readUI('残り'+L.length+'枚。できたものから確かめられます');return;}
  c=L[0];now('read');readErr(c.err,function(){L.forEach(function(x){x.st='wait';});batchRead();batchNext();});}
function batchSet(st){var B=NB;if(B&&NW)B.L.forEach(function(x){if(x.id===NW.qid)x.st=st;});}
function batchEnd(){var B=NB,n=B.L.filter(function(c){return c.st==='later';}).length;NW={side:'f',step:'done'};stepUI();NB=null;waitLoad();
  $('n_w').innerHTML='<div class="ndone"><div class="nok">'+ic('check','lg')+'</div><b>'+(B.ok?B.ok+'枚を保存しました':'終わりました')+'</b>'+(n?'<div>あとにした'+n+'枚は、一覧の上の「続ける」から確かめられます。</div>':'')+'</div>';
  doneFoot();}

/* ---- 読み取り ---- */
function readUI(s){$('n_w').innerHTML='<div class="nread"><div class="nrimg"><span><img src="'+NW.f+'" alt=""><i class="nscan"></i></span>'+(NW.b?'<span><img src="'+NW.b+'" alt=""><i class="nscan"></i></span>':'')+'</div>'+
    '<b>文字を読み取っています…</b><small>'+s+'</small></div>';
  $('n_wf').innerHTML='<button type="button" class="btn sub" data-close>'+(NB?'あとで続ける':'やめる')+'</button>';}
/* 電波がないときなど。画像は残しておけるので、撮り直さなくてよい */
function readErr(m,again){
  $('n_w').innerHTML='<div class="nread err"><div class="npi">'+ic('alert','lg')+'</div><b>読み取りができませんでした</b><small>'+esc(m)+'</small>'+
    '<div class="npb"><button type="button" class="btn" id="n_rr">'+ic('refresh','sm')+'もう一度読み取る</button><button type="button" class="btn sub" id="n_lt">'+ic('clock','sm')+'あとで読み取る</button><button type="button" class="btn sub" id="n_hand">'+ic('edit','sm')+'手で入力する</button></div></div>';
  $('n_wf').innerHTML='<button type="button" class="btn sub" data-close>'+(NB?'閉じる（あとで続ける）':'やめる')+'</button>';
  $('n_rr').onclick=again;$('n_hand').onclick=function(){cardForm({f:{},engine:'',note:''});};
  $('n_lt').onclick=function(){var b=this;if(NB){cardAddClose();return;}b.disabled=true;
    qput([{id:qid(),f:NW.f,b:NW.b,thumb:NW.thumb}],function(ok){if(ok){cardAddClose();toast('画像をこの端末に残しました。電波のよい所で、一覧の上の「続ける」を押してください。');}
      else{b.disabled=false;toast('この端末に残せませんでした。もう一度読み取るか、手で入力してください。',true);}});};
}
function cardRead(){
  camStop();NW.step='read';stepUI();readUI((CARDAI?'AIで、':'')+'会社名・氏名・電話などを読み取って入れます（10秒ほど）');
  var w=NW;
  run('read',[{f:NW.f,b:NW.b||''}],function(r){
    if(NW!==w){run('cancel',[r.tmp],null,null,true);return;}
    NW.tmp=r.tmp;NW.res=r;cardForm({f:r.f,engine:r.engine,note:r.note});
  },function(e){if(NW===w)readErr(e.message,cardRead);},true);
}

/* 同じ人の名刺がもうあるか：メール・携帯・「氏名と会社」・氏名だけ の順に見る */
function dupFind(F){var dg=function(s){return String(s||'').replace(/\D/g,'');},n=nfk(F.name),f=function(g){return (CARDS||[]).filter(g)[0];},
  c=(F.email&&f(function(x){return nfk(x.email)===nfk(F.email)&&(!n||!x.name||nfk(x.name)===n);}))||(dg(F.mobile).length>9&&f(function(x){return dg(x.mobile)===dg(F.mobile);}))||
    (n&&f(function(x){return nfk(x.name)===n&&coKey(x.company)===coKey(F.company);}));
  if(c)return {c:c,same:true};
  c=n.length>1&&f(function(x){return nfk(x.name)===n;});return c?{c:c,same:false}:null;}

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
  var html='<div class="nform"><div class="nfimg">'+imgs+'</div><div class="nflds">'+ban+'<div id="nf_dup"></div>'+
    '<div class="nsec">名前と所属</div><div class="row">'+fld('name','氏名','例：山田 花子')+fld('kana','ふりがな','例：やまだ はなこ')+'</div>'+
    '<div class="row">'+fld('company','会社名','例：株式会社サンプル','','w',' list="nf_cos"')+'</div><datalist id="nf_cos">'+cos+'</datalist>'+
    '<div class="row">'+fld('dept','部署','例：営業部')+fld('title','役職','例：部長')+'</div>'+
    '<div class="nsec">連絡先</div><div class="row">'+fld('tel','電話','','tel')+fld('mobile','携帯','','tel')+'</div>'+
    '<div class="row">'+fld('fax','FAX','','tel')+fld('email','メール','','email','w')+'</div>'+
    '<div class="row">'+fld('zip','郵便番号','000-0000','','z')+fld('addr','住所','','','w')+'</div>'+
    '<div class="row">'+fld('url','ホームページ','','url','w')+'</div>'+
    '<div class="nsec">そのほか</div><div class="row"><label class="f">名刺をもらった日<input type="date" id="nf_date" value="'+esc(edit?c.date:(NB&&NB.date)||today())+'"></label>'+
      '<label class="f w">タグ（任意。「、」で区切る）<input id="nf_tags" value="'+esc(((edit?c.tags:NB&&NB.tags)||[]).join('、'))+'" placeholder="例：展示会、取引先" autocomplete="off"></label></div><div class="nchs" id="nf_tc"></div>'+
    '<label class="f" style="margin-top:10px">メモ（任意）<textarea id="nf_memo" placeholder="例：展示会で会った。見積もりの相談">'+esc(edit?c.memo:'')+'</textarea></label></div></div>';
  if(edit){
    openSheet({title:'名刺を直す',sub:esc(c.name||''),body:html,wide:true,foot:'<button type="button" class="btn sub" data-close>戻る</button><span class="nsp"></span><button type="button" class="btn" id="n_save">'+ic('check','sm')+'保存</button>'},function(){openCard(c.id);});
  }else{
    $('n_w').innerHTML=html;$('modal').querySelector('.sh-b').scrollTop=0;
    $('n_wf').innerHTML='<button type="button" class="btn sub" id="n_again">'+ic('camera','sm')+'撮り直す</button><span class="nsp"></span><button type="button" class="btn" id="n_save">'+ic('check','sm')+'保存する</button>';
    if(NB){var last=NB.L.filter(function(x){return x.st!=='done'&&x.st!=='later';}).length<2;
      $('n_wf').innerHTML='<button type="button" class="btn sub" id="n_again">あとで</button><button type="button" class="btn ghost" id="n_drop">外す</button><span class="nsp"></span><button type="button" class="btn" id="n_save">'+ic('check','sm')+(last?'保存する':'保存して次へ')+'</button>';
      var away=function(st){var t=NW.tmp,id=NW.qid;NW.tmp=null;batchSet(st);if(t)run('cancel',[t],null,null,true);if(st==='done')qdel(id);batchNext();};
      $('n_again').onclick=function(){away('later');};
      $('n_drop').onclick=function(){var w=NW;confirmDlg({title:'この画像を外しますか？',msg:'名刺には保存せず、この端末に残している画像も消します。',ok:'外す',danger:true},function(){if(NW===w)away('done');});};
    }else $('n_again').onclick=function(){var t=NW.tmp;NW.tmp=null;NW.res=null;if(t)run('cancel',[t],null,null,true);NW.side='f';NW.f=null;NW.b=null;NW.thumb='';nextCapture();};
  }
  var sl=$('n_save').innerHTML,tin=$('nf_tags'),tsp=function(){return tin.value.split(/[、,，]/).map(function(x){return x.trim();}).filter(Boolean);};
  var tdraw=function(){var h=tsp(),T=tagList().map(function(t){return t[0];});['取引先','展示会','紹介','知人'].forEach(function(t){if(T.length<6&&T.indexOf(t)<0)T.push(t);});
    $('nf_tc').innerHTML=T.slice(0,10).map(function(t){return chip(t,esc(t),h.indexOf(t)>=0);}).join('');};
  tdraw();tin.oninput=tdraw;
  $('nf_tc').onclick=function(e){var x=e.target.closest('[data-t]');if(!x)return;var t=x.getAttribute('data-t'),h=tsp(),i=h.indexOf(t);if(i>=0)h.splice(i,1);else h.push(t);tin.value=h.join('、');tdraw();};
  if(!edit){var dup=function(){var F={};['name','company','email','mobile'].forEach(function(k){F[k]=$('nf_'+k).value;});var d=dupFind(F),e=$('nf_dup'),id=d?d.c.id+d.same:'';if((e.getAttribute('data-id')||'')===id)return;e.setAttribute('data-id',id);
      e.innerHTML=d?'<div class="ndup"><button type="button" id="nf_dv" aria-label="前の名刺を大きく見る">'+thumbImg(d.c)+'</button><span><b>'+(d.same?'この人の名刺は、もうあります':'同じ名前の人がいます')+'</b><small>'+
        esc([d.c.name,d.c.title,d.c.company].filter(Boolean).join('・')+(d.c.date?'（'+dj(d.c.date)+'）':''))+'。'+(d.same?'このまま保存すると、もう1枚ふえます。':'会社が変わったのかもしれません。')+'</small></span></div>':'';
      if(d){loadThumbs(e);$('nf_dv').onclick=function(){if(THUMB[d.c.id])zoom(THUMB[d.c.id],'前の名刺');fullImg(d.c.id,'f',function(src){var z=$('dlg').querySelector('.nzoom img');if(z)z.src=src;});};}};
    ['name','company','email','mobile'].forEach(function(k){$('nf_'+k).addEventListener('input',dup);});dup();}
  $('n_save').onclick=function(){
    var b=this,g=function(k){var e=$('nf_'+k);return e?e.value.trim():'';},F={};
    ['name','kana','company','dept','title','tel','mobile','fax','email','zip','addr','url'].forEach(function(k){F[k]=g(k);});
    if(!F.name&&!F.company){toast('氏名か会社名を入れてください',true);$('nf_name').focus();return;}
    var d={f:F,date:g('date'),memo:g('memo'),tags:tsp()},w=edit?null:NW,B=NB;
    if(edit)d.id=c.id;else{d.tmp=w.tmp;d.engine=w.res?w.res.engine:'';d.thumb=w.thumb;d.tok=w.tok;if(!w.tmp)d.img={f:w.f,b:w.b||''};w.saving=true;}
    b.disabled=true;b.innerHTML=ic('refresh','sm')+'保存しています…';if($('n_again'))$('n_again').disabled=true;if($('n_drop'))$('n_drop').disabled=true;
    run('save',[d],function(r){var card=r.card;NBY[card.id]=card;
      if(w&&w.thumb){THUMB[card.id]=w.thumb;var m={};m[card.id]=w.thumb;tput(m);}
      if(!CARDS)CARDS=[];
      var i=-1;CARDS.forEach(function(x,j){if(x.id===card.id)i=j;});if(i>=0)CARDS[i]=card;else CARDS.unshift(card);
      putBoot();draw();
      if(edit){toast('名刺を保存しました');if($('n_save')===b)openCard(card.id);}
      else{w.saving=false;w.saved=true;qdel(w.qid);
        if(NW!==w||!$('n_w'))toast('名刺を保存しました');
        else if(B){B.ok++;B.tags=card.tags;B.date=d.date;batchSet('done');toast((card.name||card.company)+'を保存しました');batchNext();}
        else cardDone(card,r.path);}
    },function(){
      if(w){w.saving=false;if(NW!==w){if(w.tmp)run('cancel',[w.tmp],null,null,true);return;}}
      if($('n_again'))$('n_again').disabled=false;if($('n_drop'))$('n_drop').disabled=false;b.disabled=false;b.innerHTML=sl;});};
}
function cardDone(c,path){
  NW.step='done';stepUI();
  $('n_w').innerHTML='<div class="ndone"><div class="nok">'+ic('check','lg')+'</div><b>保存しました</b>'+
    '<div class="ndc">'+(THUMB[c.id]?'<img src="'+THUMB[c.id]+'" alt="">':'')+'<div><b>'+esc(c.name||'名前なし')+'</b><small>'+esc([c.title,c.company].filter(Boolean).join('・'))+'</small></div></div>'+
    '<div class="npath">'+ic('folder','sm')+'<span>'+esc(path)+'</span></div></div>';
  doneFoot();
}
function doneFoot(){
  $('n_wf').innerHTML='<button type="button" class="btn sub" data-close>閉じる</button><span class="nsp"></span><button type="button" class="btn" id="n_more">'+ic('camera','sm')+'続けてもう1枚</button>';
  $('n_more').onclick=function(){var v=!!NW.vert;NW={side:'f',step:'cap',f:null,b:null,tmp:null,res:null,vert:v,thumb:''};nextCapture();};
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
  var L=e.dataTransfer.files;if(L&&L.length)filesIn(L);});

/* ---- キーボード（パソコン）：/ で探す、N で追加、← → で前後の名刺 ---- */
document.addEventListener('keydown',function(e){if(!ON||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||$('dlg').firstChild)return;
  if(e.target&&/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName))return;
  if($('modal').firstChild){var n=$('modal').querySelectorAll('[data-nav]'),b=e.key==='ArrowLeft'?n[0]:e.key==='ArrowRight'?n[1]:null;if(b&&!b.disabled){e.preventDefault();b.click();}return;}
  if(e.key==='/'&&$('n_q')){e.preventDefault();$('n_q').focus();$('n_q').select();}
  else if(e.key==='n'||e.key==='N'){e.preventDefault();openCardAdd();}});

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
