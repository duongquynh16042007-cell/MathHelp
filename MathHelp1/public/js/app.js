/* ==========================================================================
   MathHelp — Study Workspace SPA Controller (app.html)
   Hash Router, Lesson Reader, 3 Interactive Linear Algebra Calculators,
   Practice Engine (with Shuffling & Hints), and Progress Dashboard
   ========================================================================== */
(function () {
  'use strict';

  const ME = window.MathEngine;
  const MR = window.MathRender;
  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  const M3D = window.MathHelp3D;
  const LESSONS = window.MATHHELP_LESSONS || [];
  let QUIZZES = []; // tải từ máy chủ khi mở trang Luyện tập (không kèm đáp án)
  const CORE_IDS = [9, 10, 11, 13];
  let activeOverview3D = null;
  let activeLesson3D = null;
  let lessonReadMode = 'full'; // 'full' (đọc toàn bài, mặc định) | 'steps' (từng bước)
  let activeStepIndex = 0;
  let activeLessonRef = null;

  const { SUBJECTS, subjectOf, chapterOf } = window.MATHHELP_COURSE;
  const openFolders = new Set(SUBJECTS.flatMap((s) => s.chapters.map((ch) => ch.id)));
  let openSubjectId = null; // trang Tiến độ: môn đang mở trong sidebar; null = chỉ hiện tên các môn
  let sidebarPath = null;
  const LessonKit = window.MathHelpLessonKit;
  /** Công cụ tính riêng của từng môn. Môn không có công cụ thì phần Tiện ích hiện đồ thị của các bài trong môn. */
  const SUBJECT_TOOLS = {
    dstt: [
      { route: '/tools/projection', label: 'Phép chiếu & Bình phương tối thiểu' },
      { route: '/tools/svd', label: 'SVD & Giả nghịch đảo A⁺' },
      { route: '/tools/symmetric', label: 'Đối xứng, Cholesky & Chuẩn' }
    ]
  };
  /** "XSTK Bài 3" → "Bài 3": dùng ở nơi đã ghi rõ tên môn. */
  const codeInSubject = (lesson) => lesson.code.slice(lesson.code.indexOf('Bài'));

  const appContent = document.getElementById('app-content');
  const breadcrumbEl = document.getElementById('app-breadcrumb');
  const sidebarEl = document.getElementById('app-sidebar');
  const overlayEl = document.getElementById('sidebar-overlay');
  const menuBtn = document.getElementById('btn-menu-open');
  const searchInput = document.getElementById('global-search');
  const syncPill = document.getElementById('sync-status-pill');
  const sideProgressMini = document.getElementById('side-progress-mini');

  let overviewFilter = 'all';
  let overviewSubject = 'all';
  let currentSearchQuery = '';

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
    const raw = (window.location.hash || '#/overview').slice(1); // remove '#'
    const [pathPart, queryPart] = raw.split('?');
    const params = new URLSearchParams(queryPart || '');
    const segments = pathPart.split('/').filter(Boolean);
    return { path: '/' + segments.join('/'), segments, params };
  }

  /** Tài khoản khách chỉ mở được một bài. Đây là khóa ở giao diện; máy chủ tự chặn mọi yêu cầu ghi của khách. */
  const GUEST_ROUTE = '/lesson/' + Store.GUEST_LESSON_ID;
  const isBlocked = (path) => Store.isGuestAccount() && path !== GUEST_ROUTE;

  function statusLabel(st) {
    if (st === 'completed') return { text: 'Đã hoàn thành', cls: 'pill-emerald', dot: 'done' };
    if (st === 'in_progress') return { text: 'Đang học', cls: 'pill-amber', dot: 'in-progress' };
    return { text: 'Chưa học', cls: 'pill-muted', dot: '' };
  }

  function closeMobileSidebar() {
    sidebarEl.classList.remove('open');
    overlayEl.classList.remove('show');
    menuBtn.setAttribute('aria-expanded', 'false');
  }

  function openMobileSidebar() {
    sidebarEl.classList.add('open');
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
  const graphLessonsOf = (subject) => subject.ids.map((id) => LESSONS.find((l) => l.id === id)).filter((l) => l && l.figure);

  /** Tiện ích chỉ gồm công cụ hoặc đồ thị của môn đang học. */
  function renderToolLinks(subject) {
    const link = (item) => '<a href="#' + item.route + '">' + MR.escapeHTML(item.label) + '</a>';
    const tools = SUBJECT_TOOLS[subject.id];
    const graphs = graphLessonsOf(subject).map((l) => ({ route: '/tools/graphs/' + l.id, label: codeInSubject(l) + '. ' + l.shortTitle }));
    document.getElementById('tools-menu').innerHTML =
      '<div class="al-nav-pop-title">' + (tools ? 'Công cụ' : 'Đồ thị') + ' · ' + MR.escapeHTML(subject.name) + '</div>' +
      (tools || graphs).map(link).join('');
    document.getElementById('side-nav').innerHTML =
      [{ route: '/practice', label: 'Luyện tập' }].concat(tools || { route: graphs[0].route, label: 'Đồ thị của môn' }).map(link).join('');
  }

  function renderSidebar() {
    const treeRoot = document.getElementById('sidebar-tree-root');
    const route = parseRoute();
    const sum = Store.getSummary(LESSONS.length, CORE_IDS, Store.TOTAL_QUIZZES);

    // Update top nav active tab
    const activeTab =
      route.segments[0] === 'lesson'
        ? 'lesson'
        : route.segments[0] === 'tools'
        ? 'tools'
        : route.segments[0] === 'practice'
        ? 'practice'
        : 'overview';

    document.querySelectorAll('[data-top-tab]').forEach((a) => {
      a.classList.toggle('active', a.dataset.topTab === activeTab);
    });

    // Môn đang học: theo bài hoặc đồ thị đang mở, theo môn của công cụ, còn lại theo bài học gần nhất.
    const isGraph = activeTab === 'tools' && route.segments[1] === 'graphs';
    const lessonId = activeTab === 'lesson' ? route.segments[1] : isGraph ? route.segments[2] : sum.lastLessonId;
    const subject = activeTab === 'tools' && !isGraph ? SUBJECTS.find((s) => s.id === 'dstt') : subjectOf(lessonId);
    renderToolLinks(subject);
    document.querySelectorAll('#tools-menu a, #side-nav a').forEach((a) => {
      if (a.getAttribute('href') === '#' + route.path) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    // Keep "Học bài" link pointing to last visited lesson
    const learnTab = document.querySelector('[data-top-tab="lesson"]');
    if (learnTab) learnTab.href = '#/lesson/' + sum.lastLessonId;

    if (treeRoot) {
      // Đang học, luyện tập hay dùng tiện ích thì chỉ hiện môn đang học; trang Tiến độ hiện đủ các môn để chọn.
      const current = activeTab === 'overview' ? null : subject;
      // Vừa chuyển sang một bài: mở chương chứa bài đó. Vẽ lại tại chỗ thì giữ nguyên lựa chọn của người học.
      const pathChanged = route.path !== sidebarPath;
      sidebarPath = route.path;
      if (activeTab === 'lesson' && pathChanged) openFolders.add(chapterOf(lessonId).id);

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
              '<span class="tree-item-text">' + MR.escapeHTML(codeInSubject(les) + '. ' + les.shortTitle) + '</span>' +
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

      const lessonsOf = (ids) => ids.map((id) => LESSONS.find((l) => l.id === id)).filter(Boolean);
      const subjectBodyHTML = (subject) => subject.chapters.map((ch) => {
        const items = lessonsOf(ch.ids);
        return makeFolder(ch.id, ch.title, doneCount(items) + '/' + items.length, makeLessonRows(items));
      }).join('');
      const subjectStat = (subject) => {
        const all = lessonsOf(subject.ids);
        return '<span class="tree-folder-stat">' + doneCount(all) + '/' + all.length + '</span>';
      };
      const allSubjectsHTML = () => SUBJECTS.map((subject) => {
        const isOpen = subject.id === openSubjectId;
        return (
          '<button type="button" class="tree-subject tree-subject-btn" data-subject-id="' + subject.id + '"' +
          ' aria-expanded="' + isOpen + '" aria-controls="tree-subject-' + subject.id + '">' +
          '<span class="tree-folder-left"><span class="tree-chev" aria-hidden="true">▸</span>' +
          '<span class="tree-folder-label">' + MR.escapeHTML(subject.name) + '</span></span>' +
          subjectStat(subject) + '</button>' +
          '<div id="tree-subject-' + subject.id + '" class="tree-subject-body"' + (isOpen ? '' : ' hidden') + '>' +
          subjectBodyHTML(subject) +
          '</div>'
        );
      }).join('');

      treeRoot.innerHTML = current
        ? '<div class="tree-subject tree-subject-current" data-subject-id="' + current.id + '">' +
          '<span>' + MR.escapeHTML(current.name) + '</span>' + subjectStat(current) + '</div>' +
          '<div class="tree-subject-body">' + subjectBodyHTML(current) + '</div>'
        : allSubjectsHTML();
      document.getElementById('side-lesson-count').textContent = (current ? current.ids.length : LESSONS.length) + ' bài';

      const subjectBtns = treeRoot.querySelectorAll('.tree-subject-btn');
      subjectBtns.forEach((btn) => {
        btn.addEventListener('click', () => {
          openSubjectId = openSubjectId === btn.dataset.subjectId ? null : btn.dataset.subjectId;
          subjectBtns.forEach((other) => {
            const isOpen = other.dataset.subjectId === openSubjectId;
            other.setAttribute('aria-expanded', String(isOpen));
            document.getElementById(other.getAttribute('aria-controls')).hidden = !isOpen;
          });
          btn.scrollIntoView({ block: 'nearest' }); // môn phía trên vừa đóng có thể đẩy nút ra ngoài khung
        });
      });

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

    if (sideProgressMini) sideProgressMini.textContent = sum.completed + ' / ' + sum.totalLessons;
    const progressBar = document.getElementById('side-progress-bar');
    if (progressBar) progressBar.style.width = sum.pct + '%';
    if (syncPill) {
      syncPill.textContent = sum.canSave ? 'Tiến độ được lưu vào tài khoản' : 'Chế độ Khách (không lưu)';
    }
  }

  /* =====================================================================
     VIEW 1: OVERVIEW & PROGRESS DASHBOARD (#/overview)
     ===================================================================== */
  function renderOverview() {
    const sum = Store.getSummary(LESSONS.length, CORE_IDS, Store.TOTAL_QUIZZES);
    const lastLesson = LESSONS.find((l) => l.id === sum.lastLessonId) || LESSONS.find((l) => l.id === 9);

    breadcrumbEl.innerHTML = 'MathHelp / <strong>Tổng quan &amp; Tiến độ</strong>';

    const circumference = 2 * Math.PI * 28;
    const offset = circumference * (1 - sum.pct / 100);

    const qNorm = normalizeVN(currentSearchQuery.trim());
    const filtered = LESSONS.filter((les) => {
      const st = Store.getLessonStatus(les.id);
      if (overviewSubject !== 'all' && subjectOf(les.id).id !== overviewSubject) return false;
      if (overviewFilter === 'core' && !les.isCore) return false;
      if (overviewFilter === 'completed' && st !== 'completed') return false;
      if (overviewFilter === 'in_progress' && st !== 'in_progress') return false;
      if (overviewFilter === 'not_started' && st !== 'not_started') return false;
      if (qNorm) {
        const hay = normalizeVN(
          les.code + ' ' + les.title + ' ' + les.summary + ' ' + les.keywords.join(' ')
        );
        return hay.includes(qNorm);
      }
      return true;
    });

    const lessonCardsHTML = filtered.length
      ? filtered
          .map((les) => {
            const st = statusLabel(Store.getLessonStatus(les.id));
            const tool = les.relatedTools && les.relatedTools[0];
            return (
              '<article class="card lesson-card-item' + (les.isCore ? ' core-border' : '') + '">' +
              '<div style="display:flex; justify-content:space-between; gap:0.5rem; align-items:center; flex-wrap:wrap;">' +
              '<div style="display:flex; gap:0.35rem; align-items:center;">' +
              '<span class="pill ' + (les.isCore ? 'pill-primary' : 'pill-cyan') + '">' + MR.escapeHTML(les.code) + '</span>' +
              (les.isCore ? '<span class="pill pill-violet">Trọng tâm</span>' : '') +
              '</div>' +
              '<span class="pill ' + st.cls + '">' + st.text + '</span>' +
              '</div>' +
              '<h3 style="margin:0.15rem 0 0;">' + MR.escapeHTML(les.title) + '</h3>' +
              '<p style="font-size:0.9rem; color:var(--text-muted); margin:0;">' + MR.escapeHTML(les.summary) + '</p>' +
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
        '<p style="margin:0.4rem 0 0.85rem;">Thử xóa bộ lọc hoặc tìm từ khóa khác như “phép chiếu”, “đạo hàm”, “tích phân kép”, “khoảng tin cậy”.</p>' +
        '<button type="button" id="btn-clear-search" class="btn btn-secondary btn-sm">Xem tất cả ' + LESSONS.length + ' bài</button>' +
        '</div>';

    if (activeOverview3D) {
      activeOverview3D.destroy();
      activeOverview3D = null;
    }

    appContent.innerHTML =
      '<div class="al-page-wrap al-fresh">' +
      '<section class="continue-banner">' +
      '<div>' +
      '<span class="pill pill-primary" style="margin-bottom:0.45rem;">' +
      MR.escapeHTML(sum.roleLabel) +
      '</span>' +
      '<h1>Tiếp tục học: ' + MR.escapeHTML(lastLesson.code + ' — ' + lastLesson.title) + '</h1>' +
      '<p>' + MR.escapeHTML(lastLesson.summary) + '</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:0.95rem;">' +
      '<a class="btn btn-primary" href="#/lesson/' + lastLesson.id + '">Tiếp tục học →</a>' +
      '<a class="btn btn-secondary" href="#/practice">Làm bài tập ngay</a>' +
      '</div>' +
      '</div>' +
      '<img class="continue-banner-art" src="assets/images/hero-3d-crystal.jpg" alt="Minh họa 3D Đại số tuyến tính">' +
      '</section>' +

      '<div class="stats-row">' +
      '<div class="card stat-card tilt-3d">' +
      '<div class="ring-wrap">' +
      '<svg width="68" height="68" viewBox="0 0 68 68" aria-label="Tiến độ ' + sum.pct + '%">' +
      '<circle cx="34" cy="34" r="28" fill="none" stroke="var(--border)" stroke-width="7"/>' +
      '<circle cx="34" cy="34" r="28" fill="none" stroke="var(--primary)" stroke-width="7" stroke-linecap="round" ' +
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
      '<h3>Trọng tâm Đại số tuyến tính (Bài 9, 10, 11, 13)</h3>' +
      '<div class="stat-big">' + sum.coreCompleted + ' / ' + sum.coreTotal + ' bài</div>' +
      '<span style="font-size:0.82rem; color:var(--text-muted);">Phép chiếu, XĐD &amp; Chuẩn, SVD, Giả nghịch đảo</span>' +
      '</div>' +
      '</div>' +

      '<div class="card stat-card tilt-3d">' +
      '<div>' +
      '<h3>Luyện tập đã đạt</h3>' +
      '<div class="stat-big">' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu</div>' +
      '<span style="font-size:0.82rem; color:var(--text-muted);">' +
      (sum.canSave ? 'Lưu tự động vào tài khoản' : 'Đăng nhập để lưu kết quả') + '</span>' +
      '</div>' +
      '</div>' +
      '</div>' +

      '<div class="subject-row">' +
      SUBJECTS.map((subject) => {
        const done = subject.ids.filter((id) => Store.getLessonStatus(id) === 'completed').length;
        const active = overviewSubject === subject.id;
        return (
          '<button type="button" class="card subject-card' + (active ? ' active' : '') + '" data-ov-subject="' + subject.id + '" aria-pressed="' + active + '">' +
          '<strong>' + MR.escapeHTML(subject.name) + '</strong>' +
          '<span class="tabular">' + done + ' / ' + subject.ids.length + ' bài hoàn thành</span>' +
          '<span class="al-progress-track"><span class="al-progress-fill" style="display:block; width:' + Math.round((done / subject.ids.length) * 100) + '%;"></span></span>' +
          '</button>'
        );
      }).join('') +
      '</div>' +

      '<section class="overview-3d-strip" aria-label="Mô hình 3D tương tác nhanh">' +
      '<div class="overview-3d-canvas-wrap">' +
      '<canvas id="ov-3d-canvas" role="img" aria-label="Mô hình 3D tương tác Đại số tuyến tính"></canvas>' +
      '</div>' +
      '<div class="overview-3d-info">' +
      '<span class="pill pill-primary" style="align-self:flex-start;">Mô hình 3D đẳng cự · Kéo để xoay</span>' +
      '<h2>Quan sát hình học 3D trước khi vào bài</h2>' +
      '<p id="ov-3d-caption">Phép chiếu vuông góc vector b lên mặt phẳng C(A) với sai số e ⊥ C(A).</p>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;">' +
      '<button type="button" class="btn btn-primary btn-sm" data-ov-3d="projection3d">Phép chiếu ℝ³</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="svd3d">Elipxoit SVD</button>' +
      '<button type="button" class="btn btn-secondary btn-sm" data-ov-3d="quadratic3d">Mặt toàn phương</button>' +
      '</div>' +
      '</div>' +
      '</section>' +

      '<div class="callout callout-info" style="margin-bottom:1.2rem;">' +
      '<div class="callout-title">Minh bạch lưu trữ tiến độ</div>' +
      (!sum.canSave
        ? 'Bạn đang ở <strong>Chế độ Khách</strong> nên tiến độ không được ghi lại. <a href="login.html">Đăng nhập</a> hoặc <a href="register.html">đăng ký</a> để lưu và học tiếp trên thiết bị khác.'
        : 'Tiến độ bài học và kết quả làm bài được lưu trong tài khoản của bạn trên máy chủ MathHelp, đăng nhập ở thiết bị khác vẫn thấy. ' +
           '<button type="button" id="btn-reset-progress" class="btn btn-danger-outline btn-sm" style="margin-left:0.5rem;">Đặt lại tiến độ</button>') +
      '</div>' +

      '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:1rem;">' +
      '<h2 id="ov-list" style="margin:0; font-size:1.25rem;">Danh sách bài giảng (' + filtered.length + '/' + LESSONS.length + ')' +
      (overviewSubject === 'all' ? '' : ': ' + MR.escapeHTML(SUBJECTS.find((s) => s.id === overviewSubject).name)) + '</h2>' +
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

      '<div class="lesson-list-grid">' + lessonCardsHTML + '</div>' +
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
        btn.addEventListener('click', () => {
          const sc = btn.dataset.ov3d;
          activeOverview3D.setScene(sc, sc === 'quadratic3d' ? 'spd' : 'default');
          if (ov3dCaption) ov3dCaption.textContent = captions[sc] || '';
          appContent.querySelectorAll('[data-ov-3d]').forEach((b) => {
            b.className = 'btn btn-sm ' + (b === btn ? 'btn-primary' : 'btn-secondary');
          });
        });
      });
    }
    if (FX) FX.initTilt(appContent);

    appContent.querySelectorAll('[data-ov-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        // Bấm lại môn đang chọn thì bỏ lọc.
        overviewSubject = overviewSubject === btn.dataset.ovSubject ? 'all' : btn.dataset.ovSubject;
        overviewFilter = 'all';
        renderOverview();
        document.getElementById('ov-list').scrollIntoView({ block: 'start' });
      });
    });

    appContent.querySelectorAll('[data-ov-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        overviewFilter = btn.dataset.ovFilter;
        renderOverview();
      });
    });

    const clearBtn = document.getElementById('btn-clear-search');
    if (clearBtn) {
      clearBtn.addEventListener('click', () => {
        overviewFilter = 'all';
        overviewSubject = 'all';
        currentSearchQuery = '';
        searchInput.value = '';
        renderOverview();
      });
    }

    const resetBtn = document.getElementById('btn-reset-progress');
    if (resetBtn) {
      resetBtn.addEventListener('click', async () => {
        if (!window.confirm('Đặt lại toàn bộ trạng thái bài học và kết quả bài tập của tài khoản này? Không thể hoàn tác.')) return;
        resetBtn.disabled = true;
        const res = await Store.resetProgress();
        resetBtn.disabled = false;
        if (res.ok) FX.toast('Đã đặt lại tiến độ học tập.', 'info');
        else FX.toastSaveError(res);
      });
    }
  }

  /* =====================================================================
     VIEW 2: LESSON DETAIL READER — ALGO LAB 3-COLUMN INTERACTIVE WORKSPACE
     (Nội dung lấy từ data-lessons*.js)
     ===================================================================== */
  function buildMiniStairsSVG(activeSlot) {
    // 4-step isometric mini-stairs icon inspired by Algo Lab
    const slots = [0, 1, 2, 3];
    const blocks = slots
      .map((i) => {
        const x = 6 + i * 11;
        const y = 30 - i * 6;
        const h = 8 + i * 6;
        const isOn = i === activeSlot;
        const fillTop = isOn ? 'var(--coral)' : 'var(--iso-top)';
        const fillSide = isOn ? 'var(--coral-deep)' : 'var(--coral-200)';
        return (
          '<polygon points="' + x + ',' + y + ' ' + (x + 11) + ',' + (y - 5) + ' ' + (x + 20) + ',' + y + ' ' + (x + 9) + ',' + (y + 5) + '" fill="' + fillTop + '" stroke="var(--ink)" stroke-width="1.2"/>' +
          '<polygon points="' + x + ',' + y + ' ' + (x + 9) + ',' + (y + 5) + ' ' + (x + 9) + ',' + (y + 5 + h) + ' ' + x + ',' + (y + h) + '" fill="var(--paper-sunk)" stroke="var(--ink)" stroke-width="1.2"/>' +
          '<polygon points="' + (x + 9) + ',' + (y + 5) + ' ' + (x + 20) + ',' + y + ' ' + (x + 20) + ',' + (y + h) + ' ' + (x + 9) + ',' + (y + 5 + h) + '" fill="' + fillSide + '" stroke="var(--ink)" stroke-width="1.2"/>'
        );
      })
      .join('');
    return '<svg class="al-mini-stairs" width="66" height="46" viewBox="0 0 66 46" aria-hidden="true">' + blocks + '</svg>';
  }

  function lessonDefault3DScene(lessonId) {
    if (lessonId === 9) return { scene: 'projection3d', preset: 'default' };
    if (lessonId === 10) return { scene: 'quadratic3d', preset: 'spd' };
    if (lessonId === 11 || lessonId === 13) return { scene: 'svd3d', preset: 'ellipsoid' };
    return { scene: 'crystal3d', preset: 'default' };
  }

  /** Ô "Hiểu nhanh": giải thích bằng lời thường trước khi vào công thức. */
  function plainBoxHTML(lesson) {
    return lesson.plainHTML
      ? '<div class="plain-box"><div class="plain-box-title">💡 Hiểu nhanh</div>' + lesson.plainHTML + '</div>'
      : '';
  }

  function buildLessonSteps(lesson, examplesHTML, cautionsHTML, quickCheckHTML) {
    const steps = [];
    steps.push({
      id: 'sec-objectives',
      tag: 'MỤC TIÊU',
      title: 'Mục tiêu học tập',
      codeLine: 0,
      html:
        plainBoxHTML(lesson) +
        '<p style="font-weight:700; margin-bottom:0.35rem;">Học xong bài này, bạn sẽ:</p>' +
        '<ul class="step-list">' +
        lesson.objectives.map((o) => '<li>' + MR.escapeHTML(o) + '</li>').join('') +
        '</ul>' +
        '<div class="callout callout-info" style="margin-top:0.85rem;">' +
        '<div class="callout-title">Nguồn tài liệu</div>' +
        MR.escapeHTML(lesson.sourceNote) +
        '</div>'
    });

    lesson.sections.forEach((sec, i) => {
      steps.push({
        id: sec.id,
        tag: 'LÝ THUYẾT',
        title: sec.title,
        codeLine: Math.min(3, i + 1),
        html: sec.html
      });
    });

    steps.push({
      id: 'sec-examples',
      tag: 'VÍ DỤ',
      title: 'Ví dụ giải từng bước',
      codeLine: 4,
      html: examplesHTML
    });

    if (lesson.cautions && lesson.cautions.length) {
      steps.push({
        id: 'sec-cautions',
        tag: 'LƯU Ý SLIDE',
        title: 'Lưu ý đối chiếu tài liệu & Điểm kiểm tra',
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
      tag: 'CẦN TRÁNH',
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
        tag: 'KIỂM TRA',
        title: 'Tự kiểm tra nhanh cuối bài',
        codeLine: 2,
        html: quickCheckHTML,
        isQuickCheck: true
      });
    }

    return steps;
  }

  /** Lưu trạng thái bài: chỉ chúc mừng khi máy chủ xác nhận, lỗi thì cho thử lại. */
  async function saveLessonStatus(lesson, status) {
    const buttons = appContent.querySelectorAll('[data-set-status]');
    buttons.forEach((b) => { b.disabled = true; });
    const res = await Store.setLessonStatus(lesson.id, status);
    buttons.forEach((b) => { b.disabled = false; });
    if (!res.ok) {
      FX.toastSaveError(res, () => saveLessonStatus(lesson, status));
      return;
    }
    if (status === 'completed') {
      FX.burst();
      FX.toast('Chúc mừng! Bạn đã hoàn thành ' + lesson.code + '.', 'success');
    }
  }

  /** Cập nhật riêng nhãn và nút trạng thái, không dựng lại bài đang đọc (giữ vị trí cuộn, mô hình 3D). */
  function syncLessonStatusUI() {
    const badge = document.getElementById('lesson-status-badge');
    if (!badge || !activeLessonRef) return;
    const status = Store.getLessonStatus(activeLessonRef);
    const info = statusLabel(status);
    badge.className = 'pill ' + info.cls;
    badge.textContent = info.text;
    const chip = document.getElementById('lesson-status-chip');
    if (chip) chip.textContent = info.text;
    appContent.querySelectorAll('[data-set-status]').forEach((b) => {
      const active = b.dataset.setStatus === status;
      b.classList.toggle('btn-secondary', !active);
      b.classList.toggle('btn-success', active && status === 'completed');
      b.classList.toggle('btn-primary', active && status !== 'completed');
    });
  }

  /** startSection: id của mục muốn mở ở chế độ từng bước (dùng khi quay lại chỗ đang đọc dở). */
  function renderLessonDetail(lessonId, initialStep, startSection) {
    const lesson = LESSONS.find((l) => l.id === Number(lessonId));
    if (!lesson) {
      appContent.innerHTML =
        '<div class="empty-state"><h2>Không tìm thấy bài học</h2><p>Bài học bạn chọn không tồn tại trong bộ tài liệu.</p><a class="btn btn-primary" href="#/overview">Về Tổng quan</a></div>';
      return;
    }

    if (activeLesson3D) {
      activeLesson3D.destroy();
      activeLesson3D = null;
    }

    renderSidebar();

    const state = Store.getState();
    const curStatus = Store.getLessonStatus(lesson.id);
    const stInfo = statusLabel(curStatus);
    const idx = LESSONS.findIndex((l) => l.id === lesson.id);
    const prevLes = idx > 0 ? LESSONS[idx - 1] : null;
    const nextLes = idx < LESSONS.length - 1 ? LESSONS[idx + 1] : null;
    const isGuest = Store.isGuestAccount();
    const guestBanner = isGuest
      ? '<div class="callout callout-info guest-banner">Bạn đang xem bằng <strong>tài khoản khách</strong> nên chỉ đọc được bài này. ' +
        '<a href="register.html">Đăng ký miễn phí</a> để học đủ ' + LESSONS.length + ' bài và lưu tiến độ.</div>'
      : '';

    breadcrumbEl.innerHTML =
      'MathHelp / Bài học / <strong>' + MR.escapeHTML(lesson.code + ': ' + lesson.shortTitle) + '</strong>';

    const cautionsHTML =
      lesson.cautions && lesson.cautions.length
        ? '<section id="sec-cautions" class="lesson-section slide-note-callout">' +
          '<h2>Lưu ý đối chiếu tài liệu &amp; Điểm cần giảng viên kiểm tra</h2>' +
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
      state.role === 'instructor' && lesson.cautions && lesson.cautions.length
        ? '<div class="callout callout-warn" style="margin:0 0 8px;">' +
          '<div class="callout-title">Chế độ Giảng viên: ' + lesson.cautions.length + ' lưu ý đối chiếu tài liệu</div>' +
          'Xem bước <strong>Lưu ý đối chiếu tài liệu</strong> trong thanh tiến trình bên dưới.' +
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
    if (startSection) initialStep = Math.max(0, steps.findIndex((st) => st.id === startSection));
    if (activeLessonRef !== lesson.id) {
      activeLessonRef = lesson.id;
      activeStepIndex = typeof initialStep === 'number' ? Math.max(0, Math.min(steps.length - 1, initialStep)) : 0;
    } else if (typeof initialStep === 'number') {
      activeStepIndex = Math.max(0, Math.min(steps.length - 1, initialStep));
    } else {
      activeStepIndex = Math.max(0, Math.min(steps.length - 1, activeStepIndex));
    }

    const codeLines = lesson.formulas;
    const subject = subjectOf(lesson.id);
    const chapter = chapterOf(lesson.id);
    const posInChapter = chapter.ids.indexOf(lesson.id);
    const activeStair = Math.max(0, Math.min(3, posInChapter));
    const chapterNum = chapter.num;
    const groupName = lesson.figure ? subject.name : chapter.label;
    const chapterSubLabel = 'BÀI ' + (posInChapter + 1) + ' / ' + chapter.ids.length + ' · TOÀN MÔN ' + (subject.ids.indexOf(lesson.id) + 1) + '/' + subject.ids.length;
    const def3d = lessonDefault3DScene(lesson.id);

    const fullArticleHTML =
      '<div class="al-full-article">' +
      (lesson.figure ? '<figure class="figure-inline"><div id="lesson-figure"></div><figcaption>' + MR.escapeHTML(lesson.figure.caption) + '</figcaption></figure>' : '') +
      plainBoxHTML(lesson) +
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
      '<section id="sec-examples" class="lesson-section"><h2>Ví dụ giải từng bước</h2>' + examplesHTML + '</section>' +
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

    // Bài có hình riêng thì hiện hình đó; các bài Đại số tuyến tính giữ mô hình 3D.
    const figureStageHTML = lesson.figure
      ? '<div class="al-stage al-stage-figure" aria-label="Hình minh họa">' +
        '<div id="lesson-figure"></div>' +
        '<div class="al-stage-hud-top"><span class="al-stage-pill">✦ Hình minh họa</span></div>' +
        '<div class="al-stage-hud-bottom"><div class="al-stage-stats">' + MR.escapeHTML(lesson.figure.caption) + '</div></div>' +
        '</div>'
      : '';

    const toolButtonsHTML = (lesson.relatedTools || [])
      .map((t) => '<a class="btn btn-secondary btn-sm" href="' + t.route + '">' + MR.escapeHTML(t.label) + '</a>')
      .join('');

    appContent.innerHTML =
      '<div class="al-lesson-workspace al-fresh">' +
      /* ---------- CENTER COLUMN (Lesson Title + Isometric Visual Stage + Stepper OR Full Reader) ---------- */
      '<section class="al-lesson-center">' +
      '<div class="al-lesson-head">' +
      '<div style="min-width:0; flex:1;">' +
      '<h1>' + MR.escapeHTML(lesson.title) + '</h1>' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">' +
      '<div class="al-mode-switch" role="tablist" aria-label="Chế độ xem bài học">' +
      '<button type="button" class="al-mode-btn' + (lessonReadMode === 'full' ? ' active' : '') + '" data-read-mode="full">Đọc toàn bài</button>' +
      '<button type="button" class="al-mode-btn' + (lessonReadMode === 'steps' ? ' active' : '') + '" data-read-mode="steps">Từng bước (Algo Lab)</button>' +
      '</div>' +
      '<span class="pill ' + stInfo.cls + '" id="lesson-status-badge">' + stInfo.text + '</span>' +
      '</div>' +
      '</div>' +
      '<div class="al-chapter-meta">' +
      '<div class="al-chapter-info">' +
      '<span class="al-chapter-line1"><span class="al-chapter-badge">' + chapterNum + '</span> ' + groupName + '</span>' +
      '<span class="al-chapter-line2">' + chapterSubLabel + '</span>' +
      '</div>' +
      buildMiniStairsSVG(activeStair) +
      '</div>' +
      '</div>' +

      guestBanner +
      instructorBanner +

      (lessonReadMode === 'steps'
        ? (lesson.figure ? figureStageHTML : '<div class="al-stage" aria-label="Sân khấu trực quan 3D đẳng cự">' +
          '<canvas id="lesson-3d-canvas" role="img" aria-label="Mô hình 3D tương tác minh họa ' + MR.escapeHTML(lesson.title) + '"></canvas>' +
          '<div class="al-stage-hud-top">' +
          '<span class="al-stage-pill">✦ Kéo xoay mô hình 3D</span>' +
          '<div class="al-stage-ctrl-group">' +
          '<button type="button" class="al-stage-btn' + (def3d.scene === 'projection3d' ? ' active' : '') + '" data-l3d-scene="projection3d">Chiếu ℝ³</button>' +
          '<button type="button" class="al-stage-btn' + (def3d.scene === 'svd3d' ? ' active' : '') + '" data-l3d-scene="svd3d">SVD 3D</button>' +
          '<button type="button" class="al-stage-btn' + (def3d.scene === 'quadratic3d' ? ' active' : '') + '" data-l3d-scene="quadratic3d">Toàn phương</button>' +
          '<button type="button" class="al-stage-btn" id="l3d-reset">↺</button>' +
          '</div>' +
          '</div>' +
          '<div class="al-stage-hud-bottom">' +
          '<div id="l3d-stats" class="al-stage-stats tabular">Đang hiển thị mô hình 3D...</div>' +
          '</div>' +
          '</div>') +

          '<div class="al-stepper" aria-label="Thanh chuyển bước trong bài học">' +
          '<div class="al-stepper-head">' +
          '<span class="al-stepper-eyebrow">TRONG BÀI HỌC NÀY</span>' +
          '<span id="al-step-counter" class="al-stepper-count">Phần ' + (activeStepIndex + 1) + ' / ' + steps.length + '</span>' +
          '</div>' +
          '<div class="al-stepper-row">' +
          '<button type="button" id="al-prev-arrow" class="al-step-arrow" aria-label="Phần trước">‹</button>' +
          '<div id="al-step-track" class="al-step-track" role="tablist"></div>' +
          '<button type="button" id="al-next-arrow" class="al-step-arrow" aria-label="Phần tiếp theo">›</button>' +
          '</div>' +
          '</div>'
        : fullArticleHTML) +
      '</section>' +

      /* ---------- RIGHT RAIL (Step Explanation Card + Dark Formula Block + Live Facts Card) ---------- */
      '<aside class="al-rail" aria-label="Giải thích từng bước, công thức và thông số">' +
      (lessonReadMode === 'steps'
        ? '<article id="al-step-card" class="al-step-card"></article>'
        : '<article class="al-step-card">' +
          '<div class="al-step-meta"><span class="al-step-label">MỤC LỤC NHANH</span><span class="al-step-tag">TOÀN BÀI</span></div>' +
          '<h2 class="al-step-title">Điều hướng mục trong ' + MR.escapeHTML(lesson.code) + '</h2>' +
          '<div style="display:grid; gap:4px;">' +
          steps.map((st, i) => '<a class="tree-item" href="javascript:void(0)" data-scroll-to="' + st.id + '"><span class="tabular">' + (i + 1) + '. ' + MR.escapeHTML(st.title) + '</span></a>').join('') +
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
      '<div class="al-facts-head">' +
      '<h3>Thông số bài học</h3>' +
      '<span class="pill pill-muted tabular">' + steps.length + ' phần</span>' +
      '</div>' +
      '<div class="al-facts-list">' +
      '<div class="al-fact-row is-active"><span>Mục lý thuyết</span><span class="al-fact-chip">' + lesson.sections.length + ' mục</span></div>' +
      '<div class="al-fact-row"><span>Ví dụ có lời giải</span><span class="al-fact-chip">' + lesson.examples.length + ' VD</span></div>' +
      '<div class="al-fact-row"><span>Trạng thái hiện tại</span><span id="lesson-status-chip" class="al-fact-chip">' + stInfo.text + '</span></div>' +
      '</div>' +
      (isGuest ? '' : '<div class="al-status-pills">' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'not_started' ? 'btn-primary' : 'btn-secondary') + '" data-set-status="not_started">Chưa học</button>' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'in_progress' ? 'btn-primary' : 'btn-secondary') + '" data-set-status="in_progress">Đang học</button>' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'completed' ? 'btn-success' : 'btn-secondary') + '" data-set-status="completed">✓ Hoàn thành</button>' +
      '</div>') +
      '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; padding-top:10px; border-top:1px solid var(--border-soft);">' +
      toolButtonsHTML +
      '<a class="btn btn-secondary btn-sm" href="#/practice?lesson=' + lesson.id + '">Bài tập ' + MR.escapeHTML(lesson.code) + '</a>' +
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
            FX.toast('Chính xác!', 'success');
          }
        } else {
          fbBox.innerHTML =
            '<div class="callout callout-err" style="margin:0;"><strong>Chưa đúng.</strong> ' + MR.escapeHTML(qc.explanation) + '</div>';
        }
      });
    }

    // Bind Mode Toggle (Steps vs Full)
    appContent.querySelectorAll('[data-read-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        if (btn.dataset.readMode === lessonReadMode) return;
        saveReadingPlace();
        lessonReadMode = btn.dataset.readMode;
        const place = Store.getReadingPlace(); // đổi cách đọc nhưng vẫn ở đúng mục
        renderLessonDetail(lesson.id, 0, place && place.section);
        if (lessonReadMode === 'full') restoreReadingPlace(place);
      });
    });

    // Bind Status Buttons
    appContent.querySelectorAll('[data-set-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        saveLessonStatus(lesson, btn.dataset.setStatus);
      });
    });

    const figureHost = document.getElementById('lesson-figure');
    if (figureHost) LessonKit.mountFigure(figureHost, lesson.figure);

    if (lessonReadMode === 'full') {
      appContent.querySelectorAll('[data-scroll-to]').forEach((a) => {
        a.addEventListener('click', (e) => {
          e.preventDefault();
          const target = document.getElementById(a.dataset.scrollTo);
          if (target) target.scrollIntoView({ behavior: 'smooth' });
        });
      });
      bindQuickCheck();
      return;
    }

    // Mount Isometric 3D Visual Stage inside Center Card
    const l3dCanvas = document.getElementById('lesson-3d-canvas');
    const l3dStats = document.getElementById('l3d-stats');
    if (l3dCanvas && M3D) {
      activeLesson3D = M3D.mount(l3dCanvas, {
        scene: def3d.scene,
        preset: def3d.preset,
        autoRotate: true,
        interactive: true,
        onStats: (html) => {
          if (l3dStats) l3dStats.innerHTML = html;
        }
      });

      appContent.querySelectorAll('[data-l3d-scene]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const sc = btn.dataset.l3dScene;
          activeLesson3D.setScene(sc, sc === 'quadratic3d' ? 'spd' : 'default');
          appContent.querySelectorAll('[data-l3d-scene]').forEach((b) => b.classList.toggle('active', b === btn));
        });
      });
      document.getElementById('l3d-reset')?.addEventListener('click', () => activeLesson3D.resetView());
    }

    // Render Active Step in Right Rail & Horizontal Stepper (Algo Lab 4-way sync)
    function syncActiveStep(direction) {
      const st = steps[activeStepIndex];
      if (direction) Store.saveReadingPlace({ lessonId: lesson.id, section: st.id, offset: 0 });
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
              '<button type="button" class="al-step-circle ' + cls + '" data-jump-step="' + i + '" title="' + MR.escapeHTML(item.title) + '" aria-selected="' + (i === activeStepIndex) + '">' +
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
        if (activeBtn && activeBtn.scrollIntoView) {
          activeBtn.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
        }
      }

      // Highlight matching line in dark formula card
      document.querySelectorAll('#al-code-body .al-code-line').forEach((lnEl) => {
        lnEl.classList.toggle('is-focus', Number(lnEl.dataset.codeLn) === st.codeLine);
      });

      // Render Right Rail Step Explanation Card (nguyên HTML của mục đang đọc)
      if (stepCard) {
        const nextLabel = nextSt
          ? 'Tiếp: ' + nextSt.title
          : nextLes
          ? 'Bài tiếp: ' + nextLes.code
          : 'Sang Luyện tập';

        stepCard.classList.remove('step-anim-next', 'step-anim-prev');
        void stepCard.offsetWidth;
        if (direction === 'next') stepCard.classList.add('step-anim-next');
        else if (direction === 'prev') stepCard.classList.add('step-anim-prev');

        stepCard.innerHTML =
          '<div class="al-step-meta">' +
          '<span class="al-step-label">PHẦN ' + (activeStepIndex + 1) + ' / ' + steps.length + '</span>' +
          '<span class="al-step-tag">' + MR.escapeHTML(st.tag) + '</span>' +
          '</div>' +
          '<h2 class="al-step-title">' + MR.escapeHTML(st.title) + '</h2>' +
          '<div class="al-step-body">' + st.html + '</div>' +
          '<div class="al-step-nav is-mobile-pin">' +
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
            // Không chờ lưu xong mới chuyển bài; nếu lưu lỗi sẽ có thông báo kèm nút Thử lại.
            if (Store.canSave()) saveLessonStatus(lesson, 'completed');
            const nextRoute = nextLes ? '/lesson/' + nextLes.id : '/practice';
            if (isBlocked(nextRoute)) FX.toastNeedLogin(nextRoute);
            else window.location.hash = '#' + nextRoute;
          }
        });

        if (st.isQuickCheck) bindQuickCheck();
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
  /** Trang đồ thị (#/tools/graphs/<mã bài>): đồ thị của từng bài trong môn, chỉnh được tham số. */
  function renderGraph(lessonId) {
    const lesson = LESSONS.find((l) => l.id === lessonId && l.figure);
    if (!lesson) {
      appContent.innerHTML =
        '<div class="empty-state"><h2>Không tìm thấy đồ thị</h2><p>Bài này không có đồ thị riêng.</p><a class="btn btn-primary" href="#/overview">Về Tổng quan</a></div>';
      return;
    }
    const subject = subjectOf(lesson.id);
    breadcrumbEl.innerHTML = 'MathHelp / Đồ thị / <strong>' + MR.escapeHTML(lesson.code) + '</strong>';
    appContent.innerHTML =
      '<div class="tool-tabs" role="navigation" aria-label="Đồ thị của môn ' + MR.escapeHTML(subject.name) + '">' +
      graphLessonsOf(subject).map((l) =>
        '<a class="tool-tab-link' + (l === lesson ? ' active' : '') + '" href="#/tools/graphs/' + l.id + '" title="' + MR.escapeHTML(l.shortTitle) + '">' +
        MR.escapeHTML(codeInSubject(l)) + '</a>').join('') +
      '</div>' +
      '<div class="card graph-card">' +
      '<div class="graph-head">' +
      '<div><span class="pill pill-primary">' + MR.escapeHTML(lesson.code + ' · ' + subject.name) + '</span>' +
      '<h1>' + MR.escapeHTML(lesson.title) + '</h1></div>' +
      '<a class="btn btn-secondary btn-sm" href="#/lesson/' + lesson.id + '">Mở ' + MR.escapeHTML(codeInSubject(lesson)) + ' →</a>' +
      '</div>' +
      '<div id="graph-lab"></div>' +
      '</div>';
    window.MathHelpGraphLab.mount(document.getElementById('graph-lab'), lesson.id);
  }

  function toolTabsHTML(activeTool) {
    return (
      '<div class="tool-tabs" role="navigation" aria-label="Chuyển đổi công cụ tương tác">' +
      '<a class="tool-tab-link' + (activeTool === 'projection' ? ' active' : '') + '" href="#/tools/projection">1. Phép chiếu &amp; Bình phương tối thiểu (Bài 9)</a>' +
      '<a class="tool-tab-link' + (activeTool === 'svd' ? ' active' : '') + '" href="#/tools/svd">2. SVD &amp; Giả nghịch đảo A⁺ (Bài 11 &amp; 13)</a>' +
      '<a class="tool-tab-link' + (activeTool === 'symmetric' ? ' active' : '') + '" href="#/tools/symmetric">3. Đối xứng, Cholesky &amp; Chuẩn (Bài 10)</a>' +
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

    function paintShell() {
      appContent.innerHTML =
        toolTabsHTML('projection') +
        '<div class="card" style="margin-bottom:1.1rem;">' +
        '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">' +
        '<div>' +
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Công cụ Phép chiếu &amp; Phương pháp bình phương tối thiểu</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Hỗ trợ ma trận thực cỡ m × n (m ∈ {2,3,4}, n ∈ {1,2,3}) và khớp đa thức bậc 1–2 (3–8 điểm). Tự kiểm tra điều kiện hạng cột r(A) = n trước khi dùng (AᵀA)⁻¹.</p>' +
        '</div>' +
        '<div style="display:flex; gap:0.45rem; flex-wrap:wrap;">' +
        '<button type="button" id="proj-mode-mat" class="btn btn-sm ' + (mode === 'matrix' ? 'btn-primary' : 'btn-secondary') + '">Chiếu b lên C(A)</button>' +
        '<button type="button" id="proj-mode-poly" class="btn btn-sm ' + (mode === 'poly' ? 'btn-primary' : 'btn-secondary') + '">Khớp đường thẳng / Parabol</button>' +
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

      if (mode === 'matrix') renderMatrixProjMode();
      else renderPolyFitMode();
    }

    function renderMatrixProjMode() {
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
        '<button type="button" id="btn-run-proj" class="btn btn-primary" style="width:100%;">Tính hình chiếu &amp; Giải chuẩn tắc</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Minh họa trực quan &amp; Các bước giải</h2>' +
        '<div class="tool-canvas-box"><canvas id="proj-canvas" role="img" aria-label="Đồ thị minh họa vector b, hình chiếu p và sai số e"></canvas></div>' +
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
        const errBox = document.getElementById('pm-error');
        const outBox = document.getElementById('pm-output');
        errBox.innerHTML = '';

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
          errBox.innerHTML =
            '<div class="callout callout-err" style="margin-bottom:0.75rem;">Một hoặc nhiều ô nhập trống, không phải số hoặc vượt quá phạm vi ±10⁶. Vui lòng kiểm tra các ô viền đỏ.</div>';
          return;
        }

        matA = A;
        vecB = b;
        const res = ME.analyzeProjection(A, b);
        drawProjectionCanvas(document.getElementById('proj-canvas'), A, b, res);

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

      document.getElementById('btn-run-proj').addEventListener('click', computeAndDisplay);
      computeAndDisplay();
    }

    function drawProjectionCanvas(canvas, A, b, res) {
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = '#fbfdff';
      ctx.fillRect(0, 0, w, h);

      if (b.length === 2) {
        // 2D Geometric view of b, p, e, and C(A)
        const maxCoord = Math.max(
          3,
          Math.abs(b[0]),
          Math.abs(b[1]),
          Math.abs(res.p[0]),
          Math.abs(res.p[1])
        ) * 1.35;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) / (2 * maxCoord);
        const toX = (x) => cx + x * scale;
        const toY = (y) => cy - y * scale;

        // Axes
        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        // Column space line if rank == 1
        if (res.rank === 1) {
          const cIdx = res.pivotCols[0];
          const dx = A[0][cIdx];
          const dy = A[1][cIdx];
          const L = Math.hypot(dx, dy) || 1;
          ctx.strokeStyle = 'rgba(4, 120, 87, 0.32)';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(toX((-dx / L) * maxCoord * 2), toY((-dy / L) * maxCoord * 2));
          ctx.lineTo(toX((dx / L) * maxCoord * 2), toY((dy / L) * maxCoord * 2));
          ctx.stroke();
        } else if (res.rank === 2) {
          ctx.fillStyle = 'rgba(4, 120, 87, 0.05)';
          ctx.fillRect(0, 0, w, h);
        }

        // Error line e
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(toX(res.p[0]), toY(res.p[1]));
        ctx.lineTo(toX(b[0]), toY(b[1]));
        ctx.stroke();
        ctx.restore();

        drawVec2D(ctx, cx, cy, toX(res.p[0]), toY(res.p[1]), '#047857', 'p');
        drawVec2D(ctx, cx, cy, toX(b[0]), toY(b[1]), '#1d4ed8', 'b');

        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Hình học ℝ²: b (xanh dương), p ∈ C(A) (xanh lá), e = b−p (đỏ đứt nét)', 12, 18);
      } else {
        // Bar chart comparison of components b_i, p_i, e_i for R^3 / R^4
        const m = b.length;
        const padL = 44;
        const padR = 18;
        const padT = 34;
        const padB = 34;
        const plotW = w - padL - padR;
        const plotH = h - padT - padB;
        const maxVal = Math.max(1, ...b.map(Math.abs), ...res.p.map(Math.abs), ...res.e.map(Math.abs)) * 1.15;
        const zeroY = padT + plotH / 2;

        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, zeroY);
        ctx.lineTo(w - padR, zeroY);
        ctx.stroke();

        const groupW = plotW / m;
        const barW = Math.min(24, groupW / 4.2);
        const series = [
          { arr: b, color: '#1d4ed8', label: 'b' },
          { arr: res.p, color: '#047857', label: 'p' },
          { arr: res.e, color: '#be123c', label: 'e' }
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
          ctx.fillStyle = '#334155';
          ctx.font = '700 12px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('Thành phần ' + (i + 1), gx, h - 12);
        }

        // Legend
        ctx.textAlign = 'left';
        ctx.font = '700 11px "Segoe UI", sans-serif';
        let lx = padL;
        series.forEach((s) => {
          ctx.fillStyle = s.color;
          ctx.fillRect(lx, 10, 10, 10);
          ctx.fillStyle = '#334155';
          ctx.fillText(s.label, lx + 14, 19);
          lx += 48;
        });
      }
    }

    function renderPolyFitMode() {
      const ws = document.getElementById('proj-workspace');
      ws.innerHTML =
        '<div class="tool-grid">' +
        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.65rem;">1. Nhập điểm dữ liệu (tᵢ, yᵢ) &amp; Bậc đa thức</h2>' +
        '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-bottom:0.85rem; align-items:center;">' +
        '<label style="font-size:0.86rem; font-weight:700;">Bậc đa thức: <select id="poly-deg" class="select" style="padding:0.32rem 0.55rem;">' +
        '<option value="1"' + (polyDegree === 1 ? ' selected' : '') + '>Bậc 1: y = C₀ + C₁t (Đường thẳng)</option>' +
        '<option value="2"' + (polyDegree === 2 ? ' selected' : '') + '>Bậc 2: y = C₀ + C₁t + C₂t² (Parabol)</option>' +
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
          errBox.innerHTML = '<div class="callout callout-err">Có ô tọa độ trống hoặc không phải là số hợp lệ.</div>';
          return;
        }

        polyPoints = pts;
        const res = ME.fitPolynomial(pts, polyDegree);
        if (!res.ok) {
          errBox.innerHTML = '<div class="callout callout-warn">' + MR.escapeHTML(res.error) + '</div>';
          outBox.innerHTML = '';
          return;
        }

        drawPolyCanvas(document.getElementById('poly-canvas'), pts, res);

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
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = '#fbfdff';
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
      ctx.strokeStyle = '#e2e8f0';
      ctx.lineWidth = 1;
      ctx.strokeRect(pad, pad, w - 2 * pad, h - 2 * pad);

      // Fitted curve
      const evalF = (t) => res.coeffs.reduce((acc, ck, k) => acc + ck * Math.pow(t, k), 0);
      ctx.strokeStyle = '#047857';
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
        ctx.strokeStyle = '#be123c';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(px, py);
        ctx.lineTo(px, fy);
        ctx.stroke();
        ctx.restore();

        ctx.fillStyle = '#1d4ed8';
        ctx.beginPath();
        ctx.arc(px, py, 5, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('(' + MR.fmt(pt.t, 1) + ',' + MR.fmt(pt.y, 1) + ')', px + 7, py - 5);
      });

      ctx.fillStyle = '#475569';
      ctx.font = '600 11px "Segoe UI", sans-serif';
      ctx.fillText('Điểm dữ liệu (xanh), đường khớp (lục), đoạn sai số dọc eᵢ (đỏ đứt nét)', pad, 20);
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
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Công cụ Phân tích SVD (A = UΣVᵀ) &amp; Giả nghịch đảo Moore–Penrose (A⁺)</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Phạm vi hỗ trợ: ma trận thực cỡ 2×2, 2×3, 3×2 và 3×3. Tính bằng thuật toán Jacobi trực giao (bảo đảm UᵀU = Iₘ và VᵀV = Iₙ kể cả khi giá trị riêng lặp).</p>' +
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
          errBox.innerHTML = '<div class="callout callout-err" style="margin-bottom:0.75rem;">Có phần tử trống, không phải số hoặc vượt quá ±10⁶.</div>';
          return;
        }

        matA = A;
        const res = ME.svd(A);
        drawSvdCanvas(document.getElementById('svd-canvas'), A, res);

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
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = '#fbfdff';
      ctx.fillRect(0, 0, w, h);

      if (res.m === 2 && res.n === 2) {
        // 2D Ellipse visualization
        const maxR = Math.max(1.8, res.sigmas[0] || 1) * 1.28;
        const cx = w / 2;
        const cy = h / 2;
        const scale = Math.min(w, h) / (2 * maxR);
        const toX = (x) => cx + x * scale;
        const toY = (y) => cy - y * scale;

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        // Unit circle
        ctx.save();
        ctx.setLineDash([4, 4]);
        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, scale, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();

        // Transformed ellipse
        ctx.fillStyle = 'rgba(29, 78, 216, 0.1)';
        ctx.strokeStyle = '#1d4ed8';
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
        if (s1 > 1e-5) drawVec2D(ctx, cx, cy, toX(res.U[0][0] * s1), toY(res.U[1][0] * s1), '#047857', 'σ₁u₁');
        if (s2 > 1e-5) drawVec2D(ctx, cx, cy, toX(res.U[0][1] * s2), toY(res.U[1][1] * s2), '#be123c', 'σ₂u₂');

        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Ảnh 2D của đường tròn đơn vị: bán trục chính dài σ₁ và σ₂ theo hướng u₁, u₂', 12, 18);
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

        ctx.strokeStyle = '#94a3b8';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(padL, padT);
        ctx.lineTo(padL, h - padB);
        ctx.lineTo(w - padR, h - padB);
        ctx.stroke();

        const colors = ['#1d4ed8', '#0891b2', '#6d28d9'];
        const slot = plotW / sigs.length;
        const bw = Math.min(64, slot * 0.45);
        sigs.forEach((s, i) => {
          const bh = (s / maxS) * plotH;
          const x = padL + i * slot + (slot - bw) / 2;
          const y = h - padB - bh;
          ctx.fillStyle = colors[i % colors.length];
          ctx.fillRect(x, y, bw, bh);

          const pct = Math.round(((s * s) / totalEnergy) * 100);
          ctx.fillStyle = '#0f172a';
          ctx.font = '700 12px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText('σ' + (i + 1) + ' = ' + MR.fmt(s, 2) + ' (' + pct + '%)', x + bw / 2, Math.max(padT + 10, y - 8));
          ctx.fillStyle = '#475569';
          ctx.fillText('Trục suy biến ' + (i + 1), x + bw / 2, h - 14);
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Phổ giá trị suy biến σᵢ và tỷ lệ năng lượng σᵢ² / ∑σₖ²', padL, 20);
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
        '<h1 style="font-size:1.45rem; margin:0 0 0.25rem;">Công cụ Ma trận đối xứng, Xác định dương, Cholesky &amp; Chuẩn</h1>' +
        '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Phạm vi hỗ trợ: ma trận vuông thực cỡ 2×2 và 3×3. Kiểm tra 3 tiêu chuẩn xác định dương (Bài 10), phân tích Cholesky A = LLᵀ và tính 5 chuẩn ma trận thường dùng.</p>' +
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
        '<button type="button" id="btn-run-sym" class="btn btn-primary" style="width:100%;">Kiểm tra XĐD, Cholesky &amp; Tính chuẩn</button>' +
        '</div>' +

        '<div class="card">' +
        '<h2 style="font-size:1.05rem; margin-bottom:0.7rem;">2. Đường đồng mức xᵀAx = 1 &amp; Kết quả phân tích</h2>' +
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
          errBox.innerHTML = '<div class="callout callout-err" style="margin-bottom:0.75rem;">Có phần tử trống, không phải số hoặc vượt quá ±10⁶.</div>';
          return;
        }

        matA = A;
        const res = ME.analyzeSymmetricAndDefinite(A);
        drawSymCanvas(document.getElementById('sym-canvas'), res);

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
      const rect = canvas.getBoundingClientRect();
      if (rect.width < 10) return;
      const dpr = window.devicePixelRatio || 1;
      canvas.width = Math.round(rect.width * dpr);
      canvas.height = Math.round(rect.height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const w = rect.width;
      const h = rect.height;

      ctx.fillStyle = '#fbfdff';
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

        ctx.strokeStyle = '#cbd5e1';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(0, cy); ctx.lineTo(w, cy);
        ctx.moveTo(cx, 0); ctx.lineTo(cx, h);
        ctx.stroke();

        const q1 = res.eigenvectors[0];
        const q2 = res.eigenvectors[1];

        ctx.fillStyle = 'rgba(4, 120, 87, 0.1)';
        ctx.strokeStyle = '#047857';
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

        drawVec2D(ctx, cx, cy, toX(q1[0] * r1), toY(q1[1] * r1), '#1d4ed8', 'q₁');
        drawVec2D(ctx, cx, cy, toX(q2[0] * r2), toY(q2[1] * r2), '#be123c', 'q₂');

        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('Elip xᵀAx = 1 (Ứng dụng 2, Bài 10): bán trục 1/√λ₁, 1/√λ₂ dọc vector riêng q₁, q₂', 12, 18);
      } else {
        // Bar chart comparing the 5 matrix norms
        const items = [
          { label: '||A||₁', val: res.norms.norm1, color: '#1d4ed8' },
          { label: '||A||∞', val: res.norms.normInf, color: '#0891b2' },
          { label: '||A||₂', val: res.norms.norm2, color: '#047857' },
          { label: '||A||_F', val: res.norms.normF, color: '#6d28d9' },
          { label: '||A||₂,₁', val: res.norms.norm21, color: '#b45309' }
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

        ctx.strokeStyle = '#94a3b8';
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
          ctx.fillStyle = '#0f172a';
          ctx.font = '700 11px "Segoe UI", sans-serif';
          ctx.textAlign = 'center';
          ctx.fillText(MR.fmt(it.val, 2), x + bw / 2, Math.max(padT + 8, y - 6));
          ctx.fillStyle = '#475569';
          ctx.fillText(it.label, x + bw / 2, h - 12);
        });

        ctx.textAlign = 'left';
        ctx.fillStyle = '#475569';
        ctx.font = '600 11px "Segoe UI", sans-serif';
        ctx.fillText('So sánh 5 chuẩn ma trận của A (' + res.classification + ')', padL, 20);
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
  let quizSubject = null; // null = chưa chọn, khi mở trang sẽ lấy môn của bài học gần nhất
  let quizFilterLesson = 'all';
  let quizRenderList = [];
  let quizShuffledOptions = {};

  function prepareQuizList(shouldShuffle) {
    const base = QUIZZES.filter((q) =>
      (quizSubject === 'all' || subjectOf(q.lessonId).id === quizSubject) &&
      (quizFilterLesson === 'all' || String(q.lessonId) === quizFilterLesson));
    quizRenderList = shouldShuffle ? shuffleArray(base) : base.slice();
    quizShuffledOptions = {};
    quizRenderList.forEach((q) => {
      if (q.type === 'mcq') {
        quizShuffledOptions[q.id] = shouldShuffle ? shuffleArray(q.options) : q.options.slice();
      }
    });
  }

  async function renderPractice(lessonParam) {
    if (LESSONS.some((l) => String(l.id) === lessonParam)) {
      quizSubject = subjectOf(lessonParam).id;
      quizFilterLesson = lessonParam;
    } else if (!quizSubject) {
      quizSubject = subjectOf(Store.getState().lastLessonId || 9).id;
    }
    if (!QUIZZES.length) {
      breadcrumbEl.innerHTML = 'MathHelp / <strong>Bài tập &amp; Tự kiểm tra</strong>';
      appContent.innerHTML = '<div class="empty-state" role="status"><strong>Đang tải câu hỏi luyện tập...</strong></div>';
      const res = await Store.loadQuizzes();
      if (parseRoute().segments[0] !== 'practice') return; // người học đã sang trang khác trong lúc chờ
      if (!res.ok) {
        appContent.innerHTML =
          '<div class="empty-state" role="alert"><strong>Chưa tải được câu hỏi</strong>' +
          '<p style="margin:0.4rem 0 0.85rem;">' + MR.escapeHTML(res.error) + '</p>' +
          '<button type="button" id="btn-retry-quizzes" class="btn btn-primary btn-sm">Thử lại</button></div>';
        document.getElementById('btn-retry-quizzes').addEventListener('click', () => renderPractice(lessonParam));
        return;
      }
      QUIZZES = res.quizzes.slice().sort((a, b) => a.lessonId - b.lessonId);
    }
    prepareQuizList(false);
    paintPracticeView();
  }

  function paintPracticeView() {
    breadcrumbEl.innerHTML = 'MathHelp / <strong>Bài tập &amp; Tự kiểm tra</strong>';
    const sum = Store.getSummary(LESSONS.length, CORE_IDS, Store.TOTAL_QUIZZES);
    const savedResults = Store.getState().quizResults;
    const codeOf = (lessonId) => LESSONS.find((l) => l.id === lessonId).code;
    const countIn = (ids) => QUIZZES.filter((q) => ids.includes(q.lessonId)).length;
    const lessonOptions = LESSONS.filter((l) =>
      (quizSubject === 'all' || subjectOf(l.id).id === quizSubject) && countIn([l.id]) > 0);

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
          '<span class="pill pill-primary">' + MR.escapeHTML(codeOf(q.lessonId)) + '</span>' +
          '<span class="pill pill-muted">' + (q.type === 'mcq' ? 'Trắc nghiệm' : 'Nhập số') + '</span>' +
          '</div>' +
          '<span class="pill pill-emerald" data-qz-solved="' + q.id + '"' + (solvedBefore ? '' : ' hidden') + '>✓ Đã làm đúng</span>' +
          '</div>' +
          '<h3 style="margin-bottom:0.45rem;">Câu ' + (idx + 1) + ': ' + MR.escapeHTML(q.title) + '</h3>' +
          '<div class="math-scroll" style="font-size:0.97rem;">' + q.questionHTML + '</div>' +
          bodyHTML +
          '<div class="quiz-actions-row">' +
          '<button type="button" class="btn btn-primary btn-sm" data-qz-check="' + q.id + '">Kiểm tra đáp án</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-qz-hint="' + q.id + '">Xem gợi ý</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-qz-retry="' + q.id + '">Thử lại</button>' +
          '<a class="btn btn-secondary btn-sm" style="margin-left:auto;" href="#/lesson/' + q.lessonId + '">Ôn lại ' + MR.escapeHTML(codeOf(q.lessonId)) + '</a>' +
          '</div>' +
          '<div id="qzhint-' + q.id + '" class="hint-box" hidden></div>' +
          '<div id="qzfb-' + q.id + '" role="status" aria-live="polite" style="margin-top:0.75rem;"></div>' +
          '</article>'
        );
      })
      .join('');

    appContent.innerHTML =
      '<div class="card" style="margin-bottom:1.15rem;">' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem;">' +
      '<div>' +
      '<h1 style="font-size:1.5rem; margin:0 0 0.25rem;">Bài tập luyện tập theo chủ đề</h1>' +
      '<p style="margin:0; font-size:0.9rem; color:var(--text-muted);">Chọn môn, chọn bài rồi làm. Câu nhập số nhận cả dấu phẩy và dấu chấm. ' +
      (sum.canSave ? 'Kết quả được lưu vào tài khoản của bạn.' : 'Bạn đang làm thử ở chế độ Khách, kết quả không được lưu.') + '</p>' +
      '</div>' +
      '<span id="quiz-solved-pill" class="pill pill-emerald" style="font-size:0.88rem; padding:0.4rem 0.85rem;">Đã làm đúng: ' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu</span>' +
      '</div>' +
      '</div>' +

      '<div class="quiz-controls">' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;" role="group" aria-label="Lọc câu hỏi theo môn">' +
      [{ k: 'all', label: 'Tất cả (' + QUIZZES.length + ')' }]
        .concat(SUBJECTS.map((s) => ({ k: s.id, label: s.name + ' (' + countIn(s.ids) + ')' })))
        .map(
          (f) =>
            '<button type="button" class="btn btn-sm ' +
            (quizSubject === f.k ? 'btn-primary' : 'btn-secondary') +
            '" data-qz-subject="' + f.k + '">' + MR.escapeHTML(f.label) + '</button>'
        )
        .join('') +
      '<select id="quiz-lesson-select" class="select quiz-lesson-select" aria-label="Chọn bài">' +
      '<option value="all">Mọi bài</option>' +
      lessonOptions.map((l) =>
        '<option value="' + l.id + '"' + (quizFilterLesson === String(l.id) ? ' selected' : '') + '>' +
        MR.escapeHTML(l.code + ': ' + l.shortTitle + ' (' + countIn([l.id]) + ')') + '</option>').join('') +
      '</select>' +
      '</div>' +
      '<button type="button" id="btn-shuffle-quiz" class="btn btn-secondary btn-sm">🔀 Trộn câu hỏi &amp; phương án</button>' +
      '</div>' +

      cardsHTML;

    // Bind filter buttons
    appContent.querySelectorAll('[data-qz-subject]').forEach((btn) => {
      btn.addEventListener('click', () => {
        quizSubject = btn.dataset.qzSubject;
        quizFilterLesson = 'all';
        prepareQuizList(false);
        paintPracticeView();
      });
    });
    document.getElementById('quiz-lesson-select').addEventListener('change', (e) => {
      quizFilterLesson = e.target.value;
      prepareQuizList(false);
      paintPracticeView();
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

      hintBtn.addEventListener('click', async () => {
        if (!hintBox.textContent) {
          hintBtn.disabled = true;
          const res = await Store.loadQuizHint(q.id);
          hintBtn.disabled = false;
          if (!res.ok) {
            FX.toast('Chưa tải được gợi ý. ' + res.error, 'error');
            return;
          }
          hintBox.innerHTML = '<strong>Gợi ý từng bước:</strong> ' + MR.escapeHTML(res.hint);
        }
        hintBox.hidden = !hintBox.hidden;
        hintBtn.textContent = hintBox.hidden ? 'Xem gợi ý' : 'Ẩn gợi ý';
      });

      retryBtn.addEventListener('click', () => {
        fbBox.innerHTML = '';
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

      // Mỗi lần nộp có một mã riêng. Nếu mất mạng giữa chừng và người học bấm lại với CÙNG đáp án,
      // mã cũ được dùng lại nên máy chủ nhận ra và không tính thêm một lần làm.
      let unconfirmed = null; // { key, submissionId } của lần nộp chưa nhận được phản hồi

      checkBtn.addEventListener('click', async () => {
        if (checkBtn.disabled) return; // chống nhấp đúp
        let answer;
        if (q.type === 'mcq') {
          const picked = appContent.querySelector('input[name="qz-' + q.id + '"]:checked');
          if (!picked) {
            fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">Hãy chọn một phương án trước khi kiểm tra.</div>';
            return;
          }
          answer = { optionId: picked.value };
        } else {
          const inp = document.getElementById('qzin-' + q.id);
          inp.classList.remove('is-invalid');
          if (!parseNumberCell(inp.value).ok) {
            inp.classList.add('is-invalid');
            fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">Vui lòng nhập một giá trị số hợp lệ trước khi kiểm tra.</div>';
            return;
          }
          answer = { value: inp.value.trim() };
        }

        const key = JSON.stringify(answer);
        const submissionId = unconfirmed && unconfirmed.key === key ? unconfirmed.submissionId : Store.newSubmissionId();
        unconfirmed = { key, submissionId };
        checkBtn.disabled = true;
        checkBtn.classList.add('is-busy');
        fbBox.innerHTML = '<div class="callout callout-info" style="margin:0;">Đang chấm bài...</div>';

        const res = await Store.submitQuizAnswer(q.id, submissionId, answer);
        checkBtn.disabled = false;
        checkBtn.classList.remove('is-busy');

        if (!res.ok) {
          // Đáp án đang chọn vẫn còn nguyên; không báo đúng/sai hay "đã lưu" khi chưa có xác nhận.
          const detail = (res.fields && (res.fields.value || res.fields.optionId)) || res.error;
          fbBox.innerHTML =
            '<div class="callout callout-err" style="margin:0;"><strong>Chưa nộp được bài.</strong> ' +
            MR.escapeHTML(detail) + ' Bấm “Kiểm tra đáp án” để thử lại.</div>';
          return;
        }
        unconfirmed = null;

        const data = res.data;
        const note = data.saved
          ? '<div style="margin-top:0.45rem; font-size:0.84rem; color:var(--text-muted);">Đã lưu · Số lần làm câu này: ' + data.result.attempts +
            (!data.correct && data.result.correct ? ' · Bạn đã từng làm đúng nên câu này vẫn được tính' : '') + '</div>'
          : '<div style="margin-top:0.45rem; font-size:0.84rem; color:var(--text-muted);">Chế độ Khách: kết quả này không được lưu.</div>';
        // solutionHTML là nội dung soạn sẵn từ máy chủ của ta, không chứa dữ liệu người dùng nhập.
        fbBox.innerHTML = data.correct
          ? '<div class="callout callout-ok" style="margin:0;"><strong>Chính xác!</strong> ' + data.solutionHTML + note + '</div>'
          : '<div class="callout callout-err" style="margin:0;"><strong>Chưa chính xác.</strong> Hướng dẫn từng bước: ' + data.solutionHTML + note + '</div>';
        if (data.correct) {
          FX.burst();
          FX.toast(data.saved ? 'Chính xác! Đã lưu kết quả luyện tập.' : 'Chính xác!', 'success');
        }
      });
    });
  }

  /** Cập nhật số câu đã giải mà không vẽ lại trang, để không mất đáp án đang chọn dở. */
  function syncPracticeUI() {
    const pill = document.getElementById('quiz-solved-pill');
    if (!pill) return;
    const sum = Store.getSummary(LESSONS.length, CORE_IDS, Store.TOTAL_QUIZZES);
    pill.textContent = 'Đã làm đúng: ' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu';
    const results = Store.getState().quizResults;
    appContent.querySelectorAll('[data-qz-solved]').forEach((el) => {
      const r = results[el.dataset.qzSolved];
      el.hidden = !(r && r.correct);
    });
  }

  /* =====================================================================
     ROUTER, CMD+K SEARCH MODAL & KEYBOARD STEPPER
     ===================================================================== */
  const searchModal = document.getElementById('search-modal');
  const searchResultsList = document.getElementById('search-results-list');

  function closeSearchModal() {
    if (searchModal) searchModal.hidden = true;
  }

  function renderSearchHits(query) {
    if (!searchResultsList) return;
    const q = normalizeVN(String(query || '').trim());
    const toolItems = [
      { title: 'Công cụ: Phép chiếu & Bình phương tối thiểu', sub: 'Bài 9 · Hệ chuẩn tắc, cột trụ D & khớp parabol', href: '#/tools/projection', badge: 'Công cụ' },
      { title: 'Công cụ: SVD & Giả nghịch đảo Moore–Penrose A⁺', sub: 'Bài 11 & 13 · 4 không gian cơ bản & 4 tiên đề', href: '#/tools/svd', badge: 'Công cụ' },
      { title: 'Công cụ: Đối xứng, Cholesky & 5 Chuẩn ma trận', sub: 'Bài 10 · Xác định dương, LLᵀ & chuẩn phổ', href: '#/tools/symmetric', badge: 'Công cụ' },
      { title: 'Ngân hàng ' + Store.TOTAL_QUIZZES + ' bài tập tự kiểm tra', sub: 'Trắc nghiệm & nhập số có gợi ý từng bước', href: '#/practice', badge: 'Luyện tập' }
    ];

    const lessonHits = LESSONS.filter((les) => {
      if (!q) return true;
      const hay = normalizeVN([les.code, les.title, les.summary, les.keywords.join(' '), subjectOf(les.id).name].join(' '));
      return hay.includes(q);
    }).map((les) => ({
      title: les.code + ': ' + les.title,
      sub: les.summary,
      href: '#/lesson/' + les.id,
      badge: les.isCore ? 'Trọng tâm' : subjectOf(les.id).name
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
    searchModal.hidden = false;
    renderSearchHits(searchInput ? searchInput.value : '');
    setTimeout(() => searchInput && searchInput.focus(), 20);
  }

  document.getElementById('btn-open-search')?.addEventListener('click', openSearchModal);
  document.getElementById('btn-close-search')?.addEventListener('click', closeSearchModal);
  searchModal?.addEventListener('click', (e) => {
    if (e.target === searchModal) closeSearchModal();
  });

  /**
   * Ghi nhận "đã mở bài". Gọi từ bộ định tuyến chứ không từ hàm vẽ:
   * nếu vẽ → ghi → phát sự kiện → vẽ thì sẽ lặp vô hạn.
   */
  async function openLessonOnServer(lessonId) {
    if (!Store.canSave() || !LESSONS.some((l) => l.id === lessonId)) return;
    const res = await Store.touchLesson(lessonId);
    if (!res.ok) FX.toastSaveError(res, () => openLessonOnServer(lessonId));
  }

  window.addEventListener('mathhelp:statechange', (e) => {
    const kind = e.detail.kind;
    if (locked || !Store.canStudy()) {
      if (!locked) lockWorkspace(); // vừa mất phiên: giấu bài học và dữ liệu cá nhân ngay
      if (kind === 'session') admit();
      return;
    }
    if (kind === 'settings' || kind === 'feedback') return;
    document.body.classList.toggle('is-guest', Store.isGuestAccount());
    if (isBlocked(parseRoute().path)) return routeApp(); // tab khác vừa chuyển sang tài khoản khách
    if (kind === 'session' || kind === 'session-lost' || kind === 'role' || kind === 'account') {
      // Đổi người hoặc đổi chế độ: vẽ lại, trừ trang luyện tập/công cụ (giữ dữ liệu đang nhập).
      const page = parseRoute().segments[0];
      if (page === 'lesson') renderLessonDetail(Number(parseRoute().segments[1]), activeStepIndex);
      else if (page !== 'practice' && page !== 'tools') renderOverview();
    } else if (!parseRoute().segments[0] || parseRoute().segments[0] === 'overview') {
      renderOverview();
    }
    renderSidebar();
    syncLessonStatusUI();
    syncPracticeUI();
  });

  function destroyModels() {
    if (activeOverview3D) {
      activeOverview3D.destroy();
      activeOverview3D = null;
    }
    if (activeLesson3D) {
      activeLesson3D.destroy();
      activeLesson3D = null;
    }
  }

  /* -------------------- Nhớ chỗ đang đọc dở trong bài -------------------- */
  const READING_LINE = 90; // mép dưới thanh trên cùng: mục nào vừa đi qua mốc này là mục đang đọc
  let shownLessonId = null;
  /** Khoảng cách từ đầu trang. Không dùng getBoundingClientRect vì hiệu ứng lúc mở bài đang đẩy nội dung lệch vài px. */
  const pageTop = (el) => (el ? el.offsetTop + pageTop(el.offsetParent) : 0);
  let placeTimer = 0;

  function saveReadingPlace() {
    clearTimeout(placeTimer);
    placeTimer = 0;
    // Chế độ từng bước tự ghi mỗi khi chuyển bước.
    if (locked || shownLessonId === null || lessonReadMode !== 'full') return;
    const passed = [...appContent.querySelectorAll('.al-full-article > .lesson-section')]
      .filter((el) => pageTop(el) - window.scrollY <= READING_LINE).pop();
    Store.saveReadingPlace({
      lessonId: shownLessonId,
      section: passed ? passed.id : null, // null = còn ở đầu bài
      offset: passed ? Math.round(pageTop(passed) - window.scrollY) : 0
    });
  }

  /** Trả về true nếu đã đưa người học về chỗ đọc dở. Lưu theo mục chứ không theo số pixel, để đổi cỡ chữ vẫn đúng mục. */
  function restoreReadingPlace(place) {
    const target = place && place.section && document.getElementById(place.section);
    if (!target) return false;
    const apply = () => window.scrollTo({ top: pageTop(target) - place.offset, behavior: 'instant' });
    apply();
    const y = window.scrollY;
    // Phông chữ tải xong có thể làm chữ dài ra; chỉ chỉnh lại nếu người học chưa cuộn đi.
    document.fonts.ready.then(() => { if (target.isConnected && Math.abs(window.scrollY - y) < 2) apply(); });
    return true;
  }

  if ('scrollRestoration' in history) history.scrollRestoration = 'manual'; // trang tự lo vị trí cuộn
  window.addEventListener('scroll', () => {
    if (!placeTimer) placeTimer = setTimeout(saveReadingPlace, 300);
  }, { passive: true });
  window.addEventListener('pagehide', saveReadingPlace);

  function routeApp() {
    if (locked) return;
    const wanted = parseRoute();
    if (isBlocked(wanted.path)) { // khách mở thẳng địa chỉ của phần khác: đưa về bài được đọc
      const hash = window.location.hash;
      history.replaceState(null, '', '#' + GUEST_ROUTE);
      if (hash.length > 2) FX.toastNeedLogin(hash.slice(1));
      if (shownLessonId === Store.GUEST_LESSON_ID) return; // đang đọc bài đó rồi: giữ nguyên chỗ đọc
    }
    saveReadingPlace(); // bài cũ vẫn còn trên màn hình
    shownLessonId = null;
    let resumed = false;
    closeMobileSidebar();
    closeToolsMenu();
    closeSearchModal();
    destroyModels();
    const { segments, params } = parseRoute();

    if (segments[0] === 'lesson' && segments[1]) {
      const id = Number(segments[1]);
      const saved = Store.getReadingPlace();
      const place = saved && saved.lessonId === id ? saved : null; // chỉ nhớ bài học gần nhất
      renderLessonDetail(id, undefined, place && place.section);
      openLessonOnServer(id);
      if (LESSONS.some((l) => l.id === id)) shownLessonId = id;
      if (lessonReadMode === 'full') resumed = restoreReadingPlace(place);
      if (!place) saveReadingPlace();
    } else if (segments[0] === 'tools') {
      const tool = segments[1] || 'projection';
      if (tool === 'graphs') renderGraph(Number(segments[2]));
      else if (tool === 'svd') renderSvdTool(params.get('preset'));
      else if (tool === 'symmetric') renderSymmetricTool(params.get('preset'));
      else renderProjectionTool(params.get('preset'));
    } else if (segments[0] === 'practice') {
      renderPractice(params.get('lesson'));
    } else {
      renderOverview();
    }

    renderSidebar();
    if (!resumed) window.scrollTo({ top: 0, behavior: 'instant' });
  }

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
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      if (locked) return;
      if (searchModal && !searchModal.hidden) closeSearchModal();
      else openSearchModal();
      return;
    }
    if (e.key === 'Escape') {
      closeMobileSidebar();
      closeToolsMenu();
      closeSearchModal();
      return;
    }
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
    currentSearchQuery = searchInput.value;
    renderSearchHits(currentSearchQuery);
  });

  // Menu Tiện ích trên thanh trên cùng
  const toolsBtn = document.getElementById('btn-tools-menu');
  const toolsMenu = document.getElementById('tools-menu');
  function closeToolsMenu() {
    toolsMenu.hidden = true;
    toolsBtn.setAttribute('aria-expanded', 'false');
  }
  toolsBtn.addEventListener('click', () => {
    toolsMenu.hidden = !toolsMenu.hidden;
    toolsBtn.setAttribute('aria-expanded', String(!toolsMenu.hidden));
  });
  toolsMenu.addEventListener('click', closeToolsMenu);
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.al-nav-menu')) closeToolsMenu();
  });

  /* -------------------- Chỉ người đã đăng nhập mới vào được không gian học -------------------- */
  let locked = true;

  function lockWorkspace() {
    locked = true;
    shownLessonId = null;
    destroyModels();
    closeToolsMenu();
    closeSearchModal();
    document.body.classList.add('is-locked');
    appContent.innerHTML = '<div class="empty-state" role="status"><strong>Đang kiểm tra đăng nhập...</strong></div>';
    renderSidebar();
  }

  function admit() {
    if (Store.canStudy()) {
      if (!locked) return;
      locked = false;
      document.body.classList.toggle('is-guest', Store.isGuestAccount());
      document.body.classList.remove('is-locked');
      routeApp();
    } else if (Store.getState().status === 'offline') {
      appContent.innerHTML =
        '<div class="empty-state" role="alert"><strong>Không kết nối được máy chủ MathHelp</strong>' +
        '<p>Cần máy chủ để kiểm tra đăng nhập trước khi vào học.</p>' +
        '<button type="button" id="btn-retry-session" class="btn btn-primary btn-sm">Thử lại</button></div>';
      document.getElementById('btn-retry-session').addEventListener('click', () => Store.reload());
    } else if (Store.getState().status === 'ready') {
      window.location.replace(Store.exitUrl());
    }
  }

  lockWorkspace();
  // Khách bấm vào phần bị khóa: chỉ báo ở góc, không chuyển trang và không mất chỗ đang đọc.
  document.addEventListener('click', (e) => {
    const link = e.target.closest('a[href^="#/"]');
    if (!link || !isBlocked(link.getAttribute('href').slice(1))) return;
    e.preventDefault();
    FX.toastNeedLogin(link.getAttribute('href').slice(1));
  }, true);
  window.addEventListener('hashchange', routeApp);
  Store.ready.then(admit);
})();
