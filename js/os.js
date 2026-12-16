/* Window manager: windows, dock, desktop icons, menu bar */
(function(){
  var body=document.body,desk=document.getElementById('desktop');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var small=matchMedia('(max-width: 760px)');
  var MENU=30,z=20;
  var wins={};document.querySelectorAll('.win').forEach(function(w){wins[w.dataset.app]=w});
  var dockBtns={};document.querySelectorAll('.dock [data-open]').forEach(function(b){dockBtns[b.dataset.open]=b});

  function layout(app){
    var W=innerWidth,H=innerHeight,g={
      about:{x:40,y:58,w:500},
      projects:{x:570,y:46,w:Math.min(940,W-570-140),h:H-150},
      experience:{x:110,y:70,w:780,h:H-170},
      skills:{x:180,y:90,w:760,h:H-200},
      education:{x:240,y:110,w:720},
      contact:{x:300,y:130,w:600}
    }[app];
    g.w=Math.max(360,Math.min(g.w,W-40));g.x=Math.max(16,Math.min(g.x,W-g.w-16));
    if(g.h)g.h=Math.max(360,Math.min(g.h,H-MENU-110));
    return g;
  }
  function place(w){
    if(w.dataset.placed)return;var g=layout(w.dataset.app);
    w.style.left=g.x+'px';w.style.top=g.y+'px';w.style.width=g.w+'px';if(g.h)w.style.height=g.h+'px';
    w.dataset.placed=1;
  }
  function front(w){
    z+=1;w.style.zIndex=z;
    Object.keys(wins).forEach(function(k){wins[k].classList.toggle('is-front',wins[k]===w)});
    Object.keys(dockBtns).forEach(function(k){dockBtns[k].classList.toggle('is-front',wins[k]===w)});
  }
  function open(app,opts){
    var w=wins[app];if(!w)return;opts=opts||{};
    var was=!w.hidden&&!w.classList.contains('is-min');
    place(w);w.hidden=false;w.classList.remove('is-min');
    if(!was&&!reduce&&!body.classList.contains('page-mode')){w.classList.add('is-opening');setTimeout(function(){w.classList.remove('is-opening')},220)}
    if(dockBtns[app])dockBtns[app].classList.add('is-open');
    front(w);
    if(body.classList.contains('page-mode'))w.scrollIntoView({behavior:reduce?'auto':'smooth',block:'start'});
    else if(opts.focus!==false)w.querySelector('.win-title').focus({preventScroll:true});
    dispatchEvent(new Event('os:layout'));
    if(!opts.silent)history.replaceState(null,'','#'+app);
  }
  function close(w){w.hidden=true;w.classList.remove('is-min','is-zoomed');var b=dockBtns[w.dataset.app];if(b)b.classList.remove('is-open','is-front');history.replaceState(null,'',location.pathname)}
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
  Object.keys(dockBtns).forEach(function(k){dockBtns[k].addEventListener('click',function(){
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
    if(wins[id]){e.preventDefault();open(id)}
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
  function setPage(on){
    body.classList.toggle('page-mode',on);pageBtn.setAttribute('aria-pressed',on);pageBtn.querySelector('span').textContent=on?'Desktop view':'View as page';
    try{localStorage.setItem('page',on?'1':'')}catch(e){}
    if(on)Object.keys(wins).forEach(function(k){wins[k].hidden=false;wins[k].classList.remove('is-min','is-zoomed');if(dockBtns[k])dockBtns[k].classList.add('is-open')});
    else{Object.keys(wins).forEach(function(k){if(k!=='about'&&k!=='projects')close(wins[k])});open('about',{silent:true,focus:false});if(!small.matches)open('projects',{silent:true,focus:false})}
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

  /* first view */
  var pm=false;try{pm=localStorage.getItem('page')==='1'}catch(e){}
  var start=location.hash.slice(1);
  if(pm)setPage(true);
  else{
    open('about',{silent:true,focus:false});
    if(!small.matches)open('projects',{silent:true,focus:false});
    if(wins[start])open(start,{silent:true,focus:false});
  }
  body.classList.add('is-ready');
})();
