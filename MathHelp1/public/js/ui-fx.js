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
    root.classList.toggle('reduce-motion', !s.animations);
    root.classList.toggle('no-tilt', !s.tiltHover || !s.animations);
    root.classList.toggle('hide-slide-notes', !s.showSlideNotes);

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      const isDark = resolved === 'dark';
      btn.setAttribute('aria-pressed', String(isDark));
      btn.setAttribute('title', isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối');
      const iconSpan = btn.querySelector('.theme-icon');
      if (iconSpan) iconSpan.textContent = isDark ? '☀' : '☾';
      else btn.textContent = isDark ? '☀ Sáng' : '☾ Tối';
    });
    return { settings: s, resolvedTheme: resolved };
  }

  function toggleThemeQuick() {
    if (!Store) return;
    const cur = resolveTheme(Store.getSettings().theme);
    const next = cur === 'dark' ? 'light' : 'dark';
    const saving = Store.updateSettings({ theme: next }); // tự phát statechange -> applySettings
    toast(next === 'dark' ? 'Đã bật chế độ Tối (Dark Charcoal)' : 'Đã chuyển sang giấy Sáng (Warm Paper)', 'info');
    reportSettingsSave(saving);
  }

  /* -------------------- 2. Hydrate Account Pills in Navbars -------------------- */
  function hydrateAccountUI() {
    if (!Store) return;
    // Khi chưa biết phiên là của ai, ẩn tạm (giữ chỗ) để không nháy nút "Đăng nhập".
    const loading = Store.getState().status === 'loading';
    document.querySelectorAll('[data-nav-auth-slot]').forEach((slot) => {
      slot.style.visibility = loading ? 'hidden' : '';
    });
    if (loading) return;
    const user = Store.getCurrentUser();
    const avatar = user ? Store.getAvatar(user) : null;

    document.querySelectorAll('[data-nav-auth-slot]').forEach((slot) => {
      if (user) {
        const initials = user.fullName.split(/\s+/).slice(-1)[0].slice(0, 2).toUpperCase();
        slot.innerHTML =
          '<a class="user-nav-pill" href="settings.html" title="Cài đặt &amp; tài khoản">' +
          '<span class="mini-avatar" style="background:' + avatar.bg + ';">' + avatar.icon + '</span>' +
          '<span class="user-nav-name">' + escapeSimple(user.fullName) + '</span>' +
          '</a>';
      } else {
        slot.innerHTML =
          '<a class="btn btn-secondary btn-sm nav-auth-btn" href="login.html">Đăng nhập</a>' +
          '<a class="btn btn-primary btn-sm nav-auth-btn" href="register.html">Đăng ký</a>';
      }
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
  function initReveal(container) {
    const scope = container || document;
    const targets = scope.querySelectorAll('.reveal');
    if (!targets.length) return;

    const s = Store ? Store.getSettings() : { animations: true };
    const prefersReduced = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!s.animations || prefersReduced || typeof IntersectionObserver === 'undefined') {
      targets.forEach((el) => el.classList.add('is-visible'));
      return;
    }

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            io.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    );

    targets.forEach((el) => {
      if (!el.classList.contains('is-visible')) io.observe(el);
    });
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
        const s = Store ? Store.getSettings() : { animations: true, tiltHover: true };
        if (!s.animations || !s.tiltHover) return;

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
      if (!s.animations) {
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
          const p = Math.min(1, (now - start) / dur);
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

    function render() {
      if (destroyed) return;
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

        const s = Store ? Store.getSettings() : { particles: true, animations: true };
        if (s.particles) {
          const move = s.animations && !document.hidden;
          for (let i = 0; i < nodes.length; i++) {
            const n = nodes[i];
            if (move) {
              n.x += n.vx;
              n.y += n.vy;
              if (n.x < 0 || n.x > 1) n.vx *= -1;
              if (n.y < 0 || n.y > 1) n.vy *= -1;
            }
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
                ctx.lineTo(bx, ay === by ? by : by);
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
      }
      rafId = requestAnimationFrame(render);
    }

    rafId = requestAnimationFrame(render);
    return {
      destroy() {
        destroyed = true;
        cancelAnimationFrame(rafId);
      }
    };
  }

  /* -------------------- 7. Toast Notifications -------------------- */
  let toastContainer = null;
  /**
   * action (tùy chọn): { label, onClick } — ví dụ nút "Thử lại".
   * type 'login' hiện ở góc phải; bấm nhiều lần thì thông báo mới thay thông báo cũ chứ không chồng lên.
   */
  function toast(message, type, action) {
    if (!toastContainer) {
      toastContainer = document.createElement('div');
      toastContainer.className = 'mh-toast-stack';
      toastContainer.setAttribute('aria-live', 'polite');
      document.body.appendChild(toastContainer);
    }
    toastContainer.classList.toggle('is-corner', type === 'login');
    toastContainer.querySelectorAll('.mh-toast-login').forEach((old) => old.remove());
    const el = document.createElement('div');
    el.className = 'mh-toast mh-toast-' + (type || 'info');
    const icon = type === 'success' ? '✓' : type === 'error' ? '!' : '✦';
    el.innerHTML = '<span class="mh-toast-icon">' + icon + '</span><span>' + escapeSimple(message) + '</span>';
    const dismiss = () => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 260);
    };
    if (action) {
      el.classList.add('has-action');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mh-toast-action';
      btn.textContent = action.label;
      btn.addEventListener('click', () => {
        dismiss();
        action.onClick();
      });
      el.appendChild(btn);
    }
    toastContainer.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(dismiss, action ? 9000 : 3200);
  }

  /** Báo lỗi lưu kèm hành động phù hợp: đăng nhập lại, hoặc thử lại. */
  function toastSaveError(res, retry) {
    if (res.code === 'SESSION_EXPIRED' || res.code === 'CANCELLED') return; // đã có thông báo riêng
    if (res.code === 'GUEST') {
      toast(res.error, 'error', { label: 'Đăng nhập', onClick: goLogin });
      return;
    }
    toast('Chưa lưu được. ' + res.error, 'error', retry ? { label: 'Thử lại', onClick: retry } : undefined);
  }

  /** Khách bấm vào phần cần tài khoản: chỉ báo ở góc, đăng nhập xong sẽ mở đúng phần vừa bấm. */
  function toastNeedLogin(route) {
    const what = route.startsWith('/lesson') ? 'học bài này.' : 'dùng phần này.';
    toast('Bạn phải đăng nhập để ' + what, 'login', {
      label: 'Đăng nhập', onClick: () => { global.location.href = Store.loginUrlFor(route); }
    });
  }

  function goLogin() {
    global.location.href = Store.loginUrl();
  }

  /** Nhiều thay đổi cài đặt được gộp vào một lần lưu, nên cũng chỉ báo lỗi một lần. */
  let settingsErrorShown = false;
  async function reportSettingsSave(saving) {
    const res = await saving;
    if (res.ok || settingsErrorShown) return res;
    settingsErrorShown = true;
    setTimeout(() => { settingsErrorShown = false; }, 1000);
    toastSaveError(res, async () => {
      const again = await Store.retrySettings();
      if (again.ok) toast('Đã lưu cài đặt.', 'success');
      else toastSaveError(again);
    });
    return res;
  }

  /**
   * Dùng chung cho hộp thoại chế độ ở trang chủ và không gian học.
   * Đây chỉ là đổi cách hiển thị, không cấp quyền. Trả về true nếu đã đổi xong.
   */
  async function switchMode(mode) {
    await Store.ready;
    if (Store.canSave() && mode === 'guest') {
      if (!global.confirm('Khách chỉ xem được trang chính. Đăng xuất để tiếp tục?')) return false;
      const out = await Store.logoutAccount();
      if (!out.ok) {
        toastSaveError(out);
        return false;
      }
    } else if (!Store.canSave() && mode !== 'guest') {
      global.location.href = 'login.html'; // vào học cần có tài khoản
      return false;
    }
    const res = await Store.setViewMode(mode);
    if (!res.ok) {
      toastSaveError(res);
      return false;
    }
    return true;
  }

  /* -------------------- 8. Celebration Sparkle Burst -------------------- */
  function burst(x, y) {
    const s = Store ? Store.getSettings() : { animations: true };
    if (!s.animations) return;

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
    initReveal(document);
    initTilt(document);
    initCounters(document);

    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      if (btn.dataset.themeBound === '1') return;
      btn.dataset.themeBound = '1';
      btn.addEventListener('click', toggleThemeQuick);
    });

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

  global.addEventListener('mathhelp:statechange', (e) => {
    applySettings();
    hydrateAccountUI();
    if (e.detail.kind === 'session-lost') {
      toast('Phiên đăng nhập đã hết hạn hoặc được đổi ở tab khác.', 'error', { label: 'Đăng nhập lại', onClick: goLogin });
    } else if (e.detail.kind === 'session' && Store.getState().status === 'offline') {
      toast('Không kết nối được máy chủ MathHelp.', 'error',
        { label: 'Thử lại', onClick: () => Store.reload() });
    }
  });

  if (global.matchMedia) {
    const mq = global.matchMedia('(prefers-color-scheme: dark)');
    if (mq.addEventListener) {
      mq.addEventListener('change', () => {
        if (Store && Store.getSettings().theme === 'system') applySettings();
      });
    }
  }

  global.MathHelpFX = {
    applySettings,
    toggleThemeQuick,
    hydrateAccountUI,
    initReveal,
    initTilt,
    initCounters,
    mountAmbientParticles,
    toast,
    toastSaveError,
    toastNeedLogin,
    reportSettingsSave,
    switchMode,
    goLogin,
    burst
  };
})(window);
