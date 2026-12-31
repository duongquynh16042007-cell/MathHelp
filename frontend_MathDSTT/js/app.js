/* ==========================================================================
   MathHelp — Study Workspace SPA Controller (app.html)
   Hash Router, Lesson Reader, 3 Interactive Linear Algebra Calculators,
   Practice Engine (with Shuffling & Hints), and Local Progress Dashboard
   ========================================================================== */
(function () {
  'use strict';

  const ME = window.MathEngine;
  const MR = window.MathRender;
  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  function hasSession() {
    if (Store.getCurrentUser()) return true;
    location.replace(FX.loginURL(location.hash));
    return false;
  }
  if (!hasSession()) return;
  let sessionUser = Store.getCurrentUser();
  window.addEventListener('pageshow', e => {
    if (e.persisted && hasSession()) {
      sessionUser = Store.getCurrentUser();
      routeApp();
    }
  });
  window.addEventListener('storage', () => {
    const user = Store.getCurrentUser();
    // A sign-out in another tab ends this session, including its return destination.
    if (!user) {
      location.replace(FX.loginURL('#/home'));
      return;
    }
    const switched = user.id !== sessionUser.id || user.role !== sessionUser.role;
    sessionUser = user;
    if (switched) routeApp();
    else renderSidebar();
  });
  const M3D = window.MathHelp3D;
  const LESSONS = window.MATHHELP_LESSONS || [];
  const QUIZZES = window.MATHHELP_QUIZZES || [];
  const CORE_IDS = [9, 10, 11, 13];
  let activeOverview3D = null;
  let activeLesson3D = null;
  let quickCheckToast;
  let lessonReadMode = 'steps'; // 'steps' (Algo Lab 3-column) | 'full' (full-article)
  let activeStepIndex = 0;
  let activeLessonRef = null;
  const openFolders = new Set(['ch3', 'ch4', 'tools']);

  const COURSE_CHAPTERS = [
    { id: 'ch1', num: '01', label: 'Chương 1', title: 'Chương 1. Ma trận & Định thức', ids: [1, 2, 3] },
    { id: 'ch2', num: '02', label: 'Chương 2', title: 'Chương 2. Không gian véc tơ', ids: [4, 5, 6] },
    { id: 'ch3', num: '03', label: 'Chương 3', title: 'Chương 3. Trị riêng & Phép chiếu', ids: [7, 8, 9] },
    { id: 'ch4', num: '04', label: 'Chương 4', title: 'Chương 4. Đối xứng, SVD & A⁺', ids: [10, 11, 12, 13] }
  ];

  function getChapterForLesson(lessonId) {
    return COURSE_CHAPTERS.find((ch) => ch.ids.includes(Number(lessonId))) || COURSE_CHAPTERS[0];
  }

  const FORMULA_SNIPPETS = {
    9: [
      'Aᵀ A x̂ = Aᵀ b          // Hệ phương trình chuẩn tắc',
      'p = A x̂ = P b          // Hình chiếu vuông góc ∈ C(A)',
      'P = A (Aᵀ A)⁻¹ Aᵀ      // Khi A đủ hạng cột r(A) = n',
      'e = b − p  ⊥  C(A)      // Aᵀ e = 0, sai số cực tiểu',
      'D = cột trụ(A)          // TH2 thiếu hạng: x̂_D = (DᵀD)⁻¹Dᵀb'
    ],
    10: [
      'A = Aᵀ = Q Λ Qᵀ        // Phân tích phổ trực giao',
      'f(x) = xᵀ A x > 0      // Ma trận xác định dương (SPD)',
      'λᵢ > 0  ⇔  Δₖ > 0       // Trị riêng & định thức con chính',
      'A = L Lᵀ = L₁ D L₁ᵀ    // Phân tích Cholesky (khi SPD)',
      '||A||₂ = √λ_max(AᵀA)    // Chuẩn phổ & chuẩn Frobenius ||A||_F'
    ],
    11: [
      'B = M⁻¹ A M            // Hai ma trận đồng dạng',
      'tr, det, rank, λᵢ      // 6 bất biến qua phép đồng dạng',
      'A = U Σ Vᵀ             // Phân tích giá trị kỳ dị (SVD)',
      'A vᵢ = σᵢ uᵢ           // σ₁ ≥ σ₂ ≥ … ≥ σᵣ > 0',
      'C(A), N(Aᵀ), C(Aᵀ), N(A) // 4 cơ sở trực chuẩn từ U và V'
    ],
    13: [
      'A = U Σ Vᵀ  (m × n)    // Chéo hóa tổng quát U⁻¹ A V = Σ',
      'A⁺ = V Σ⁺ Uᵀ           // Giả nghịch đảo Moore–Penrose',
      'A A⁺ A = A, A⁺ A A⁺ = A⁺ // Tiên đề (1) & (2)',
      '(A A⁺)ᵀ = A A⁺         // Tiên đề (3) & (4) đối xứng',
      'x⁺ = A⁺ b              // Nghiệm bình phương TT chuẩn min'
    ],
    default: [
      'A x = b                // Hệ phương trình tuyến tính',
      'RREF([A | b])          // Khử Gauss–Jordan tìm cột trụ',
      'rank(A) + dim N(A) = n // Định lý hạng – số chiều',
      'A v = λ v              // Bài toán giá trị riêng – vector riêng',
      'det(A − λ I) = 0       // Đa thức đặc trưng của ma trận'
    ]
  };

  const appContent = document.getElementById('app-content');
  const breadcrumbEl = document.getElementById('app-breadcrumb');
  const sidebarEl = document.getElementById('app-sidebar');
  const overlayEl = document.getElementById('sidebar-overlay');
  const menuBtn = document.getElementById('btn-menu-open');
  const searchInput = document.getElementById('global-search');
  const syncPill = document.getElementById('sync-status-pill');
  const sideRoleName = document.getElementById('side-role-name');
  const sideProgressMini = document.getElementById('side-progress-mini');

  let overviewFilter = 'all';

  /* =====================================================================
     HELPERS
     ===================================================================== */
  function normalizeVN(str) {
    return String(str || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd');
  }

  function parseRoute() {
    const raw = (window.location.hash || '#/home').slice(1); // remove '#'
    const [pathPart, queryPart] = raw.split('?');
    const params = new URLSearchParams(queryPart || '');
    const segments = pathPart.split('/').filter(Boolean);
    return { path: '/' + segments.join('/'), segments, params };
  }

  function statusLabel(st) {
    if (st === 'completed') return { text: 'Đã hoàn thành', cls: 'pill-emerald', dot: 'done' };
    if (st === 'in_progress') return { text: 'Đang học', cls: 'pill-amber', dot: 'in-progress' };
    return { text: 'Chưa học', cls: 'pill-muted', dot: '' };
  }

  function closeMobileSidebar() {
    if (sidebarEl.classList.contains('open')) {
      appContent.inert = false;
      document.querySelector('.al-topbar').inert = false;
      menuBtn.focus({preventScroll:true});
    }
    sidebarEl.classList.remove('open');
    overlayEl.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  function openMobileSidebar() {
    sidebarEl.classList.add('open');
    appContent.inert = true;
    document.querySelector('.al-topbar').inert = true;
    document.getElementById('btn-sidebar-close').focus();
    overlayEl.classList.add('show');
    menuBtn.setAttribute('aria-expanded', 'true');
  }

  function parseNumberCell(raw) {
    const t = String(raw).trim().replace(',', '.');
    if (!t) return { ok: false, reason: 'empty' };
    const n = Number(t);
    if (!Number.isFinite(n)) return { ok: false, reason: 'nan' };
    if (Math.abs(n) > 1e6) return { ok: false, reason: 'range' };
    return { ok: true, value: n };
  }

  function shuffleArray(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      const tmp = a[i];
      a[i] = a[j];
      a[j] = tmp;
    }
    return a;
  }

  /* =====================================================================
     SIDEBAR (ALGO LAB COLLAPSIBLE FOLDER TREE) & TOPBAR CHROME
     ===================================================================== */
  function renderSidebar() {
    const treeRoot = document.getElementById('sidebar-tree-root');
    const route = parseRoute();

    // Update top nav active tab
    const page = route.segments[0];
    const activeTab = page === 'lesson' ? 'roadmap' : ['roadmap','tools','practice'].includes(page) ? page : 'home';

    document.querySelectorAll('[data-top-tab]').forEach((a) => {
      a.classList.toggle('active', a.dataset.topTab === activeTab);
      if (a.dataset.topTab === activeTab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    const sum = Store.getSummary(LESSONS.length, CORE_IDS, QUIZZES.length);
    if (treeRoot) {
      // Ensure active lesson's chapter folder stays open
      if (route.segments[0] === 'lesson') {
        const ch = getChapterForLesson(Number(route.segments[1]));
        if (ch) openFolders.add(ch.id);
      } else if (route.segments[0] === 'tools' || route.segments[0] === 'practice') {
        openFolders.add('tools');
      }

      const doneCount = (arr) => arr.filter((l) => Store.getLessonStatus(l.id) === 'completed').length;

      const makeLessonRows = (arr) =>
        arr
          .map((les) => {
            const st = Store.getLessonStatus(les.id);
            const info = statusLabel(st);
            const isActive = route.path === '/lesson/' + les.id;
            return (
              '<li>' +
              '<a class="tree-item' + (isActive ? ' active' : '') + '" href="#/lesson/' + les.id + '">' +
              '<span class="tree-item-main">' +
              '<span class="status-dot ' + info.dot + '" aria-hidden="true"></span>' +
              '<span class="tree-item-text">' + MR.escapeHTML(les.code + '. ' + les.shortTitle) + '</span>' +
              '</span>' +
              (les.isCore ? '<span style="font-size:0.7rem; color:var(--coral); font-weight:800; flex-shrink:0;" title="Bài trọng tâm">★</span>' : '') +
              '</a>' +
              '</li>'
            );
          })
          .join('');

      const makeFolder = (id, title, stat, itemsHTML) => {
        const isOpen = openFolders.has(id);
        return (
          '<div class="tree-group' + (isOpen ? ' open' : '') + '" data-folder-id="' + id + '">' +
          '<button type="button" class="tree-folder-btn" aria-expanded="' + isOpen + '">' +
          '<span class="tree-folder-left">' +
          '<span class="tree-chev" aria-hidden="true">▸</span>' +
          '<svg class="tree-folder-icon" width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M10 4H4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-8l-2-2z"/></svg>' +
          '<span class="tree-folder-label">' + MR.escapeHTML(title) + '</span>' +
          '</span>' +
          '<span class="tree-folder-stat">' + MR.escapeHTML(stat) + '</span>' +
          '</button>' +
          '<div class="tree-fold"><div class="tree-fold-inner">' +
          '<ul class="tree-list">' + itemsHTML + '</ul>' +
          '</div></div>' +
          '</div>'
        );
      };

      const chaptersHTML = COURSE_CHAPTERS.map((ch) => {
        const items = ch.ids
          .map((id) => LESSONS.find((l) => l.id === id))
          .filter(Boolean);
        return makeFolder(
          ch.id,
          ch.title,
          doneCount(items) + '/' + items.length,
          makeLessonRows(items)
        );
      }).join('');

      const toolsHTML = [
        { route: '/tools/projection', label: 'Phép chiếu & Bình phương TT' },
        { route: '/tools/svd', label: 'SVD & Giả nghịch đảo A⁺' },
        { route: '/tools/symmetric', label: 'Đối xứng, Cholesky & Chuẩn' },
        { route: '/practice', label: 'Luyện tập (16 câu hỏi)' }
      ]
        .map((t) => {
          const isActive = route.path === t.route;
          return (
            '<li><a class="tree-item' + (isActive ? ' active' : '') + '" href="#' + t.route + '">' +
            '<span class="tree-item-main"><span class="tree-item-text">' + MR.escapeHTML(t.label) + '</span></span>' +
            '</a></li>'
          );
        })
        .join('');

      treeRoot.innerHTML =
        chaptersHTML +
        makeFolder("tools", "Phòng thí nghiệm & Bài tập", "4", toolsHTML);
      treeRoot.querySelectorAll('.tree-folder-btn').forEach((btn) => {
        btn.addEventListener('click', () => {
          const grp = btn.closest('.tree-group');
          const fid = grp.dataset.folderId;
          const nowOpen = grp.classList.toggle('open');
          btn.setAttribute('aria-expanded', String(nowOpen));
          if (nowOpen) openFolders.add(fid);
          else openFolders.delete(fid);
        });
      });
    }

    appContent.querySelectorAll('.tool-tab-link.active').forEach(link => link.setAttribute('aria-current','page'));
    if (sideRoleName) sideRoleName.textContent = sum.roleLabel;
    if (sideProgressMini) sideProgressMini.textContent = sum.completed + ' / ' + sum.totalLessons;
    const progressBar = document.getElementById('side-progress-bar');
    if (progressBar) progressBar.style.width = sum.pct + '%';
    if (syncPill) {
      syncPill.textContent = 'Lưu trên trình duyệt';
    }
  }

  /* =====================================================================
     VIEW 1: OVERVIEW & PROGRESS DASHBOARD (#/home)
     ===================================================================== */
  function renderOverview() {
    const sum = Store.getSummary(LESSONS.length, CORE_IDS, QUIZZES.length);
    const lastLesson = LESSONS.find((l) => l.id === sum.lastLessonId) || LESSONS.find((l) => l.id === 9);

    const onHome = parseRoute().segments[0] !== "roadmap";
    breadcrumbEl.textContent = onHome ? "Trang chủ" : "Lộ trình học tập";

    const circumference = 2 * Math.PI * 28;
    const offset = circumference * (1 - sum.pct / 100);

    const filtered = LESSONS.filter((les) => {
      const st = Store.getLessonStatus(les.id);
      if (overviewFilter === 'core' && !les.isCore) return false;
      if (overviewFilter === 'completed' && st !== 'completed') return false;
      if (overviewFilter === 'in_progress' && st !== 'in_progress') return false;
      if (overviewFilter === 'not_started' && st !== 'not_started') return false;
      return true;
    });

    const lessonCardsHTML = filtered.length
      ? filtered
          .map((les, i) => {
            const ch = getChapterForLesson(les.id);
            const newChapter = !i || ch !== getChapterForLesson(filtered[i-1].id);
            const st = statusLabel(Store.getLessonStatus(les.id));
            const tool = les.relatedTools && les.relatedTools[0];
            return (
              (newChapter ? '<h2 class="roadmap-chapter">' + MR.escapeHTML(ch.title) + '</h2>' : '') +
              '<article class="card lesson-card-item' + (les.isCore ? ' core-border' : '') + '">' +
              '<div style="display:flex; justify-content:space-between; gap:0.5rem; align-items:center; flex-wrap:wrap;">' +
              '<div style="display:flex; gap:0.35rem; align-items:center;">' +
              '<span class="pill ' + (les.isCore ? 'pill-primary' : 'pill-cyan') + '">' + MR.escapeHTML(les.code) + '</span>' +
              (les.isCore ? '<span class="pill pill-violet">Trọng tâm</span>' : '') +
              '</div>' +
              '<span class="pill ' + st.cls + '">' + st.text + '</span>' +
              '</div>' +
              '<h3 style="margin:0.15rem 0 0;">' + MR.escapeHTML(les.title) + '</h3>' +
              '<div style="display:flex; flex-wrap:wrap; gap:0.45rem; margin-top:auto; padding-top:0.35rem;">' +
              '<a class="btn btn-primary btn-sm" href="#/lesson/' + les.id + '">Mở bài học</a>' +
              (tool ? '<a class="btn btn-secondary btn-sm" href="' + tool.route + '">Mở công cụ</a>' : '') +
              '</div>' +
              '</article>'
            );
          })
          .join('')
      : '<div class="empty-state" style="grid-column:1/-1;">' +
        '<strong>Không tìm thấy bài học phù hợp</strong>' +
        '<p style="margin:0.4rem 0 0.85rem;">Thử xóa bộ lọc hoặc tìm từ khóa khác như “phép chiếu”, “SVD”, “Cholesky”, “giả nghịch đảo”.</p>' +
        '<button type="button" id="btn-clear-search" class="btn btn-secondary btn-sm">Xem tất cả 13 bài</button>' +
        '</div>';

    if (activeOverview3D) {
      activeOverview3D.destroy();
      activeOverview3D = null;
    }

    appContent.innerHTML =
      '<div class="al-page-wrap al-fresh">' +
      (onHome ?
      '<section class="continue-banner">' +
      '<div>' +
      '<span class="pill pill-primary" style="margin-bottom:0.45rem;">' +
      MR.escapeHTML(sum.roleLabel) +
      '</span>' +
      '<h1>Trang chủ</h1>' +
      '<p>' + MR.escapeHTML(lastLesson.code + " — " + lastLesson.title) + '</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:0.95rem;">' +
      '<a class="btn btn-primary" href="#/roadmap">Lộ trình học tập →</a>' +
      (sum.completed || sum.inProgress ? '<a class="btn btn-secondary" href="#/lesson/' + lastLesson.id + '">Học tiếp</a>' : "") +
      '</div>' +
      '</div>' +
      '<img class="continue-banner-art" src="assets/images/hero-3d-crystal.jpg" alt="Minh họa 3D Đại số tuyến tính">' +
      '</section>' +

      '<div class="stats-row">' +
      '<div class="card stat-card tilt-3d">' +
      '<div class="ring-wrap">' +
      '<svg width="68" height="68" viewBox="0 0 68 68" aria-label="Tiến độ ' + sum.pct + '%">' +
      '<circle cx="34" cy="34" r="28" fill="none" stroke="var(--border)" stroke-width="7"/>' +
      '<circle cx="34" cy="34" r="28" fill="none" stroke="var(--primary)" stroke-width="7" stroke-linecap="round" style="--ring-length:' + circumference.toFixed(1) + '" ' +
      'stroke-dasharray="' + circumference.toFixed(1) + '" stroke-dashoffset="' + offset.toFixed(1) + '" transform="rotate(-90 34 34)"/>' +
      '<text x="34" y="38" text-anchor="middle" font-size="14" font-weight="800" fill="var(--text)">' + sum.pct + '%</text>' +
      '</svg>' +
      '</div>' +
      '<div>' +
      '<h3>Tiến độ toàn khóa</h3>' +
      '<div class="stat-big">' + sum.completed + ' / ' + sum.totalLessons + ' bài</div>' +
      '<span style="font-size:0.82rem; color:var(--text-muted);">Đang học: ' + sum.inProgress + ' bài</span>' +
      '</div>' +
      '</div>' +

      '<div class="card stat-card tilt-3d">' +
      '<div>' +
      '<h3>Bài trọng tâm</h3>' +
      '<div class="stat-big">' + sum.coreCompleted + ' / ' + sum.coreTotal + ' bài</div>' +
      '</div>' +
      '</div>' +

      '<div class="card stat-card tilt-3d">' +
      '<div>' +
      '<h3>Luyện tập đã đạt</h3>' +
      '<div class="stat-big">' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu</div>' +
      '</div>' +
      '</div>' +
      '</div>' +

      '<section class="overview-3d-strip" aria-label="Mô hình 3D tương tác nhanh">' +
      '<div class="overview-3d-canvas-wrap">' +
      '<canvas id="ov-3d-canvas" role="img" aria-label="Mô hình 3D tương tác Đại số tuyến tính"></canvas>' +
      '</div>' +
      '<div class="overview-3d-info">' +
      '<h2>Mô hình 3D</h2>' +
      '<p id="ov-3d-caption">Phép chiếu vuông góc vector b lên mặt phẳng C(A) với sai số e ⊥ C(A).</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;">' +
      '<button type="button" class="btn btn-primary btn-sm" data-ov-3d="projection3d">Phép chiếu ℝ³</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="svd3d">Elipxoit SVD</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="quadratic3d">Mặt toàn phương</button>' +
      '</div>' +
      '</div>' +
      '</section>' :
      '<h1 class="roadmap-title">Lộ trình học tập</h1>' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:1rem;">' +
      '<h2 style="margin:0; font-size:1.25rem;">Danh sách bài giảng (' + filtered.length + '/' + LESSONS.length + ')</h2>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;" role="group" aria-label="Lọc theo trạng thái học">' +
      [
        { k: 'all', label: 'Tất cả' },
        { k: 'core', label: 'Trọng tâm' },
        { k: 'not_started', label: 'Chưa học' },
        { k: 'in_progress', label: 'Đang học' },
        { k: 'completed', label: 'Hoàn thành' }
      ]
        .map(
          (f) =>
            '<button type="button" class="btn btn-sm ' +
            (overviewFilter === f.k ? 'btn-primary' : 'btn-secondary') +
            '" data-ov-filter="' + f.k + '">' + f.label + '</button>'
        )
        .join('') +
      '</div>' +
      '</div>' +

      '<div class="lesson-list-grid">' + lessonCardsHTML + '</div>') +
      '</div>';

    const ov3dCanvas = document.getElementById('ov-3d-canvas');
    if (ov3dCanvas && M3D) {
      activeOverview3D = M3D.mount(ov3dCanvas, {
        scene: 'projection3d',
        autoRotate: true,
        interactive: true
      });
      const ov3dCaption = document.getElementById('ov-3d-caption');
      const captions = {
        projection3d: 'Phép chiếu vuông góc vector b lên mặt phẳng C(A) với sai số e ⊥ C(A).',
        svd3d: 'Biến dạng hình cầu đơn vị S² thành elipxoit 3D theo ba trục kỳ dị σ₁u₁, σ₂u₂, σ₃u₃.',
        quadratic3d: 'Mặt bậc hai dạng toàn phương z = xᵀAx với cực tiểu duy nhất tại gốc tọa độ.'
      };
      appContent.querySelectorAll('[data-ov-3d]').forEach((btn) => {
        btn.setAttribute('aria-pressed', btn.classList.contains('btn-primary'));
        btn.addEventListener('click', () => {
          const sc = btn.dataset.ov3d;
          activeOverview3D.setScene(sc, sc === 'quadratic3d' ? 'spd' : 'default');
          if (ov3dCaption) ov3dCaption.textContent = captions[sc] || '';
          appContent.querySelectorAll('[data-ov-3d]').forEach((b) => {
            b.setAttribute('aria-pressed', b === btn);
            b.className = 'btn btn-sm ' + (b === btn ? 'btn-primary' : 'btn-secondary');
          });
        });
      });
    }
    FX.initTilt(appContent);
    FX.initReveal(appContent);

    appContent.querySelectorAll('[data-ov-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.classList.contains('btn-primary'));
      btn.addEventListener('click', () => {
        overviewFilter = btn.dataset.ovFilter;
        renderOverview();
        appContent.querySelector("[data-ov-filter].btn-primary")?.focus({preventScroll:true});
      });
    });

    const clearBtn = document.getElementById('btn-clear-search');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        overviewFilter = 'all';
        searchInput.value = '';
        renderOverview();
      });
    }

  }

  // Lesson reader
  function buildLessonSteps(lesson, examplesHTML, cautionsHTML, quickCheckHTML) {
    const steps = [];
    steps.push({
      id: 'sec-objectives',
      title: 'Mục tiêu học tập',
      codeLine: 0,
      html:
        '<ul class="step-list">' +
        lesson.objectives.map((o) => '<li>' + MR.escapeHTML(o) + '</li>').join('') +
        '</ul>'
    });

    lesson.sections.forEach((sec, i) => {
      steps.push({
        id: sec.id,
        title: sec.title,
        codeLine: Math.min(3, i + 1),
        html: sec.html
      });
    });

    steps.push({
      id: 'sec-examples',
      title: 'Ví dụ từng bước',
      codeLine: 4,
      html: examplesHTML
    });

    if (cautionsHTML) {
      steps.push({
        id: 'sec-cautions',
        title: 'Lưu ý khi đọc tài liệu',
        codeLine: 4,
        html:
          '<div class="slide-note-callout">' +
          lesson.cautions
            .map(
              (c) =>
                '<div class="callout callout-warn">' +
                '<div class="callout-title">⚠ ' + MR.escapeHTML(c.title) + '</div>' +
                '<div>' + MR.escapeHTML(c.body) + '</div>' +
                '</div>'
            )
            .join('') +
          '</div>'
      });
    }

    steps.push({
      id: 'sec-mistakes',
      title: 'Lỗi thường gặp cần tránh',
      codeLine: 3,
      html:
        '<ul class="step-list">' +
        lesson.mistakes.map((m) => '<li>' + MR.escapeHTML(m) + '</li>').join('') +
        '</ul>'
    });

    if (lesson.quickCheck) {
      steps.push({
        id: 'sec-quickcheck',
        title: 'Tự kiểm tra nhanh cuối bài',
        codeLine: 2,
        html: quickCheckHTML,
        isQuickCheck: true
      });
    }

    return steps;
  }

  function renderLessonDetail(lessonId, initialStep) {
    quickCheckToast?.remove();
    const lesson = LESSONS.find((l) => l.id === Number(lessonId));
    if (!lesson) {
      appContent.innerHTML =
        '<div class="empty-state"><h2>Không tìm thấy bài học</h2><p>Bài học bạn chọn không tồn tại trong bộ tài liệu.</p><a class="btn btn-primary" href="#/home">Về trang chủ</a></div>';
      return;
    }

    if (activeLesson3D) {
      activeLesson3D.destroy();
      activeLesson3D = null;
    }

    Store.touchLesson(lesson.id);
    renderSidebar();

    const state = Store.getState();
    const curStatus = Store.getLessonStatus(lesson.id);
    const stInfo = statusLabel(curStatus);
    const idx = LESSONS.findIndex((l) => l.id === lesson.id);
    const prevLes = idx > 0 ? LESSONS[idx - 1] : null;
    const nextLes = idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null;

    breadcrumbEl.innerHTML =
      'MathHelp / Bài học / <strong>' + MR.escapeHTML(lesson.code + ': ' + lesson.shortTitle) + '</strong>';

    const cautionsHTML =
      state.settings.showSlideNotes && lesson.cautions && lesson.cautions.length
        ? '<section id="sec-cautions" class="lesson-section slide-note-callout">' +
          '<h2>Lưu ý khi đọc tài liệu</h2>' +
          lesson.cautions
            .map(
              (c) =>
                '<div class="callout callout-warn">' +
                '<div class="callout-title">⚠ ' + MR.escapeHTML(c.title) + '</div>' +
                '<div>' + MR.escapeHTML(c.body) + '</div>' +
                '</div>'
            )
            .join('') +
          '</section>'
        : '';

    const instructorBanner =
      state.role === 'instructor' && cautionsHTML
        ? '<div class="callout callout-warn" style="margin:0 0 8px;">' +
          '<div class="callout-title">Chế độ Giảng viên: ' + lesson.cautions.length + ' lưu ý đối chiếu tài liệu</div>' +
          'Xem mục “Lưu ý khi đọc tài liệu”.' +
          '</div>'
        : '';

    const examplesHTML = lesson.examples
      .map((ex) => {
        const linkHref = ex.toolLink
          ? ex.toolLink.route + (ex.toolLink.preset ? '?preset=' + encodeURIComponent(ex.toolLink.preset) : '')
          : '';
        return (
          '<div class="example-card">' +
          '<div class="example-head">' +
          '<h3 style="margin:0; font-size:0.98rem;">' + MR.escapeHTML(ex.title) + '</h3>' +
          (ex.toolLink
            ? '<a class="btn btn-primary btn-sm" href="' + linkHref + '">' + MR.escapeHTML(ex.toolLink.label) + '</a>'
            : '') +
          '</div>' +
          '<div class="math-scroll" style="font-weight:600; margin-bottom:0.4rem;">' + ex.statementHTML + '</div>' +
          '<ol class="step-list">' +
          ex.stepsHTML.map((st) => '<li class="math-scroll">' + st + '</li>').join('') +
          '</ol>' +
          '</div>'
        );
      })
      .join('');

    const qc = lesson.quickCheck;
    const quickCheckInnerHTML = qc
      ? '<div class="mini-check-box">' +
        '<p style="font-weight:650; margin-bottom:0.75rem;">' + qc.questionHTML + '</p>' +
        '<div class="quiz-options" role="radiogroup" aria-label="Phương án tự kiểm tra">' +
        qc.options
          .map(
            (opt) =>
              '<label class="quiz-opt">' +
              '<input type="radio" name="lesson-qc" value="' + opt.id + '">' +
              '<span>' + MR.escapeHTML(opt.text) + '</span>' +
              '</label>'
          )
          .join('') +
        '</div>' +
        '<div class="quiz-actions-row">' +
        '<button type="button" id="btn-qc-check" class="btn btn-primary btn-sm">Kiểm tra</button>' +
        '<button type="button" id="btn-qc-hint" class="btn btn-secondary btn-sm">Xem gợi ý</button>' +
        '</div>' +
        '<div id="qc-hint-box" class="hint-box" hidden><strong>Gợi ý:</strong> ' + MR.escapeHTML(qc.hint) + '</div>' +
        '<div id="qc-feedback" role="status" aria-live="polite" style="margin-top:0.75rem;"></div>' +
        '</div>'
      : '';

    const steps = buildLessonSteps(lesson, examplesHTML, cautionsHTML, quickCheckInnerHTML);
    if (activeLessonRef !== lesson.id) {
      activeLessonRef = lesson.id;
      activeStepIndex = typeof initialStep === 'number' ? Math.max(0, Math.min(steps.length - 1, initialStep)) : 0;
    } else if (typeof initialStep === 'number') {
      activeStepIndex = Math.max(0, Math.min(steps.length - 1, initialStep));
    } else {
      activeStepIndex = Math.max(0, Math.min(steps.length - 1, activeStepIndex));
    }

    const codeLines = FORMULA_SNIPPETS[lesson.id] || FORMULA_SNIPPETS.default;
    const chapter = getChapterForLesson(lesson.id);

    const fullArticleHTML =
      '<div class="al-full-article">' +
      '<section id="sec-objectives" class="lesson-section">' +
      '<h2>Mục tiêu học tập</h2>' +
      '<ul class="step-list">' + lesson.objectives.map((o) => '<li>' + MR.escapeHTML(o) + '</li>').join('') + '</ul>' +
      '</section>' +
      lesson.sections
        .map(
          (sec) =>
            '<section id="' + sec.id + '" class="lesson-section">' +
            '<h2>' + MR.escapeHTML(sec.title) + '</h2>' +
            sec.html +
            '</section>'
        )
        .join('') +
      '<section id="sec-examples" class="lesson-section"><h2>Ví dụ từng bước</h2>' + examplesHTML + '</section>' +
      cautionsHTML +
      '<section id="sec-mistakes" class="lesson-section"><h2>Lỗi thường gặp cần tránh</h2><ul class="step-list">' +
      lesson.mistakes.map((m) => '<li>' + MR.escapeHTML(m) + '</li>').join('') +
      '</ul></section>' +
      (qc ? '<section id="sec-quickcheck" class="lesson-section"><h2>Tự kiểm tra nhanh cuối bài</h2>' + quickCheckInnerHTML + '</section>' : '') +
      '<nav class="lesson-pager" aria-label="Chuyển bài trước và bài tiếp theo">' +
      (prevLes ? '<a class="btn btn-secondary" href="#/lesson/' + prevLes.id + '">← ' + MR.escapeHTML(prevLes.code + ': ' + prevLes.shortTitle) + '</a>' : '<span></span>') +
      (nextLes ? '<a class="btn btn-primary" href="#/lesson/' + nextLes.id + '">' + MR.escapeHTML(nextLes.code + ': ' + nextLes.shortTitle) + ' →</a>' : '<a class="btn btn-primary" href="#/practice">Chuyển sang Luyện tập →</a>') +
      '</nav>' +
      '</div>';

    const toolButtonsHTML = (lesson.relatedTools || [])
      .map((t) => '<a class="btn btn-secondary btn-sm" href="' + t.route + '">' + MR.escapeHTML(t.label) + '</a>')
      .join('');

    appContent.innerHTML =
      '<div class="al-lesson-workspace al-fresh">' +
      /* ---------- CENTER COLUMN (Lesson Title + Isometric Visual Stage + Stepper OR Full Reader) ---------- */
      '<section class="al-lesson-center">' +
      '<div class="al-lesson-head">' +
      '<div style="min-width:0; flex:1;">' +
      '<div class="lesson-location">' + chapter.label + ' · ' + lesson.code + '</div>' +
      '<h1>' + MR.escapeHTML(lesson.title) + '</h1>' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">' +
      '<div class="al-mode-switch" role="group" aria-label="Chế độ xem bài học">' +
      '<button type="button" class="al-mode-btn' + (lessonReadMode === 'steps' ? ' active' : '') + '" data-read-mode="steps">Từng bước</button>' +
      '<button type="button" class="al-mode-btn' + (lessonReadMode === 'full' ? ' active' : '') + '" data-read-mode="full">Đọc toàn bài</button>' +
      '</div>' +
      '<span class="pill ' + stInfo.cls + '" id="lesson-status-badge">' + stInfo.text + '</span>' +
      '</div>' +
      '</div>' +
      '</div>' +

      instructorBanner +

      (lessonReadMode === 'steps'
        ? '<div id="lesson-lab"></div>' +
          '<div class="al-stepper" aria-label="Thanh chuyển bước trong bài học">' +
          '<div class="al-stepper-head">' +
          '<span class="al-stepper-eyebrow">Mục lục</span>' +
          '<span id="al-step-counter" class="al-stepper-count">Phần ' + (activeStepIndex + 1) + ' / ' + steps.length + '</span>' +
          '</div>' +
          '<div class="al-stepper-row">' +
          '<button type="button" id="al-prev-arrow" class="al-step-arrow" aria-label="Phần trước">‹</button>' +
          '<div id="al-step-track" class="al-step-track" role="group" aria-label="Chọn phần bài học"></div>' +
          '<button type="button" id="al-next-arrow" class="al-step-arrow" aria-label="Phần tiếp theo">›</button>' +
          '</div>' +
          '</div>'
        : fullArticleHTML) +
      '</section>' +

      /* ---------- RIGHT RAIL (Step Explanation Card + Dark Formula Block + Live Facts Card) ---------- */
      '<aside class="al-rail" aria-label="Nội dung, công thức và tiến độ">' +
      (lessonReadMode === 'steps'
        ? '<article id="al-step-card" class="al-step-card"></article>'
        : '<article class="al-step-card">' +
              '<h2 class="al-step-title">Mục lục ' + MR.escapeHTML(lesson.code) + '</h2>' +
          '<div style="display:grid; gap:4px;">' +
          steps.map((st, i) => '<button type="button" class="tree-item" data-scroll-to="' + st.id + '"><span class="tabular">' + (i + 1) + '. ' + MR.escapeHTML(st.title) + '</span></button>').join('') +
          '</div>' +
          '</article>') +

      '<section class="al-code-card" aria-label="Công thức và thuật toán cốt lõi">' +
      '<div class="al-code-head">' +
      '<span class="al-code-head-left">' +
      '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="var(--coral)" stroke-width="2.2" aria-hidden="true"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>' +
      '<span>Công thức cốt lõi</span>' +
      '</span>' +
      '<span class="pill pill-muted">' + MR.escapeHTML(lesson.code) + '</span>' +
      '</div>' +
      '<div id="al-code-body" class="al-code-body has-focus">' +
      codeLines
        .map(
          (line, li) =>
            '<div class="al-code-line" data-code-ln="' + li + '">' +
            '<span class="al-code-ln">' + (li + 1) + '</span>' +
            '<span>' + MR.escapeHTML(line) + '</span>' +
            '</div>'
        )
        .join('') +
      '</div>' +
      '</section>' +

      '<section class="al-facts-card" aria-label="Thông số và tiến độ bài học">' +
      '<h3 class="progress-label">Tiến độ bài học</h3>' +
      '<div class="al-status-pills">' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'not_started' ? 'btn-primary' : 'btn-secondary') + '" data-set-status="not_started">Chưa học</button>' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'in_progress' ? 'btn-primary' : 'btn-secondary') + '" data-set-status="in_progress">Đang học</button>' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'completed' ? 'btn-success' : 'btn-secondary') + '" data-set-status="completed">✓ Hoàn thành</button>' +
      '</div>' +
      '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; padding-top:10px; border-top:1px solid var(--border-soft);">' +
      toolButtonsHTML +
      '<a class="btn btn-secondary btn-sm" href="' + (lesson.isCore ? '#/practice?lesson=' + lesson.id : '#/practice') + '">' + (lesson.isCore ? 'Bài tập ' + MR.escapeHTML(lesson.code) : 'Tất cả bài luyện tập') + '</a>' +
      '</div>' +
      '</section>' +
      '</aside>' +
      '</div>';

    // Bind Quick Check interactive widget (works in both Steps and Full modes)
    function bindQuickCheck() {
      if (!qc) return;
      const btnHint = document.getElementById('btn-qc-hint');
      const hintBox = document.getElementById('qc-hint-box');
      const btnCheck = document.getElementById('btn-qc-check');
      const fbBox = document.getElementById('qc-feedback');
      if (!btnCheck || !btnHint) return;

      btnHint.addEventListener('click', () => {
        hintBox.hidden = !hintBox.hidden;
        btnHint.textContent = hintBox.hidden ? 'Xem gợi ý' : 'Ẩn gợi ý';
      });

      btnCheck.addEventListener('click', () => {
        quickCheckToast?.remove();
        const picked = appContent.querySelector('input[name="lesson-qc"]:checked');
        if (!picked) {
          fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">Hãy chọn một phương án trước khi kiểm tra.</div>';
          return;
        }
        const opt = qc.options.find((o) => o.id === picked.value);
        if (opt && opt.correct) {
          fbBox.innerHTML =
            '<div class="callout callout-ok" style="margin:0;"><strong>Chính xác!</strong> ' + MR.escapeHTML(qc.explanation) + '</div>';
          if (FX) {
            FX.burst();
            quickCheckToast = FX.toast('Chính xác!', 'success');
          }
        } else {
          fbBox.innerHTML =
            '<div class="callout callout-err" style="margin:0;"><strong>Chưa đúng.</strong> ' + MR.escapeHTML(qc.explanation) + '</div>';
        }
      });
    }

    appContent.querySelectorAll('[data-set-status]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.setStatus === curStatus);
    });
    // Bind Mode Toggle (Steps vs Full)
    appContent.querySelectorAll('[data-read-mode]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.dataset.readMode === lessonReadMode);
      btn.addEventListener('click', () => {
        lessonReadMode = btn.dataset.readMode;
        renderLessonDetail(lesson.id, activeStepIndex);
        appContent.querySelector('.al-mode-btn.active').focus({preventScroll:true});
      });
    });

    // Bind Status Buttons
    appContent.querySelectorAll('[data-set-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        Store.setLessonStatus(lesson.id, btn.dataset.setStatus);
        if (btn.dataset.setStatus === 'completed' && FX) {
          FX.burst();
          FX.toast('Chúc mừng! Bạn đã hoàn thành ' + lesson.code + '.', 'success');
        }
        renderLessonDetail(lesson.id, activeStepIndex);
      });
    });

    FX.initReveal(appContent);
    if (lessonReadMode === 'full') {
      appContent.querySelectorAll('[data-scroll-to]').forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.getElementById(a.dataset.scrollTo);
          if (target) { target.tabIndex = -1; target.focus({preventScroll:true}); target.scrollIntoView(); }
        });
      });
      bindQuickCheck();
      return;
    }

    activeLesson3D = window.MathLab.mount(document.getElementById("lesson-lab"), lesson.id);

    // Render Active Step in Right Rail & Horizontal Stepper (Algo Lab 4-way sync)
    function syncActiveStep(direction) {
      const st = steps[activeStepIndex];
      const nextSt = activeStepIndex < steps.length - 1 ? steps[activeStepIndex + 1] : null;
      const stepCard = document.getElementById('al-step-card');
      const stepTrack = document.getElementById('al-step-track');
      const stepCounter = document.getElementById('al-step-counter');
      const prevArrow = document.getElementById('al-prev-arrow');
      const nextArrow = document.getElementById('al-next-arrow');

      if (stepCounter) {
        stepCounter.textContent = 'Phần ' + (activeStepIndex + 1) + ' / ' + steps.length;
        stepCounter.classList.remove('tick-up');
        void stepCounter.offsetWidth;
        stepCounter.classList.add('tick-up');
      }
      if (prevArrow) prevArrow.disabled = activeStepIndex === 0;
      if (nextArrow) nextArrow.disabled = activeStepIndex === steps.length - 1;

      // Update Stepper Track Circles
      if (stepTrack) {
        stepTrack.innerHTML = steps
          .map((item, i) => {
            const cls = i === activeStepIndex ? 'active' : i < activeStepIndex ? 'done' : '';
            const conn = i < steps.length - 1
              ? '<span class="al-step-connector' + (i < activeStepIndex ? ' done' : '') + '" aria-hidden="true"></span>'
              : '';
            return (
              '<span class="al-step-node">' +
              '<button type="button" class="al-step-circle ' + cls + '" data-jump-step="' + i + '" title="' + MR.escapeHTML(item.title) + '" aria-current="' + (i === activeStepIndex ? 'step' : 'false') + '">' +
              (i + 1) +
              '</button>' +
              conn +
              '</span>'
            );
          })
          .join('');

        stepTrack.querySelectorAll('[data-jump-step]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const targetIdx = Number(btn.dataset.jumpStep);
            const dir = targetIdx >= activeStepIndex ? 'next' : 'prev';
            activeStepIndex = targetIdx;
            syncActiveStep(dir);
          });
        });

        const activeBtn = stepTrack.querySelector('.al-step-circle.active');
        if (activeBtn) stepTrack.scrollLeft += activeBtn.getBoundingClientRect().left - stepTrack.getBoundingClientRect().left + (activeBtn.offsetWidth - stepTrack.clientWidth) / 2;
      }

      // Highlight matching line in dark formula card
      document.querySelectorAll('#al-code-body .al-code-line').forEach((lnEl) => {
        lnEl.classList.toggle('is-focus', Number(lnEl.dataset.codeLn) === st.codeLine);
      });

      // Render Right Rail Step Explanation Card (100% verbatim section HTML!)
      if (stepCard) {
        const nextLabel = nextSt
          ? 'Phần tiếp theo'
          : nextLes
          ? 'Bài tiếp: ' + nextLes.code
          : 'Sang Luyện tập';

        stepCard.classList.remove('step-anim-next', 'step-anim-prev');
        void stepCard.offsetWidth;
        if (direction === 'next') stepCard.classList.add('step-anim-next');
        else if (direction === 'prev') stepCard.classList.add('step-anim-prev');

        stepCard.innerHTML =
          '<h2 class="al-step-title">' + MR.escapeHTML(st.title) + '</h2>' +
          '<div class="al-step-body">' + st.html + '</div>' +
          '<div class="al-step-nav">' +
          '<button type="button" id="al-btn-back" class="btn btn-secondary btn-sm"' + (activeStepIndex === 0 ? ' disabled' : '') + '>← Trước</button>' +
          '<button type="button" id="al-btn-next" class="btn btn-primary btn-sm" title="' + MR.escapeHTML(nextLabel) + '"><span class="al-btn-ellipsis">' + MR.escapeHTML(nextLabel) + '</span><span aria-hidden="true">→</span></button>' +
          '</div>';

        document.getElementById('al-btn-back')?.addEventListener('click', () => {
          if (activeStepIndex > 0) {
            activeStepIndex--;
            syncActiveStep('prev');
          }
        });

        document.getElementById('al-btn-next')?.addEventListener('click', () => {
          if (activeStepIndex < steps.length - 1) {
            activeStepIndex++;
            syncActiveStep('next');
          } else {
            Store.setLessonStatus(lesson.id, 'completed');
            if (FX) {
              FX.burst();
              FX.toast('Hoàn thành ' + lesson.code + '!', 'success');
            }
            window.location.hash = nextLes ? '#/lesson/' + nextLes.id : '#/practice';
          }
        });

        if (st.isQuickCheck) bindQuickCheck();
        if (direction) {
          const heading = stepCard.querySelector('h2');
          heading.tabIndex = -1;
          heading.focus({preventScroll:true});
          if (innerWidth <= 980 || heading.getBoundingClientRect().top < 70) stepCard.scrollIntoView({block:'start'});
        }
      }
    }

    document.getElementById('al-prev-arrow')?.addEventListener('click', () => {
      if (activeStepIndex > 0) {
        activeStepIndex--;
        syncActiveStep('prev');
      }
    });
    document.getElementById('al-next-arrow')?.addEventListener('click', () => {
      if (activeStepIndex < steps.length - 1) {
        activeStepIndex++;
        syncActiveStep('next');
      }
    });

    syncActiveStep();
  }

  /* =====================================================================
     COMMON TOOL HEADER
     ===================================================================== */
  // Redraw the last computed plot without parsing edits or resetting form state.
  let activePlot = null;
  const plotResize = new ResizeObserver(() => activePlot?.());
  const lightPlot = {paper:'#fbfdff', rule:'#cbd5e1', axis:'#79889c', ink:'#0f172a', muted:'#334155', red:'#be123c', green:'#047857', blue:'#1d4ed8', cyan:'#0e7490', purple:'#6d28d9', amber:'#b45309'};
  const darkPlot = {paper:'#15171c', rule:'#535963', axis:'#949fae', ink:'#f8fafc', muted:'#d1d5df', red:'#ff879e', green:'#64dfba', blue:'#86b6ff', cyan:'#58d1eb', purple:'#bea0ff', amber:'#f9bc75'};
  function renderPlot(id, draw, ...data) {
    const canvas = document.getElementById(id);
    plotResize.disconnect();
    activePlot = () => draw(canvas, ...data);
    plotResize.observe(canvas);
    activePlot();
  }
  new MutationObserver(() => activePlot?.()).observe(document.documentElement, {attributes:true, attributeFilter:['data-theme']});

  function toolTabsHTML(activeTool) {
    return (
      '<div class="tool-tabs" role="navigation" aria-label="Chuyển đổi công cụ tương tác">' +
      '<a class="tool-tab-link' + (activeTool === 'projection' ? ' active' : '') + '" href="#/tools/projection">Phép chiếu</a>' +
      '<a class="tool-tab-link' + (activeTool === 'svd' ? ' active' : '') + '" href="#/tools/svd">SVD</a>' +
      '<a class="tool-tab-link' + (activeTool === 'symmetric' ? ' active' : '') + '" href="#/tools/symmetric">Đối xứng</a>' +
      '</div>'
    );
  }

  /* =====================================================================
     VIEW 3A: TOOL 1 — PROJECTION & LEAST SQUARES (#/tools/projection)
     ===================================================================== */
  function renderProjectionTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Phép chiếu &amp; Bình phương tối thiểu</strong>';

    let mode = presetParam === 'ch9_parabola' ? 'poly' : 'matrix';
    let rows = 3;
    let cols = 2;
    let matA = [[1, 0], [1, 1], [1, 2]];
    let vecB = [6, 0, 0];

    let polyDegree = 2;
    let polyPoints = [
      { t: 0, y: 12 },
      { t: 1, y: 8 },
      { t: 2, y: 16 },
      { t: 3, y: 16 }
    ];

    if (presetParam === 'ch9_ex2') {
      rows = 3;
      cols = 3;
      matA = [[1, 2, 1], [0, 1, 1], [-1, 0, 1]];
      vecB = [1, 11, -3];
    }

    function clearProjection() {
      activeLesson3D?.destroy();
      activeLesson3D = null;
      activePlot = null;
      plotResize.disconnect();
    }
    function paintShell() {
      clearProjection();
      appContent.innerHTML =
        toolTabsHTML('projection') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">' +
        '<div>' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Phép chiếu và bình phương tối thiểu</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Ma trận 2–4 hàng, 1–3 cột hoặc tập dữ liệu 3–8 điểm.</p>' +
        '</div>' +
        '<div style="display:flex; gap:0.45rem; flex-wrap:wrap;">' +
        '<button type="button" id="proj-mode-mat" class="btn btn-sm ' + (mode === 'matrix' ? 'btn-primary' : 'btn-secondary') + '">Chiếu vectơ</button>' +
        '<button type="button" id="proj-mode-poly" class="btn btn-sm ' + (mode === 'poly' ? 'btn-primary' : 'btn-secondary') + '">Khớp dữ liệu</button>' +
        '</div>' +
        '</div>' +
        '</div>' +
        '<div id="proj-workspace"></div>';

      document.getElementById('proj-mode-mat').addEventListener('click', () => {
        mode = 'matrix';
        paintShell();
      });
      document.getElementById('proj-mode-poly').addEventListener('click', () => {
        mode = 'poly';
        paintShell();
      });

      document.getElementById('proj-mode-mat').setAttribute('aria-pressed', mode === 'matrix');
      document.getElementById('proj-mode-poly').setAttribute('aria-pressed', mode === 'poly');
      if (mode === 'matrix') renderMatrixProjMode();
      else renderPolyFitMode();
    }

    function renderMatrixProjMode() {
      clearProjection();
      const ws = document.getElementById('proj-workspace');
      ws.innerHTML =
        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập ma trận A và vector b</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Hàng m: <select id="pm-rows" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3, 4].map((v) => '<option value="' + v + '"' + (v === rows ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '<label style="font-size:0.86rem; font-weight:700;">Cột n: <select id="pm-cols" class="select" style="padding:0.3rem 0.5rem;">' +
        [1, 2, 3].map((v) => '<option value="' + v + '"' + (v === cols ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.9rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="ex1">VD 1 Bài 9 (3×2)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="ex2">VD 2 Bài 9 (3×3 thiếu hạng)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="line2d">Chiếu 2D (2×1)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-pm-preset="zero">Ma trận 0</button>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:1rem; align-items:flex-start; margin-bottom:0.9rem;">' +
        '<div>' +
        '<div style="font-size:0.83rem; font-weight:700; margin-bottom:0.35rem; color:var(--text-secondary);">Ma trận A (' + rows + '×' + cols + ')</div>' +
        '<div id="pm-grid-a" class="matrix-input-grid" style="grid-template-columns:repeat(' + cols + ', 68px);"></div>' +
        '</div>' +
        '<div>' +
        '<div style="font-size:0.83rem; font-weight:700; margin-bottom:0.35rem; color:var(--primary);">Vector b (' + rows + '×1)</div>' +
        '<div id="pm-grid-b" class="matrix-input-grid" style="grid-template-columns:68px;"></div>' +
        '</div>' +
        '</div>' +

        '<div id="pm-error" role="alert"></div>' +
        '<button type="button" id="btn-run-proj" class="btn btn-primary" style="width:100%;">Tính hình chiếu</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Minh họa trực quan &amp; Các bước giải</h2>' +
        '<div id="projection-lab" hidden></div><div class="tool-canvas-box"><canvas id="proj-canvas" role="img" aria-label="Đồ thị minh họa vector b, hình chiếu p và sai số e"></canvas></div>' +
        '<div id="pm-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const gridA = document.getElementById('pm-grid-a');
      const gridB = document.getElementById('pm-grid-b');
      gridA.innerHTML = '';
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          const val = matA[i] && matA[i][j] !== undefined ? matA[i][j] : (i === j ? 1 : 0);
          gridA.innerHTML +=
            '<input class="mat-cell-input" type="text" inputmode="decimal" data-a-cell="' + i + ',' + j + '" aria-label="A hàng ' + (i + 1) + ' cột ' + (j + 1) + '" value="' + val + '">';
        }
      }
      gridB.innerHTML = '';
      for (let i = 0; i < rows; i++) {
        const val = vecB[i] !== undefined ? vecB[i] : 0;
        gridB.innerHTML +=
          '<input class="mat-cell-input" type="text" inputmode="decimal" data-b-cell="' + i + '" aria-label="b phần tử ' + (i + 1) + '" value="' + val + '">';
      }

      document.getElementById('pm-rows').addEventListener('change', (e) => {
        rows = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        vecB = Array.from({ length: rows }, (_, i) => (vecB[i] !== undefined ? vecB[i] : 1));
        renderMatrixProjMode();
      });

      document.getElementById('pm-cols').addEventListener('change', (e) => {
        cols = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        renderMatrixProjMode();
      });

      ws.querySelectorAll('[data-pm-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.pmPreset;
          if (k === 'ex1') {
            rows = 3; cols = 2; matA = [[1, 0], [1, 1], [1, 2]]; vecB = [6, 0, 0];
          } else if (k === 'ex2') {
            rows = 3; cols = 3; matA = [[1, 2, 1], [0, 1, 1], [-1, 0, 1]]; vecB = [1, 11, -3];
          } else if (k === 'line2d') {
            rows = 2; cols = 1; matA = [[2], [1]]; vecB = [1, 3];
          } else if (k === 'zero') {
            rows = 2; cols = 2; matA = [[0, 0], [0, 0]]; vecB = [3, 2];
          }
          renderMatrixProjMode();
        });
      });

      function computeAndDisplay() {
        clearProjection();
        const lab = document.getElementById("projection-lab");
        lab.hidden = true;
        const errBox = document.getElementById('pm-error');
        const outBox = document.getElementById('pm-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const A = ME.zeros(rows, cols);
        const b = Array(rows).fill(0);
        let hasError = false;

        ws.querySelectorAll('[data-a-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const [r, c] = inp.dataset.aCell.split(',').map(Number);
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) {
            inp.classList.add('is-invalid');
            hasError = true;
          } else {
            A[r][c] = parsed.value;
          }
        });

        ws.querySelectorAll('[data-b-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const r = Number(inp.dataset.bCell);
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) {
            inp.classList.add('is-invalid');
            hasError = true;
          } else {
            b[r] = parsed.value;
          }
        });

        if (hasError) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML =
            '<div class="callout callout-err" style="margin-bottom:0.75rem;">Một hoặc nhiều ô nhập trống, không phải số hoặc vượt quá phạm vi ±10⁶. Vui lòng kiểm tra các ô viền đỏ.</div>';
          return;
        }

        matA = A;
        vecB = b;
        let res;
        try {
          res = ME.analyzeProjection(A, b);
          if (![...res.p, ...res.e].every(Number.isFinite)) throw new Error();
        } catch {
          plot.hidden = true;
          outBox.replaceChildren();
          errBox.textContent = "Không tính được hình chiếu với độ chính xác hiện tại. Hãy kiểm tra độ lớn và tính độc lập của các cột.";
          return;
        }
        plot.hidden = rows < 4;
        lab.hidden = !plot.hidden;
        if (rows < 4) activeLesson3D = window.MathLab.mount(lab, 9, { A, b, res });
        else renderPlot("proj-canvas", drawProjectionCanvas, A, b, res);

        let html = '';
        if (res.caseType === 'zero') {
          html +=
            '<div class="callout callout-warn">' +
            '<div class="callout-title">Trường hợp suy biến đặc biệt: A = O (r(A) = 0)</div>' +
            'Không gian cột C(A) = {0}. Hình chiếu duy nhất là <strong>p = 0</strong> và vector sai số là <strong>e = b</strong>. Không thể áp dụng nghịch đảo (AᵀA)⁻¹.' +
            '</div>';
        } else if (res.caseType === 'full_column_rank') {
          html +=
            '<div class="callout callout-ok">' +
            '<div class="callout-title">TH1 — Đủ hạng cột: r(A) = ' + res.rank + ' = n (' + cols + ') ⇒ Tồn tại (AᵀA)⁻¹</div>' +
            'Phương trình chuẩn tắc AᵀAx̂ = Aᵀb có <strong>nghiệm bình phương tối thiểu duy nhất</strong>.' +
            '</div>' +
            '<div class="result-block"><h3>Bước 1: Lập hệ phương trình chuẩn tắc AᵀAx̂ = Aᵀb</h3>' +
            '<div class="math-scroll"><div class="math-eq">AᵀA = ' + MR.matrixHTML(res.AtA) + ' &nbsp;,&nbsp; Aᵀb = ' + MR.vecHTML(res.Atb) + '</div></div>' +
            '</div>' +
            '<div class="result-block"><h3>Bước 2: Giải tìm x̂, hình chiếu p = Ax̂ và sai số e = b − p</h3>' +
            '<div class="math-scroll"><div class="math-eq">x̂ = ' + MR.vecHTML(res.xHatUnique) + ' &nbsp;⇒&nbsp; p = ' + MR.vecHTML(res.p) + ' &nbsp;,&nbsp; e = ' + MR.vecHTML(res.e) + '</div></div>' +
            '</div>' +
            (res.P
              ? '<div class="result-block"><h3>Ma trận chiếu trực giao P = A(AᵀA)⁻¹Aᵀ</h3><div class="math-scroll"><div class="math-eq">P = ' + MR.matrixHTML(res.P) + '</div></div></div>'
              : '');
        } else {
          const pivLabels = res.pivotCols.map((c) => 'cột ' + (c + 1)).join(', ');
          html +=
            '<div class="callout callout-warn">' +
            '<div class="callout-title">TH2 — Ma trận thiếu hạng cột: r(A) = ' + res.rank + ' &lt; n = ' + cols + ' ⇒ KHÔNG tồn tại (AᵀA)⁻¹</div>' +
            'Không được áp dụng (AᵀA)⁻¹! Hệ chuẩn tắc AᵀAx = Aᵀb có <strong>vô số nghiệm bình phương tối thiểu</strong>, nhưng <strong>hình chiếu p vẫn duy nhất</strong>. Theo Bài 9, ta lọc các cột trụ (' + pivLabels + ') tạo ma trận D đủ hạng cột.' +
            '</div>' +
            '<div class="result-block"><h3>Bước 1: Ma trận cột trụ D và hệ chuẩn tắc thu gọn DᵀDx̂_D = Dᵀb</h3>' +
            '<div class="math-scroll"><div class="math-eq">D = ' + MR.matrixHTML(res.D) + ' &nbsp;,&nbsp; DᵀD = ' + MR.matrixHTML(res.DtD) + ' &nbsp;,&nbsp; Dᵀb = ' + MR.vecHTML(res.Dtb) + '</div></div>' +
            '</div>' +
            '<div class="result-block"><h3>Bước 2: Hình chiếu duy nhất p = Dx̂_D và hai nghiệm tiêu biểu trong ℝⁿ</h3>' +
            '<div class="math-scroll"><div class="math-eq">x̂<sub>D</sub> = ' + MR.vecHTML(res.xD) + ' &nbsp;⇒&nbsp; p = ' + MR.vecHTML(res.p) + ' &nbsp;,&nbsp; e = ' + MR.vecHTML(res.e) + '</div></div>' +
            '<div class="math-scroll" style="margin-top:0.5rem;"><div class="math-eq">Nghiệm riêng (biến tự do = 0): x̂<sub>0</sub> = ' + MR.vecHTML(res.xPivotParticular) + ' &nbsp;|&nbsp; Nghiệm chuẩn nhỏ nhất (Bài 13): x⁺ = A⁺b = ' + MR.vecHTML(res.xMinNorm) + '</div></div>' +
            '</div>' +
            (res.P
              ? '<div class="result-block"><h3>Ma trận chiếu trực giao P = D(DᵀD)⁻¹Dᵀ</h3><div class="math-scroll"><div class="math-eq">P = ' + MR.matrixHTML(res.P) + '</div></div></div>'
              : '');
        }

        html +=
          '<div class="kv-grid">' +
          '<div class="kv-item"><span>Độ dài sai số ||e||₂</span><strong>' + MR.fmt(res.errNorm, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Tổng bình phương sai số ||e||₂²</span><strong>' + MR.fmt(res.errSq, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Kiểm chứng trực giao ||Aᵀe||₂</span><strong>' + MR.fmt(res.orthResidual, 6) + ' (≈ 0)</strong></div>' +
          '<div class="kv-item"><span>Hạng r(A)</span><strong>' + res.rank + ' / ' + cols + ' cột</strong></div>' +
          '</div>';

        outBox.innerHTML = html;
      }

      // Invalidate the old figure as soon as its inputs no longer match.
      [gridA,gridB].forEach(grid => grid.addEventListener('input', () => {
        clearProjection();
        document.getElementById('projection-lab').hidden = true;
        document.getElementById('proj-canvas').parentElement.hidden = true;
        document.getElementById('pm-output').textContent = 'Chọn “Tính hình chiếu” để cập nhật kết quả.';
        document.getElementById('pm-error').replaceChildren();
      }));
      document.getElementById('btn-run-proj').addEventListener('click', computeAndDisplay);
      computeAndDisplay();
    }

    function drawProjectionCanvas(canvas, A, b, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      // Keep all four components visible for vectors in ℝ⁴.
      const m = b.length;
      const padL = 44;
      const padR = 18;
      const padT = 34;
      const padB = 34;
      const plotW = w - padL - padR;
      const plotH = h - padT - padB;
      const maxVal = Math.max(1, ...b.map(Math.abs), ...res.p.map(Math.abs), ...res.e.map(Math.abs)) * 1.15;
      const zeroY = padT + plotH / 2;

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(padL, zeroY);
      ctx.lineTo(w - padR, zeroY);
      ctx.stroke();

      const groupW = plotW / m;
      const barW = Math.min(24, groupW / 4.2);
      const series = [
        { arr: b, color: palette.blue, label: 'b' },
        { arr: res.p, color: palette.green, label: 'p' },
        { arr: res.e, color: palette.red, label: 'e' }
      ];

      for (let i = 0; i < m; i++) {
        const gx = padL + i * groupW + groupW / 2;
        series.forEach((s, si) => {
          const val = s.arr[i];
          const bh = (val / maxVal) * (plotH / 2 - 6);
          const bx = gx + (si - 1.5) * (barW + 3);
          ctx.fillStyle = s.color;
          if (bh >= 0) ctx.fillRect(bx, zeroY - bh, barW, bh);
          else ctx.fillRect(bx, zeroY, barW, -bh);
        });
        ctx.fillStyle = palette.muted;
        ctx.font = '700 12px "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.fillText((groupW < 86 ? 'i = ' : 'Thành phần ') + (i + 1), gx, h - 12);
      }

      // Legend
      ctx.textAlign = 'left';
      ctx.font = '700 11px "Segoe UI", sans-serif';
      let lx = padL;
      series.forEach((s) => {
        ctx.fillStyle = s.color;
        ctx.fillRect(lx, 10, 10, 10);
        ctx.fillStyle = palette.muted;
        ctx.fillText(s.label, lx + 14, 19);
        lx += 48;
      });
    }

    function renderPolyFitMode() {
      const ws = document.getElementById('proj-workspace');
      ws.innerHTML =
        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập điểm dữ liệu (tᵢ, yᵢ) &amp; Bậc đa thức</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Bậc đa thức: <select id="poly-deg" class="select" style="padding:0.32rem 0.55rem;">' +
        '<option value="1"' + (polyDegree === 1 ? ' selected' : '') + '>Bậc 1 · Đường thẳng</option>' +
        '<option value="2"' + (polyDegree === 2 ? ' selected' : '') + '>Bậc 2 · Parabol</option>' +
        '</select></label>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-poly-ex">Ví dụ Parabol Bài 9 (4 điểm)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-poly-line">Ví dụ Đường thẳng mẫu</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" id="btn-poly-add">+ Thêm điểm</button>' +
        '</div>' +

        '<table class="points-table">' +
        '<thead><tr><th>Điểm</th><th>tᵢ</th><th>yᵢ</th><th></th></tr></thead>' +
        '<tbody id="poly-rows"></tbody>' +
        '</table>' +

        '<div id="poly-error" role="alert"></div>' +
        '<button type="button" id="btn-run-poly" class="btn btn-primary" style="width:100%; margin-top:0.5rem;">Tìm đường khớp gần nhất</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Đồ thị khớp dữ liệu &amp; Hệ chuẩn tắc</h2>' +
        '<div class="tool-canvas-box"><canvas id="poly-canvas" role="img" aria-label="Đồ thị các điểm dữ liệu và đường cong bình phương tối thiểu"></canvas></div>' +
        '<div id="poly-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const tbody = document.getElementById('poly-rows');
      tbody.innerHTML = polyPoints
        .map(
          (pt, idx) =>
            '<tr>' +
            '<td>P' + (idx + 1) + '</td>' +
            '<td><input class="mat-cell-input" style="width:76px;" type="text" inputmode="decimal" data-pt-t="' + idx + '" aria-label="t' + (idx + 1) + '" value="' + pt.t + '"></td>' +
            '<td><input class="mat-cell-input" style="width:76px;" type="text" inputmode="decimal" data-pt-y="' + idx + '" aria-label="y' + (idx + 1) + '" value="' + pt.y + '"></td>' +
            '<td>' +
            (polyPoints.length > 3
              ? '<button type="button" class="btn btn-danger-outline btn-sm" data-pt-del="' + idx + '" aria-label="Xóa điểm ' + (idx + 1) + '">×</button>'
              : '') +
            '</td>' +
            '</tr>'
        )
        .join('');

      document.getElementById('poly-deg').addEventListener('change', (e) => {
        polyDegree = Number(e.target.value);
        computePoly();
      });

      document.getElementById('btn-poly-ex').addEventListener('click', () => {
        polyDegree = 2;
        polyPoints = [
          { t: 0, y: 12 },
          { t: 1, y: 8 },
          { t: 2, y: 16 },
          { t: 3, y: 16 }
        ];
        renderPolyFitMode();
      });

      document.getElementById('btn-poly-line').addEventListener('click', () => {
        polyDegree = 1;
        polyPoints = [
          { t: 0, y: 1 },
          { t: 1, y: 3 },
          { t: 2, y: 4 },
          { t: 3, y: 7 }
        ];
        renderPolyFitMode();
      });

      document.getElementById('btn-poly-add').addEventListener('click', () => {
        if (polyPoints.length >= 8) return;
        const lastT = polyPoints.length ? polyPoints[polyPoints.length - 1].t : 0;
        polyPoints.push({ t: lastT + 1, y: 10 });
        renderPolyFitMode();
      });

      tbody.querySelectorAll('[data-pt-del]').forEach((btn) => {
        btn.addEventListener('click', () => {
          polyPoints.splice(Number(btn.dataset.ptDel), 1);
          renderPolyFitMode();
        });
      });

      function computePoly() {
        const errBox = document.getElementById('poly-error');
        const outBox = document.getElementById('poly-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const pts = [];
        let bad = false;
        for (let i = 0; i < polyPoints.length; i++) {
          const inpT = tbody.querySelector('[data-pt-t="' + i + '"]');
          const inpY = tbody.querySelector('[data-pt-y="' + i + '"]');
          inpT.classList.remove('is-invalid');
          inpY.classList.remove('is-invalid');
          const pt = parseNumberCell(inpT.value);
          const py = parseNumberCell(inpY.value);
          if (!pt.ok) { inpT.classList.add('is-invalid'); bad = true; }
          if (!py.ok) { inpY.classList.add('is-invalid'); bad = true; }
          if (pt.ok && py.ok) pts.push({ t: pt.value, y: py.value });
        }

        if (bad) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML = '<div class="callout callout-err">Có ô tọa độ trống hoặc không phải là số hợp lệ.</div>';
          return;
        }

        polyPoints = pts;
        const res = ME.fitPolynomial(pts, polyDegree);
        if (!res.ok) {
          plot.hidden = true;
          errBox.innerHTML = '<div class="callout callout-warn">' + MR.escapeHTML(res.error) + '</div>';
          outBox.innerHTML = '';
          return;
        }

        renderPlot('poly-canvas', drawPolyCanvas, pts, res);

        const c = res.coeffs;
        const eqStr =
          polyDegree === 1
            ? 'y = ' + MR.fmt(c[0], 3) + (c[1] >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(c[1]), 3) + 't'
            : 'y = ' +
              MR.fmt(c[0], 3) +
              (c[1] >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(c[1]), 3) + 't' +
              (c[2] >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(c[2]), 3) + 't²';

        outBox.innerHTML =
          '<div class="callout callout-ok">' +
          '<div class="callout-title">Đường gần nhất theo bình phương tối thiểu</div>' +
          '<div class="math-eq" style="font-size:1.12rem; font-weight:700;">' + eqStr + '</div>' +
          '</div>' +
          '<div class="result-block"><h3>Ma trận thiết kế A &amp; Hệ chuẩn tắc AᵀAx = Aᵀb</h3>' +
          '<div class="math-scroll"><div class="math-eq">A = ' + MR.matrixHTML(res.A, { decimals: 2 }) + ' &nbsp;,&nbsp; AᵀA = ' + MR.matrixHTML(res.AtA, { decimals: 2 }) + ' &nbsp;,&nbsp; Aᵀb = ' + MR.vecHTML(res.Atb, { decimals: 2 }) + '</div></div>' +
          '</div>' +
          '<div class="kv-grid">' +
          '<div class="kv-item"><span>Tổng bình phương sai số ∑eᵢ²</span><strong>' + MR.fmt(res.sse, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Sai số trung bình căn (RMSE)</span><strong>' + MR.fmt(res.rmse, 4) + '</strong></div>' +
          '</div>';
      }

      document.getElementById('btn-run-poly').addEventListener('click', computePoly);
      computePoly();
    }

    function drawPolyCanvas(canvas, pts, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      const pad = 38;
      const ts = pts.map((p) => p.t);
      const ys = pts.map((p) => p.y).concat(res.fittedY);
      const minT = Math.min(...ts) - 0.6;
      const maxT = Math.max(...ts) + 0.6;
      const minY = Math.min(...ys, 0) - 1.5;
      const maxY = Math.max(...ys) + 1.5;

      const toX = (t) => pad + ((t - minT) / (maxT - minT || 1)) * (w - 2 * pad);
      const toY = (y) => h - pad - ((y - minY) / (maxY - minY || 1)) * (h - 2 * pad);

      // Grid box
      ctx.strokeStyle = palette.rule;
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad);

      // Fitted curve
      const evalF = (t) => res.coeffs.reduce((acc, ck, k) => acc + ck * Math.pow(t, k), 0);
      ctx.strokeStyle = palette.green;
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      for (let i = 0; i <= 100; i++) {
        const t = minT + (i / 100) * (maxT - minT);
        const y = evalF(t);
        const px = toX(t);
        const py = toY(y);
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();

      // Vertical residual segments + data points
      pts.forEach((pt, idx) => {
        const px = toX(pt.t);
        const py = toY(pt.y);
        const fy = toY(res.fittedY[idx]);

        ctx.save();
        ctx.setLineDash([4, 3]);
        ctx.strokeStyle = palette.red;
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, fy);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = palette.blue;
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = palette.ink;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('(' + MR.fmt(pt.t, 1) + ',' + MR.fmt(pt.y, 1) + ')', px + 7, py - 5);
      });

      ctx.fillStyle = palette.muted;
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.fillText('Điểm dữ liệu, đường khớp và sai số eᵢ', 12, 20, w - 24);
    }

    paintShell();
  }

  /* =====================================================================
     VIEW 3B: TOOL 2 — SVD & MOORE-PENROSE PSEUDOINVERSE (#/tools/svd)
     ===================================================================== */
  function renderSvdTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>SVD &amp; Giả nghịch đảo A⁺</strong>';

    let rows = 2;
    let cols = 3;
    let matA = [[14, 10, 19], [-2, 20, 8]];

    if (presetParam === 'ch11_ex2') {
      rows = 2; cols = 3; matA = [[4, 8, 8], [3, 6, 6]];
    } else if (presetParam === 'ch13_ex2') {
      rows = 2; cols = 2; matA = [[1, 2], [4, 8]];
    }

    function paint() {
      appContent.innerHTML =
        toolTabsHTML('svd') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Phân tích SVD và giả nghịch đảo A⁺</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Ma trận thực 2×2, 2×3, 3×2 hoặc 3×3.</p>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập ma trận A</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Hàng m: <select id="svd-m" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3].map((v) => '<option value="' + v + '"' + (v === rows ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '<label style="font-size:0.86rem; font-weight:700;">Cột n: <select id="svd-n" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3].map((v) => '<option value="' + v + '"' + (v === cols ? ' selected' : '') + '>' + v + '</option>').join('') +
        '</select></label>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ex1">Bài 11/13 — VD 1/3 (2×3)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ex2">Bài 11 — VD 2 (hạng 1)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ch13_2">Bài 13 — VD 2 (2×2 hạng 1)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-svdp="ch13_1">Bài 13 — VD 1 (khả nghịch)</button>' +
        '</div>' +

        '<div style="margin-bottom:0.9rem;">' +
        '<div id="svd-grid-a" class="matrix-input-grid" style="grid-template-columns:repeat(' + cols + ', 72px);"></div>' +
        '</div>' +

        '<div id="svd-error" role="alert"></div>' +
        '<button type="button" id="btn-run-svd" class="btn btn-primary" style="width:100%;">Phân tích SVD &amp; Tính A⁺</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Minh họa trực quan &amp; Kết quả SVD / A⁺</h2>' +
        '<div class="tool-canvas-box"><canvas id="svd-canvas" role="img" aria-label="Biểu đồ hình học hoặc phổ giá trị suy biến của ma trận A"></canvas></div>' +
        '<div id="svd-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const gridA = document.getElementById('svd-grid-a');
      gridA.innerHTML = '';
      for (let i = 0; i < rows; i++) {
        for (let j = 0; j < cols; j++) {
          const val = matA[i] && matA[i][j] !== undefined ? matA[i][j] : (i === j ? 1 : 0);
          gridA.innerHTML +=
            '<input class="mat-cell-input" style="width:72px;" type="text" inputmode="decimal" data-svd-cell="' + i + ',' + j + '" aria-label="A hàng ' + (i + 1) + ' cột ' + (j + 1) + '" value="' + val + '">';
        }
      }

      document.getElementById('svd-m').addEventListener('change', (e) => {
        rows = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        paint();
      });
      document.getElementById('svd-n').addEventListener('change', (e) => {
        cols = Number(e.target.value);
        matA = Array.from({ length: rows }, (_, i) =>
          Array.from({ length: cols }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 1 : 0))
        );
        paint();
      });

      appContent.querySelectorAll('[data-svdp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.svdp;
          if (k === 'ex1') { rows = 2; cols = 3; matA = [[14, 10, 19], [-2, 20, 8]]; }
          else if (k === 'ex2') { rows = 2; cols = 3; matA = [[4, 8, 8], [3, 6, 6]]; }
          else if (k === 'ch13_2') { rows = 2; cols = 2; matA = [[1, 2], [4, 8]]; }
          else if (k === 'ch13_1') { rows = 2; cols = 2; matA = [[1, 2], [3, 8]]; }
          paint();
        });
      });

      function computeSvd() {
        const errBox = document.getElementById('svd-error');
        const outBox = document.getElementById('svd-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const A = ME.zeros(rows, cols);
        let bad = false;
        appContent.querySelectorAll('[data-svd-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const [r, c] = inp.dataset.svdCell.split(',').map(Number);
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) { inp.classList.add('is-invalid'); bad = true; }
          else A[r][c] = parsed.value;
        });

        if (bad) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML = '<div class="callout callout-err" style="margin-bottom:0.75rem;">Có phần tử trống, không phải số hoặc vượt quá ±10⁶.</div>';
          return;
        }

        matA = A;
        const res = ME.svd(A);
        renderPlot('svd-canvas', drawSvdCanvas, A, res);

        const sigText = res.sigmas.map((s, i) => 'σ' + (i + 1) + ' = ' + MR.fmt(s, 4)).join(' , ');
        const fmtBasis = (vecs) =>
          vecs.length
            ? vecs.map((v) => '(' + v.map((x) => MR.fmt(x, 3)).join(', ') + ')ᵀ').join(' ; ')
            : '{0} (không gian tầm thường)';

        outBox.innerHTML =
          '<div class="kv-grid" style="margin-bottom:0.85rem;">' +
          '<div class="kv-item"><span>Giá trị suy biến σᵢ</span><strong>' + sigText + '</strong></div>' +
          '<div class="kv-item"><span>Hạng r(A)</span><strong>' + res.rank + '</strong></div>' +
          '<div class="kv-item"><span>Sai số tái tạo ||A − UΣVᵀ||_F</span><strong>' + res.reconErr.toExponential(2) + '</strong></div>' +
          '<div class="kv-item"><span>Sai số trực giao U, V</span><strong>' + Math.max(res.uOrthErr, res.vOrthErr).toExponential(2) + '</strong></div>' +
          '</div>' +

          '<div class="result-block"><h3>Phân tích A = U · Σ · Vᵀ (chéo hóa UᵀAV = Σ)</h3>' +
          '<div class="math-scroll"><div class="math-eq">U = ' + MR.matrixHTML(res.U) + ' &nbsp;,&nbsp; Σ = ' + MR.matrixHTML(res.Sigma) + ' &nbsp;,&nbsp; V = ' + MR.matrixHTML(res.V) + '</div></div>' +
          '</div>' +

          '<div class="result-block"><h3>Ma trận giả nghịch đảo Moore–Penrose A⁺ = VΣ⁺Uᵀ (cỡ ' + cols + '×' + rows + ')</h3>' +
          '<p style="font-size:0.86rem; color:var(--text-muted); margin:0 0 0.5rem;">' + MR.escapeHTML(res.specialCase) + '</p>' +
          '<div class="math-scroll"><div class="math-eq">Σ⁺ = ' + MR.matrixHTML(res.SigmaPlus) + ' &nbsp;⇒&nbsp; A⁺ = ' + MR.matrixHTML(res.APlus, { decimals: 4 }) + '</div></div>' +
          '<p style="font-size:0.82rem; color:var(--emerald); margin:0.5rem 0 0;">Kiểm chứng 4 tiên đề Moore–Penrose: ' +
          '||AA⁺A−A||=' + res.mpChecks.cond1.toExponential(1) + ', ' +
          '||A⁺AA⁺−A⁺||=' + res.mpChecks.cond2.toExponential(1) + ', ' +
          '||(AA⁺)ᵀ−AA⁺||=' + res.mpChecks.cond3.toExponential(1) + ', ' +
          '||(A⁺A)ᵀ−A⁺A||=' + res.mpChecks.cond4.toExponential(1) + '.</p>' +
          '</div>' +

          '<div class="result-block"><h3>Cơ sở trực chuẩn 4 không gian con (Slide 30, Bài 11)</h3>' +
          '<ul class="step-list" style="font-size:0.87rem;">' +
          '<li><strong>C(A)</strong> (r = ' + res.rank + ' cột đầu U): <span class="math-mono">' + fmtBasis(res.subspaces.colSpace) + '</span></li>' +
          '<li><strong>N(Aᵀ)</strong> (m − r = ' + (rows - res.rank) + ' cột cuối U): <span class="math-mono">' + fmtBasis(res.subspaces.leftNull) + '</span></li>' +
          '<li><strong>C(Aᵀ)</strong> (r = ' + res.rank + ' cột đầu V): <span class="math-mono">' + fmtBasis(res.subspaces.rowSpace) + '</span></li>' +
          '<li><strong>N(A)</strong> (n − r = ' + (cols - res.rank) + ' cột cuối V): <span class="math-mono">' + fmtBasis(res.subspaces.nullSpace) + '</span></li>' +
          '</ul>' +
          '</div>';
      }

      document.getElementById('btn-run-svd').addEventListener('click', computeSvd);
      computeSvd();
    }

    function drawSvdCanvas(canvas, A, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      if (res.m === 2 && res.n === 2) {
        // 2D Ellipse visualization
        const maxR = Math.max(1.8, res.sigmas[0] || 1) * 1.28;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) / (2 * maxR);
        const toX = (x) => cx + x * scale;
        const toY = (y) => cy - y * scale;

        ctx.strokeStyle = palette.rule;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        // Unit circle
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = palette.axis;
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Transformed ellipse
        ctx.fillStyle = 'rgba(29, 78, 216, 0.1)';
        ctx.strokeStyle = palette.blue;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        for (let i = 0; i <= 96; i++) {
          const t = (i / 96) * Math.PI * 2;
          const x = A[0][0] * Math.cos(t) + A[0][1] * Math.sin(t);
          const y = A[1][0] * Math.cos(t) + A[1][1] * Math.sin(t);
          if (i === 0) ctx.moveTo(toX(x), toY(y));
          else ctx.lineTo(toX(x), toY(y));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        const s1 = res.sigmas[0] || 0;
        const s2 = res.sigmas[1] || 0;
        if (s1 > 1e-5) drawVec2D(ctx, cx, cy, toX(res.U[0][0] * s1), toY(res.U[1][0] * s1), palette.green, 'σ₁u₁');
        if (s2 > 1e-5) drawVec2D(ctx, cx, cy, toX(res.U[0][1] * s2), toY(res.U[1][1] * s2), palette.red, 'σ₂u₂');

        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Ảnh đường tròn đơn vị qua ma trận A', 12, 18, w - 24);
      } else {
        // Singular value spectrum & energy bar chart
        const padL = 48;
        const padR = 24;
        const padT = 36;
        const padB = 36;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const sigs = res.sigmas;
        const maxS = Math.max(1, ...sigs) * 1.18;
        const totalEnergy = sigs.reduce((acc, s) => acc + s * s, 0) || 1;

        ctx.strokeStyle = palette.axis;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.stroke();

        const colors = [palette.blue, palette.cyan, palette.purple];
        const slot = plotW / sigs.length;
        const bw = Math.min(64, slot * 0.45);
        sigs.forEach((s, i) => {
          const bh = (s / maxS) * plotH;
          const x = padL + i * slot + (slot - bw) / 2;
          const y = h - padB - bh;
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(x, y, bw, bh);

          const pct = Math.round(((s * s) / totalEnergy) * 100);
          ctx.fillStyle = palette.ink;
          ctx.font = '700 12px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(slot < 135 ? pct + '%' : 'σ' + (i + 1) + ' = ' + MR.fmt(s, 2) + ' (' + pct + '%)', x + bw / 2, Math.max(padT + 10, y - 8), slot - 4);
          ctx.fillStyle = palette.muted;
          ctx.fillText((slot < 135 ? 'σ' : 'Trục suy biến ') + (i + 1), x + bw / 2, h - 14);
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Giá trị suy biến và tỷ lệ năng lượng', 12, 20, w - 24);
      }
    }

    paint();
  }

  /* =====================================================================
     VIEW 3C: TOOL 3 — SYMMETRIC, PD, CHOLESKY & NORMS (#/tools/symmetric)
     ===================================================================== */
  function renderSymmetricTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Đối xứng, Cholesky &amp; Chuẩn</strong>';

    let n = 2;
    let matA = [[1, 2], [2, 6]];

    if (presetParam === 'ch10_ex1') {
      n = 2; matA = [[1, 2], [4, 10]];
    } else if (presetParam === 'ch10_spd') {
      n = 2; matA = [[1, 2], [2, 6]];
    }

    function paint() {
      appContent.innerHTML =
        toolTabsHTML('symmetric') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Ma trận đối xứng và Cholesky</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Ma trận vuông 2×2 hoặc 3×3.</p>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập ma trận vuông A</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.6rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Cấp n: <select id="sym-n" class="select" style="padding:0.3rem 0.5rem;">' +
        [2, 3].map((v) => '<option value="' + v + '"' + (v === n ? ' selected' : '') + '>' + v + ' × ' + v + '</option>').join('') +
        '</select></label>' +
        '<button type="button" id="btn-symmetrize" class="btn btn-secondary btn-sm">Đối xứng hóa (A+Aᵀ)/2</button>' +
        '</div>' +

        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="spd2">Bài 10: [[1,2],[2,6]]</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="ex1">VD 1: [[1,2],[4,10]]</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="ex2">VD 2: [[1,2],[4,9]] (Bán XĐD)</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="indef">Không XĐ dấu [[2,3],[3,1]]</button>' +
        '<button type="button" class="btn btn-secondary btn-sm" data-symp="spd3">3×3 XĐD (Cholesky)</button>' +
        '</div>' +

        '<div style="margin-bottom:0.9rem;">' +
        '<div id="sym-grid-a" class="matrix-input-grid" style="grid-template-columns:repeat(' + n + ', 72px);"></div>' +
        '</div>' +

        '<div id="sym-error" role="alert"></div>' +
        '<button type="button" id="btn-run-sym" class="btn btn-primary" style="width:100%;">Phân tích ma trận</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Kết quả phân tích</h2>' +
        '<div class="tool-canvas-box"><canvas id="sym-canvas" role="img" aria-label="Đồ thị đường đồng mức dạng toàn phương hoặc biểu đồ chuẩn ma trận"></canvas></div>' +
        '<div id="sym-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const gridA = document.getElementById('sym-grid-a');
      gridA.innerHTML = '';
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const val = matA[i] && matA[i][j] !== undefined ? matA[i][j] : (i === j ? 2 : 0);
          gridA.innerHTML +=
            '<input class="mat-cell-input" style="width:72px;" type="text" inputmode="decimal" data-sym-cell="' + i + ',' + j + '" aria-label="A hàng ' + (i + 1) + ' cột ' + (j + 1) + '" value="' + val + '">';
        }
      }

      document.getElementById('sym-n').addEventListener('change', (e) => {
        n = Number(e.target.value);
        matA = Array.from({ length: n }, (_, i) =>
          Array.from({ length: n }, (_, j) => (matA[i] && matA[i][j] !== undefined ? matA[i][j] : i === j ? 3 : i + j === 1 ? 1 : 0))
        );
        paint();
      });

      appContent.querySelectorAll('[data-symp]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const k = btn.dataset.symp;
          if (k === 'spd2') { n = 2; matA = [[1, 2], [2, 6]]; }
          else if (k === 'ex1') { n = 2; matA = [[1, 2], [4, 10]]; }
          else if (k === 'ex2') { n = 2; matA = [[1, 2], [4, 9]]; }
          else if (k === 'indef') { n = 2; matA = [[2, 3], [3, 1]]; }
          else if (k === 'spd3') { n = 3; matA = [[4, 2, 2], [2, 5, 3], [2, 3, 6]]; }
          paint();
        });
      });

      document.getElementById('btn-symmetrize').addEventListener('click', () => {
        const A = ME.zeros(n, n);
        let ok = true;
        appContent.querySelectorAll('[data-sym-cell]').forEach((inp) => {
          const [r, c] = inp.dataset.symCell.split(',').map(Number);
          const p = parseNumberCell(inp.value);
          if (!p.ok) ok = false;
          else A[r][c] = p.value;
        });
        if (!ok) return;
        matA = Array.from({ length: n }, (_, i) =>
          Array.from({ length: n }, (_, j) => Number((0.5 * (A[i][j] + A[j][i])).toFixed(4)))
        );
        paint();
      });

      function computeSym() {
        const errBox = document.getElementById('sym-error');
        const outBox = document.getElementById('sym-output');
        errBox.innerHTML = '';
        const plot = appContent.querySelector('.tool-canvas-box');
        plot.hidden = false;

        const A = ME.zeros(n, n);
        let bad = false;
        appContent.querySelectorAll('[data-sym-cell]').forEach((inp) => {
          inp.classList.remove('is-invalid');
          const [r, c] = inp.dataset.symCell.split(',').map(Number);
          const p = parseNumberCell(inp.value);
          if (!p.ok) { inp.classList.add('is-invalid'); bad = true; }
          else A[r][c] = p.value;
        });

        if (bad) {
          plot.hidden = true;
          outBox.replaceChildren();
          appContent.querySelector('.mat-cell-input.is-invalid')?.focus();
          errBox.innerHTML = '<div class="callout callout-err" style="margin-bottom:0.75rem;">Có phần tử trống, không phải số hoặc vượt quá ±10⁶.</div>';
          return;
        }

        matA = A;
        const res = ME.analyzeSymmetricAndDefinite(A);
        renderPlot('sym-canvas', drawSymCanvas, res);

        const qfTerms = [];
        for (let i = 0; i < n; i++) {
          const c = res.As[i][i];
          if (Math.abs(c) > 1e-9) qfTerms.push((c >= 0 && qfTerms.length ? '+ ' : c < 0 ? '− ' : '') + MR.fmt(Math.abs(c), 3) + 'x' + (i + 1) + '²');
        }
        for (let i = 0; i < n; i++) {
          for (let j = i + 1; j < n; j++) {
            const c = 2 * res.As[i][j];
            if (Math.abs(c) > 1e-9) qfTerms.push((c >= 0 && qfTerms.length ? '+ ' : c < 0 ? '− ' : '') + MR.fmt(Math.abs(c), 3) + 'x' + (i + 1) + 'x' + (j + 1));
          }
        }
        const qfStr = qfTerms.length ? qfTerms.join(' ') : '0';

        const calloutCls =
          res.classCode === 'PD' ? 'callout-ok' : res.classCode === 'PSD' ? 'callout-info' : 'callout-warn';

        const symWarning = !res.isSymmetric
          ? '<div class="callout callout-warn">' +
            '<div class="callout-title">Ma trận A KHÔNG đối xứng (max|aᵢⱼ − aⱼᵢ| = ' + MR.fmt(res.maxAsym, 3) + ')</div>' +
            'Dạng toàn phương xᵀAx = xᵀA_sx dùng phần đối xứng A_s = (A + Aᵀ)/2. Các tiêu chuẩn GTR/định thức con chính bên dưới được đánh giá trên A_s; Cholesky A = LLᵀ chỉ áp dụng khi A đối xứng.' +
            '</div>'
          : '';

        const cholHTML = res.cholesky
          ? '<div class="result-block"><h3>Phân tích Cholesky A = LLᵀ &amp; A = L₁DL₁ᵀ (Slide 36, Bài 10)</h3>' +
            '<div class="math-scroll"><div class="math-eq">L = ' + MR.matrixHTML(res.cholesky.L) + ' &nbsp;,&nbsp; L₁ = ' + MR.matrixHTML(res.cholesky.L1) + ' &nbsp;,&nbsp; D = ' + MR.matrixHTML(res.cholesky.D) + '</div></div>' +
            '<p style="font-size:0.82rem; color:var(--emerald); margin:0.45rem 0 0;">Sai số kiểm chứng ||A − LLᵀ||_F = ' + res.cholesky.checkErr.toExponential(2) + '.</p>' +
            '</div>'
          : '<div class="result-block"><h3>Phân tích Cholesky A = LLᵀ</h3><p style="margin:0; font-size:0.88rem; color:var(--text-muted);">Không áp dụng Cholesky vì ma trận hiện tại ' +
            (!res.isSymmetric ? 'chưa đối xứng (hãy thử bấm nút “Đối xứng hóa”).' : 'không xác định dương.') +
            '</p></div>';

        outBox.innerHTML =
          '<div class="callout ' + calloutCls + '">' +
          '<div class="callout-title">Kết luận: ' + MR.escapeHTML(res.classification) + '</div>' +
          '<div>Dạng toàn phương: <span class="math-mono">xᵀAx = ' + qfStr + '</span></div>' +
          '</div>' +
          symWarning +
          '<div class="result-block"><h3>Ba tiêu chuẩn tương đương trên ma trận đối xứng ' + (res.isSymmetric ? 'A' : 'A_s') + '</h3>' +
          '<ul class="step-list" style="font-size:0.88rem;">' +
          '<li><strong>Giá trị riêng thực:</strong> <span class="math-mono">' + res.eigenvalues.map((v, i) => 'λ' + (i + 1) + ' = ' + MR.fmt(v, 4)).join(', ') + '</span></li>' +
          '<li><strong>Định thức con chính:</strong> <span class="math-mono">' + res.minors.map((v, i) => 'Δ' + (i + 1) + ' = ' + MR.fmt(v, 4)).join(', ') + '</span></li>' +
          '<li><strong>Trụ khử Gauss (không hoán vị):</strong> <span class="math-mono">' +
          res.gaussPivots.map((v) => MR.fmt(v, 4)).join(', ') +
          (res.noSwapFailed ? ' (dừng do gặp trụ 0)' : '') +
          '</span></li>' +
          '</ul>' +
          '</div>' +
          cholHTML +
          '<div class="result-block"><h3>5 Chuẩn ma trận của A (Slide 61–66, Bài 10)</h3>' +
          '<div class="kv-grid">' +
          '<div class="kv-item"><span>Chuẩn cột ||A||₁</span><strong>' + MR.fmt(res.norms.norm1, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Chuẩn hàng ||A||∞</span><strong>' + MR.fmt(res.norms.normInf, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Chuẩn phổ ||A||₂ = σ_max</span><strong>' + MR.fmt(res.norms.norm2, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Chuẩn Frobenius ||A||_F</span><strong>' + MR.fmt(res.norms.normF, 4) + '</strong></div>' +
          '<div class="kv-item" style="grid-column:1/-1;"><span>Chuẩn (2,1) ||A||₂,₁ = ∑||cⱼ||₂</span><strong>' + MR.fmt(res.norms.norm21, 4) + ' · Kiểm chứng ||A||₂ ≤ ||A||_F: ' + (res.norms.norm2 <= res.norms.normF + 1e-8 ? 'Đúng ✓' : '—') + '</strong></div>' +
          '</div>' +
          '</div>';
      }

      document.getElementById('btn-run-sym').addEventListener('click', computeSym);
      computeSym();
    }

    function drawSymCanvas(canvas, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      if (res.n === 2 && res.classCode === 'PD') {
        // Draw exact ellipse x^T A_s x = 1 via spectral decomposition Q Lambda Q^T
        const l1 = res.eigenvalues[0];
        const l2 = res.eigenvalues[1];
        const r1 = 1 / Math.sqrt(l1);
        const r2 = 1 / Math.sqrt(l2);
        const maxR = Math.max(r1, r2, 1) * 1.4;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) / (2 * maxR);
        const toX = (x) => cx + x * scale;
        const toY = (y) => cy - y * scale;

        ctx.strokeStyle = palette.rule;
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        const q1 = res.eigenvectors[0];
        const q2 = res.eigenvectors[1];

        ctx.fillStyle = 'rgba(4, 120, 87, 0.1)';
        ctx.strokeStyle = palette.green;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        for (let i = 0; i <= 120; i++) {
          const t = (i / 120) * Math.PI * 2;
          const vx = r1 * Math.cos(t) * q1[0] + r2 * Math.sin(t) * q2[0];
          const vy = r1 * Math.cos(t) * q1[1] + r2 * Math.sin(t) * q2[1];
          if (i === 0) ctx.moveTo(toX(vx), toY(vy));
          else ctx.lineTo(toX(vx), toY(vy));
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        drawVec2D(ctx, cx, cy, toX(q1[0] * r1), toY(q1[1] * r1), palette.blue, 'q₁');
        drawVec2D(ctx, cx, cy, toX(q2[0] * r2), toY(q2[1] * r2), palette.red, 'q₂');

        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Elip xᵀAx = 1 và các vectơ riêng q₁, q₂', 12, 18, w - 24);
      } else {
        // Bar chart comparing the 5 matrix norms
        const items = [
          { label: '||A||₁', val: res.norms.norm1, color: palette.blue },
          { label: '||A||∞', val: res.norms.normInf, color: palette.cyan },
          { label: '||A||₂', val: res.norms.norm2, color: palette.green },
          { label: '||A||_F', val: res.norms.normF, color: palette.purple },
          { label: '||A||₂,₁', val: res.norms.norm21, color: palette.amber }
        ];
        const padL = 34;
        const padR = 20;
        const padT = 36;
        const padB = 34;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const maxV = Math.max(1, ...items.map((x) => x.val)) * 1.18;
        const slot = plotW / items.length;
        const bw = Math.min(48, slot * 0.55);

        ctx.strokeStyle = palette.axis;
        ctx.beginPath();
        ctx.moveTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.stroke();

        items.forEach((it, idx) => {
          const bh = (it.val / maxV) * plotH;
          const x = padL + idx * slot + (slot - bw) / 2;
          const y = h - padB - bh;
          ctx.fillStyle = it.color;
          ctx.fillRect(x, y, bw, bh);
          ctx.fillStyle = palette.ink;
          ctx.font = '700 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(MR.fmt(it.val, 2), x + bw / 2, Math.max(padT + 8, y - 6), slot - 3);
          ctx.fillStyle = palette.muted;
          ctx.fillText(it.label, x + bw / 2, h - 12);
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('So sánh 5 chuẩn của ma trận A', 12, 20, w - 24);
      }
    }

    paint();
  }

  function drawVec2D(ctx, x0, y0, x1, y1, color, label) {
    const dx = x1 - x0;
    const dy = y1 - y0;
    const len = Math.hypot(dx, dy);
    ctx.save();
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.6;
    if (len < 3) {
      ctx.beginPath();
      ctx.arc(x0, y0, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      return;
    }
    const ang = Math.atan2(dy, dx);
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    ctx.lineTo(x1 - Math.cos(ang) * 7, y1 - Math.sin(ang) * 7);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x1 - 9 * Math.cos(ang - Math.PI / 6), y1 - 9 * Math.sin(ang - Math.PI / 6));
    ctx.lineTo(x1 - 9 * Math.cos(ang + Math.PI / 6), y1 - 9 * Math.sin(ang + Math.PI / 6));
    ctx.closePath();
    ctx.fill();

    if (label) {
      ctx.font = '700 12px "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x1 + Math.cos(ang) * 14, y1 + Math.sin(ang) * 14);
    }
    ctx.restore();
  }

  /* =====================================================================
     VIEW 4: PRACTICE & QUIZ ENGINE (#/practice)
     ===================================================================== */
  let quizFilterLesson = 'all';
  let quizRenderList = QUIZZES.slice();
  let quizShuffledOptions = {};

  function prepareQuizList(shouldShuffle) {
    const base = QUIZZES.filter((q) => quizFilterLesson === 'all' || String(q.lessonId) === String(quizFilterLesson));
    quizRenderList = shouldShuffle ? shuffleArray(base) : base.slice();
    quizShuffledOptions = {};
    quizRenderList.forEach((q) => {
      if (q.type === 'mcq') {
        quizShuffledOptions[q.id] = shouldShuffle ? shuffleArray(q.options) : q.options.slice();
      }
    });
  }

  function renderPractice(lessonParam) {
    if (lessonParam && ['9', '10', '11', '13'].includes(String(lessonParam))) {
      quizFilterLesson = String(lessonParam);
    } else quizFilterLesson = 'all';
    prepareQuizList(false);
    paintPracticeView();
  }

  function paintPracticeView() {
    breadcrumbEl.innerHTML = 'MathHelp / <strong>Bài tập &amp; Tự kiểm tra</strong>';
    const sum = Store.getSummary(LESSONS.length, CORE_IDS, QUIZZES.length);
    const savedResults = Store.getState().quizResults;

    const cardsHTML = quizRenderList
      .map((q, idx) => {
        const solvedBefore = savedResults[q.id] && savedResults[q.id].correct;
        const bodyHTML =
          q.type === 'mcq'
            ? '<div class="quiz-options" role="radiogroup" aria-label="Phương án câu ' + (idx + 1) + '">' +
              (quizShuffledOptions[q.id] || q.options)
                .map(
                  (opt, oi) =>
                    '<label class="quiz-opt">' +
                    '<input type="radio" name="qz-' + q.id + '" value="' + opt.id + '">' +
                    '<span><strong>' + String.fromCharCode(65 + oi) + '.</strong> ' + MR.escapeHTML(opt.text) + '</span>' +
                    '</label>'
                )
                .join('') +
              '</div>'
            : '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:0.65rem; margin:0.85rem 0;">' +
              '<label for="qzin-' + q.id + '" style="font-weight:700;">Kết quả:</label>' +
              '<input id="qzin-' + q.id + '" class="input" style="width:160px; font-family:var(--font-mono); font-weight:700;" type="text" inputmode="decimal" placeholder="' + MR.escapeHTML(q.unitHint || 'Nhập số') + '">' +
              '</div>';

        return (
          '<article class="card quiz-item-card" data-qcard="' + q.id + '">' +
          '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.5rem; margin-bottom:0.6rem;">' +
          '<div style="display:flex; gap:0.4rem; align-items:center;">' +
          '<span class="pill pill-primary">Bài ' + q.lessonId + '</span>' +
          '<span class="pill pill-muted">' + (q.type === 'mcq' ? 'Trắc nghiệm' : 'Nhập số') + '</span>' +
          '</div>' +
          (solvedBefore ? '<span class="pill pill-emerald">✓ Đã làm đúng</span>' : '') +
          '</div>' +
          '<h3 style="margin-bottom:0.45rem;">Câu ' + (idx + 1) + ': ' + MR.escapeHTML(q.title) + '</h3>' +
          '<div class="math-scroll" style="font-size:0.97rem;">' + q.questionHTML + '</div>' +
          bodyHTML +
          '<div class="quiz-actions-row">' +
          '<button type="button" class="btn btn-primary btn-sm" data-qz-check="' + q.id + '">Kiểm tra đáp án</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-qz-hint="' + q.id + '">Xem gợi ý</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-qz-retry="' + q.id + '">Thử lại</button>' +
          '<a class="btn btn-secondary btn-sm" style="margin-left:auto;" href="#/lesson/' + q.lessonId + '">Ôn lại Bài ' + q.lessonId + '</a>' +
          '</div>' +
          '<div id="qzhint-' + q.id + '" class="hint-box" hidden><strong>Gợi ý từng bước:</strong> ' + MR.escapeHTML(q.hint) + '</div>' +
          '<div id="qzfb-' + q.id + '" role="status" aria-live="polite" style="margin-top:0.75rem;"></div>' +
          '</article>'
        );
      })
      .join('');

    appContent.innerHTML =
      '<div class="card" style="margin-bottom:1.15rem;">' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">' +
      '<div>' +
      '<h1 style="font-size:1.5rem; margin:0 0 0.25rem;">Luyện tập theo bài</h1>' +
      '</div>' +
      '<span id="quiz-score" class="pill pill-emerald" style="font-size:0.88rem; padding:0.4rem 0.85rem;">Đã làm đúng: ' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu</span>' +
      '</div>' +
      '</div>' +

      '<div class="quiz-controls">' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;" role="group" aria-label="Lọc câu hỏi theo bài">' +
      [
        { k: 'all', label: 'Tất cả (16)' },
        { k: '9', label: 'Bài 9 (4)' },
        { k: '10', label: 'Bài 10 (4)' },
        { k: '11', label: 'Bài 11 (4)' },
        { k: '13', label: 'Bài 13 (4)' }
      ]
        .map(
          (f) =>
            '<button type="button" class="btn btn-sm ' +
            (quizFilterLesson === f.k ? 'btn-primary' : 'btn-secondary') +
            '" data-qz-filter="' + f.k + '">' + f.label + '</button>'
        )
        .join('') +
      '</div>' +
      '<button type="button" id="btn-shuffle-quiz" class="btn btn-secondary btn-sm">Trộn câu hỏi</button>' +
      '</div>' +

      cardsHTML;
    FX.initReveal(appContent);

    // Bind filter buttons
    appContent.querySelectorAll('[data-qz-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.classList.contains('btn-primary'));
      btn.addEventListener('click', () => {
        const filter = btn.dataset.qzFilter;
        location.hash = filter === 'all' ? '#/practice' : '#/practice?lesson=' + filter;
      });
    });

    document.getElementById('btn-shuffle-quiz').addEventListener('click', () => {
      prepareQuizList(true);
      paintPracticeView();
    });

    // Bind per-question actions
    quizRenderList.forEach((q) => {
      const checkBtn = appContent.querySelector('[data-qz-check="' + q.id + '"]');
      const hintBtn = appContent.querySelector('[data-qz-hint="' + q.id + '"]');
      const retryBtn = appContent.querySelector('[data-qz-retry="' + q.id + '"]');
      const hintBox = document.getElementById('qzhint-' + q.id);
      const fbBox = document.getElementById('qzfb-' + q.id);

      hintBtn.addEventListener('click', () => {
        hintBox.hidden = !hintBox.hidden;
        hintBtn.textContent = hintBox.hidden ? 'Xem gợi ý' : 'Ẩn gợi ý';
      });

      retryBtn.addEventListener('click', () => {
        fbBox.innerHTML = '';
        hintBox.hidden = true;
        hintBtn.textContent = 'Xem gợi ý';
        if (q.type === 'mcq') {
          appContent.querySelectorAll('input[name="qz-' + q.id + '"]').forEach((r) => {
            r.checked = false;
          });
        } else {
          const inp = document.getElementById('qzin-' + q.id);
          if (inp) {
            inp.value = '';
            inp.classList.remove('is-invalid');
            inp.focus();
          }
        }
      });

      checkBtn.addEventListener('click', () => {
        let isCorrect = false;
        if (q.type === 'mcq') {
          const picked = appContent.querySelector('input[name="qz-' + q.id + '"]:checked');
          if (!picked) {
            fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">Hãy chọn một phương án trước khi kiểm tra.</div>';
            return;
          }
          const matchedOpt = q.options.find((o) => o.id === picked.value);
          isCorrect = Boolean(matchedOpt && matchedOpt.correct);
        } else {
          const inp = document.getElementById('qzin-' + q.id);
          inp.classList.remove('is-invalid');
          const parsed = parseNumberCell(inp.value);
          if (!parsed.ok) {
            inp.classList.add('is-invalid');
            fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">Vui lòng nhập một giá trị số hợp lệ trước khi kiểm tra.</div>';
            return;
          }
          isCorrect = Math.abs(parsed.value - q.answer) <= (q.tolerance || 1e-3);
        }

        const saved = Store.recordQuizResult(q.id, isCorrect);
        if (saved) {
          const summary = Store.getSummary(LESSONS.length, CORE_IDS, QUIZZES.length);
          document.getElementById('quiz-score').textContent = 'Đã làm đúng: ' + summary.quizSolved + ' / ' + summary.totalQuizzes + ' câu';
          const row = checkBtn.closest('.quiz-item-card').firstElementChild;
          if (isCorrect && !row.querySelector('.pill-emerald')) {
            row.insertAdjacentHTML('beforeend', '<span class="pill pill-emerald">✓ Đã làm đúng</span>');
          }
        }
        renderSidebar();

        if (isCorrect) {
          fbBox.innerHTML =
            '<div class="callout callout-ok" style="margin:0;"><strong>Chính xác!</strong> ' + q.solutionHTML + '</div>';
          if (FX) {
            FX.burst();
            FX.toast(saved ? 'Chính xác! Đã lưu kết quả.' : 'Chính xác! Kết quả chưa được lưu.', 'success');
          }
        } else {
          fbBox.innerHTML =
            '<div class="callout callout-err" style="margin:0;"><strong>Chưa chính xác.</strong> Hướng dẫn từng bước: ' + q.solutionHTML + '</div>';
        }
      });
    });
  }

  /* =====================================================================
     ROUTER, CMD+K SEARCH MODAL & KEYBOARD STEPPER
     ===================================================================== */
  const searchModal = document.getElementById('search-modal');
  const searchResultsList = document.getElementById('search-results-list');

  function closeSearchModal() {
    if (searchModal) searchModal.close();
  }

  function renderSearchHits(query) {
    if (!searchResultsList) return;
    const q = normalizeVN(String(query || '').trim());
    const toolItems = [
      { title: 'Công cụ: Phép chiếu & Bình phương tối thiểu', sub: 'Bài 9 · Hệ chuẩn tắc, cột trụ D & khớp parabol', href: '#/tools/projection', badge: 'Công cụ' },
      { title: 'Công cụ: SVD & Giả nghịch đảo Moore–Penrose A⁺', sub: 'Bài 11 & 13 · 4 không gian cơ bản & 4 tiên đề', href: '#/tools/svd', badge: 'Công cụ' },
      { title: 'Công cụ: Đối xứng, Cholesky & 5 Chuẩn ma trận', sub: 'Bài 10 · Xác định dương, LLᵀ & chuẩn phổ', href: '#/tools/symmetric', badge: 'Công cụ' },
      { title: 'Ngân hàng 16 bài tập tự kiểm tra', sub: 'Trắc nghiệm & nhập số có gợi ý từng bước', href: '#/practice', badge: 'Luyện tập' }
    ];

    const lessonHits = LESSONS.filter((les) => {
      if (!q) return true;
      const hay = normalizeVN(les.code + ' ' + les.title + ' ' + les.summary + ' ' + les.keywords.join(' '));
      return hay.includes(q);
    }).map((les) => ({
      title: les.code + ': ' + les.title,
      sub: les.summary,
      href: '#/lesson/' + les.id,
      badge: les.isCore ? 'Trọng tâm' : 'Nền tảng'
    }));

    const toolHits = toolItems.filter((t) => !q || normalizeVN(t.title + ' ' + t.sub).includes(q));
    const all = lessonHits.concat(toolHits);

    searchResultsList.innerHTML = all.length
      ? all
          .map(
            (item) =>
              '<a class="al-search-hit" href="' + item.href + '">' +
              '<div style="min-width:0;"><strong>' + MR.escapeHTML(item.title) + '</strong><span>' + MR.escapeHTML(item.sub) + '</span></div>' +
              '<span class="pill pill-muted" style="flex-shrink:0;">' + MR.escapeHTML(item.badge) + '</span>' +
              '</a>'
          )
          .join('')
      : '<div style="padding:1.2rem; text-align:center; color:var(--ink-3); font-size:0.9rem;">Không tìm thấy bài giảng hoặc công cụ phù hợp.</div>';

    searchResultsList.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', closeSearchModal);
    });
  }

  function openSearchModal() {
    if (!searchModal) return;
    searchModal.showModal();
    renderSearchHits(searchInput ? searchInput.value : '');
    searchInput?.focus();
  }

  document.getElementById('btn-open-search')?.addEventListener('click', openSearchModal);
  document.getElementById('btn-close-search')?.addEventListener('click', closeSearchModal);
  searchModal?.addEventListener('click', (e) => {
    if (e.target === searchModal) closeSearchModal();
  });

  function routeApp(event) {
    quickCheckToast?.remove();
    if (!hasSession()) return;
    activePlot = null;
    plotResize.disconnect();
    closeMobileSidebar();
    closeSearchModal();
    if (activeOverview3D) {
      activeOverview3D.destroy();
      activeOverview3D = null;
    }
    if (activeLesson3D) {
      activeLesson3D.destroy();
      activeLesson3D = null;
    }
    if (location.hash !== FX.studyTarget(location.hash)) {
      history.replaceState(null, '', FX.pageURL('#/home'));
    }
    const { segments, params } = parseRoute();

    if (segments[0] === 'lesson' && segments[1]) {
      renderLessonDetail(Number(segments[1]));
    } else if (segments[0] === 'tools') {
      const tool = segments[1] || 'projection';
      if (tool === 'svd') renderSvdTool(params.get('preset'));
      else if (tool === 'symmetric') renderSymmetricTool(params.get('preset'));
      else renderProjectionTool(params.get('preset'));
      FX.initReveal(appContent);
    } else if (segments[0] === 'practice') {
      renderPractice(params.get('lesson'));
    } else {
      renderOverview();
    }

    // Do not replay the entire row when only the selected tab or filter changes.
    if (appContent.dataset.view !== segments[0]) {
      const tab = appContent.querySelector('.tool-tab-link, .al-mode-btn, [data-ov-filter], [data-qz-filter]');
      tab?.parentElement.classList.add('mh-tabs-in');
      appContent.dataset.view = segments[0];
    }
    renderSidebar();
    window.scrollTo({ top: 0, behavior: 'instant' });
    document.title = (appContent.querySelector('h1')?.textContent || 'Không gian học') + ' · MathHelp';
    if (event) appContent.focus({preventScroll:true});
  }

  document.getElementById('skip-app').addEventListener('click', e => {
    e.preventDefault();
    appContent.focus();
  });
  sidebarEl.addEventListener('click', e => {
    if (e.target.closest('a')) closeMobileSidebar();
  });
  // Mobile sidebar toggles
  menuBtn?.addEventListener('click', () => {
    if (sidebarEl.classList.contains('open')) closeMobileSidebar();
    else openMobileSidebar();
  });
  document.getElementById('btn-sidebar-close')?.addEventListener('click', closeMobileSidebar);
  overlayEl?.addEventListener('click', closeMobileSidebar);
  window.addEventListener('resize', () => {
    if (window.innerWidth > 1259) closeMobileSidebar();
  });

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || roleModal.open || document.querySelector('#account-dialog[open]')) return;
    if (e.target.closest?.('.mh-account') && !e.ctrlKey && !e.metaKey) return;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (searchModal?.open) closeSearchModal();
      else { closeMobileSidebar(); openSearchModal(); }
      return;
    }
    if (e.key === 'Escape') {
      closeMobileSidebar();
      closeRoleModal();
      closeSearchModal();
      return;
    }
    if (searchModal.open || sidebarEl.classList.contains('open') || e.altKey || e.ctrlKey || e.metaKey) return;
    // ArrowLeft / ArrowRight step navigation when reading a lesson (outside form fields)
    const tag = (document.activeElement && document.activeElement.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    if (e.key === 'ArrowRight') {
      const nextBtn = document.getElementById('al-next-arrow');
      if (nextBtn && !nextBtn.disabled) nextBtn.click();
    } else if (e.key === 'ArrowLeft') {
      const prevBtn = document.getElementById('al-prev-arrow');
      if (prevBtn && !prevBtn.disabled) prevBtn.click();
    }
  });

  // Search modal input live filter
  searchInput?.addEventListener('input', () => {
    renderSearchHits(searchInput.value);
  });

  // Role modal
  const roleModal = document.getElementById('app-role-modal');
  function closeRoleModal() { roleModal.close(); }
  document.getElementById('btn-app-role-modal').addEventListener('click', () => {
    roleModal.querySelectorAll('[data-app-role]').forEach(b => b.setAttribute('aria-pressed', b.dataset.appRole === Store.getState().role));
    roleModal.showModal();
  });
  document.getElementById('btn-app-role-close').addEventListener('click', closeRoleModal);
  document.getElementById('btn-app-role-close-2').addEventListener('click', closeRoleModal);
  roleModal.addEventListener('click', (e) => {
    if (e.target === roleModal) closeRoleModal();
  });

  document.querySelectorAll('[data-app-role]').forEach((btn) => {
    btn.addEventListener('click', () => {
      Store.setRole(btn.dataset.appRole);
      sessionUser = Store.getCurrentUser();
      closeRoleModal();
      routeApp();
    });
  });

  window.addEventListener('hashchange', routeApp);
  routeApp();
})();
