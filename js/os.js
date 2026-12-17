/* Window manager: windows, dock, desktop icons, menu bar */
(function(){
  var body=document.body,desk=document.getElementById('desktop');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small={get matches(){return document.documentElement.classList.contains('phone')}};
  var MENU=30,z=20;
  function setURL(a,b,url){try{history.replaceState(null,'',url)}catch(e){}}
  var wins={};document.querySelectorAll('.win').forEach(function(w){wins[w.dataset.app]=w});
  var dockBtns={};document.querySelectorAll('.dock [data-open]').forEach(function(b){dockBtns[b.dataset.open]=b});

  function region(){
    var W=innerWidth,iw=0,ic=document.querySelector('.desk-icons');
    if(ic&&getComputedStyle(ic).display!=='none'&&!small.matches)iw=W-ic.getBoundingClientRect().left+6;
    var dt=document.querySelector('.dock-inner').getBoundingClientRect().top;
    return {x:16,y:MENU+14,w:Math.max(320,W-iw-32),h:Math.max(300,dt-MENU-30)};
  }
  var cascade=0,PREF={experience:840,skills:920,education:880,contact:580};
  function rectFor(app){
    var R=region(),wide=R.w>=1000,aw=Math.min(470,Math.round(R.w*.38));
    if(app==='about')return wide?{x:R.x,y:R.y,w:aw}:{x:R.x+24,y:R.y+24,w:Math.min(470,R.w-48)};
    if(app==='projects')return wide?{x:R.x+aw+16,y:R.y,w:R.w-aw-16,h:R.h}:{x:R.x,y:R.y,w:R.w,h:R.h};
    var w=Math.min(PREF[app],R.w),off=(cascade++%4)*26;
    var r={x:R.x+Math.max(0,(R.w-w)/2-39)+off,y:R.y+off,w:w};
    if(app!=='contact')r.h=R.h-off;
    return r;
  }
  function place(w){
    var g=rectFor(w.dataset.app);
    w.style.left=Math.round(g.x)+'px';w.style.top=Math.round(g.y)+'px';w.style.width=Math.round(g.w)+'px';w.style.height=g.h?Math.round(g.h)+'px':'';
    w.style.maxHeight=small.matches?'':region().h+'px';
  }
  function clampAll(){
    if(body.classList.contains('page-mode')||small.matches)return;var R=region();
    Object.keys(wins).forEach(function(k){var w=wins[k];if(w.hidden)return;
      w.style.maxHeight=R.h+'px';
      if(w.offsetWidth>R.w)w.style.width=R.w+'px';
      var x=Math.min(Math.max(w.offsetLeft,R.x-w.offsetWidth+120),R.x+R.w-120),y=Math.min(Math.max(w.offsetTop,R.y-14),R.y+R.h-60);
      w.style.left=x+'px';w.style.top=y+'px'});
  }
  var crt;addEventListener('resize',function(){clearTimeout(crt);crt=setTimeout(clampAll,120)});
  function front(w){
    z+=1;w.style.zIndex=z;
    Object.keys(wins).forEach(function(k){wins[k].classList.toggle('is-front',wins[k]===w)});
    Object.keys(dockBtns).forEach(function(k){dockBtns[k].classList.toggle('is-front',wins[k]===w)});
  }
  function open(app,opts){
    var w=wins[app];if(!w)return;opts=opts||{};
    var was=!w.hidden&&!w.classList.contains('is-min');
    if(w.hidden&&!body.classList.contains('page-mode'))place(w);w.hidden=false;w.classList.remove('is-min');
    if(!was&&!reduce&&!body.classList.contains('page-mode')){w.classList.add('is-opening');setTimeout(function(){w.classList.remove('is-opening')},220)}
    if(dockBtns[app])dockBtns[app].classList.add('is-open');
    front(w);
    if(body.classList.contains('page-mode'))w.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
    else if(opts.focus!==false)w.querySelector('.win-title').focus({preventScroll:true});
    dispatchEvent(new Event('os:layout'));
    if(!opts.silent)setURL(null,'','#'+app);
  }
  function close(w){w.hidden=true;w.classList.remove('is-min','is-zoomed');var b=dockBtns[w.dataset.app];if(b)b.classList.remove('is-open','is-front');setURL(null,'',location.pathname)}
  function minimize(w){
    var b=dockBtns[w.dataset.app];if(reduce||!b){w.classList.add('is-min');return}
    var r=w.getBoundingClientRect(),d=b.getBoundingClientRect();
    w.style.setProperty('--min-x',(d.left+d.width/2-(r.left+r.width/2))+'px');w.style.setProperty('--min-y',(d.top-(r.top+r.height/2))+'px');
    w.classList.add('is-min');
  }
  function zoom(w){w.classList.toggle('is-zoomed');dispatchEvent(new Event('os:layout'))}
  window.OS={open:open,reveal:function(el){var w=el.closest('.win');if(w)open(w.dataset.app,{silent:true,focus:false})}};

  /* window chrome */
  Object.keys(wins).forEach(function(k){
    var w=wins[k],bar=w.querySelector('.win-bar');
    w.addEventListener('pointerdown',function(){if(!w.classList.contains('is-front'))front(w)});
    w.querySelector('.l-close').addEventListener('click',function(){close(w)});
    var bk=w.querySelector('.win-back');if(bk)bk.addEventListener('click',function(){close(w)});
    w.querySelector('.l-min').addEventListener('click',function(){minimize(w)});
    w.querySelector('.l-zoom').addEventListener('click',function(){zoom(w)});
    bar.addEventListener('dblclick',function(e){if(!e.target.closest('button'))zoom(w)});
    var sx,sy,ox,oy,drag=false;
    bar.addEventListener('pointerdown',function(e){
      if(e.button!==0||e.target.closest('button')||small.matches||body.classList.contains('page-mode')||w.classList.contains('is-zoomed'))return;
      drag=true;sx=e.clientX;sy=e.clientY;ox=w.offsetLeft;oy=w.offsetTop;bar.setPointerCapture(e.pointerId);w.classList.add('is-dragging')});
    bar.addEventListener('pointermove',function(e){if(!drag)return;
      var nx=ox+e.clientX-sx,ny=oy+e.clientY-sy;
      nx=Math.max(-w.offsetWidth+120,Math.min(innerWidth-120,nx));ny=Math.max(MENU,Math.min(innerHeight-60,ny));
      w.style.left=nx+'px';w.style.top=ny+'px'});
    bar.addEventListener('pointerup',function(){drag=false;w.classList.remove('is-dragging')});
    w.addEventListener('keydown',function(e){if(e.key==='Escape'&&!body.classList.contains('page-mode'))close(w)});
  });

  /* dock */
  function home(){Object.keys(wins).forEach(function(k){if(k!=='about'&&!wins[k].hidden)close(wins[k])});desk.scrollTo({top:0,behavior:reduce?'auto':'smooth'})}
  Object.keys(dockBtns).forEach(function(k){dockBtns[k].addEventListener('click',function(){
    if(small.matches&&k==='about'&&!body.classList.contains('page-mode')){home();return}
    var w=wins[k];if(!w.hidden&&!w.classList.contains('is-min')&&w.classList.contains('is-front')&&!body.classList.contains('page-mode'))minimize(w);else open(k)})});
  var dock=document.querySelector('.dock-inner'),items=dock.querySelectorAll('.dock-item');
  if(!reduce){
    dock.addEventListener('pointermove',function(e){if(e.pointerType!=='mouse')return;items.forEach(function(it){
      var r=it.getBoundingClientRect(),d=Math.abs(e.clientX-(r.left+r.width/2)),s=1+.45*Math.max(0,1-d/150);it.style.setProperty('--s',s.toFixed(3))})});
    dock.addEventListener('pointerleave',function(){items.forEach(function(it){it.style.setProperty('--s',1)})});
  }

  /* menu bar and in-page links */
  document.addEventListener('click',function(e){
    var a=e.target.closest('a[href^="#"]');if(!a)return;var id=a.getAttribute('href').slice(1);
    if(wins[id]){e.preventDefault();if(small.matches&&id==='about'&&!body.classList.contains('page-mode'))home();else open(id)}
  });
  document.querySelectorAll('.desk-icon[data-go]').forEach(function(ic){ic.addEventListener('click',function(){
    var t=document.getElementById(ic.dataset.go);if(!t)return;
    if(t.classList.contains('card')&&t.hidden){var all=document.querySelector('.filters button[data-f="all"]');if(all)all.click()}
    open('projects',{silent:true});
    setTimeout(function(){t.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash')},60)})});

  var wpBtn=document.getElementById('wp-toggle');
  function wpLabel(){var m=window.Wallpaper?Wallpaper.get():'film';wpBtn.querySelector('span').textContent=m==='film'?'Thin film':'Graphene';wpBtn.setAttribute('aria-label','Wallpaper: '+(m==='film'?'thin film':'graphene')+'. Click to switch.')}
  wpBtn.addEventListener('click',function(){Wallpaper.set(Wallpaper.get()==='film'?'lattice':'film');wpLabel()});wpLabel();

  var pageBtn=document.getElementById('page-toggle');
  var saved=null;
  function snapshot(){
    return Object.keys(wins).filter(function(k){return !wins[k].hidden}).map(function(k){var w=wins[k];
      return {app:k,l:w.style.left,t:w.style.top,w:w.style.width,h:w.style.height,z:+w.style.zIndex||0,min:w.classList.contains('is-min'),zoom:w.classList.contains('is-zoomed')}});
  }
  function restore(list){
    list.sort(function(a,b){return a.z-b.z}).forEach(function(s){var w=wins[s.app];
      w.hidden=false;w.style.left=s.l;w.style.top=s.t;w.style.width=s.w;w.style.height=s.h;
      w.classList.toggle('is-zoomed',s.zoom);if(dockBtns[s.app])dockBtns[s.app].classList.add('is-open');
      if(s.min)w.classList.add('is-min');else front(w)});
    clampAll();
  }
  function setPage(on){
    var was=body.classList.contains('page-mode');
    if(on&&!was)saved=snapshot();
    body.classList.toggle('page-mode',on);pageBtn.setAttribute('aria-pressed',on);pageBtn.querySelector('span').textContent=on?'Desktop view':'View as page';
    try{localStorage.setItem('page',on?'1':'')}catch(e){}
    if(on)Object.keys(wins).forEach(function(k){wins[k].hidden=false;if(dockBtns[k])dockBtns[k].classList.add('is-open')});
    else{
      scrollTo(0,0);
      Object.keys(wins).forEach(function(k){wins[k].hidden=true;if(dockBtns[k])dockBtns[k].classList.remove('is-open','is-front')});
      saved=null;firstView();
    }
    dispatchEvent(new Event('os:layout'));
  }
  pageBtn.addEventListener('click',function(){setPage(!body.classList.contains('page-mode'))});

  var clock=document.getElementById('clock');
  function tick(){var d=new Date();clock.textContent=d.toLocaleDateString(undefined,{weekday:'short',month:'short',day:'numeric'})+'  '+d.toLocaleTimeString(undefined,{hour:'numeric',minute:'2-digit'})}
  tick();setInterval(tick,30000);

  /* project filters */
  var fb=document.querySelectorAll('.filters button'),cards=document.querySelectorAll('.card');
  fb.forEach(function(b){b.addEventListener('click',function(){var f=b.dataset.f;
    fb.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});
    cards.forEach(function(c){c.hidden=!(f==='all'||c.dataset.k===f)})})});

  /* first view: a tidy arrangement */
  function firstView(){
    open('about',{silent:true,focus:false});
    setURL(null,'',location.pathname);
  }
  /* first view */
  var pm=false;try{pm=localStorage.getItem('page')==='1'}catch(e){}
  var start=location.hash.slice(1);
  if(pm)setPage(true);
  else{firstView();if(wins[start]&&start!=='about'&&start!=='projects')open(start,{silent:true,focus:false})}
  /* skills: periodic table */
  (function(){
    var pt=document.querySelector('.ptable');if(!pt)return;
    var key=pt.querySelector('.pt-key'),ke=key.querySelector('.key-el'),els=pt.querySelectorAll('.el'),legs=document.querySelectorAll('.leg'),FAM={};
    legs.forEach(function(l){FAM[l.dataset.fam]={h:l.querySelector('h3').textContent,n:l.querySelector('.note').textContent,cw:l.classList.contains('cw')}});
    function show(el){
      els.forEach(function(e){e.classList.toggle('is-on',e===el)});
      var f=FAM[el.dataset.fam];key.style.setProperty('--kc',getComputedStyle(el).getPropertyValue('--fc'));ke.classList.toggle('cw',f.cw);
      ke.querySelector('.el-n').textContent=el.dataset.n;ke.querySelector('.el-s').textContent=el.dataset.sym;
      key.querySelector('.key-name').textContent=el.querySelector('.el-name').textContent;key.querySelector('.key-fam').textContent=f.h+'. '+f.n;
    }
    els.forEach(function(e){['pointerenter','focus','click'].forEach(function(ev){e.addEventListener(ev,function(){show(e)})})});
    show(els[0]);
    legs.forEach(function(l){l.addEventListener('click',function(){
      var on=l.getAttribute('aria-pressed')!=='true';
      legs.forEach(function(x){x.setAttribute('aria-pressed',x===l&&on?'true':'false')});
      pt.classList.toggle('dim',on);els.forEach(function(e){e.classList.toggle('match',on&&e.dataset.fam===l.dataset.fam)});
      if(on){var first=pt.querySelector('.el[data-fam="'+l.dataset.fam+'"]');if(first)show(first)}
    })});
  })();
  addEventListener('os:device',function(){if(body.classList.contains('page-mode'))return;Object.keys(wins).forEach(function(k){close(wins[k])});cascade=0;firstView()});
  body.classList.add('is-ready');
})();
