/* Desktop wallpaper: thin-film interference (SiO2 on Si) or graphene lattice */
(function(){
  var cv=document.getElementById('wallpaper'),cx=cv.getContext('2d');
  var reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var mode='film';try{mode=localStorage.getItem('wp')||'film'}catch(e){}
  var W,H,dpr,mx=-1e4,my=-1e4,tx=-1e4,ty=-1e4,drops=[],running=false;

  /* ---- thin film: colour lookup by oxide thickness (nm) ---- */
  // two-beam interference, SiO2 (n=1.46) on Si (n~3.9), averaged over a few wavelengths per channel
  var LUT=new Uint8ClampedArray(1601*3);
  (function(){
    var n1=1.46,r1=(1-n1)/(1+n1),r2=(n1-3.9)/(n1+3.9),base=[14,20,38];
    var ch=[[580,600,620,645,670],[510,525,545,560,575],[430,450,465,480,495]];
    for(var d=0;d<=1600;d++){
      var rgb=[];
      for(var c=0;c<3;c++){var acc=0;
        for(var k=0;k<5;k++){var ph=4*Math.PI*n1*d/ch[c][k];acc+=r1*r1+r2*r2+2*r1*r2*Math.cos(ph)}
        rgb.push(Math.min(1,Math.max(0,(acc/5-0.06)/0.30)))}
      var L=.3*rgb[0]+.59*rgb[1]+.11*rgb[2];
      for(c=0;c<3;c++){var v=L+(rgb[c]-L)*0.62;v=Math.pow(Math.max(0,v),1.15)*0.86;LUT[d*3+c]=Math.round(base[c]*0.28+v*255*0.72)}
    }
  })();
  var buf,img,bw,bh,SC=4,noise;
  function hash(x,y){var h=Math.sin(x*127.1+y*311.7)*43758.5453;return h-Math.floor(h)}
  function vnoise(x,y){var xi=Math.floor(x),yi=Math.floor(y),xf=x-xi,yf=y-yi,u=xf*xf*(3-2*xf),v=yf*yf*(3-2*yf);
    var a=hash(xi,yi),b=hash(xi+1,yi),c=hash(xi,yi+1),d=hash(xi+1,yi+1);return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v}
  function setupFilm(){
    SC=W>1400?5:4;bw=Math.ceil(W/SC);bh=Math.ceil(H/SC);
    buf=document.createElement('canvas');buf.width=bw;buf.height=bh;img=buf.getContext('2d').createImageData(bw,bh);
    noise=new Float32Array(bw*bh);
    var cxp=bw*0.72,cyp=bh*0.38,R=Math.hypot(bw,bh);
    for(var y=0;y<bh;y++)for(var x=0;x<bw;x++){
      var r=Math.hypot(x-cxp,y-cyp)/R; // radial thickness profile: a spun film gets thicker toward the edge
      var n=vnoise(x/70+3,y/70+7)*0.75+vnoise(x/26,y/26)*0.2+vnoise(x/9,y/9)*0.05;
      noise[y*bw+x]=250+r*230+n*110;
    }
  }
  function drawFilm(t){
    var data=img.data,p=0,mxs=mx/SC,mys=my/SC,s2=2*Math.pow(160/SC,2);
    for(var y=0;y<bh;y++){for(var x=0;x<bw;x++,p+=4){
      var d=noise[y*bw+x],ex=x-mxs,ey=y-mys,dd=ex*ex+ey*ey;
      if(dd<s2*5)d+=150*Math.exp(-dd/s2);
      for(var k=0;k<drops.length;k++){var q=drops[k],qx=x-q.x/SC,qy=y-q.y/SC,dist=Math.sqrt(qx*qx+qy*qy),age=(t-q.t)/1000,off=dist-age*300/SC;
        if(off>-40&&off<40)d+=70*Math.exp(-off*off/180)*Math.max(0,1-age/2.6)}
      var i=Math.max(0,Math.min(1600,d|0))*3;data[p]=LUT[i];data[p+1]=LUT[i+1];data[p+2]=LUT[i+2];data[p+3]=255;
    }}
    buf.getContext('2d').putImageData(img,0,0);
    cx.setTransform(1,0,0,1,0,0);cx.imageSmoothingEnabled=true;cx.imageSmoothingQuality='high';
    cx.drawImage(buf,0,0,cv.width,cv.height);
    // scribe lines: faint die grid, as on a patterned wafer
    cx.setTransform(dpr,0,0,dpr,0,0);cx.strokeStyle='rgba(255,255,255,.07)';cx.lineWidth=1;cx.beginPath();
    var die=96;for(var gx=(W%die)/2;gx<W;gx+=die){cx.moveTo(gx+.5,0);cx.lineTo(gx+.5,H)}for(var gy=(H%die)/2;gy<H;gy+=die){cx.moveTo(0,gy+.5);cx.lineTo(W,gy+.5)}cx.stroke();
    var vg=cx.createRadialGradient(W*.55,H*.45,Math.min(W,H)*.2,W*.55,H*.45,Math.hypot(W,H)*.65);vg.addColorStop(0,'rgba(8,12,26,0)');vg.addColorStop(1,'rgba(8,12,26,.55)');cx.fillStyle=vg;cx.fillRect(0,0,W,H);
  }

  /* ---- graphene lattice ---- */
  var A=[],B=[];
  function setupLattice(){
    var a=Math.max(13,Math.min(20,W/72)),dx=a*Math.sqrt(3),dy=a*1.5,idx={},bset={};A=[];B=[];
    function atom(x,y){var k=Math.round(x*2)+','+Math.round(y*2);if(idx[k]==null){idx[k]=A.length;A.push({x:x,y:y,dx:0,dy:0,e:0})}return idx[k]}
    for(var row=0,y=-a;y<H+a*2;y+=dy,row++)for(var x=-dx+(row%2?dx/2:0);x<W+dx;x+=dx){
      var ids=[];for(var k=0;k<6;k++){var g=Math.PI/3*k+Math.PI/6;ids.push(atom(x+a*Math.cos(g),y+a*Math.sin(g)))}
      for(k=0;k<6;k++){var i=ids[k],j=ids[(k+1)%6],bk=i<j?i+'-'+j:j+'-'+i;if(!bset[bk]){bset[bk]=1;B.push(i,j)}}
    }
  }
  function drawLattice(t){
    var S2=2*70*70;
    for(var i=0;i<A.length;i++){var p=A[i],ex=p.x-mx,ey=p.y-my,d2=ex*ex+ey*ey,ux=0,uy=0;
      if(d2<S2*5){var d=Math.sqrt(d2)||1,g=Math.exp(-d2/S2)*12;ux=ex/d*g;uy=ey/d*g}
      for(var w=0;w<drops.length;w++){var v=drops[w],wx=p.x-v.x,wy=p.y-v.y,dd=Math.sqrt(wx*wx+wy*wy)||1,age=(t-v.t)/1000,off=dd-age*480;
        if(off>-120&&off<120){var s=Math.sin(off/22)*Math.exp(-off*off/2600)*9*Math.max(0,1-age/2.4);ux+=wx/dd*s;uy+=wy/dd*s}}
      p.dx=ux;p.dy=uy;p.e=Math.min(1,Math.sqrt(ux*ux+uy*uy)/7)}
    cx.setTransform(dpr,0,0,dpr,0,0);
    var g=cx.createLinearGradient(0,0,W,H);g.addColorStop(0,'#16324a');g.addColorStop(1,'#0e1c2e');cx.fillStyle=g;cx.fillRect(0,0,W,H);
    cx.lineWidth=1;cx.strokeStyle='rgba(160,200,230,.22)';cx.beginPath();
    for(var k=0;k<B.length;k+=2){var p1=A[B[k]],q=A[B[k+1]];cx.moveTo(p1.x+p1.dx,p1.y+p1.dy);cx.lineTo(q.x+q.dx,q.y+q.dy)}cx.stroke();
    cx.strokeStyle='#8fd3ff';cx.lineWidth=1.2;
    for(k=0;k<B.length;k+=2){p1=A[B[k]];q=A[B[k+1]];var e=(p1.e+q.e)/2;if(e>.05){cx.globalAlpha=Math.min(.9,e);cx.beginPath();cx.moveTo(p1.x+p1.dx,p1.y+p1.dy);cx.lineTo(q.x+q.dx,q.y+q.dy);cx.stroke()}}
    cx.globalAlpha=1;
  }

  function build(){
    dpr=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    if(mode==='film')setupFilm();else setupLattice();
    frame(performance.now());
  }
  function frame(t){
    if(reduce){mx=tx;my=ty}else{mx+=(tx-mx)*.14;my+=(ty-my)*.14}
    drops=drops.filter(function(d){return t-d.t<2600});
    if(mode==='film')drawFilm(t);else drawLattice(t);
    var moving=Math.abs(tx-mx)>.5||Math.abs(ty-my)>.5;
    if(moving||drops.length){running=true;requestAnimationFrame(frame)}else running=false;
  }
  function kick(){if(!running){running=true;requestAnimationFrame(frame)}}
  var desk=document.getElementById('desktop');
  addEventListener('pointermove',function(e){
    if(document.body.classList.contains('page-mode'))return;
    var over=e.target===cv||e.target===desk||e.target.closest('.desk-icons');
    if(!over){if(tx>-9e3){tx=ty=-1e4;mx=my=-1e4;kick()}return}
    tx=e.clientX;ty=e.clientY;if(mx<-9e3){mx=tx;my=ty}kick()},{passive:true});
  desk.addEventListener('pointerdown',function(e){if(reduce||e.target.closest('.win,.desk-icon,.dock,.menubar'))return;drops.push({x:e.clientX,y:e.clientY,t:performance.now()});if(drops.length>4)drops.shift();kick()});
  var rt;addEventListener('resize',function(){clearTimeout(rt);rt=setTimeout(build,150)});
  window.Wallpaper={get:function(){return mode},set:function(m){mode=m;try{localStorage.setItem('wp',m)}catch(e){}document.body.dataset.wp=m;build()}};
  document.body.dataset.wp=mode;build();
})();
