/* ---------- shared helpers ---------- */
var D=JSON.parse(document.getElementById('chart-data').textContent);
var NS='http://www.w3.org/2000/svg';
function el(tag,attrs,parent){var n=document.createElementNS(NS,tag);for(var k in attrs)n.setAttribute(k,attrs[k]);if(parent)parent.appendChild(n);return n}
function txt(s,attrs,parent){var n=el('text',attrs,parent);n.textContent=s;return n}
function tipAt(box,html,x,y){var t=box.querySelector('.tip');t.innerHTML=html;t.hidden=false;
  var bw=box.clientWidth,tw=t.offsetWidth;t.style.left=Math.max(6,Math.min(bw-tw-6,x+12))+'px';t.style.top=Math.max(6,y-t.offsetHeight-10)+'px'}
function tipOff(box){box.querySelector('.tip').hidden=true}
function svgPoint(svg,e){var r=svg.getBoundingClientRect(),vb=svg.viewBox.baseVal;return [(e.clientX-r.left)*vb.width/r.width,(e.clientY-r.top)*vb.height/r.height,e.clientX-svg.closest('.chartwrap').getBoundingClientRect().left,e.clientY-svg.closest('.chartwrap').getBoundingClientRect().top]}
function seg(box,cb){var bs=box.querySelectorAll('.seg button[data-v]');bs.forEach(function(b){b.addEventListener('click',function(){bs.forEach(function(x){x.setAttribute('aria-pressed',x===b?'true':'false')});cb(b.dataset.v)})})}

/* ---------- SECOM chart ---------- */
(function(){
  var box=document.getElementById('secom-chart'),svg=box.querySelector('svg'),W=400,H=270,l=34,r=10,t=14,b=40,y0=.4,y1=.8;
  function Y(v){return H-b-(v-y0)/(y1-y0)*(H-t-b)}
  [.4,.5,.6,.7,.8].forEach(function(v){el('line',{x1:l,x2:W-r,y1:Y(v),y2:Y(v),stroke:'var(--line)','stroke-width':.6},svg);txt(v.toFixed(1),{x:l-5,y:Y(v)+3,'text-anchor':'end','font-size':10,fill:'var(--mute)'},svg)});
  el('line',{x1:l,x2:W-r,y1:Y(.5),y2:Y(.5),stroke:'var(--mute)','stroke-dasharray':'4 3'},svg);
  var gw=(W-l-r)/3,bw=36,bars=[];
  D.secom.forEach(function(m,i){
    var cx=l+gw*i+gw/2;
    [[m[1],'rand','var(--mute)',.6,'Random 5-fold split'],[m[2],'time','var(--dot)',1,'Train early, test late']].forEach(function(s,j){
      var x=cx-bw-3+j*(bw+6),g=el('g',{'class':'sbar '+s[1],tabindex:0,role:'img','aria-label':m[0]+', '+s[4]+': ROC-AUC '+s[0].toFixed(3)},svg);
      el('rect',{x:x,y:Y(s[0]),width:bw,height:Y(y0)-Y(s[0]),rx:2,fill:s[2],'fill-opacity':s[3]},g);
      txt(s[0].toFixed(2),{x:x+bw/2,y:Y(s[0])-4,'text-anchor':'middle','font-size':10,fill:'var(--ink)'},g);
      g.dataset.tip='<b>'+m[0]+'</b><br>'+s[4]+'<br>ROC-AUC '+s[0].toFixed(3)+(j?'<br>PR-AUC '+m[3].toFixed(3)+' (no-skill 0.055)':'');
      bars.push(g);
    });
    txt(m[0],{x:cx,y:H-b+15,'text-anchor':'middle','font-size':10.5,fill:'var(--mute)'},svg);
  });
  txt('Test ROC-AUC. Dashed line is chance (0.5).',{x:(W+l)/2,y:H-8,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},svg);
  bars.forEach(function(g){
    function show(e){var q=e.clientX!=null&&e.type!=='focus'?svgPoint(svg,e):null;var rb=g.getBoundingClientRect(),sb=box.getBoundingClientRect();
      tipAt(box,g.dataset.tip,q?q[2]:rb.left-sb.left+rb.width/2,q?q[3]:rb.top-sb.top)}
    g.addEventListener('pointermove',show);g.addEventListener('focus',show);
    g.addEventListener('pointerleave',function(){tipOff(box)});g.addEventListener('blur',function(){tipOff(box)});
  });
  var note=box.querySelector('.chart-note');
  var notes={both:'A random split mixes future runs into training and scores 0.10 to 0.20 higher.',rand:'Random 5-fold split: ROC-AUC 0.69 to 0.75. Looks decent, but it leaks future runs into training.',time:'Trained on the 1,096 earliest runs, tested on the 471 latest: ROC-AUC 0.55 to 0.61.'};
  seg(box,function(v){svg.classList.toggle('only-rand',v==='rand');svg.classList.toggle('only-time',v==='time');note.textContent=notes[v]});
})();

/* ---------- cohesive energy chart ---------- */
(function(){
  var box=document.getElementById('coh-chart'),svg=box.querySelector('svg'),note=box.querySelector('.chart-note');
  var W=400,H=270,pts=[],mode='parity',showOut=true;
  function clear(){while(svg.firstChild)svg.removeChild(svg.firstChild)}
  function parity(){
    clear();var l=34,r=10,t=10,b=30,lo=-9,hi=.5;
    function X(v){return l+(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*(W-l-r)}
    function Y(v){return H-b-(Math.max(lo,Math.min(hi,v))-lo)/(hi-lo)*(H-t-b)}
    [-8,-6,-4,-2,0].forEach(function(v){
      el('line',{x1:X(v),x2:X(v),y1:t,y2:H-b,stroke:'var(--line)','stroke-width':.6},svg);el('line',{x1:l,x2:W-r,y1:Y(v),y2:Y(v),stroke:'var(--line)','stroke-width':.6},svg);
      txt(v,{x:X(v),y:H-b+13,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},svg);txt(v,{x:l-5,y:Y(v)+3,'text-anchor':'end','font-size':10,fill:'var(--mute)'},svg)});
    el('line',{x1:X(lo),y1:Y(lo),x2:X(hi),y2:Y(hi),stroke:'var(--mute)','stroke-dasharray':'4 3'},svg);
    txt('DFT cohesive energy (eV/atom)',{x:(W+l)/2,y:H-3,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},svg);
    txt('Predicted',{x:l+6,y:t+12,'font-size':10,fill:'var(--mute)'},svg);
    var gN=el('g',{fill:'var(--glow)','fill-opacity':.45},svg),gF=el('g',{fill:'none',stroke:'var(--dot)','stroke-width':1,'class':'outliers'},svg);
    if(!showOut)gF.setAttribute('opacity','.15');
    pts=D.parity.map(function(p){var x=X(p[1]),y=Y(p[2]);el('circle',{cx:x.toFixed(1),cy:y.toFixed(1),r:p[3]?2.4:1.3},p[3]?gF:gN);return [x,y,p]});
    var ring=el('circle',{r:5,fill:'none',stroke:'var(--ink)','stroke-width':1.5,opacity:0},svg);
    svg.onpointermove=function(e){var q=svgPoint(svg,e),best=null,bd=100;
      for(var i=0;i<pts.length;i++){var dx=pts[i][0]-q[0],dy=pts[i][1]-q[1],d=dx*dx+dy*dy;if(d<bd){bd=d;best=pts[i]}}
      if(!best){ring.setAttribute('opacity',0);tipOff(box);return}
      ring.setAttribute('cx',best[0]);ring.setAttribute('cy',best[1]);ring.setAttribute('opacity',1);
      var p=best[2];tipAt(box,'<b>'+p[0]+'</b><br>DFT '+p[1].toFixed(2)+' eV/atom<br>Predicted '+p[2].toFixed(2)+' eV/atom'+(p[3]?'<br><span class="flag">Flagged outlier</span>':''),q[2],q[3])};
    svg.onpointerleave=function(){ring.setAttribute('opacity',0);tipOff(box)};
    note.textContent='R² 0.949, MAE 0.161 eV/atom. Hover a point to see the compound. A sample of the 12,080 validation compounds is shown.';
  }
  function models(){
    clear();svg.onpointermove=svg.onpointerleave=null;tipOff(box);
    var l=150,r=46,t=8,rowH=(H-t-26)/D.models.length,max=.5;
    function X(v){return l+v/max*(W-l-r)}
    [0,.1,.2,.3,.4,.5].forEach(function(v){el('line',{x1:X(v),x2:X(v),y1:t,y2:H-24,stroke:'var(--line)','stroke-width':.6},svg);txt(v.toFixed(1),{x:X(v),y:H-12,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},svg)});
    D.models.forEach(function(m,i){
      var y=t+i*rowH,best=i===D.models.length-1,g=el('g',{tabindex:0,role:'img','aria-label':m[0]+': MAE '+m[2]+' eV/atom, R² '+m[1]},svg);
      txt(m[0],{x:l-8,y:y+rowH/2+3.5,'text-anchor':'end','font-size':10.5,fill:best?'var(--ink)':'var(--mute)','font-weight':best?600:400},g);
      el('rect',{x:l,y:y+rowH*.2,width:X(m[2])-l,height:rowH*.6,rx:2,fill:best?'var(--dot)':'var(--glow)','fill-opacity':best?1:.45},g);
      txt(m[2].toFixed(3),{x:X(m[2])+5,y:y+rowH/2+3.5,'font-size':10,fill:'var(--ink)'},g);
      function show(e){var sb=box.getBoundingClientRect(),rb=g.getBoundingClientRect();tipAt(box,'<b>'+m[0]+'</b><br>MAE '+m[2].toFixed(3)+' eV/atom<br>R² '+m[1].toFixed(3),e.clientX?e.clientX-sb.left:rb.left-sb.left+60,e.clientY?e.clientY-sb.top:rb.top-sb.top)}
      g.addEventListener('pointermove',show);g.addEventListener('focus',show);g.addEventListener('pointerleave',function(){tipOff(box)});g.addEventListener('blur',function(){tipOff(box)});
    });
    txt('Mean absolute error (eV/atom), lower is better',{x:(W+l-r)/2+20,y:H-1,'text-anchor':'middle','font-size':10,fill:'var(--mute)'},svg);
    note.textContent='Same 12,080 held-out compounds for every model. Best: PyTorch MLP tuned with Optuna, 35% lower error than my original MLP.';
  }
  seg(box,function(v){mode=v;v==='parity'?parity():models();box.querySelector('.out-toggle').hidden=v!=='parity'});
  var ot=box.querySelector('.out-toggle');
  ot.addEventListener('click',function(){showOut=!showOut;ot.setAttribute('aria-pressed',showOut);var g=svg.querySelector('.outliers');if(g)g.setAttribute('opacity',showOut?1:.15)});
  parity();
})();

/* ---------- career timeline ---------- */
(function(){
  var host=document.getElementById('timeline');if(!host)return;
  var items=[
    ['Research','NanoBioElectronics Laboratory','2026-03','now','exp-nanobio'],
    ['Research','Solar Energy Innovation Laboratory','2025-07','2026-06','exp-solar'],
    ['Research','Thin Film Transistor Materials Research Laboratory','2025-08','2026-01','exp-tft'],
    ['Industry','SetPoint Medical, Systems Engineering Intern','2023-06','2023-08','exp-setpoint'],
    ['Industry','Aditya Birla Group, Project Management Intern','2024-07','2024-09','exp-aditya'],
    ['Projects','Magnetic Nanobots','2023-03','2023-06','p-nanobots'],
    ['Projects','Flexible Rechargeable Battery','2023-12','2024-03','p-battery'],
    ['Projects','Stretchable Light-Emitting Capacitor','2024-03','2024-06','p-slec'],
    ['Projects','Aerospace Material Optimization','2024-09','2024-12','p-aero'],
    ['Projects','PbS-Graphene Air Pollution Detector','2025-01','2025-06','p-pbs'],
    ['Projects','Cohesive Energy Prediction (class project)','2025-03','2025-06','p-cohesive'],
    ['Projects','Cohesive Energy Prediction (extension)','2026-12','now','p-cohesive'],
    ['Projects','Semiconductor Fab Fault Detection','2026-12','now','p-secom']
  ];
  var start=2023+2/12,end=2027+1/12;
  function v(s){if(s==='now')return 2026+12/12;var p=s.split('-');return +p[0]+(+p[1]-1)/12}
  function vEnd(s){return s==='now'?end-0.02:v(s)+1/12}
  function pct(x){return ((x-start)/(end-start)*100).toFixed(3)+'%'}
  var M=['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  function lab(s){if(s==='now')return 'Present';var p=s.split('-');return M[+p[1]-1]+' '+p[0]}
  var groups={};items.forEach(function(it){(groups[it[0]]=groups[it[0]]||[]).push(it)});
  var html='<div class="tl-axis">';for(var y=2024;y<=2026;y++)html+='<span style="left:'+pct(y)+'">'+y+'</span>';html+='</div>';
  ['Research','Industry','Projects'].forEach(function(gname){
    var lanes=[];groups[gname].sort(function(a,b){return v(a[2])-v(b[2])}).forEach(function(it){
      var s=v(it[2]),e=vEnd(it[3]),L=0;while(lanes[L]!=null&&lanes[L]>s+.001)L++;lanes[L]=e;it.lane=L;it.s=s;it.e=e});
    html+='<div class="tl-group"><div class="tl-name">'+gname+'</div><div class="tl-lanes" style="height:'+(lanes.length*1.9)+'rem">';
    for(var yy=2024;yy<=2026;yy++)html+='<i class="tl-grid" style="left:'+pct(yy)+'"></i>';
    groups[gname].forEach(function(it){
      var now=it[3]==='now';
      html+='<button type="button" class="tl-bar '+gname.toLowerCase()+(now?' now':'')+'" data-go="'+it[4]+'" style="left:'+pct(it.s)+';width:calc('+pct(it.e)+' - '+pct(it.s)+');top:'+(it.lane*1.9)+'rem" aria-label="'+it[1]+', '+lab(it[2])+' to '+lab(it[3])+'"><span>'+it[1]+'</span><em>'+lab(it[2])+' – '+lab(it[3])+'</em></button>';
    });
    html+='</div></div>';
  });
  host.innerHTML=html;
  function fit(){host.querySelectorAll('.tl-bar').forEach(function(b){var s=b.querySelector('span');b.classList.toggle('narrow',b.clientWidth<44)})}
  fit();addEventListener('resize',fit);addEventListener('os:layout',function(){requestAnimationFrame(fit)});host.scrollLeft=host.scrollWidth;
  var cap=document.getElementById('tl-cap'),def=cap.textContent;
  function sh(e){var b=e.target.closest('.tl-bar');cap.textContent=b?b.getAttribute('aria-label'):def}
  host.addEventListener('pointerover',sh);host.addEventListener('focusin',sh);
  host.addEventListener('pointerleave',function(){cap.textContent=def});
  host.addEventListener('click',function(e){var b=e.target.closest('.tl-bar');if(!b)return;var t=document.getElementById(b.dataset.go);if(!t)return;
    if(t.classList.contains('card')&&t.hidden){var all=document.querySelector('.filters button[data-f="all"]');if(all)all.click()}
    if(window.OS)OS.reveal(t);
    t.scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth',block:'center'});
    t.classList.remove('flash');void t.offsetWidth;t.classList.add('flash');
    var f=t.querySelector('h3');if(f){f.setAttribute('tabindex','-1');setTimeout(function(){f.focus({preventScroll:true})},500)}});
})();
