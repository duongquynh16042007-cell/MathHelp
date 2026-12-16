/**
 * MathMotion AI — Pure-SVG 2:1 Isometric 3D Math Architecture Renderer
 * Inspired directly by Designed to Scale (Warm Technical Paper & Obsidian Blueprint):
 * - Radial-faded 2:1 isometric diamond grid
 * - Extruded rounded-diamond 3D prism blocks, 3D cylinders, and isometric data slabs
 * - Crisp 1.9px dark ink outlines, specular top-bevel highlights, blurred ground shadows
 * - Floating capsule telemetry pills with hard +2px offset shadows & progress meters
 * - Glowing green isometric floor halos for active/selected nodes & red X failure states
 * - Smooth requestAnimationFrame packet travel along isometric paths & auto-framing viewBox lerp
 */
(function (global) {
  'use strict';

  const ISO_X = 64;
  const ISO_Y = 32;

  function iso(gx, gy, gz = 0) {
    return {
      x: (gx - gy) * ISO_X,
      y: (gx + gy) * ISO_Y - gz
    };
  }

  function isDark() {
    return document.documentElement.getAttribute('data-theme') === 'dark';
  }

  function themeColors() {
    const dark = isDark();
    return dark
      ? {
          dark: true,
          stageBg: '#0e1015',
          gridStroke: '#2b303a',
          ink: '#e8ebf0',
          stroke: '#dfe2e8',
          mutedStroke: '#596070',
          pillBg: '#161922',
          pillShadow: '#050608',
          pillText: '#f2f4f8',
          labelMuted: '#9aa0ad',
          zoneStroke: '#4c5464',
          zoneFill: 'rgba(98, 210, 111, 0.05)',
          haloFill: '#1c3b24',
          haloStroke: '#62d26f',
          shadowColor: '#000000',
          shadowOpacity: 0.55,
          errRed: '#f87171',
          errFill: '#3b181b',
          okGreen: '#62d26f',
          reqOrange: '#f59e0b',
          palettes: {
            blue:    { topA: '#20324a', topB: '#19263a', sideA: '#172336', sideB: '#101928' },
            amber:   { topA: '#42331b', topB: '#332512', sideA: '#2e2110', sideB: '#21170a' },
            orange:  { topA: '#472a18', topB: '#361f11', sideA: '#301b0e', sideB: '#221208' },
            green:   { topA: '#1d3924', topB: '#162b1c', sideA: '#142719', sideB: '#0d1c11' },
            purple:  { topA: '#31234a', topB: '#251a38', sideA: '#211733', sideB: '#170f24' },
            neutral: { topA: '#242730', topB: '#1c1f27', sideA: '#191c23', sideB: '#121419' },
            danger:  { topA: '#462024', topB: '#36171a', sideA: '#2f1417', sideB: '#210d0f' }
          }
        }
      : {
          dark: false,
          stageBg: '#faf3e9',
          gridStroke: '#dfd5c7',
          ink: '#1d1b18',
          stroke: '#211e1b',
          mutedStroke: '#ada395',
          pillBg: '#fbf6ef',
          pillShadow: '#1c1a17',
          pillText: '#1d1b18',
          labelMuted: '#6f6961',
          zoneStroke: '#8d8478',
          zoneFill: 'rgba(207, 227, 178, 0.16)',
          haloFill: '#cfe3b2',
          haloStroke: '#66a857',
          shadowColor: '#6b5236',
          shadowOpacity: 0.25,
          errRed: '#d4483b',
          errFill: '#f8d5cf',
          okGreen: '#5ea856',
          reqOrange: '#e67e22',
          palettes: {
            blue:    { topA: '#e5effb', topB: '#b9d1ee', sideA: '#b4cde9', sideB: '#95b6df' },
            amber:   { topA: '#fff6de', topB: '#f7d594', sideA: '#f3cb81', sideB: '#e4b35d' },
            orange:  { topA: '#fee9d2', topB: '#f4be8c', sideA: '#efb37c', sideB: '#df9a5d' },
            green:   { topA: '#e6f4dc', topB: '#bedea9', sideA: '#b3d79f', sideB: '#96c27e' },
            purple:  { topA: '#f4edfb', topB: '#d4c4eb', sideA: '#cbbae6', sideB: '#b39ed6' },
            neutral: { topA: '#faf4ec', topB: '#e8ddd0', sideA: '#e2d6c7', sideB: '#cfc1b0' },
            danger:  { topA: '#fce4df', topB: '#f2bcb2', sideA: '#ebaea3', sideB: '#dc9285' }
          }
        };
  }

  function esc(s) {
    return String(s ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  /** Build SVG <defs> for isometric diamond grid, radial fade mask, blurs, arrows & 3D gradients */
  function buildDefs(T, uid) {
    let grads = '';
    Object.keys(T.palettes).forEach((k) => {
      const p = T.palettes[k];
      grads += `
        <linearGradient id="${uid}-top-${k}" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stop-color="${p.topA}"/>
          <stop offset="100%" stop-color="${p.topB}"/>
        </linearGradient>
        <linearGradient id="${uid}-side-${k}" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stop-color="${p.sideA}"/>
          <stop offset="100%" stop-color="${p.sideB}"/>
        </linearGradient>
      `;
    });

    return `
      <defs>
        <pattern id="${uid}-iso-grid" width="64" height="32" patternUnits="userSpaceOnUse">
          <path d="M 32 0 L 64 16 L 32 32 L 0 16 Z" fill="none" stroke="${T.gridStroke}" stroke-width="0.9"/>
        </pattern>
        <radialGradient id="${uid}-grid-fade" cx="50%" cy="50%" r="52%">
          <stop offset="0%" stop-color="#fff" stop-opacity="1"/>
          <stop offset="68%" stop-color="#fff" stop-opacity="0.82"/>
          <stop offset="100%" stop-color="#fff" stop-opacity="0"/>
        </radialGradient>
        <mask id="${uid}-grid-mask">
          <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#${uid}-grid-fade)"/>
        </mask>
        <filter id="${uid}-blur-lg" x="-40%" y="-40%" width="180%" height="180%">
          <feGaussianBlur stdDeviation="5.5"/>
        </filter>
        <filter id="${uid}-blur-sm" x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="2"/>
        </filter>
        <linearGradient id="${uid}-cyl-sheen" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stop-color="#fff" stop-opacity="0.06"/>
          <stop offset="28%" stop-color="#fff" stop-opacity="0.34"/>
          <stop offset="55%" stop-color="#fff" stop-opacity="0.03"/>
          <stop offset="100%" stop-color="#000" stop-opacity="0.14"/>
        </linearGradient>
        <marker id="${uid}-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill="${T.stroke}"/>
        </marker>
        <marker id="${uid}-arrow-muted" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5.8" markerHeight="5.8" orient="auto-start-reverse">
          <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill="${T.mutedStroke}"/>
        </marker>
        <marker id="${uid}-arrow-err" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill="${T.errRed}"/>
        </marker>
        <marker id="${uid}-arrow-ok" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6.2" markerHeight="6.2" orient="auto-start-reverse">
          <path d="M 1 1.5 L 8.8 5 L 1 8.5 z" fill="${T.okGreen}"/>
        </marker>
        ${grads}
      </defs>
    `;
  }

  /** Rounded 2:1 isometric diamond path centered at (cx, cy) with half-widths rx, ry */
  function roundedDiamondPath(cx, cy, rx, ry, r = 9) {
    const top = [cx, cy - ry];
    const right = [cx + rx, cy];
    const bot = [cx, cy + ry];
    const left = [cx - rx, cy];
    const pts = [top, right, bot, left];

    const seg = (a, b, dist) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const t = Math.min(0.42, dist / len);
      return [a[0] + dx * t, a[1] + dy * t];
    };

    let d = '';
    for (let i = 0; i < 4; i++) {
      const prev = pts[(i + 3) % 4];
      const curr = pts[i];
      const next = pts[(i + 1) % 4];
      const p1 = seg(curr, prev, r);
      const p2 = seg(curr, next, r);
      d += (i === 0 ? `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}` : ` L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`);
      d += ` Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + ' Z';
  }

  /** Extruded isometric block body path (left edge -> bottom -> right edge, shifted down by depth) */
  function blockOuterPath(cx, cy, rx, ry, depth, r = 9) {
    const top = [cx, cy - ry];
    const right = [cx + rx, cy];
    const rightB = [cx + rx, cy + depth];
    const botB = [cx, cy + ry + depth];
    const leftB = [cx - rx, cy + depth];
    const left = [cx - rx, cy];
    const pts = [top, right, rightB, botB, leftB, left];

    const seg = (a, b, dist) => {
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy) || 1;
      const t = Math.min(0.4, dist / len);
      return [a[0] + dx * t, a[1] + dy * t];
    };

    let d = '';
    for (let i = 0; i < pts.length; i++) {
      const prev = pts[(i + pts.length - 1) % pts.length];
      const curr = pts[i];
      const next = pts[(i + 1) % pts.length];
      const cr = (i === 1 || i === 2 || i === 4 || i === 5) ? r * 0.65 : r;
      const p1 = seg(curr, prev, cr);
      const p2 = seg(curr, next, cr);
      d += (i === 0 ? `M ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}` : ` L ${p1[0].toFixed(1)} ${p1[1].toFixed(1)}`);
      d += ` Q ${curr[0].toFixed(1)} ${curr[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)}`;
    }
    return d + ' Z';
  }

  /** Render crisp minimal vector icon inside the top face of a 3D math block */
  function renderNodeIcon(iconType, cx, cy, strokeColor, errRed) {
    const c = strokeColor;
    switch (iconType) {
      case 'fail':
        return `<g transform="translate(${cx},${cy})" stroke="${errRed}" stroke-width="3" stroke-linecap="round">
          <line x1="-10" y1="-10" x2="10" y2="10"/><line x1="10" y1="-10" x2="-10" y2="10"/>
        </g>`;
      case 'matrix':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round">
          <path d="M -12 -9 L -16 -9 L -16 9 L -12 9 M 12 -9 L 16 -9 L 16 9 L 12 9"/>
          <circle cx="-6" cy="-4" r="1.5" fill="${c}"/><circle cx="6" cy="-4" r="1.5" fill="${c}"/>
          <circle cx="-6" cy="4" r="1.5" fill="${c}"/><circle cx="6" cy="4" r="1.5" fill="${c}"/>
        </g>`;
      case 'proj':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round">
          <line x1="-14" y1="7" x2="14" y2="7"/>
          <line x1="0" y1="-10" x2="0" y2="7" stroke-dasharray="2.5 2"/>
          <path d="M 0 1 L 6 1 L 6 7"/>
          <circle cx="0" cy="-10" r="2.2" fill="${c}"/>
        </g>`;
      case 'sigma':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <path d="M 8 -9 L -8 -9 L 2 0 L -8 9 L 8 9"/>
        </g>`;
      case 'slope':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round">
          <path d="M -13 8 Q -2 6 12 -9"/>
          <line x1="-10" y1="2" x2="12" y2="-6" stroke-dasharray="3 2"/>
          <circle cx="2" cy="-2" r="2.2" fill="${c}"/>
        </g>`;
      case 'integral':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round">
          <rect x="-11" y="0" width="6" height="8" rx="1"/>
          <rect x="-3" y="-5" width="6" height="13" rx="1"/>
          <rect x="5" y="-9" width="6" height="17" rx="1"/>
        </g>`;
      case 'eigen':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.6" fill="none" stroke-linecap="round">
          <line x1="-13" y1="7" x2="13" y2="-7"/>
          <path d="M 7 -7 L 13 -7 L 11 -1"/>
          <circle cx="0" cy="0" r="2.2" fill="${c}"/>
        </g>`;
      case 'solver':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.5" fill="none">
          <rect x="-13" y="-9" width="26" height="7.5" rx="2"/>
          <rect x="-13" y="1.5" width="26" height="7.5" rx="2"/>
          <circle cx="-8.5" cy="-5.2" r="1.2" fill="${c}"/>
          <circle cx="-8.5" cy="5.2" r="1.2" fill="${c}"/>
          <line x1="-3" y1="-5.2" x2="9" y2="-5.2" stroke-linecap="round"/>
          <line x1="-3" y1="5.2" x2="9" y2="5.2" stroke-linecap="round"/>
        </g>`;
      case 'check':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="2" fill="none" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="0" cy="0" r="10"/>
          <path d="M -4.5 0.5 L -1 4 L 5 -3.5"/>
        </g>`;
      case 'parabola':
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.7" fill="none" stroke-linecap="round">
          <path d="M -12 -7 Q 0 15 12 -7"/>
          <circle cx="0" cy="4" r="2.2" fill="${c}"/>
        </g>`;
      default:
        return `<g transform="translate(${cx},${cy})" stroke="${c}" stroke-width="1.6" fill="none">
          <polygon points="0,-9 11,-2 0,5 -11,-2"/>
          <path d="M -11 2 L 0 9 L 11 2"/>
        </g>`;
    }
  }

  /** Render an extruded 3D isometric prism block (exact Designed to Scale 6-layer recipe) */
  function renderIsoBlock(node, T, uid, selectedId) {
    const pos = iso(node.gx, node.gy, node.gz || 0);
    const rx = node.rx || 56;
    const ry = node.ry || 31;
    const depth = node.depth || 22;
    const color = node.failed ? 'danger' : (node.color || 'blue');
    const isSel = selectedId === node.id;
    const isActive = Boolean(node.active || isSel);
    const opacity = node.dim ? 0.54 : 1;

    const shadowD = roundedDiamondPath(pos.x, pos.y + depth + 9, rx * 0.96, ry * 0.94, 10);
    const outerD = blockOuterPath(pos.x, pos.y, rx, ry, depth, 10);
    const topD = roundedDiamondPath(pos.x, pos.y, rx, ry, 10);

    // Subtle right side shadow facet
    const rightFacet = `M ${pos.x.toFixed(1)} ${(pos.y + ry).toFixed(1)} L ${(pos.x + rx).toFixed(1)} ${pos.y.toFixed(1)} L ${(pos.x + rx).toFixed(1)} ${(pos.y + depth).toFixed(1)} L ${pos.x.toFixed(1)} ${(pos.y + ry + depth).toFixed(1)} Z`;
    // Top specular highlight bevel
    const bevelLine = `M ${(pos.x - rx + 10).toFixed(1)} ${(pos.y - 3).toFixed(1)} L ${pos.x.toFixed(1)} ${(pos.y - ry + 2).toFixed(1)} L ${(pos.x + rx - 10).toFixed(1)} ${(pos.y - 3).toFixed(1)}`;

    const halo = isActive
      ? `<path d="${roundedDiamondPath(pos.x, pos.y + depth + 4, rx + 13, ry + 8, 12)}" fill="${T.haloFill}" fill-opacity="0.65" stroke="${T.haloStroke}" stroke-width="1.4" stroke-dasharray="4 3"/>`
      : '';

    const lines = String(node.label || '').split('\n');
    const textBaseY = lines.length > 1 ? pos.y + 4 : pos.y + 8;
    const labelSvg = lines
      .map(
        (ln, i) =>
          `<text x="${pos.x.toFixed(1)}" y="${(textBaseY + i * 13).toFixed(1)}" text-anchor="middle" fill="${T.ink}" font-size="11" font-weight="700" font-family="JetBrains Mono, monospace">${esc(ln)}</text>`
      )
      .join('');

    const iconSvg = renderNodeIcon(node.failed ? 'fail' : node.icon, pos.x, pos.y - 12, T.stroke, T.errRed);

    return `
      <g class="iso-ent iso-ent--block ${isSel ? 'is-selected' : ''}" data-node-id="${esc(node.id)}" style="cursor:pointer;opacity:${opacity}">
        ${halo}
        <path d="${shadowD}" fill="${T.shadowColor}" opacity="${T.shadowOpacity}" filter="url(#${uid}-blur-lg)"/>
        <path d="${outerD}" fill="url(#${uid}-side-${color})" stroke="${T.stroke}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="${rightFacet}" fill="#2b1e10" opacity="${T.dark ? 0.25 : 0.06}"/>
        <path d="${topD}" fill="url(#${uid}-top-${color})" stroke="${T.stroke}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="${bevelLine}" fill="none" stroke="#ffffff" stroke-opacity="${T.dark ? 0.22 : 0.78}" stroke-width="1.6" stroke-linecap="round"/>
        ${iconSvg}
        ${labelSvg}
      </g>
    `;
  }

  /** Render a 3D isometric vertical cylinder (used for Vector b, Integrals, Verified Stores) */
  function renderIsoCylinder(node, T, uid, selectedId) {
    const pos = iso(node.gx, node.gy, node.gz || 0);
    const rx = node.rx || 42;
    const ry = node.ry || 20;
    const h = node.depth || 40;
    const color = node.failed ? 'danger' : (node.color || 'purple');
    const isSel = selectedId === node.id;
    const isActive = Boolean(node.active || isSel);
    const opacity = node.dim ? 0.54 : 1;

    const halo = isActive
      ? `<ellipse cx="${pos.x.toFixed(1)}" cy="${(pos.y + h + 3).toFixed(1)}" rx="${rx + 12}" ry="${ry + 7}" fill="${T.haloFill}" fill-opacity="0.65" stroke="${T.haloStroke}" stroke-width="1.4" stroke-dasharray="4 3"/>`
      : '';

    const bodyPath = `M ${(pos.x - rx).toFixed(1)} ${pos.y.toFixed(1)} L ${(pos.x - rx).toFixed(1)} ${(pos.y + h).toFixed(1)} A ${rx} ${ry} 0 0 0 ${(pos.x + rx).toFixed(1)} ${(pos.y + h).toFixed(1)} L ${(pos.x + rx).toFixed(1)} ${pos.y.toFixed(1)} Z`;

    const lines = String(node.label || '').split('\n');
    const labelSvg = lines
      .map(
        (ln, i) =>
          `<text x="${pos.x.toFixed(1)}" y="${(pos.y + h * 0.58 + i * 12).toFixed(1)}" text-anchor="middle" fill="${T.ink}" font-size="10.5" font-weight="700" font-family="JetBrains Mono, monospace">${esc(ln)}</text>`
      )
      .join('');

    const subText = node.topTag
      ? `<text x="${pos.x.toFixed(1)}" y="${(pos.y + 3).toFixed(1)}" text-anchor="middle" fill="${T.labelMuted}" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">${esc(node.topTag)}</text>`
      : '';

    return `
      <g class="iso-ent iso-ent--cyl ${isSel ? 'is-selected' : ''}" data-node-id="${esc(node.id)}" style="cursor:pointer;opacity:${opacity}">
        ${halo}
        <ellipse cx="${pos.x.toFixed(1)}" cy="${(pos.y + h + 8).toFixed(1)}" rx="${rx * 0.96}" ry="${ry * 0.96}" fill="${T.shadowColor}" opacity="${T.shadowOpacity}" filter="url(#${uid}-blur-lg)"/>
        <path d="${bodyPath}" fill="url(#${uid}-side-${color})" stroke="${T.stroke}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="${bodyPath}" fill="url(#${uid}-cyl-sheen)"/>
        <ellipse cx="${pos.x.toFixed(1)}" cy="${pos.y.toFixed(1)}" rx="${rx}" ry="${ry}" fill="url(#${uid}-top-${color})" stroke="${T.stroke}" stroke-width="1.9"/>
        ${subText}
        ${labelSvg}
      </g>
    `;
  }

  /** Render an isometric data/input platform slab with miniature standing 3D pins/vectors */
  function renderIsoSlab(node, T, uid, selectedId) {
    const pos = iso(node.gx, node.gy, node.gz || 0);
    const rx = node.rx || 76;
    const ry = node.ry || 38;
    const depth = 11;
    const isSel = selectedId === node.id;
    const isActive = Boolean(node.active || isSel);

    const shadowD = roundedDiamondPath(pos.x, pos.y + depth + 8, rx * 0.96, ry * 0.95, 11);
    const outerD = blockOuterPath(pos.x, pos.y, rx, ry, depth, 11);
    const topD = roundedDiamondPath(pos.x, pos.y, rx, ry, 11);
    const halo = isActive
      ? `<path d="${roundedDiamondPath(pos.x, pos.y + depth + 4, rx + 11, ry + 7, 13)}" fill="${T.haloFill}" fill-opacity="0.58" stroke="${T.haloStroke}" stroke-width="1.3" stroke-dasharray="4 3"/>`
      : '';

    // Cute isometric data pins standing on the neutral slab (echoing Designed to Scale's user crowd!)
    const pinColors = ['#93c5fd', '#fcd34d', '#f9a8d4', '#86efac', '#c4b5fd', '#fdba74'];
    const pinCoords = node.pins || [
      [-26, -6, 16], [-8, -14, 22], [10, -8, 19], [28, -1, 28], [-12, 7, 14], [12, 9, 23]
    ];
    let pinsSvg = '';
    pinCoords.forEach(([ox, oy, ph], idx) => {
      const px = pos.x + ox;
      const py = pos.y + oy;
      const pc = pinColors[idx % pinColors.length];
      pinsSvg += `
        <line x1="${px.toFixed(1)}" y1="${py.toFixed(1)}" x2="${px.toFixed(1)}" y2="${(py - ph).toFixed(1)}" stroke="${T.stroke}" stroke-width="2" stroke-linecap="round"/>
        <circle cx="${px.toFixed(1)}" cy="${(py - ph).toFixed(1)}" r="4.8" fill="${pc}" stroke="${T.stroke}" stroke-width="1.6"/>
      `;
    });

    return `
      <g class="iso-ent iso-ent--slab ${isSel ? 'is-selected' : ''}" data-node-id="${esc(node.id)}" style="cursor:pointer">
        ${halo}
        <path d="${shadowD}" fill="${T.shadowColor}" opacity="${T.shadowOpacity}" filter="url(#${uid}-blur-lg)"/>
        <path d="${outerD}" fill="url(#${uid}-side-neutral)" stroke="${T.stroke}" stroke-width="1.9" stroke-linejoin="round"/>
        <path d="${topD}" fill="url(#${uid}-top-neutral)" stroke="${T.stroke}" stroke-width="1.9" stroke-linejoin="round"/>
        ${pinsSvg}
      </g>
    `;
  }

  /** Render dashed isometric floor zone (like ONE MACHINE / KHÔNG GIAN CỘT C(A)) */
  function renderIsoZone(zone, T) {
    const c = iso(zone.gx, zone.gy);
    const rx = zone.rx || 165;
    const ry = zone.ry || 84;
    const d = roundedDiamondPath(c.x, c.y, rx, ry, 14);
    const lblX = c.x - rx * 0.45;
    const lblY = c.y + ry * 0.72;
    return `
      <g class="iso-zone">
        <path d="${d}" fill="${zone.fill || T.zoneFill}" stroke="${zone.stroke || T.zoneStroke}" stroke-width="1.4" stroke-dasharray="6 5"/>
        <text x="${lblX.toFixed(1)}" y="${lblY.toFixed(1)}" text-anchor="middle" fill="${T.labelMuted}" font-size="9.5" font-weight="700" letter-spacing="0.08em" font-family="JetBrains Mono, monospace">${esc(zone.label)}</text>
      </g>
    `;
  }

  /** Render floating capsule pill with hard +2px dark drop shadow & optional live progress meter */
  function renderFloatingPill(pill, T) {
    const pos = iso(pill.gx, pill.gy, pill.gz || 0);
    const px = pos.x + (pill.dx || 0);
    const py = pos.y + (pill.dy || 0);
    const text = pill.text || '';
    const hasBar = pill.meter !== undefined && pill.meter !== null;
    const barW = hasBar ? 38 : 0;
    const textW = Math.max(24, text.length * 6.5);
    const w = Math.round(textW + barW + (pill.dot ? 22 : 18));
    const h = 22;
    const x = px - w / 2;
    const y = py - h / 2;

    const bg = pill.tone === 'err' ? T.errFill : pill.tone === 'ok' ? (T.dark ? '#1a3320' : '#e2f2d7') : T.pillBg;
    const txtCol = pill.tone === 'err' ? T.errRed : pill.tone === 'ok' ? (T.dark ? '#7ee088' : '#265c2e') : T.pillText;
    const strokeCol = pill.tone === 'err' ? T.errRed : T.stroke;

    let inner = '';
    let curX = x + 9;
    if (pill.dot) {
      const dotCol = pill.dot === 'ok' ? T.okGreen : pill.dot === 'err' ? T.errRed : T.reqOrange;
      inner += `<circle cx="${(curX + 2).toFixed(1)}" cy="${py.toFixed(1)}" r="3.4" fill="${dotCol}" stroke="${T.stroke}" stroke-width="1"/>`;
      curX += 11;
    }
    if (hasBar) {
      const pct = Math.max(0, Math.min(100, pill.meter));
      const fillCol = pct > 80 ? T.errRed : pct > 55 ? T.reqOrange : T.okGreen;
      inner += `
        <rect x="${curX.toFixed(1)}" y="${(py - 3).toFixed(1)}" width="32" height="6" rx="3" fill="${T.dark ? '#2b303a' : '#e5ddd0'}"/>
        <rect x="${curX.toFixed(1)}" y="${(py - 3).toFixed(1)}" width="${((32 * pct) / 100).toFixed(1)}" height="6" rx="3" fill="${fillCol}"/>
      `;
      curX += 38;
    }
    inner += `<text x="${curX.toFixed(1)}" y="${(py + 3.5).toFixed(1)}" fill="${txtCol}" font-size="10" font-weight="700" font-family="JetBrains Mono, monospace">${esc(text)}</text>`;

    return `
      <g class="iso-pill">
        <rect x="${(x + 1.5).toFixed(1)}" y="${(y + 2.5).toFixed(1)}" width="${w}" height="${h}" rx="11" fill="${T.pillShadow}"/>
        <rect x="${x.toFixed(1)}" y="${y.toFixed(1)}" width="${w}" height="${h}" rx="11" fill="${bg}" stroke="${strokeCol}" stroke-width="1.35"/>
        ${inner}
      </g>
    `;
  }

  /** Compute curved or straight isometric wire path between two grid nodes */
  function buildLinkPath(link, nodeMap) {
    const a = nodeMap[link.from];
    const b = nodeMap[link.to];
    if (!a || !b) return null;
    const p1 = iso(a.gx, a.gy, a.gz || 0);
    const p2 = iso(b.gx, b.gy, b.gz || 0);

    // Shorten endpoints so arrows terminate neatly at the block perimeter
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy) || 1;
    const padA = link.padFrom !== undefined ? link.padFrom : 42;
    const padB = link.padTo !== undefined ? link.padTo : 46;
    const sx = p1.x + (dx / dist) * Math.min(padA, dist * 0.35);
    const sy = p1.y + (dy / dist) * Math.min(padA, dist * 0.35);
    const ex = p2.x - (dx / dist) * Math.min(padB, dist * 0.35);
    const ey = p2.y - (dy / dist) * Math.min(padB, dist * 0.35);

    if (link.bend) {
      const mx = (sx + ex) * 0.5 + (link.bend[0] || 0);
      const my = (sy + ey) * 0.5 + (link.bend[1] || 0);
      return {
        d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} Q ${mx.toFixed(1)} ${my.toFixed(1)} ${ex.toFixed(1)} ${ey.toFixed(1)}`,
        mid: { x: 0.25 * sx + 0.5 * mx + 0.25 * ex, y: 0.25 * sy + 0.5 * my + 0.25 * ey },
        sample: (t) => ({
          x: (1 - t) * (1 - t) * sx + 2 * (1 - t) * t * mx + t * t * ex,
          y: (1 - t) * (1 - t) * sy + 2 * (1 - t) * t * my + t * t * ey
        })
      };
    }

    return {
      d: `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${ex.toFixed(1)} ${ey.toFixed(1)}`,
      mid: { x: (sx + ex) * 0.5, y: (sy + ey) * 0.5 },
      sample: (t) => ({
        x: sx + (ex - sx) * t,
        y: sy + (ey - sy) * t
      })
    };
  }

  /** Render complete Pure-SVG Isometric 3D Scene and return packet path samplers for 60fps animation */
  function renderSceneSVG(scene, opts = {}) {
    const T = themeColors();
    const uid = opts.uid || 'dts';
    const vb = opts.viewBox || scene.viewBox || [-360, -210, 720, 440];
    const selectedId = opts.selectedId || null;

    const nodeMap = {};
    (scene.nodes || []).forEach((n) => { nodeMap[n.id] = n; });

    // 1. Zones
    const zonesSvg = (scene.zones || []).map((z) => renderIsoZone(z, T)).join('');

    // 2. Links + link midpoint labels + packet samplers
    const packetTracks = [];
    let linksSvg = '';
    let edgeLabelsSvg = '';

    (scene.links || []).forEach((link, idx) => {
      const geom = buildLinkPath(link, nodeMap);
      if (!geom) return;
      const state = link.state || 'solid';
      let stroke = T.stroke;
      let sw = 1.9;
      let dash = '';
      let marker = `url(#${uid}-arrow)`;

      if (state === 'off') {
        stroke = T.mutedStroke;
        sw = 1.6;
        dash = '5 5';
        marker = `url(#${uid}-arrow-muted)`;
      } else if (state === 'cut') {
        stroke = T.errRed;
        sw = 2.0;
        dash = '7 5';
        marker = `url(#${uid}-arrow-err)`;
      } else if (state === 'ok') {
        stroke = T.okGreen;
        sw = 2.2;
        marker = `url(#${uid}-arrow-ok)`;
      } else if (state === 'beat') {
        stroke = T.okGreen;
        sw = 1.8;
        dash = '2 5';
        marker = '';
      }

      linksSvg += `<path d="${geom.d}" fill="none" stroke="${stroke}" stroke-width="${sw}" ${dash ? `stroke-dasharray="${dash}"` : ''} stroke-linecap="round" ${marker ? `marker-end="${marker}"` : ''} ${link.bidi && marker ? `marker-start="${marker}"` : ''}/>`;

      // Right-angle 90 deg marker on orthogonal projection link!
      if (link.rightAngle) {
        const rx = geom.mid.x - 10;
        const ry = geom.mid.y - 4;
        edgeLabelsSvg += `
          <g>
            <rect x="${rx.toFixed(1)}" y="${ry.toFixed(1)}" width="12" height="12" fill="${T.errFill}" stroke="${T.reqOrange}" stroke-width="1.5"/>
            <text x="${(rx + 18).toFixed(1)}" y="${(ry + 9).toFixed(1)}" fill="${T.reqOrange}" font-size="10" font-weight="800" font-family="JetBrains Mono, monospace">90°</text>
          </g>
        `;
      }

      if (link.label) {
        const lx = geom.mid.x + (link.labelDx || 0);
        const ly = geom.mid.y + (link.labelDy || -11);
        const w = Math.max(40, link.label.length * 6.4 + 14);
        const bg = state === 'cut' ? T.errFill : state === 'ok' ? (T.dark ? '#193220' : '#e4f2db') : T.pillBg;
        const fg = state === 'cut' ? T.errRed : state === 'ok' ? (T.dark ? '#7fe089' : '#265c2e') : T.ink;
        edgeLabelsSvg += `
          <g class="iso-edge-label">
            <rect x="${(lx - w / 2 + 1).toFixed(1)}" y="${(ly - 9 + 1.8).toFixed(1)}" width="${w}" height="19" rx="9.5" fill="${T.pillShadow}"/>
            <rect x="${(lx - w / 2).toFixed(1)}" y="${(ly - 9).toFixed(1)}" width="${w}" height="19" rx="9.5" fill="${bg}" stroke="${state === 'cut' ? T.errRed : T.stroke}" stroke-width="1.25"/>
            <text x="${lx.toFixed(1)}" y="${(ly + 3.5).toFixed(1)}" text-anchor="middle" fill="${fg}" font-size="9.5" font-weight="700" font-family="JetBrains Mono, monospace">${esc(link.label)}</text>
          </g>
        `;
      }

      if (link.packets && state !== 'off') {
        const count = link.packets.count || 2;
        const kind = link.packets.kind || 'req';
        const speed = link.packets.speed || 0.32;
        for (let k = 0; k < count; k++) {
          packetTracks.push({
            id: `${uid}-pkt-${idx}-${k}`,
            kind,
            speed,
            offset: k / count,
            sample: geom.sample
          });
        }
      }
    });

    // 3. Depth-sort 3D nodes back-to-front by isometric depth (gx + gy, then gz)
    const sortedNodes = (scene.nodes || []).slice().sort((a, b) => {
      const da = (a.gx + a.gy) * 10 - (a.gz || 0) * 0.05;
      const db = (b.gx + b.gy) * 10 - (b.gz || 0) * 0.05;
      return da - db;
    });

    const entsSvg = sortedNodes
      .map((n) => {
        if (n.kind === 'cylinder') return renderIsoCylinder(n, T, uid, selectedId);
        if (n.kind === 'slab') return renderIsoSlab(n, T, uid, selectedId);
        return renderIsoBlock(n, T, uid, selectedId);
      })
      .join('');

    // 4. Floating pills
    const pillsSvg = (scene.pills || []).map((p) => renderFloatingPill(p, T)).join('');

    // 5. Packet DOM placeholders (updated smoothly in rAF without re-building SVG DOM!)
    const pktsSvg = packetTracks
      .map((pt) => {
        if (pt.kind === 'heavy') {
          return `<g id="${pt.id}" class="pkt"><rect x="-4.5" y="-4.5" width="9" height="9" rx="2" fill="${T.reqOrange}" stroke="${T.stroke}" stroke-width="1.4"/></g>`;
        }
        if (pt.kind === 'fail') {
          return `<g id="${pt.id}" class="pkt"><circle r="6" fill="${T.errFill}" stroke="${T.errRed}" stroke-width="1.3"/><path d="M -2.5 -2.5 L 2.5 2.5 M 2.5 -2.5 L -2.5 2.5" stroke="${T.errRed}" stroke-width="1.6" stroke-linecap="round"/></g>`;
        }
        if (pt.kind === 'ok') {
          return `<g id="${pt.id}" class="pkt"><circle r="4.6" fill="${T.okGreen}" stroke="${T.stroke}" stroke-width="1.35"/></g>`;
        }
        return `<g id="${pt.id}" class="pkt"><circle r="4.6" fill="${T.reqOrange}" stroke="${T.stroke}" stroke-width="1.35"/></g>`;
      })
      .join('');

    const svg = `
      <svg class="stage-svg" id="${uid}-svg" viewBox="${vb.map((v) => v.toFixed(1)).join(' ')}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="${esc(scene.ariaLabel || 'Mô hình Toán học 3D Isometric')}">
        ${buildDefs(T, uid)}
        <rect x="-2000" y="-2000" width="4000" height="4000" fill="url(#${uid}-iso-grid)" mask="url(#${uid}-grid-mask)"/>
        <g class="layer-floor">${zonesSvg}</g>
        <g class="layer-links">${linksSvg}</g>
        <g class="layer-packets">${pktsSvg}</g>
        <g class="layer-ents">${entsSvg}</g>
        <g class="layer-over">${edgeLabelsSvg}${pillsSvg}</g>
      </svg>
    `;

    return { svg, packetTracks };
  }

  /** Update packet positions cleanly at 60fps without touching innerHTML */
  function stepPackets(packetTracks, phase) {
    for (let i = 0; i < packetTracks.length; i++) {
      const pt = packetTracks[i];
      const el = document.getElementById(pt.id);
      if (!el) continue;
      const t = (phase * pt.speed + pt.offset) % 1;
      const pos = pt.sample(t);
      el.setAttribute('transform', `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
    }
  }

  global.MathMotion = global.MathMotion || {};
  global.MathMotion.IsoMathEngine = {
    iso,
    renderSceneSVG,
    stepPackets
  };
})(window);
