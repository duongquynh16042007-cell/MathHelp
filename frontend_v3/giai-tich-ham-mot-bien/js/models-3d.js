/* Mặt tròn xoay. Tung độ h và bán kính r(h) dùng chung cho đường sinh và đĩa cắt. */
(function(global){
  'use strict';
  function context(canvas) {
    const w=canvas.clientWidth,h=canvas.clientHeight;
    if(!w||!h) return null;
    const d=Math.min(2,global.devicePixelRatio||1);
    if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
      canvas.width=Math.round(w*d); canvas.height=Math.round(h*d);
    }
    const c=canvas.getContext('2d');
    c.setTransform(d,0,0,d,0,0);
    c.clearRect(0,0,w,h);
    return {c,w,h};
  }

  // Không chạy vòng vẽ khi thẻ nằm ngoài khung nhìn.
  function observe(canvas,draw,animate) {
    let visible=false,frame=0,last=0;
    const reduced=()=>document.hidden||document.documentElement.classList.contains('reduce-motion');
    function tick(now) {
      if (!visible || !canvas.isConnected || !animate || reduced()) return;
      if(now-last>=40){
        if(animate(Math.min(.1,(now-last)/1000),now/1000)!==false) draw();
        last=now;
      }
      frame=requestAnimationFrame(tick);
    }
    function refresh(){
      cancelAnimationFrame(frame);
      if(!visible) return;
      draw();
      if(animate&&!reduced()) frame=requestAnimationFrame(tick);
    }
    const io=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;refresh()});
    io.observe(canvas);
    const resize=new ResizeObserver(refresh); resize.observe(canvas);
    const theme=new MutationObserver(refresh);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','data-accent']});
    document.addEventListener('visibilitychange',refresh);
    return ()=>{document.removeEventListener('visibilitychange',refresh);visible=false;cancelAnimationFrame(frame);resize.disconnect();io.disconnect();theme.disconnect()};
  }
  const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
  function mount(canvas,options={}) {
    let scene=options.scene||'sphere',yaw=-.7,pitch=.36,scale=1,drag,paused=false;
    let slice=options.slice,ghost=0,grid=true;
    const thumb=!!canvas.dataset.thumb;
    const controller=new AbortController();
    const on=(el,event,handler)=>el.addEventListener(event,handler,{signal:controller.signal});
    let spin;
    const sync=()=>{spin=options.autoRotate!==false&&global.MathHelpStorage.getSettings().motion3d};
    sync();on(global,'mathhelp:statechange',sync);on(global,'storage',sync);
    function draw(){
      const state=context(canvas);
      if(!state)return;
      const {c,w,h}=state;
      const dark=thumb||document.documentElement.dataset.theme==='dark';
      const sphere=scene==='sphere',cone=scene==='cone';
      const turn=2*Math.PI,step=thumb?16:36;
      const unit=Math.min(w,h)*(thumb?.39:.35)*scale;
      const ink=dark?'#c8e7ff':'#455169';
      const main=dark?'#53e9e0':'#007d84',warm=dark?'#ffcf81':'#bb492b';
      const cx=w/2,cy=h*(sphere?.5:cone?.46:.52);
      const altitude=t=>sphere?2*t-1:cone?1.6*t-.8:t-.5;
      const radius=t=>sphere?Math.sqrt(Math.max(0,4*t*(1-t))):cone?1-t:Math.sqrt(t);
      const point=(x,y,z)=>{
        const a=Math.cos(yaw)*x-Math.sin(yaw)*z,b=Math.sin(yaw)*x+Math.cos(yaw)*z;
        return [cx+a*unit,cy+(Math.sin(pitch)*b-Math.cos(pitch)*y)*unit,b*Math.cos(pitch)+y*Math.sin(pitch)];
      };
      const pos=(t,a,r=radius(t))=>point(r*Math.cos(a),altitude(t),r*Math.sin(a));
      const ring=(t,r)=>Array.from({length:step+1},(_,j)=>pos(t,j*turn/step,r));
      function line(points,color,width=1,alpha=1,fill=false){
        c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=c.fillStyle=color;c.beginPath();
        points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));
        if(fill)c.fill();else c.stroke();c.globalAlpha=1;
      }
      if(thumb)c.fillStyle='#081525',c.fillRect(0,0,w,h);
      const glow=c.createRadialGradient(cx,cy,0,cx,cy,unit*1.65);
      glow.addColorStop(0,dark?'#1bbec740':'#2db5b923');
      glow.addColorStop(1,'#00839800');
      c.fillStyle=glow;c.fillRect(0,0,w,h);
      if(!thumb && grid){
        for(let j=-5;j<=5;j++){
          const a=.27*j,y=altitude(0);
          line([point(a,y,-1.35),point(a,y,1.35)],ink,.85,.17);
          line([point(-1.35,y,a),point(1.35,y,a)],ink,.85,.17);
        }
      }
      if(!thumb){
        const top=point(0,1.21,0);
        c.setLineDash([5,4]);line([point(0,-1.22,0),top],ink,1.3,.7);c.setLineDash([]);
        c.fillStyle=ink;c.font='italic 15px Georgia';c.fillText('y',top[0]+8,top[1]+3);
      }
      const n=thumb?9:20;
      const rings=Array.from({length:n+1},(_,i)=>ring(sphere?(1-Math.cos(Math.PI*i/n))/2:i/n));
      const faces=[];
      for(let i=0;i<n;i++)for(let j=0;j<step;j++){
        const poly=[rings[i][j],rings[i+1][j],rings[i+1][j+1],rings[i][j+1],rings[i][j]];
        faces.push({poly,z:(poly[0][2]+poly[2][2])/2});
      }
      faces.sort((a,b)=>a.z-b.z);
      for(const {poly,z} of faces){
        line(poly,main,1,.055+.14*Math.max(0,z),true);
        line(poly.slice(0,3),main,thumb?.6:.85,z>0?.53:.18);
      }
      if(cone)line(ring(0),main,1.6);
      if(!sphere&&!cone)line(ring(1),main,1.6);
      const t=slice??(.5+.31*Math.sin(yaw*1.8));
      const disk=ring(t);
      line(disk,warm,1,.26,true);line(disk,warm,1.8);
      const start=pos(t,0,0),end=pos(t,.3);
      line([start,end],warm,2.4);
      if(ghost){
        c.setLineDash([6,4]);line(ring(t,1),'#e03d71',2.5,ghost);c.setLineDash([]);
      }
      if(!thumb){
        c.fillStyle=warm;c.font='bold 14px Georgia';c.fillText('r',end[0]+5,end[1]-5);
        line(Array.from({length:81},(_,j)=>pos(j/80,.3)),main,2.3,.96);
      }
    }
    const stop=observe(canvas,draw,dt=>{
      if(!spin||drag||paused)return false;
      yaw+=dt*.36;
    });
    function rotate(dx,dy){yaw+=dx;pitch=clamp(pitch+dy,-1.45,1.45);paused=true;draw()}
    function zoom(k){scale=clamp(scale*k,.52,2.1);draw()}
    function reset(){scale=1;yaw=-.7;pitch=.36;paused=false;draw()}
    if(options.interactive!==false && !thumb){
      canvas.style.touchAction='none';
      canvas.style.cursor='grab';
      canvas.tabIndex=0;
      on(canvas,'pointerdown',e=>{drag=e;canvas.setPointerCapture(e.pointerId)});
      on(canvas,'pointermove',e=>{if(drag && drag.pointerId===e.pointerId){rotate((e.clientX-drag.clientX)*.012,(e.clientY-drag.clientY)*.012);drag=e}});
      on(canvas,'lostpointercapture',()=>{drag=null});
      on(canvas,'keydown',e=>{
        const key=e.key;
        if(key.startsWith('Arrow')){e.preventDefault();rotate(key==='ArrowLeft'?-.15:key==='ArrowRight'?.15:0,key==='ArrowUp'?.15:key==='ArrowDown'?-.15:0)}
        if(key==='+'||key==='-')zoom(key==='+'?1.1:1/1.1);
        if(key==='Home') reset();
      });
    }
    return {zoom,reset,rotate,setScene(s){scene=s; reset()},update(t,opacity,showGrid){slice=t;ghost=opacity;grid=showGrid;draw()},destroy(){controller.abort();stop()}};
  }
  global.MathHelp3D={mount,context,observe};
})(window);
