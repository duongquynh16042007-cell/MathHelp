/* MathHelp — interactive multivariable calculus figures (Giải tích hàm nhiều biến).
   Exact same mount/control/theme/keyboard architecture as frontend_MathDSTT. */
(() => {
  'use strict';
  const O = [0, 0, 0], X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1];
  const add = (a, b) => a.map((x, i) => x + b[i]);
  const mul = (a, t) => a.map(x => x * t);
  const sub = (a, b) => add(a, mul(b, -1));
  const length = a => Math.hypot(...a);
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  const fmt = x => Math.abs(x) < 1e-10 ? '0' :
    Math.abs(x) < .001 || Math.abs(x) > 1e5 ? x.toExponential(2) : String(+x.toFixed(3));
  const coords = a => '(' + a.map(fmt).join(', ') + ')';

  // [title, paramLabel, min, max, initial, radius, center, flat]
  const lessons = {
    1: ['Quỹ đạo elip & vận tốc', 'Thời điểm t', 0, 3.14, 0.55, 4.6, O, true],
    2: ['Lát cắt & tiếp diện paraboloid', 'Hoành độ x₀', -1.2, 1.2, 0.7, 2.5, [0, 0, 0.5], false],
    3: ['Gradient & đạo hàm theo hướng', 'Góc hướng θ (°)', 0, 360, 35, 2.6, O, true],
    4: ['Quy tắc dây chuyền trên đường tròn', 'Tham số t', 0, 6.28, 0.9, 2.5, O, true],
    5: ['Cực trị tự do: mặt yên ngựa ↔ chảo', 'Hệ số a trong ax² + y²', -1, 1, -0.8, 2.35, O, false],
    6: ['Lagrange: đường mức & ràng buộc', 'Mức c = x² + 2y²', 0.5, 2.4, 2.0, 2.0, O, true],
    7: ['Tổng Riemann dưới z = f(x, y)', 'Số lát chia n', 3, 12, 6, 2.4, [0.8, 0.8, 0.6], false],
    8: ['Hình chữ nhật cực r dr dθ', 'Bán kính r', 0.4, 1.8, 1.15, 2.3, O, true],
    9: ['Tứ diện x + y + z ≤ 1', 'Mức cắt z = h', 0, 1, 0.35, 1.8, [0.4, 0.4, 0.35], false],
    10: ['Khối cầu & góc cực φ (tọa độ cầu)', 'Góc mở φ (°)', 20, 180, 75, 2.1, [0, 0, 0.25], false],
    11: ['Công của lực dọc đường cong C', 'Tham số t', 0, 1, 0.65, 1.65, [0.55, 0.55, 0], true],
    12: ['Định lý Green & lưu số quanh vòng', 'Bán kính R', 0.4, 1.5, 1.0, 2.2, O, true],
    13: ['Thông lượng & mặt cầu định hướng', 'Bán kính R', 0.5, 1.4, 1.0, 2.1, O, false]
  };

  function frame(id, t, _extra, showGhost) {
    const paths = [], arrows = [], labels = [];
    let fact = '', mistake = '', truth = '';
    const line = (points, color = 'ink', width = 1.5, dash = false, fill = 0, alpha = 1) =>
      paths.push({ points, color, width, dash, fill, alpha });
    const arrow = (p, text, color = 'blue', from = O) => {
      arrows.push({ from, p, color });
      if (text) labels.push({ p, text, color });
    };
    const mesh = (fn, nu, nv, color) => {
      const row = (i, j) => fn(i / nu, j / nv);
      for (let i = 0; i <= nu; i++) line(Array.from({ length: nv + 1 }, (_, j) => row(i, j)), color, 1.1, color === 'ghost', 0, .72);
      for (let j = 0; j <= nv; j++) line(Array.from({ length: nu + 1 }, (_, i) => row(i, j)), color, .95, color === 'ghost', 0, .56);
    };

    switch (id) {
      case 1: {
        // R(t) = (4 cos 2t, 3 sin 2t)
        const elip = [];
        for (let i = 0; i <= 72; i++) {
          const a = (i / 72) * Math.PI * 2;
          elip.push([4 * Math.cos(a), 3 * Math.sin(a), 0]);
        }
        line(elip, 'green', 2.0, false, 0.08);
        const P = [4 * Math.cos(2 * t), 3 * Math.sin(2 * t), 0];
        const v = [-8 * Math.sin(2 * t), 6 * Math.cos(2 * t), 0];
        const acc = mul(P, -0.35);
        const spd = Math.hypot(v[0], v[1]);
        arrow(P, 'R(t)', 'blue');
        arrow(add(P, mul(v, 0.22)), 'v', 'green', P);
        arrow(add(P, acc), 'a', 'amber', P);
        if (showGhost) {
          line([[0, 3, 0], [0, -3, 0]], 'ghost', 2.2, true);
          labels.push({ p: [0, 3, 0], text: 'v_max = 8', color: 'ghost' });
        }
        fact = `R(t) = ${coords(P.slice(0, 2))} · |v| = ${fmt(spd)} (min = 6 tại (±4,0), max = 8 tại (0,±3))`;
        mistake = 'Nghĩ rằng tốc độ lớn nhất ở hai đầu trục lớn (±4, 0).';
        truth = 'Khi sin 2t = 0 tại (±4, 0), v = 6 (nhỏ nhất); khi sin²2t = 1 tại (0, ±3), v = 8 (lớn nhất).';
        break;
      }
      case 2: {
        // z = 0.5(x^2 + y^2), tangent plane at (x0, 0.4)
        const f = (x, y) => 0.5 * (x * x + y * y);
        const y0 = 0.4, z0 = f(t, y0), fx = t, fy = y0;
        mesh((u, v) => {
          const x = -1.4 + 2.8 * u, y = -1.4 + 2.8 * v;
          return [x, y, f(x, y)];
        }, 14, 14, 'green');
        const sliceX = Array.from({ length: 29 }, (_, i) => {
          const x = -1.4 + (i / 28) * 2.8;
          return [x, y0, f(x, y0)];
        });
        line(sliceX, 'blue', 2.6);
        const r = 0.55;
        const corners = [
          [t - r, y0 - r], [t + r, y0 - r], [t + r, y0 + r], [t - r, y0 + r], [t - r, y0 - r]
        ].map(([x, y]) => [x, y, z0 + fx * (x - t) + fy * (y - y0)]);
        line(corners, 'amber', 2.0, false, 0.2);
        const P = [t, y0, z0];
        arrow(add(P, [-fx * 0.6, -fy * 0.6, 0.6]), 'N', 'violet', P);
        if (showGhost) line([[t - r, y0, z0], [t + r, y0, z0]], 'ghost', 2.4, true);
        fact = `P₀ = ${coords(P)} · fₓ = ${fmt(fx)} · fᵧ = ${fmt(fy)} · N = (${fmt(-fx)}, ${fmt(-fy)}, 1)`;
        mistake = 'Đặt mặt phẳng tiếp xúc nằm ngang dù fₓ, fᵧ ≠ 0.';
        truth = 'Mặt phẳng tiếp xúc nghiêng theo độ dốc fₓ theo Ox và fᵧ theo Oy.';
        break;
      }
      case 3: {
        // Level curves of f = 0.4 x^2 + 0.6 y^2 at P0 = (1.1, 0.9)
        const P = [1.1, 0.9, 0];
        for (const c of [0.35, 0.97, 1.8]) {
          const ring = [];
          for (let i = 0; i <= 64; i++) {
            const a = (i / 64) * Math.PI * 2;
            ring.push([Math.sqrt(c / 0.4) * Math.cos(a), Math.sqrt(c / 0.6) * Math.sin(a), 0]);
          }
          line(ring, c === 0.97 ? 'green' : 'axis', c === 0.97 ? 2.1 : 1.0, c !== 0.97);
        }
        const grad = [0.8 * P[0], 1.2 * P[1], 0];
        const rad = (t * Math.PI) / 180;
        const u = [Math.cos(rad), Math.sin(rad), 0];
        const df = grad[0] * u[0] + grad[1] * u[1];
        arrow(add(P, mul(grad, 0.65)), '∇f', 'green', P);
        arrow(add(P, u), 'u', 'blue', P);
        if (showGhost) arrow(add(P, mul(u, 1.8)), 'Chưa chuẩn hóa', 'ghost', P);
        fact = `P₀ = (1.1, 0.9) · ∇f = ${coords(grad.slice(0, 2))} · |∇f| = ${fmt(length(grad))} · df/ds = ${fmt(df)}`;
        mistake = 'Nhân trực tiếp ∇f với v chưa chuẩn hóa thành véc tơ đơn vị u.';
        truth = 'df/ds = ∇f · u với |u| = 1; lớn nhất bằng |∇f| khi u cùng hướng ∇f.';
        break;
      }
      case 4: {
        // w = 3x^2 + 2xy - y^2 on unit circle x=cos t, y=sin t
        const circ = Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return [Math.cos(a), Math.sin(a), 0];
        });
        line(circ, 'green', 1.9);
        const x = Math.cos(t), y = Math.sin(t);
        const dx = -Math.sin(t), dy = Math.cos(t);
        const dw = 2 * Math.cos(2 * t) - 4 * Math.sin(2 * t);
        const P = [x, y, 0];
        arrow(P, 'P(t)', 'blue');
        arrow(add(P, [dx * 0.7, dy * 0.7, 0]), 'R′(t)', 'amber', P);
        if (showGhost) arrow(add(P, [x * 0.6, y * 0.6, 0]), '∇f sai', 'ghost', P);
        fact = `x = ${fmt(x)} · y = ${fmt(y)} · dw/dt = 2cos2t − 4sin2t = ${fmt(dw)}`;
        mistake = 'Bỏ sót một nhánh của quy tắc dây chuyền ∂w/∂y · dy/dt.';
        truth = 'Khi cả x, y đều phụ thuộc t, phải cộng đủ hai nhánh (∂w/∂x)(dx/dt) + (∂w/∂y)(dy/dt).';
        break;
      }
      case 5: {
        // z = a x^2 + y^2
        const surf = (x, y, a) => [x, y, a * x * x + y * y];
        mesh((u, v) => surf(2.2 * u - 1.1, 2.2 * v - 1.1, t), 15, 15, 'green');
        const slice = Array.from({ length: 29 }, (_, i) => {
          const x = -1.1 + (i / 28) * 2.2;
          return surf(x, 0, t);
        });
        line(slice, 'blue', 2.6);
        if (showGhost) line(Array.from({ length: 29 }, (_, i) => surf(-1.1 + (i / 28) * 2.2, 0, 1)), 'ghost', 2.4, true);
        const D = 4 * t;
        const kind = D > 0 ? 'Cực tiểu (D > 0, A > 0)' : D < 0 ? 'Yên ngựa (D < 0)' : 'D = 0 (chưa kết luận)';
        fact = `z = ${fmt(t)}x² + y² · D = AC − B² = ${fmt(D)} · ${kind}`;
        mistake = 'Mọi điểm dừng (fₓ = fᵧ = 0) đều là điểm cực trị.';
        truth = 'Khi D = 4a < 0 mặt uốn ngược theo trục Ox tạo điểm yên ngựa tại (0, 0).';
        break;
      }
      case 6: {
        // f = x^2 + 2y^2 = c with g = x^2 + y^2 - 1 = 0
        const circ = Array.from({ length: 73 }, (_, i) => {
          const a = (i / 72) * Math.PI * 2;
          return [Math.cos(a), Math.sin(a), 0];
        });
        line(circ, 'blue', 2.3);
        const ell = Array.from({ length: 73 }, (_, i) => {
          const a = (i / 72) * Math.PI * 2;
          return [Math.sqrt(t) * Math.cos(a), Math.sqrt(t / 2) * Math.sin(a), 0];
        });
        line(ell, 'green', 2.2, false, 0.1);
        arrow([0, 1, 0], 'Max (0,1)', 'amber', [0, 1, 0]);
        arrow([0, 1.45, 0], '∇f ∥ ∇g', 'violet', [0, 1, 0]);
        if (showGhost) arrow([1, 0, 0], 'Min (1,0)', 'ghost', [1, 0, 0]);
        const touches = Math.abs(t - 1) < 0.08 ? 'Tiếp xúc tại (±1, 0) — GTNN!' :
          Math.abs(t - 2) < 0.08 ? 'Tiếp xúc tại (0, ±1) — GTLN!' :
          t < 1 || t > 2 ? 'Không giao nhau với đường tròn' : 'Cắt đường tròn (chưa tối ưu)';
        fact = `x² + 2y² = ${fmt(t)} trên x² + y² = 1 · ${touches}`;
        mistake = 'Dùng điểm dừng tự do (0, 0) cho bài toán ràng buộc g = 0.';
        truth = 'Cực trị nằm tại nơi đường mức f = c tiếp xúc đường tròn g = 0: c = 1 và c = 2.';
        break;
      }
      case 7: {
        const n = Math.max(2, Math.round(t));
        const dx = 1.6 / n;
        let vol = 0;
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < n; j++) {
            const x = i * dx, y = j * dx;
            const z = 0.25 + 0.35 * ((x + dx / 2) + (y + dx / 2));
            vol += z * dx * dx;
            if ((i + j) % 2 === 0 || n <= 6) {
              line([[x, y, 0], [x + dx, y, 0], [x + dx, y + dx, 0], [x, y + dx, 0], [x, y, 0]], 'green', 0.9, false, 0.14);
              line([[x, y, z], [x + dx, y, z], [x + dx, y + dx, z], [x, y + dx, z], [x, y, z]], 'blue', 1.0, false, 0.12);
              line([[x + dx, y + dx, 0], [x + dx, y + dx, z]], 'green', 0.8);
            }
          }
        }
        const exact = 1.6 * 1.6 * (0.25 + 0.35 * 1.6);
        if (showGhost) labels.push({ p: [0.8, 0.8, 1.35], text: 'Chính xác: ' + fmt(exact), color: 'ghost' });
        fact = `n = ${n}×${n} ô · Tổng Riemann ≈ ${fmt(vol)} · Chính xác = ${fmt(exact)}`;
        mistake = 'Lấy tổng Riemann thô bằng chính giá trị tích phân.';
        truth = 'Khi số ô chia n → ∞, tổng thể tích các cột hộp hội tụ về ∬_R f(x, y) dA.';
        break;
      }
      case 8: {
        // Polar rectangle element r dr dtheta
        const dr = 0.35, t0 = 0.55, dt = 0.45;
        for (const rr of [0.6, 1.15, 1.7]) {
          line(Array.from({ length: 40 }, (_, i) => {
            const a = (i / 39) * Math.PI * 0.7;
            return [rr * Math.cos(a), rr * Math.sin(a), 0];
          }), 'axis', 0.9, true);
        }
        const patch = [];
        for (let i = 0; i <= 12; i++) {
          const a = t0 + (i / 12) * dt;
          patch.push([t * Math.cos(a), t * Math.sin(a), 0]);
        }
        for (let i = 12; i >= 0; i--) {
          const a = t0 + (i / 12) * dt;
          patch.push([(t + dr) * Math.cos(a), (t + dr) * Math.sin(a), 0]);
        }
        patch.push(patch[0]);
        line(patch, 'green', 2.2, false, 0.28);
        arrow([t * Math.cos(t0), t * Math.sin(t0), 0], 'r', 'blue');
        if (showGhost) labels.push({ p: [t * 0.7, t * 0.65, 0], text: 'dr·dθ (sai)', color: 'ghost' });
        fact = `dA ≈ r·dr·dθ · r = ${fmt(t)} · Hệ số Jacobian |J| = r = ${fmt(t)}`;
        mistake = 'Đổi dx dy thành dr dθ mà quên nhân thêm r.';
        truth = 'Cạnh cung tròn có độ dài r dθ tăng theo bán kính r, nên dA = r dr dθ.';
        break;
      }
      case 9: {
        // Tetrahedron x, y, z >= 0, x + y + z <= 1 with slice z = t
        line([[0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 0]], 'green', 2.0, false, 0.1);
        line([[1, 0, 0], [0, 0, 1], [0, 1, 0]], 'blue', 1.8);
        line([[0, 0, 0], [0, 0, 1]], 'axis', 1.5);
        const s = 1 - t;
        line([[0, 0, t], [s, 0, t], [0, s, t], [0, 0, t]], 'amber', 2.3, false, 0.25);
        if (showGhost) line([[0, 0, t], [1, 0, t], [0, 1, t], [0, 0, t]], 'ghost', 1.6, true);
        fact = `Lát cắt z = ${fmt(t)} · Tam giác cạnh (1 − z) = ${fmt(s)} · Diện tích = ${fmt(0.5 * s * s)}`;
        mistake = 'Giữ nguyên cận x, y ∈ [0, 1] khi cắt ở độ cao z > 0.';
        truth = 'Trên lát cắt z cố định, biên x + y = 1 − z thu nhỏ dần về đỉnh (0, 0, 1).';
        break;
      }
      case 10: {
        // Spherical cap 0 <= phi <= t deg, R = 1.2
        const R = 1.2, phiMax = (t * Math.PI) / 180;
        mesh((u, v) => {
          const ph = v * Math.PI, th = u * Math.PI * 2;
          return [R * Math.sin(ph) * Math.cos(th), R * Math.sin(ph) * Math.sin(th), R * Math.cos(ph)];
        }, 18, 12, 'axis');
        mesh((u, v) => {
          const ph = v * phiMax, th = u * Math.PI * 2;
          return [R * Math.sin(ph) * Math.cos(th), R * Math.sin(ph) * Math.sin(th), R * Math.cos(ph)];
        }, 18, 8, 'green');
        const rim = Array.from({ length: 49 }, (_, i) => {
          const th = (i / 48) * Math.PI * 2;
          return [R * Math.sin(phiMax) * Math.cos(th), R * Math.sin(phiMax) * Math.sin(th), R * Math.cos(phiMax)];
        });
        line(rim, 'amber', 2.4);
        const V = (2 * Math.PI / 3) * R ** 3 * (1 - Math.cos(phiMax));
        if (showGhost) labels.push({ p: [0, 0, R + 0.25], text: 'dV = ρ²sinφ dρdφdθ', color: 'ghost' });
        fact = `φ₀ = ${Math.round(t)}° · sin φ₀ = ${fmt(Math.sin(phiMax))} · V chỏm cầu = ${fmt(V)}`;
        mistake = 'Đo góc φ từ mặt phẳng Oxy hoặc quên sin φ trong Jacobian.';
        truth = 'Trong bài giảng, φ đo từ tia dương Oz (0 ≤ φ ≤ π) và dV = ρ² sin φ dρ dφ dθ.';
        break;
      }
      case 11: {
        // Line integral work along y = x^2 vs y = x
        const pLine = [[0, 0, 0], [1, 1, 0]];
        const pPara = Array.from({ length: 30 }, (_, i) => {
          const x = i / 29;
          return [x, x * x, 0];
        });
        line(pLine, 'axis', 1.6, true);
        line(pPara, 'green', 2.4);
        const P = [t, t * t, 0];
        const F = [t * t * t * t, t - 2 * t * t, 0];
        arrow(P, 'P(t)', 'blue');
        arrow(add(P, mul(F, 0.45)), 'F', 'amber', P);
        arrow(add(P, mul([1, 2 * t, 0], 0.28)), 'dR', 'violet', P);
        if (showGhost) labels.push({ p: [0.35, 0.65, 0], text: 'y=x: I = −1/4', color: 'ghost' });
        fact = `Trên y = x²: I = −2/15 ≈ −0.133 · Trên y = x: I = −1/4 = −0.25`;
        mistake = 'Mặc định hai đường cùng điểm đầu/cuối luôn cho cùng tích phân đường.';
        truth = 'Vì trường không bảo toàn, công dọc parabol (−2/15) khác dọc đường thẳng (−1/4).';
        break;
      }
      case 12: {
        // Green's theorem: F = (-y, x), curl = 2, circulation = 2 pi R^2
        const circ = Array.from({ length: 65 }, (_, i) => {
          const a = (i / 64) * Math.PI * 2;
          return [t * Math.cos(a), t * Math.sin(a), 0];
        });
        line(circ, 'green', 2.4, false, 0.14);
        for (let i = 0; i < 8; i++) {
          const a = (i / 8) * Math.PI * 2;
          const pt = [t * Math.cos(a), t * Math.sin(a), 0];
          const fv = [-0.45 * t * Math.sin(a), 0.45 * t * Math.cos(a), 0];
          arrow(add(pt, fv), '', 'blue', pt);
        }
        const C = 2 * Math.PI * t * t;
        if (showGhost) labels.push({ p: [0, 0, 0], text: 'Cùng chiều KĐH: −' + fmt(C), color: 'ghost' });
        fact = `F = (−y, x) · curl F = 2 · R = ${fmt(t)} · ∮_C F·dR = ∬ 2 dA = ${fmt(C)}`;
        mistake = 'Quên đảo dấu khi đường cong kín định hướng cùng chiều kim đồng hồ.';
        truth = 'Định hướng dương (ngược chiều KĐH) giữ miền trong ở bên trái nên lưu số bằng +2πR².';
        break;
      }
      case 13: {
        // Gauss divergence theorem on sphere radius R, F = (x, y, z), div = 3
        const R = t;
        mesh((u, v) => {
          const ph = v * Math.PI, th = u * Math.PI * 2;
          return [R * Math.sin(ph) * Math.cos(th), R * Math.sin(ph) * Math.sin(th), R * Math.cos(ph)];
        }, 16, 10, 'green');
        const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
        dirs.forEach(d => arrow(mul(d, R + 0.4), 'n', 'amber', mul(d, R)));
        const flux = 4 * Math.PI * R ** 3;
        if (showGhost) labels.push({ p: [0, 0, 0], text: 'div F = 3', color: 'ghost' });
        fact = `F = (x, y, z) · div F = 3 · R = ${fmt(R)} · ∯ F·n dS = ∭ 3 dV = 4πR³ = ${fmt(flux)}`;
        mistake = 'Áp dụng định lý phân nhánh Gauss cho mặt không kín.';
        truth = 'Định lý Gauss chỉ áp dụng khi S là mặt kín hướng ra ngoài bao trọn miền R.';
        break;
      }
    }
    return { paths, arrows, labels, fact, mistake, truth };
  }

  function paint(canvas, scene, view, alpha) {
    const W = canvas.clientWidth, H = canvas.clientHeight;
    if (!W || !H) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.round(W * dpr), h = Math.round(H * dpr);
    if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const dark = document.documentElement.dataset.theme === 'dark';
    const colors = dark ?
      { ink: '#edf3ff', axis: '#abb9cc', grid: '#394559', blue: '#80baff', green: '#52e1c1', amber: '#ffc26e', ghost: '#ff799c', violet: '#c6acff', tag: '#151e2e' } :
      { ink: '#17243d', axis: '#62708b', grid: '#d7e0eb', blue: '#2058cf', green: '#00775e', amber: '#a14d08', ghost: '#c1144c', violet: '#743bca', tag: '#ffffff' };
    const { yaw, pitch, radius, center, flat, zoom } = view;
    const cs = Math.cos(yaw), sn = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const scale = Math.min(W * .44, H * .43) * zoom / radius;
    function project(pt) {
      const [x, y, z] = sub(pt, center);
      return [W / 2 + scale * (cs * x + sn * y), H / 2 + scale * ((sn * x - cs * y) * sp - z * cp)];
    }
    function draw(points, color, width = 1, dash = false, fill = 0, opacity = 1) {
      ctx.save();
      ctx.lineJoin = 'round';
      ctx.strokeStyle = ctx.fillStyle = colors[color] || colors.ink;
      ctx.beginPath();
      points.forEach((pt, i) => i ? ctx.lineTo(...pt) : ctx.moveTo(...pt));
      if (fill) { ctx.globalAlpha = fill * opacity; ctx.fill(); }
      ctx.lineWidth = width;
      if (dash) ctx.setLineDash([6, 4]);
      ctx.globalAlpha = opacity;
      ctx.stroke();
      ctx.restore();
    }
    function pointer(a, b, color, width, opacity = 1) {
      const dx = b[0] - a[0], dy = b[1] - a[1], d = Math.hypot(dx, dy);
      if (d < 3) return;
      const k = Math.min(10, d * .45) / d, x = dx * k, y = dy * k;
      draw([a, [b[0] - x * .8, b[1] - y * .8]], color, width, color === 'ghost', 0, opacity);
      draw([b, [b[0] - x - y * .42, b[1] - y + x * .42], [b[0] - x + y * .42, b[1] - y - x * .42], b], color, 1, false, 1, opacity);
    }
    const markers = [...scene.labels];
    const spacing = 2 ** Math.round(Math.log2(radius / 4));
    const extent = spacing * 6;
    if (view.grid) for (let i = -6; i <= 6; i++) {
      const a = i * spacing;
      draw([project([a, -extent, 0]), project([a, extent, 0])], 'grid');
      draw([project([-extent, a, 0]), project([extent, a, 0])], 'grid');
    }
    (flat ? [X, Y] : [X, Y, Z]).forEach((axis, i) => {
      const end = mul(axis, radius * .95 + center[i]);
      pointer(project(mul(axis, -radius)), project(end), 'axis', 1.3);
      markers.push({ p: end, text: ['x', 'y', 'z'][i], color: 'axis' });
    });
    for (const { points, color, width, dash, fill, alpha: opacity } of scene.paths) {
      draw(points.map(project), color, width, dash, fill, opacity * (color === 'ghost' ? alpha : 1));
    }
    for (const { from, p: to, color } of scene.arrows) {
      const isGhost = color === 'ghost';
      pointer(project(from), project(to), color, isGhost ? 2.8 : 3, isGhost ? alpha : 1);
    }
    const occupied = [];
    ctx.font = '600 13px "Segoe UI", sans-serif';
    ctx.textBaseline = 'middle';
    for (const { p: pt, text, color } of markers) {
      if (!text) continue;
      const [x, y] = project(pt);
      if (x < 0 || x > W || y < 0 || y > H) continue;
      ctx.fillStyle = colors[color] || colors.ink;
      ctx.beginPath(); ctx.arc(x, y, color === 'axis' ? 0 : 3, 0, 2 * Math.PI); ctx.fill();
      const tw = ctx.measureText(text).width + 12;
      let box;
      for (const [dx, dy] of [[6, -25], [7, 5], [-tw - 6, -25], [-tw - 6, 5], [-tw / 2, -48], [-tw / 2, 25], [15, -11], [-tw - 15, -11]]) {
        const l = clamp(x + dx, 3, W - tw - 3), top = clamp(y + dy, 3, H - 25);
        if (!occupied.some(r => l < r[2] + 2 && l + tw + 2 > r[0] && top < r[3] + 2 && top + 24 > r[1])) {
          box = [l, top, l + tw, top + 22]; break;
        }
      }
      if (!box) continue;
      occupied.push(box);
      const [l, top] = box;
      if (Math.hypot(l + tw / 2 - x, top + 11 - y) > 32) draw([[x, y], [l + tw / 2, top + 11]], color, .85);
      ctx.beginPath(); ctx.roundRect(l, top, tw, 22, 5);
      ctx.fillStyle = colors.tag; ctx.fill();
      ctx.fillStyle = colors[color] || colors.ink; ctx.fillText(text, l + 6, top + 11);
    }
  }

  function mount(host, id) {
    const cfg = lessons[id] || lessons[1];
    const [title, param, min, max, initial, radius, center, flat] = cfg;
    const isFlat = !!flat;
    const settings = window.MathHelpStorage.getSettings();
    const motionQuery = matchMedia('(prefers-reduced-motion: reduce)');
    const allowSpin = !isFlat && settings.motion3d && settings.animations && !motionQuery.matches;
    const view = { flat: isFlat, grid: true, radius, center };
    const defaultView = () => Object.assign(view, { yaw: isFlat ? 0 : -.59, pitch: isFlat ? Math.PI / 2 : .52, zoom: 1 });
    defaultView();
    host.innerHTML = `
      <section class="math-lab" aria-label="${title}">
        <header><strong>${title}</strong><span>${isFlat ? '2D' : '3D'}</span></header>
        <p class="lab-fact"></p>
        <canvas role="img" tabindex="0" aria-label="${title}. Phím cộng, trừ để thu phóng.${isFlat ? '' : ' Kéo hoặc dùng các phím mũi tên để xoay.'}"></canvas>
        <div class="lab-tools">
          ${isFlat ? '' : `<button type="button" data-act="left" aria-label="Xoay trái">↶</button>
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
            <button type="button" data-act="step">Từng bước</button>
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
    const get = s => host.querySelector(s);
    const canvas = get('canvas'), slider = get('input'), ghostBox = get('#lab-compare');
    const opacity = get('#lab-compare input'), play = get('[data-act="play"]');
    const abort = new AbortController();
    const listen = (el, type, fn) => el.addEventListener(type, fn, { signal: abort.signal });
    let anim = 0, drag, paused = false, scene;
    let rotating = allowSpin, spin = 0, lastFrame = 0;
    function rotate(now) {
      if (!rotating || motionQuery.matches) return;
      if (lastFrame && now - lastFrame < 33) { spin = requestAnimationFrame(rotate); return; }
      if (lastFrame) view.yaw += Math.min(now - lastFrame, 80) * .00017 * (settings.rotationSpeed || 1);
      lastFrame = now;
      draw();
      spin = requestAnimationFrame(rotate);
    }
    const visible = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(spin);
      lastFrame = 0;
      if (entry.isIntersecting && rotating) spin = requestAnimationFrame(rotate);
    });
    if (rotating) visible.observe(canvas);
    const lock = () => {
      rotating = false;
      cancelAnimationFrame(spin);
      visible.disconnect();
    };
    for (const type of ['pointerdown', 'focusin', 'keydown', 'click']) listen(host, type, lock);
    listen(motionQuery, 'change', lock);
    const draw = () => paint(canvas, scene, view, Number(opacity.value) / 100);
    function update() {
      const val = Number(slider.value);
      scene = frame(id, val, null, !ghostBox.hidden);
      get('output').value = fmt(val);
      get('.lab-fact').textContent = scene.fact;
      get('.lab-wrong').textContent = scene.mistake;
      get('.lab-right').textContent = scene.truth;
      draw();
    }
    function stop(pause = false) {
      cancelAnimationFrame(anim);
      anim = 0; paused = pause;
      play.textContent = pause ? 'Tiếp tục' : 'Phát lại';
    }
    function replay() {
      if (anim) { stop(true); return; }
      const reduced = !settings.animations || motionQuery.matches;
      const from = paused ? Number(slider.value) : min;
      const duration = 3600 * (max - from) / (max - min);
      const start = performance.now();
      play.textContent = 'Tạm dừng';
      function tick(now) {
        const f = clamp((now - start) / (duration || 1), 0, 1);
        const progress = reduced ? Math.floor(f * 5) / 5 : f;
        const val = from + (max - from) * progress;
        if (Math.abs(Number(slider.value) - val) > .004 || f === 1) {
          slider.value = val;
          update();
        }
        if (f === 1) stop();
        else anim = requestAnimationFrame(tick);
      }
      anim = requestAnimationFrame(tick);
    }
    function action(key) {
      switch (key) {
        case 'left': view.yaw -= .18; break;
        case 'right': view.yaw += .18; break;
        case 'down': view.pitch -= .14; break;
        case 'up': view.pitch += .14; break;
        case 'plus': view.zoom *= 1.15; break;
        case 'minus': view.zoom /= 1.15; break;
        case 'grid':
          view.grid = !view.grid;
          get('[data-act="grid"]').setAttribute('aria-pressed', view.grid);
          break;
        case 'reset': defaultView(); break;
        case 'play': replay(); return;
        case 'step':
          stop();
          slider.value = Number(slider.value) >= max ? min : Math.min(max, Number(slider.value) + (max - min) / 10);
          update(); return;
        case 'ghost':
          ghostBox.hidden = !ghostBox.hidden;
          get('[data-act="ghost"]').setAttribute('aria-expanded', !ghostBox.hidden);
          update(); return;
      }
      view.zoom = clamp(view.zoom, .5, 3);
      if (!isFlat) view.pitch = clamp(view.pitch, -1.52, 1.52);
      draw();
    }
    listen(host, 'click', e => { if (e.target.dataset.act) action(e.target.dataset.act); });
    listen(slider, 'input', () => { stop(); update(); });
    listen(opacity, 'input', () => { get('#lab-compare output').value = opacity.value + '%'; draw(); });
    listen(canvas, 'keydown', e => {
      const key = ({ '+': 'plus', '=': 'plus', '-': 'minus', Home: 'reset', ArrowLeft: 'left', ArrowRight: 'right', ArrowUp: 'up', ArrowDown: 'down' })[e.key];
      if (!key || isFlat && e.key.startsWith('Arrow')) return;
      e.preventDefault(); e.stopPropagation(); action(key);
    });
    if (!isFlat) {
      listen(canvas, 'pointerdown', e => {
        canvas.setPointerCapture(e.pointerId);
        drag = [e.clientX, e.clientY, view.yaw, view.pitch];
      });
      listen(canvas, 'pointermove', e => {
        if (!drag || !canvas.hasPointerCapture(e.pointerId)) return;
        view.yaw = drag[2] - (e.clientX - drag[0]) * .012;
        view.pitch = clamp(drag[3] + (e.clientY - drag[1]) * .012, -1.52, 1.52);
        draw();
      });
      listen(canvas, 'lostpointercapture', () => { drag = null; });
    }
    update();
    const resize = new ResizeObserver(draw);
    resize.observe(canvas);
    const theme = new MutationObserver(draw);
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    return {
      destroy() {
        lock(); stop(); abort.abort(); resize.disconnect(); theme.disconnect(); host.replaceChildren();
      }
    };
  }
  window.MathLab = { mount };
})();
