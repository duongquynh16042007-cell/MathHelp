/* MathHelp — interactive linear algebra figures. Coordinates are in the
   problem's vector space. Only the final drawing pass maps them to pixels. */
(() => {
  'use strict';
  const O = [0,0,0], X = [1,0,0], Y = [0,1,0], Z = [0,0,1];
  const vec = a => [a[0],a[1],a[2] ?? 0];
  const add = (a,b) => a.map((x,i) => x+b[i]);
  const mul = (a,t) => a.map(x => x*t);
  const sub = (a,b) => add(a,mul(b,-1));
  const dot = (a,b) => a.reduce((s,x,i) => s+x*b[i],0);
  const length = a => Math.hypot(...a);
  const unit = a => mul(a,1/(length(a)||1));
  const clamp = (x,a,b) => Math.min(b,Math.max(a,x));
  const fmt = x => Math.abs(x) < 1e-10 ? '0' :
    Math.abs(x) < .001 || Math.abs(x) > 1e5 ? x.toExponential(2) : String(+x.toFixed(3));
  const coords = a => '(' + a.map(fmt).join(', ') + ')';

  // Each model declares a parameter range and a fixed world scale. Dragging
  // the slider never re-normalizes a vector to fit the current frame.
  const lessons = {
    1: ['Tổng hai véc tơ', 'Hệ số c', -1.5, 1.5, 1, 3.35, [.5,1,0], true],
    2: ['Giải Ax = b bằng nghịch đảo', 'Hệ số trượt a', -1.5, 1.5, 1, 2.7, [1.5,.5,0], true],
    3: ['Định thức và thể tích', 'Hệ số k', 0, 2, 2, 2.25, [.9,.9,.9]],
    4: ['Không gian cột', 'Hệ số t', -1.5, 1.5, -.75, 3, [0,0,0]],
    5: ['Đường nghiệm của Ax = b', 'Tham số t', -2, 2, 1, 2.85, [.5,.5,0]],
    6: ['Ba véc tơ có tạo thành cơ sở?', 'Độ cao h', -1, 1, 0, 1.85, [.5,.5,0]],
    7: ['Phương riêng của A', 'Trị riêng λ', -2, 2, -1.5, 3.25, O, true],
    8: ['Trực giao hóa Gram–Schmidt', 'Tỉ lệ loại bỏ', 0, 1, 1, 2.6, [.6,1,0], true],
    9: ['Hình chiếu lên C(A)', 'Từ b đến p', 0, 1, 1],
    10: ['Dạng toàn phương', 'Trị riêng λ', -1, 1, -1, 2.45, O],
    11: ['SVD của ma trận đường chéo', 'Mức biến đổi t', 0, 1, 1, 2.25, O],
    12: ['Ảnh của khối lập phương', 'Hệ số trượt a', -1.5, 1.5, 1, 1.95, [.5,.5,.5]],
    13: ['Giả nghịch đảo và chuẩn nhỏ nhất', 'Thành phần tự do z', -2, 2, 1.5, 2.8, [.5,.5,0]]
  };

  function projectionData(input) {
    const A = input?.A || [[1,0],[1,1],[1,2]];
    const b = input?.b || [6,0,0];
    const res = input?.res || window.MathEngine.analyzeProjection(A,b);
    const basis = [];
    for (const col of res.pivotCols) {
      let u = vec(A.map(row => row[col]));
      for (const v of basis) u = sub(u,mul(v,dot(u,v)));
      basis.push(unit(u));
    }
    return { b:vec(b), p:vec(res.p), e:vec(res.e), basis, rank:res.rank, m:b.length };
  }

  function frame(id,t,projection,showGhost) {
    const paths = [], arrows = [], labels = [];
    let fact = '', mistake = '', truth = '';
    const line = (points,color='ink',width=1.5,dash=false,fill=0,alpha=1) =>
      paths.push({points,color,width,dash,fill,alpha});
    const arrow = (p,text,color='blue',from=O) => {
      arrows.push({from,p,color});
      if (text) labels.push({p,text,color});
    };
    const ghost = (p,from=O) => { if (showGhost) arrow(p,'Dự đoán','ghost',from); };
    function parallelogram(u,v,color='green') {
      line([O,u,add(u,v),v,O],color,1.4,true,.12);
    }
    function cube(u,v,w,color,wire=false) {
      const a=add(u,v), b=add(u,w), c=add(v,w), d=add(a,w);
      for (const face of [[O,u,a,v],[O,u,b,w],[O,v,c,w],[d,b,u,a],[d,a,v,c],[d,c,w,b]]) {
        line([...face,face[0]],color,wire?1.1:1.4,wire || color==='ghost',wire?0:.085,.8);
      }
    }
    function rightAngle(at,u,v,s) {
      const a=mul(unit(u),s), b=mul(unit(v),s);
      line([add(at,a),add(add(at,a),b),add(at,b)],'ink',1.8);
    }
    function mesh(fn,nu,nv,color) {
      const row = (i,j) => fn(i/nu,j/nv);
      for (let i=0;i<=nu;i++) line(Array.from({length:nv+1},(_,j)=>row(i,j)),color,1.15,color==='ghost',0,.73);
      for (let j=0;j<=nv;j++) line(Array.from({length:nu+1},(_,i)=>row(i,j)),color,1,color==='ghost',0,.58);
    }

    switch(id) {
      case 1: {
        const v=[2,1,0], w=[1,2,0], u=mul(v,t), sum=add(u,w);
        parallelogram(u,w);
        arrow(u,'cv'); arrow(w,'w','amber'); arrow(sum,'cv + w','green');
        if(showGhost) arrow(u,'Hiệu','ghost',w);
        fact=`v = (2, 1) · w = (1, 2) · cv + w = ${coords(sum.slice(0,2))}`;
        mistake='Nối đầu w tới đầu cv để tính tổng. Véc tơ đó là hiệu cv − w.';
        truth='Đường chéo từ gốc là tổng cv + w = (2c + 1, c + 2).';
        break;
      }
      case 2: {
        const x=[2-t,1,0], b=[2,1,0];
        parallelogram(X,[t,1,0]);
        arrow(b,'b'); arrow(x,'x','green'); ghost([2+t,1,0]);
        fact=`A = [[1, ${fmt(t)}], [0, 1]] · b = (2, 1) · x = ${coords(x.slice(0,2))}`;
        mistake='Nhân thêm với A để tìm x = Ab.';
        truth='x = A⁻¹b = (2 − a, 1). Phép trượt ngược đổi dấu a.';
        break;
      }
      case 3: {
        const k3=t**3, g=Math.cbrt(t);
        cube(X,Y,Z,'axis',true);
        cube(mul(X,t),mul(Y,t),mul(Z,t),'green');
        if(showGhost) {
          cube(mul(X,g),mul(Y,g),mul(Z,g),'ghost');
          labels.push({p:[g,g,g],text:'V = '+fmt(t),color:'ghost'});
          labels.push({p:[t,t,t],text:'V = '+fmt(k3),color:'green'});
        }
        [X,Y,Z].forEach((v,i)=>arrow(mul(v,t),['ke₁','ke₂','ke₃'][i],['blue','green','amber'][i]));
        fact=`A = I₃ · det(kA) = ${fmt(k3)} · hạng(kA) = ${t===0?0:3}`;
        mistake=`det(kA) = k det(A). Thể tích dự đoán bằng ${fmt(t)}.`;
        truth=`Cả ba cạnh nhân k. det(kA) = k³ det(A) = ${fmt(k3)}.`;
        break;
      }
      case 4: {
        const u=[1.5,0,.6], v=[0,1.4,.7], p=add(u,mul(v,t));
        line([sub(u,v),add(u,v),sub(v,u),mul(add(u,v),-1),sub(u,v)],'green',1.2,false,.13);
        line([u,p],'green',1.5,true);
        arrow(u,'u'); arrow(v,'v','amber'); arrow(p,'u + tv','green');
        if(showGhost) line([u,v],'ghost',3,true);
        fact=`A = [u v] · u + tv = ${coords(p)} ∈ C(A)`;
        mistake='Không gian sinh chỉ là đoạn nối hai đầu mút u và v.';
        truth='C(A) là cả mặt phẳng qua O. Cả hai hệ số có thể nhận mọi giá trị thực.';
        break;
      }
      case 5: {
        const a=[1,1,0], x=[1,1,t];
        line([[1,1,-2],[1,1,2]],'green',2);
        arrow(a,'x₀','blue'); arrow(x,'x','green');
        if(showGhost) line([[0,0,-2],[0,0,2]],'ghost',3,true);
        ghost([0,0,t]);
        fact=`Ax = (x₁, x₂) = (1, 1) · hạng A = 2 · x = ${coords(x)}`;
        mistake='Lấy riêng nghiệm thuần nhất (0, 0, t).';
        truth='Đường nghiệm đi qua x₀ = (1, 1, 0) và song song với N(A).';
        break;
      }
      case 6: {
        const w=[1,1,t];
        cube(X,Y,w,'green'); arrow(X,'e₁'); arrow(Y,'e₂','amber'); arrow(w,'w','green');
        if(showGhost) cube(X,Y,Z,'ghost');
        fact=`w = ${coords(w)} · det[e₁ e₂ w] = ${fmt(t)} · hạng = ${t===0?2:3}`;
        mistake='Ba cột luôn cho một khối ba chiều như cơ sở chuẩn.';
        truth=t===0?'w = e₁ + e₂. Ba cột đồng phẳng, chỉ sinh được một mặt phẳng.':'h ≠ 0 nên ba véc tơ độc lập. Thể tích bằng |h|.';
        break;
      }
      case 7: {
        const v=[1,1,0], a=mul(v,t);
        line([[-2,-2,0],[2,2,0]],'axis',1.4,true);
        if(!showGhost) arrow(v,'v','blue'); else ghost(v);
        arrow(a,'Av','green');
        fact=`A = ½ [[λ+1, λ−1], [λ−1, λ+1]] · Av = ${coords(a.slice(0,2))}`;
        mistake='Véc tơ riêng luôn đứng yên, Av = v.';
        truth='Av = λv. λ âm đảo hướng, λ = 0 đưa v về gốc, λ = 1 giữ nguyên v.';
        break;
      }
      case 8: {
        const u=[1,0,0], v=[2,2,0], q=[2*(1-t),2,0];
        arrow(u,'u'); arrow(v,'v','amber'); arrow(q,'r','green');
        line([v,q],'green',1.5,true);
        if(t===1) rightAngle(O,u,q,.27);
        ghost(unit(v));
        fact=`r = v − ${fmt(t)} projᵤ(v) = ${coords(q.slice(0,2))} · uᵀr = ${fmt(q[0])}`;
        mistake='Chuẩn hóa v là đủ để trực giao với u.';
        truth='Trừ toàn bộ hình chiếu lên u để được (0, 2). Sau đó chuẩn hóa thành (0, 1).';
        break;
      }
      case 9: {
        const {b,p,e,basis,rank,m} = projection;
        const size = length(b)||1, d = size*1.13;
        const spatial = m===3, dim=spatial?'ℝ³':'ℝ²';
        const space=rank===0?'{0}':rank===m?dim:rank===1?'đường thẳng':'mặt phẳng';
        if(rank===1) line([mul(basis[0],-d),mul(basis[0],d)],'green',2.4);
        if(rank===2) {
          const u=mul(basis[0],d), v=mul(basis[1],d);
          line([add(u,v),sub(v,u),mul(add(u,v),-1),sub(u,v),add(u,v)],'green',1.3,false,.12);
          for(let i=-3;i<=3;i++){
            const a=mul(u,i/4), c=mul(v,i/4);
            line([add(a,v),sub(a,v)],'green',.8,false,0,.35);
            line([add(c,u),sub(c,u)],'green',.8,false,0,.35);
          }
        }
        if(rank===3) {
          for (const z of [-.6,.6]) {
            const face = [[-1,-1,z],[-1,1,z],[1,1,z],[1,-1,z],[-1,-1,z]];
            line(face.map(a=>mul(a,d)),'green',1,true,.06);
            for(const a of face.slice(0,4)) line([mul(a,d),mul([a[0],a[1],0],d)],'green',1,true);
          }
        }
        const eps = 1e-8*size, exact = length(e)<eps, atOrigin=length(p)<eps;
        if(!exact && !atOrigin) {
          rightAngle(p,mul(p,-1),e,Math.min(size*.075,length(e)*.4,length(p)*.4));
        }
        if(!exact) arrow(b,atOrigin?'b = e':'b');
        arrow(p,exact?'b = p':'p','green');
        if(!exact && !atOrigin) {
          arrow(b,'','amber',p);
          labels.push({p:add(p,mul(e,.5)),text:'e',color:'amber'});
        }
        if(!exact && t<1) {
          const q=sub(b,mul(e,t));
          line([O,q],'violet',2.1,true);
          labels.push({p:q,text:'b − te',color:'violet'});
        }
        if(length(b)===0) {
          if(showGhost) ghost(X);
          mistake='Chiếu véc tơ 0 cho một véc tơ đơn vị.';
          truth='Mọi phép chiếu tuyến tính đều gửi 0 về 0.';
        } else if (exact) {
          if(showGhost) arrow(O,'p′','ghost',b);
          mistake='Coi toàn bộ b là phần dư e, nên p′ = 0.';
          truth='b thuộc C(A), do đó p = b và e = 0.';
        } else {
          if(rank===0) {
            if(showGhost) arrow(b,'p′','ghost');
            mistake='Chiếu lên không gian chỉ chứa 0 vẫn được p′ = b.';
            truth='C(A) = {0} nên p = 0 và e = b.';
          } else {
            const direction=dot(basis[0],p)>0?-1:1;
            const q=add(p,mul(basis[0],direction*size*.46));
            if(showGhost) {
              line([O,q,b],'ghost',2.6,true);
              labels.push({p:q,text:'p′',color:'ghost'});
            }
            mistake='Chọn một điểm p′ bất kỳ trên C(A), dù đoạn nối đến b bị xiên.';
            truth='Hình chiếu p là điểm gần b nhất. e = b − p vuông góc với C(A) nên Aᵀe = 0.';
          }
        }
        fact=`C(A) · ${space} · hạng ${rank} · p = ${coords(p.slice(0,m))} · e = ${coords(e.slice(0,m))}`;
        break;
      }
      case 10: {
        const surface = (x,y,a) => [x,y,x*x+a*y*y];
        mesh((u,v)=>surface(2.4*u-1.2,2.4*v-1.2,t),16,16,'green');
        const slice = a=>Array.from({length:31},(_,i)=>surface(0,(i-15)*.08,a));
        line(slice(t),'blue',2.8);
        if(showGhost) line(slice(1),'ghost',2.8,true);
        labels.push({p:[0,1.2,t*1.44],text:'x = 0',color:'blue'});
        fact=`z = x² + λy² · A = diag(1, ${fmt(t)}) · ${t>0?'Xác định dương':t===0?'Nửa xác định dương':'Không xác định dấu'}`;
        mistake='Đối xứng luôn cho mặt bát như z = x² + y².';
        truth='Lát cắt x = 0 là z = λy². Khi λ âm, mặt có dạng yên ngựa.';
        break;
      }
      case 11: {
        const a=1+t, c=1-t*.6;
        const ellipsoid = (x,y,z,color) => mesh((u,v)=>{
          const r=Math.sin(v*Math.PI), theta=u*2*Math.PI;
          return [r*x*Math.cos(theta),r*y*Math.sin(theta),z*Math.cos(v*Math.PI)];
        },24,14,color);
        ellipsoid(a,1,c,'green');
        if(showGhost) ellipsoid(a,a,a,'ghost');
        arrow(mul(X,a),'σ₁','blue'); arrow(Y,'σ₂','green'); arrow(mul(Z,c),'σ₃','amber');
        fact=`A = Σ = diag${coords([a,1,c])} · ‖A‖₂ = ${fmt(a)}`;
        mistake='Mọi bán kính đều nhân với σ₁.';
        truth='Mỗi phương chính có một hệ số riêng. Ba bán trục là σ₁, σ₂, σ₃.';
        break;
      }
      case 12: {
        const y=[t,1,0], v=[.4,.7,.8], av=add(v,mul(X,.7*t));
        cube(X,Y,Z,'axis',true);
        cube(X,y,Z,'green');
        if(showGhost) cube([1,t,0],Y,Z,'ghost');
        arrow(X,'Ae₁'); arrow(y,'Ae₂','green'); arrow(Z,'Ae₃','amber'); arrow(av,'Av','violet');
        line([O,v],'axis',1.7,true);
        fact=`A(x,y,z) = (x + ay, y, z) · det A = 1 · hạng 3 · v = ${coords(v)} · Av = ${coords(av)}`;
        mistake='Dùng hàng thay cột, trượt theo y như Aᵀ.';
        truth='Ae₂ là cột thứ hai (a, 1, 0). Khối trượt theo x mà vẫn giữ nguyên thể tích.';
        break;
      }
      case 13: {
        const x=[1,1,0], alt=[1,1,t];
        line([[1,1,-2],[1,1,2]],'axis',1.6,true);
        arrow(x,'A⁺b','green');
        if(showGhost) ghost(alt); else arrow(alt,'x(z)','blue');
        if(Math.abs(t)>.2) rightAngle(x,mul(x,-1),sub(alt,x),.16);
        fact=`A = diag(2, 1, 0) · b = (2, 1, 0) · ‖x(z)‖ = ${fmt(length(alt))} · min = √2`;
        mistake='Mọi nghiệm x(z) = (1, 1, z) đều có chuẩn nhỏ nhất.';
        truth='‖x(z)‖² = 2 + z². Chỉ z = 0 cho nghiệm A⁺b = (1, 1, 0).';
        break;
      }
    }
    return {paths,arrows,labels,fact,mistake,truth};
  }

  function paint(canvas,scene,view,alpha) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2,window.devicePixelRatio||1);
    const w = Math.round(W*dpr), h = Math.round(H*dpr);
    if (canvas.width!==w || canvas.height!==h) { canvas.width=w; canvas.height=h; }
    const ctx=canvas.getContext('2d');
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,W,H);
    const dark=document.documentElement.dataset.theme==='dark';
    const colors = dark ?
      {ink:'#edf3ff',axis:'#abb9cc',grid:'#394559',blue:'#80baff',green:'#52e1c1',amber:'#ffc26e',ghost:'#ff799c',violet:'#c6acff',tag:'#151e2e'} :
      {ink:'#17243d',axis:'#62708b',grid:'#d7e0eb',blue:'#2058cf',green:'#00775e',amber:'#a14d08',ghost:'#c1144c',violet:'#743bca',tag:'#ffffff'};
    const {yaw,pitch,radius,center,flat,zoom} = view;
    const cs=Math.cos(yaw), sn=Math.sin(yaw), cp=Math.cos(pitch), sp=Math.sin(pitch);
    const scale = Math.min(W*.44,H*.43)*zoom/radius;
    function project(p){
      const [x,y,z]=sub(p,center);
      return [W/2+scale*(cs*x+sn*y), H/2+scale*((sn*x-cs*y)*sp-z*cp)];
    }
    function draw(points,color,width=1,dash=false,fill=0,opacity=1) {
      ctx.save();
      ctx.lineJoin='round';
      ctx.strokeStyle=ctx.fillStyle=colors[color];
      ctx.beginPath();
      points.forEach((p,i)=>i?ctx.lineTo(...p):ctx.moveTo(...p));
      if(fill) {ctx.globalAlpha=fill*opacity; ctx.fill();}
      ctx.lineWidth=width;
      if(dash) ctx.setLineDash([6,4]);
      ctx.globalAlpha=opacity;
      ctx.stroke();
      ctx.restore();
    }
    function pointer(a,b,color,width,opacity=1) {
      const dx=b[0]-a[0],dy=b[1]-a[1],d=Math.hypot(dx,dy);
      if(d<3) return;
      const k=Math.min(10,d*.45)/d, x=dx*k, y=dy*k;
      draw([a,[b[0]-x*.8,b[1]-y*.8]],color,width,color==='ghost',0,opacity);
      draw([b,[b[0]-x-y*.42,b[1]-y+x*.42],[b[0]-x+y*.42,b[1]-y-x*.42],b],color,1,false,1,opacity);
    }
    const markers = [...scene.labels];
    const spacing = 2**Math.round(Math.log2(radius/4));
    const extent = spacing*6;
    if(view.grid) for(let i=-6;i<=6;i++) {
      const a=i*spacing;
      draw([project([a,-extent,0]),project([a,extent,0])],'grid');
      draw([project([-extent,a,0]),project([extent,a,0])],'grid');
    }
    (flat?[X,Y]:[X,Y,Z]).forEach((axis,i)=>{
      const end=mul(axis,radius*.95+center[i]);
      pointer(project(mul(axis,-radius)),project(end),'axis',1.3);
      markers.push({p:end,text:['x','y','z'][i],color:'axis'});
    });
    for(const {points,color,width,dash,fill,alpha:opacity} of scene.paths) {
      draw(points.map(project),color,width,dash,fill,opacity*(color==='ghost'?alpha:1));
    }
    for(const {from,p,color} of scene.arrows) {
      const isGhost=color==='ghost';
      pointer(project(from),project(p),color,isGhost?2.8:3,isGhost?alpha:1);
    }
    const occupied=[];
    ctx.font='600 13px "Segoe UI", sans-serif';
    ctx.textBaseline='middle';
    for(const {p,text,color} of markers) {
      const [x,y]=project(p);
      if(x<0||x>W||y<0||y>H) continue;
      ctx.fillStyle=colors[color];
      ctx.beginPath(); ctx.arc(x,y,color==='axis'?0:3,0,2*Math.PI); ctx.fill();
      const tw=ctx.measureText(text).width+12;
      let box;
      for(const [dx,dy] of [[6,-25],[7,5],[-tw-6,-25],[-tw-6,5],[-tw/2,-48],[-tw/2,25],[15,-11],[-tw-15,-11]]){
        const l=clamp(x+dx,3,W-tw-3), top=clamp(y+dy,3,H-25);
        if(!occupied.some(r=>l<r[2]+2 && l+tw+2>r[0] && top<r[3]+2 && top+24>r[1])){
          box=[l,top,l+tw,top+22]; break;
        }
      }
      if(!box) continue;
      occupied.push(box);
      const [l,top]=box;
      if(Math.hypot(l+tw/2-x,top+11-y)>32) draw([[x,y],[l+tw/2,top+11]],color,.85);
      ctx.beginPath(); ctx.roundRect(l,top,tw,22,5);
      ctx.fillStyle=colors.tag;ctx.fill();
      ctx.fillStyle=colors[color];ctx.fillText(text,l+6,top+11);
    }
  }

  function mount(host,id,input) {
    const [title,param,min,max,initial,radius,center,flat] = lessons[id];
    const data = id===9 ? projectionData(input) : null;
    const isFlat = data ? data.m===2 : !!flat;
    const settings=window.MathHelpStorage.getSettings();
    const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
    const allowSpin=!isFlat && !input && settings.motion3d && settings.animations && !motionQuery.matches;
    const view = {
      flat:isFlat, grid:true,
      radius:data ? (length(data.b)||1)*1.21 : radius,
      center:data ? mul(data.b,.19) : center
    };
    const defaultView = () => Object.assign(view,{yaw:isFlat?0:data?-.26:-.59,pitch:isFlat?Math.PI/2:data?1.13:.52,zoom:1});
    defaultView();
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
            <button type="button" data-act="step">${input ? 'Từng bước' : 'Bước mô phỏng'}</button>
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
    const listen = (el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal});
    let anim=0, drag, paused=false, scene;
    // A learner's first interaction locks the view until the next lesson.
    let rotating=allowSpin, spin=0, lastFrame=0;
    function rotate(now) {
      if(!rotating || motionQuery.matches) return;
      if(lastFrame && now-lastFrame<33) {spin=requestAnimationFrame(rotate); return;}
      if(lastFrame) view.yaw+=Math.min(now-lastFrame,80)*.00017*(settings.rotationSpeed||1);
      lastFrame=now;
      draw();
      spin=requestAnimationFrame(rotate);
    }
    const visible = new IntersectionObserver(([entry])=>{
      cancelAnimationFrame(spin);
      lastFrame=0;
      if(entry.isIntersecting && rotating) spin=requestAnimationFrame(rotate);
    });
    if(rotating) visible.observe(canvas);
    const lock = () => {
      rotating=false;
      cancelAnimationFrame(spin);
      visible.disconnect();
    };
    for(const type of ['pointerdown','focusin','keydown','click']) listen(host,type,lock);
    listen(motionQuery,'change',lock);
    const draw=()=>paint(canvas,scene,view,Number(opacity.value)/100);
    function update() {
      const t=Number(slider.value);
      scene=frame(id,t,data,!ghostBox.hidden);
      get('output').value=fmt(t);
      get('.lab-fact').textContent=scene.fact;
      get('.lab-wrong').textContent=scene.mistake;
      get('.lab-right').textContent=scene.truth;
      draw();
    }
    function stop(pause=false) {
      cancelAnimationFrame(anim);
      anim=0; paused=pause;
      play.textContent=pause?'Tiếp tục':'Phát lại';
    }
    function replay() {
      if(anim) {stop(true);return;}
      const reduced = !settings.animations || motionQuery.matches;
      const from=paused?Number(slider.value):min;
      const duration=3600*(max-from)/(max-min);
      const start=performance.now();
      play.textContent='Tạm dừng';
      function tick(now) {
        const f=clamp((now-start)/(duration||1),0,1);
        const progress = reduced ? Math.floor(f*5)/5 : f;
        const val = from+(max-from)*progress;
        if(Math.abs(Number(slider.value)-val)>.004 || f===1) {
          slider.value=val;
          update();
        }
        if(f===1) stop();
        else anim=requestAnimationFrame(tick);
      }
      anim=requestAnimationFrame(tick);
    }
    function action(key) {
      switch(key) {
        case 'left': view.yaw-=.18; break;
        case 'right': view.yaw+=.18; break;
        case 'down': view.pitch-=.14; break;
        case 'up': view.pitch+=.14; break;
        case 'plus': view.zoom*=1.15; break;
        case 'minus': view.zoom/=1.15; break;
        case 'grid':
          view.grid=!view.grid;
          get('[data-act="grid"]').setAttribute('aria-pressed',view.grid);
          break;
        case 'reset': defaultView(); break;
        case 'play': replay(); return;
        case 'step':
          stop();
          slider.value = Number(slider.value)>=max ? min : Math.min(max,Number(slider.value)+(max-min)/10);
          update(); return;
        case 'ghost':
          ghostBox.hidden=!ghostBox.hidden;
          get('[data-act="ghost"]').setAttribute('aria-expanded',!ghostBox.hidden);
          update(); return;
      }
      view.zoom=clamp(view.zoom,.5,3);
      if(!isFlat) view.pitch=clamp(view.pitch,-1.52,1.52);
      draw();
    }
    listen(host,'click',e=>{if(e.target.dataset.act) action(e.target.dataset.act);});
    listen(slider,'input',()=>{stop();update();});
    listen(opacity,'input',()=>{get('#lab-compare output').value=opacity.value+'%';draw();});
    listen(canvas,'keydown',e=>{
      const key=({'+':'plus','=':'plus','-':'minus',Home:'reset',ArrowLeft:'left',ArrowRight:'right',ArrowUp:'up',ArrowDown:'down'})[e.key];
      if(!key || isFlat&&e.key.startsWith('Arrow')) return;
      e.preventDefault();e.stopPropagation();action(key);
    });
    if(!isFlat){
      listen(canvas,'pointerdown',e=>{
        canvas.setPointerCapture(e.pointerId);
        drag=[e.clientX,e.clientY,view.yaw,view.pitch];
      });
      listen(canvas,'pointermove',e=>{
        if(!drag || !canvas.hasPointerCapture(e.pointerId))return;
        view.yaw=drag[2]-(e.clientX-drag[0])*.012;
        view.pitch=clamp(drag[3]+(e.clientY-drag[1])*.012,-1.52,1.52);
        draw();
      });
      listen(canvas,'lostpointercapture',()=>{drag=null;});
    }
    update();
    const resize=new ResizeObserver(draw);
    resize.observe(canvas);
    const theme=new MutationObserver(draw);
    theme.observe(document.documentElement,{attributes:true,attributeFilter:['data-theme']});
    return {destroy(){
      lock(); stop(); abort.abort(); resize.disconnect(); theme.disconnect(); host.replaceChildren();
    }};
  }
  window.MathLab={mount};
})();
