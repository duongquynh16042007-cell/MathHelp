  // ---- VIEW 5: APPLICATIONS, INSTRUCTOR SUPPORT & ACADEMIC INTEGRITY ----
  function renderGuide() {
    mainRoot.innerHTML =
      '<div style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.55rem;">Ứng dụng thực tế, Hỗ trợ giảng viên &amp; Minh bạch học thuật</h1>' +
        '<p style="color:var(--ink-2); margin:0; font-size:0.9rem;">Kết nối lý thuyết 13 chương với bài toán thực tế có ghi rõ giả định và giới hạn mô hình, kèm gợi ý triển khai trên lớp không cần đăng nhập.</p>' +
      '</div>' +

      '<section aria-label="Ứng dụng thực tế của Đại số tuyến tính" style="margin-bottom:1.4rem;">' +
        '<h2 style="font-size:1.2rem; margin-bottom:0.75rem;">1. Ứng dụng thực tế (kèm giả định &amp; giới hạn mô hình)</h2>' +
        '<div class="app-cards-grid">' +
          APPLICATIONS.map((app) =>
            '<article class="card">' +
              '<span class="pill pill-mint" style="margin-bottom:0.45rem;">' + esc(app.tag) + '</span>' +
              '<h3 style="font-size:1.02rem;">' + esc(app.title) + '</h3>' +
              '<p style="font-size:0.87rem; color:var(--ink-2);">' + esc(app.desc) + '</p>' +
              '<div style="font-size:0.83rem; display:grid; gap:0.35rem; border-top:1px solid var(--border); padding-top:0.55rem;">' +
                '<div><strong>Giả định:</strong> ' + esc(app.assumptions) + '</div>' +
                '<div><strong>Công thức:</strong> <span class="mono">' + esc(app.formula) + '</span></div>' +
                '<div style="color:var(--rose-ink);"><strong>Giới hạn mô hình:</strong> ' + esc(app.limit) + '</div>' +
              '</div>' +
            '</article>'
          ).join('') +
        '</div>' +
      '</section>' +

      '<section aria-label="Hỗ trợ giảng viên trên lớp" style="margin-bottom:1.4rem;">' +
        '<h2 style="font-size:1.2rem; margin-bottom:0.75rem;">2. Hỗ trợ giảng viên triển khai trên lớp (Mở trực tiếp, không cần đăng nhập)</h2>' +
        '<div style="display:grid; gap:0.85rem;">' +
          INSTRUCTOR_GUIDE.map((g) =>
            '<div class="card">' +
              '<h3 style="font-size:1rem;">' + esc(g.title) + '</h3>' +
              '<ul style="margin:0.35rem 0 0; padding-left:1.2rem; font-size:0.88rem; color:var(--ink-2); display:grid; gap:0.35rem;">' +
                g.points.map((pt) => '<li>' + esc(pt) + '</li>').join('') +
              '</ul>' +
            '</div>'
          ).join('') +
        '</div>' +
      '</section>' +

      '<section aria-label="Nguồn tài liệu, rà soát lỗi in và giới hạn bản MVP">' +
        '<div class="card">' +
          '<h2 style="font-size:1.15rem;">3. Nguồn tài liệu môn học, rà soát kỹ thuật &amp; giới hạn bản MVP</h2>' +
          '<p style="font-size:0.88rem; color:var(--ink-2);">Nội dung 13 chương được biên soạn lại theo mạch sư phạm trực quan từ bộ 15 tài liệu đính kèm: các bài giảng <span class="mono">1.pptx → 13.pdf</span>, tài liệu <span class="mono">BT Toan 3 (3 tc cho CNTT) - ko dap an.pdf</span> và <span class="mono">2324.Dai so tuyen tinh_De tu luyen tap.pdf</span>. Toàn bộ mật khẩu giải nén, email cá nhân và liên kết tải ngoài đã được lược bỏ hoàn toàn.</p>' +
          '<div class="callout callout-amber">' +
            '<div class="callout-title">Các lỗi in / điểm cần giảng viên rà soát phát hiện trong tài liệu nguồn</div>' +
            '<ul style="margin:0.25rem 0 0; padding-left:1.15rem; font-size:0.84rem; display:grid; gap:4px;">' +
              '<li><strong>Bài 4.ppt (slide 16):</strong> Ví dụ ghi 3x₁ + 3x₃ = 0, đã đối chiếu theo ngữ cảnh chuẩn là 3x₁ + 3x₂ = 0.</li>' +
              '<li><strong>Bài 9.pdf (slide 8):</strong> Công thức P = AAᵀ/(AᵀA)⁻¹ bị lỗi đánh máy; dạng chuẩn là P = aaᵀ/(aᵀa) cho 1 cột và P = A(AᵀA)⁻¹Aᵀ cho đủ hạng cột.</li>' +
              '<li><strong>Bài 11.pdf (VD2 trang 34):</strong> Hai véc tơ không gian null v₂, v₃ chưa trực giao (tích vô hướng 4/5 ≠ 0), cần trực giao hóa Gram–Schmidt.</li>' +
              '<li><strong>BT Toan 3 (Tiết 10 tr. 12 &amp; Tiết 13 tr. 16):</strong> Chuẩn Euclid thiếu dấu căn, chuẩn vô cực thiếu chữ max, và kích thước Σ⁺ cần là n×m thay vì m×n.</li>' +
              '<li><strong>Đề tự luyện 1 (Câu 5):</strong> Ma trận A = [[1,7,2],[7,4,c],[2,5,4]] có Δ₂ = 4 − 49 = −45 &lt; 0 nên không tồn tại số thực c để A xác định dương.</li>' +
            '</ul>' +
          '</div>' +
          '<div class="callout callout-blue" style="margin-bottom:0;">' +
            '<div class="callout-title">Giới hạn minh bạch của bản mẫu MVP độc lập</div>' +
            '<ul style="margin:0.25rem 0 0; padding-left:1.15rem; font-size:0.84rem; display:grid; gap:4px;">' +
              '<li>Đây là <strong>bản mẫu MVP giáo dục độc lập</strong> ' + (MODE === 'server' ? '(bản chạy với máy chủ)' : '(1 tệp HTML chạy hoàn toàn ngoại tuyến)') + ', không đại diện chính thức cho bất kỳ trường đại học hay đơn vị đào tạo nào.</li>' +
              '<li><strong>Gia sư AI hoạt động ở Chế độ minh họa</strong> với gợi ý biên soạn sẵn và bộ kiểm chứng toán học JavaScript xác định' + (MODE === 'server' ? '; mô hình AI chỉ được dùng khi quản trị viên bật và người học chọn dùng.' : ' — chưa kết nối mô hình AI trực tuyến hay API máy chủ.') + '</li>' +
              '<li>Không có số liệu khảo sát hiệu quả người học bịa đặt; ' + (MODE === 'server' ? 'tiến độ của khách chỉ lưu trên trình duyệt, tiến độ của tài khoản lưu trên máy chủ này.' : 'tiến độ học chỉ lưu cục bộ trong <span class="mono">localStorage</span> của trình duyệt hiện tại.') + '</li>' +
            '</ul>' +
          '</div>' +
        '</div>' +
      '</section>';
  }
