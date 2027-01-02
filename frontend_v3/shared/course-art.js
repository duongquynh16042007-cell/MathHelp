(()=>{
'use strict';
const {sin,cos,PI,hypot,min,max,abs,exp}=Math,TAU=2*PI;
const add=([x,y],[u,v],k=1)=>[x+k*u,y+k*v],mix=(p,q,k)=>p.map((x,i)=>x+k*(q[i]-x));
function makeScene(canvas){
 const ctx=canvas.getContext('2d'),card=canvas.closest('.mh-subject'),calc=card.dataset.subject==='gthmb';
 const light=calc?'#4efbe4':'#64bcff',fog=calc?'#10c6be':'#3762ff';
 function path(points,fill,color,width=1,blur=0,close=false){
   ctx.beginPath();ctx.moveTo(...points[0]);for(let i=1;i<points.length;i++)ctx.lineTo(...points[i]);if(close)ctx.closePath();
   if(blur){ctx.shadowBlur=blur;ctx.shadowColor=color}
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   if(color){ctx.strokeStyle=color;ctx.lineWidth=width;ctx.stroke()}
   if(blur)ctx.shadowBlur=0;
 }
 const line=(a,b,c,w,bloom)=>path([a,b],null,c,w,bloom);
 const face=(p,f,c,w)=>path(p,f,c,w,0,true);
 function gradient(a,b,...colors){const g=ctx.createLinearGradient(...a,...b);colors.forEach((c,i)=>g.addColorStop(i/(colors.length-1),c));return g}
 function point([x,y],r,c){
   ctx.fillStyle=c;ctx.beginPath();ctx.arc(x,y,r,0,TAU);ctx.fill();
 }
 function haze([x,y],r,c,ratio=1){
   ctx.save();ctx.translate(x,y);ctx.scale(1,ratio);
   const g=ctx.createRadialGradient(0,0,0,0,0,r);g.addColorStop(0,c);g.addColorStop(1,c.slice(0,7)+'00');
   ctx.fillStyle=g;ctx.fillRect(-r,-r,2*r,2*r);ctx.restore();
 }
 function glow(p,r,c){haze(p,r*5,c+'a9');point(p,r,c);point(p,r*.58,'#ffffff')}
 function arrow(p,q,c){
   const dx=q[0]-p[0],dy=q[1]-p[1],l=hypot(dx,dy),d=[dx/l,dy/l],n=[-d[1],d[0]],a=add(q,d,-14);
   line(p,a,'#09132e99',5.4);line(p,a,c,3.9,12);line(add(p,n,-.6),add(a,n,-.6),'#ffffffd9',1.35);
   const L=add(a,n,-5.6),R=add(a,n,5.6);
   haze(q,17,c+'6e');face([L,q,R,add(a,d,-1.1)],gradient(L,R,c,'#ffffff',c,c),'#ffffffbb',.8);
 }
 function space(t){
   haze([175,106],174,fog+'57',.69);haze([calc?118:248,64],104,light+'22');
   for(let i=1;i<68;i++){
     const p=[(i*83.65)%360,(i*i*37.53)%219+1];
     ctx.globalAlpha=.32+.2*sin(i+1.2*t);point(p,.4+i%4*.18,'#d2fcff');
   }
   ctx.globalAlpha=1;
   const o=[180,182],u=[23,7],v=[-20,8];
   for(let i=-15;i<=15;i++){
     for(const [a,b] of [[u,v],[v,u]]){
       const p=add(o,a,i),l=add(p,b,-16),r=add(p,b,16);
       line(l,r,gradient(l,r,light+'00',light+'3f',light+'00'),.65);
     }
   }
   haze(o,135,light+'30',.18);
 }
 function algebra(t){
   const yaw=.775+.24*sin(.66*t),ca=cos(yaw),sa=sin(yaw),el=.445+.046*cos(.6*t),se=sin(el),ce=cos(el);
   const k=sin(.83*t+.62),origin=[180,110+2*sin(t)],r=min(106,96/(ce*(1-.06*k)-se*.35*k*sa));
   const project=(x,y,z)=>[r*(x*ca-z*sa),r*(se*(x*sa+z*ca)-ce*y)];
   const basis=[project(1.06+.11*k,0,0),project(.35*k,1-.06*k,0),project(0,0,1.04-.07*k)];
   const end=(i,a)=>add(origin,basis[i],a);
   const p=Array.from({length:8},(_,j)=>basis.reduce((v,e,i)=>add(v,e,(j&(1<<i)) ? .5 : -.5),origin));
   haze([180,189],93,'#2449ffb3',.16);
   ctx.setLineDash([3,4]);for(let i=0;i<3;i++)line(end(i,-1.55),end(i,1.22),'#bcdeff80',.94);
   for(const j of [1,2,4])line(p[0],p[j],'#bfdbff98',1.1);
   ctx.setLineDash([]);
   function glass(ids,colors){
     const [a,b,c,d]=ids.map(i=>p[i]);
     face([a,b,c,d],gradient(a,c,...colors),'#94ceff',1.17);
     for(let i=1;i<=5;i++){
       const q=i/6;
       line(mix(a,b,q),mix(d,c,q),'#d3e9ff42',.67);
       line(mix(a,d,q),mix(b,c,q),'#d3e9ff42',.67);
     }
   }
   glass([1,3,7,5],['#7776ffac','#6045e486','#391bea99']);
   glass([5,7,6,4],['#0159deba','#087de68a','#64c4ffbc']);
   glass([2,3,7,6],['#66dbffb0','#4286ffab','#b1fcffd0']);
   for(const [i,j] of [[2,3],[3,1],[1,5],[5,4],[4,6],[6,2],[5,7],[3,7],[6,7]])line(p[i],p[j],'#85d5ff',1.4,6);
   for(let j=1;j<8;j++)glow(p[j],2.65,'#9deaff');
   arrow(origin,end(0,1),'#ffa545');
   arrow(origin,end(2,1),'#2effdd');
   arrow(origin,end(1,1),'#f891ff');
   glow(origin,4.4,'#d5fbff');
 }
 function calculus(t){
   const tilt=sin(.57*t),cut=.5+.34*sin(.89*t+.63);
   const H=x=>.51-.395*cos(TAU*(x+.115))+.095*x;
   const P=(x,y,z=0)=>[34+270*x+(21+5*tilt)*z,195-x*(22+7*tilt)-136*y-z*(13-2*tilt)];
   const F=x=>P(x,H(x));
   const n=15,hot='#ffc467';
   for(let i=0;i<=10;i++)line(P(i/10,0,0),P(i/10,1.14,0),'#6fe9ff21',.67);
   for(let i=0;i<9;i++)line(P(-.06,i/7),P(1.12,i/7),'#99efff22',.65);
   line(P(0,0),P(0,1.27),'#c5faf49c',1.25);
   line(P(-.05,0),P(1.17,0),'#c5faf49c',1.25);
   for(let i=n-1;i>=0;i--){
     const a=i/n,b=(i+1)/n,h=H((i+.5)/n);
     const A=P(a,0),B=P(b,0),C=P(b,h),D=P(a,h),E=P(b,h,1),G=P(b,0,1),K=P(a,h,1);
     const shine=abs((a+b)/2-cut)<.5/n;
     const next=i===n-1?0:H((i+1.5)/n);
     if(next<h)face([P(b,next),P(b,next,1),E,C],gradient(C,G,'#0b999b','#04344b'),'#4cd6cfbc',.92);
     face([D,C,E,K],gradient(D,E,shine?'#fff4ae':'#82ffe6','#10bebc'),'#91ffeb',1);
     face([A,B,C,D],gradient(A,D,'#06425d','#068e92',shine?'#ffe097':'#36dfcc'),'#5af6e1d0',1);
     line(add(A,[1.1,0]),add(D,[1.1,0]),'#ddffff7a',.89);
   }
   const arc=Array.from({length:120},(_,i)=>F(-.055+i*1.13/119));
   path(arc,null,'#f8933a',4,12);path(arc,null,'#fff2a1',2.25);
   const p=F(cut),dy=-(22+7*tilt)-136*(TAU*.395*sin(TAU*(cut+.115))+.095);
   const d=[270,dy],h=min(55/hypot(...d),(p[1]-7)/max(1,abs(dy)));
   const left=add(p,d,-h),right=add(p,d,h);
   ctx.setLineDash([3,3]);line(P(cut,0),p,'#ffecb9',1.3);ctx.setLineDash([]);
   line(left,right,'#fff6d3',1.65,7);
   glow(p,5.9,hot);glow(P(cut,0),2.5,hot);
 }
 return {canvas,card,visible:true,draw(time){
   const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
   const dpr=min(2.5,max(1.6,devicePixelRatio||1)),width=Math.round(w*dpr),height=Math.round(h*dpr);
   if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height}
   const a=min(width/354,height/202);
   ctx.resetTransform();ctx.clearRect(0,0,width,height);ctx.setTransform(a,0,0,a,width*.5-a*180,height*.5-a*110);
   ctx.lineJoin='round';ctx.lineCap='round';
   space(time);if(calc)calculus(time);else algebra(time);
 }};
}
const scenes=Array.from(document.querySelectorAll('.mh-illustration'),makeScene);
const media=matchMedia('(prefers-reduced-motion: reduce)');
let raf=0,last=0,phase=0,speed=1;
function tick(now){
 if(!last||now-last>=1000/28){
   if(last)phase+=min(80,now-last)*speed/1000;
   last=now;
   for(const s of scenes)if(s.visible)s.draw(phase);
 }
 raf=requestAnimationFrame(tick);
}
function sync(){
 cancelAnimationFrame(raf);raf=0;last=0;
 if(document.hidden)return;
 const opts=window.MathHelpStorage?.getSettings?.()||{};
 speed=Math.min(2,Math.max(.25,Number(opts.rotationSpeed)||1));
 const still=media.matches||document.documentElement.classList.contains('reduce-motion')||opts.animations===false||opts.motion3d===false;
 for(const s of scenes)if(s.visible)s.draw(still?0:phase);
 if(!still&&scenes.some(s=>s.visible))raf=requestAnimationFrame(tick);
}
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{
  for(const e of entries)scenes.find(s=>s.canvas===e.target).visible=e.isIntersecting;
  sync();
 });
 scenes.forEach(s=>observer.observe(s.canvas));
}
if('ResizeObserver' in window){
 const resize=new ResizeObserver(sync);scenes.forEach(s=>resize.observe(s.canvas));
}else window.addEventListener('resize',sync);
media.addEventListener('change',sync);
new MutationObserver(sync).observe(document.documentElement,{attributes:true,attributeFilter:['class']});
document.addEventListener('visibilitychange',sync);
for(const name of ['pageshow','storage','mathhelp:statechange'])window.addEventListener(name,sync);
sync();
})();
