  // ---- INSTANT SEARCH MODAL ----
  const searchModal = document.getElementById('search-modal');
  const searchInput = document.getElementById('search-input');
  const searchResults = document.getElementById('search-results');

  function openSearchModal() {
    searchInput.value = '';
    renderSearchResults('');
    openModal(searchModal, closeSearchModal, searchInput);
  }
  function closeSearchModal() { closeModal(searchModal); }

  /** Bỏ dấu để gõ "dinh thuc" vẫn tìm thấy "định thức". */
  const fold = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
  function renderSearchResults(q) {
    const kw = fold(q.trim());
    const hits = [];
    CHAPTERS.forEach((ch) => {
      const hay = fold('Bài ' + ch.id + ' ' + ch.title + ' ' + ch.short + ' ' + ch.hook + ' ' + ch.plainExplain + ' ' + ch.source);
      if (!kw || hay.indexOf(kw) !== -1) {
        hits.push({
          title: 'Bài ' + ch.id + ': ' + ch.title,
          sub: ch.short + ' • ' + ch.source,
          action: () => { closeSearchModal(); renderView('lesson', { chId: ch.id, stepIdx: 0 }); }
        });
      }
    });
    if (!kw || fold('mô phỏng 3d ma trận 3x3 không gian').indexOf(kw) !== -1) {
      hits.unshift({
        title: 'Phòng mô phỏng không gian 3D (3×3)',
        sub: 'Kéo xoay khối lập phương đơn vị, e₁, e₂, e₃ và nhân ma trận thật A·v',
        action: () => { closeSearchModal(); renderView('sim', { tab: 'sim3d' }); }
      });
    }
    if (!kw || fold('mô phỏng 2d định thức diện tích phản xạ chiếu quay 90').indexOf(kw) !== -1) {
      hits.unshift({
        title: 'Phòng mô phỏng 2D (2×2 & Định thức)',
        sub: '5 preset chuẩn: Giữ nguyên, Quay 90° CCW, Co giãn, Phản xạ Ox, Chiếu Ox',
        action: () => { closeSearchModal(); renderView('sim', { tab: 'sim2d' }); }
      });
    }
    if (!hits.length) {
      searchResults.innerHTML = '<div style="font-size:0.86rem; color:var(--ink-3); padding:0.5rem;">Không tìm thấy kết quả phù hợp. Thử: <em>định thức, trực giao, SVD, cơ sở, giả nghịch đảo</em>.</div>';
      return;
    }
    searchResults.innerHTML = hits.map((h, idx) =>
      '<button type="button" class="btn btn-soft" data-hi="' + idx + '" style="justify-content:space-between; text-align:left; width:100%; padding:0.6rem 0.75rem;">' +
        '<span><strong style="display:block; font-size:0.88rem;">' + esc(h.title) + '</strong><span style="font-size:0.76rem; color:var(--ink-3); font-weight:500;">' + esc(h.sub) + '</span></span>' +
        '<span class="mono">→</span>' +
      '</button>'
    ).join('');
    searchResults.querySelectorAll('button[data-hi]').forEach((b) => {
      b.addEventListener('click', () => hits[Number(b.getAttribute('data-hi'))].action());
    });
  }

  document.getElementById('btn-search-open').addEventListener('click', openSearchModal);
  document.getElementById('btn-search-close').addEventListener('click', closeSearchModal);
  searchInput.addEventListener('input', () => renderSearchResults(searchInput.value));
  searchModal.addEventListener('click', (e) => { if (e.target === searchModal) closeSearchModal(); });

  // ---- 3-MINUTE COMPETITION DEMO MODE (5 INTERACTIVE STAGES) ----
  const demoModal = document.getElementById('demo-modal');
  const demoBar = document.getElementById('demo-bar');
  const demoTitle = document.getElementById('demo-title');
  const demoBody = document.getElementById('demo-body');
  const demoCounter = document.getElementById('demo-step-counter');
  const demoPauseBtn = document.getElementById('demo-pause-btn');
  const demoPrevBtn = document.getElementById('demo-prev-btn');
  const demoNextBtn = document.getElementById('demo-next-btn');
  const demoPaceNote = document.getElementById('demo-pace-note');

  let demoIdx = 0;
  let demoPaused = false;
  let demoTimer = null;
  let demoSecLeft = 36;
  let demoCleanup = null;

  function clearDemoCleanup() {
    if (demoCleanup) { try { demoCleanup(); } catch (e) {} demoCleanup = null; }
  }
  function stopDemoTimer() {
    if (demoTimer) { clearInterval(demoTimer); demoTimer = null; }
  }

  const DEMO_TITLES = [
    'Chặng 1 (0:00–0:30): Vì sao sinh viên sợ Đại số tuyến tính — và cách MathHelp giải quyết',
    'Chặng 2 (0:30–1:15): Mô phỏng 3D tương tác — Xoay không gian và thấy ma trận tác động thật',
    'Chặng 3 (1:15–1:55): Gia sư AI theo bài — Gợi ý từng bước kèm câu hỏi kiểm chứng',
    'Chặng 4 (1:55–2:30): Luyện tập trực tiếp — Phản hồi ngay và chỉ rõ bản chất',
    'Chặng 5 (2:30–3:00): Giá trị bản mẫu MVP & Giới hạn minh bạch'
  ];

  function renderDemoStage(idx) {
    clearDemoCleanup();
    demoIdx = Math.max(0, Math.min(4, idx));
    demoSecLeft = 36;
    demoCounter.textContent = 'Chặng ' + (demoIdx + 1) + ' / 5';
    demoTitle.textContent = DEMO_TITLES[demoIdx];
    demoBar.innerHTML = [0,1,2,3,4].map((i) =>
      '<div class="demo-seg ' + (i < demoIdx ? 'done' : i === demoIdx ? 'active' : '') + '"></div>'
    ).join('');
    demoPrevBtn.disabled = demoIdx === 0;
    demoNextBtn.textContent = demoIdx === 4 ? 'Hoàn tất & Vào học →' : 'Chặng tiếp →';

    if (demoIdx === 0) {
      demoBody.innerHTML =
        '<p style="font-size:0.93rem; color:var(--ink-2);">Nhiều sinh viên học thuộc công thức nhân ma trận, tính định thức hay SVD như những dãy ký hiệu rời rạc, nên rất dễ quên và không hiểu ý nghĩa hình học.</p>' +
        '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(220px, 1fr)); gap:0.7rem;">' +
          '<div class="callout callout-rose" style="margin:0;"><div class="callout-title">Cách học cũ</div>Chỉ thấy bảng số tĩnh → khó hình dung vì sao det = 0 lại không khả nghịch hay vì sao ma trận biến đường tròn thành elip.</div>' +
          '<div class="callout callout-mint" style="margin:0;"><div class="callout-title">Nhịp 6 bước của MathHelp</div>Tình huống dự đoán → Chạm vào mô hình 3D/2D → Hiểu bằng lời → Công thức kiểm chứng → Luyện tập ngay → Ứng dụng &amp; giới hạn.</div>' +
        '</div>';
    } else if (demoIdx === 1) {
      demoBody.innerHTML =
        '<p style="font-size:0.88rem; color:var(--ink-2); margin-bottom:0.55rem;">Thử <strong>kéo xoay khối 3D</strong> bên dưới và bấm chọn 1 trong 3 phép biến đổi để thấy ma trận 3×3 tác động thật lên khối lập phương đơn vị và véc tơ v:</p>' +
        '<div class="stage-frame" style="min-height:245px;"><canvas id="demo-3d-canvas" style="height:245px;"></canvas>' +
          '<div class="stage-overlay-top"><span id="demo-3d-readout" class="pill pill-mint">det(A) = 1</span></div>' +
        '</div>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-top:0.6rem;">' +
          '<button type="button" class="btn btn-primary btn-sm demo-p3" data-pid="rotZ">Quay 90° quanh Oz (det = +1)</button>' +
          '<button type="button" class="btn btn-soft btn-sm demo-p3" data-pid="shear">Trượt Shear (det = +1)</button>' +
          '<button type="button" class="btn btn-soft btn-sm demo-p3" data-pid="projXY">Chiếu lên Oxy (det = 0!)</button>' +
        '</div>';
      const dSim = mount3DSim(document.getElementById('demo-3d-canvas'), {
        M: PRESETS_3D[2].M,
        v: PRESETS_3D[2].v,
        onTelemetry(info) {
          const r = document.getElementById('demo-3d-readout');
          if (r) r.textContent = 'det(A) = ' + fmt(info.det, 2) + ' • Av = (' + fmt(info.Av[0],1) + ', ' + fmt(info.Av[1],1) + ', ' + fmt(info.Av[2],1) + ')ᵀ';
        }
      });
      demoCleanup = () => dSim.destroy();
      demoBody.querySelectorAll('.demo-p3').forEach((b) => {
        b.addEventListener('click', () => {
          demoPaused = true; updateDemoPauseUI();
          const pr = PRESETS_3D.find((x) => x.id === b.getAttribute('data-pid'));
          demoBody.querySelectorAll('.demo-p3').forEach((x) => x.className = 'btn btn-soft btn-sm demo-p3');
          b.className = 'btn btn-primary btn-sm demo-p3';
          dSim.setVector(pr.v);
          dSim.setMatrix(pr.M, true);
        });
      });
    } else if (demoIdx === 2) {
      demoBody.innerHTML =
        '<div style="display:flex; align-items:center; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.55rem;">' +
          '<span class="pill pill-violet">Chế độ minh họa — chưa kết nối mô hình AI</span>' +
          '<span style="font-size:0.84rem; color:var(--ink-2);">Bối cảnh: <strong>Bài 3 — Định thức</strong></span>' +
        '</div>' +
        '<p style="font-size:0.88rem; color:var(--ink-2);">Thay vì đưa đáp án ngay, gia sư hướng dẫn 3 nấc gợi ý kèm câu hỏi tự kiểm tra:</p>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.6rem;">' +
          '<button type="button" class="btn btn-soft btn-sm demo-tut" data-l="light">1. Gợi ý nhẹ</button>' +
          '<button type="button" class="btn btn-soft btn-sm demo-tut" data-l="next">2. Gợi ý tiếp</button>' +
          '<button type="button" class="btn btn-violet btn-sm demo-tut" data-l="full">3. Giải thích đầy đủ</button>' +
        '</div>' +
        '<div id="demo-tut-out" class="tutor-output">' + esc(CHAPTERS[2].tutor.light) + '</div>';
      demoBody.querySelectorAll('.demo-tut').forEach((b) => {
        b.addEventListener('click', () => {
          demoPaused = true; updateDemoPauseUI();
          document.getElementById('demo-tut-out').textContent = CHAPTERS[2].tutor[b.getAttribute('data-l')];
        });
      });
    } else if (demoIdx === 3) {
      const q = COMPREHENSIVE_EXAM[2]; // det(2A) cấp 4
      demoBody.innerHTML =
        '<p style="font-size:0.9rem; font-weight:700; margin-bottom:0.45rem;">Thử ngay 1 câu kiểm chứng (theo BT 3.1): ' + esc(q.q) + '</p>' +
        '<div class="q-opts">' +
          q.opts.map((op) => '<label class="q-opt"><input type="radio" name="demo_' + q.id + '" value="' + op.id + '"><span>' + esc(op.t) + '</span></label>').join('') +
        '</div>' +
        '<button type="button" id="demo-check-q" class="btn btn-primary btn-sm">Kiểm tra đáp án ngay</button>' +
        '<div id="demo-q-fb" style="margin-top:0.55rem;"></div>';
      document.getElementById('demo-check-q').addEventListener('click', () => { demoPaused = true; updateDemoPauseUI(); });
      // Câu trong Demo chỉ chấm để xem phản hồi, không ghi vào lịch sử.
      wireQuestion(demoBody, q, { prefix: 'demo_', button: document.getElementById('demo-check-q'), feedback: document.getElementById('demo-q-fb'), grade: backend.check });
    } else {
      demoBody.innerHTML =
        '<div style="display:grid; grid-template-columns:repeat(auto-fit, minmax(230px, 1fr)); gap:0.75rem;">' +
          '<div class="callout callout-mint" style="margin:0;"><div class="callout-title">Giá trị cốt lõi của MVP hiện tại</div>' +
            '<ul style="margin:0.25rem 0 0; padding-left:1.1rem; font-size:0.84rem;">' +
              '<li>Có bản <strong>1 tệp index.html duy nhất</strong> chạy tức thì, không cần cài đặt hay Internet.</li>' +
              '<li>Đủ 13 chương theo trình tự môn học, 36 câu hỏi tự luyện kiểm chứng và mô phỏng 3D/2D nhân ma trận thực.</li>' +
              '<li>Có sẵn chế độ Sáng/Tối, Giảm chuyển động và bảng số liệu tĩnh hỗ trợ tiếp cận.</li>' +
            '</ul></div>' +
          '<div class="callout callout-amber" style="margin:0;"><div class="callout-title">Giới hạn nêu rõ trung thực</div>' +
            '<ul style="margin:0.25rem 0 0; padding-left:1.1rem; font-size:0.84rem;">' +
              '<li>Gia sư mặc định ở <strong>Chế độ minh họa</strong> (gợi ý biên soạn sẵn + kiểm chứng JS).</li>' +
              '<li>Cần giảng viên bộ môn rà soát thêm trước khi phát hành chính thức.</li>' +
              '<li>' + (MODE === 'server' ? 'Tiến độ chỉ đồng bộ khi đăng nhập; tiến độ khách nằm trên trình duyệt.' : 'Tiến độ chỉ lưu cục bộ trong trình duyệt, không đồng bộ đám mây.') + '</li>' +
            '</ul></div>' +
        '</div>';
    }
    updateDemoPauseUI();
  }

  function updateDemoPauseUI() {
    demoPauseBtn.textContent = demoPaused ? 'Tiếp tục' : 'Tạm dừng';
    demoPaceNote.textContent = demoPaused
      ? 'Đã tạm dừng để bạn tương tác tự do'
      : (appState.reduceMotion ? 'Chế độ giảm chuyển động: bấm Chặng tiếp khi sẵn sàng' : 'Tự chuyển chặng sau ~' + demoSecLeft + ' giây (tự dừng khi bạn tương tác)');
  }

  function openDemoModal() {
    openModal(demoModal, closeDemoModal, demoNextBtn);
    demoPaused = appState.reduceMotion;
    renderDemoStage(0);
    stopDemoTimer();
    demoTimer = setInterval(() => {
      if (demoModal.hidden || demoPaused || appState.reduceMotion) return;
      demoSecLeft--;
      if (demoSecLeft <= 0) {
        if (demoIdx < 4) renderDemoStage(demoIdx + 1);
        else { demoPaused = true; updateDemoPauseUI(); }
      } else {
        updateDemoPauseUI();
      }
    }, 1000);
  }

  function closeDemoModal() {
    stopDemoTimer();
    clearDemoCleanup();
    closeModal(demoModal);
  }

  document.getElementById('btn-demo-3min').addEventListener('click', openDemoModal);
  document.getElementById('demo-close-btn').addEventListener('click', closeDemoModal);
  document.getElementById('demo-restart-btn').addEventListener('click', () => { demoPaused = false; renderDemoStage(0); });
  demoPauseBtn.addEventListener('click', () => { demoPaused = !demoPaused; updateDemoPauseUI(); });
  demoPrevBtn.addEventListener('click', () => { demoPaused = true; renderDemoStage(demoIdx - 1); });
  demoNextBtn.addEventListener('click', () => {
    if (demoIdx < 4) renderDemoStage(demoIdx + 1);
    else { closeDemoModal(); renderView('lesson', { chId: nextRecommendedChapter(), stepIdx: 0 }); }
  });
  demoModal.addEventListener('click', (e) => { if (e.target === demoModal) closeDemoModal(); });
