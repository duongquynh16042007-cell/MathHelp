/* ==========================================================================
   MathHelp — Study Workspace SPA Controller (app.html)
   Hash Router, Lesson Reader, 3 Interactive Multivariable Calculus Tools,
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
  const CORE_IDS = [3, 6, 8, 12];
  let activeOverview3D = null;
  let activeLesson3D = null;
  let quickCheckToast;
  let lessonReadMode = 'steps'; // 'steps' (Algo Lab 3-column) | 'full' (full-article)
  let activeStepIndex = 0;
  let activeLessonRef = null;
  const openFolders = new Set(['ch1', 'ch2', 'ch3', 'ch4', 'tools']);

  const COURSE_CHAPTERS = [
    { id: 'ch1', num: '01', label: 'Chương 1', title: 'Chương 1. Hình học ℝ³ & Đạo hàm', ids: [1, 2, 3, 4] },
    { id: 'ch2', num: '02', label: 'Chương 2', title: 'Chương 2. Cực trị hàm nhiều biến', ids: [5, 6] },
    { id: 'ch3', num: '03', label: 'Chương 3', title: 'Chương 3. Tích phân bội hai & ba', ids: [7, 8, 9, 10] },
    { id: 'ch4', num: '04', label: 'Chương 4', title: 'Chương 4. Trường véc tơ & Tích phân đường/mặt', ids: [11, 12, 13] }
  ];

  function getChapterForLesson(lessonId) {
    return COURSE_CHAPTERS.find((ch) => ch.ids.includes(Number(lessonId))) || COURSE_CHAPTERS[0];
  }

  const FORMULA_SNIPPETS = {
    3: [
      'dz = fₓ dx + fᵧ dy          // Vi phân toàn phần (khi khả vi)',
      '∇f = (fₓ, fᵧ, f_z)          // Véc tơ gradient tại P₀',
      'df/ds = ∇f · u  (|u| = 1)   // Đạo hàm theo hướng đơn vị u',
      'max df/ds = |∇f|            // Tăng nhanh nhất theo hướng ∇f',
      '∇f(P₀) · (r − r₀) = 0       // Tiếp diện của mặt mức f = c'
    ],
    6: [
      'L(x,y,λ) = f − λg           // Hàm Lagrange (1 ràng buộc)',
      '∇f = λ∇g  và  g = 0         // Điều kiện cần (khi ∇g ≠ 0)',
      'd²L > 0 / < 0               // Cực tiểu / cực đại trên g_x dx + g_y dy = 0',
      'L = f − λg − μh             // Mở rộng 3 biến, 2 ràng buộc',
      'g(x,y) ≤ 0 ⇒ xét thêm trong // Đừng bỏ sót điểm dừng bên trong'
    ],
    8: [
      'x = r cos θ, y = r sin θ    // Đổi sang tọa độ cực (r ≥ 0)',
      'dA = r dr dθ                // Yếu tố diện tích cực (|J| = r)',
      'J = ∂(x,y)/∂(u,v)           // Định thức Jacobi tổng quát',
      '∬ f(x,y)dxdy = ∬ F|J|dudv   // Luôn lấy trị tuyệt đối |J|',
      'S = ∬ √(fₓ² + fᵧ² + 1) dA   // Diện tích mặt cong z = f(x,y)'
    ],
    12: [
      'F = ∇f  ⇒  ∫_C F·dR = f(B)−f(A) // Định lý cơ bản tích phân đường',
      '∂M/∂y = ∂N/∂x  (D đơn liên)     // Điều kiện bảo toàn tương đương',
      '∮_C Mdx + Ndy = ∬ (Nₓ − Mᵧ) dA  // Định lý Green (ngược chiều KĐH)',
      'A = ½ ∮_C (−y dx + x dy)        // Diện tích miền phẳng bằng Green',
      'f = ∫ M dx + g(y) → so sánh fᵧ  // 4 bước tìm hàm thế vị f(x,y)'
    ],
    default: [
      'R(t) = x(t)i + y(t)j            // Hàm véc tơ, v = R′, a = R″',
      'D = fₓₓ fᵧᵧ − (fₓᵧ)²            // Biệt số phân loại cực trị tự do',
      'dV = r dr dθ dz                 // Yếu tố thể tích tọa độ trụ',
      'dV = ρ² sin φ dρ dφ dθ          // Yếu tố thể tích tọa độ cầu',
      '∯_S F·n dS = ∭_R div F dV       // Định lý phân nhánh (Gauss)'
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
        { route: '/tools/projection', label: 'Gradient & Tiếp diện 3D' },
        { route: '/tools/svd', label: 'Tích phân bội & Trụ / Cầu' },
        { route: '/tools/symmetric', label: 'Cực trị tự do & Lagrange' },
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
    const lastLesson = LESSONS.find((l) => l.id === sum.lastLessonId) || LESSONS.find((l) => l.id === 3) || LESSONS[0];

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
        '<p style="margin:0.4rem 0 0.85rem;">Thử xóa bộ lọc hoặc tìm từ khóa khác như “gradient”, “Lagrange”, “tọa độ cực”, “Green”, “Gauss”.</p>' +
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
      '<img class="continue-banner-art" src="assets/images/hero-3d-crystal.jpg" alt="Minh họa 3D Giải tích hàm nhiều biến">' +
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
      '<canvas id="ov-3d-canvas" role="img" aria-label="Mô hình 3D tương tác Giải tích hàm nhiều biến"></canvas>' +
      '</div>' +
      '<div class="overview-3d-info">' +
      '<h2>Mô hình 3D</h2>' +
      '<p id="ov-3d-caption">Mặt cong z = 0.42(x² + y²) kèm mặt phẳng tiếp xúc, pháp tuyến và véc tơ ∇f tại P₀.</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;">' +
      '<button type="button" class="btn btn-primary btn-sm" data-ov-3d="projection3d">Tiếp diện &amp; ∇f</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="svd3d">Tích phân bội</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="quadratic3d">Lagrange 3D</button>' +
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
        projection3d: 'Mặt cong z = 0.42(x² + y²) kèm mặt phẳng tiếp xúc, pháp tuyến và véc tơ ∇f tại P₀.',
        svd3d: 'Các miền lấy tích phân bội: cột Riemann Descartes, nêm trụ r dr dθ dz và chỏm cầu ρ² sin φ.',
        quadratic3d: 'Đường tròn ràng buộc x² + y² = 1 nâng lên mặt z = x² + 1.55y² cùng cực tiểu/cực đại Lagrange.'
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
      '<a class="tool-tab-link' + (activeTool === 'projection' ? ' active' : '') + '" href="#/tools/projection">Gradient &amp; Tiếp diện</a>' +
      '<a class="tool-tab-link' + (activeTool === 'svd' ? ' active' : '') + '" href="#/tools/svd">Tích phân bội</a>' +
      '<a class="tool-tab-link' + (activeTool === 'symmetric' ? ' active' : '') + '" href="#/tools/symmetric">Cực trị &amp; Lagrange</a>' +
      '</div>'
    );
  }

  /* =====================================================================
     VIEW 3A: TOOL 1 — GRADIENT, DIRECTIONAL DERIVATIVE & TANGENT PLANE
     (#/tools/projection)
     ===================================================================== */
  function renderProjectionTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Gradient &amp; Tiếp diện</strong>';

    let surfaceKey = ['paraboloid', 'saddle', 'hill'].includes(presetParam) ? presetParam : 'paraboloid';
    let x0 = 1.0;
    let y0 = 0.8;
    let thetaDeg = 35;

    function clearTool3D() {
      activeLesson3D?.destroy();
      activeLesson3D = null;
      activePlot = null;
      plotResize.disconnect();
    }

    function paint() {
      clearTool3D();
      appContent.innerHTML =
        toolTabsHTML('projection') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Đạo hàm riêng, Gradient &amp; Tiếp diện</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Khảo sát đường mức, véc tơ ∇f, đạo hàm theo hướng df/ds và mặt phẳng tiếp xúc tại P₀(x₀, y₀).</p>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Chọn mặt cong &amp; điểm P₀</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
        '<button type="button" class="btn btn-sm ' + (surfaceKey === 'paraboloid' ? 'btn-primary' : 'btn-secondary') + '" data-grad-surf="paraboloid">Paraboloid</button>' +
        '<button type="button" class="btn btn-sm ' + (surfaceKey === 'saddle' ? 'btn-primary' : 'btn-secondary') + '" data-grad-surf="saddle">Yên ngựa</button>' +
        '<button type="button" class="btn btn-sm ' + (surfaceKey === 'hill' ? 'btn-primary' : 'btn-secondary') + '" data-grad-surf="hill">Đồi Gauss</button>' +
        '</div>' +

        '<label style="display:grid; gap:0.25rem; margin-bottom:0.75rem; font-size:0.88rem; font-weight:700;">' +
        '<span>Hoành độ x₀: <output id="gt-x-val" class="tabular">' + MR.fmt(x0, 2) + '</output></span>' +
        '<input id="gt-x" type="range" min="-1.8" max="1.8" step="0.1" value="' + x0 + '">' +
        '</label>' +
        '<label style="display:grid; gap:0.25rem; margin-bottom:0.75rem; font-size:0.88rem; font-weight:700;">' +
        '<span>Tung độ y₀: <output id="gt-y-val" class="tabular">' + MR.fmt(y0, 2) + '</output></span>' +
        '<input id="gt-y" type="range" min="-1.8" max="1.8" step="0.1" value="' + y0 + '">' +
        '</label>' +
        '<label style="display:grid; gap:0.25rem; margin-bottom:0.9rem; font-size:0.88rem; font-weight:700;">' +
        '<span>Góc hướng θ (°): <output id="gt-t-val" class="tabular">' + thetaDeg + '°</output></span>' +
        '<input id="gt-t" type="range" min="0" max="360" step="5" value="' + thetaDeg + '">' +
        '</label>' +

        '<div class="result-block" style="margin-top:0.5rem;">' +
        '<h3>Mô hình 3D nhanh</h3>' +
        '<div style="height:220px; border-radius:var(--radius-sm); overflow:hidden; border:1px solid var(--border);"><canvas id="grad-3d-canvas" style="width:100%; height:100%; display:block;" role="img" aria-label="Mô hình 3D mặt cong và mặt phẳng tiếp xúc"></canvas></div>' +
        '</div>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Bản đồ đường mức, ∇f &amp; kết quả giải tích</h2>' +
        '<div class="tool-canvas-box"><canvas id="proj-canvas" role="img" aria-label="Bản đồ đường mức với véc tơ gradient và véc tơ hướng đơn vị u"></canvas></div>' +
        '<div id="pm-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const c3d = document.getElementById('grad-3d-canvas');
      if (c3d && M3D) {
        activeLesson3D = M3D.mount(c3d, { scene: 'projection3d', autoRotate: true, interactive: true });
      }

      appContent.querySelectorAll('[data-grad-surf]').forEach((btn) => {
        btn.addEventListener('click', () => {
          surfaceKey = btn.dataset.gradSurf;
          paint();
        });
      });

      const ix = document.getElementById('gt-x');
      const iy = document.getElementById('gt-y');
      const it = document.getElementById('gt-t');

      function update() {
        x0 = Number(ix.value);
        y0 = Number(iy.value);
        thetaDeg = Number(it.value);
        document.getElementById('gt-x-val').textContent = MR.fmt(x0, 2);
        document.getElementById('gt-y-val').textContent = MR.fmt(y0, 2);
        document.getElementById('gt-t-val').textContent = thetaDeg + '°';

        const r = ME.evalSurfacePoint(surfaceKey, x0, y0, thetaDeg);
        renderPlot('proj-canvas', drawGradCanvas, r);

        const planeEq =
          'z = ' + MR.fmt(r.z0, 3) +
          (r.fx >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(r.fx), 3) + '(x ' + (x0 >= 0 ? '− ' : '+ ') + MR.fmt(Math.abs(x0), 2) + ')' +
          (r.fy >= 0 ? ' + ' : ' − ') + MR.fmt(Math.abs(r.fy), 3) + '(y ' + (y0 >= 0 ? '− ' : '+ ') + MR.fmt(Math.abs(y0), 2) + ')';

        document.getElementById('pm-output').innerHTML =
          '<div class="kv-grid" style="margin-bottom:0.85rem;">' +
          '<div class="kv-item"><span>Giá trị f(x₀, y₀)</span><strong>' + MR.fmt(r.z0, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Gradient ∇f(P₀)</span><strong>(' + MR.fmt(r.fx, 3) + ', ' + MR.fmt(r.fy, 3) + ')</strong></div>' +
          '<div class="kv-item"><span>Tốc độ tăng max |∇f|</span><strong>' + MR.fmt(r.gradNorm, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Đạo hàm hướng df/ds</span><strong>' + MR.fmt(r.dirDeriv, 4) + '</strong></div>' +
          '</div>' +
          '<div class="result-block"><h3>Phương trình mặt phẳng tiếp xúc tại P₀</h3>' +
          '<div class="math-scroll"><div class="math-eq">' + MR.escapeHTML(planeEq) + '</div></div>' +
          '<p style="margin:0.45rem 0 0; font-size:0.85rem; color:var(--text-muted);">Véc tơ pháp tuyến hướng lên: <strong>N = (' + MR.fmt(-r.fx, 3) + ', ' + MR.fmt(-r.fy, 3) + ', 1)</strong> · Biệt số Hessian: <strong>D = ' + MR.fmt(r.D, 3) + '</strong>.</p>' +
          '</div>';
      }

      [ix, iy, it].forEach((el) => el.addEventListener('input', update));
      update();
    }

    function drawGradCanvas(canvas, r) {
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
      const cx = w / 2, cy = h / 2;
      const scale = Math.min(w, h) / 4.4;
      const toX = (x) => cx + x * scale;
      const toY = (y) => cy - y * scale;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      // Draw subtle heatmap/contours on grid
      const step = 4;
      for (let px = 0; px < w; px += step) {
        for (let py = 0; py < h; py += step) {
          const x = (px - cx) / scale;
          const y = (cy - py) / scale;
          const val = r.surface.f(x, y);
          const band = Math.abs(val - r.z0);
          if (band < 0.04) {
            ctx.fillStyle = palette.green;
            ctx.globalAlpha = 0.55;
            ctx.fillRect(px, py, step, step);
          } else {
            const mod = Math.abs(((val * 2.5) % 1 + 1) % 1 - 0.5);
            if (mod < 0.045) {
              ctx.fillStyle = palette.rule;
              ctx.globalAlpha = 0.65;
              ctx.fillRect(px, py, step - 1, step - 1);
            }
          }
        }
      }
      ctx.globalAlpha = 1;

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
      ctx.stroke();

      const p0x = toX(r.x0), p0y = toY(r.y0);
      // Unit direction vector u
      drawVec2D(ctx, p0x, p0y, toX(r.x0 + r.ux * 0.8), toY(r.y0 + r.uy * 0.8), palette.blue, 'u');
      // Gradient vector
      if (r.gradNorm > 1e-4) {
        const gScale = Math.min(1.0, 0.75 / Math.max(0.5, r.gradNorm));
        drawVec2D(ctx, p0x, p0y, toX(r.x0 + r.fx * gScale), toY(r.y0 + r.fy * gScale), palette.red, '∇f');
      }

      ctx.fillStyle = palette.ink;
      ctx.beginPath();
      ctx.arc(p0x, p0y, 5, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = palette.muted;
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.fillText(r.surface.expr + ' · đường mức xanh qua P₀', 12, 18, w - 24);
    }

    paint();
  }

  /* =====================================================================
     VIEW 3B: TOOL 2 — MULTIPLE INTEGRALS (CARTESIAN, POLAR, CYL, SPH)
     (#/tools/svd)
     ===================================================================== */
  function renderSvdTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Tích phân bội &amp; Đổi biến</strong>';

    const PRESETS = {
      cart_rect: { label: 'Chữ nhật Descartes', aLabel: 'Cạnh a', bLabel: 'Cạnh b', aMin: 0.5, aMax: 3, bMin: 0.5, bMax: 3, a: 2.0, b: 1.5, scene3d: 'ellipsoid', formula: '∬_{[0,a]×[0,b]} (1 + x + y) dx dy' },
      polar_paraboloid: { label: 'Cực (r dr dθ)', aLabel: 'Bán kính R', bLabel: 'Góc quét (°)', aMin: 0.5, aMax: 2.5, bMin: 90, bMax: 360, a: 1.5, b: 360, scene3d: 'pancake', formula: '∬_{r ≤ R} (x² + y²) dA = πR⁴/2' },
      cyl_cone: { label: 'Tọa độ trụ', aLabel: 'Bán kính R', bLabel: 'Chiều cao H', aMin: 0.5, aMax: 2.5, bMin: 0.5, bMax: 4, a: 1.5, b: 2.5, scene3d: 'pancake', formula: '∭_{nón} r dr dθ dz = ⅓ πR²H' },
      sph_ball: { label: 'Tọa độ cầu', aLabel: 'Bán kính R', bLabel: 'Góc mở φ₀ (°)', aMin: 0.5, aMax: 2.5, bMin: 30, bMax: 180, a: 1.5, b: 90, scene3d: 'needle', formula: '∭ ρ² sin φ dρ dφ dθ = (2π/3)R³(1 − cos φ₀)' }
    };

    let presetKey = PRESETS[presetParam] ? presetParam : 'polar_paraboloid';
    let paramA = PRESETS[presetKey].a;
    let paramB = PRESETS[presetKey].b;

    function clearTool3D() {
      activeLesson3D?.destroy();
      activeLesson3D = null;
      activePlot = null;
      plotResize.disconnect();
    }

    function paint() {
      clearTool3D();
      const cfg = PRESETS[presetKey];
      appContent.innerHTML =
        toolTabsHTML('svd') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Tích phân bội &amp; Đổi biến trụ / cầu</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">So sánh kết quả giải tích với xấp xỉ Riemann và quan sát yếu tố Jacobian |J|.</p>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Chọn miền lấy tích phân</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.9rem;">' +
        Object.keys(PRESETS).map((k) =>
          '<button type="button" class="btn btn-sm ' + (presetKey === k ? 'btn-primary' : 'btn-secondary') + '" data-int-preset="' + k + '">' + MR.escapeHTML(PRESETS[k].label) + '</button>'
        ).join('') +
        '</div>' +

        '<label style="display:grid; gap:0.25rem; margin-bottom:0.8rem; font-size:0.88rem; font-weight:700;">' +
        '<span>' + MR.escapeHTML(cfg.aLabel) + ': <output id="int-a-val" class="tabular">' + MR.fmt(paramA, 2) + '</output></span>' +
        '<input id="int-a" type="range" min="' + cfg.aMin + '" max="' + cfg.aMax + '" step="0.1" value="' + paramA + '">' +
        '</label>' +
        '<label style="display:grid; gap:0.25rem; margin-bottom:0.95rem; font-size:0.88rem; font-weight:700;">' +
        '<span>' + MR.escapeHTML(cfg.bLabel) + ': <output id="int-b-val" class="tabular">' + MR.fmt(paramB, 1) + '</output></span>' +
        '<input id="int-b" type="range" min="' + cfg.bMin + '" max="' + cfg.bMax + '" step="' + (cfg.bMax > 10 ? 5 : 0.1) + '" value="' + paramB + '">' +
        '</label>' +

        '<div class="callout callout-info" style="margin:0;"><strong>Công thức:</strong> <span class="math-mono">' + MR.escapeHTML(cfg.formula) + '</span></div>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Mô hình 3D miền lấy tích phân &amp; Kết quả</h2>' +
        '<div style="height:260px; border-radius:var(--radius-sm); overflow:hidden; border:1px solid var(--border); margin-bottom:0.85rem;"><canvas id="svd-canvas" style="width:100%; height:100%; display:block;" role="img" aria-label="Mô hình 3D miền lấy tích phân bội"></canvas></div>' +
        '<div id="svd-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      const c3d = document.getElementById('svd-canvas');
      if (c3d && M3D) {
        activeLesson3D = M3D.mount(c3d, { scene: 'svd3d', preset: cfg.scene3d, autoRotate: true, interactive: true });
      }

      appContent.querySelectorAll('[data-int-preset]').forEach((btn) => {
        btn.addEventListener('click', () => {
          presetKey = btn.dataset.intPreset;
          paramA = PRESETS[presetKey].a;
          paramB = PRESETS[presetKey].b;
          paint();
        });
      });

      const ia = document.getElementById('int-a');
      const ib = document.getElementById('int-b');

      function update() {
        paramA = Number(ia.value);
        paramB = Number(ib.value);
        document.getElementById('int-a-val').textContent = MR.fmt(paramA, 2);
        document.getElementById('int-b-val').textContent = MR.fmt(paramB, cfg.bMax > 10 ? 0 : 2);
        const res = ME.computeMultipleIntegral(presetKey, paramA, paramB);
        const err = Math.abs(res.exact - res.num);

        document.getElementById('svd-output').innerHTML =
          '<div class="kv-grid" style="margin-bottom:0.75rem;">' +
          '<div class="kv-item"><span>Giá trị giải tích chính xác</span><strong>' + MR.fmt(res.exact, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Xấp xỉ tổng Riemann</span><strong>' + MR.fmt(res.num, 4) + '</strong></div>' +
          '<div class="kv-item"><span>Nhân tử Jacobian |J|</span><strong>' + MR.escapeHTML(res.jacobian) + '</strong></div>' +
          '<div class="kv-item"><span>Diện tích miền chiếu</span><strong>' + MR.fmt(res.area, 3) + '</strong></div>' +
          '</div>' +
          '<div class="callout callout-ok" style="margin:0;"><strong>' + MR.escapeHTML(res.label) + '</strong><br>Sai khác giữa giải tích và lưới Riemann: <span class="math-mono">' + err.toExponential(2) + '</span>.</div>';
      }

      [ia, ib].forEach((el) => el.addEventListener('input', update));
      update();
    }

    paint();
  }

  /* =====================================================================
     VIEW 3C: TOOL 3 — FREE EXTREMA & LAGRANGE MULTIPLIERS (#/tools/symmetric)
     ===================================================================== */
  function renderSymmetricTool(presetParam) {
    breadcrumbEl.innerHTML = 'MathHelp / Công cụ / <strong>Cực trị tự do &amp; Lagrange</strong>';

    let mode = presetParam === 'lagrange_circle' ? 'lagrange' : 'free';
    let a = 1, b = 0, c = 1;
    let p = 1, q = 2, r = 1;

    if (presetParam === 'free_saddle') { a = -1; b = 0; c = 1; }
    else if (presetParam === 'free_zero') { a = 1; b = 2; c = 1; }

    function clearTool3D() {
      activeLesson3D?.destroy();
      activeLesson3D = null;
      activePlot = null;
      plotResize.disconnect();
    }

    function paint() {
      clearTool3D();
      appContent.innerHTML =
        toolTabsHTML('symmetric') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">' +
        '<div>' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Cực trị tự do &amp; Nhân tử Lagrange</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Phân loại điểm dừng bằng biệt số D = AC − B² hoặc tối ưu hàm f trên đường tròn x² + y² = r².</p>' +
        '</div>' +
        '<div style="display:flex; gap:0.4rem;">' +
        '<button type="button" class="btn btn-sm ' + (mode === 'free' ? 'btn-primary' : 'btn-secondary') + '" id="ext-mode-free">Cực trị tự do</button>' +
        '<button type="button" class="btn btn-sm ' + (mode === 'lagrange' ? 'btn-primary' : 'btn-secondary') + '" id="ext-mode-lag">Nhân tử Lagrange</button>' +
        '</div>' +
        '</div>' +
        '</div>' +

        '<div class="tool-grid">' +
        '<div class="card">' +
        (mode === 'free'
          ? '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Hàm bậc hai f(x, y) = ax² + bxy + cy²</h2>' +
            '<div style="display:flex; flex-wrap:wrap; gap:0.4rem; margin-bottom:0.85rem;">' +
            '<button type="button" class="btn btn-secondary btn-sm" data-ext-preset="min">Cực tiểu (x² + y²)</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-ext-preset="max">Cực đại (−x² − y²)</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-ext-preset="saddle">Yên ngựa (y² − x²)</button>' +
            '<button type="button" class="btn btn-secondary btn-sm" data-ext-preset="zero">Suy biến (D = 0)</button>' +
            '</div>' +
            '<label style="display:grid; gap:0.2rem; margin-bottom:0.7rem; font-weight:700; font-size:0.88rem;"><span>Hệ số a: <output id="ea-v">' + a + '</output></span><input id="ea" type="range" min="-3" max="3" step="0.5" value="' + a + '"></label>' +
            '<label style="display:grid; gap:0.2rem; margin-bottom:0.7rem; font-weight:700; font-size:0.88rem;"><span>Hệ số b: <output id="eb-v">' + b + '</output></span><input id="eb" type="range" min="-4" max="4" step="0.5" value="' + b + '"></label>' +
            '<label style="display:grid; gap:0.2rem; margin-bottom:0.7rem; font-weight:700; font-size:0.88rem;"><span>Hệ số c: <output id="ec-v">' + c + '</output></span><input id="ec" type="range" min="-3" max="3" step="0.5" value="' + c + '"></label>'
          : '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Tối ưu f = px² + qy² trên x² + y² = r²</h2>' +
            '<p style="font-size:0.85rem; color:var(--text-muted); margin:0 0 0.8rem;">Mặc định khớp Ví dụ 2 Bài 6: f = x² + 2y² trên đường tròn x² + y² = 1.</p>' +
            '<label style="display:grid; gap:0.2rem; margin-bottom:0.7rem; font-weight:700; font-size:0.88rem;"><span>Hệ số p: <output id="lp-v">' + p + '</output></span><input id="lp" type="range" min="0.5" max="4" step="0.5" value="' + p + '"></label>' +
            '<label style="display:grid; gap:0.2rem; margin-bottom:0.7rem; font-weight:700; font-size:0.88rem;"><span>Hệ số q: <output id="lq-v">' + q + '</output></span><input id="lq" type="range" min="0.5" max="4" step="0.5" value="' + q + '"></label>' +
            '<label style="display:grid; gap:0.2rem; margin-bottom:0.7rem; font-weight:700; font-size:0.88rem;"><span>Bán kính r: <output id="lr-v">' + r + '</output></span><input id="lr" type="range" min="0.5" max="2" step="0.1" value="' + r + '"></label>'
        ) +
        '<div style="height:210px; border-radius:var(--radius-sm); overflow:hidden; border:1px solid var(--border); margin-top:0.85rem;"><canvas id="ext-3d-canvas" style="width:100%; height:100%; display:block;" role="img" aria-label="Mô hình 3D cực trị và Lagrange"></canvas></div>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Đường mức &amp; Kết luận</h2>' +
        '<div class="tool-canvas-box"><canvas id="sym-canvas" role="img" aria-label="Biểu đồ đường mức của hàm mục tiêu và ràng buộc"></canvas></div>' +
        '<div id="sym-output" aria-live="polite"></div>' +
        '</div>' +
        '</div>';

      document.getElementById('ext-mode-free').addEventListener('click', () => { mode = 'free'; paint(); });
      document.getElementById('ext-mode-lag').addEventListener('click', () => { mode = 'lagrange'; paint(); });

      const c3d = document.getElementById('ext-3d-canvas');
      if (c3d && M3D) {
        activeLesson3D = M3D.mount(c3d, { scene: 'quadratic3d', preset: mode === 'free' && a < 0 && c > 0 ? 'saddle' : 'spd', autoRotate: true, interactive: true });
      }

      if (mode === 'free') {
        appContent.querySelectorAll('[data-ext-preset]').forEach((btn) => {
          btn.addEventListener('click', () => {
            const k = btn.dataset.extPreset;
            if (k === 'min') { a = 1; b = 0; c = 1; }
            else if (k === 'max') { a = -1; b = 0; c = -1; }
            else if (k === 'saddle') { a = -1; b = 0; c = 1; }
            else { a = 1; b = 2; c = 1; }
            paint();
          });
        });

        const ea = document.getElementById('ea');
        const eb = document.getElementById('eb');
        const ec = document.getElementById('ec');

        function updateFree() {
          a = Number(ea.value); b = Number(eb.value); c = Number(ec.value);
          document.getElementById('ea-v').textContent = a;
          document.getElementById('eb-v').textContent = b;
          document.getElementById('ec-v').textContent = c;
          const res = ME.analyzeQuadraticExtrema(a, b, c);
          renderPlot('sym-canvas', drawExtCanvas, { mode: 'free', a, b, c });
          const cls = res.badge === 'ok' ? 'callout-ok' : res.badge === 'err' ? 'callout-err' : 'callout-warn';
          document.getElementById('sym-output').innerHTML =
            '<div class="callout ' + cls + '"><div class="callout-title">' + MR.escapeHTML(res.kind) + '</div>Điểm dừng (0, 0) · <strong>D = AC − B² = ' + MR.fmt(res.D, 3) + '</strong></div>' +
            '<div class="kv-grid">' +
            '<div class="kv-item"><span>A = fₓₓ</span><strong>' + MR.fmt(res.A, 2) + '</strong></div>' +
            '<div class="kv-item"><span>B = fₓᵧ</span><strong>' + MR.fmt(res.B, 2) + '</strong></div>' +
            '<div class="kv-item"><span>C = fᵧᵧ</span><strong>' + MR.fmt(res.C, 2) + '</strong></div>' +
            '<div class="kv-item"><span>D = AC − B²</span><strong>' + MR.fmt(res.D, 2) + '</strong></div>' +
            '</div>';
        }
        [ea, eb, ec].forEach((el) => el.addEventListener('input', updateFree));
        updateFree();
      } else {
        const lp = document.getElementById('lp');
        const lq = document.getElementById('lq');
        const lr = document.getElementById('lr');

        function updateLag() {
          p = Number(lp.value); q = Number(lq.value); r = Number(lr.value);
          document.getElementById('lp-v').textContent = p;
          document.getElementById('lq-v').textContent = q;
          document.getElementById('lr-v').textContent = MR.fmt(r, 1);
          const res = ME.analyzeLagrangeEllipse(p, q, r);
          renderPlot('sym-canvas', drawExtCanvas, { mode: 'lagrange', p, q, r, maxVal: res.maxVal, minVal: res.minVal });
          document.getElementById('sym-output').innerHTML =
            '<div class="callout callout-ok"><div class="callout-title">GTLN = ' + MR.fmt(res.maxVal, 3) + ' · GTNN = ' + MR.fmt(res.minVal, 3) + '</div>Ràng buộc x² + y² = ' + MR.fmt(r * r, 2) + ' có ∇g = (2x, 2y) ≠ 0 trên toàn đường tròn.</div>' +
            '<div class="kv-grid">' +
            res.candidates.map((pt) =>
              '<div class="kv-item"><span>' + pt.label + '(' + MR.fmt(pt.x, 1) + ', ' + MR.fmt(pt.y, 1) + ')</span><strong>f = ' + MR.fmt(pt.val, 2) + ' (λ = ' + MR.fmt(pt.lam, 1) + ')</strong></div>'
            ).join('') +
            '</div>';
        }
        [lp, lq, lr].forEach((el) => el.addEventListener('input', updateLag));
        updateLag();
      }
    }

    function drawExtCanvas(canvas, info) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const palette = document.documentElement.dataset.theme === 'dark' ? darkPlot : lightPlot;
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width, h = rect.height;
      const cx = w / 2, cy = h / 2;
      const scale = Math.min(w, h) / 4.6;
      const toX = (x) => cx + x * scale;
      const toY = (y) => cy - y * scale;

      ctx.fillStyle = palette.paper;
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = palette.axis;
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(0, cy); ctx.lineTo(w, cy);
      ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
      ctx.stroke();

      if (info.mode === 'free') {
        const step = 4;
        for (let px = 0; px < w; px += step) {
          for (let py = 0; py < h; py += step) {
            const x = (px - cx) / scale, y = (cy - py) / scale;
            const val = info.a * x * x + info.b * x * y + info.c * y * y;
            const mod = Math.abs(((val * 1.4) % 1 + 1) % 1 - 0.5);
            if (mod < 0.045) {
              ctx.fillStyle = val >= 0 ? palette.green : palette.red;
              ctx.globalAlpha = 0.65;
              ctx.fillRect(px, py, step - 1, step - 1);
            }
          }
        }
        ctx.globalAlpha = 1;
        ctx.fillStyle = palette.ink;
        ctx.beginPath(); ctx.arc(cx, cy, 4.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Đường mức (xanh: z > 0, đỏ: z < 0)', 12, 18, w - 24);
      } else {
        // Draw constraint circle and tangent ellipses for minVal & maxVal
        [info.minVal, info.maxVal].forEach((val, idx) => {
          ctx.strokeStyle = idx === 0 ? palette.green : palette.red;
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          for (let i = 0; i <= 120; i++) {
            const t = (i / 120) * Math.PI * 2;
            const x = Math.sqrt(val / info.p) * Math.cos(t);
            const y = Math.sqrt(val / info.q) * Math.sin(t);
            if (i === 0) ctx.moveTo(toX(x), toY(y));
            else ctx.lineTo(toX(x), toY(y));
          }
          ctx.closePath();
          ctx.stroke();
        });

        ctx.strokeStyle = palette.blue;
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, info.r * scale, 0, Math.PI * 2);
        ctx.stroke();

        ctx.fillStyle = palette.muted;
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Xanh dương: x² + y² = r² · Đỏ: f = max · Xanh lá: f = min', 12, 18, w - 24);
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
    if (lessonParam && ['3', '6', '8', '12'].includes(String(lessonParam))) {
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
        { k: '3', label: 'Bài 3 (4)' },
        { k: '6', label: 'Bài 6 (4)' },
        { k: '8', label: 'Bài 8 (4)' },
        { k: '12', label: 'Bài 12 (4)' }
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
      { title: 'Công cụ: Đạo hàm riêng, Gradient & Tiếp diện', sub: 'Bài 2–3 · Mặt cong z = f(x, y), ∇f, đạo hàm theo hướng', href: '#/tools/projection', badge: 'Công cụ' },
      { title: 'Công cụ: Tích phân bội & Đổi biến trụ/cầu', sub: 'Bài 7–10 · Descartes, cực r dr dθ, trụ & cầu ρ² sin φ', href: '#/tools/svd', badge: 'Công cụ' },
      { title: 'Công cụ: Cực trị tự do & Nhân tử Lagrange', sub: 'Bài 5–6 · Biệt số D = AC − B² & tối ưu trên x² + y² = r²', href: '#/tools/symmetric', badge: 'Công cụ' },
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
