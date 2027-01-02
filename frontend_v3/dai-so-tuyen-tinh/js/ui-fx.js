/* ==========================================================================
   MathHelp — Shared UI Effects, Theme/Settings Sync, Ambient 3D Particles,
   Scroll Reveal, Interactive 3D Card Tilt, Counters, Toasts & Celebrations
   ========================================================================== */
(function (global) {
  'use strict';

  const Store = global.MathHelpStorage;

  /* -------------------- 1. Apply Live Website Settings -------------------- */
  function resolveTheme(pref) {
    if (pref === 'dark' || pref === 'light') return pref;
    return global.matchMedia && global.matchMedia('(prefers-color-scheme: dark)').matches
      ? 'dark'
      : 'light';
  }

  function applySettings() {
    const s = Store ? Store.getSettings() : {
      theme: 'light', accent: 'coral', animations: true, motion3d: true,
      tiltHover: true, particles: true, fontScale: 'md', readingWidth: 'standard', showSlideNotes: true
    };
    const root = document.documentElement;
    const resolved = resolveTheme(s.theme);
    root.dataset.theme = resolved;
    root.dataset.accent = s.accent || 'coral';
    root.dataset.fontScale = s.fontScale || 'md';
    root.dataset.readingWidth = s.readingWidth || 'standard';
    const reduced = !s.animations || global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    root.classList.toggle('reduce-motion', reduced);
    root.classList.toggle('no-tilt', !s.tiltHover || reduced);
    root.classList.toggle('hide-slide-notes', !s.showSlideNotes);

    return { settings: s, resolvedTheme: resolved };
  }

  // Git-Forge HTML Preview sets <base> to the raw source. Keep navigation
  // inside the viewer, including links created after the initial render.
  const preview = location.hostname === 'html-preview.github.io' &&
    new URL(document.baseURI).hostname === 'raw.githubusercontent.com';

  function pageURL(path) {
    if (!preview) return path;
    if (path.startsWith('#')) return new URL(path, location.href).href;
    const page = new URL(path, document.baseURI);
    const query = page.search ? '&' + page.search.slice(1) : '';
    return location.origin + '/?url=' + page.origin + page.pathname + query + page.hash;
  }

  // GitHub serves raw JS as text. Use the same repository revision on
  // jsDelivr for scripts requested after the preview has loaded.
  function scriptURL(path) {
    if (!preview) return path;
    return new URL(path, document.baseURI).href.replace(
      /^https:\/\/raw\.githubusercontent\.com\/([^/]+\/[^/]+)\/([^/]+)\//,
      'https://cdn.jsdelivr.net/gh/$1@$2/'
    );
  }

  if (preview) {
    function resolveLink(event) {
      const link = event.target.closest('a[href]');
      const path = link?.getAttribute('href');
      if (/^(?:#|(?:index|login|register|app|settings)\.html(?:[?#]|$))/.test(path)) {
        link.href = pageURL(path);
      }
    }
    for (const type of ['click', 'auxclick', 'contextmenu']) {
      document.addEventListener(type, resolveLink, true);
    }
  }

  // The only supported return destinations are routes within this study app.
  function studyTarget(hash) {
    const route = /^#\/(?:home|roadmap|lesson\/(?:[1-9]|1[0-3])|practice(?:\?lesson=(?:9|10|11|13))?|tools\/(?:projection|svd|symmetric)(?:\?preset=[a-z0-9_]+)?)$/;
    return route.test(hash) ? hash : '#/home';
  }

  function loginURL(hash) {
    const target = studyTarget(hash);
    return pageURL(target === '#/home' ? 'login.html' : 'login.html?next=' + encodeURIComponent(target));
  }

  const icons = {
    stars: '<path d="m10 3 1.6 5.3a3 3 0 0 0 2.1 2.1L19 12l-5.3 1.6a3 3 0 0 0-2.1 2.1L10 21l-1.6-5.3a3 3 0 0 0-2.1-2.1L1 12l5.3-1.6a3 3 0 0 0 2.1-2.1L10 3Z"/><path d="M19 2v6m-3-3h6m-2 11v4m-2-2h4"/>',
    menu: '<path d="M3 5.5h18M3 12h18M3 18.5h18"/>',
    settings: '<path d="m9.5 2-.6 2.4-2 1.1-2.4-.6L2 9.1l1.8 1.8v2.2L2 15l2.5 4.2 2.4-.7 2 1.1.6 2.4h5l.6-2.4 2-1.1 2.4.7L22 15l-1.8-1.9v-2.2L22 9.1l-2.5-4.2-2.4.6-2-1.1-.6-2.4Z"/><circle cx="12" cy="12" r="3.3"/>',
    guide: '<circle cx="12" cy="12" r="10"/><path d="M9 9a3 3 0 1 1 4.4 2.6c-.9.5-1.4.9-1.4 2.4m0 3h.01"/>',
    logout: '<path d="M10 4H4v16h6m-1-8h12m-5-5 5 5-5 5"/>'
  };

  function icon(name) {
    return `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor"
      stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
  }

  const accountSlot = document.querySelector('[data-nav-auth-slot]');
  const accountMenu = `
    <div class="mh-account">
      <button type="button" class="mh-ai" data-account-ai aria-label="Tra cứu bài học" aria-haspopup="dialog">
        ${icon('stars')}<span>Tra cứu bài học</span>
      </button>
      <span class="mh-separator" aria-hidden="true"></span>
      <button type="button" class="mh-trigger" aria-expanded="false" aria-controls="account-links">
        <span class="mh-initial" aria-hidden="true"></span>
        <span class="mh-name"></span>
        <span class="mh-burger">${icon('menu')}</span>
      </button>
      <nav id="account-links" class="mh-dropdown" aria-label="Tùy chọn tài khoản" hidden>
        <a class="mh-profile" href="settings.html#account">
          <span class="mh-initial" aria-hidden="true"></span>
          <span><strong class="mh-name"></strong><span class="mh-handle"></span></span>
        </a>
        <a class="mh-entry" href="choose.html"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16l-4-4M20 17H4l4 4"/></svg>Đổi môn học</a><a class="mh-entry" href="settings.html#account">${icon('settings')}Cài đặt</a>
        <button type="button" class="mh-entry" data-account-guide aria-haspopup="dialog">${icon('guide')}Hướng dẫn học</button>
        <button type="button" class="mh-entry mh-logout" data-account-logout>${icon('logout')}Đăng xuất</button>
      </nav>
    </div>`;

  function showAccountMenu(open, restoreFocus = false) {
    const trigger = accountSlot?.querySelector('.mh-trigger');
    if (!trigger) return;
    const menu = accountSlot.querySelector('.mh-dropdown');
    trigger.setAttribute('aria-expanded', String(open));
    menu.hidden = !open;
    if (restoreFocus) trigger.focus({preventScroll:true});
  }

  function renderPhoto(el, user) {
    if (!user?.photo) {
      el.textContent = Array.from(user?.fullName.trim() || 'M')[0].toLocaleUpperCase('vi');
      return;
    }
    if (el.firstElementChild?.getAttribute('src') === user.photo) return;
    const image = new Image();
    image.alt = '';
    image.src = user.photo;
    el.replaceChildren(image);
  }

  function hydrateAccountUI() {
    if (!Store) return;
    const user = Store.getCurrentUser();
    document.documentElement.classList.toggle('signed-in', !!user);
    if (accountSlot) {
      accountSlot.hidden = !user && accountSlot.hasAttribute('data-members-only');
      if (user) {
        if (!accountSlot.querySelector('.mh-trigger')) accountSlot.innerHTML = accountMenu;
        const name = user.fullName.trim();
        const switchLink = accountSlot.querySelector('a[href="choose.html"]');
        if(switchLink) switchLink.hidden = document.body.classList.contains('mh-picker');
        accountSlot.querySelectorAll('.mh-initial').forEach(el => renderPhoto(el, user));
        accountSlot.querySelectorAll('.mh-name').forEach(el => el.textContent = name);
        accountSlot.querySelector('.mh-handle').textContent = '@' + user.username;
        accountSlot.querySelector('.mh-trigger').setAttribute('aria-label','Menu tài khoản của ' + name);
      } else {
        if (accountSlot.querySelector('.mh-trigger')) {
          accountSlot.replaceChildren();
          document.getElementById('account-dialog')?.close();
        }
        const links = document.querySelector('.mobile-account');
        if (links && !accountSlot.childElementCount) accountSlot.innerHTML = links.innerHTML;
      }
    }
    document.querySelectorAll('[data-sidebar-user-avatar]').forEach(el => renderPhoto(el, user));
  }

  function logout() {
    if (Store.logoutAccount()) location.replace(pageURL('index.html'));
    else toast('Đăng xuất chưa thành công. Hãy kiểm tra quyền lưu dữ liệu.', 'error');
  }

  function showGuide() {
    if (document.getElementById('account-dialog')) return;
    const dialog = document.createElement('dialog');
    dialog.id = 'account-dialog';
    dialog.className = 'modal-backdrop';
    dialog.setAttribute('aria-labelledby','account-dialog-title');
    const guide = `<div class="mh-guide">
      <a href="app.html#/roadmap"><strong>1. Chọn bài trong lộ trình</strong>
        <span>Chọn một trong bốn chương. Dùng bộ lọc “Đang học” để tìm bài đang đọc.</span></a>
      <a href="app.html#/lesson/3"><strong>2. Thử mô hình ở Bài 3</strong>
        <span>Kéo thanh hệ số k rồi bật “Đối chiếu bóng ma” để so sánh hai dự đoán về thể tích.</span></a>
      <a href="app.html#/tools/projection"><strong>3. Kiểm tra phép chiếu</strong>
        <span>Nhập ma trận A và véc tơ b rồi chọn “Tính hình chiếu” để xem hình và lời giải.</span></a>
      <a href="app.html#/practice"><strong>4. Luyện tập</strong>
        <span>Chọn bài, thử trả lời rồi xem gợi ý. Chọn “Ôn lại” để quay về bài liên quan.</span></a>
    </div>`;
    dialog.innerHTML = `<section class="modal-dialog">
      <div class="modal-head"><h2 id="account-dialog-title">Hướng dẫn học</h2>
      <button type="button" class="modal-close" aria-label="Đóng">×</button></div>
      ${guide}
    </section>`;
    dialog.addEventListener('click', e => {
      if (e.target === dialog || e.target.closest('.modal-close, .mh-guide a')) dialog.close();
    });
    dialog.addEventListener('close', () => dialog.remove(), {once:true});
    document.body.append(dialog);
    dialog.showModal();
  }

  if (accountSlot) {
    accountSlot.addEventListener('click', e => {
      const button = e.target.closest('button');
      const navToggle = document.getElementById('nav-toggle');
      if (navToggle?.getAttribute('aria-expanded') === 'true') navToggle.click();
      if (button?.matches('.mh-trigger')) {
        showAccountMenu(button.getAttribute('aria-expanded') !== 'true');
        return;
      }
      showAccountMenu(false, button?.hasAttribute('data-account-guide'));
      if (button?.hasAttribute('data-account-guide')) showGuide();
      if (button?.hasAttribute('data-account-ai')) global.MathTutor.open();
      if (button?.hasAttribute('data-account-logout')) logout();
    });
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && accountSlot.querySelector('.mh-trigger[aria-expanded=true]')) {
        e.preventDefault();
        showAccountMenu(false,true);
      }
    });
    function dismiss(e) {
      if (!accountSlot.contains(e.target)) showAccountMenu(false);
    }
    document.addEventListener('click', dismiss);
    document.addEventListener('focusin', dismiss);
    global.addEventListener('hashchange', () => {
      showAccountMenu(false);
      document.getElementById('account-dialog')?.close();
    });
    global.addEventListener('pagehide', () => {
      showAccountMenu(false);
      document.getElementById('account-dialog')?.close();
    });
  }

  function escapeSimple(s) {
    return String(s || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /* -------------------- 3. Scroll Reveal Observer -------------------- */
  let revealObserver;
  function initReveal(container) {
    // Replacing a route or filter also removes any cards still below the fold.
    revealObserver?.disconnect();
    const scope = container || document;
    const targets = scope.querySelectorAll(
      '.reveal:not(.is-visible), .settings-panel-stack > section, .lesson-card-item, .quiz-item-card, .lesson-section'
    );
    if (!targets.length) return;

    if (document.documentElement.classList.contains('reduce-motion') || !global.IntersectionObserver) {
      scope.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
      return;
    }

    revealObserver = new IntersectionObserver((entries, observer) => {
      let order = 0;
      for (const { target, isIntersecting } of entries) {
        if (!isIntersecting) continue;
        observer.unobserve(target);
        if (target.classList.contains('reveal')) {
          target.classList.add('is-visible');
        } else if (!document.documentElement.classList.contains('reduce-motion') && !target.matches(':focus-within')) {
          // Stagger only cards entering together. A long list never delays the last row.
          target.style.setProperty('--entry-delay', Math.min(order++, 3) * 55 + 'ms');
          target.classList.add('mh-arrive');
        }
      }
    }, { rootMargin: '0px 0px 16px' });
    targets.forEach(el => revealObserver.observe(el));
  }

  /* -------------------- 4. 3D Pointer Tilt Cards -------------------- */
  function initTilt(container) {
    const scope = container || document;
    const cards = scope.querySelectorAll('.tilt-3d');
    if (!cards.length) return;

    cards.forEach((card) => {
      if (card.dataset.tiltBound === '1') return;
      card.dataset.tiltBound = '1';

      card.addEventListener('pointermove', (e) => {
        if (e.pointerType === 'touch') return;
        if (document.documentElement.classList.contains('no-tilt')) return;

        const rect = card.getBoundingClientRect();
        const px = (e.clientX - rect.left) / rect.width;
        const py = (e.clientY - rect.top) / rect.height;
        const rx = (0.5 - py) * 7.5;
        const ry = (px - 0.5) * 8.5;

        card.style.setProperty('--mx', (px * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (py * 100).toFixed(1) + '%');
        card.style.transform = 'perspective(900px) rotateX(' + rx.toFixed(2) + 'deg) rotateY(' + ry.toFixed(2) + 'deg) translateY(-3px)';
      });

      card.addEventListener('pointerleave', () => {
        card.style.transform = '';
      });
    });
  }

  /* -------------------- 5. Animated Stat Counters -------------------- */
  function initCounters(container) {
    const scope = container || document;
    const els = scope.querySelectorAll('[data-count-to]');
    if (!els.length) return;

    const s = Store ? Store.getSettings() : { animations: true };
    els.forEach((el) => {
      if (el.dataset.counted === '1') return;
      const target = Number(el.dataset.countTo) || 0;
      const suffix = el.dataset.countSuffix || '';
      if (!s.animations || document.documentElement.classList.contains('reduce-motion')) {
        el.textContent = target + suffix;
        el.dataset.counted = '1';
        return;
      }

      const run = () => {
        if (el.dataset.counted === '1') return;
        el.dataset.counted = '1';
        const dur = 750;
        const start = performance.now();
        function step(now) {
          const p = document.documentElement.classList.contains('reduce-motion')
            ? 1 : Math.min(1, Math.max(0, now - start) / dur);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = Math.round(eased * target) + suffix;
          if (p < 1) requestAnimationFrame(step);
        }
        requestAnimationFrame(step);
      };

      if (typeof IntersectionObserver !== 'undefined') {
        const io = new IntersectionObserver((entries) => {
          if (entries.some((e) => e.isIntersecting)) {
            run();
            io.disconnect();
          }
        }, { threshold: 0.25 });
        io.observe(el);
      } else {
        run();
      }
    });
  }

  /* -------------------- 6. Ambient 3D Vector-Lattice Canvas -------------------- */
  function mountAmbientParticles(canvas) {
    if (!canvas) return null;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    const symbols = ['Σ', 'λ', 'A⁺', '⊥', 'Qᵀ', 'det'];
    const nodes = [];
    const count = 30;
    for (let i = 0; i < count; i++) {
      nodes.push({
        x: Math.random(),
        y: Math.random(),
        vx: (Math.random() - 0.5) * 0.00042,
        vy: (Math.random() - 0.5) * 0.00042,
        r: 1.6 + Math.random() * 2.2,
        sym: i < 8 ? symbols[i % symbols.length] : null
      });
    }

    let destroyed = false;
    let rafId = 0;
    let visible = true;
    let particles = true;
    let lastFrame = 0;

    function render(now) {
      if (destroyed) return;
      if (!particles || document.documentElement.classList.contains('reduce-motion')) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        return;
      }
      if (!visible || document.hidden) return;
      const delta = Math.min(Math.max(0, now - lastFrame), 50) / (1000 / 60);
      lastFrame = now;
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 10 && rect.height > 10) {
        const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        const tw = Math.round(rect.width * dpr);
        const th = Math.round(rect.height * dpr);
        if (canvas.width !== tw || canvas.height !== th) {
          canvas.width = tw;
          canvas.height = th;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        const w = rect.width;
        const h = rect.height;
        ctx.clearRect(0, 0, w, h);

        for (const n of nodes) {
          n.x += n.vx * delta;
          n.y += n.vy * delta;
          if (n.x < 0 || n.x > 1) n.vx *= -1;
          if (n.y < 0 || n.y > 1) n.vy *= -1;
        }

        // Connecting lines (Warm Coral + Charcoal ink for editorial paper)
        const isDark = document.documentElement.dataset.theme === 'dark';
        for (let i = 0; i < nodes.length; i++) {
          for (let j = i + 1; j < nodes.length; j++) {
            const ax = nodes[i].x * w, ay = nodes[i].y * h;
            const bx = nodes[j].x * w, by = nodes[j].y * h;
            const dist = Math.hypot(ax - bx, ay - by);
            if (dist < 150) {
              const a = (1 - dist / 150) * (isDark ? 0.16 : 0.14);
              ctx.strokeStyle = isDark
                ? 'rgba(232, 105, 78, ' + a.toFixed(3) + ')'
                : 'rgba(124, 39, 23, ' + a.toFixed(3) + ')';
              ctx.lineWidth = 1;
              ctx.beginPath();
              ctx.moveTo(ax, ay);
              ctx.lineTo(bx, by);
              ctx.stroke();
            }
          }
        }

        nodes.forEach((n) => {
          const px = n.x * w;
          const py = n.y * h;
          ctx.fillStyle = isDark ? 'rgba(232, 105, 78, 0.42)' : 'rgba(226, 112, 90, 0.45)';
          ctx.beginPath();
          ctx.arc(px, py, n.r, 0, Math.PI * 2);
          ctx.fill();
          if (n.sym) {
            ctx.font = '600 11px Georgia, serif';
            ctx.fillStyle = isDark ? 'rgba(242, 240, 235, 0.22)' : 'rgba(42, 43, 47, 0.22)';
            ctx.fillText(n.sym, px + 8, py - 4);
          }
        });
      }
      rafId = requestAnimationFrame(render);
    }

    const restart = () => {
      cancelAnimationFrame(rafId);
      particles = Store ? Store.getSettings().particles : true;
      lastFrame = performance.now();
      rafId = requestAnimationFrame(render);
    };
    const observer = global.IntersectionObserver && new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      restart();
    });
    observer?.observe(canvas);
    const motion = global.matchMedia('(prefers-reduced-motion: reduce)');
    motion.addEventListener('change', restart);
    global.addEventListener('mathhelp:statechange', restart);
    global.addEventListener('storage', restart);
    document.addEventListener('visibilitychange', restart);
    restart();
    return {
      destroy() {
        destroyed = true;
        cancelAnimationFrame(rafId);
        observer?.disconnect();
        motion.removeEventListener('change', restart);
        global.removeEventListener('mathhelp:statechange', restart);
        global.removeEventListener('storage', restart);
        document.removeEventListener('visibilitychange', restart);
      }
    };
  }

  /* -------------------- 7. Toast Notifications -------------------- */
  let toastContainer = null;
  function toast(message, type) {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'mh-toast-stack';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }
    const el = document.createElement('div');
    el.className = 'mh-toast mh-toast-' + (type || 'info');
    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : '✦';
    el.innerHTML = '<span class="mh-toast-icon">' + icon + '</span><span>' + escapeSimple(message) + '</span>';
    toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 260);
    }, 3200);
    return el;
  }

  /* -------------------- 8. Celebration Sparkle Burst -------------------- */
  function burst(x, y) {
    const s = Store ? Store.getSettings() : { animations: true };
    if (!s.animations || document.documentElement.classList.contains('reduce-motion')) return;

    const c = document.createElement('canvas');
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;pointer-events:none;z-index:3000;';
    document.body.appendChild(c);
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    c.width = window.innerWidth * dpr;
    c.height = window.innerHeight * dpr;
    const ctx = c.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const cx = x !== undefined ? x : window.innerWidth * 0.5;
    const cy = y !== undefined ? y : window.innerHeight * 0.35;
    const colors = ['#e2705a', '#f7cec0', '#2a2b2f', '#0f766e', '#d97706', '#6d28d9'];
    const parts = [];
    for (let i = 0; i < 34; i++) {
      const ang = (Math.PI * 2 * i) / 34 + (Math.random() - 0.5) * 0.25;
      const spd = 2.6 + Math.random() * 5.2;
      parts.push({
        x: cx, y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 2.2,
        size: 3 + Math.random() * 4,
        rot: Math.random() * Math.PI,
        vrot: (Math.random() - 0.5) * 0.22,
        color: colors[i % colors.length],
        life: 1
      });
    }

    function step() {
      ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      let alive = false;
      parts.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.vy += 0.16;
        p.vx *= 0.985;
        p.rot += p.vrot;
        p.life -= 0.022;
        if (p.life > 0) {
          alive = true;
          ctx.save();
          ctx.globalAlpha = Math.max(0, p.life);
          ctx.translate(p.x, p.y);
          ctx.rotate(p.rot);
          ctx.fillStyle = p.color;
          ctx.fillRect(-p.size * 0.5, -p.size * 0.5, p.size, p.size * 0.65);
          ctx.restore();
        }
      });
      if (alive) requestAnimationFrame(step);
      else c.remove();
    }
    requestAnimationFrame(step);
  }

  /* -------------------- Auto-Bootstrap -------------------- */
  function bootstrap() {
    applySettings();
    hydrateAccountUI();
    const tabGroups = document.querySelectorAll(
      '.nav-links, .preview-tabs, .preset-row, .auth-tabs-nav, .settings-menu, .segmented-group, .al-nav'
    );
    if (global.IntersectionObserver && tabGroups.length) {
      const tabObserver = new IntersectionObserver(entries => {
        for (const { target, isIntersecting } of entries) {
          target.classList.toggle('mh-tabs-in', isIntersecting);
        }
      });
      tabGroups.forEach(group => tabObserver.observe(group));
    }
    if (!document.getElementById('app-content')) initReveal(document);
    initTilt(document);
    initCounters(document);

    document.querySelectorAll('canvas[data-ambient-particles]').forEach((c) => {
      if (c.dataset.ambientMounted === '1') return;
      c.dataset.ambientMounted = '1';
      mountAmbientParticles(c);
    });
  }

  // Apply theme immediately even before DOMContentLoaded to eliminate flash
  applySettings();

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootstrap);
  } else {
    bootstrap();
  }

  function refreshSession() {
    applySettings();
    hydrateAccountUI();
  }
  global.addEventListener('pageshow', e => { if (e.persisted) refreshSession(); });
  global.addEventListener('storage', refreshSession);
  global.addEventListener('mathhelp:statechange', refreshSession);

  if (global.matchMedia) {
    global.matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', applySettings);
    const mq = global.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) {
      mq.addEventListener('change', () => {
        if (Store && Store.getSettings().theme === 'system') applySettings();
      });
    }
  }

  global.MathHelpFX = {
    applySettings,
    renderPhoto,
    hydrateAccountUI,
    studyTarget,
    pageURL,
    scriptURL,
    loginURL,
    logout,
    initReveal,
    initTilt,
    initCounters,
    mountAmbientParticles,
    toast,
    burst
  };
})(window);
