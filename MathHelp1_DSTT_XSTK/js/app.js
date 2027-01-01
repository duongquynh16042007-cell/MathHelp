/* ==========================================================================
   MathHelp — Study Workspace SPA Controller (app.html)
   Hash Router, Course Switching, Lesson Reader, Linear Algebra Calculators,
   Practice Engine (with Shuffling & Hints), and Local Progress Dashboard
   ========================================================================== */
(function () {
  'use strict';

  const MR = window.MathRender;
  const Store = window.MathHelpStorage;
  const FX = window.MathHelpFX;
  // Người chưa học môn nào và không mở một đích cụ thể thì chọn môn trước.
  const isNewcomer = () => window.MathHelpCourses.ids.every(id => !Store.getSummary(id).started);
  const trial = !Store.getCurrentUser();
  function hasSession() {
    if (trial) return true;
    if (Store.getCurrentUser()) return true;
    location.replace(FX.loginURL(location.hash));
    return false;
  }
  if (!hasSession()) return;
  if (!trial && !location.hash && isNewcomer()) {
    location.replace(FX.pageURL(window.MathHelpSession?.user?.role === 'instructor' ? 'classes.html' : 'index.html#chon-mon'));
    return;
  }
  let sessionUser = Store.getCurrentUser();
  if (trial || window.MathHelpSession?.user) document.getElementById('btn-app-role-modal').hidden = true;
  window.addEventListener('pageshow', e => {
    if (e.persisted && hasSession()) {
      if (sessionUser?.id !== Store.getCurrentUser()?.id) return location.reload();
      sessionUser = Store.getCurrentUser();
      routeApp();
    }
  });
  window.addEventListener('storage', () => {
    const user = Store.getCurrentUser();
    if (trial) { if (user) location.reload(); return; }
    // A sign-out in another tab ends this session, including its return destination.
    if (!user) {
      location.replace(FX.loginURL(''));
      return;
    }
    if (user.id !== sessionUser.id) return location.reload();
    const switched = user.role !== sessionUser.role;
    sessionUser = user;
    if (switched) routeApp();
    else if (course) renderSidebar();
  });
  const Courses = window.MathHelpCourses;
  // Dữ liệu của môn đang mở. Chỉ setCourse() được thay các biến này.
  let course = null;
  let LESSONS = [];
  let QUIZZES = [];
  let activeOverview3D = null;
  let activeLesson3D = null;
  let lessonReadMode = 'steps'; // 'steps' (Algo Lab 3-column) | 'full' (full-article)
  let activeStepIndex = 0;
  let activeLessonRef = null;
  let openFolders = new Set();

  const link = (path) => Courses.href(course.id, path);
  const summary = () => Store.getSummary(course.id);
  const toolHref = (tool) => tool.route + (tool.preset ? '?preset=' + encodeURIComponent(tool.preset) : '');

  function getChapterForLesson(lessonId) {
    return course.chapters.find((ch) => ch.ids.includes(Number(lessonId))) || course.chapters[0];
  }

  // Đổi môn thì bỏ mọi trạng thái tạm của môn cũ. Chế độ đọc là sở thích chung nên giữ lại.
  function setCourse(courseId) {
    if (course?.id === courseId) return;
    course = Courses.get(courseId);
    ({ lessons: LESSONS, quizzes: QUIZZES } = Courses.data(courseId));
    activeLessonRef = null;
    activeStepIndex = 0;
    overviewFilter = 'all';
    quizFilter = { lesson: null, chapter: null };
    openFolders = new Set(course.openFolders);
    searchInput.value = '';
    searchInput.placeholder = course.searchHint;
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
  const collapseBtn = document.getElementById('btn-sidebar-close');
  const drawerLayout = window.matchMedia('(max-width: 1259px)');
  let sidebarCourseId = null;
  let desktopExpanded = false;
  const searchInput = document.getElementById('global-search');
  const syncPill = document.getElementById('sync-status-pill');
  const sideRoleName = document.getElementById('side-role-name');
  const sideProgressMini = document.getElementById('side-progress-mini');

  let overviewFilter = 'all';
  let quizFilter = { lesson: null, chapter: null };

  /* =====================================================================
     HELPERS
     ===================================================================== */
  const normalizeVN = Courses.normalizeVN;

  function parseRoute() {
    const raw = (window.location.hash || '#/home').slice(1); // remove '#'
    const [pathPart, queryPart] = raw.split('?');
    const params = new URLSearchParams(queryPart || '');
    const segments = pathPart.split('/').filter(Boolean);
    if (segments[0] === 'xstk') segments.shift();
    return { path: '/' + segments.join('/'), segments, params };
  }

  const STATUS_PILLS = ['pill-muted', 'pill-amber', 'pill-cyan', 'pill-violet', 'pill-emerald'];
  const STATUS_DOTS = ['', 'in-progress', 'done', 'done', 'done'];
  function statusLabel(text) {
    const level = MathLearning.levels.indexOf(text);
    return { text, cls: STATUS_PILLS[level], dot: STATUS_DOTS[level] };
  }
  // Mức của từng bài theo kết quả đã lưu, tính một lần cho mỗi lượt vẽ.
  const lessonLevels = () => new Map(MathLearning.report(course.id).rows.map((row) => [row.lesson.id, row.status]));

  // Trên màn hình rộng, danh mục chiếm một cột. Màn hình nhỏ dùng ngăn kéo phủ lên bài học.
  const mainNav = document.querySelector('.al-nav');
  const compactNav = matchMedia('(max-width: 900px)');
  function placeNavigation() {
    if (compactNav.matches) document.querySelector('.al-topbar').after(mainNav);
    else document.querySelector('.al-topbar-left').append(mainNav);
  }
  placeNavigation();
  compactNav.addEventListener('change', placeNavigation);

  function syncSidebar() {
    const drawer = drawerLayout.matches;
    const expanded = drawer ? sidebarEl.classList.contains('open') : desktopExpanded;
    sidebarEl.hidden = !drawer && !expanded;
    sidebarEl.inert = !expanded;
    menuBtn.hidden = expanded;
    menuBtn.setAttribute('aria-expanded', String(expanded));
    collapseBtn.setAttribute('aria-expanded', String(expanded));
    menuBtn.title = 'Hiện danh mục bài học' + (course ? ' · ' + course.name : '');
    menuBtn.setAttribute('aria-label', menuBtn.title);
  }

  function closeMobileSidebar() {
    const wasOpen = sidebarEl.classList.contains('open');
    if (wasOpen) {
      appContent.inert = appContent.hasAttribute('aria-busy');
      mainNav.inert = document.querySelector('.al-topbar').inert = false;
    }
    sidebarEl.classList.remove('open');
    overlayEl.classList.remove('show');
    syncSidebar();
    if (wasOpen && !menuBtn.hidden) menuBtn.focus({preventScroll:true});
  }

  function openMobileSidebar() {
    sidebarEl.classList.add('open');
    syncSidebar();
    appContent.inert = true;
    mainNav.inert = document.querySelector('.al-topbar').inert = true;
    collapseBtn.focus({preventScroll:true});
    overlayEl.classList.add('show');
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
    const activeTab = page === 'exam' ? 'practice' : page === 'lesson' ? 'roadmap' : ['roadmap','tools','practice'].includes(page) ? page : 'home';

    document.querySelectorAll('[data-top-tab]').forEach((a) => {
      a.classList.toggle('active', a.dataset.topTab === activeTab);
      if (a.dataset.topTab === activeTab) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });

    const sum = summary();
    renderCourseChrome();
    if (treeRoot) {
      // Ensure active lesson's chapter folder stays open
      if (route.segments[0] === 'lesson') {
        const ch = getChapterForLesson(Number(route.segments[1]));
        if (ch) openFolders.add(ch.id);
      } else if (route.segments[0] === 'tools' || route.segments[0] === 'practice') {
        openFolders.add('tools');
      }

      const levels = lessonLevels();
      const doneCount = (arr) => arr.filter((l) => Store.getLessonStatus(l.id, course.id) === 'completed').length;

      const makeLessonRows = (arr) =>
        arr
          .map((les) => {
            const info = statusLabel(levels.get(les.id));
            const isActive = route.path === '/lesson/' + les.id;
            return (
              '<li>' +
              '<a class="tree-item' + (isActive ? ' active' : '') + '" href="' + link('/lesson/' + les.id) + '">' +
              '<span class="tree-item-main">' +
              '<span class="status-dot ' + info.dot + '" title="' + info.text + '" aria-hidden="true"></span>' +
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

      const chaptersHTML = course.chapters.map((ch) => {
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

      const toolsHTML = course.tools
        .map((t) => ({ route: '/tools/' + t.id, label: t.label }))
        .concat({ route: '/practice', label: 'Luyện tập (' + QUIZZES.length + ' câu hỏi)' })
        .map((t) => {
          const isActive = route.path === t.route;
          return (
            '<li><a class="tree-item' + (isActive ? ' active' : '') + '" href="' + link(t.route) + '">' +
            '<span class="tree-item-main"><span class="tree-item-text">' + MR.escapeHTML(t.label) + '</span></span>' +
            '</a></li>'
          );
        })
        .join('');

      treeRoot.innerHTML =
        chaptersHTML +
        makeFolder("tools", "Phòng thí nghiệm & Bài tập", String(course.tools.length + 1), toolsHTML);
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
    if (sideRoleName) {
      const name = trial ? 'Đang học thử' : sessionUser.fullName || sum.roleLabel;
      sideRoleName.textContent = sideRoleName.title = name;
      document.getElementById('side-role-kind').textContent = trial ? 'Lưu trên trình duyệt này' : sessionUser.role === 'instructor' ? 'Giảng viên' : 'Sinh viên';
    }
    if (sideProgressMini) sideProgressMini.textContent = sum.completed + '/' + sum.totalLessons;
    const progressBar = document.getElementById('side-progress-bar');
    if (progressBar) progressBar.style.width = sum.pct + '%';
    if (syncPill) {
      syncPill.textContent = window.MathHelpSession?.user ? 'Tài khoản trên máy chủ' : 'Lưu trên trình duyệt';
    }
  }

  // Tên môn và các liên kết cố định trong app.html.
  function renderCourseChrome() {
    document.querySelectorAll('[data-course-path]').forEach((a) => {
      a.setAttribute('href', link(a.dataset.coursePath || '/tools/' + course.tools[0].id));
    });
    document.getElementById('side-course-name').textContent = course.name;
    document.getElementById('side-course-count').textContent = LESSONS.length + ' bài';
  }

  /* =====================================================================
     VIEW 1: OVERVIEW & PROGRESS DASHBOARD (#/home)
     ===================================================================== */
  function homeCoursesHTML() {
    const cards = Courses.ids.map(id => {
      const subject = Courses.get(id);
      const symbol = id === 'dstt'
        ? '<path d="M8 4H4v20h4m12-20h4v20h-4M10 10h1m6 0h1m-8 8h1m6 0h1"/>'
        : '<path d="M2 23h24M2 20C10 20 9 5 14 5s4 15 12 15"/><path d="M14 9v11" stroke-dasharray="2 3"/>';
      return '<a class="home-course" data-course="' + id + '" href="' + Courses.href(id, '/roadmap') + '">' +
        '<svg class="home-course-icon" viewBox="0 0 28 28" aria-hidden="true">' + symbol + '</svg>' +
        '<span><strong>' + MR.escapeHTML(subject.name) + '</strong>' +
        '<small>' + subject.lessonIds.length + ' bài học · ' + subject.quizIds.length + ' bài tập · ' + subject.tools.length + ' công cụ</small></span>' +
        '<span class="sr-only">Mở lộ trình học tập</span>' +
        '<svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12h16m-6-6 6 6-6 6"/></svg></a>';
    });
    return '<h1 class="home-title" id="home-title">Môn học của bạn</h1>' +
      '<nav class="home-courses" aria-labelledby="home-title">' + cards.join('') + '</nav>';
  }

  async function showTasks(host) {
    const result=await window.MathHelpSession.request('classes');
    if (!host.isConnected) return;
    if (!result.ok) { host.textContent=result.error; return; }
    const tasks=result.classes.flatMap(group=>group.tasks.map(task=>({...task,group}))).sort((a,b)=>a.due-b.due);
    if(!tasks.length) return;
    host.className='card class-tasks';
    host.innerHTML='<h2>Bài được giao</h2>';
    for(const task of tasks) {
      const row=document.createElement('div');
      const a=document.createElement('a');
      const c=Courses.get(task.group.course);
      const target=task.lesson?'/lesson/'+task.lesson:`/exam?chapter=${task.chapter}&count=${task.amount}&minutes=${task.minutes}`;
      a.href=Courses.href(c.id,target);
      a.textContent=task.group.title+' · '+c.name+' · '+(task.lesson?'Bài '+task.lesson:'Đề thi thử · '+task.amount+' câu · '+task.minutes+' phút');
      row.append(a,document.createElement('br'),(task.due<Date.now()?'Đã quá hạn · ':'Hạn nộp · ')+new Date(task.due).toLocaleString('vi-VN'));
      host.append(row);
    }
  }

  function renderOverview() {
    const sum = summary();
    const lastLesson = LESSONS.find((l) => l.id === sum.lastLessonId) || LESSONS[0];

    const onHome = parseRoute().segments[0] !== "roadmap";
    breadcrumbEl.textContent = onHome ? "Trang chủ" : "Lộ trình học tập";

    const circumference = 2 * Math.PI * 28;
    const offset = circumference * (1 - sum.pct / 100);

    const levels = lessonLevels();
    const filtered = LESSONS.filter((les) =>
      overviewFilter === 'all' || (overviewFilter === 'core' ? les.isCore : levels.get(les.id) === overviewFilter));

    const lessonCardsHTML = filtered.length
      ? filtered
          .map((les, i) => {
            const ch = getChapterForLesson(les.id);
            const newChapter = !i || ch !== getChapterForLesson(filtered[i-1].id);
            const st = statusLabel(levels.get(les.id));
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
              '<a class="btn btn-primary btn-sm" href="' + link('/lesson/' + les.id) + '">Mở bài học</a>' +
              (tool ? '<a class="btn btn-secondary btn-sm" href="' + toolHref(tool) + '">Mở công cụ</a>' : '') +
              '</div>' +
              '</article>'
            );
          })
          .join('')
      : '<div class="empty-state" style="grid-column:1/-1;">' +
        '<strong>Không tìm thấy bài học phù hợp</strong>' +
        '<p style="margin:0.4rem 0 0.85rem;">Thử xóa bộ lọc hoặc tìm từ khóa khác như ' + course.searchSamples + '.</p>' +
        '<button type="button" id="btn-clear-search" class="btn btn-secondary btn-sm">Xem tất cả ' + LESSONS.length + ' bài</button>' +
        '</div>';

    if (activeOverview3D) {
      activeOverview3D.destroy();
      activeOverview3D = null;
    }

    appContent.innerHTML =
      '<div class="al-page-wrap al-fresh">' +
      (onHome ?
      homeCoursesHTML() +
      '<div id="class-tasks"></div>' +
      '<section class="continue-banner">' +
      '<div>' +
      '<span class="pill pill-primary" style="margin-bottom:0.45rem;">' +
      MR.escapeHTML(course.name) +
      '</span>' +
      '<h2>' + MR.escapeHTML(lastLesson.code + " — " + lastLesson.title) + '</h2>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.55rem; margin-top:0.95rem;">' +
      '<a class="btn btn-primary" href="' + link('/lesson/' + lastLesson.id) + '">' + (sum.started ? 'Học tiếp' : 'Bắt đầu bài 1') + ' →</a>' +
      '<a class="btn btn-secondary" href="' + link('/exam') + '">Thi thử</a>' +
      '<a class="btn btn-secondary" href="' + link('/roadmap') + '">Lộ trình học tập</a>' +
      '</div>' +
      '</div>' +
      (course.id === 'xstk'
        ? '<div class="continue-banner-chart" id="xs-home-chart"></div>'
        : '<img class="continue-banner-art" src="assets/images/hero-3d-crystal.jpg" alt="Minh họa 3D Đại số tuyến tính">') +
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
      '<h3>Đã đọc xong</h3>' +
      '<div class="stat-big">' + sum.completed + ' / ' + sum.totalLessons + ' bài</div>' +
      '<span style="font-size:0.82rem; color:var(--text-muted);">Đang đọc dở: ' + sum.inProgress + ' bài</span>' +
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

      MathLearning.dashboard(course.id) +
      (course.id === 'xstk' ? xstkToolStrip() :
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
      '</section>') :
      '<div class="roadmap-head"><div><h1 class="roadmap-title">Lộ trình học tập</h1><p class="course-line">' + course.name + '</p></div>' +
      '<a class="btn btn-primary" href="' + link('/lesson/' + lastLesson.id) + '">' + (sum.started ? 'Học tiếp ' + lastLesson.code.toLowerCase() : 'Bắt đầu bài 1') + ' →</a></div>' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; justify-content:space-between; gap:0.75rem; margin-bottom:1rem;">' +
      '<h2 style="margin:0; font-size:1.25rem;">Danh sách bài giảng (' + filtered.length + '/' + LESSONS.length + ')</h2>' +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;" role="group" aria-label="Lọc theo trạng thái học">' +
      [
        { k: 'all', label: 'Tất cả' },
        { k: 'core', label: 'Trọng tâm' },
        ...MathLearning.levels.map((level) => ({ k: level, label: level }))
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

    if (onHome && window.MathHelpSession?.user?.role==='student') showTasks(document.getElementById('class-tasks'));
    const homeChart = document.getElementById('xs-home-chart');
    if (homeChart) activeOverview3D = window.XstkCharts.homePreview(homeChart);
    const ov3dCanvas = document.getElementById('ov-3d-canvas');
    if (ov3dCanvas && window.MathHelp3D) {
      activeOverview3D = window.MathHelp3D.mount(ov3dCanvas, {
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
    if (FX) FX.initTilt(appContent);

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
    MathReader.reset();
    const lesson = LESSONS.find((l) => l.id === Number(lessonId));
    if (!lesson) {
      appContent.innerHTML =
        '<div class="empty-state"><h2>Không tìm thấy bài học</h2><p>Bài học bạn chọn không tồn tại trong bộ tài liệu.</p><a class="btn btn-primary" href="' + link('/home') + '">Về trang chủ</a></div>';
      return;
    }

    if (activeLesson3D) {
      activeLesson3D.destroy();
      activeLesson3D = null;
    }

    if (initialStep === undefined) Store.touchLesson(lesson.id, course.id);
    renderSidebar();

    const state = Store.getState();
    const curStatus = Store.getLessonStatus(lesson.id, course.id);
    const stInfo = statusLabel(lessonLevels().get(lesson.id));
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
        const linkHref = ex.toolLink ? toolHref(ex.toolLink) : '';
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
    const position = state.progressByCourse[course.id].reader[lesson.id];
    if (initialStep === undefined) {
      lessonReadMode = position?.mode || 'steps';
      initialStep = position?.step || 0;
    }
    const savePosition = (section='') => Store.savePosition(course.id, lesson.id, {mode:lessonReadMode,step:activeStepIndex,section});
    if (activeLessonRef !== lesson.id) {
      activeLessonRef = lesson.id;
      activeStepIndex = typeof initialStep === 'number' ? Math.max(0, Math.min(steps.length - 1, initialStep)) : 0;
    } else if (typeof initialStep === 'number') {
      activeStepIndex = Math.max(0, Math.min(steps.length - 1, initialStep));
    } else {
      activeStepIndex = Math.max(0, Math.min(steps.length - 1, activeStepIndex));
    }

    const codeLines = lesson.formulas || FORMULA_SNIPPETS[lesson.id] || FORMULA_SNIPPETS.default;
    const chapter = getChapterForLesson(lesson.id);
    const hasPractice = course.practiceIds.includes(lesson.id);

    const labHTML = '<div class="reader-controls"><button type="button" class="btn btn-secondary btn-sm" data-fold aria-controls="lesson-lab">Thu gọn</button>' +
          '<button type="button" class="btn btn-secondary btn-sm" data-expand aria-haspopup="dialog">Toàn màn hình</button></div>' +
          '<div id="lesson-lab"></div>';
    const modelSection = lesson.sections.find(sec => /mô hình|mô phỏng|thanh trượt/i.test(sec.html)) || lesson.sections[0];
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
            sec.html + (sec === modelSection ? labHTML : '') +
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
      (prevLes ? '<a class="btn btn-secondary" href="' + link('/lesson/' + prevLes.id) + '">← ' + MR.escapeHTML(prevLes.code + ': ' + prevLes.shortTitle) + '</a>' : '<span></span>') +
      (nextLes ? '<a class="btn btn-primary" href="' + link('/lesson/' + nextLes.id) + '">' + MR.escapeHTML(nextLes.code + ': ' + nextLes.shortTitle) + ' →</a>' : '<a class="btn btn-primary" href="' + link('/practice') + '">Chuyển sang Luyện tập →</a>') +
      '</nav>' +
      '</div>';

    const toolButtonsHTML = (lesson.relatedTools || [])
      .map((t) => '<a class="btn btn-secondary btn-sm" href="' + toolHref(t) + '">' + MR.escapeHTML(t.label) + '</a>')
      .join('');

    appContent.innerHTML =
      '<div class="al-lesson-workspace al-fresh">' +
      /* ---------- CENTER COLUMN (Lesson Title + Isometric Visual Stage + Stepper OR Full Reader) ---------- */
      '<section class="al-lesson-center">' +
      '<div class="al-lesson-head">' +
      '<div style="min-width:0; flex:1;">' +
      '<div class="lesson-location">' + course.name + ' · ' + chapter.label + ' · ' + lesson.code + '</div>' +
      '<h1>' + MR.escapeHTML(lesson.title) + '</h1>' +
      '<div style="display:flex; flex-wrap:wrap; align-items:center; gap:8px;">' +
      '<div class="al-mode-switch" role="group" aria-label="Chế độ xem bài học">' +
      '<button type="button" class="al-mode-btn' + (lessonReadMode === 'steps' ? ' active' : '') + '" data-read-mode="steps">Từng bước</button>' +
      '<button type="button" class="al-mode-btn' + (lessonReadMode === 'full' ? ' active' : '') + '" data-read-mode="full">Đọc toàn bài</button>' +
      '</div>' +
      '<span class="pill ' + stInfo.cls + '" id="lesson-status-badge">' + stInfo.text + '</span>' +
      '</div>' +
      (lesson.sourceNote
        ? '<details class="lesson-source"><summary>Kiến thức cần có và nguồn</summary><p><strong>Cần biết trước:</strong> ' + MR.escapeHTML(lesson.prerequisites) + '</p><p><strong>Nguồn:</strong> ' + MR.escapeHTML(lesson.sourceNote) + '</p></details>'
        : '') +
      '</div>' +
      '</div>' +

      instructorBanner +

      (lessonReadMode === 'steps'
        ? labHTML +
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
      '<button type="button" class="btn btn-sm ' + (curStatus === 'not_started' ? 'btn-primary' : 'btn-secondary') + '" data-set-status="not_started">Chưa xem</button>' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'in_progress' ? 'btn-primary' : 'btn-secondary') + '" data-set-status="in_progress">Đang đọc</button>' +
      '<button type="button" class="btn btn-sm ' + (curStatus === 'completed' ? 'btn-success' : 'btn-secondary') + '" data-set-status="completed">✓ Đọc xong</button>' +
      '</div>' +
      '<p id="lesson-mastery" class="course-line" role="status"></p><details class="lesson-source"><summary>Cách tính các mức</summary><p>' + MathLearning.rule + '</p></details>' +
      '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-top:10px; padding-top:10px; border-top:1px solid var(--border-soft);">' +
      toolButtonsHTML +
      '<a class="btn btn-secondary btn-sm" href="' + link(hasPractice ? '/practice?lesson=' + lesson.id : '/practice') + '">' + (hasPractice ? 'Bài tập ' + MR.escapeHTML(lesson.code) : 'Tất cả bài luyện tập') + '</a>' +
      '<button type="button" id="btn-lesson-ai-quiz" class="btn btn-secondary btn-sm" aria-haspopup="dialog">AI tạo câu hỏi</button>' +
      '</div>' +
      '</section>' +
      '</aside>' +
      '</div>';

    function showMastery() {
      const row = MathLearning.report(course.id).rows.find(r => r.lesson.id === lesson.id);
      document.getElementById('lesson-mastery').textContent = row.status + ' · Luyện tập ' + row.solved + '/' + row.total +
        (row.complete && !row.mastered ? '. ' + MathLearning.guidance(row) : '');
      const badge = document.getElementById('lesson-status-badge'), info = statusLabel(row.status);
      badge.className = 'pill ' + info.cls;
      badge.textContent = info.text;
    }
    showMastery();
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
        const saved = Store.recordCheck(lesson.id, !!opt?.correct, course.id);
        showMastery();
        if (opt && opt.correct) {
          fbBox.innerHTML =
            '<div class="callout callout-ok" style="margin:0;"><strong>Chính xác!</strong> ' + MR.escapeHTML(qc.explanation) + '</div>';
          if (FX) {
            FX.burst();
            FX.toast(saved ? 'Chính xác!' : 'Chính xác! Kết quả chưa được lưu.', saved ? 'success' : 'error');
          }
        } else {
          fbBox.innerHTML =
            '<div class="callout callout-err" style="margin:0;"><strong>Thử lại.</strong> ' + MR.escapeHTML(qc.hint || lesson.mistakes[0]) +
            '<details><summary>Xem lời giải</summary>' + MR.escapeHTML(qc.explanation) + '</details></div>';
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
        if (lessonReadMode === btn.dataset.readMode) return;
        lessonReadMode = btn.dataset.readMode;
        savePosition(lessonReadMode === 'full' ? steps[activeStepIndex].id : '');
        renderLessonDetail(lesson.id, activeStepIndex);
        appContent.querySelector('.al-mode-btn.active').focus({preventScroll:true});
        if (lessonReadMode === 'steps') document.getElementById('al-step-card').scrollIntoView({block:'start',behavior:'instant'});
      });
    });

    const quizAI=document.getElementById('btn-lesson-ai-quiz');
    quizAI.hidden=trial;
    quizAI.addEventListener('click', () => window.MathPractice.openQuiz(lesson.id));

    // Bind Status Buttons
    appContent.querySelectorAll('[data-set-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const saved = Store.setLessonStatus(lesson.id, btn.dataset.setStatus, course.id);
        if (saved && btn.dataset.setStatus === 'completed' && FX) {
          FX.burst();
          FX.toast('Đã đọc xong ' + lesson.code + '.', 'success');
        }
        renderLessonDetail(lesson.id, activeStepIndex);
      });
    });

    activeLesson3D = MathReader.lab(document.getElementById('lesson-lab'), course.id === 'xstk' ? window.XstkLab : window.MathLab, lesson.id);
    if (lessonReadMode === 'full') {
      const head=appContent.querySelector('.al-lesson-head');
      const switchRow=head.querySelector('.al-mode-switch').parentElement;
      switchRow.classList.add('reader-switch');
      head.after(switchRow);
      MathReader.article(appContent, position, section => {
        const index=steps.findIndex(st=>st.id===section);
        if(index>=0) activeStepIndex=index;
        savePosition(section);
      });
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

    // Render Active Step in Right Rail & Horizontal Stepper (Algo Lab 4-way sync)
    function syncActiveStep(direction) {
      if (direction) savePosition();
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
            if (Store.setLessonStatus(lesson.id, 'completed', course.id) && FX) {
              FX.burst();
              FX.toast('Đã đọc xong ' + lesson.code + '.', 'success');
            }
            window.location.hash = link(nextLes ? '/lesson/' + nextLes.id : '/practice');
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

  // Bốn công cụ của môn trên trang chủ, thay cho dải mô hình 3D của Đại số.
  function xstkToolStrip() {
    return '<section aria-labelledby="home-tools"><h2 id="home-tools" style="font-size:1.25rem;">Công cụ</h2><div class="lesson-list-grid">' +
      course.tools.map((t) =>
        '<article class="card lesson-card-item"><h3 style="margin:0;">' + MR.escapeHTML(t.title) + '</h3>' +
        '<p style="margin:0; color:var(--text-muted); font-size:.9rem;">' + MR.escapeHTML(t.sub) + '</p>' +
        '<div style="margin-top:auto;"><a class="btn btn-secondary btn-sm" href="' + link('/tools/' + t.id) + '">Mở công cụ</a></div></article>'
      ).join('') + '</div></section>';
  }

  /* =====================================================================
     COMMON TOOL HEADER
     ===================================================================== */
  // Redraw the last computed plot without parsing edits or resetting form state.
  function toolTabsHTML(activeTool) {
    const lessonId = lessonForTool(activeTool);
    return (
      '<div class="tool-tabs tool-tabs-' + course.tools.length + '" role="navigation" aria-label="Chuyển đổi công cụ tương tác">' +
      course.tools
        .map((t) => '<a class="tool-tab-link' + (t.id === activeTool ? ' active' : '') + '" href="' + link('/tools/' + t.id) + '">' + MR.escapeHTML(t.tab) + '</a>')
        .join('') +
      '</div>' +
      '<a class="tool-back" href="' + link('/lesson/' + lessonId) + '">← Quay lại Bài ' + lessonId + '</a>'
    );
  }

  // Bài để quay lại: bài vừa đọc nếu nó dùng công cụ này, rồi tới bài có ví dụ trùng bộ dữ liệu mẫu.
  function lessonForTool(toolId) {
    const preset = parseRoute().params.get('preset');
    const usesTool = (lesson, samePreset) =>
      [...(lesson.relatedTools || []), ...lesson.examples.map((ex) => ex.toolLink).filter(Boolean)]
        .some((item) => item.route === link('/tools/' + toolId) && (!samePreset || item.preset === preset));
    const reading = LESSONS.find((lesson) => lesson.id === activeLessonRef);
    if (reading && usesTool(reading)) return reading.id;
    return ((preset && LESSONS.find((lesson) => usesTool(lesson, true))) || { id: course.tools.find((t) => t.id === toolId).lessonId }).id;
  }

  /* =====================================================================
     VIEW 4: PRACTICE & QUIZ ENGINE (#/practice)
     ===================================================================== */
  let quizRenderList = [];
  let quizShuffledOptions = {};

  function filteredQuizzes({ lesson, chapter }) {
    const ids = lesson ? [lesson] : chapter ? course.chapters.find((ch) => ch.id === chapter).ids : null;
    return QUIZZES.filter((q) => !ids || ids.includes(q.lessonId));
  }

  function prepareQuizList(shouldShuffle) {
    const base = filteredQuizzes(quizFilter);
    quizRenderList = shouldShuffle ? shuffleArray(base) : base.slice();
    quizShuffledOptions = {};
    quizRenderList.forEach((q) => {
      if (q.type === 'mcq') {
        quizShuffledOptions[q.id] = shuffleArray(q.options);
      }
    });
  }

  function renderPractice(route) {
    quizFilter = { lesson: route.lessonId || null, chapter: route.chapter || null };
    prepareQuizList(false);
    paintPracticeView();
  }

  // Môn ít bài có câu hỏi dùng hàng nút. Môn có câu hỏi ở mọi bài dùng danh sách chọn cho gọn trên điện thoại.
  function practiceFilterHTML() {
    const count = (filter) => ' (' + filteredQuizzes(filter).length + ')';
    const lessons = course.practiceIds.map((id) => ({ k: 'lesson=' + id, label: 'Bài ' + id + count({ lesson: id }), on: quizFilter.lesson === id }));
    const all = { k: '', label: 'Tất cả (' + QUIZZES.length + ')', on: !quizFilter.lesson && !quizFilter.chapter };
    if (lessons.length <= 6) {
      return '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;" role="group" aria-label="Lọc câu hỏi theo bài">' +
        [all, ...lessons].map((f) =>
          '<button type="button" class="btn btn-sm ' + (f.on ? 'btn-primary' : 'btn-secondary') + '" data-qz-filter="' + f.k + '">' + f.label + '</button>'
        ).join('') + '</div>';
    }
    const option = (f) => '<option value="' + f.k + '"' + (f.on ? ' selected' : '') + '>' + MR.escapeHTML(f.label) + '</option>';
    return '<label class="practice-filter">Lọc câu hỏi<select id="quiz-filter" class="select">' + option(all) +
      '<optgroup label="Theo chương">' +
      course.chapters.map((ch) => option({ k: 'chapter=' + ch.id, label: ch.title + count({ chapter: ch.id }), on: quizFilter.chapter === ch.id })).join('') +
      '</optgroup><optgroup label="Theo bài">' +
      lessons.map((f, i) => option({ ...f, label: f.label.replace(' (', ': ' + LESSONS[i].shortTitle + ' (') })).join('') +
      '</optgroup></select></label>';
  }

  function paintPracticeView() {
    breadcrumbEl.innerHTML = 'MathHelp / <strong>Bài tập &amp; Tự kiểm tra</strong>';
    const sum = summary();
    const savedResults = Store.getProgress(course.id).quizResults;

    const cardsHTML = quizRenderList
      .map((q, idx) => {
        const solvedBefore = savedResults[q.id]?.latest ?? savedResults[q.id]?.correct;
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
          (q.level ? '<span class="pill pill-violet">' + q.level + '</span>' : '') +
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
          '<button type="button" class="btn btn-secondary btn-sm" data-qz-grade="' + q.id + '" aria-haspopup="dialog">AI chấm bài giải</button>' +
          '<a class="btn btn-secondary btn-sm" style="margin-left:auto;" href="' + link('/lesson/' + q.lessonId) + '">Ôn lại Bài ' + q.lessonId + '</a>' +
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
      '<p class="course-line" style="margin:0;">' + course.name + '</p>' +
      '</div>' +
      '<span id="quiz-score" class="pill pill-emerald" style="font-size:0.88rem; padding:0.4rem 0.85rem;">Đã làm đúng: ' + sum.quizSolved + ' / ' + sum.totalQuizzes + ' câu</span>' +
      '</div>' +
      '</div>' +

      '<div class="quiz-controls">' +
      practiceFilterHTML() +
      '<div style="display:flex; flex-wrap:wrap; gap:0.4rem;">' +
      '<a class="btn btn-secondary btn-sm" href="' + link('/exam') + '">Thi thử</a>' +
      '<button type="button" id="btn-ai-quiz" class="btn btn-primary btn-sm" aria-haspopup="dialog">AI tạo câu hỏi mới</button>' +
      '<button type="button" id="btn-shuffle-quiz" class="btn btn-secondary btn-sm">Trộn câu hỏi</button>' +
      '</div>' +
      '</div>' +

      cardsHTML;

    // Bind filter buttons
    appContent.querySelectorAll('[data-qz-filter]').forEach((btn) => {
      btn.setAttribute('aria-pressed', btn.classList.contains('btn-primary'));
      btn.addEventListener('click', () => {
        const filter = btn.dataset.qzFilter;
        location.hash = link('/practice' + (filter && '?' + filter));
      });
    });
    document.getElementById('quiz-filter')?.addEventListener('change', (e) => {
      location.hash = link('/practice' + (e.target.value && '?' + e.target.value));
    });

    document.getElementById('btn-ai-quiz').addEventListener('click', () => {
      const weak = MathLearning.report(course.id).weak.find(row => quizRenderList.some(q=>q.lessonId === row.lesson.id));
      window.MathPractice.openQuiz(quizFilter.lesson || weak?.lesson.id || (quizFilter.chapter ? quizRenderList[0].lessonId : Store.getProgress(course.id).lastLessonId));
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

      appContent.querySelector('[data-qz-grade="' + q.id + '"]').addEventListener('click', () => {
        window.MathPractice.openGrade(q);
      });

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
        let given = '';
        if (q.type === 'mcq') {
          const picked = appContent.querySelector('input[name="qz-' + q.id + '"]:checked');
          if (!picked) {
            fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">Hãy chọn một phương án trước khi kiểm tra.</div>';
            return;
          }
          const matchedOpt = q.options.find((o) => o.id === picked.value);
          isCorrect = Boolean(matchedOpt && matchedOpt.correct);
          given = matchedOpt ? matchedOpt.text : '';
        } else {
          const inp = document.getElementById('qzin-' + q.id);
          inp.classList.remove('is-invalid');
          const parsed = Courses.parseNumber(inp.value);
          inp.setAttribute('aria-invalid', !parsed.ok);
          if (!parsed.ok) {
            inp.classList.add('is-invalid');
            inp.focus();
            fbBox.innerHTML = '<div class="callout callout-warn" style="margin:0;">' + (parsed.reason === 'zero' ? 'Mẫu số phải khác 0.' : 'Hãy nhập một số hoặc phân số, ví dụ 0,25 hoặc 1/4.') + '</div>';
            return;
          }
          isCorrect = Math.abs(parsed.value - q.answer) <= (q.tolerance || 1e-3);
          given = inp.value.trim();
        }

        const saved = Store.recordQuizResult(q.id, isCorrect, course.id);
        if (saved) {
          const latest = summary();
          document.getElementById('quiz-score').textContent = 'Đã làm đúng: ' + latest.quizSolved + ' / ' + latest.totalQuizzes + ' câu';
          const row = checkBtn.closest('.quiz-item-card').firstElementChild;
          if (!isCorrect) row.querySelector('.pill-emerald')?.remove();
          if (isCorrect && !row.querySelector('.pill-emerald')) {
            row.insertAdjacentHTML('beforeend', '<span class="pill pill-emerald">✓ Đã làm đúng</span>');
          }
        }
        renderSidebar();

        if (isCorrect) {
          fbBox.innerHTML =
            '<div class="callout callout-ok" style="margin:0;"><strong>Chính xác!</strong> ' + q.solutionHTML +
            (saved && saved.progressByCourse[course.id].quizResults[q.id].firm === false
              ? '<p style="margin:.5rem 0 0;">Bạn vừa sai câu này. Hãy làm đúng lại sau ít nhất ' + Store.REVIEW_GAP / 60000 + ' phút để tính vào mức thành thạo.</p>' : '') + '</div>';
          if (FX) {
            FX.burst();
            FX.toast(saved ? 'Chính xác! Đã lưu kết quả.' : 'Chính xác! Kết quả chưa được lưu.', 'success');
          }
        } else {
          fbBox.innerHTML =
            '<div class="callout callout-err" style="margin:0;"><strong>Thử lại.</strong> ' + MR.escapeHTML(MathLearning.diagnose(q, given)) +
            '<details><summary>Xem lời giải từng bước</summary>' + q.solutionHTML + '</details>' +
            '<div style="margin-top:0.6rem;"><button type="button" class="btn btn-secondary btn-sm" aria-haspopup="dialog">Hỏi ' + window.MathTutor.displayName + ' vì sao mình sai</button></div></div>';
          fbBox.querySelector('button').addEventListener('click', () => {
            window.MathTutor.open({
              quizId: q.id,
              question: 'Mình trả lời “' + given.slice(0, 300) + '” cho câu “' + q.title + '” và bị sai. Mình có thể đã nhầm ở đâu? Hãy chỉ ra chỗ nhầm rồi hỏi mình một câu ngắn để kiểm tra lại.'
            });
          });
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
    const toolItems = course.tools
      .map((t) => ({ title: 'Công cụ: ' + t.title, sub: t.sub, href: link('/tools/' + t.id), badge: 'Công cụ' }))
      .concat({ title: 'Ngân hàng ' + QUIZZES.length + ' bài tập tự kiểm tra', sub: 'Trắc nghiệm & nhập số có gợi ý từng bước', href: link('/practice'), badge: 'Luyện tập' });

    const lessonHits = LESSONS.filter((les) => {
      if (!q) return true;
      const hay = normalizeVN(les.code + ' ' + les.title + ' ' + les.summary + ' ' + les.keywords.join(' '));
      return hay.includes(q);
    }).map((les) => ({
      title: les.code + ': ' + les.title,
      sub: les.summary,
      href: link('/lesson/' + les.id),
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
      : '<div style="padding:1.2rem; text-align:center; color:var(--ink-3); font-size:0.9rem;">Không tìm thấy nội dung phù hợp trong môn ' + course.name + '. Thử ' + course.searchSamples + '.</div>';

    searchResultsList.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', closeSearchModal);
    });
  }

  function openSearchModal() {
    if (!course || appContent.hasAttribute('aria-busy')) return;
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

  let navigation = 0;
  let closeExam;
  async function routeApp(event) {
    closeExam?.();
    closeExam=null;
    if (!hasSession()) return;
    MathReader.reset();
    const ticket = ++navigation;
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
      const target = location.hash ? FX.studyTarget(location.hash) : Courses.href(Courses.currentId(), '/home');
      if (location.hash) FX.toast('Địa chỉ này không có trong MathHelp. Đang mở trang chủ.', 'info');
      history.replaceState(null, '', FX.pageURL(target));
    }
    const route = Courses.parse(location.hash);
    const requestedHash = location.hash;
    // Về Trang chủ hoặc đổi môn thì ẩn ngay cây bài cũ, kể cả khi học liệu mới chưa tải xong.
    const nextSidebarCourse = route.page === 'home' ? null : route.courseId;
    if (!nextSidebarCourse || nextSidebarCourse !== sidebarCourseId) {
      desktopExpanded = false;
      syncSidebar();
    }
    menuBtn.disabled = true;
    const searchButton = document.getElementById('btn-open-search');
    searchButton.disabled = true;
    appContent.setAttribute('aria-busy','true');
    delete appContent.dataset.route;
    appContent.inert = true;
    try {
      await MathSubjects.route(route);
    } catch {
      if (ticket !== navigation) return;
      appContent.innerHTML = '<div class="empty-state" role="alert"><p>Chưa tải được học liệu. Kiểm tra kết nối rồi thử lại.</p><button class="btn btn-secondary">Tải lại</button></div>';
      appContent.querySelector('button').onclick = () => routeApp(true);
      return;
    } finally {
      if (ticket === navigation) {
        appContent.inert = sidebarEl.classList.contains('open');
        appContent.removeAttribute('aria-busy');
        searchButton.disabled = false;
      }
    }
    if (ticket !== navigation || requestedHash !== location.hash || !hasSession()) return;
    setCourse(route.courseId);
    if (nextSidebarCourse !== sidebarCourseId) {
      document.getElementById('sidebar-tree-root').scrollTop = 0;
      sidebarCourseId = nextSidebarCourse;
      desktopExpanded = !!sidebarCourseId;
    }
    syncSidebar();
    menuBtn.disabled = false;
    Store.setLastCourse(course.id);
    const { segments, params } = parseRoute();

    const previewAllowed = (route.page==='lesson' && route.lessonId===1) ||
      (route.page==='tools' && route.tool===course.tools[0].id);
    if (trial && !previewAllowed) {
      breadcrumbEl.textContent='MathHelp / Học thử';
      const next='?next='+encodeURIComponent(location.hash);
      appContent.innerHTML='<section class="al-page-wrap exam"><h1>Học thử MathHelp</h1>'+
        (route.page==='home'?'':'<p>Đăng ký để mở nội dung bạn vừa chọn và lưu tiến độ vào tài khoản.</p>')+
        '<p>Học bài đầu và thử một công cụ ở mỗi môn. Tiến độ học thử chỉ lưu trên trình duyệt này.</p>'+
        Courses.ids.map(k=>'<article class="card"><h2>'+Courses.get(k).name+'</h2><a href="'+Courses.href(k,'/lesson/1')+'">Học thử bài 1 →</a><a href="'+Courses.href(k,'/tools/'+Courses.get(k).tools[0].id)+'">Thử công cụ '+Courses.get(k).tools[0].label+'</a></article>').join('')+
        '<a class="btn btn-primary" href="register.html'+next+'">Đăng ký</a><a href="login.html'+next+'">Đăng nhập</a></section>';
    } else if (segments[0] === 'lesson' && segments[1]) {
      renderLessonDetail(Number(segments[1]));
    } else if (segments[0] === 'tools') {
      const tool = segments[1] || 'projection';
      if (course.id === 'xstk') {
        breadcrumbEl.textContent = 'MathHelp / ' + course.name + ' / ' + course.tools.find((t) => t.id === tool).title;
        activeLesson3D = window.XstkTools.mount(appContent, tool, params.get('preset'), toolTabsHTML(tool));
      } else activeLesson3D = window.MathAlgebraTools.mount(tool,params.get('preset'),toolTabsHTML);
    } else if (segments[0] === 'exam') {
      breadcrumbEl.textContent = course.name + ' / Thi thử';
      closeExam = window.MathExam.mount(appContent,course);
    } else if (segments[0] === 'practice') {
      renderPractice(route);
    } else {
      renderOverview();
    }

    if (trial && previewAllowed) {
      appContent.querySelector('#btn-lesson-ai-quiz')?.remove();
      appContent.insertAdjacentHTML('afterbegin','<div class="trial-notice">Học thử · Chỉ lưu trên trình duyệt này. <a href="register.html?next='+encodeURIComponent(location.hash)+'">Đăng ký</a> · <a href="#/home">Đổi môn</a></div>');
    }
    renderSidebar();
    appContent.dataset.route = requestedHash;
    window.scrollTo({ top: 0, behavior: 'instant' });
    const heading = appContent.querySelector('h1')?.textContent || 'Không gian học';
    document.title = heading + (heading.includes(course.name) ? '' : ' · ' + course.name) + ' · MathHelp';
    if (event) appContent.focus({preventScroll:true});
  }

  document.getElementById('skip-app').addEventListener('click', e => {
    e.preventDefault();
    appContent.focus();
  });
  sidebarEl.addEventListener('click', e => {
    if (e.target.closest('a')) closeMobileSidebar();
  });
  // Nếu đang đọc tiến độ ở cuối Trang chủ, bấm lại Trang chủ để trở về hai thẻ môn học.
  document.querySelectorAll('[data-course-path="/home"]').forEach(a => {
    a.addEventListener('click', e => {
      if (a.hash !== location.hash || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      desktopExpanded = false;
      closeMobileSidebar();
      window.scrollTo({ top: 0, behavior: 'instant' });
      appContent.focus({preventScroll:true});
    });
  });
  menuBtn.addEventListener('click', () => {
    if (drawerLayout.matches) return openMobileSidebar();
    desktopExpanded = true;
    syncSidebar();
    collapseBtn.focus({preventScroll:true});
  });
  collapseBtn.addEventListener('click', () => {
    if (drawerLayout.matches) return closeMobileSidebar();
    desktopExpanded = false;
    syncSidebar();
    menuBtn.focus({preventScroll:true});
  });
  overlayEl?.addEventListener('click', closeMobileSidebar);
  drawerLayout.addEventListener('change', () => {
    const hadFocus = sidebarEl.contains(document.activeElement) || document.activeElement === menuBtn;
    closeMobileSidebar();
    if (hadFocus) (menuBtn.hidden ? collapseBtn : menuBtn).focus({preventScroll:true});
  });

  window.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || roleModal.open || document.querySelector('dialog[open]:not(#search-modal)')) return;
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
