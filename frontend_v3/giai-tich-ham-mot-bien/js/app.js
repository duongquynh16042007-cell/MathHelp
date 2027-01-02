/* ==========================================================================
   MathHelp — Study Workspace SPA Controller (app.html)
   Hash Router, Lesson Reader, 3 Interactive Calculus Labs,
   Practice Engine (with Shuffling & Hints), and Local Progress Dashboard
   ========================================================================== */
(function () {
  'use strict';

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
      if (sessionUser.id !== Store.getCurrentUser().id) { location.replace('choose.html'); return; }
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
    if (switched) { location.replace('choose.html'); return; }
    else if (reader && appContent.dataset.view === 'lesson' && reader.showNotes !== Store.getSettings().showSlideNotes) {
      renderLessonDetail(reader.lessonId);
    } else renderSidebar();
  });
  const M3D = window.MathHelp3D;
  const LESSONS = window.MATHHELP_LESSONS || [];
  const QUIZZES = window.MATHHELP_QUIZZES || [];
  const CORE_IDS = [3, 7, 11, 13];
  let activeOverview3D = null;
  let activeLesson3D = null;
  let quickCheckToast;
  let lessonReadMode = 'steps'; // 'steps' (Algo Lab 3-column) | 'full' (full-article)
  const Reader = window.MathLessonReader;
  let reader = null;
  const openFolders = new Set(['ch1', 'tools']);

  const COURSE_CHAPTERS = [
    { id:'ch1', num:'01', label:'Chương 1', title:'Chương 1. Hàm số và giới hạn', ids:[1,2] },
    { id:'ch2', num:'02', label:'Chương 2', title:'Chương 2. Đạo hàm và ứng dụng', ids:[3,4,5] },
    { id:'ch3', num:'03', label:'Chương 3', title:'Chương 3. Phép tính tích phân', ids:[6,7,8] },
    { id:'ch4', num:'04', label:'Chương 4', title:'Chương 4. Đường cong và ứng dụng', ids:[9,10,11] },
    { id:'ch5', num:'05', label:'Chương 5', title:'Chương 5. Chuỗi số và chuỗi hàm', ids:[12,13] }
  ];

  function getChapterForLesson(lessonId) {
    return COURSE_CHAPTERS.find((ch) => ch.ids.includes(Number(lessonId))) || COURSE_CHAPTERS[0];
  }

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
        ...Object.entries(window.CALC_TOOLS).map(([key,label])=>({route:'/tools/'+key,label})),
        {route:'/practice',label:'Luyện tập ('+QUIZZES.length+' câu hỏi)'}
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
        '<p style="margin:0.4rem 0 0.85rem;">Thử xóa bộ lọc hoặc tìm từ khóa khác như “giới hạn”, “đạo hàm”, “tích phân”, “Taylor”.</p>' +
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
      '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:0.95rem;">' +
      '<a class="btn btn-primary" href="#/roadmap">Lộ trình học tập →</a>' +
      (sum.completed || sum.inProgress ? '<a class="btn btn-secondary" href="#/lesson/' + lastLesson.id + '">Học tiếp</a>' : "") +
      '</div>' +
      '</div>' +
      '<img class="continue-banner-art" src="assets/images/hero-3d-crystal.jpg" alt="Minh họa 3D Giải tích hàm một biến">' +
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
      '<canvas id="ov-3d-canvas" role="img" aria-label="Mô hình 3D tương tác Giải tích hàm một biến"></canvas>' +
      '</div>' +
      '<div class="overview-3d-info">' +
      '<h2>Mô hình 3D</h2>' +
      '<p id="ov-3d-caption">Quay nửa đường tròn quanh đường kính để tạo mặt cầu.</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;">' +
      '<button type="button" class="btn btn-primary btn-sm" data-ov-3d="sphere">Mặt cầu</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="cone">Khối nón</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="bowl">Paraboloid</button>' +
      '</div>' +
      '</div>' +
      '</section>' :
      '<h1 class="roadmap-title">Lộ trình học tập</h1>' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:1rem;">' +
      '<h2 style="margin:0; font-size:1.25rem;">Danh sách bài giảng</h2>' +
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
        scene: 'sphere',
        autoRotate: true,
        interactive: true
      });
      const ov3dCaption = document.getElementById('ov-3d-caption');
      const captions = {
        sphere:'Quay nửa đường tròn quanh đường kính để tạo mặt cầu.',
        cone:'Quay một tam giác vuông quanh một cạnh góc vuông để tạo khối nón.',
        bowl:'Quay cung y = x², 0 ≤ x ≤ 1, quanh trục Oy.'
      };
      const modelTabs = [...appContent.querySelectorAll('[data-ov-3d]')];
      modelTabs.forEach((btn, index) => {
        btn.setAttribute('aria-pressed', btn.classList.contains('btn-primary'));
        btn.addEventListener('click', () => {
          const sc = btn.dataset.ov3d;
          activeOverview3D.setScene(sc, sc === 'bowl' ? 'spd' : 'default');
          FX.enterPanel(ov3dCanvas, index - modelTabs.findIndex(b => b.classList.contains('btn-primary')));
          if (ov3dCaption) ov3dCaption.textContent = captions[sc] || '';
          modelTabs.forEach((b) => {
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
  function renderLessonDetail(lessonId) {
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

    const steps = Reader.buildSteps(lesson, state.settings.showSlideNotes);
    const codeLines = Reader.formulas(lesson);
    if (reader?.lessonId !== lesson.id || reader.userId !== sessionUser.id) {
      reader = { lessonId: lesson.id, userId: sessionUser.id, sectionId: steps[0].id, check: {} };
    }
    reader.showNotes = state.settings.showSlideNotes;
    // When notes are disabled while open, continue at the following section.
    if (reader.sectionId === 'sec-cautions' && !reader.showNotes) reader.sectionId = 'sec-mistakes';
    let activeStepIndex = Math.max(0, steps.findIndex(step => step.id === reader.sectionId));
    const chapter = getChapterForLesson(lesson.id);

    const instructorBanner =
      state.role === 'instructor' && steps.some(step => step.id === 'sec-cautions')
        ? '<div class="callout callout-warn" style="margin:0 0 8px;">' +
          '<div class="callout-title">Chế độ Giảng viên: ' + lesson.cautions.length + ' lưu ý đối chiếu tài liệu</div>' +
          'Xem mục “Lưu ý khi đọc tài liệu”.' +
          '</div>'
        : '';

    const fullArticleHTML = lessonReadMode === 'full' &&
      '<div class="al-full-article">' +
      steps.map(step => Reader.sectionHTML(step, true)).join('') +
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
          steps.map((st, i) => '<button type="button" class="tree-item" data-scroll-to="' + st.id + '"><span class="tabular">' + (i + 1) + '. ' + MR.escapeHTML(Reader.navigationTitle(st)) + '</span></button>').join('') +
          '</div>' +
          '</article>') +

      '<section class="al-code-card" aria-label="Công thức cốt lõi">' +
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
            '<span>' + MR.escapeHTML(line.text) + '</span>' +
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
      '<a class="btn btn-secondary btn-sm" href="' + ('#/practice?lesson=' + lesson.id) + '">' + ('Bài tập ' + MR.escapeHTML(lesson.code)) + '</a>' +
      '</div>' +
      '</section>' +
      '</aside>' +
      '</div>';

    // Keep the in-progress self-check only for this lesson and user.
    function bindQuickCheck() {
      if (!lesson.quickCheck) return;
      const qc = lesson.quickCheck;
      const answer = reader.check;
      const hintButton = document.getElementById('btn-qc-hint');
      const hintBox = document.getElementById('qc-hint-box');
      const feedback = document.getElementById('qc-feedback');
      const checkButton = document.getElementById('btn-qc-check');
      const options = appContent.querySelectorAll('input[name="lesson-qc"]');

      function updateHint() {
        hintBox.hidden = !answer.hint;
        hintButton.setAttribute('aria-expanded', String(!!answer.hint));
        hintButton.textContent = answer.hint ? 'Ẩn gợi ý' : 'Xem gợi ý';
      }

      function updateFeedback(announce) {
        feedback.replaceChildren();
        if (!answer.checked) return;
        const picked = qc.options.find(o => o.id === answer.value);
        if (!picked) {
          feedback.innerHTML = '<div class="callout callout-warn" style="margin:0;">Hãy chọn một phương án trước khi kiểm tra.</div>';
          return;
        }
        const result = picked.correct ? 'Chính xác!' : 'Chưa đúng.';
        feedback.innerHTML = '<div class="callout ' + (picked.correct ? 'callout-ok' : 'callout-err') +
          '" style="margin:0;"><strong>' + result + '</strong> ' + MR.escapeHTML(qc.explanation) + '</div>';
        if (announce && picked.correct && FX) {
          FX.burst();
          quickCheckToast = FX.toast(result, 'success');
        }
      }

      options.forEach(input => {
        input.checked = input.value === answer.value;
        input.addEventListener('change', () => {
          quickCheckToast?.remove();
          answer.value = input.value;
          answer.checked = false;
          updateFeedback(false);
        });
      });
      hintButton.addEventListener('click', () => {
        answer.hint = !answer.hint;
        updateHint();
      });
      checkButton.addEventListener('click', () => {
        quickCheckToast?.remove();
        answer.checked = true;
        updateFeedback(true);
      });
      updateHint();
      updateFeedback(false);
    }

    function selectSection(id) {
      reader.sectionId = id;
      appContent.querySelectorAll('[data-code-ln]').forEach(line => {
        line.classList.toggle('is-focus', codeLines[Number(line.dataset.codeLn)].targets.includes(id));
      });
      appContent.querySelectorAll('[data-scroll-to]').forEach(btn => {
        if (btn.dataset.scrollTo === id) btn.setAttribute('aria-current', 'location');
        else btn.removeAttribute('aria-current');
      });
    }

    function goToSection(target) {
      target.tabIndex = -1;
      target.focus({preventScroll:true});
      target.scrollIntoView({block:'start', behavior:'instant'});
    }

    appContent.querySelectorAll('[data-set-status]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.setStatus === curStatus);
    });
    appContent.querySelectorAll('[data-read-mode]').forEach(btn => {
      btn.setAttribute('aria-pressed', btn.dataset.readMode === lessonReadMode);
      btn.addEventListener('click', () => {
        if (lessonReadMode === btn.dataset.readMode) return;
        lessonReadMode = btn.dataset.readMode;
        renderLessonDetail(lesson.id);
        // Keep the mode switch stationary while the new lesson panes appear.
        appContent.querySelector('.al-lesson-workspace').classList.remove('al-fresh');
        appContent.querySelectorAll('#lesson-lab, .al-stepper, .al-full-article, .al-step-card')
          .forEach(panel => FX.enterPanel(panel, lessonReadMode === 'full' ? 1 : -1));
        if (reader.sectionId === 'sec-objectives') {
          appContent.querySelector('.al-mode-btn.active').focus({preventScroll:true});
        } else {
          const section = lessonReadMode === 'full' ? document.getElementById(reader.sectionId) :
            document.getElementById('al-step-card');
          goToSection(section);
        }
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
        renderLessonDetail(lesson.id);
      });
    });

    FX.initReveal(appContent);
    if (lessonReadMode === 'full') {

      selectSection(steps[activeStepIndex].id);
      appContent.querySelectorAll('[data-scroll-to]').forEach(btn => {
        btn.addEventListener('click', () => {
          selectSection(btn.dataset.scrollTo);
          goToSection(document.getElementById(btn.dataset.scrollTo));
        });
      });
      const article = appContent.querySelector('.al-full-article');
      function rememberSection(event) {
        const section = event.target.closest('.lesson-section');
        if (section && section.id !== reader.sectionId) selectSection(section.id);
      }
      article.addEventListener('click', rememberSection);
      article.addEventListener('focusin', rememberSection);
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
            const label = MR.escapeHTML(Reader.navigationTitle(item));
            const cls = i === activeStepIndex ? 'active' : i < activeStepIndex ? 'done' : '';
            const conn = i < steps.length - 1
              ? '<span class="al-step-connector' + (i < activeStepIndex ? ' done' : '') + '" aria-hidden="true"></span>'
              : '';
            return (
              '<span class="al-step-node">' +
              '<button type="button" aria-label="Phần ' + (i + 1) + ': ' + label + '" class="al-step-circle ' + cls + '" data-jump-step="' + i + '" title="' + label + '" aria-current="' + (i === activeStepIndex ? 'step' : 'false') + '">' +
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
            if (targetIdx === activeStepIndex) return;
            const dir = targetIdx > activeStepIndex ? 'next' : 'prev';
            activeStepIndex = targetIdx;
            syncActiveStep(dir);
          });
        });

        const activeBtn = stepTrack.querySelector('.al-step-circle.active');
        if (activeBtn) stepTrack.scrollLeft += activeBtn.getBoundingClientRect().left - stepTrack.getBoundingClientRect().left + (activeBtn.offsetWidth - stepTrack.clientWidth) / 2;
      }

      quickCheckToast?.remove();
      selectSection(st.id);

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
          Reader.sectionHTML(st, false) +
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

        if (st.id === 'sec-quickcheck') bindQuickCheck();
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
    if (lessonParam && LESSONS.some(l=>String(l.id)===String(lessonParam))) {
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
        {k:'all',label:'Tất cả ('+QUIZZES.length+')'},
        ...LESSONS.map(l=>({k:String(l.id),label:l.code}))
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
      ...Object.entries(window.CALC_TOOLS).map(([key,title])=>({title,sub:'Phòng thí nghiệm',href:'#/tools/'+key,badge:'Công cụ'})),
      {title:'Ngân hàng '+QUIZZES.length+' bài tập tự kiểm tra',sub:'Trắc nghiệm có gợi ý và lời giải',href:'#/practice',badge:'Luyện tập'}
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
    const navTabs = [...document.querySelectorAll('[data-top-tab]')];
    const oldTab = navTabs.findIndex(tab => tab.classList.contains('active'));
    const oldTool = [...appContent.querySelectorAll('.tool-tab-link')].findIndex(tab => tab.classList.contains('active'));

    if (segments[0] === 'lesson' && segments[1]) {
      renderLessonDetail(Number(segments[1]));
    } else if (segments[0] === 'tools') {
      const tool = segments[1];
      breadcrumbEl.innerHTML='MathHelp / Công cụ / <strong>'+window.CALC_TOOLS[tool]+'</strong>';
      activeLesson3D=window.MathLab.mountTool(appContent,tool,Number(params.get('preset')));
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
    const newTab = navTabs.findIndex(tab => tab.classList.contains('active'));
    if (event && oldTab >= 0 && oldTab !== newTab) {
      // The question cards already animate independently as they enter the viewport.
      for (const panel of appContent.children) {
        if (!panel.classList.contains('quiz-item-card')) FX.enterPanel(panel, newTab - oldTab);
      }
    } else if (event && oldTool >= 0 && segments[0] === 'tools') {
      const newTool = [...appContent.querySelectorAll('.tool-tab-link')].findIndex(tab => tab.classList.contains('active'));
      FX.enterPanel(appContent.querySelector('.tool-grid'), newTool - oldTool);
    }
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
    if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'canvas') return;
    if (e.key === 'ArrowRight') {
      const nextBtn = document.getElementById('al-next-arrow');
      if (nextBtn && !nextBtn.disabled) { e.preventDefault(); nextBtn.click(); }
    } else if (e.key === 'ArrowLeft') {
      const prevBtn = document.getElementById('al-prev-arrow');
      if (prevBtn && !prevBtn.disabled) { e.preventDefault(); prevBtn.click(); }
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
