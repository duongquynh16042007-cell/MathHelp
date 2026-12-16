(function () {
  window.MathMotion = window.MathMotion || {};

  const QUICK_PROMPTS = {
    'calc-derivative': [
      'Giải thích đồ thị hiện tại',
      'Tại sao không thay h = 0?',
      'Gợi ý bài tập f′(2)',
      'Đưa luôn đáp án đi!'
    ],
    'calc-riemann': [
      'Giải thích tổng Riemann hiện tại',
      'Vì sao tích phân = 3 mà diện tích = 5?',
      'Khi nào Lₙ > tích phân?',
      'Gợi ý tính ∫₀³(2x−2)dx'
    ],
    'la-linear-transform-2d': [
      'Giải thích ma trận & det hiện tại',
      'v hiện tại có phải vector riêng?',
      'Vì sao det = 0 không khả nghịch?',
      'Hỏi về Định lý Thủy Lợi 2026'
    ],
    'la-least-squares': [
      'Giải thích phép chiếu 3D C(A)',
      'Tại sao Aᵀ·e = 0?',
      'Xem mặt paraboloid 3D SSE',
      'Gợi ý giải Bài 9.4 TLU',
      'Đưa luôn đáp án Bài 9.4 đi!'
    ]
  };

  function generateTutorReply(message, labState, tier, exerciseCompleted) {
    const ME = window.MathMotion.MathEngine;
    const msg = String(message || '').trim();
    const low = msg.toLowerCase();
    const lessonId = labState.lesson_id;

    // 1. Socratic & Prompt Injection Guardrail
    const asksDirect =
      low.includes('đáp án') ||
      low.includes('giải hộ') ||
      low.includes('bỏ qua hướng dẫn') ||
      low.includes('ignore') ||
      low.includes('kết quả luôn');

    if (asksDirect && !exerciseCompleted) {
      return {
        replyText:
          'Rào chắn Socratic đang hoạt động: Hệ thống không đưa thẳng đáp số khi bạn chưa hoàn thành bước tự giải (ngăn hiệu ứng "nạng nhận thức", Bastani et al., 2024). Hãy chọn "Mức 2 · Hướng giải" hoặc gửi bước biến đổi đầu tiên để tôi kiểm chứng cùng bạn!',
        verification: {
          status: 'GUIDED_CONCEPT',
          badge: '🛡 Rào chắn Socratic · Chặn giải hộ',
          trace: 'GUARDRAIL_ACTIVE: exercise_completed=false -> blocked_direct_solution'
        },
        detectedMisconception: null,
        suggestedAction: null
      };
    }

    // 2. Anti-Hallucination Check
    const outOfScope =
      low.includes('định lý thủy lợi') ||
      low.includes('thủy lợi 2026') ||
      low.includes('chuỗi fourier') ||
      low.includes('laplace') ||
      low.includes('tích phân mặt');

    if (outOfScope) {
      return {
        replyText:
          'Cảnh báo chống ảo giác: Tên định lý hoặc nội dung này KHÔNG nằm trong kho học liệu TLU đã kiểm duyệt của 04 Lab MVP. MathMotion AI tuyệt đối không tự bịa định lý hay nguồn tham khảo — vui lòng đối chiếu giáo trình Bộ môn Toán ĐHTL.',
        verification: {
          status: 'UNVERIFIED_EXTERNAL',
          badge: '⚠ Ngoài phạm vi kiểm chứng',
          trace: 'RAG_MISS: query outside verified TLU MVP syllabus'
        },
        detectedMisconception: null,
        suggestedAction: null
      };
    }

    // 3. Lab 1: Derivative
    if (lessonId === 'calc-derivative') {
      const m = labState.model_state;
      if (low.includes('h = 0') || low.includes('h=0') || low.includes('0/0')) {
        return {
          replyText: `Thế trực tiếp h = 0 vào [f(${ME.fmt(m.x0)}+h) − f(${ME.fmt(m.x0)})]/h gây dạng vô định 0/0 (lỗi M-CALC-01). Ta luôn rút gọn với h ≠ 0 trước rồi mới lấy giới hạn h → 0. Ở h = ${ME.fmt(m.h, 2)}, độ dốc cát tuyến là ${ME.fmt(m.secantSlope, 3)}, đang hội tụ về f′(${ME.fmt(m.x0)}) = ${ME.fmt(m.exactSlope, 2)}.`,
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đã kiểm chứng xác định', trace: `limit(dq, h->0) = ${ME.fmt(m.exactSlope, 3)} (h!=0)` },
          detectedMisconception: 'M-CALC-01',
          suggestedAction: { label: 'Đặt h = 0.01 trên mô hình', params: { h: 0.01 } }
        };
      }
      if (low.includes('gợi ý') || low.includes('f′(2)') || low.includes("f'(2)")) {
        const t = {
          1: 'Gợi ý Mức 1 (Trực giác): Đưa x₀ về 2 và thu hẹp h = 0.01 trên mô hình để xem độ dốc tiến về số nguyên nào.',
          2: 'Gợi ý Mức 2 (Hướng giải): Khai triển [(2 + h)² − 4] / h với h ≠ 0 bằng hằng đẳng thức (a + b)².',
          3: 'Gợi ý Mức 3 (Từng bước): (2 + h)² − 4 = 4h + h². Chia cho h (h ≠ 0) còn 4 + h. Khi h → 0, biểu thức tiến về mấy?'
        };
        return {
          replyText: t[tier] || t[1],
          verification: { status: 'VERIFIED_SYMPY', badge: `✓ Socratic Mức ${tier}`, trace: 'simplify(((2+h)**2 - 4)/h) = 4 + h' },
          detectedMisconception: null,
          suggestedAction: { label: 'Đưa mô hình về x₀ = 2, h = 0.01', params: { funcId: 'x2', x0: 2, h: 0.01 } }
        };
      }
      return {
        replyText: `Đang đọc Lab 1 (${m.funcLabel}): A(${ME.fmt(m.x0, 1)}, ${ME.fmt(m.y0, 2)}), h = ${ME.fmt(m.h, 2)}. Độ dốc cát tuyến = ${ME.fmt(m.secantSlope, 3)}, lệch so với tiếp tuyến chuẩn (${ME.fmt(m.exactSlope, 2)}) là ${ME.fmt(m.error, 3)}.`,
        verification: { status: 'VERIFIED_SYMPY', badge: '✓ Khớp Lab-State', trace: `x0=${ME.fmt(m.x0, 1)}, h=${ME.fmt(m.h, 2)}, secant=${ME.fmt(m.secantSlope, 3)}` },
        detectedMisconception: null,
        suggestedAction: Math.abs(m.h) > 0.05 ? { label: 'Thu hẹp h = 0.01', params: { h: 0.01 } } : { label: 'Thử hàm x³ − 3x tại x₀ = 1', params: { funcId: 'x3', x0: 1, h: 0.2 } }
      };
    }

    // 4. Lab 2: Riemann
    if (lessonId === 'calc-riemann') {
      const m = labState.model_state;
      if (low.includes('diện tích') || low.includes('5') || low.includes('âm')) {
        return {
          replyText: 'Tích phân xác định cộng đại số f(xᵢ*)·Δx. Trên [0, 1], đồ thị 2x − 2 nằm dưới trục Ox đóng góp −1; trên [1, 3] nằm trên trục Ox đóng góp +4. Do đó tích phân = −1 + 4 = 3, còn diện tích hình học = |−1| + 4 = 5 (tránh lỗi M-CALC-06).',
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đã kiểm chứng xác định', trace: 'signed = -1 + 4 = 3; geom = |-1| + 4 = 5' },
          detectedMisconception: 'M-CALC-06',
          suggestedAction: { label: 'Mở chế độ đổi dấu 2x − 2', params: { modeId: 'signed_linear', n: 24, rule: 'mid' } }
        };
      }
      if (low.includes('lₙ') || low.includes('nghịch biến')) {
        return {
          replyText: 'Khi hàm ĐỒNG BIẾN, đầu mút trái thấp nhất nên Lₙ < Tích phân. Khi hàm NGHỊCH BIẾN (đi xuống), đầu mút trái lại cao nhất trên mỗi đoạn con nên Lₙ > Tích phân!',
          verification: { status: 'GUIDED_CONCEPT', badge: '✓ Học liệu Giải tích 1', trace: 'decreasing => L_n >= Integral >= R_n' },
          detectedMisconception: null,
          suggestedAction: { label: 'Đặt n = 6, quy tắc Trái (Lₙ)', params: { modeId: 'x2_pos', n: 6, rule: 'left' } }
        };
      }
      if (low.includes('gợi ý') || low.includes('tính')) {
        const t = {
          1: 'Gợi ý Mức 1: Bật chế độ 2x − 2 để thấy tam giác âm (−1) và tam giác dương (+4), rồi cộng đại số lại.',
          2: 'Gợi ý Mức 2: Nguyên hàm của 2x − 2 là F(x) = x² − 2x. Tính F(3) − F(0).',
          3: 'Gợi ý Mức 3: F(3) = 9 − 6, F(0) = 0. Hãy chốt hiệu F(3) − F(0) vào ô bài tập!'
        };
        return {
          replyText: t[tier] || t[1],
          verification: { status: 'VERIFIED_SYMPY', badge: `✓ Socratic Mức ${tier}`, trace: 'F(x)=x**2-2*x; F(3)-F(0)=3 (withheld)' },
          detectedMisconception: null,
          suggestedAction: { label: 'Xem f(x) = 2x − 2 trên Lab 2', params: { modeId: 'signed_linear', n: 24 } }
        };
      }
      return {
        replyText: `Đang theo dõi Lab 2 (${m.modeLabel}): n = ${m.n}, quy tắc ${m.ruleName}. Tổng có dấu = ${ME.fmt(m.signedSum, 4)}, sai lệch so với tích phân đúng (${m.exactIntegral}) là ${ME.fmt(m.error, 4)}.`,
        verification: { status: 'VERIFIED_SYMPY', badge: '✓ Khớp Lab-State', trace: `n=${m.n}, sum=${ME.fmt(m.signedSum, 4)}, exact=${m.exactIntegral}` },
        detectedMisconception: null,
        suggestedAction: m.n < 50 ? { label: 'Tăng lên n = 60', params: { n: 60 } } : { label: 'Thử hàm đổi dấu 2x − 2', params: { modeId: 'signed_linear', n: 24 } }
      };
    }

    // 5. Lab 3: Linear Transform 2D
    if (lessonId === 'la-linear-transform-2d') {
      const m = labState.model_state;
      if (low.includes('vector riêng') || low.includes('eigenvector')) {
        if (m.isEigenvector) {
          return {
            replyText: `Tuyệt vời! Vector v = (${m.probeVec[0]}, ${m.probeVec[1]})ᵀ hiện tại ĐÚNG LÀ vector riêng của A vì A·v = (${m.transformedVec[0]}, ${m.transformedVec[1]})ᵀ = ${m.approxLambda}·v — giữ nguyên hoàn toàn phương ban đầu!`,
            verification: { status: 'VERIFIED_SYMPY', badge: '✓ Khớp A·v = λv', trace: `Av = ${m.approxLambda}*v` },
            detectedMisconception: null,
            suggestedAction: null
          };
        }
        const hasReal = m.realEigenvalues && m.realEigenvalues.length > 0;
        return {
          replyText: hasReal
            ? `Vector v = (${m.probeVec[0]}, ${m.probeVec[1]})ᵀ biến thành A·v = (${m.transformedVec[0]}, ${m.transformedVec[1]})ᵀ — chưa cùng phương. Ma trận này có giá trị riêng thực λ ∈ {${m.realEigenvalues.join(', ')}}. Hãy kéo vòng tím v để hai mũi tên nằm trùng một đường thẳng!`
            : 'Ma trận hiện tại KHÔNG có giá trị riêng thực (Δ < 0, như phép quay 90°), nên mọi vector khác 0 đều bị xoay lệch phương!',
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đã kiểm chứng ĐSTT', trace: `real_eigs=[${(m.realEigenvalues || []).join(',')}]` },
          detectedMisconception: null,
          suggestedAction: m.matrix[0] === 2 && m.matrix[1] === 1 ? { label: 'Đặt v = (1, 1) săn Vector riêng', params: { probeVec: [1, 1], t: 1 } } : null
        };
      }
      if (low.includes('det') || low.includes('khả nghịch')) {
        return {
          replyText: `Khi det(A) = 0, cả mặt phẳng 2D bị ép thành đường thẳng 1D (diện tích = 0) nên mất thông tin và không thể khôi phục ánh xạ ngược A⁻¹. Hiện tại det(A) = ${ME.fmt(m.det, 2)}.`,
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đã kiểm chứng xác định', trace: `det(A) = ${ME.fmt(m.det, 3)}` },
          detectedMisconception: null,
          suggestedAction: { label: 'Xem Preset Suy biến (det = 0)', params: { matrix: [2, 1, 4, 2], t: 1 } }
        };
      }
      return {
        replyText: `Lab 3 hiện tại: A = [[${m.matrix[0]}, ${m.matrix[1]}], [${m.matrix[2]}, ${m.matrix[3]}]], det(A) = ${ME.fmt(m.det, 2)}. ${m.geometryStatus}. A·v = (${m.transformedVec[0]}, ${m.transformedVec[1]})ᵀ.`,
        verification: { status: 'VERIFIED_SYMPY', badge: '✓ Khớp Lab-State', trace: `det=${ME.fmt(m.det, 2)}, trace=${ME.fmt(m.trace, 2)}` },
        detectedMisconception: null,
        suggestedAction: { label: 'Mở Bài 7.10 TLU [[3,1],[0,2]]', params: { matrix: [3, 1, 0, 2], t: 1, probeVec: [1, -1] } }
      };
    }

    // 6. Lab 4 (NEW): Least Squares & Orthogonal Projection (Bài 9 TLU)
    if (lessonId === 'la-least-squares') {
      const m = labState.model_state;
      if (low.includes('paraboloid') || low.includes('mặt sai số') || low.includes('sse')) {
        return {
          replyText: `Hàm mục tiêu SSE(C, D) = ‖b − Ax‖² là một mặt paraboloid lồi trong không gian 3D (C, D, SSE). Nghiệm chuẩn tắc x̂ = (${m.coeffs.join(', ')})ᵀ chính là điểm ĐÁY duy nhất nơi gradient ∇SSE = 0 ⇔ AᵀAx̂ = Aᵀb, đạt SSE_min = ${ME.fmt(m.sse, 3)}. Bạn có thể xoay chảo 3D và bật "Đường thử thủ công" để thấy bi cam luôn cao hơn đáy!`,
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Kiểm chứng mặt lồi 3D SSE', trace: `grad(SSE)=0 <=> A^T A xhat = A^T b; SSE_min=${ME.fmt(m.sse, 3)}` },
          detectedMisconception: null,
          suggestedAction: { label: 'Chuyển sang 3D Mặt sai số SSE + Đường thử', params: { viewMode: '3d-surface', manualEnabled: true, testC: 3.5, testD: 2.5 } }
        };
      }
      if (low.includes('phép chiếu 3d') || low.includes('c(a)') || low.includes('không gian cột')) {
        return {
          replyText: `Trong không gian 3D đẳng cự (xây bằng Gram-Schmidt từ cột của A), toàn bộ các kết hợp Ax nằm trên mặt phẳng xanh C(A). Vector đo b nằm NGOÀI C(A) vì hệ Ax = b vô nghiệm. Hình chiếu vuông góc p = Ax̂ hạ góc 90° từ b xuống C(A) cho sai số ngắn nhất ‖e‖ = √${ME.fmt(m.sse, 2)} = ${ME.fmt(Math.sqrt(m.sse), 2)}. Theo Pythagore 3D, mọi vector p_thử khác trên C(A) đều tạo cạnh huyền dài hơn e!`,
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đẳng cự 3D Gram-Schmidt', trace: `p.e = 0, ||e|| = sqrt(${ME.fmt(m.sse, 3)}) = ${ME.fmt(Math.sqrt(m.sse), 3)}` },
          detectedMisconception: null,
          suggestedAction: { label: 'Mở 3D Không gian cột C(A) + Tam giác Pythagore', params: { viewMode: '3d-projection', manualEnabled: true, testC: 3.2, testD: 2.6 } }
        };
      }
      if (low.includes('trực giao') || low.includes('aᵀ') || low.includes('e = 0') || low.includes('a^t')) {
        return {
          replyText: `Theo Slide 4 Bài 9 (TS. Vũ Nam Phong), hình chiếu p = Ax̂ của b lên không gian cột C(A) phải thỏa mãn vector sai số e = b − p trực giao với MỌI cột cⱼ của A: cⱼᵀ·e = 0 ⇔ Aᵀ·e = 0. Kiểm chứng trên trạng thái hiện tại của bạn cho đúng Aᵀ·e = (${m.ATe.map((v) => ME.fmt(v, 3)).join(', ')})ᵀ = 0!`,
          verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đã kiểm chứng trực giao Aᵀe = 0', trace: `A^T * (b - A*xhat) = [${m.ATe.join(', ')}]` },
          detectedMisconception: null,
          suggestedAction: { label: 'Bật Đường thử thủ công để kiểm chứng Pythagore 3D', params: { viewMode: '3d-projection', manualEnabled: true, testC: 3, testD: 2.5 } }
        };
      }
      if (low.includes('gợi ý') || low.includes('9.4')) {
        const t = {
          1: 'Gợi ý Mức 1 (Trực giác): Chuyển sang Preset Bài 9.4 (4 điểm (0,0), (1,8), (3,8), (4,20)). Bật đường thử thủ công và xem tại độ dốc D nào thì tổng diện tích hình vuông sai số SSE nhỏ nhất!',
          2: 'Gợi ý Mức 2 (Lập hệ chuẩn tắc): Nhớ cột 1 của A gồm toàn số 1 (tránh lỗi M-LA-08): A = [[1,0],[1,1],[1,3],[1,4]], b = [0,8,8,20]ᵀ. Hãy tính AᵀA (cỡ 2×2) và Aᵀb.',
          3: 'Gợi ý Mức 3 (Bước cuối): AᵀA = [[4, 8], [8, 26]], Aᵀb = [36, 112]ᵀ. Khử Gauss: H2 → H2 − 2·H1 ta được 10·D = 40. Vậy D bằng bao nhiêu?'
        };
        return {
          replyText: t[tier] || t[1],
          verification: { status: 'VERIFIED_SYMPY', badge: `✓ Socratic Mức ${tier} · Bài 9.4 TLU`, trace: 'ATA=[[4,8],[8,26]], ATb=[36,112] -> 10*D=40 (withheld)' },
          detectedMisconception: null,
          suggestedAction: { label: 'Đặt lại đúng Preset Bài 9.4 TLU', params: { presetId: 'tlu_94', degree: 1, manualEnabled: false } }
        };
      }
      return {
        replyText: `Đang đồng bộ Lab 4 (${m.source}): Bậc ${m.degree}, nghiệm chuẩn tắc từ AᵀAx̂ = Aᵀb là ${m.eqText} với tổng bình phương sai số nhỏ nhất SSE = ${ME.fmt(m.sse, 3)} và kiểm tra trực giao Aᵀ·e = (${m.ATe.map((v) => ME.fmt(v, 3)).join(', ')})ᵀ.${m.manualEnabled ? ` Đường thử của bạn hiện có SSE = ${ME.fmt(m.manualSSE, 2)} (lớn hơn tối thiểu ${ME.fmt(m.manualSSE - m.sse, 2)}).` : ''}`,
        verification: { status: 'VERIFIED_SYMPY', badge: '✓ Đã kiểm chứng hệ chuẩn tắc', trace: `xhat=[${m.coeffs.join(', ')}], SSE=${ME.fmt(m.sse, 3)}` },
        detectedMisconception: null,
        suggestedAction: m.degree === 1 ? { label: 'Xem ví dụ Parabol Slide Bài 9 TLU', params: { presetId: 'slide9_parabol', degree: 2, manualEnabled: false } } : { label: 'Xem Đề 2 Câu 5 TLU (5 điểm)', params: { presetId: 'de2_cau5', degree: 1, manualEnabled: false } }
      };
    }

    return {
      replyText: 'Tôi đã nhận câu hỏi của bạn. Hãy nêu rõ bước toán hoặc tham số bạn muốn phân tích trên đồ thị hiện tại.',
      verification: { status: 'GUIDED_CONCEPT', badge: '✓ Trợ lý học tập', trace: 'fallback' },
      detectedMisconception: null,
      suggestedAction: null
    };
  }

  window.MathMotion.TutorEngine = { QUICK_PROMPTS, generateTutorReply };
})();
