/* Đồ thị và công cụ dùng cùng biểu thức với bài đọc. */
(function(global){
  'use strict';
  const M3=global.MathHelp3D;
  const {sin,cos,exp,abs,PI,sqrt}=Math;
  const sq=x=>x*x;
  const fmt=x=>Number(x.toFixed(5)).toString().replace('-', '−');
  const signed=x=>(x<0?' − ':' + ')+fmt(abs(x));
  const specs=[
    null,
    ['Giới hạn khi x → 2','Hoành độ x',0,3,1.75,.01,[-.6,3.3,-1,8.6],'Dùng x² − x, bỏ mất số hạng 2.','Giữ nguyên số hạng 2. Giới hạn bằng 4.'],
    ['Nối liên tục tại x = 2','Giá trị f(2)',0,5,1,.1,[-2,5,-1,6],'Đặt f(2) = 0 vì cho rằng 0/0 bằng 0.','Chỉ f(2) = 3 khiến đồ thị liền mạch.'],
    ['Tiếp tuyến của y = x²','Hoành độ a',-2,2,1,.01,[-3.3,3.3,-1.4,6.5],'Dùng f(a) làm hệ số góc.','Hệ số góc là f′(a) = 2a. Hai cách chỉ trùng nhau tại a = 0 hoặc 2.'],
    ['Xấp xỉ căn bậc hai','Số gia Δx',-.9,2,.5,.01,[-.4,3.4,-.4,2.3],'Dùng Δx làm độ tăng của căn bậc hai.','Tại x = 1, vi phân bằng Δx/2. Đường tiếp tuyến cho giá trị gần đúng.'],
    ['Chiều dài hàng rào','Chiều rộng x',6,35,20,.1,[0,38,0,102],'Chỉ xét hai cạnh có tổng độ dài 2x.','Cộng cả cạnh 450/x. Độ dài nhỏ nhất là 60 tại x = 15.'],
    ['Họ nguyên hàm của x cos x','Hằng số C',-3,3,1,.1,[-5,5,-7,7],'Nhân cả nguyên hàm với C.','Cộng một hằng số để giữ nguyên đạo hàm.'],
    ['Tổng Riemann của x²','Số đoạn n',1,60,8,1,[-.35,2.55,-.55,5.2],'Lấy chiều rộng b thay vì b/n cho hình chữ nhật cuối.','Mỗi đoạn rộng b/n. Tổng phải tiến đến b³/3.'],
    ['Cận trên tiến ra vô cực','Cận trên A',.1,12,4,.1,[-1,13,-.15,1.2],'Thay 1/(1+x²) bằng 1/x² ngay từ x = 0.','Hàm đã cho hữu hạn ở 0. Tích phân từ 0 đến A bằng arctan A.'],
    ['Hoa thị r = sin(2θ)','Góc θ theo π',0,2,1.75,.01,[-1.12,1.12,-1.12,1.12],'Đổi mọi bán kính âm thành số dương.','Khi r âm, vẽ điểm theo hướng θ + π với khoảng cách |r|.'],
    ['Miền giữa y = 4 và y = x²','Cận phải b',-2,2,1.5,.01,[-2.6,2.6,-.7,5.3],'Tính phần từ trục Ox đến parabol.','Chiều cao cần lấy là 4 − x². Toàn miền có diện tích 32/3.'],
    ['Lát cắt khối cầu đơn vị','Cao độ y',-1,1,.55,.01,null,'Mọi lát cắt đều có bán kính bằng 1 như khối trụ.','Bán kính là √(1−y²). Chỉ lát cắt qua tâm có bán kính 1.'],
    ['Tổng riêng của chuỗi rút gọn','Số số hạng n',1,28,8,1,[-1,30,-.12,1.15],'Đồng nhất số hạng thứ n với tổng riêng.','Tổng riêng Sₙ = 1 − 1/(n+1) tiến tới 1.'],
    ['Khai triển Maclaurin của sin x','Số số hạng n',1,10,2,1,[-4.6,4.6,-2,2],'Bỏ các dấu âm trong khai triển sin x.','Các số hạng lũy thừa bậc lẻ có dấu luân phiên.']
  ];
  function taylor(x,n,positive=false){
    let term=x,sum=x;
    for(let k=1;k<n;k++){
      term*=sq(x)*(positive?1:-1)/(2*k*(2*k+1));
      sum+=term;
    }
    return sum;
  }
  const tangentFns=[
    ['x²',sq,x=>2*x,'2x'],
    ['2x² − 3x',x=>2*sq(x)-3*x,x=>4*x-3,'4x − 3'],
    ['x² − x + 2',x=>sq(x)-x+2,x=>2*x-1,'2x − 1']
  ];
  function evaluate(id,v,o={}){
    const b=o.b??2;
    switch(id){
      case 1:return 'f(x) = x² − x + 2     ·     f('+fmt(v)+') = '+fmt(sq(v)-v+2);
      case 2:return 'lim (x→2) f(x) = 3     ·     '+(v===3?'Liên tục tại 2':'Gián đoạn tại 2');
      case 3:{
        const [name,f,d]=tangentFns[o.fn||0],m=d(v);
        return 'f(x) = '+name+'     ·     y = '+fmt(m)+'x'+signed(f(v)-v*m);
      }
      case 4:return '√(1 + Δx) = '+fmt(sqrt(1+v))+'     ·     1 + Δx/2 = '+fmt(1+v/2);
      case 5:return 'L = 2x + 450/x = '+fmt(2*v+450/v)+'     ·     L nhỏ nhất = 60';
      case 6:return 'F(x) = x sin x + cos x'+signed(v)+'     ·     F′(x) = x cos x';
      case 7:return 'Tổng phải = '+fmt(b**3*(v+1)*(2*v+1)/(6*v*v))+'     ·     ∫ = '+fmt(b**3/3);
      case 8:return 'arctan A = '+fmt(Math.atan(v))+'     ·     Giới hạn π/2 ≈ 1,5708';
      case 9:return 'θ = '+fmt(v)+'π     ·     r = '+fmt(sin(2*PI*v));
      case 10:return 'S = ∫(4 − x²) dx từ −2 đến '+fmt(v)+' = '+fmt(4*v-v**3/3+16/3);
      case 11:return 'S(y) = π(1−y²) ≈ '+fmt(PI*(1-v*v))+'     ·     V = 4π/3';
      case 12:return 'aₙ = '+fmt(1/(v*(v+1)))+'     ·     Sₙ = '+fmt(v/(v+1));
      case 13:return 'P'+(2*v-1)+'('+fmt(b)+') = '+fmt(taylor(b,v))+'     ·     sin('+fmt(b)+') = '+fmt(sin(b));
    }
  }
  function plot(canvas,id,v,o={}){
    const ctx=M3.context(canvas);
    if(!ctx || id===11)return;
    const {c,w,h}=ctx;
    const dark=o.art||document.documentElement.dataset.theme==='dark';
    const blue=dark?'#60cfff':'#204dc4', green=dark?'#45ecc0':'#00816b', orange=dark?'#ffc470':'#b64a1e',red=dark?'#ff7596':'#cc2659';
    const ink=dark?'#bed1e6':'#53627a';
    const b=o.b??2;
    let [l,r,lo,hi]=o.bounds||specs[id][6];
    if(id===3&&o.fn===1)[lo,hi]=[-3,17];
    if(id===3&&o.fn===2)hi=10;
    if(id===7&&o.b!=null)[l,r,lo,hi]=[-.15*b,b*1.27,-.18*b*b,b*b*1.25];
    const midX=(l+r)/2,midY=(hi+lo)/2;
    const zoom=o.zoom||1;
    let sx=w*zoom/(r-l),sy=h*zoom/(hi-lo);
    if(id===9) sx=sy=Math.min(sx,sy);
    const X=x=>w/2+(x-midX)*sx,Y=y=>h/2-(y-midY)*sy;
    const minX=midX-w/2/sx, maxX=midX+w/2/sx,minY=midY-h/2/sy,maxY=midY+h/2/sy;
    const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
    const path=(points,color,width=2,alpha=1,dash=[],fill=false)=>{
      c.beginPath();c.globalAlpha=alpha;c.lineWidth=width;c.strokeStyle=color;c.fillStyle=color;c.setLineDash(dash);
      points.forEach(([x,y],i)=>i?c.lineTo(X(x),Y(y)):c.moveTo(X(x),Y(y)));
      fill?c.fill():c.stroke();c.globalAlpha=1;c.setLineDash([]);
    };
    const points=(fn,a=minX,d=maxX)=>Array.from({length:321},(_,i)=>{const x=a+(d-a)*i/320;return [x,fn(x)]});
    const curve=(fn,color=blue,a=minX,d=maxX)=>path(points(fn,a,d),color,2.7);
    const ghost=(fn,a=minX,d=maxX)=>{if(o.ghost)path(points(fn,a,d),red,2.2,o.ghost,[6,5])};
    function dot(x,y,color,open=false){
      c.beginPath();c.arc(X(x),Y(y),open?6:5,0,2*PI);
      c.fillStyle=open?(dark?'#112434':'#fff'):color;c.fill();c.strokeStyle=open?color:(dark?'#101827':'white');c.lineWidth=2;c.stroke();
    }
    function label(x,y,s,color=ink){
      if(o.art)return;
      c.fillStyle=color;c.font='600 12px "Segoe UI", sans-serif';
      c.fillText(s,clamp(X(x)+8,6,w-c.measureText(s).width-7),clamp(Y(y)-10,14,h-6));
    }
    function mark(x,y,color=orange,txt){
      path([[0,y],[x,y],[x,0]],color,1.2,.6,[4,4]);dot(x,y,color);
      if(txt)label(x,y,txt,color);
    }
    if(o.art){
      const fill=c.createRadialGradient(w*.45,h*.5,4,w*.45,h*.5,w*.6);
      fill.addColorStop(0,'#1d4054');fill.addColorStop(1,'#09111f');
      c.fillStyle=fill;c.fillRect(0,0,w,h);
    }
    const spacing=s=>{const raw=44/s,p=10**Math.floor(Math.log10(raw));return [1,2,5,10].find(m=>m*p>=raw)*p};
    const dx=spacing(sx),dy=spacing(sy);
    if(o.grid!==false){
      c.font='11px "Segoe UI", sans-serif';c.fillStyle=ink;
      for(let j=Math.ceil(minX/dx);j<=maxX/dx;j++){
        const x=j*dx;
        path([[x,minY],[x,maxY]],ink,1,.14);
        if(!o.art&&j&&X(x)<w-20)c.fillText(fmt(x),X(x)-4,clamp(Y(0)+16,14,h-8));
      }
      for(let j=Math.ceil(minY/dy);j<=maxY/dy;j++){
        const y=j*dy;
        path([[minX,y],[maxX,y]],ink,1,.14);
        if(!o.art&&j&&Y(y)>20)c.fillText(fmt(y),clamp(X(0)-c.measureText(fmt(y)).width-6,4,w-28),Y(y)+4);
      }
    }
    path([[0,minY],[0,maxY]],ink,1.3,.72);path([[minX,0],[maxX,0]],ink,1.3,.72);
    if(Y(0)>0&&Y(0)<h)label(maxX,0,id===12?'n':'x');
    if(X(0)>0&&X(0)<w)label(0,maxY,id===12?'Sₙ':'y');
    if(o.art){c.shadowColor=blue;c.shadowBlur=9}
    switch(id){
      case 1:{
        const f=x=>x*x-x+2;curve(f);ghost(x=>f(x)-2);dot(2,4,green);mark(v,f(v),orange,'f(x)');break;
      }
      case 2:
        curve(x=>x+1);dot(2,3,blue,true);
        if(o.ghost){path([[2,0],[2,3]],red,2,o.ghost,[5,4]);c.globalAlpha=o.ghost;dot(2,0,red);c.globalAlpha=1;label(2,0,'0/0 vô định',red)}
        mark(2,v,v===3?green:orange,'f(2)');break;
      case 3:{
        const [,f,d]=tangentFns[o.fn||0];curve(f);
        if(o.h){const a=v+o.h;curve(x=>f(v)+(x-v)*(f(a)-f(v))/o.h,green);dot(a,f(a),green)}
        curve(x=>f(v)+d(v)*(x-v),orange);ghost(x=>f(v)*(1+x-v));mark(v,f(v),orange);label(v-.42,f(v)+.22,'M',orange);break;
      }
      case 4:curve(sqrt,blue,0,maxX);curve(x=>(x+1)/2,orange);ghost(x=>x);dot(1,1,orange);mark(1+v,sqrt(1+v),green);break;
      case 5:curve(x=>2*x+450/x,blue,.2,maxX);ghost(x=>2*x,0,maxX);mark(15,60,green,'(15, 60)');mark(v,2*v+450/v);break;
      case 6:{const f=x=>x*sin(x)+cos(x);curve(f,green);curve(x=>f(x)+v);ghost(x=>v*f(x));mark(0,1+v);break}
      case 7:{
        for(let k=1;k<=v;k++){
          const x=k*b/v,y=x*x;
          const box=[[x-b/v,0],[x-b/v,y],[x,y],[x,0]];
          path(box,green,1,.22,[],true);path(box,green,1,.8);
        }
        if(o.ghost)path([[0,0],[0,b*b],[b,b*b],[b,0]],red,2,o.ghost,[6,4]);
        curve(sq,blue,0,maxX);mark(b,b*b,orange,'b²');break;
      }
      case 8:{
        const f=x=>1/(1+x*x);path([[0,0],...points(f,0,v),[v,0]],green,1,.24,[],true);
        curve(f,blue,0,maxX);ghost(x=>1/(x*x),.15,maxX);mark(v,f(v),orange,'A');break;
      }
      case 9:{
        const rose=(theta,wrong)=>{const r=wrong?abs(sin(2*theta)):sin(2*theta);return [r*cos(theta),r*sin(theta)]};
        const trail=(end,wrong)=>Array.from({length:501},(_,i)=>rose(end*PI*i/500,wrong));
        path(trail(2),ink,1,.4,[4,4]);path(trail(v),green,2.8);
        const p=rose(v*PI);path([[0,0],p],orange,2);
        if(o.ghost){path(trail(v,true),red,1.8,o.ghost,[5,5]);path([[0,0],rose(v*PI,true)],red,3,o.ghost,[4,4]);}
        dot(...p,orange);break;
      }
      case 10:
        path([[-2,4],...points(sq,-2,v),[v,4]],green,1,.27,[],true);
        if(o.ghost)path([[-2,0],...points(sq,-2,v),[v,0]],red,1,o.ghost*.38,[],true);
        curve(sq);curve(()=>4,green);path([[v,v*v],[v,4]],orange,2.5);dot(v,v*v,orange);break;
      case 12:
        path([[0,1],[maxX,1]],green,1.7,1,[6,4]);
        for(let k=1;k<=v;k++){
          path([[k,0],[k,k/(k+1)]],blue,2,.5);dot(k,k/(k+1),blue);
          if(o.ghost){c.globalAlpha=o.ghost;dot(k,1/k/(k+1),red);c.globalAlpha=1}
        }
        break;
      case 13:
        curve(sin,blue);curve(x=>taylor(x,v),orange);ghost(x=>taylor(x,v,true));
        mark(b,sin(b),blue);dot(b,taylor(b,v),orange);break;
    }
    return pixel=>midX+(pixel-w/2)/sx;
  }

  function mount(host,id,options={},onChange){
    const [name,param,min,max,initial,step,,wrong,right]=specs[id],isFlat=id!==11;
    const title=options.title||name;
    host.innerHTML=`
      <section class="math-lab" aria-label="${title}">
        <header><strong>${title}</strong><span>${isFlat?'2D':'3D'}</span></header>
        <p class="lab-fact"></p>
        <canvas role="img" tabindex="0" aria-label="${title}. Phím cộng, trừ để thu phóng.${isFlat?'':' Kéo hoặc dùng các phím mũi tên để xoay.'}"></canvas>
        <div class="lab-tools">
          ${isFlat?'':`<button type="button" data-act="left" aria-label="Xoay trái">↶</button>
          <button type="button" data-act="right" aria-label="Xoay phải">↷</button>
          <button type="button" data-act="up" aria-label="Nâng góc nhìn">↑</button>
          <button type="button" data-act="down" aria-label="Hạ góc nhìn">↓</button>`}
          <button type="button" data-act="minus" aria-label="Thu nhỏ">−</button>
          <button type="button" data-act="plus" aria-label="Phóng to">+</button>
          <button type="button" data-act="reset">Góc chuẩn</button>
          <button type="button" data-act="grid" aria-pressed="true">Lưới</button>
        </div>
        <div class="lab-controls">
          <label class="lab-slider"><span>${param} <output></output></span>
            <input type="range" aria-label="${param}" min="${min}" max="${max}" step=".01" value="${initial}">
          </label>
          <div class="lab-actions">
            <button type="button" data-act="play">Phát lại</button>
            <button type="button" data-act="step">${'Bước mô phỏng'}</button>
            <button type="button" data-act="ghost" aria-expanded="false" aria-controls="lab-compare">Đối chiếu bóng ma</button>
          </div>
          <div id="lab-compare" hidden>
            <p><b>Nhầm lẫn</b> <span class="lab-wrong"></span></p>
            <p><b>Kết quả đúng</b> <span class="lab-right"></span></p>
            <label class="lab-slider"><span>Độ rõ <output>80%</output></span>
              <input aria-label="Độ rõ bóng ma" type="range" min="15" max="100" value="80">
            </label>
          </div>
        </div>
      </section>`;
    const get = s=>host.querySelector(s);
    const canvas=get('canvas'), slider=get('input'), ghostBox=get('#lab-compare');
    const opacity=get('#lab-compare input'), play=get('[data-act="play"]');
    const abort = new AbortController();
    const listen=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
    slider.step=step;
    slider.value=initial;
    get('.lab-wrong').textContent=options.wrong||wrong;
    get('.lab-right').textContent=options.right||right;
    let grid=true,zoom=1,raf=0;
    const model=!isFlat&&M3.mount(canvas,{scene:'sphere',autoRotate:true});
    function render(){
      const v=Number(slider.value);
      const ghost=ghostBox.hidden?0:opacity.value/100;
      get('output').textContent=fmt(v);
      get('#lab-compare output').textContent=opacity.value+'%';
      get('.lab-fact').textContent=evaluate(id,v,options);
      if(model)model.update((v+1)/2,ghost,grid);
      else plot(canvas,id,v,{...options,zoom,grid,ghost});
      if(onChange)onChange(v);
    }
    const stopObserving=isFlat?M3.observe(canvas,render):()=>{};
    function stop(){cancelAnimationFrame(raf);raf=0;play.textContent='Phát lại'}
    function run(){
      if(raf){stop();return}
      let start;
      play.textContent='Tạm dừng';
      function frame(now){
        start??=now;
        const t=Math.min(1,(now-start)/5400);
        const old=slider.value;
        slider.value=min+t*(max-min);
        if(slider.value!==old)render();
        if(t<1)raf=requestAnimationFrame(frame);else stop();
      }
      raf=requestAnimationFrame(frame);
    }
    function resize(k){
      zoom=Math.min(2.5,Math.max(.55,zoom*k));
      if(model)model.zoom(k);else render();
    }
    listen(slider,'input',()=>{stop();render()});
    listen(opacity,'input',render);
    if(isFlat)listen(canvas,'keydown',e=>{if(['+','-'].includes(e.key))resize(e.key==='+'?1.15:1/1.15)});
    listen(host,'click',e=>{
      const button=e.target.closest('button[data-act]'); if(!button)return;
      const act=button.dataset.act;
      if(act==='play')return run();
      if(act==='step'){
        stop();slider.value=+slider.value>=max?min:Math.min(max,+slider.value+(step>=1?1:(max-min)/16));
      }
      if(act==='ghost'){ghostBox.hidden=!ghostBox.hidden;button.setAttribute('aria-expanded',String(!ghostBox.hidden))}
      if(act==='grid'){grid=!grid;button.setAttribute('aria-pressed',String(grid))}
      if(act==='plus'||act==='minus')return resize(act==='plus'?1.15:1/1.15);
      if(act==='reset'){zoom=1;if(model)model.reset()}
      if(model){
        const directions={left:[-.23,0],right:[.23,0],up:[0,.18],down:[0,-.18]};
        if(directions[act])model.rotate(...directions[act]);
      }
      render();
    });
    render();
    return {render,destroy(){abort.abort();stop();stopObserving();if(model)model.destroy()}};
  }

  // Từng công cụ chỉ dùng các hàm mẫu xác định trong bài đọc.
  function mountTool(host,key,preset){
    const titles=global.CALC_TOOLS;
    const groups={tangent:[3,3,3,1,2,4,5],integral:[7,10,8,11,6,9],series:[13,12]};
    const labels={tangent:'Tiếp tuyến',integral:'Tích phân',series:'Chuỗi'};
    const variants=groups[key].map((id,i)=>id===3?'f(x) = '+tangentFns[i][0]:specs[id][0]);
    const opts=variants.map((name,i)=>'<option value="'+i+'">'+name+'</option>').join('');
    const tabs=Object.keys(labels).map(s=>'<a href="#/tools/'+s+'" class="tool-tab-link'+(s===key?' active':'')+'">'+labels[s]+'</a>').join('');
    host.innerHTML=`
      <section class="card calc-nav"><h1>${titles[key]}</h1><nav class="tool-tabs" aria-label="Công cụ">${tabs}</nav></section>
      <div class="tool-grid">
        <section class="card calc-input"><h2>1. Chọn bài toán</h2>
          <label class="form-field">Hàm số và mô hình<select id="calc-select" class="select">${opts}</select></label>
          <div id="calc-extra"></div>
          <div class="result-block" id="calc-result"></div>
          <a class="btn btn-secondary btn-sm" id="calc-lesson"></a>
        </section>
        <section class="card"><h2>2. Minh họa trực quan</h2><div id="calc-lab"></div></section>
      </div>`;
    const get=s=>host.querySelector(s);
    const select=get('#calc-select');
    let lab;
    function choose(){
      lab?.destroy();
      const i=Number(select.value);
      const id=groups[key][i]||3;
      const opts={};
      if(id===3)Object.assign(opts,{fn:i,title:'Tiếp tuyến của y = '+tangentFns[i][0],right:'Lấy hệ số góc f′(a), sau đó viết y = f(a) + f′(a)(x−a).'});
      const link=get('#calc-lesson');
      link.href='#/lesson/'+id;link.textContent='Ôn lại Bài '+id+' →';
      const extra=get('#calc-extra');
      extra.innerHTML='';
      if(id===7||id===13){
        const integral=id===7;
        extra.innerHTML='<label class="lab-slider"><span>'+(integral?'Cận trên b':'Giá trị x')+' <output>2</output></span><input type="range" min="'+(integral?'.1':'-4')+'" max="4" step=".05" value="2"></label>';
        opts.b=2;
        extra.querySelector('input').oninput=e=>{
          opts.b=+e.target.value; extra.querySelector('output').textContent=fmt(opts.b);lab.render();
        };
      }
      const result=get('#calc-result');
      lab=mount(get('#calc-lab'),id,opts,v=>{
        const b=opts.b;
        let lines;
        switch(id){
          case 1:lines=['Xét hàm đa thức f(x) = x² − x + 2.','Tính tại hoành độ đang chọn. '+evaluate(id,v),'Cho x tiến đến 2 từ hai phía.','Giới hạn bằng 2² − 2 + 2 = 4.'];break;
          case 2:lines=['Với x ≠ 2, phân tích x² − x − 2 = (x−2)(x+1).','Rút gọn phân thức còn x + 1.','Giới hạn ở 2 bằng 3. So sánh với f(2) = '+fmt(v)+'.',evaluate(id,v)];break;
          case 4:lines=['Đạo hàm của √x tại x = 1 bằng 1/2.','Thay Δx = '+fmt(v)+' vào 1 + Δx/2.',evaluate(id,v),'Sai số tuyệt đối ≈ '+fmt(abs(sqrt(1+v)-1-v/2))];break;
          case 5:lines=['Cạnh song song với tường dài 450/x.','Tổng chiều dài cần rào là L = 2x + 450/x.','Giải 2 − 450/x² = 0 với x > 0 được x = 15.','L′ đổi dấu từ âm sang dương. '+evaluate(id,v)];break;
          case 6:lines=['Lấy u = x và dv = cos x dx.','Khi đó du = dx và v = sin x.','Tích phân từng phần cho x sin x − ∫ sin x dx.',evaluate(id,v)];break;
          case 9:{const t=v*PI,r=sin(2*t);lines=['Thay θ vào r = sin(2θ).',evaluate(id,v),'x = r cos θ ≈ '+fmt(r*cos(t))+', y = r sin θ ≈ '+fmt(r*sin(t))+'.','Góc từ 0 đến 2π cho đủ bốn cánh.'];break}
          case 3:{
            const [,f,d,derivative]=tangentFns[i];
            lines=['f′(x) = '+derivative+'. Tại a = '+fmt(v)+', hệ số góc m = '+fmt(d(v))+'.',
              'Tiếp điểm M('+fmt(v)+'; '+fmt(f(v))+').',
              'Thế vào y = f(a) + m(x − a).',evaluate(id,v,opts)];break;
          }
          case 7:{
            const area=b**3/3,approx=area*(v+1)*(2*v+1)/(2*v*v);
            lines=['Chia [0, '+fmt(b)+'] thành '+v+' phần bằng nhau, Δx = '+fmt(b/v)+'.',
              'Lấy đầu phải xᵢ = iΔx. Tổng ∑ xᵢ²Δx = '+fmt(approx)+'.',
              'Nguyên hàm là x³/3. Thay cận được '+fmt(area)+'.',
              'Sai số tuyệt đối ≈ '+fmt(abs(approx-area))];break;
          }
          case 8:lines=['Thay +∞ bằng A = '+fmt(v)+'.','Nguyên hàm của 1/(1+x²) là arctan x.','Từ 0 đến A được '+fmt(Math.atan(v))+'.','Khi A → +∞, tích phân hội tụ về π/2.'];break;
          case 10:lines=['Giải x² = 4 để tìm −2 và 2.','Lấy đồ thị trên trừ đồ thị dưới được 4 − x².','Dùng nguyên hàm 4x − x³/3.',evaluate(id,v)];break;
          case 11:lines=['Với −1 ≤ y ≤ 1, r² = 1 − y².','Ở cao độ này, r ≈ '+fmt(sqrt(1-v*v))+'.','Tính ∫ từ −1 đến 1 của π(1 − y²).','V = 4π/3 ≈ '+fmt(4*PI/3)];break;
          case 12:lines=['Tách 1/[k(k+1)] = 1/k − 1/(k+1).','Cộng từ k = 1 đến '+v+' để triệt tiêu các số hạng kề nhau.','Sₙ = 1 − 1/(n+1) ≈ '+fmt(v/(v+1))+'.','Phần còn lại ≈ '+fmt(1/(v+1))];break;
          case 13:lines=['Lấy '+v+' số hạng đầu của x − x³/3! + x⁵/5! − …','Thay x = '+fmt(b)+'. Đa thức bậc '+(2*v-1)+' cho '+fmt(taylor(b,v))+'.','Giá trị sin x ≈ '+fmt(sin(b))+'.','Sai số tuyệt đối ≈ '+fmt(abs(taylor(b,v)-sin(b)))];break;
        }
        result.innerHTML='<h3>Các bước giải</h3><ol class="step-list">'+lines.map(s=>'<li>'+s+'</li>').join('')+'</ol>';
      });
    }
    select.selectedIndex=Math.max(0,groups[key].indexOf(preset));
    select.onchange=choose;
    choose();
    return {destroy:()=>lab.destroy()};
  }
  global.MathLab={mount,mountTool,plot,evaluate,taylor};
})(window);
