/**
 * MathMotion AI — Designed-to-Scale 10-Step Isometric 3D Math Scenes & TLU Blueprint Map
 * Dynamically builds pure-SVG 3D isometric topologies from live MathEngine states
 * for all 4 MVP TLU Lessons + the 6-stage Interactive TLU Math Blueprint Map.
 */
(function (global) {
  'use strict';

  const ME_REF = () => global.MathMotion.MathEngine;

  /* ==================== LESSON META (DURATION, LEVEL, LEARNING OBJECTIVES) ==================== */
  const LESSON_META = {
    'calc-derivative': {
      chapter: '01. Giải tích 1 (MATH111)',
      orderLabel: 'Bài 1 của 2',
      duration: '10 phút',
      level: 'Cơ bản',
      subtitle: 'Cách độ dốc cát tuyến Δy/Δx biến hình thành đạo hàm tức thời f′(x₀) khi h → 0 (h ≠ 0).',
      objectives: [
        { step: 1, text: 'Phân biệt tốc độ trung bình (cát tuyến) và tức thời (tiếp tuyến)' },
        { step: 3, text: 'Hiểu tại sao thay thẳng h = 0 gây lỗi 0/0 (M-CALC-01)' },
        { step: 5, text: 'Rút gọn tỷ số sai phân trước khi lấy giới hạn h → 0' },
        { step: 7, text: 'Nhận biết góc nhọn |x| không có đạo hàm (f′⁻ ≠ f′⁺)' },
        { step: 9, text: 'Tự giải đạo hàm từ định nghĩa và kiểm chứng bằng SymPy' }
      ]
    },
    'calc-riemann': {
      chapter: '01. Giải tích 1 (MATH111)',
      orderLabel: 'Bài 2 của 2',
      duration: '12 phút',
      level: 'Cơ bản',
      subtitle: 'Chia nhỏ đoạn [a, b] thành n dải — cơ chế cộng đại số có dấu tạo nên tích phân xác định.',
      objectives: [
        { step: 1, text: 'Hình dung tích phân như tổng diện tích n hình chữ nhật Δx' },
        { step: 3, text: 'So sánh độ chính xác quy tắc Trái Lₙ, Phải Rₙ và Trung điểm Mₙ' },
        { step: 5, text: 'Phân biệt Tích phân có dấu (= 3) và Diện tích hình học (= 5)' },
        { step: 7, text: 'Mở rộng sang Khối tròn xoay 3D V = π∫f(x)²dx' },
        { step: 9, text: 'Tránh bẫy M-CALC-06 và M-CALC-09 khi tính tích phân đổi dấu' }
      ]
    },
    'la-linear-transform-2d': {
      chapter: '02. Toán 3 / ĐSTT CNTT',
      orderLabel: 'Bài 1 của 2',
      duration: '14 phút',
      level: 'Trung bình',
      subtitle: 'Ma trận là cỗ máy biến dạng không gian: cột là ảnh cơ sở, det(A) là hệ số diện tích/thể tích.',
      objectives: [
        { step: 1, text: 'Đọc hai cột ma trận như tọa độ ảnh î′ và ĵ′ (Bài 7.10 TLU)' },
        { step: 3, text: 'Giải thích hình học của định thức det(A) > 0, < 0 và = 0' },
        { step: 5, text: 'Nhận diện suy biến det(A) = 0 làm không gian sụp chiều & vô nghịch đảo' },
        { step: 7, text: 'Săn Vector riêng (A·v = λ·v) không đổi phương sau biến đổi' },
        { step: 9, text: 'Kiểm chứng det(B) = λ₁·λ₂ = 6 trên bài tập Đại số tuyến tính TLU' }
      ]
    },
    'la-least-squares': {
      chapter: '02. Toán 3 / ĐSTT CNTT',
      orderLabel: 'Bài 2 của 2',
      duration: '15 phút',
      level: 'Trọng tâm TLU',
      subtitle: 'Khi hệ Ax = b vô nghiệm: chiếu vuông góc b xuống C(A) qua phương trình chuẩn tắc AᵀAx̂ = Aᵀb (Bài 9).',
      objectives: [
        { step: 1, text: 'Hiểu vì sao bài toán đo thực nghiệm Ax = b vô nghiệm (b ∉ C(A))' },
        { step: 3, text: 'Thấy trực quan tổng bình phương sai số SSE = ‖b − Ax‖²' },
        { step: 5, text: 'Chứng minh điều kiện trực giao e ⊥ C(A) ⇔ Aᵀ·e = 0 (góc 90°)' },
        { step: 7, text: 'Lập và giải hệ chuẩn tắc AᵀAx̂ = Aᵀb cho Bài 9.4, Parabol & Đề 2 Câu 5' },
        { step: 9, text: 'Tránh lỗi M-LA-08 (quên cột 1 của ma trận A) và nối sang Linear Regression' }
      ]
    }
  };

  /* ==================== LAB 4: LEAST SQUARES 10-STEP ISOMETRIC 3D SCENES ==================== */
  function buildLeastSquaresScene(stepIdx, st) {
    const ME = ME_REF();
    const s = stepIdx; // 0..9
    const isParabol = st.degree === 2 || s === 6;
    const isExam2 = st.presetId === 'de2_cau5' || s === 7;
    const nPts = st.points.length;
    const sseVal = ME.fmt(st.sse, isExam2 ? 3 : 1);
    const manualActive = st.manualEnabled || s === 2;
    const manualSSE = st.manualSSE !== null ? ME.fmt(st.manualSSE, 1) : '67.5';
    const failNoSol = s === 0;
    const orthReady = s >= 4;
    const solverReady = s >= 5;

    // Generous Designed-to-Scale isometric spacing — zero label/pill collisions across all 10 steps!
    const nodes = [
      {
        id: 'data',
        kind: 'slab',
        gx: -2.8, gy: 1.5,
        rx: 76, ry: 38,
        active: s === 0 || s === 7,
        info: {
          title: `Tập điểm thực nghiệm (${nPts} điểm)`,
          role: 'Dữ liệu đầu vào (tᵢ, yᵢ)',
          formula: st.points.map(([t, y]) => `(${t}, ${y})`).join(', '),
          desc: `Tập dữ liệu đo thực tế từ ${st.source}. Vì ${nPts} điểm không thẳng hàng nên hệ phương trình Ax = b vô nghiệm.`
        }
      },
      {
        id: 'matA',
        kind: 'block',
        color: 'blue',
        icon: 'matrix',
        gx: -1.0, gy: 0.65,
        label: isParabol ? `Ma trận A\n(${nPts}×3)` : `Ma trận A\n(${nPts}×2)`,
        active: s === 1 || s === 6,
        info: {
          title: `Ma trận thiết kế A (${nPts}×${st.degree + 1})`,
          role: 'Sinh Không gian cột C(A)',
          formula: isParabol ? 'Hàng i: [1, tᵢ, tᵢ²]  (bậc 2)' : 'Hàng i: [1, tᵢ]  (nhớ giữ cột 1!)',
          desc: 'Mọi tổ hợp tuyến tính A·x nằm trọn trên mặt phẳng Không gian cột C(A). Quên cột toàn số 1 gây lỗi M-LA-08.'
        }
      },
      {
        id: 'vecB',
        kind: 'cylinder',
        color: failNoSol ? 'danger' : 'purple',
        topTag: 'b ∈ ℝᵐ',
        gx: failNoSol ? 2.6 : 2.1, gy: failNoSol ? -1.1 : -1.35, gz: failNoSol ? 6 : 26,
        label: `Vector b\n(${nPts} tọa độ)`,
        active: s === 0 || s === 4,
        failed: false,
        info: {
          title: 'Vector quan sát b',
          role: 'Nằm ngoài C(A) khi có nhiễu đo',
          formula: `b = [${st.points.map(([, y]) => y).join(', ')}]ᵀ`,
          desc: 'Vì b ∉ C(A), không tồn tại x thỏa mãn Ax = b chính xác. Ta chiếu vuông góc b xuống C(A) để được p = A·x̂.'
        }
      }
    ];

    const zones = [];
    const links = [];
    const pills = [
      { gx: -2.8, gy: 1.5, dy: 58, text: `${nPts} điểm đo`, dot: 'req' }
    ];

    // Step 1 (index 0): Problem Ax = b fails directly!
    if (s === 0) {
      nodes.push({
        id: 'directFail',
        kind: 'block',
        color: 'danger',
        failed: true,
        gx: 0.75, gy: -0.25,
        label: 'Giải thẳng\nAx = b',
        info: {
          title: 'Giải thẳng Ax = b thất bại',
          role: 'Hệ siêu định vô nghiệm',
          formula: `${nPts} phương trình > ${st.degree + 1} ẩn ⇒ b ∉ C(A)`,
          desc: 'Không có đường thẳng nào đi qua chính xác tất cả các điểm đo. Cần tìm nghiệm gần nhất theo Bình phương tối thiểu.'
        }
      });
      links.push(
        { from: 'data', to: 'matA', state: 'solid', packets: { kind: 'req', count: 2 } },
        { from: 'matA', to: 'directFail', state: 'solid', packets: { kind: 'fail', count: 2 } },
        { from: 'directFail', to: 'vecB', state: 'cut', label: 'Vô nghiệm · b ∉ C(A)', labelDy: -22 }
      );
      pills.push({ gx: 0.75, gy: -0.25, dy: -52, text: `${nPts} PT / ${st.degree + 1} ẩn · Mâu thuẫn`, tone: 'err', dot: 'err' });
    } else {
      // Steps 2..10: Column Space C(A) zone + projection + normal equations pipeline!
      zones.push({
        gx: 0.45, gy: 1.35, rx: 220, ry: 105,
        label: isParabol ? 'KHÔNG GIAN CỘT C(A) = span(1, t, t²)' : 'KHÔNG GIAN CỘT C(A) = span(a₁, a₂)'
      });

      links.push({ from: 'data', to: 'matA', state: 'solid', packets: { kind: 'req', count: 2 } });

      // Projection block inside C(A)
      nodes.push({
        id: 'projP',
        kind: 'block',
        color: orthReady ? 'green' : 'orange',
        icon: 'proj',
        gx: 1.25, gy: 1.35,
        label: orthReady ? 'Hình chiếu\np = A·x̂' : 'Đường thử\np_thử = A·x',
        active: s === 2 || s === 3 || s === 4,
        info: {
          title: orthReady ? 'Hình chiếu vuông góc p = A·x̂' : 'Đường thử thủ công p_thử',
          role: 'Vector gần b nhất trong C(A)',
          formula: orthReady ? `p = [${st.pVec.map((v) => ME.fmt(v, 1)).join(', ')}]ᵀ` : `ŷ_thử = ${ME.fmt(st.testC, 1)} + ${ME.fmt(st.testD, 1)}t`,
          desc: orthReady
            ? 'Điểm chân đường vuông góc hạ từ b xuống mặt phẳng C(A). Mọi điểm khác trên C(A) đều xa b hơn theo định lý Pythagore.'
            : 'Khi thử đường thủ công chưa vuông góc với C(A), tổng bình phương sai số SSE luôn lớn hơn nghiệm tối ưu.'
        }
      });

      links.push({
        from: 'matA', to: 'projP',
        state: 'solid',
        label: s === 2 ? 'Thử (C, D)' : 'Ax̂ ∈ C(A)',
        labelDy: 16,
        packets: { kind: orthReady ? 'ok' : 'req', count: 2 }
      });

      // Vertical orthogonal error link between vecB and projP (wide clearance!)
      links.push({
        from: 'vecB', to: 'projP',
        state: orthReady ? 'ok' : 'cut',
        rightAngle: orthReady,
        label: orthReady ? 'e ⊥ C(A)' : `chưa ⊥`,
        labelDx: 44,
        labelDy: -6,
        packets: { kind: orthReady ? 'ok' : 'heavy', count: 1, speed: 0.25 }
      });

      // Place SSE pill cleanly BELOW projP so it NEVER hits incoming links!
      pills.push({
        gx: 1.25, gy: 1.35, dy: 64,
        text: manualActive && !orthReady ? `SSE = ${manualSSE}` : `SSE = ${sseVal}`,
        meter: manualActive && !orthReady ? 84 : isExam2 ? 14 : 32,
        tone: manualActive && !orthReady ? 'err' : 'ok',
        dot: manualActive && !orthReady ? 'err' : 'ok'
      });

      // Steps 6..10: Add Normal Equations Solver + Output Curve Block with clean wide geometry!
      if (solverReady) {
        nodes.push(
          {
            id: 'normalEq',
            kind: 'block',
            color: 'amber',
            icon: 'solver',
            gx: -0.05, gy: -1.6,
            label: 'Hệ chuẩn tắc\nAᵀAx̂ = Aᵀb',
            active: s === 5 || s === 8,
            info: {
              title: 'Hệ phương trình chuẩn tắc AᵀA·x̂ = Aᵀb',
              role: 'Bộ giải Gauss / SymPy đối xứng xác định dương',
              formula: st.formulaExpr,
              desc: 'Nhân hai vế Ax = b với Aᵀ để khử thành phần sai số e (vì Aᵀe = 0). Ma trận AᵀA vuông đối xứng và khả nghịch khi cột của A độc lập tuyến tính.'
            }
          },
          {
            id: 'resultEq',
            kind: 'block',
            color: 'green',
            icon: isParabol ? 'parabola' : 'check',
            gx: 3.25, gy: 0.35,
            label: isParabol ? 'Parabol tối ưu\n11 − t + t²' : isExam2 ? 'Đường tối ưu\n−1.84 + 3.68t' : 'Nghiệm tối ưu\nŷ = 1 + 4t',
            active: s === 5 || s === 6 || s === 7 || s === 9,
            info: {
              title: `Hàm khớp tối ưu: ${st.eqText}`,
              role: 'Nghiệm cực tiểu hóa SSE',
              formula: `x̂ = [${st.coeffs.join(', ')}]ᵀ  ·  SSE_min = ${sseVal}`,
              desc: 'Đây chính là nền tảng toán học của Hồi quy tuyến tính (Linear Regression) trong Học máy.'
            }
          }
        );

        links.push(
          { from: 'matA', to: 'normalEq', state: 'solid', label: 'Aᵀ·A', labelDx: -22, labelDy: -8, packets: { kind: 'req', count: 2 } },
          { from: 'vecB', to: 'normalEq', state: 'solid', label: 'Aᵀ·b', bend: [0, -28], labelDy: -18, packets: { kind: 'req', count: 1 } },
          { from: 'normalEq', to: 'projP', state: 'ok', label: 'x̂', labelDx: -14, labelDy: -4, packets: { kind: 'ok', count: 2 } },
          { from: 'projP', to: 'resultEq', state: 'ok', packets: { kind: 'ok', count: 2 } }
        );
        pills.push({ gx: 3.25, gy: 0.35, dy: -52, text: '✓ Aᵀe = 0', tone: 'ok', dot: 'ok' });
      }
    }

    // Top Floating KPI Chips (exact Designed-to-Scale 4-chip HUD!)
    const kpis = [
      { label: 'DỮ LIỆU', value: `${nPts} điểm`, tone: '' },
      { label: 'MÔ HÌNH', value: isParabol ? 'Parabol (bậc 2)' : 'Đường thẳng', tone: s === 6 ? 'ok' : '' },
      {
        label: 'SAI SỐ SSE',
        value: failNoSol ? 'Chưa giải' : (s === 2 ? manualSSE : sseVal),
        tone: failNoSol || s === 2 ? 'err' : 'ok',
        flash: s === 0 || s === 2 || s === 4 || s === 6 || s === 7
      },
      {
        label: 'TRỰC GIAO Aᵀ·e',
        value: failNoSol ? 'b ∉ C(A)' : (orthReady ? '= 0 (90°)' : '≠ 0'),
        tone: orthReady ? 'ok' : 'err',
        flash: s === 4 || s === 5
      }
    ];

    const stepStoryMeta = [
      { tag: 'VẤN ĐỀ', tagTone: 'err', calloutKind: 'WATCH OUT', calloutTitle: 'LƯU Ý BẢN CHẤT', changes: [{ sign: '-', text: 'Hệ Ax = b vô nghiệm (4 phương trình > 2 ẩn)' }, { sign: '~', text: 'Vector b nằm ngoài không gian cột C(A)' }] },
      { tag: 'KHÁM PHÁ', tagTone: 'info', calloutKind: 'KEY IDEA', calloutTitle: 'Ý TƯỞNG CỐT LÕI', changes: [{ sign: '+', text: 'Mở mặt phẳng Không gian cột C(A) = span(a₁, a₂)' }, { sign: '+', text: 'Biểu diễn mọi đường thẳng dưới dạng p = C·a₁ + D·a₂' }] },
      { tag: 'THỬ SAI', tagTone: 'warn', calloutKind: 'WATCH OUT', calloutTitle: 'TẠI SAO SSE CÒN LỚN?', changes: [{ sign: '+', text: 'Thêm đường thử thủ công p_thử ∈ C(A)' }, { sign: '~', text: `SSE thử = ${manualSSE} > SSE_min = ${sseVal} vì e chưa ⊥ C(A)` }] },
      { tag: 'DỰ ĐOÁN', tagTone: 'info', calloutKind: 'KEY IDEA', calloutTitle: 'CỔNG DỰ ĐOÁN TRỰC GIÁC', changes: [{ sign: '~', text: 'Trả lời câu hỏi hình học để mở khóa phép chiếu vuông góc' }] },
      { tag: 'TRỰC GIAO', tagTone: 'ok', calloutKind: 'GOOD TO KNOW', calloutTitle: 'GÓC VUÔNG 90° & PYTHAGORE', changes: [{ sign: '+', text: 'Hạ hình chiếu vuông góc p = A·x̂ xuống C(A)' }, { sign: '+', text: 'Đạt Aᵀ·e = (0, 0)ᵀ = 0 ⇒ SSE nhỏ nhất tuyệt đối' }] },
      { tag: 'CHUẨN TẮC', tagTone: 'ok', calloutKind: 'KEY IDEA', calloutTitle: 'PHƯƠNG TRÌNH CHUẨN TẮC', changes: [{ sign: '+', text: 'Kết nối bộ giải AᵀA·x̂ = Aᵀb (khả nghịch)' }, { sign: '+', text: `Thu được nghiệm chính xác ${st.eqText}` }] },
      { tag: 'MỞ RỘNG', tagTone: 'info', calloutKind: 'GOOD TO KNOW', calloutTitle: 'NÂNG BẬC PARABOL (SLIDE 9)', changes: [{ sign: '+', text: 'Thêm cột t² vào ma trận A (cỡ 4×3)' }, { sign: '~', text: 'Nghiệm chuẩn tắc ra parabol ŷ = 11 − t + t² (SSE = 20)' }] },
      { tag: 'ĐỀ THI TLU', tagTone: 'ok', calloutKind: 'GOOD TO KNOW', calloutTitle: 'ĐỀ 2 CÂU 5 ĐHTL (5 ĐIỂM)', changes: [{ sign: '+', text: 'Nạp bộ 5 điểm thực nghiệm Đề số 2 Câu 5' }, { sign: '+', text: 'Giải hệ [[5,15],[15,55]]·x̂ = [46, 174.8]ᵀ ⇒ SSE = 4.336' }] },
      { tag: 'LUYỆN TẬP', tagTone: 'warn', calloutKind: 'WATCH OUT', calloutTitle: 'BẪY M-LA-08 QUÊN CỘT 1', changes: [{ sign: '~', text: 'Tự giải hệ số góc D của Bài 9.4 (AI chặn giải hộ)' }] },
      { tag: 'TỔNG KẾT', tagTone: 'ok', calloutKind: 'GOOD TO KNOW', calloutTitle: 'CẦU NỐI SANG AI / ML', changes: [{ sign: '+', text: 'Hoàn tất trọn vẹn quy trình Bài 9 Toán 3 CNTT' }, { sign: '+', text: 'Mở khóa liên kết sang Hồi quy tuyến tính & Đồ thị 3D' }] }
    ];

    const viewBox = solverReady ? [-365, -210, 745, 455] : [-360, -195, 700, 425];

    return {
      nodes,
      zones,
      links,
      pills,
      kpis,
      viewBox,
      story: stepStoryMeta[s] || stepStoryMeta[0],
      legend: [
        { kind: 'req', label: 'Dữ liệu / ma trận' },
        { kind: 'ok', label: 'Nghiệm trực giao Aᵀe = 0' },
        { kind: 'heavy', label: 'Sai số chưa tối ưu' },
        { kind: 'fail', label: 'Hệ vô nghiệm (b ∉ C(A))' }
      ],
      ariaLabel: `Mô hình 3D Isometric Bình phương tối thiểu bước ${s + 1}`
    };
  }

  /* ==================== LAB 1: DERIVATIVE 10-STEP ISOMETRIC 3D SCENES ==================== */
  function buildDerivativeScene(stepIdx, st) {
    const ME = ME_REF();
    const s = stepIdx;
    const isZeroTrap = s === 3;
    const isCusp = st.funcId === 'abs' && Math.abs(st.x0) < 0.05;
    const limitReady = s >= 4 && !isCusp;

    const nodes = [
      {
        id: 'ptA',
        kind: 'slab',
        gx: -2.0, gy: 1.2,
        rx: 70, ry: 35,
        active: s === 0,
        info: {
          title: `Điểm xét A(${ME.fmt(st.x0, 1)}, ${ME.fmt(st.y0, 2)})`,
          role: 'Gốc so sánh trên đồ thị',
          formula: `f(x₀) = ${ME.fmt(st.y0, 2)} (${st.funcLabel})`,
          desc: 'Ta muốn đo độ dốc tức thời của đường cong ngay tại vị trí x₀.'
        }
      },
      {
        id: 'stepH',
        kind: 'block',
        color: isZeroTrap ? 'danger' : 'orange',
        failed: isZeroTrap,
        icon: 'slope',
        gx: -0.4, gy: 0.4,
        label: isZeroTrap ? 'Thay thẳng\nh = 0 (!)' : `Số gia h ≠ 0\nh = ${ME.fmt(st.h, 2)}`,
        active: s === 1 || s === 2 || s === 3,
        info: {
          title: isZeroTrap ? 'Bẫy thay thẳng h = 0 (Lỗi M-CALC-01)' : `Số gia h = ${ME.fmt(st.h, 2)}`,
          role: 'Khoảng dịch chuyển ngang Δx',
          formula: isZeroTrap ? 'Δy/Δx = 0/0 (Vô định!)' : `B = (x₀ + h, f(x₀ + h)) = (${ME.fmt(st.x1, 2)}, ${ME.fmt(st.y1, 2)})`,
          desc: isZeroTrap
            ? 'Không bao giờ được gán trực tiếp h = 0 vào mẫu số! Phải rút gọn nhân tử h với h ≠ 0 trước.'
            : 'Khi thu nhỏ |h| tiến dần về 0, cát tuyến AB quay mượt về đúng tiếp tuyến tại A.'
        }
      },
      {
        id: 'quotient',
        kind: 'block',
        color: isZeroTrap ? 'danger' : 'blue',
        icon: 'solver',
        gx: 1.0, gy: -0.4,
        label: `Tỷ số sai phân\nΔy / Δx`,
        active: s === 2 || s === 4 || s === 5,
        info: {
          title: 'Tỷ số sai phân (Độ dốc cát tuyến)',
          role: 'Tốc độ biến thiên trung bình',
          formula: `[f(x₀+h) − f(x₀)] / h = ${ME.fmt(st.secantSlope, 3)}`,
          desc: 'Đây là độ dốc của đường thẳng cắt đồ thị tại hai điểm A và B.'
        }
      }
    ];

    const links = [
      { from: 'ptA', to: 'stepH', state: 'solid', label: `x₀=${ME.fmt(st.x0, 1)}`, packets: { kind: 'req', count: 2 } },
      { from: 'stepH', to: 'quotient', state: isZeroTrap ? 'cut' : 'solid', label: isZeroTrap ? 'Chia cho 0!' : `Δy=${ME.fmt(st.dy, 2)}`, packets: { kind: isZeroTrap ? 'fail' : 'req', count: 2 } }
    ];

    const pills = [
      { gx: -2.0, gy: 1.2, dy: 54, text: `A(${ME.fmt(st.x0, 1)}, ${ME.fmt(st.y0, 1)})`, dot: 'req' },
      {
        gx: 1.0, gy: -0.4, dy: -46,
        text: isZeroTrap ? '0 / 0 Lỗi!' : `Δy/Δx = ${ME.fmt(st.secantSlope, 2)}`,
        meter: isZeroTrap ? 100 : Math.min(100, Math.round(Math.abs(st.h) * 85)),
        tone: isZeroTrap ? 'err' : 'ok',
        dot: isZeroTrap ? 'err' : 'ok'
      }
    ];

    if (s >= 4) {
      nodes.push({
        id: 'limitOp',
        kind: 'block',
        color: isCusp ? 'danger' : 'green',
        failed: isCusp,
        icon: 'check',
        gx: 2.3, gy: 0.45,
        label: isCusp ? 'Góc nhọn |x|\nf′⁻ ≠ f′⁺' : `Giới hạn h→0\nf′(x₀) = ${ME.fmt(st.exactSlope, 2)}`,
        active: s >= 5,
        info: {
          title: isCusp ? 'Không khả vi tại điểm gãy' : `Đạo hàm tức thời f′(${ME.fmt(st.x0, 1)}) = ${ME.fmt(st.exactSlope, 2)}`,
          role: 'Độ dốc tiếp tuyến chuẩn',
          formula: isCusp ? 'f′(0⁻) = −1 ≠ f′(0⁺) = +1' : `lim_{h→0} Δy/Δx = ${ME.fmt(st.exactSlope, 2)}`,
          desc: isCusp ? 'Hai giới hạn trái và phải khác nhau nên không có tiếp tuyến duy nhất.' : 'Cát tuyến hội tụ chính xác về tiếp tuyến khi h → 0.'
        }
      });
      links.push({
        from: 'quotient', to: 'limitOp',
        state: isCusp ? 'cut' : 'ok',
        label: 'Rút gọn → lim',
        packets: { kind: isCusp ? 'fail' : 'ok', count: 2 }
      });
      pills.push({ gx: 2.3, gy: 0.45, dy: -46, text: isCusp ? 'Không tồn tại' : '✓ Tiếp tuyến', tone: isCusp ? 'err' : 'ok', dot: isCusp ? 'err' : 'ok' });
    }

    const kpis = [
      { label: 'HÀM SỐ', value: st.funcLabel.replace('f(x) = ', ''), tone: '' },
      { label: 'SỐ GIA h', value: isZeroTrap ? '0 (Bẫy!)' : ME.fmt(st.h, 2), tone: isZeroTrap ? 'err' : '', flash: isZeroTrap },
      { label: 'CÁT TUYẾN Δy/Δx', value: isZeroTrap ? '0/0' : ME.fmt(st.secantSlope, 3), tone: isZeroTrap ? 'err' : 'ok' },
      { label: 'ĐẠO HÀM f′(x₀)', value: st.exactSlope === null ? 'Không có' : ME.fmt(st.exactSlope, 2), tone: st.exactSlope === null ? 'err' : 'ok', flash: s === 5 }
    ];

    return {
      nodes,
      zones: s >= 4 ? [{ gx: 1.6, gy: 0.05, rx: 165, ry: 82, label: 'QUÁ TRÌNH GIỚI HẠN h → 0 (h ≠ 0)' }] : [],
      links,
      pills,
      kpis,
      viewBox: s >= 4 ? [-310, -185, 680, 405] : [-290, -170, 580, 360],
      story: {
        tag: isZeroTrap ? 'BẪY LỖI' : limitReady ? 'ĐỊNH LÝ' : 'KHÁM PHÁ',
        tagTone: isZeroTrap ? 'err' : limitReady ? 'ok' : 'info',
        calloutKind: isZeroTrap ? 'WATCH OUT' : 'KEY IDEA',
        calloutTitle: isZeroTrap ? 'LỖI KINH ĐIỂN M-CALC-01' : 'BẢN CHẤT ĐẠO HÀM',
        changes: isZeroTrap
          ? [{ sign: '-', text: 'Thế trực tiếp h = 0 làm mẫu số bằng 0 (0/0)' }, { sign: '+', text: 'Phải giữ h ≠ 0, rút gọn h trước rồi mới cho h → 0' }]
          : [{ sign: '~', text: `Tại x₀ = ${ME.fmt(st.x0, 1)}, h = ${ME.fmt(st.h, 2)} ⇒ Δy/Δx = ${ME.fmt(st.secantSlope, 3)}` }, { sign: '+', text: `Hội tụ về độ dốc tiếp tuyến f′(x₀) = ${st.exactSlope === null ? 'Không tồn tại' : ME.fmt(st.exactSlope, 2)}` }]
      },
      legend: [
        { kind: 'req', label: 'Tỷ số sai phân (h ≠ 0)' },
        { kind: 'ok', label: 'Hội tụ về f′(x₀)' },
        { kind: 'fail', label: 'Dạng vô định 0/0 / Góc nhọn' }
      ],
      ariaLabel: `Mô hình 3D Isometric Đạo hàm bước ${s + 1}`
    };
  }

  /* ==================== LAB 2: RIEMANN INTEGRAL 10-STEP ISOMETRIC 3D SCENES ==================== */
  function buildRiemannScene(stepIdx, st) {
    const ME = ME_REF();
    const s = stepIdx;
    const signedMode = st.modeId === 'signed_linear' || s === 5 || s === 6;

    const nodes = [
      {
        id: 'domain',
        kind: 'slab',
        gx: -2.2, gy: 1.3,
        rx: 72, ry: 36,
        active: s === 0,
        info: {
          title: `Đoạn tích phân [${st.a}, ${st.b}]`,
          role: 'Miền chia lưới đầu vào',
          formula: `Độ dài L = ${st.b - st.a}, Δx = ${ME.fmt(st.dx, 3)}`,
          desc: 'Đoạn [a, b] được cắt thành n đoạn con đều nhau.'
        }
      },
      {
        id: 'splitter',
        kind: 'block',
        color: 'orange',
        icon: 'integral',
        gx: -0.6, gy: 0.4,
        label: `Chia n = ${st.n}\nΔx = ${ME.fmt(st.dx, 2)}`,
        active: s === 1 || s === 2,
        info: {
          title: `Bộ chia n = ${st.n} hình chữ nhật`,
          role: `Quy tắc ${st.ruleName}`,
          formula: `Δx = (${st.b} − ${st.a}) / ${st.n} = ${ME.fmt(st.dx, 3)}`,
          desc: 'Khi tăng n → ∞, bề rộng mỗi dải Δx → 0 và sai số xấp xỉ tiến về 0.'
        }
      }
    ];

    const links = [
      { from: 'domain', to: 'splitter', state: 'solid', label: `[${st.a}, ${st.b}]`, packets: { kind: 'req', count: 2 } }
    ];
    const pills = [
      { gx: -0.6, gy: 0.4, dy: -46, text: `n = ${st.n} dải`, meter: Math.min(100, Math.round((st.n / 60) * 100)), dot: 'ok' }
    ];

    if (signedMode) {
      nodes.push(
        {
          id: 'posZone',
          kind: 'block',
          color: 'green',
          icon: 'integral',
          gx: 0.85, gy: -0.75,
          label: 'Vùng dương\nTrên Ox (+4)',
          active: s === 5,
          info: { title: 'Đóng góp dương f(x) > 0', role: 'Trên [1, 3]', formula: '∫₁³ (2x−2) dx = +4', desc: 'Các hình chữ nhật nằm phía trên trục hoành mang dấu dương.' }
        },
        {
          id: 'negZone',
          kind: 'block',
          color: 'danger',
          icon: 'integral',
          gx: 0.85, gy: 1.05,
          label: 'Vùng âm\nDưới Ox (−1)',
          active: s === 5 || s === 6,
          info: { title: 'Đóng góp âm f(x) < 0 (Tránh lỗi M-CALC-06)', role: 'Trên [0, 1]', formula: '∫₀¹ (2x−2) dx = −1', desc: 'Tích phân xác định cộng CÓ DẤU nên vùng dưới trục Ox triệt tiêu một phần vùng dương!' }
        }
      );
      links.push(
        { from: 'splitter', to: 'posZone', state: 'ok', label: 'f > 0', packets: { kind: 'ok', count: 2 } },
        { from: 'splitter', to: 'negZone', state: 'cut', label: 'f < 0 (âm)', packets: { kind: 'fail', count: 2 } }
      );
    } else {
      nodes.push({
        id: 'sampler',
        kind: 'block',
        color: 'blue',
        icon: 'sigma',
        gx: 0.8, gy: 0.1,
        label: `Lấy mẫu\n${st.ruleName}`,
        active: s === 2 || s === 3,
        info: { title: `Quy tắc lấy mẫu ${st.ruleName}`, role: 'Tính chiều cao f(xᵢ*)', formula: `Σ f(xᵢ*)·Δx = ${ME.fmt(st.signedSum, 4)}`, desc: 'Quy tắc Trung điểm Mₙ hội tụ nhanh hơn nhiều so với Trái Lₙ hoặc Phải Rₙ.' }
      });
      links.push({ from: 'splitter', to: 'sampler', state: 'solid', packets: { kind: 'req', count: 2 } });
    }

    nodes.push({
      id: 'accSum',
      kind: 'cylinder',
      color: 'purple',
      topTag: '∫ f(x)dx',
      gx: 2.35, gy: 0.15,
      label: `Tích phân\n= ${st.exactIntegral}`,
      active: s >= 4,
      info: {
        title: `Tích phân xác định = ${st.exactIntegral}`,
        role: `Sai số hiện tại: ${ME.fmt(st.error, 4)}`,
        formula: `Tổng Riemann = ${ME.fmt(st.signedSum, 4)} → ${st.exactIntegral}`,
        desc: signedMode ? 'Tích phân có dấu = (−1) + 4 = 3, khác với diện tích hình học = |−1| + 4 = 5.' : 'Khi n → ∞, tổng Riemann hội tụ chính xác về tích phân xác định.'
      }
    });

    if (signedMode) {
      links.push(
        { from: 'posZone', to: 'accSum', state: 'ok', label: '+4', packets: { kind: 'ok', count: 2 } },
        { from: 'negZone', to: 'accSum', state: 'cut', label: '−1', packets: { kind: 'heavy', count: 1 } }
      );
    } else {
      links.push({ from: 'sampler', to: 'accSum', state: 'ok', label: 'n → ∞', packets: { kind: 'ok', count: 2 } });
    }
    pills.push({ gx: 2.35, gy: 0.15, dy: -48, text: `Σ = ${ME.fmt(st.signedSum, 3)}`, tone: 'ok', dot: 'ok' });

    const kpis = [
      { label: 'SỐ ĐOẠN n', value: `${st.n}`, tone: '' },
      { label: 'TỔNG RIEMANN', value: ME.fmt(st.signedSum, 3), tone: 'ok' },
      { label: 'TÍCH PHÂN ĐÚNG', value: `${st.exactIntegral}`, tone: 'ok' },
      { label: 'DIỆN TÍCH HÌNH HỌC', value: `${st.geometricArea}`, tone: signedMode ? 'err' : '', flash: signedMode }
    ];

    return {
      nodes,
      zones: [{ gx: 0.9, gy: 0.15, rx: 185, ry: 95, label: signedMode ? 'CỘNG ĐẠI SỐ CÓ DẤU (M-CALC-06)' : 'TỔNG RIEMANN Σ f(xᵢ*)·Δx' }],
      links,
      pills,
      kpis,
      viewBox: [-320, -195, 690, 420],
      story: {
        tag: signedMode ? 'CẢNH BÁO DẤU' : 'CƠ CHẾ',
        tagTone: signedMode ? 'err' : 'ok',
        calloutKind: signedMode ? 'WATCH OUT' : 'KEY IDEA',
        calloutTitle: signedMode ? 'PHÂN BIỆT TÍCH PHÂN ≠ DIỆN TÍCH' : 'HỘI TỤ KHI n → ∞',
        changes: signedMode
          ? [{ sign: '-', text: 'Trên [0,1]: f(x) < 0 đóng góp −1' }, { sign: '+', text: 'Tích phân có dấu = −1 + 4 = 3 (không phải 5!)' }]
          : [{ sign: '~', text: `Chia n = ${st.n} đoạn (${st.ruleName}) ⇒ Δx = ${ME.fmt(st.dx, 3)}` }, { sign: '+', text: `Tổng hội tụ về ${st.exactIntegral} (sai số ${ME.fmt(st.error, 4)})` }]
      },
      legend: [
        { kind: 'req', label: 'Chia dải Δx' },
        { kind: 'ok', label: 'Đóng góp dương (f > 0)' },
        { kind: 'fail', label: 'Đóng góp âm (f < 0)' }
      ],
      ariaLabel: `Mô hình 3D Isometric Tích phân Riemann bước ${s + 1}`
    };
  }

  /* ==================== LAB 3: LINEAR TRANSFORM 10-STEP ISOMETRIC 3D SCENES ==================== */
  function buildMatrixScene(stepIdx, st) {
    const ME = ME_REF();
    const s = stepIdx;
    const isSingular = Math.abs(st.det) < 1e-5 || s === 4;
    const isEigen = st.isEigenvector || s === 6 || s === 7;
    const [a, b, c, d] = st.matrix;

    const nodes = [
      {
        id: 'inVec',
        kind: 'slab',
        gx: -2.2, gy: 1.3,
        rx: 72, ry: 36,
        active: s === 0,
        info: {
          title: `Vector đầu vào v = (${st.probeVec[0]}, ${st.probeVec[1]})ᵀ`,
          role: 'Không gian nguồn ℝ² / ℝ³',
          formula: `v = ${st.probeVec[0]}·î + ${st.probeVec[1]}·ĵ`,
          desc: 'Mọi vector đầu vào đều là tổ hợp tuyến tính của hai vector đơn vị î và ĵ.'
        }
      },
      {
        id: 'matOp',
        kind: 'block',
        color: isSingular ? 'danger' : 'blue',
        failed: isSingular,
        icon: 'matrix',
        gx: -0.45, gy: 0.35,
        label: `Ma trận A\n[[${ME.fmt(a, 1)},${ME.fmt(b, 1)}],[${ME.fmt(c, 1)},${ME.fmt(d, 1)}]]`,
        active: s === 1 || s === 2 || s === 4,
        info: {
          title: 'Phép biến đổi tuyến tính A',
          role: 'Cột 1 là ảnh î′, Cột 2 là ảnh ĵ′',
          formula: `î′ = (${ME.fmt(a, 1)}, ${ME.fmt(c, 1)})ᵀ · ĵ′ = (${ME.fmt(b, 1)}, ${ME.fmt(d, 1)})ᵀ`,
          desc: isSingular ? 'Hai cột phụ thuộc tuyến tính ⇒ det(A) = 0, không gian bị ép sụp chiều!' : 'Đường thẳng vẫn là đường thẳng và gốc tọa độ đứng yên.'
        }
      },
      {
        id: 'detBox',
        kind: 'block',
        color: isSingular ? 'danger' : (st.det < 0 ? 'orange' : 'amber'),
        icon: 'solver',
        gx: 0.9, gy: -0.85,
        label: isSingular ? 'det(A) = 0\nSuy biến!' : `Định thức\ndet = ${ME.fmt(st.det, 2)}`,
        active: s === 3 || s === 4,
        info: {
          title: `Định thức det(A) = ${ME.fmt(st.det, 2)}`,
          role: 'Hệ số co giãn diện tích / thể tích',
          formula: `ad − bc = ${ME.fmt(a, 1)}·${ME.fmt(d, 1)} − ${ME.fmt(b, 1)}·${ME.fmt(c, 1)} = ${ME.fmt(st.det, 2)}`,
          desc: isSingular ? 'Diện tích sụp về 0 ⇒ mất thông tin không thể đảo ngược (không có A⁻¹).' : st.det < 0 ? 'Dấu âm báo hiệu không gian bị lật mặt gương.' : 'Hình vuông đơn vị có diện tích mới bằng |det(A)|.'
        }
      },
      {
        id: 'eigenBox',
        kind: 'block',
        color: isEigen ? 'green' : 'neutral',
        icon: 'eigen',
        gx: 1.0, gy: 1.05,
        label: isEigen ? `Vector riêng!\nλ = ${st.approxLambda ?? '3, 2'}` : 'Bộ dò\nVector riêng',
        active: isEigen,
        info: {
          title: isEigen ? `Phát hiện Vector riêng (A·v = λ·v)` : 'Kiểm tra phương bất biến',
          role: 'Phương không bị quay sau biến đổi',
          formula: isEigen ? `A·v = ${st.approxLambda ?? 'λ'}·v` : 'Chưa trùng phương — thử kéo v hoặc mở Bài 7.10!',
          desc: 'Vector riêng chỉ bị kéo giãn hoặc đảo chiều trên đúng trục cũ của nó.'
        }
      },
      {
        id: 'outVec',
        kind: 'cylinder',
        color: isSingular ? 'danger' : 'purple',
        topTag: 'A·v',
        gx: 2.35, gy: 0.15,
        label: `Ảnh A·v\n(${st.transformedVec[0]}, ${st.transformedVec[1]})ᵀ`,
        active: s >= 5,
        info: {
          title: `Ảnh biến đổi A·v = (${st.transformedVec[0]}, ${st.transformedVec[1]})ᵀ`,
          role: 'Không gian ảnh C(A)',
          formula: `A·v = ${st.probeVec[0]}·î′ + ${st.probeVec[1]}·ĵ′`,
          desc: 'Ảnh của v luôn là tổ hợp tuyến tính các cột của A theo đúng tọa độ của v.'
        }
      }
    ];

    const links = [
      { from: 'inVec', to: 'matOp', state: 'solid', label: `v=(${st.probeVec[0]},${st.probeVec[1]})`, packets: { kind: 'req', count: 2 } },
      { from: 'matOp', to: 'detBox', state: isSingular ? 'cut' : 'solid', label: 'ad − bc', packets: { kind: isSingular ? 'fail' : 'req', count: 1 } },
      { from: 'matOp', to: 'eigenBox', state: isEigen ? 'ok' : 'solid', label: 'A·v ∥ v?', packets: { kind: isEigen ? 'ok' : 'req', count: 1 } },
      { from: 'detBox', to: 'outVec', state: isSingular ? 'cut' : 'ok', label: isSingular ? 'Không có A⁻¹' : 'Khả nghịch', packets: { kind: isSingular ? 'fail' : 'ok', count: 1 } },
      { from: 'eigenBox', to: 'outVec', state: isEigen ? 'ok' : 'solid', packets: { kind: isEigen ? 'ok' : 'req', count: 2 } }
    ];

    const pills = [
      { gx: 0.9, gy: -0.85, dy: -46, text: isSingular ? 'Sụp 1D · Mất A⁻¹' : `Diện tích ×${ME.fmt(Math.abs(st.det), 1)}`, tone: isSingular ? 'err' : 'ok', dot: isSingular ? 'err' : 'ok' }
    ];

    const kpis = [
      { label: 'ĐỊNH THỨC det(A)', value: ME.fmt(st.det, 2), tone: isSingular ? 'err' : 'ok', flash: isSingular || s === 3 },
      { label: 'KHẢ NGHỊCH A⁻¹', value: isSingular ? 'KHÔNG' : 'CÓ', tone: isSingular ? 'err' : 'ok' },
      { label: 'ẢNH A·v', value: `(${st.transformedVec[0]}, ${st.transformedVec[1]})ᵀ`, tone: '' },
      { label: 'VECTOR RIÊNG', value: st.isEigenvector ? `TRÙNG (λ=${st.approxLambda})` : 'Chưa trùng', tone: st.isEigenvector ? 'ok' : '' }
    ];

    return {
      nodes,
      zones: [{ gx: 0.85, gy: 0.1, rx: 195, ry: 98, label: isSingular ? 'KHÔNG GIAN SUY BIẾN (rank < n)' : 'ÁNH XẠ TUYẾN TÍNH T(v) = A·v' }],
      links,
      pills,
      kpis,
      viewBox: [-325, -200, 705, 425],
      story: {
        tag: isSingular ? 'SUY BIẾN' : isEigen ? 'VECTOR RIÊNG' : 'BIẾN ĐỔI',
        tagTone: isSingular ? 'err' : isEigen ? 'ok' : 'info',
        calloutKind: isSingular ? 'WATCH OUT' : 'KEY IDEA',
        calloutTitle: isSingular ? 'KHI det(A) = 0' : 'CỘT MA TRẬN = ẢNH CƠ SỞ',
        changes: isSingular
          ? [{ sign: '-', text: 'Hai cột ma trận phụ thuộc tuyến tính ⇒ det(A) = 0' }, { sign: '-', text: 'Toàn bộ mặt phẳng bị ép thành đường thẳng, mất A⁻¹' }]
          : [{ sign: '+', text: `Cột 1: î′=(${ME.fmt(a, 1)},${ME.fmt(c, 1)}), Cột 2: ĵ′=(${ME.fmt(b, 1)},${ME.fmt(d, 1)})` }, { sign: '~', text: `Diện tích biến đổi theo hệ số |det(A)| = ${ME.fmt(Math.abs(st.det), 2)}` }]
      },
      legend: [
        { kind: 'req', label: 'Vector đầu vào v' },
        { kind: 'ok', label: 'Khả nghịch / Vector riêng' },
        { kind: 'fail', label: 'Suy biến det(A) = 0' }
      ],
      ariaLabel: `Mô hình 3D Isometric Biến đổi tuyến tính bước ${s + 1}`
    };
  }

  function buildLessonScene(lessonId, stepIdx, computedState) {
    if (lessonId === 'calc-derivative') return buildDerivativeScene(stepIdx, computedState);
    if (lessonId === 'calc-riemann') return buildRiemannScene(stepIdx, computedState);
    if (lessonId === 'la-linear-transform-2d') return buildMatrixScene(stepIdx, computedState);
    return buildLeastSquaresScene(stepIdx, computedState);
  }

  /* ==================== INTERACTIVE TLU MATH BLUEPRINTS (6-STAGE SCALE SLIDER) ==================== */
  const BLUEPRINT_STAGES = [
    {
      stage: 1,
      short: 'Tiết 1–3',
      title: 'Giai đoạn 1 · Nền tảng Hàm số, Giới hạn & Khử Gauss',
      subtitle: 'Khởi đầu năm nhất CNTT: xây trực giác biến thiên hàm số và giải hệ tuyến tính Ax = b có nghiệm duy nhất.',
      kpis: [
        { label: 'HỌC PHẦN', value: 'Giải tích 1 + Toán 3' },
        { label: 'KHỐI KIẾN THỨC', value: '3 khối nền tảng', tone: 'ok' },
        { label: 'LAB ĐÃ SẴN SÀNG', value: '1 / 4 MVP' }
      ],
      nodes: [
        { id: 'bp-func', kind: 'slab', gx: -2.3, gy: 1.1, label: 'Hàm số', info: { title: 'Hàm số & Dữ liệu thực nghiệm', role: 'Đầu vào mô hình hóa', formula: 'y = f(x), dữ liệu (tᵢ, yᵢ)', desc: 'Mọi bài toán kỹ thuật đều bắt đầu từ việc mô hình hóa đại lượng bằng hàm số hoặc vector dữ liệu.', lessonId: 'calc-derivative' } },
        { id: 'bp-deriv', kind: 'block', color: 'blue', icon: 'slope', gx: 0, gy: 0, label: 'Đạo hàm &\nGiới hạn', active: true, info: { title: 'Lab 1 · Đạo hàm & Tiếp tuyến (MATH111)', role: 'Tốc độ biến thiên tức thời', formula: 'f′(x₀) = lim_{h→0} [f(x₀+h)−f(x₀)]/h', desc: 'Cốt lõi của tối ưu hóa và Gradient Descent trong AI.', lessonId: 'calc-derivative' } },
        { id: 'bp-gauss', kind: 'block', color: 'amber', icon: 'matrix', gx: 2.4, gy: -1.1, label: 'Khử Gauss\nAx = b', info: { title: 'Tiết 1–3 Toán 3 · Hệ tuyến tính & Khử Gauss', role: 'Phân rã LU & Không gian cột', formula: 'A·x = b ⇒ U·x = c', desc: 'Nền tảng giải hệ tuyến tính trong đề cương 13 Tiết của TS. Vũ Nam Phong.', lessonId: 'la-linear-transform-2d' } }
      ],
      links: [
        { from: 'bp-func', to: 'bp-deriv', state: 'solid', label: 'h → 0', labelDy: -16, packets: { kind: 'req', count: 2 } },
        { from: 'bp-deriv', to: 'bp-gauss', state: 'ok', label: 'Tuyến tính hóa', labelDy: -22, packets: { kind: 'ok', count: 2 } }
      ],
      pills: [{ gx: 0, gy: 0, dy: -52, text: '✓ Có Lab 10 bước', tone: 'ok', dot: 'ok' }],
      zones: [{ gx: 0, gy: 0, rx: 245, ry: 120, label: 'NỀN TẢNG TOÁN NĂM NHẤT CNTT ĐHTL' }],
      viewBox: [-365, -200, 730, 405]
    },
    {
      stage: 2,
      short: 'Tiết 4–6',
      title: 'Giai đoạn 2 · Tích phân Riemann & Không gian Vector',
      subtitle: 'Mở rộng từ tính tổng tích lũy (Tích phân) sang cấu trúc Không gian cột C(A), hạng ma trận và cơ sở.',
      kpis: [
        { label: 'HỌC PHẦN', value: 'MATH111 + Toán 3' },
        { label: 'KHỐI KIẾN THỨC', value: '5 khối liên kết', tone: 'ok' },
        { label: 'LAB ĐÃ SẴN SÀNG', value: '2 / 4 MVP' }
      ],
      nodes: [
        { id: 'bp-func', kind: 'slab', gx: -2.2, gy: 1.1, info: { title: 'Dữ liệu & Hàm số', role: 'Đầu vào', formula: 'f(x), A ∈ ℝᵐˣⁿ', desc: 'Cơ sở chung cho Giải tích và Đại số tuyến tính.', lessonId: 'calc-derivative' } },
        { id: 'bp-deriv', kind: 'block', color: 'blue', icon: 'slope', gx: -0.6, gy: 0.1, label: 'Đạo hàm\nf′(x₀)', info: { title: 'Lab 1 · Đạo hàm & Tiếp tuyến', role: 'Phép tính vi phân', formula: 'f′(x₀) = lim Δy/Δx', desc: 'Đo tốc độ thay đổi tức thời.', lessonId: 'calc-derivative' } },
        { id: 'bp-riem', kind: 'block', color: 'green', icon: 'integral', gx: -0.6, gy: 1.5, label: 'Tích phân\nRiemann', active: true, info: { title: 'Lab 2 · Tích phân Riemann & Khối tròn xoay', role: 'Tích lũy có dấu', formula: '∫ₐᵇ f(x)dx = lim Σ f(xᵢ*)Δx', desc: 'Liên kết trực tiếp định lý cơ bản Giải tích với Đạo hàm.', lessonId: 'calc-riemann' } },
        { id: 'bp-subspace', kind: 'block', color: 'amber', icon: 'matrix', gx: 1.3, gy: 0.4, label: '4 Không gian\nC(A), N(A)', info: { title: 'Tiết 4–6 Toán 3 · Không gian Vector & Cơ sở', role: '4 không gian con cơ bản', formula: 'dim C(A) = r, dim N(A) = n − r', desc: 'Cầu nối trực tiếp sang định thức và phép chiếu vuông góc.', lessonId: 'la-least-squares' } }
      ],
      links: [
        { from: 'bp-func', to: 'bp-deriv', state: 'solid', packets: { kind: 'req', count: 2 } },
        { from: 'bp-func', to: 'bp-riem', state: 'ok', label: 'Σ f·Δx', packets: { kind: 'ok', count: 2 } },
        { from: 'bp-deriv', to: 'bp-riem', state: 'beat', label: 'Newton-Leibniz' },
        { from: 'bp-deriv', to: 'bp-subspace', state: 'solid', packets: { kind: 'req', count: 1 } }
      ],
      pills: [{ gx: -0.6, gy: 1.5, dy: -46, text: '✓ Có Lab + 3D Khối', tone: 'ok', dot: 'ok' }],
      zones: [{ gx: -0.6, gy: 0.8, rx: 190, ry: 115, label: 'GIẢI TÍCH 1 (MATH111)' }],
      viewBox: [-320, -180, 650, 390]
    },
    {
      stage: 3,
      short: 'Tiết 7–8',
      title: 'Giai đoạn 3 · Biến đổi tuyến tính, Định thức & Vector riêng',
      subtitle: 'Hiểu bản chất hình học ma trận: co giãn thể tích |det(A)| và chéo hóa qua giá trị riêng (Bài 7.10 TLU).',
      kpis: [
        { label: 'TRỌNG TÂM', value: 'Tiết 7–8 Toán 3' },
        { label: 'BÀI TẬP MẪU', value: 'Bài 7.10 (λ=3,2)', tone: 'ok' },
        { label: 'LAB ĐÃ SẴN SÀNG', value: '3 / 4 MVP' }
      ],
      nodes: [
        { id: 'bp-subspace', kind: 'slab', gx: -2.1, gy: 1.2, info: { title: 'Không gian Vector ℝ² / ℝ³', role: 'Nguồn vector đầu vào', formula: 'v = c₁î + c₂ĵ + c₃k̂', desc: 'Không gian trước khi tác động phép biến đổi tuyến tính.', lessonId: 'la-linear-transform-2d' } },
        { id: 'bp-mat', kind: 'block', color: 'blue', icon: 'matrix', gx: -0.4, gy: 0.3, label: 'Biến đổi\nT(v) = A·v', active: true, info: { title: 'Lab 3 · Biến đổi tuyến tính & Định thức', role: 'Bài 7.10 TLU: B = [[3,1],[0,2]]', formula: 'det(B) = 6, λ₁ = 3, λ₂ = 2', desc: 'Thể tích/diện tích biến thiên đúng bằng |det(A)|.', lessonId: 'la-linear-transform-2d' } },
        { id: 'bp-eigen', kind: 'block', color: 'green', icon: 'eigen', gx: 1.2, gy: -0.6, label: 'Trị riêng &\nChéo hóa', active: true, info: { title: 'Tiết 7–8 · Giá trị riêng & Vector riêng', role: 'A = S·Λ·S⁻¹', formula: 'det(A − λI) = 0', desc: 'Tìm các trục phương bất biến dưới phép biến đổi A.', lessonId: 'la-linear-transform-2d' } },
        { id: 'bp-orth', kind: 'block', color: 'purple', icon: 'proj', gx: 1.3, gy: 1.0, label: 'Trực giao &\nGram-Schmidt', info: { title: 'Tiết 8 · Trực giao & Ma trận Q', role: 'Chuẩn bị sang Bài 9', formula: 'QᵀQ = I, A = QR', desc: 'Tạo cơ sở trực chuẩn để giải Bình phương tối thiểu ổn định số.', lessonId: 'la-least-squares' } }
      ],
      links: [
        { from: 'bp-subspace', to: 'bp-mat', state: 'solid', packets: { kind: 'req', count: 2 } },
        { from: 'bp-mat', to: 'bp-eigen', state: 'ok', label: 'A·v = λ·v', packets: { kind: 'ok', count: 2 } },
        { from: 'bp-mat', to: 'bp-orth', state: 'solid', label: 'QR', packets: { kind: 'req', count: 1 } }
      ],
      pills: [{ gx: -0.4, gy: 0.3, dy: -46, text: '✓ Lab 3 + 3D ℝ³', tone: 'ok', dot: 'ok' }],
      zones: [{ gx: 0.5, gy: 0.2, rx: 195, ry: 115, label: 'TOÁN 3 CNTT · TIẾT 7–8' }],
      viewBox: [-320, -195, 670, 410]
    },
    {
      stage: 4,
      short: 'Tiết 9 (MVP)',
      title: 'Giai đoạn 4 · Phép chiếu vuông góc & Bình phương tối thiểu (Bài 9)',
      subtitle: 'Trái tim ứng dụng ĐSTT CNTT: biến hệ vô nghiệm Ax = b thành nghiệm tối ưu qua AᵀAx̂ = Aᵀb.',
      kpis: [
        { label: 'BÀI GIẢNG', value: 'Tiết 9 · TS. Vũ Nam Phong' },
        { label: 'BÀI MẪU SYMPY', value: 'Bài 9.4 · Parabol · Đề 2 C5', tone: 'ok' },
        { label: 'LAB ĐÃ SẴN SÀNG', value: '4 / 4 MVP ✓', tone: 'ok' }
      ],
      nodes: [
        { id: 'bp-data', kind: 'slab', gx: -2.8, gy: 1.4, info: { title: 'Dữ liệu thực nghiệm TLU', role: 'Bài 9.4 / Parabol / Đề 2 Câu 5', formula: 'Ax = b vô nghiệm (m > n)', desc: 'Điểm đo thực tế luôn có nhiễu không nằm gọn trên 1 đường thẳng.', lessonId: 'la-least-squares' } },
        { id: 'bp-proj', kind: 'block', color: 'green', icon: 'proj', gx: -0.55, gy: 0.75, label: 'Phép chiếu\np = A·x̂', active: true, info: { title: 'Lab 4 · Phép chiếu vuông góc lên C(A)', role: 'Aᵀ·e = 0 (góc 90°)', formula: 'P = A(AᵀA)⁻¹Aᵀ, e ⊥ C(A)', desc: 'Hạ đường vuông góc từ b xuống C(A) cho sai số ngắn nhất.', lessonId: 'la-least-squares' } },
        { id: 'bp-norm', kind: 'block', color: 'amber', icon: 'solver', gx: 1.0, gy: -1.15, label: 'Hệ chuẩn tắc\nAᵀAx̂ = Aᵀb', active: true, info: { title: 'Phương trình chuẩn tắc', role: 'Giải Gauss / SymPy', formula: 'Bài 9.4: [[4,8],[8,26]]x̂=[36,112]ᵀ', desc: 'Chuyển hệ siêu định thành hệ vuông đối xứng khả nghịch.', lessonId: 'la-least-squares' } },
        { id: 'bp-ml', kind: 'cylinder', color: 'purple', topTag: 'AI / ML', gx: 2.85, gy: 0.2, label: 'Hồi quy\ntuyến tính', info: { title: 'Linear Regression & Loss SSE', role: 'Ứng dụng trực tiếp vào AI', formula: 'min ‖b − Ax‖₂² (Paraboloid 3D)', desc: 'Chính là hàm mất mát MSE đầu tiên mọi kỹ sư AI đều học.', lessonId: 'la-least-squares' } }
      ],
      links: [
        { from: 'bp-data', to: 'bp-proj', state: 'solid', packets: { kind: 'req', count: 2 } },
        { from: 'bp-proj', to: 'bp-norm', state: 'ok', label: 'Aᵀ·e = 0', labelDx: -18, labelDy: -10, packets: { kind: 'ok', count: 2 } },
        { from: 'bp-norm', to: 'bp-ml', state: 'ok', label: 'x̂ tối ưu', labelDx: 18, labelDy: -14, packets: { kind: 'ok', count: 2 } },
        { from: 'bp-proj', to: 'bp-ml', state: 'beat', label: 'SSE_min', labelDy: 16 }
      ],
      pills: [{ gx: -0.55, gy: 0.75, dy: 62, text: '★ Trọng tâm Demo 2027', tone: 'ok', dot: 'ok' }],
      zones: [{ gx: 0.85, gy: 0.2, rx: 235, ry: 122, label: 'BÀI 9 TOÁN 3 TLU → LINEAR REGRESSION' }],
      viewBox: [-365, -210, 750, 445]
    },
    {
      stage: 5,
      short: 'Tiết 10–13',
      title: 'Giai đoạn 5 · Ma trận Xác định dương, Chuẩn & Phân tích SVD (GĐ2)',
      subtitle: 'Hoàn chỉnh toàn bộ 13 Tiết Toán 3 CNTT: Dạng toàn phương, Chuẩn vector/ma trận và SVD (A = UΣVᵀ).',
      kpis: [
        { label: 'LỘ TRÌNH', value: 'Tiết 10–13 Toán 3 (GĐ2)' },
        { label: 'MỞ RỘNG', value: 'SPD · Chuẩn · SVD · A⁺', tone: 'ok' },
        { label: 'ỨNG DỤNG', value: 'PCA · Nén ảnh · Deep Learning' }
      ],
      nodes: [
        { id: 'bp-ls', kind: 'block', color: 'green', icon: 'proj', gx: -2.0, gy: 1.0, label: 'Bình phương\ntối thiểu', info: { title: 'Lab 4 · Bài 9 Toán 3 (MVP)', role: 'Nền tảng tối ưu', formula: 'AᵀAx̂ = Aᵀb', desc: 'Điểm xuất phát trước khi tổng quát hóa với ma trận suy biến.', lessonId: 'la-least-squares' } },
        { id: 'bp-spd', kind: 'block', color: 'blue', icon: 'parabola', gx: -0.3, gy: -0.3, label: 'Tiết 10 · SPD\n& Chuẩn ‖x‖', active: true, info: { title: 'Tiết 10 · Ma trận xác định dương & Chuẩn', role: 'Hình cầu đơn vị L₁, L₂, L∞', formula: 'xᵀAx > 0 ∀x ≠ 0', desc: 'Đảm bảo mặt năng lượng lồi có cực tiểu toàn cục duy nhất (Lộ trình GĐ2).' } },
        { id: 'bp-svd', kind: 'block', color: 'orange', icon: 'matrix', gx: 1.2, gy: 0.8, label: 'Tiết 11 & 13\nSVD: UΣVᵀ', active: true, info: { title: 'Tiết 11 & 13 · SVD & Nghịch đảo giả A⁺', role: 'Phân rã mọi ma trận m×n', formula: 'A = U·Σ·Vᵀ ⇒ x⁺ = A⁺b', desc: 'Giải được cả hệ suy biến, là cốt lõi của PCA, nén ảnh và LoRA trong LLM (Lộ trình GĐ2).' } },
        { id: 'bp-ai', kind: 'cylinder', color: 'purple', topTag: 'TLU AI', gx: 2.4, gy: -0.4, label: 'Hệ sinh thái\nAI & Data', info: { title: 'Ứng dụng Khoa học dữ liệu & AI', role: 'Đích đến sinh viên CNTT TLU', formula: 'PCA · Regression · Neural Nets', desc: 'Biến Toán đại học thành trực giác nền tảng để làm chủ công nghệ AI.' } }
      ],
      links: [
        { from: 'bp-ls', to: 'bp-spd', state: 'solid', label: 'AᵀA đối xứng', packets: { kind: 'req', count: 2 } },
        { from: 'bp-ls', to: 'bp-svd', state: 'ok', label: 'Tổng quát A⁺', packets: { kind: 'ok', count: 2 } },
        { from: 'bp-spd', to: 'bp-ai', state: 'ok', packets: { kind: 'ok', count: 1 } },
        { from: 'bp-svd', to: 'bp-ai', state: 'ok', label: 'PCA / LoRA', packets: { kind: 'ok', count: 2 } }
      ],
      pills: [{ gx: 1.2, gy: 0.8, dy: -46, text: 'Lộ trình GĐ2 (Tiết 11–13)', dot: 'req' }],
      zones: [{ gx: 0.4, gy: 0.25, rx: 215, ry: 115, label: 'LỘ TRÌNH 13 TIẾT TOÁN 3 CNTT → AI' }],
      viewBox: [-330, -200, 710, 420]
    }
  ];

  global.MathMotion = global.MathMotion || {};
  global.MathMotion.IsoScenesData = {
    LESSON_META,
    BLUEPRINT_STAGES,
    buildLessonScene
  };
})(window);
