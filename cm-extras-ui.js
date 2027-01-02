/* ClockMind Extras — Part 2: Custom Appearance, Projects & Importance Marks */
(function () {
  'use strict';

  const C = window.__CMX;
  if (!C) return;
  const { LANG, escHtml, xGet, xSet, makeId, xToast, xConfirm, createOverlay, extractMapData } = C;

  // =========================================================================
  // FEATURE 3: CUSTOM APPEARANCE (Colors, Outer Backdrop, Animated Effects)
  // =========================================================================
  const UI_KEY = 'cmx-appearance-v1';
  const DEFAULT_UI = {
    enabled: false,
    accent: '#2f6bff',
    panel: '',
    ink: '',
    bgMode: 'none', // none | solid | gradient
    bgColor1: '#eef2ff',
    bgColor2: '#f8fafc',
    bgColor3: '#e0e7ff',
    bgAngle: 135,
    pattern: 'keep', // keep | none | dot | grid | line
    vignette: 0, // 0..60
    fx: 'none', // none | stars | snow | sakura | bubbles | fireflies | aurora
    fxIntensity: 55, // 15..100
    blur: 14, // 0..24
    radius: 14, // 6..24
    shadow: 24, // 0..60
    nodeGlow: true,
    nodeAnim: true,
    highContrast: false,
    // Menu (#home) background customization
    menuBgMode: 'default', // default | solid | gradient | image
    menuBgImage: '',
    menuBgColor1: '#1a1038',
    menuBgColor2: '#4c1d95',
    menuBgBlur: 0,
    menuBgDim: 22,
    activeCustomId: '',
  };
  let uiCfg = { ...DEFAULT_UI };

  const CUSTOM_THEMES_KEY = 'cmx-custom-themes-v1';
  let customThemes = [];

  function loadCustomThemes() {
    const raw = xGet(CUSTOM_THEMES_KEY, []);
    customThemes = Array.isArray(raw) ? raw : [];
  }
  function saveCustomThemes() {
    xSet(CUSTOM_THEMES_KEY, customThemes);
  }
  function snapshotUiCfg() {
    const copy = { ...uiCfg };
    delete copy.activeCustomId;
    return copy;
  }
  function themeSwatch(cfg) {
    if (!cfg) return 'linear-gradient(135deg,#e2e8f0,#f8fafc)';
    if (cfg.menuBgMode === 'image' && cfg.menuBgImage) {
      return `url("${cfg.menuBgImage}") center/cover no-repeat`;
    }
    if (cfg.bgMode === 'gradient') {
      return `linear-gradient(${cfg.bgAngle || 135}deg, ${cfg.bgColor1 || '#eef2ff'}, ${cfg.bgColor2 || '#f8fafc'}, ${cfg.accent || '#2f6bff'})`;
    }
    if (cfg.bgMode === 'solid') {
      return `linear-gradient(135deg, ${cfg.bgColor1 || '#eef2ff'} 55%, ${cfg.accent || '#2f6bff'})`;
    }
    return `linear-gradient(135deg, ${cfg.panel || '#f8fafc'} 45%, ${cfg.accent || '#2f6bff'})`;
  }
  function clearCanvasOverrides() {
    const r = document.documentElement;
    r.style.removeProperty('--acc');
    r.style.removeProperty('--panel');
    r.style.removeProperty('--ink');
    r.style.removeProperty('--cmx-accent');
    r.style.removeProperty('--cmx-blur');
    r.style.removeProperty('--cmx-radius');
    r.style.removeProperty('--cmx-shadow');
    const vig = document.getElementById('cmx-vignette');
    if (vig) vig.style.opacity = '0';
    const bgl = document.getElementById('bgl');
    if (bgl) {
      if (bgl.dataset.cmxPrevBg != null) {
        bgl.style.background = bgl.dataset.cmxPrevBg;
        delete bgl.dataset.cmxPrevBg;
      } else {
        bgl.style.background = '';
      }
    }
    const cvEl = document.getElementById('cv');
    if (cvEl) cvEl.style.backgroundImage = '';
    if (typeof bgcss === 'function') { try { bgcss(); } catch (_e) {} }
    fxLastType = 'none';
    if (fxRaf) { cancelAnimationFrame(fxRaf); fxRaf = 0; }
    const fxc = document.getElementById('cmx-fx-canvas');
    if (fxc) { const ctx = fxc.getContext('2d'); if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
  }
  function applyBuiltInThemeReset() {
    // Switching to a built-in theme disables custom overrides so EVERYTHING changes together
    // Saved custom themes in `customThemes` remain completely untouched.
    uiCfg = {
      ...uiCfg,
      enabled: false,
      menuBgMode: 'default',
      activeCustomId: '',
    };
    applyAppearance();
    saveAppearance();
    renderSettingsCustomThemes();
  }
  function applyCustomThemeById(id) {
    const found = customThemes.find((t) => t.id === id);
    if (!found) return;
    uiCfg = { ...DEFAULT_UI, ...found.cfg, enabled: true, activeCustomId: found.id };
    applyAppearance();
    saveAppearance();
    syncThemeActiveHighlight();
  }
  function syncThemeActiveHighlight() {
    const setEl = document.getElementById('set');
    if (!setEl) return;
    const usingCustom = !!(uiCfg.enabled || (uiCfg.menuBgMode && uiCfg.menuBgMode !== 'default')) && !!uiCfg.activeCustomId;
    setEl.querySelectorAll('.cmThCard[data-s]').forEach((c) => {
      if (usingCustom) c.classList.remove('on');
    });
    setEl.querySelectorAll('[data-cmx-ctheme]').forEach((c) => {
      c.classList.toggle('on', c.dataset.cmxCtheme === uiCfg.activeCustomId);
    });
  }

  const UI_PRESETS = [
    {
      name: { vi: 'Mặc định', en: 'Default', zh: '默认' },
      sw: 'linear-gradient(135deg,#f8fafc,#e2e8f0)',
      cfg: { ...DEFAULT_UI },
    },
    {
      name: { vi: 'Cyber Neon', en: 'Cyber Neon', zh: '赛博霓虹' },
      sw: 'linear-gradient(135deg,#090d1f,#1e1b4b,#ec4899)',
      cfg: { enabled: true, accent: '#ec4899', panel: '#14172b', ink: '#f1f5f9', bgMode: 'gradient', bgColor1: '#070a18', bgColor2: '#1a1545', bgColor3: '#2e1065', bgAngle: 135, pattern: 'grid', vignette: 35, fx: 'stars', fxIntensity: 75, blur: 16, radius: 14, shadow: 42, nodeGlow: true, nodeAnim: true, highContrast: false },
    },
    {
      name: { vi: 'Pastel Mơ', en: 'Pastel Dream', zh: '柔彩梦境' },
      sw: 'linear-gradient(135deg,#fdf2f8,#e0f2fe,#fef9c3)',
      cfg: { enabled: true, accent: '#8b5cf6', panel: '#ffffff', ink: '#1e1b4b', bgMode: 'gradient', bgColor1: '#fdf2f8', bgColor2: '#e0f2fe', bgColor3: '#fef9c3', bgAngle: 120, pattern: 'dot', vignette: 8, fx: 'sakura', fxIntensity: 55, blur: 12, radius: 18, shadow: 18, nodeGlow: true, nodeAnim: true, highContrast: false },
    },
    {
      name: { vi: 'Cực Quang', en: 'Aurora Night', zh: '极光之夜' },
      sw: 'linear-gradient(135deg,#061826,#0d4a57,#38bdf8)',
      cfg: { enabled: true, accent: '#22d3ee', panel: '#0d1f2d', ink: '#e2f4ff', bgMode: 'gradient', bgColor1: '#040d1a', bgColor2: '#0b2f3d', bgColor3: '#1e1b4b', bgAngle: 160, pattern: 'none', vignette: 30, fx: 'aurora', fxIntensity: 70, blur: 18, radius: 16, shadow: 45, nodeGlow: true, nodeAnim: true, highContrast: false },
    },
    {
      name: { vi: 'Rừng Sương', en: 'Forest Mist', zh: '迷雾森林' },
      sw: 'linear-gradient(135deg,#ecfdf5,#bbf7d0,#15803d)',
      cfg: { enabled: true, accent: '#10b981', panel: '#f7fef9', ink: '#064e3b', bgMode: 'gradient', bgColor1: '#ecfdf5', bgColor2: '#d1fae5', bgColor3: '#e0f2fe', bgAngle: 145, pattern: 'dot', vignette: 10, fx: 'fireflies', fxIntensity: 50, blur: 10, radius: 16, shadow: 20, nodeGlow: true, nodeAnim: true, highContrast: false },
    },
    {
      name: { vi: 'Giấy Ấm', en: 'Cozy Paper', zh: '暖纸书房' },
      sw: 'linear-gradient(135deg,#fffbeb,#fef3c7,#fde68a)',
      cfg: { enabled: true, accent: '#d97706', panel: '#fffdf7', ink: '#3b2f1c', bgMode: 'solid', bgColor1: '#faf3e3', bgColor2: '#fef3c7', bgColor3: '#fde68a', bgAngle: 135, pattern: 'line', vignette: 12, fx: 'none', fxIntensity: 40, blur: 6, radius: 10, shadow: 14, nodeGlow: false, nodeAnim: true, highContrast: false },
    },
    {
      name: { vi: 'Tuyết Rơi', en: 'Winter Snow', zh: '冬日初雪' },
      sw: 'linear-gradient(135deg,#0f172a,#334155,#bae6fd)',
      cfg: { enabled: true, accent: '#38bdf8', panel: '#131f33', ink: '#f0f9ff', bgMode: 'gradient', bgColor1: '#0f172a', bgColor2: '#1e3a5f', bgColor3: '#0b1120', bgAngle: 180, pattern: 'none', vignette: 28, fx: 'snow', fxIntensity: 70, blur: 16, radius: 16, shadow: 36, nodeGlow: true, nodeAnim: true, highContrast: false },
    },
  ];

  // Animated background canvas
  let fxRaf = 0;
  let fxParticles = [];
  let fxLastType = 'none';
  let fxLastInt = 0;

  function ensureFxCanvas() {
    let cv = document.getElementById('cmx-fx-canvas');
    if (!cv) {
      cv = document.createElement('canvas');
      cv.id = 'cmx-fx-canvas';
      const bgl = document.getElementById('bgl');
      if (bgl && bgl.parentNode) bgl.parentNode.insertBefore(cv, bgl.nextSibling);
      else document.body.insertBefore(cv, document.body.firstChild);
    }
    let vig = document.getElementById('cmx-vignette');
    if (!vig) {
      vig = document.createElement('div');
      vig.id = 'cmx-vignette';
      cv.parentNode.insertBefore(vig, cv.nextSibling);
    }
    return cv;
  }

  function resizeFx() {
    const cv = document.getElementById('cmx-fx-canvas');
    if (!cv) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    cv.width = window.innerWidth * dpr;
    cv.height = window.innerHeight * dpr;
    const ctx = cv.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function initParticles(type, intensity) {
    const W = window.innerWidth, H = window.innerHeight;
    const scale = Math.max(0.25, intensity / 100);
    const count = type === 'stars' ? Math.round(140 * scale)
      : type === 'snow' ? Math.round(95 * scale)
      : type === 'sakura' ? Math.round(45 * scale)
      : type === 'bubbles' ? Math.round(35 * scale)
      : type === 'fireflies' ? Math.round(50 * scale)
      : 0;
    fxParticles = Array.from({ length: count }, () => ({
      x: Math.random() * W,
      y: Math.random() * H,
      r: type === 'bubbles' ? 8 + Math.random() * 24 : type === 'sakura' ? 5 + Math.random() * 6 : 1 + Math.random() * 2.6,
      vx: (Math.random() - 0.5) * (type === 'sakura' ? 1.1 : 0.45),
      vy: type === 'snow' ? 0.6 + Math.random() * 1.4 : type === 'sakura' ? 0.7 + Math.random() * 1.2 : type === 'bubbles' ? -(0.3 + Math.random() * 0.7) : (Math.random() - 0.5) * 0.4,
      p: Math.random() * Math.PI * 2,
      s: 0.5 + Math.random() * 1.6,
    }));
  }

  function tickFx(now) {
    const cv = ensureFxCanvas();
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const W = window.innerWidth, H = window.innerHeight;
    const t = now / 1000;
    const type = uiCfg.enabled ? uiCfg.fx : 'none';
    if (type !== fxLastType || uiCfg.fxIntensity !== fxLastInt) {
      fxLastType = type;
      fxLastInt = uiCfg.fxIntensity;
      initParticles(type, uiCfg.fxIntensity);
    }
    ctx.clearRect(0, 0, W, H);
    if (type === 'none') {
      fxRaf = 0;
      return;
    }

    if (type === 'aurora') {
      const alpha = (uiCfg.fxIntensity / 100) * 0.28;
      for (let i = 0; i < 3; i++) {
        ctx.save();
        ctx.beginPath();
        const baseY = H * (0.28 + i * 0.16);
        ctx.moveTo(0, H);
        for (let x = 0; x <= W; x += 40) {
          const y = baseY + Math.sin(x * 0.004 + t * (0.4 + i * 0.18) + i * 2) * 55 + Math.cos(x * 0.009 - t * 0.3) * 28;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(W, H);
        ctx.closePath();
        const g = ctx.createLinearGradient(0, baseY - 80, W, baseY + 120);
        const colors = [
          `rgba(34,211,238,${alpha})`,
          `rgba(139,92,246,${alpha})`,
          `rgba(16,185,129,${alpha})`,
        ];
        g.addColorStop(0, 'transparent');
        g.addColorStop(0.5, colors[i]);
        g.addColorStop(1, 'transparent');
        ctx.fillStyle = g;
        ctx.fill();
        ctx.restore();
      }
    } else if (type === 'stars') {
      for (const p of fxParticles) {
        const a = 0.25 + 0.75 * Math.abs(Math.sin(t * p.s + p.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (type === 'snow') {
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      for (const p of fxParticles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t + p.p) * 0.45;
        if (p.y > H + 10) { p.y = -10; p.x = Math.random() * W; }
        if (p.x > W + 10) p.x = -10;
        if (p.x < -10) p.x = W + 10;
        ctx.globalAlpha = 0.45 + 0.45 * Math.sin(p.p);
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    } else if (type === 'sakura') {
      for (const p of fxParticles) {
        p.y += p.vy;
        p.x += p.vx + Math.sin(t * 1.1 + p.p) * 0.8;
        if (p.y > H + 20) { p.y = -16; p.x = Math.random() * W; }
        if (p.x > W + 20) p.x = -16;
        if (p.x < -20) p.x = W + 16;
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(t * 0.8 + p.p);
        ctx.fillStyle = 'rgba(249,168,212,0.78)';
        ctx.beginPath();
        ctx.ellipse(0, 0, p.r, p.r * 0.55, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
    } else if (type === 'bubbles') {
      for (const p of fxParticles) {
        p.y += p.vy;
        p.x += Math.sin(t * 0.6 + p.p) * 0.4;
        if (p.y < -p.r - 10) { p.y = H + p.r + 10; p.x = Math.random() * W; }
        ctx.strokeStyle = 'rgba(147,197,253,0.45)';
        ctx.fillStyle = 'rgba(191,219,254,0.12)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    } else if (type === 'fireflies') {
      for (const p of fxParticles) {
        p.x += Math.sin(t * 0.5 + p.p) * 0.6;
        p.y += Math.cos(t * 0.4 + p.p * 1.3) * 0.5;
        if (p.x < 0) p.x = W;
        if (p.x > W) p.x = 0;
        if (p.y < 0) p.y = H;
        if (p.y > H) p.y = 0;
        const glow = 0.25 + 0.75 * Math.abs(Math.sin(t * p.s + p.p));
        const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 5);
        g.addColorStop(0, `rgba(253,224,71,${glow})`);
        g.addColorStop(1, 'rgba(253,224,71,0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r * 5, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    fxRaf = requestAnimationFrame(tickFx);
  }

  function applyAppearance() {
    const r = document.documentElement;
    ensureFxCanvas();
    resizeFx();
    const vig = document.getElementById('cmx-vignette');
    const bgl = document.getElementById('bgl');
    const cvEl = document.getElementById('cv');

    document.body.classList.toggle('cmx-custom', !!uiCfg.enabled);
    document.body.classList.toggle('cmx-node-glow', !!(uiCfg.enabled && uiCfg.nodeGlow));
    document.body.classList.toggle('cmx-node-anim', !!(uiCfg.enabled && uiCfg.nodeAnim));
    document.body.classList.toggle('cmx-hc', !!(uiCfg.enabled && uiCfg.highContrast));
    applyMenuBg();

    if (!uiCfg.enabled) {
      clearCanvasOverrides();
      return;
    }

    r.style.setProperty('--acc', uiCfg.accent);
    r.style.setProperty('--cmx-accent', uiCfg.accent);
    if (uiCfg.panel) r.style.setProperty('--panel', uiCfg.panel);
    else r.style.removeProperty('--panel');
    if (uiCfg.ink) r.style.setProperty('--ink', uiCfg.ink);
    else r.style.removeProperty('--ink');
    r.style.setProperty('--cmx-blur', uiCfg.blur + 'px');
    r.style.setProperty('--cmx-radius', uiCfg.radius + 'px');
    r.style.setProperty('--cmx-shadow', `0 ${Math.round(uiCfg.shadow * 0.45)}px ${uiCfg.shadow}px rgba(8,12,28,0.28)`);

    // Outer background override
    if (bgl) {
      if (uiCfg.bgMode === 'solid') {
        if (bgl.dataset.cmxPrevBg == null) bgl.dataset.cmxPrevBg = bgl.style.background || '';
        bgl.style.background = uiCfg.bgColor1;
      } else if (uiCfg.bgMode === 'gradient') {
        if (bgl.dataset.cmxPrevBg == null) bgl.dataset.cmxPrevBg = bgl.style.background || '';
        bgl.style.background = `linear-gradient(${uiCfg.bgAngle}deg, ${uiCfg.bgColor1}, ${uiCfg.bgColor2}, ${uiCfg.bgColor3})`;
      } else if (bgl.dataset.cmxPrevBg != null) {
        bgl.style.background = bgl.dataset.cmxPrevBg;
        delete bgl.dataset.cmxPrevBg;
        if (typeof bgcss === 'function') { try { bgcss(); } catch (_e) {} }
      }
    }

    // Pattern overlay override
    if (cvEl && uiCfg.pattern !== 'keep') {
      const col = 'rgba(128,140,165,0.22)';
      if (uiCfg.pattern === 'none') cvEl.style.backgroundImage = 'none';
      else if (uiCfg.pattern === 'dot') cvEl.style.backgroundImage = `radial-gradient(${col} 1.4px, transparent 1.9px)`;
      else if (uiCfg.pattern === 'grid') cvEl.style.backgroundImage = `linear-gradient(${col} 1px, transparent 1px), linear-gradient(90deg, ${col} 1px, transparent 1px)`;
      else if (uiCfg.pattern === 'line') cvEl.style.backgroundImage = `linear-gradient(${col} 1px, transparent 1px)`;
    }

    // Vignette
    if (vig) {
      const a = Math.max(0, Math.min(0.65, (uiCfg.vignette || 0) / 100));
      vig.style.background = `radial-gradient(circle at 50% 50%, transparent 45%, rgba(0,0,0,${a}) 100%)`;
      vig.style.opacity = a > 0 ? '1' : '0';
    }

    // Start FX animation
    if (uiCfg.fx !== 'none') {
      if (!fxRaf) fxRaf = requestAnimationFrame(tickFx);
    } else if (fxRaf) {
      cancelAnimationFrame(fxRaf);
      fxRaf = 0;
      const fxc = document.getElementById('cmx-fx-canvas');
      if (fxc) { const ctx = fxc.getContext('2d'); if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight); }
    }
  }

  function applyMenuBg() {
    const home = document.getElementById('home');
    if (!home) return;
    let layer = document.getElementById('cmx-menu-bg');
    let scrim = document.getElementById('cmx-menu-scrim');
    if (!uiCfg.menuBgMode || uiCfg.menuBgMode === 'default' || (uiCfg.menuBgMode === 'image' && !uiCfg.menuBgImage)) {
      home.classList.remove('cmx-has-menu-bg');
      if (layer) layer.style.display = 'none';
      if (scrim) scrim.style.display = 'none';
      return;
    }
    if (!layer) {
      layer = document.createElement('div');
      layer.id = 'cmx-menu-bg';
      layer.style.cssText = 'position:fixed;inset:0;z-index:0;background-size:cover;background-position:center;background-repeat:no-repeat;pointer-events:none;transition:background .3s,filter .3s;';
      home.insertBefore(layer, home.firstChild);
    }
    if (!scrim) {
      scrim = document.createElement('div');
      scrim.id = 'cmx-menu-scrim';
      scrim.style.cssText = 'position:fixed;inset:0;z-index:0;pointer-events:none;transition:background .3s;';
      home.insertBefore(scrim, layer.nextSibling);
    }
    home.classList.add('cmx-has-menu-bg');
    layer.style.display = 'block';
    scrim.style.display = 'block';
    if (uiCfg.menuBgMode === 'image' && uiCfg.menuBgImage) {
      layer.style.backgroundImage = `url("${uiCfg.menuBgImage}")`;
      layer.style.backgroundColor = uiCfg.menuBgColor1 || '#0f172a';
    } else if (uiCfg.menuBgMode === 'solid') {
      layer.style.backgroundImage = 'none';
      layer.style.backgroundColor = uiCfg.menuBgColor1 || '#1a1038';
    } else if (uiCfg.menuBgMode === 'gradient') {
      layer.style.backgroundImage = `linear-gradient(135deg, ${uiCfg.menuBgColor1 || '#1a1038'}, ${uiCfg.menuBgColor2 || '#4c1d95'})`;
      layer.style.backgroundColor = 'transparent';
    }
    layer.style.filter = uiCfg.menuBgBlur > 0 ? `blur(${uiCfg.menuBgBlur}px) scale(1.04)` : 'none';
    const dim = Math.max(0, Math.min(75, Number(uiCfg.menuBgDim) || 0)) / 100;
    scrim.style.background = dim > 0 ? `rgba(8,12,24,${dim})` : 'transparent';
  }

  // Keep all festival themes visible with zero countdown tags
  function updateFestivalVisibility() {
    const grid = document.getElementById('cmThFest');
    if (!grid) return;
    const lbl = grid.previousElementSibling;
    if (lbl && lbl.classList.contains('cmThLbl')) lbl.style.display = '';
    grid.style.display = '';
    const note = document.getElementById('cmx-fest-empty');
    if (note) note.remove();
    grid.querySelectorAll('.cmThCard[data-s]').forEach((card) => {
      card.style.display = '';
      const oldTag = card.querySelector('.cmx-fest-tag');
      if (oldTag) oldTag.remove();
    });
  }

  function renderSettingsCustomThemes() {
    const box = document.getElementById('cmx-set-panel');
    if (!box) return;
    const lg = LANG();
    const listEl = box.querySelector('#cmx-set-cthemes');
    if (!listEl) return;
    if (!customThemes.length) {
      listEl.innerHTML = `<div style="font-size:12px;color:var(--mute);padding:2px 0">${lg === 'vi' ? 'Chưa có giao diện tự tạo nào. Nhấn nút bên dưới để tạo và đặt tên.' : 'No saved custom themes yet. Click below to create one.'}</div>`;
    } else {
      listEl.innerHTML = `<div class="cmThGrid">${customThemes.map((t) => `
        <button type="button" class="cmThCard ${uiCfg.activeCustomId === t.id ? 'on' : ''}" data-cmx-ctheme="${escHtml(t.id)}" title="${escHtml(t.name)}">
          <div class="cmThSw" style="background:${themeSwatch(t.cfg)}"></div>
          <span>${escHtml(t.name)}</span>
        </button>
      `).join('')}</div>`;
    }
    syncThemeActiveHighlight();
  }

  function injectSettingsControls() {
    const setWrap = document.querySelector('#set > div');
    if (!setWrap) return;
    let box = document.getElementById('cmx-set-panel');
    if (!box) {
      const lg = LANG();
      box = document.createElement('div');
      box.id = 'cmx-set-panel';
      box.style.cssText = 'margin:14px 0;padding:12px;border-radius:14px;border:1px solid var(--line);background:var(--soft);display:flex;flex-direction:column;gap:10px;';
      box.innerHTML = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap">
          <div style="font-size:13px;font-weight:700">✨ ${lg === 'vi' ? 'Giao diện tự tạo' : lg === 'zh' ? '自定义主题' : 'Custom Themes'}</div>
          <button type="button" class="cmx-btn pri sm" id="cmx-set-open-ui">🎨 ${lg === 'vi' ? 'Tùy chỉnh giao diện' : lg === 'zh' ? '自定义外观' : 'Customize Appearance'}</button>
        </div>
        <div id="cmx-set-cthemes"></div>
      `;
      const natGrid = document.getElementById('cmThNat');
      if (natGrid && natGrid.parentNode === setWrap) {
        setWrap.insertBefore(box, natGrid.nextSibling);
      } else {
        setWrap.appendChild(box);
      }
      box.querySelector('#cmx-set-open-ui').onclick = () => {
        const setEl = document.getElementById('set');
        if (setEl) setEl.style.display = 'none';
        openAppearanceModal('canvas');
      };
      box.addEventListener('click', (e) => {
        const ct = e.target.closest('[data-cmx-ctheme]');
        if (ct) {
          applyCustomThemeById(ct.dataset.cmxCtheme);
          xToast(LANG() === 'vi' ? 'Đã áp dụng giao diện tự tạo' : 'Custom theme applied');
        }
      });
    }
    renderSettingsCustomThemes();
  }

  function loadAppearance() {
    const saved = xGet(UI_KEY, null);
    if (saved && typeof saved === 'object') {
      uiCfg = { ...DEFAULT_UI, ...saved };
    }
    applyAppearance();
  }

  function saveAppearance() {
    xSet(UI_KEY, uiCfg);
  }

  const MENU_BG_PRESETS = [
    { name: { vi: 'Đêm Tím', en: 'Midnight Violet', zh: '午夜紫' }, c1: '#0f172a', c2: '#4c1d95', dim: 18 },
    { name: { vi: 'Biển Sáng', en: 'Ocean Breeze', zh: '海风蓝' }, c1: '#0284c7', c2: '#67e8f9', dim: 10 },
    { name: { vi: 'Hoàng Hôn', en: 'Sunset Glow', zh: '落日余晖' }, c1: '#f97316', c2: '#be185d', dim: 16 },
    { name: { vi: 'Rừng Sương', en: 'Misty Forest', zh: '雾林绿' }, c1: '#064e3b', c2: '#10b981', dim: 18 },
    { name: { vi: 'Anh Đào', en: 'Soft Blossom', zh: '柔粉樱' }, c1: '#fdf2f8', c2: '#fbcfe8', dim: 0 },
    { name: { vi: 'Giấy Ấm', en: 'Warm Paper', zh: '暖米纸' }, c1: '#fefce8', c2: '#fed7aa', dim: 0 },
  ];

  function downscaleWallpaperFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error('READ_ERR'));
      reader.onload = () => {
        const img = new Image();
        img.onerror = () => reject(new Error('IMG_ERR'));
        img.onload = () => {
          const maxDim = 1600;
          let w = img.naturalWidth || img.width;
          let h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            const s = maxDim / Math.max(w, h);
            w = Math.round(w * s);
            h = Math.round(h * s);
          }
          const c = document.createElement('canvas');
          c.width = w;
          c.height = h;
          const ctx = c.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          try {
            resolve(c.toDataURL('image/jpeg', 0.82));
          } catch (_e) {
            resolve(reader.result);
          }
        };
        img.src = reader.result;
      };
      reader.readAsDataURL(file);
    });
  }

  function openAppearanceModal(initialTab) {
    const ov = createOverlay('cmx-ui-ov');
    const lg = LANG();
    let tab = initialTab === 'menu' ? 'menu' : 'canvas';
    let draftName = (() => {
      const cur = customThemes.find((t) => t.id === uiCfg.activeCustomId);
      return cur ? cur.name : '';
    })();

    const menuPrevStyle = () => {
      if (uiCfg.menuBgMode === 'image' && uiCfg.menuBgImage) {
        return `background-image:url("${uiCfg.menuBgImage}");background-size:cover;background-position:center;filter:blur(${Math.min(8, Math.round((uiCfg.menuBgBlur || 0) / 2))}px);`;
      }
      if (uiCfg.menuBgMode === 'solid') return `background:${uiCfg.menuBgColor1 || '#1a1038'};`;
      if (uiCfg.menuBgMode === 'gradient') return `background:linear-gradient(135deg, ${uiCfg.menuBgColor1 || '#1a1038'}, ${uiCfg.menuBgColor2 || '#4c1d95'});`;
      return `background:linear-gradient(135deg, var(--soft), var(--panel));`;
    };

    const renderUi = () => {
      const activeCustom = customThemes.find((t) => t.id === uiCfg.activeCustomId) || null;
      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div>
              <h3>🎨 ${lg === 'vi' ? 'Tùy chỉnh giao diện' : lg === 'zh' ? '自定义外观' : 'Custom Appearance'}</h3>
              <div class="cmx-hd-sub">${lg === 'vi' ? 'Tạo và đặt tên nhiều giao diện riêng (màu sắc, hiệu ứng & hình nền menu).' : 'Create & name multiple custom themes (colors, effects & menu wallpaper).'}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-ui-close>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-ctheme-bar">
              <div class="cmx-ctheme-save">
                <input type="text" class="cmx-inp" id="cmx-ct-name" placeholder="${lg === 'vi' ? 'Đặt tên giao diện (vd: Học đêm tím)...' : 'Theme name...'}" value="${escHtml(draftName)}">
                ${activeCustom ? `<button type="button" class="cmx-btn pri sm" data-ct-update>💾 ${lg === 'vi' ? 'Lưu đè' : 'Update'}</button>` : ''}
                <button type="button" class="cmx-btn ${activeCustom ? '' : 'pri'} sm" data-ct-save-new>＋ ${lg === 'vi' ? 'Lưu thành mới' : 'Save as new'}</button>
              </div>
              ${customThemes.length ? `
                <div class="cmx-ctheme-list">
                  ${customThemes.map((ct) => `
                    <div class="cmx-ctheme-item ${uiCfg.activeCustomId === ct.id ? 'on' : ''}" data-ct-load="${escHtml(ct.id)}">
                      <span class="cmx-ctheme-sw" style="background:${themeSwatch(ct.cfg)}"></span>
                      <span class="cmx-ctheme-title">${escHtml(ct.name)}</span>
                      <button type="button" class="cmx-ctheme-del" data-ct-del="${escHtml(ct.id)}" title="${lg === 'vi' ? 'Xóa giao diện' : 'Delete theme'}">✕</button>
                    </div>
                  `).join('')}
                </div>
              ` : ''}
            </div>

            <div class="cmx-seg" style="margin:14px 0 16px">
              <button type="button" class="${tab === 'canvas' ? 'on' : ''}" data-ui-tab="canvas">🎨 ${lg === 'vi' ? 'Sơ đồ & Hiệu ứng' : lg === 'zh' ? '画布与特效' : 'Canvas & Effects'}</button>
              <button type="button" class="${tab === 'menu' ? 'on' : ''}" data-ui-tab="menu">🖼 ${lg === 'vi' ? 'Hình nền Menu' : lg === 'zh' ? '菜单壁纸' : 'Menu Wallpaper'}</button>
            </div>

            ${tab === 'canvas' ? `
              <div class="cmx-row" style="justify-content:space-between;margin-bottom:14px">
                <label class="cmx-toggle">
                  <input type="checkbox" id="cmx-ui-on" ${uiCfg.enabled ? 'checked' : ''}>
                  <span>${lg === 'vi' ? 'Bật giao diện tùy chỉnh' : 'Enable custom appearance'}</span>
                </label>
                <button type="button" class="cmx-btn sm" data-ui-reset="canvas">↺ ${lg === 'vi' ? 'Đặt lại mặc định' : 'Reset default'}</button>
              </div>

              <div class="cmx-field">
                <label>${lg === 'vi' ? 'Mẫu phối màu & hiệu ứng nhanh' : 'Quick presets'}</label>
                <div class="cmx-sw-grid">
                  ${UI_PRESETS.map((p, i) => `
                    <button type="button" class="cmx-preset-card" data-ui-preset="${i}">
                      <div class="cmx-preset-sw" style="background:${p.sw}"></div>
                      <span>${escHtml(p.name[lg] || p.name.vi)}</span>
                    </button>`).join('')}
                </div>
              </div>

              <div class="cmx-field" style="margin-top:16px">
                <label>${lg === 'vi' ? 'Màu sắc chính' : 'Colors'}</label>
                <div class="cmx-color-row">
                  <div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu nhấn' : 'Accent'}</span><input type="color" data-ui-c="accent" value="${escHtml(uiCfg.accent || '#2f6bff')}"></div>
                  <div class="cmx-color-item"><span>${lg === 'vi' ? 'Thanh/Hộp' : 'Panel'}</span><input type="color" data-ui-c="panel" value="${escHtml(uiCfg.panel || '#ffffff')}"></div>
                  <div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu chữ' : 'Text'}</span><input type="color" data-ui-c="ink" value="${escHtml(uiCfg.ink || '#1d2433')}"></div>
                </div>
              </div>

              <div class="cmx-field" style="margin-top:14px">
                <label>${lg === 'vi' ? 'Nền ngoài (Canvas Backdrop)' : 'Outer background'}</label>
                <div class="cmx-row" style="margin-bottom:10px">
                  <select class="cmx-sel" id="cmx-ui-bgmode" style="width:180px">
                    <option value="none" ${uiCfg.bgMode === 'none' ? 'selected' : ''}>${lg === 'vi' ? 'Theo theme gốc' : 'Theme default'}</option>
                    <option value="solid" ${uiCfg.bgMode === 'solid' ? 'selected' : ''}>${lg === 'vi' ? 'Màu đơn sắc' : 'Solid color'}</option>
                    <option value="gradient" ${uiCfg.bgMode === 'gradient' ? 'selected' : ''}>${lg === 'vi' ? 'Gradient đa sắc' : 'Gradient'}</option>
                  </select>
                  <select class="cmx-sel" id="cmx-ui-pat" style="width:180px">
                    <option value="keep" ${uiCfg.pattern === 'keep' ? 'selected' : ''}>${lg === 'vi' ? 'Họa tiết: mặc định' : 'Pattern: default'}</option>
                    <option value="none" ${uiCfg.pattern === 'none' ? 'selected' : ''}>${lg === 'vi' ? 'Họa tiết: trơn' : 'Pattern: none'}</option>
                    <option value="dot" ${uiCfg.pattern === 'dot' ? 'selected' : ''}>${lg === 'vi' ? 'Họa tiết: chấm bi' : 'Pattern: dots'}</option>
                    <option value="grid" ${uiCfg.pattern === 'grid' ? 'selected' : ''}>${lg === 'vi' ? 'Họa tiết: lưới' : 'Pattern: grid'}</option>
                    <option value="line" ${uiCfg.pattern === 'line' ? 'selected' : ''}>${lg === 'vi' ? 'Họa tiết: kẻ ngang' : 'Pattern: lines'}</option>
                  </select>
                </div>
                ${uiCfg.bgMode !== 'none' ? `
                  <div class="cmx-color-row" style="margin-bottom:10px">
                    <div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu nền 1' : 'Color 1'}</span><input type="color" data-ui-c="bgColor1" value="${escHtml(uiCfg.bgColor1)}"></div>
                    ${uiCfg.bgMode === 'gradient' ? `
                      <div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu nền 2' : 'Color 2'}</span><input type="color" data-ui-c="bgColor2" value="${escHtml(uiCfg.bgColor2)}"></div>
                      <div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu nền 3' : 'Color 3'}</span><input type="color" data-ui-c="bgColor3" value="${escHtml(uiCfg.bgColor3)}"></div>
                    ` : ''}
                  </div>
                  ${uiCfg.bgMode === 'gradient' ? `
                    <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Góc gradient' : 'Gradient angle'}</span><input type="range" min="0" max="360" data-ui-r="bgAngle" value="${uiCfg.bgAngle}"><span class="val">${uiCfg.bgAngle}°</span></div>
                  ` : ''}
                ` : ''}
              </div>

              <div class="cmx-field" style="margin-top:14px">
                <label>${lg === 'vi' ? 'Hiệu ứng nền động & Kính mờ' : 'Effects & Glassmorphism'}</label>
                <div class="cmx-row" style="margin-bottom:12px">
                  <select class="cmx-sel" id="cmx-ui-fx" style="width:220px">
                    <option value="none" ${uiCfg.fx === 'none' ? 'selected' : ''}>${lg === 'vi' ? 'Không hiệu ứng động' : 'No particles'}</option>
                    <option value="stars" ${uiCfg.fx === 'stars' ? 'selected' : ''}>✨ ${lg === 'vi' ? 'Sao lấp lánh' : 'Twinkling stars'}</option>
                    <option value="snow" ${uiCfg.fx === 'snow' ? 'selected' : ''}>❄️ ${lg === 'vi' ? 'Tuyết rơi' : 'Snowfall'}</option>
                    <option value="sakura" ${uiCfg.fx === 'sakura' ? 'selected' : ''}>🌸 ${lg === 'vi' ? 'Hoa anh đào' : 'Sakura petals'}</option>
                    <option value="bubbles" ${uiCfg.fx === 'bubbles' ? 'selected' : ''}>🫧 ${lg === 'vi' ? 'Bong bóng nổi' : 'Floating bubbles'}</option>
                    <option value="fireflies" ${uiCfg.fx === 'fireflies' ? 'selected' : ''}>🌟 ${lg === 'vi' ? 'Đom đóm ánh sáng' : 'Fireflies'}</option>
                    <option value="aurora" ${uiCfg.fx === 'aurora' ? 'selected' : ''}>🌌 ${lg === 'vi' ? 'Sóng cực quang' : 'Aurora waves'}</option>
                  </select>
                </div>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Mật độ hiệu ứng' : 'FX intensity'}</span><input type="range" min="15" max="100" data-ui-r="fxIntensity" value="${uiCfg.fxIntensity}"><span class="val">${uiCfg.fxIntensity}%</span></div>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Độ mờ kính (Blur)' : 'Glass blur'}</span><input type="range" min="0" max="24" data-ui-r="blur" value="${uiCfg.blur}"><span class="val">${uiCfg.blur}px</span></div>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Bo góc giao diện' : 'Corner radius'}</span><input type="range" min="6" max="24" data-ui-r="radius" value="${uiCfg.radius}"><span class="val">${uiCfg.radius}px</span></div>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Độ đổ bóng' : 'Shadow depth'}</span><input type="range" min="0" max="60" data-ui-r="shadow" value="${uiCfg.shadow}"><span class="val">${uiCfg.shadow}px</span></div>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Tối viền (Vignette)' : 'Vignette'}</span><input type="range" min="0" max="60" data-ui-r="vignette" value="${uiCfg.vignette}"><span class="val">${uiCfg.vignette}%</span></div>
                <div class="cmx-row" style="margin-top:8px">
                  <label class="cmx-toggle"><input type="checkbox" data-ui-chk="nodeGlow" ${uiCfg.nodeGlow ? 'checked' : ''}><span>${lg === 'vi' ? 'Phát sáng khi di chuột vào ô' : 'Node hover glow'}</span></label>
                  <label class="cmx-toggle"><input type="checkbox" data-ui-chk="highContrast" ${uiCfg.highContrast ? 'checked' : ''}><span>${lg === 'vi' ? 'Tăng tương phản' : 'High contrast'}</span></label>
                </div>
              </div>
            ` : `
              <div class="cmx-menu-prev">
                <div class="cmx-menu-prev-bg" id="cmx-menu-prev-bg" style="${menuPrevStyle()}"></div>
                <div class="cmx-menu-prev-scrim" id="cmx-menu-prev-scrim" style="background:rgba(8,12,24,${(Math.max(0, Math.min(75, Number(uiCfg.menuBgDim) || 0)) / 100).toFixed(2)})"></div>
                <div class="cmx-menu-prev-ui">
                  <div style="font-weight:800;font-size:15px">⏱ ClockMind</div>
                  <div class="cmx-menu-prev-cards"><span></span><span></span><span></span></div>
                </div>
              </div>

              <div class="cmx-row" style="justify-content:space-between;margin:14px 0 10px">
                <select class="cmx-sel" id="cmx-menu-mode" style="width:210px">
                  <option value="default" ${uiCfg.menuBgMode === 'default' ? 'selected' : ''}>${lg === 'vi' ? 'Theo theme gốc' : 'Theme default'}</option>
                  <option value="solid" ${uiCfg.menuBgMode === 'solid' ? 'selected' : ''}>${lg === 'vi' ? 'Màu đơn sắc' : 'Solid color'}</option>
                  <option value="gradient" ${uiCfg.menuBgMode === 'gradient' ? 'selected' : ''}>${lg === 'vi' ? 'Gradient đa sắc' : 'Gradient'}</option>
                  <option value="image" ${uiCfg.menuBgMode === 'image' ? 'selected' : ''}>${lg === 'vi' ? 'Ảnh nền tự tải lên' : 'Uploaded image'}</option>
                </select>
                <button type="button" class="cmx-btn sm" data-ui-reset="menu">↺ ${lg === 'vi' ? 'Về hình nền gốc' : 'Reset wallpaper'}</button>
              </div>

              <div class="cmx-field">
                <label>${lg === 'vi' ? 'Tải ảnh nền từ máy' : 'Upload wallpaper image'}</label>
                <div class="cmx-row">
                  <label class="cmx-btn pri sm" style="cursor:pointer">
                    📤 ${lg === 'vi' ? 'Chọn ảnh...' : 'Choose image...'}
                    <input type="file" id="cmx-menu-file" accept="image/*" style="display:none">
                  </label>
                  ${uiCfg.menuBgImage ? `<button type="button" class="cmx-btn sm danger" data-menu-clear-img>🗑 ${lg === 'vi' ? 'Gỡ ảnh' : 'Remove image'}</button>` : `<span style="font-size:12px;color:var(--mute)">${lg === 'vi' ? 'Hỗ trợ JPG, PNG, WebP (tự nén nhẹ)' : 'Supports JPG, PNG, WebP (auto-compressed)'}</span>`}
                </div>
              </div>

              <div class="cmx-field" style="margin-top:14px">
                <label>${lg === 'vi' ? 'Bảng màu nền menu nhanh' : 'Quick Menu Wallpapers'}</label>
                <div class="cmx-sw-grid">
                  ${MENU_BG_PRESETS.map((p, i) => `
                    <button type="button" class="cmx-preset-card" data-menu-preset="${i}">
                      <div class="cmx-preset-sw" style="background:linear-gradient(135deg, ${p.c1}, ${p.c2})"></div>
                      <span>${escHtml(p.name[lg] || p.name.vi)}</span>
                    </button>`).join('')}
                </div>
              </div>

              ${(uiCfg.menuBgMode === 'solid' || uiCfg.menuBgMode === 'gradient') ? `
                <div class="cmx-field" style="margin-top:14px">
                  <label>${lg === 'vi' ? 'Tùy chọn màu nền' : 'Wallpaper colors'}</label>
                  <div class="cmx-color-row">
                    <div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu 1' : 'Color 1'}</span><input type="color" data-menu-c="menuBgColor1" value="${escHtml(uiCfg.menuBgColor1 || '#1a1038')}"></div>
                    ${uiCfg.menuBgMode === 'gradient' ? `<div class="cmx-color-item"><span>${lg === 'vi' ? 'Màu 2' : 'Color 2'}</span><input type="color" data-menu-c="menuBgColor2" value="${escHtml(uiCfg.menuBgColor2 || '#4c1d95')}"></div>` : ''}
                  </div>
                </div>
              ` : ''}

              <div class="cmx-field" style="margin-top:14px">
                <label>${lg === 'vi' ? 'Độ mờ & Độ tối lớp phủ' : 'Blur & Scrim'}</label>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Làm mờ ảnh (Blur)' : 'Background blur'}</span><input type="range" min="0" max="20" data-menu-r="menuBgBlur" value="${uiCfg.menuBgBlur || 0}"><span class="val">${uiCfg.menuBgBlur || 0}px</span></div>
                <div class="cmx-slider-row"><span>${lg === 'vi' ? 'Lớp tối (dễ đọc chữ)' : 'Dim overlay'}</span><input type="range" min="0" max="75" data-menu-r="menuBgDim" value="${uiCfg.menuBgDim || 0}"><span class="val">${uiCfg.menuBgDim || 0}%</span></div>
              </div>
            `}
          </div>
          <div class="cmx-ft">
            <span style="font-size:12px;color:var(--mute)">${lg === 'vi' ? 'Tự động lưu ngay trên trình duyệt' : 'Auto-saved locally'}</span>
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn ok" data-ui-close>✓ ${lg === 'vi' ? 'Xong' : 'Done'}</button>
          </div>
        </div>`;
    };

    const syncMenuPreview = () => {
      const bg = ov.querySelector('#cmx-menu-prev-bg');
      const sc = ov.querySelector('#cmx-menu-prev-scrim');
      if (bg) bg.setAttribute('style', menuPrevStyle());
      if (sc) sc.style.background = `rgba(8,12,24,${(Math.max(0, Math.min(75, Number(uiCfg.menuBgDim) || 0)) / 100).toFixed(2)})`;
    };

    renderUi();
    ov.classList.add('open');

    ov.oninput = (e) => {
      const t = e.target;
      if (t.id === 'cmx-ct-name') {
        draftName = t.value;
      } else if (t.dataset.uiC) {
        uiCfg.enabled = true;
        uiCfg[t.dataset.uiC] = t.value;
        applyAppearance();
        saveAppearance();
      } else if (t.dataset.uiR) {
        uiCfg.enabled = true;
        uiCfg[t.dataset.uiR] = Number(t.value);
        const valEl = t.parentNode.querySelector('.val');
        if (valEl) valEl.textContent = t.value + (t.dataset.uiR === 'bgAngle' ? '°' : (t.dataset.uiR === 'fxIntensity' || t.dataset.uiR === 'vignette') ? '%' : 'px');
        applyAppearance();
        saveAppearance();
      } else if (t.dataset.menuC) {
        uiCfg[t.dataset.menuC] = t.value;
        applyMenuBg();
        syncMenuPreview();
        saveAppearance();
      } else if (t.dataset.menuR) {
        uiCfg[t.dataset.menuR] = Number(t.value);
        const valEl = t.parentNode.querySelector('.val');
        if (valEl) valEl.textContent = t.value + (t.dataset.menuR === 'menuBgDim' ? '%' : 'px');
        applyMenuBg();
        syncMenuPreview();
        saveAppearance();
      }
    };
    ov.onchange = (e) => {
      const t = e.target;
      if (t.id === 'cmx-ui-on') { uiCfg.enabled = t.checked; applyAppearance(); saveAppearance(); renderSettingsCustomThemes(); }
      else if (t.id === 'cmx-ui-bgmode') { uiCfg.enabled = true; uiCfg.bgMode = t.value; applyAppearance(); saveAppearance(); renderUi(); }
      else if (t.id === 'cmx-ui-pat') { uiCfg.enabled = true; uiCfg.pattern = t.value; applyAppearance(); saveAppearance(); }
      else if (t.id === 'cmx-ui-fx') { uiCfg.enabled = true; uiCfg.fx = t.value; applyAppearance(); saveAppearance(); }
      else if (t.dataset.uiChk) { uiCfg.enabled = true; uiCfg[t.dataset.uiChk] = t.checked; applyAppearance(); saveAppearance(); }
      else if (t.id === 'cmx-menu-mode') {
        uiCfg.menuBgMode = t.value;
        applyMenuBg();
        saveAppearance();
        renderUi();
      } else if (t.id === 'cmx-menu-file' && t.files && t.files[0]) {
        const file = t.files[0];
        downscaleWallpaperFile(file).then((dataUrl) => {
          uiCfg.menuBgMode = 'image';
          uiCfg.menuBgImage = dataUrl;
          if (!uiCfg.menuBgDim) uiCfg.menuBgDim = 15;
          applyMenuBg();
          saveAppearance();
          renderUi();
          xToast(lg === 'vi' ? 'Đã cập nhật hình nền menu' : 'Menu wallpaper updated');
        }).catch(() => {
          xToast(lg === 'vi' ? 'Không đọc được ảnh này' : 'Could not load image');
        });
      }
    };
    ov.onclick = (e) => {
      const t = e.target;
      if (t === ov || t.closest('[data-ui-close]')) {
        ov.classList.remove('open');
        renderSettingsCustomThemes();
        return;
      }
      const tb = t.closest('[data-ui-tab]');
      if (tb) { tab = tb.dataset.uiTab; renderUi(); return; }
      if (t.closest('[data-ct-save-new]')) {
        const cleanName = (draftName || '').trim() || (lg === 'vi' ? `Giao diện ${customThemes.length + 1}` : `Theme ${customThemes.length + 1}`);
        const newId = makeId('ct');
        uiCfg.enabled = true;
        uiCfg.activeCustomId = newId;
        customThemes.push({ id: newId, name: cleanName, cfg: snapshotUiCfg() });
        draftName = cleanName;
        saveCustomThemes();
        applyAppearance();
        saveAppearance();
        renderSettingsCustomThemes();
        renderUi();
        xToast(lg === 'vi' ? `Đã lưu "${cleanName}"` : `Saved "${cleanName}"`);
        return;
      }
      if (t.closest('[data-ct-update]')) {
        const idx = customThemes.findIndex((x) => x.id === uiCfg.activeCustomId);
        if (idx >= 0) {
          const cleanName = (draftName || '').trim() || customThemes[idx].name;
          uiCfg.enabled = true;
          customThemes[idx] = { ...customThemes[idx], name: cleanName, cfg: snapshotUiCfg() };
          draftName = cleanName;
          saveCustomThemes();
          applyAppearance();
          saveAppearance();
          renderSettingsCustomThemes();
          renderUi();
          xToast(lg === 'vi' ? `Đã cập nhật "${cleanName}"` : `Updated "${cleanName}"`);
        }
        return;
      }
      const ctDel = t.closest('[data-ct-del]');
      if (ctDel) {
        e.stopPropagation();
        const delId = ctDel.dataset.ctDel;
        const found = customThemes.find((x) => x.id === delId);
        if (!found) return;
        xConfirm(lg === 'vi' ? `Xóa giao diện "${found.name}"?` : `Delete theme "${found.name}"?`, { danger: true }).then((ok) => {
          if (!ok) return;
          customThemes = customThemes.filter((x) => x.id !== delId);
          if (uiCfg.activeCustomId === delId) {
            uiCfg.activeCustomId = '';
            draftName = '';
            saveAppearance();
          }
          saveCustomThemes();
          renderSettingsCustomThemes();
          renderUi();
          xToast(lg === 'vi' ? 'Đã xóa giao diện' : 'Theme deleted');
        });
        return;
      }
      const ctLoad = t.closest('[data-ct-load]');
      if (ctLoad) {
        const id = ctLoad.dataset.ctLoad;
        const found = customThemes.find((x) => x.id === id);
        if (found) {
          applyCustomThemeById(id);
          draftName = found.name;
          renderSettingsCustomThemes();
          renderUi();
          xToast(lg === 'vi' ? `Đã chọn "${found.name}"` : `Applied "${found.name}"`);
        }
        return;
      }
      const rst = t.closest('[data-ui-reset]');
      if (rst) {
        if (rst.dataset.uiReset === 'menu') {
          uiCfg.menuBgMode = 'default';
          uiCfg.menuBgImage = '';
          uiCfg.menuBgBlur = 0;
          uiCfg.menuBgDim = 0;
          applyMenuBg();
          saveAppearance();
          renderUi();
          xToast(lg === 'vi' ? 'Đã về hình nền menu gốc' : 'Menu wallpaper reset');
        } else {
          const keepMenu = {
            menuBgMode: uiCfg.menuBgMode,
            menuBgImage: uiCfg.menuBgImage,
            menuBgColor1: uiCfg.menuBgColor1,
            menuBgColor2: uiCfg.menuBgColor2,
            menuBgBlur: uiCfg.menuBgBlur,
            menuBgDim: uiCfg.menuBgDim,
          };
          uiCfg = { ...DEFAULT_UI, ...keepMenu, activeCustomId: '' };
          draftName = '';
          applyAppearance();
          saveAppearance();
          renderSettingsCustomThemes();
          renderUi();
          xToast(lg === 'vi' ? 'Đã đặt lại giao diện sơ đồ' : 'Canvas appearance reset');
        }
        return;
      }
      if (t.closest('[data-menu-clear-img]')) {
        uiCfg.menuBgImage = '';
        uiCfg.menuBgMode = 'default';
        applyMenuBg();
        saveAppearance();
        renderUi();
        xToast(lg === 'vi' ? 'Đã gỡ ảnh nền' : 'Image removed');
        return;
      }
      const mp = t.closest('[data-menu-preset]');
      if (mp) {
        const pr = MENU_BG_PRESETS[+mp.dataset.menuPreset];
        uiCfg.menuBgMode = 'gradient';
        uiCfg.menuBgColor1 = pr.c1;
        uiCfg.menuBgColor2 = pr.c2;
        uiCfg.menuBgDim = pr.dim;
        applyMenuBg();
        saveAppearance();
        renderUi();
        return;
      }
      const p = t.closest('[data-ui-preset]');
      if (p) {
        const keepMenu = {
          menuBgMode: uiCfg.menuBgMode,
          menuBgImage: uiCfg.menuBgImage,
          menuBgColor1: uiCfg.menuBgColor1,
          menuBgColor2: uiCfg.menuBgColor2,
          menuBgBlur: uiCfg.menuBgBlur,
          menuBgDim: uiCfg.menuBgDim,
          activeCustomId: uiCfg.activeCustomId,
        };
        uiCfg = { ...DEFAULT_UI, ...keepMenu, ...UI_PRESETS[+p.dataset.uiPreset].cfg };
        applyAppearance();
        saveAppearance();
        renderUi();
      }
    };
  }

  // =========================================================================
  // FEATURE 4: PROJECTS (Group multiple mind maps into dedicated Projects view)
  // =========================================================================
  const PROJ_KEY = 'cmx-projects-v1';
  let projects = [];
  let projState = { tab: 'all', activeProjId: null }; // tab: all | projects
  const PROJ_COLORS = ['#2f6bff', '#8b5cf6', '#ec4899', '#ef4444', '#f59e0b', '#10b981', '#06b6d4', '#64748b'];
  const PROJ_ICONS = ['📁', '📚', '🎓', '💼', '🚀', '🧠', '🧪', '🎯', '💡', '📊'];

  function loadProjects() {
    const raw = xGet(PROJ_KEY, []);
    projects = Array.isArray(raw) ? raw : [];
  }
  function saveProjects(skipCloudNotify) {
    xSet(PROJ_KEY, projects);
    if (!skipCloudNotify && typeof window.__cmCloudNotifySave === 'function') window.__cmCloudNotifySave();
  }
  function getProjectOfDoc(docId) {
    return projects.find((p) => Array.isArray(p.docIds) && p.docIds.includes(docId)) || null;
  }

  function ensureHomeProjectUI() {
    const homeW = document.querySelector('#home .w');
    const h2 = homeW ? homeW.querySelector('h2') : null;
    const hL = document.getElementById('hL');
    if (!homeW || !hL || document.getElementById('cmx-home-nav')) return;

    const nav = document.createElement('div');
    nav.id = 'cmx-home-nav';
    nav.innerHTML = `
      <button type="button" class="cmx-hnav-btn on" data-hn="all">🗺️ ${LANG() === 'vi' ? 'Tất cả sơ đồ' : 'All Maps'}</button>
      <button type="button" class="cmx-hnav-btn" data-hn="projects">📁 Projects <span class="cmx-badge" id="cmx-proj-count">0</span></button>
      <span class="cmx-spacer"></span>
      <button type="button" class="cmx-btn sm" id="cmx-new-proj-btn">＋ ${LANG() === 'vi' ? 'Tạo Project mới' : 'New Project'}</button>
    `;
    const pv = document.createElement('div');
    pv.id = 'cmx-proj-view';

    if (h2) {
      homeW.insertBefore(nav, h2);
      homeW.insertBefore(pv, hL.nextSibling);
    } else {
      homeW.appendChild(nav);
      homeW.appendChild(pv);
    }

    nav.addEventListener('click', (e) => {
      const b = e.target.closest('[data-hn]');
      if (b) {
        projState.tab = b.dataset.hn;
        if (projState.tab === 'all') projState.activeProjId = null;
        renderHomeProjects();
      } else if (e.target.closest('#cmx-new-proj-btn')) {
        openProjectModal(null);
      }
    });

    pv.addEventListener('click', (e) => {
      const t = e.target;
      if (t.closest('[data-pj-back]')) { projState.activeProjId = null; return renderHomeProjects(); }
      if (t.closest('[data-pj-new]')) return openProjectModal(null);
      const ed = t.closest('[data-pj-edit]');
      if (ed) { e.stopPropagation(); return openProjectModal(ed.dataset.pjEdit); }
      const dl = t.closest('[data-pj-del]');
      if (dl) {
        e.stopPropagation();
        xConfirm(LANG() === 'vi'
          ? 'Xóa Project này? (Các sơ đồ bên trong vẫn được giữ nguyên trong Tất cả sơ đồ.)'
          : 'Delete this project? (Maps inside will be kept.)', { danger: true }
        ).then((ok) => {
          if (!ok) return;
          const delId = dl.dataset.pjDel;
          projects = projects.filter((p) => p.id !== delId);
          saveProjects(true);
          if (typeof window.__cmCloudDeleteProject === 'function') window.__cmCloudDeleteProject(delId);
          if (projState.activeProjId === delId) projState.activeProjId = null;
          renderHomeProjects();
          xToast(LANG() === 'vi' ? 'Đã xóa Project' : 'Project deleted');
        });
        return;
      }
      const op = t.closest('[data-pj-open]');
      if (op) { projState.activeProjId = op.dataset.pjOpen; return renderHomeProjects(); }
      const rmDoc = t.closest('[data-pj-rm-doc]');
      if (rmDoc) {
        e.stopPropagation();
        const p = projects.find((x) => x.id === projState.activeProjId);
        if (p) {
          p.docIds = (p.docIds || []).filter((id) => id !== rmDoc.dataset.pjRmDoc);
          p.updatedAt = Date.now();
          saveProjects();
          renderHomeProjects();
          xToast(LANG() === 'vi' ? 'Đã gỡ sơ đồ khỏi Project' : 'Removed map from project');
        }
        return;
      }
      const addDocs = t.closest('[data-pj-add-docs]');
      if (addDocs) return openAddMapsToProject(projState.activeProjId);
      const newMap = t.closest('[data-pj-new-map]');
      if (newMap) {
        const p = projects.find((x) => x.id === projState.activeProjId);
        if (p && typeof newDoc === 'function' && typeof N === 'function') {
          const title = (LANG() === 'vi' ? 'Ý tưởng mới' : 'New Idea');
          newDoc(N(title, [N('Nhánh 1'), N('Nhánh 2')]));
          if (typeof cur !== 'undefined' && cur) {
            p.docIds = p.docIds || [];
            if (!p.docIds.includes(cur)) p.docIds.push(cur);
            p.updatedAt = Date.now();
            saveProjects();
          }
          xToast(LANG() === 'vi' ? `Đã thêm sơ đồ vào "${p.name}"` : `Added map to "${p.name}"`);
        }
        return;
      }
      const qzBtn = t.closest('[data-pj-quiz]');
      if (qzBtn) {
        const p = projects.find((x) => x.id === projState.activeProjId);
        if (!p) return;
        const combined = buildProjectContext(p);
        C.openQuizHub({ mode: 'ai', aiCtx: combined });
        return;
      }
      const fcBtn = t.closest('[data-pj-fc]');
      if (fcBtn) {
        const p = projects.find((x) => x.id === projState.activeProjId);
        if (!p) return;
        const combined = buildProjectContext(p);
        C.openFlashcards({ customTitle: p.name + ' — Flashcards', customNodes: combined.nodes });
        return;
      }
      const openDocCard = t.closest('[data-open]');
      if (openDocCard && typeof openDoc === 'function') {
        e.stopPropagation();
        openDoc(openDocCard.dataset.open);
      }
    });
  }

  function buildProjectContext(project) {
    const allNodes = [];
    const sections = [];
    (project.docIds || []).forEach((id) => {
      const doc = xGet('mm-d-' + id, null);
      if (doc && doc.S && doc.S.root) {
        const md = extractMapData(doc.S.root, doc.S.root.t);
        allNodes.push(...md.nodes);
        sections.push(`### ${md.title}\n${md.contextText}`);
      }
    });
    return {
      title: project.name,
      nodes: allNodes,
      contextText: sections.join('\n\n'),
    };
  }

  function openProjectModal(projId) {
    const existing = projId ? projects.find((p) => p.id === projId) : null;
    const draft = existing
      ? { ...existing }
      : { id: makeId('pj'), name: '', desc: '', color: PROJ_COLORS[0], icon: '📁', docIds: [], createdAt: Date.now(), updatedAt: Date.now() };
    const ov = createOverlay('cmx-proj-ov');
    const renderModal = () => {
      ov.innerHTML = `
        <div class="cmx-dialog sm">
          <div class="cmx-hd">
            <h3>${existing ? '✎ ' + (LANG() === 'vi' ? 'Chỉnh sửa Project' : 'Edit Project') : '＋ ' + (LANG() === 'vi' ? 'Tạo Project mới' : 'New Project')}</h3>
            <button type="button" class="cmx-btn ghost icon" data-pjm-close>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-field">
              <label>${LANG() === 'vi' ? 'Tên Project' : 'Project name'}</label>
              <input type="text" class="cmx-inp" id="cmx-pjm-name" value="${escHtml(draft.name)}" placeholder="VD: Ôn thi THPT Toán, Dự án Q1...">
            </div>
            <div class="cmx-field">
              <label>${LANG() === 'vi' ? 'Mô tả ngắn (không bắt buộc)' : 'Description (optional)'}</label>
              <input type="text" class="cmx-inp" id="cmx-pjm-desc" value="${escHtml(draft.desc || '')}" placeholder="Mục tiêu, ghi chú chung...">
            </div>
            <div class="cmx-field">
              <label>${LANG() === 'vi' ? 'Biểu tượng' : 'Icon'}</label>
              <div class="cmx-row">
                ${PROJ_ICONS.map((ic) => `<button type="button" class="cmx-btn sm icon ${draft.icon === ic ? 'pri' : ''}" data-pjm-ico="${ic}">${ic}</button>`).join('')}
              </div>
            </div>
            <div class="cmx-field">
              <label>${LANG() === 'vi' ? 'Màu sắc' : 'Color'}</label>
              <div class="cmx-color-dots">
                ${PROJ_COLORS.map((c) => `<button type="button" class="cmx-color-dot ${draft.color === c ? 'on' : ''}" style="background:${c}" data-pjm-col="${c}"></button>`).join('')}
              </div>
            </div>
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn" data-pjm-close>${LANG() === 'vi' ? 'Hủy' : 'Cancel'}</button>
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn ok" data-pjm-save>✓ ${LANG() === 'vi' ? 'Lưu Project' : 'Save Project'}</button>
          </div>
        </div>`;
    };
    renderModal();
    ov.classList.add('open');
    ov.oninput = (e) => {
      if (e.target.id === 'cmx-pjm-name') draft.name = e.target.value;
      if (e.target.id === 'cmx-pjm-desc') draft.desc = e.target.value;
    };
    ov.onclick = (e) => {
      const t = e.target;
      if (t === ov || t.closest('[data-pjm-close]')) { ov.classList.remove('open'); return; }
      const ic = t.closest('[data-pjm-ico]');
      if (ic) { draft.icon = ic.dataset.pjmIco; return renderModal(); }
      const cl = t.closest('[data-pjm-col]');
      if (cl) { draft.color = cl.dataset.pjmCol; return renderModal(); }
      if (t.closest('[data-pjm-save]')) {
        draft.name = draft.name.trim();
        if (!draft.name) return xToast(LANG() === 'vi' ? 'Vui lòng nhập tên Project!' : 'Enter a project name!');
        const now = Date.now();
        if (existing) {
          Object.assign(existing, draft, { updatedAt: now, createdAt: existing.createdAt || now });
        } else {
          draft.createdAt = draft.createdAt || now;
          draft.updatedAt = now;
          projects.unshift(draft);
        }
        saveProjects();
        ov.classList.remove('open');
        projState.tab = 'projects';
        renderHomeProjects();
        xToast(LANG() === 'vi' ? `Đã lưu Project "${draft.name}"` : `Saved "${draft.name}"`);
      }
    };
  }

  function openAddMapsToProject(projId) {
    const p = projects.find((x) => x.id === projId);
    if (!p) return;
    const allDocs = (typeof IDX !== 'undefined' && Array.isArray(IDX)) ? IDX : [];
    const selected = new Set(p.docIds || []);
    const ov = createOverlay('cmx-proj-ov');
    ov.innerHTML = `
      <div class="cmx-dialog md">
        <div class="cmx-hd">
          <h3>📁 ${LANG() === 'vi' ? 'Chọn sơ đồ vào Project:' : 'Assign maps to:'} ${escHtml(p.name)}</h3>
          <button type="button" class="cmx-btn ghost icon" data-am-close>✕</button>
        </div>
        <div class="cmx-bd">
          ${allDocs.length ? allDocs.map((d) => `
            <label class="cmx-toggle" style="display:flex;width:100%;margin-bottom:8px;padding:10px 12px">
              <input type="checkbox" data-am-id="${escHtml(d.id)}" ${selected.has(d.id) ? 'checked' : ''}>
              <span style="flex:1">${escHtml(d.name)}</span>
            </label>`).join('')
            : `<div class="cmx-empty"><p>${LANG() === 'vi' ? 'Chưa có sơ đồ nào.' : 'No maps available.'}</p></div>`}
        </div>
        <div class="cmx-ft">
          <button type="button" class="cmx-btn" data-am-close>${LANG() === 'vi' ? 'Hủy' : 'Cancel'}</button>
          <span class="cmx-spacer"></span>
          <button type="button" class="cmx-btn ok" data-am-save>✓ ${LANG() === 'vi' ? 'Lưu thay đổi' : 'Save'}</button>
        </div>
      </div>`;
    ov.classList.add('open');
    ov.onchange = (e) => {
      if (e.target.dataset.amId) {
        if (e.target.checked) selected.add(e.target.dataset.amId);
        else selected.delete(e.target.dataset.amId);
      }
    };
    ov.onclick = (e) => {
      if (e.target === ov || e.target.closest('[data-am-close]')) { ov.classList.remove('open'); return; }
      if (e.target.closest('[data-am-save]')) {
        const now = Date.now();
        p.docIds = [...selected];
        p.updatedAt = now;
        // Ensure each doc belongs cleanly to one project
        projects.forEach((other) => {
          if (other.id !== p.id && Array.isArray(other.docIds)) {
            const next = other.docIds.filter((id) => !selected.has(id));
            if (next.length !== other.docIds.length) {
              other.docIds = next;
              other.updatedAt = now;
            }
          }
        });
        saveProjects();
        ov.classList.remove('open');
        renderHomeProjects();
        xToast(LANG() === 'vi' ? `Đã cập nhật ${p.docIds.length} sơ đồ trong Project!` : 'Updated project maps!');
      }
    };
  }

  function decorateDocCardsWithProject() {
    const hL = document.getElementById('hL');
    if (!hL) return;
    hL.querySelectorAll('.dc[data-open]').forEach((card) => {
      const docId = card.dataset.open;
      const oldBadge = card.querySelector('.cmx-proj-badge-on-doc');
      if (oldBadge) oldBadge.remove();
      const oldBtn = card.querySelector('[data-assign-proj]');
      if (oldBtn) oldBtn.remove();

      const p = getProjectOfDoc(docId);
      if (p) {
        const b = document.createElement('div');
        b.className = 'cmx-proj-badge-on-doc';
        b.style.background = p.color + '22';
        b.style.color = p.color;
        b.textContent = `${p.icon || '📁'} ${p.name}`;
        card.appendChild(b);
      }
      const span = card.querySelector('span');
      if (span) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.dataset.assignProj = docId;
        btn.title = LANG() === 'vi' ? 'Gán vào Project' : 'Assign to Project';
        btn.textContent = '📁';
        btn.onclick = (e) => {
          e.stopPropagation();
          e.preventDefault();
          openQuickAssignProject(docId);
        };
        span.insertBefore(btn, span.firstChild);
      }
    });
  }

  function openQuickAssignProject(docId) {
    const curProj = getProjectOfDoc(docId);
    const ov = createOverlay('cmx-proj-ov');
    ov.innerHTML = `
      <div class="cmx-dialog sm">
        <div class="cmx-hd">
          <h3>📁 ${LANG() === 'vi' ? 'Đưa sơ đồ vào Project' : 'Move map to Project'}</h3>
          <button type="button" class="cmx-btn ghost icon" data-qa-close>✕</button>
        </div>
        <div class="cmx-bd">
          <button type="button" class="cmx-btn ${!curProj ? 'pri' : ''}" data-qa-pick="" style="width:100%;justify-content:flex-start;margin-bottom:8px">
            — ${LANG() === 'vi' ? 'Không thuộc Project nào' : 'No project'}
          </button>
          ${projects.map((p) => `
            <button type="button" class="cmx-btn ${curProj && curProj.id === p.id ? 'pri' : ''}" data-qa-pick="${escHtml(p.id)}" style="width:100%;justify-content:flex-start;margin-bottom:8px">
              <span>${escHtml(p.icon || '📁')}</span>
              <span>${escHtml(p.name)}</span>
              <span class="cmx-spacer"></span>
              <span class="cmx-badge">${(p.docIds || []).length}</span>
            </button>`).join('')}
          <button type="button" class="cmx-btn" data-qa-new style="width:100%;border-style:dashed;margin-top:6px">＋ ${LANG() === 'vi' ? 'Tạo Project mới' : 'New Project'}</button>
        </div>
      </div>`;
    ov.classList.add('open');
    ov.onclick = (e) => {
      if (e.target === ov || e.target.closest('[data-qa-close]')) { ov.classList.remove('open'); return; }
      if (e.target.closest('[data-qa-new]')) { ov.classList.remove('open'); return openProjectModal(null); }
      const pk = e.target.closest('[data-qa-pick]');
      if (pk) {
        const pid = pk.dataset.qaPick;
        const now = Date.now();
        projects.forEach((p) => {
          const next = (p.docIds || []).filter((id) => id !== docId);
          if (next.length !== (p.docIds || []).length) {
            p.docIds = next;
            p.updatedAt = now;
          }
        });
        if (pid) {
          const target = projects.find((p) => p.id === pid);
          if (target) {
            target.docIds = target.docIds || [];
            target.docIds.push(docId);
            target.updatedAt = now;
            xToast(LANG() === 'vi' ? `Đã thêm vào "${target.name}"` : `Moved to "${target.name}"`);
          }
        } else {
          xToast(LANG() === 'vi' ? 'Đã gỡ khỏi Project' : 'Removed from project');
        }
        saveProjects();
        ov.classList.remove('open');
        decorateDocCardsWithProject();
        renderHomeProjects();
      }
    };
  }

  function renderHomeProjects() {
    ensureHomeProjectUI();
    const nav = document.getElementById('cmx-home-nav');
    const pv = document.getElementById('cmx-proj-view');
    const hL = document.getElementById('hL');
    const h2 = document.querySelector('#home .w h2');
    const cnt = document.getElementById('cmx-proj-count');
    if (cnt) cnt.textContent = projects.length;
    if (!nav || !pv || !hL) return;

    nav.querySelectorAll('[data-hn]').forEach((b) => b.classList.toggle('on', b.dataset.hn === projState.tab));
    const inProjTab = projState.tab === 'projects';
    hL.style.display = inProjTab ? 'none' : '';
    if (h2) h2.style.display = inProjTab ? 'none' : '';
    pv.classList.toggle('open', inProjTab);

    if (!inProjTab) {
      decorateDocCardsWithProject();
      return;
    }

    const allDocs = (typeof IDX !== 'undefined' && Array.isArray(IDX)) ? IDX : [];
    const docMap = new Map(allDocs.map((d) => [d.id, d]));

    if (projState.activeProjId) {
      const p = projects.find((x) => x.id === projState.activeProjId);
      if (!p) { projState.activeProjId = null; return renderHomeProjects(); }
      const docs = (p.docIds || []).map((id) => docMap.get(id)).filter(Boolean);
      pv.innerHTML = `
        <div class="cmx-proj-detail-hd" style="border-left:5px solid ${escHtml(p.color)}">
          <div>
            <button type="button" class="cmx-btn sm ghost" data-pj-back style="margin-bottom:6px;padding-left:0">← ${LANG() === 'vi' ? 'Quay lại Projects' : 'Back to Projects'}</button>
            <h2 style="margin:0;font-size:22px;display:flex;align-items:center;gap:8px">${escHtml(p.icon || '📁')} ${escHtml(p.name)}</h2>
            ${p.desc ? `<p style="margin:4px 0 0;color:var(--mute);font-size:13.5px">${escHtml(p.desc)}</p>` : ''}
            <div style="margin-top:6px;font-size:12.5px;color:var(--mute)">${docs.length} ${LANG() === 'vi' ? 'sơ đồ trong project' : 'maps in project'}</div>
          </div>
          <div class="cmx-row">
            <button type="button" class="cmx-btn sm" data-pj-fc ${docs.length ? '' : 'disabled'}>🗂 Flashcard</button>
            <button type="button" class="cmx-btn sm" data-pj-quiz ${docs.length ? '' : 'disabled'}>🤖 ${LANG() === 'vi' ? 'Câu hỏi AI' : 'AI Quiz'}</button>
            <button type="button" class="cmx-btn sm" data-pj-add-docs>＋ ${LANG() === 'vi' ? 'Thêm sơ đồ có sẵn' : 'Add existing'}</button>
            <button type="button" class="cmx-btn sm pri" data-pj-new-map>＋ ${LANG() === 'vi' ? 'Tạo sơ đồ mới' : 'New map'}</button>
            <button type="button" class="cmx-btn sm icon" data-pj-edit="${escHtml(p.id)}" title="Sửa">✎</button>
          </div>
        </div>
        ${docs.length ? `<div class="hg">${docs.map((d) => {
          const thumb = (typeof docThumb === 'function') ? docThumb(d) : '';
          return `
            <div class="dc" data-open="${escHtml(d.id)}">
              ${thumb ? `<img class="th" alt="" src="${thumb}">` : ''}
              <b>${escHtml(d.name)}</b>
              <span><button type="button" data-pj-rm-doc="${escHtml(d.id)}">${LANG() === 'vi' ? 'Gỡ khỏi Project' : 'Remove'}</button></span>
            </div>`;
        }).join('')}</div>`
          : `<div class="cmx-empty"><div class="ico">🗺️</div><p>${LANG() === 'vi' ? 'Chưa có sơ đồ nào trong Project này.' : 'No maps in this project yet.'}</p>
             <div class="cmx-row" style="justify-content:center">
               <button type="button" class="cmx-btn pri" data-pj-new-map>＋ ${LANG() === 'vi' ? 'Tạo sơ đồ mới' : 'New map'}</button>
               <button type="button" class="cmx-btn" data-pj-add-docs>＋ ${LANG() === 'vi' ? 'Thêm sơ đồ có sẵn' : 'Add existing'}</button>
             </div></div>`}
      `;
    } else {
      pv.innerHTML = projects.length
        ? `<div class="cmx-proj-grid">${projects.map((p) => {
            const docs = (p.docIds || []).map((id) => docMap.get(id)).filter(Boolean);
            const thumbs = docs.slice(0, 4).map((d) => {
              const th = (typeof docThumb === 'function') ? docThumb(d) : '';
              return th ? `<img src="${th}" alt="">` : '';
            }).filter(Boolean);
            return `
              <div class="cmx-proj-card" data-pj-open="${escHtml(p.id)}">
                <div class="cmx-proj-stripe" style="background:${escHtml(p.color)}"></div>
                <div class="cmx-proj-thumbs">
                  ${thumbs.length ? thumbs.join('') : `<div class="ph">${LANG() === 'vi' ? 'Trống' : 'Empty'}</div>`}
                </div>
                <div style="display:flex;align-items:center;gap:8px">
                  <span style="font-size:20px">${escHtml(p.icon || '📁')}</span>
                  <div style="min-width:0;flex:1">
                    <b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(p.name)}</b>
                    <small style="color:var(--mute)">${docs.length} ${LANG() === 'vi' ? 'sơ đồ' : 'maps'}</small>
                  </div>
                </div>
                ${p.desc ? `<div style="font-size:12.5px;color:var(--mute);overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(p.desc)}</div>` : ''}
                <div class="cmx-row" style="margin-top:auto">
                  <button type="button" class="cmx-btn sm pri" data-pj-open="${escHtml(p.id)}">${LANG() === 'vi' ? 'Mở Project' : 'Open'}</button>
                  <span class="cmx-spacer"></span>
                  <button type="button" class="cmx-btn sm icon" data-pj-edit="${escHtml(p.id)}" title="Sửa">✎</button>
                  <button type="button" class="cmx-btn sm danger icon" data-pj-del="${escHtml(p.id)}" title="Xóa">🗑</button>
                </div>
              </div>`;
          }).join('')}
          <button type="button" class="dc nw" data-pj-new style="min-height:190px">＋ ${LANG() === 'vi' ? 'Tạo Project mới' : 'New Project'}</button>
          </div>`
        : `<div class="cmx-empty"><div class="ico">📁</div><p>${LANG() === 'vi' ? 'Gộp nhiều sơ đồ liên quan chung một chỗ để dễ quản lý và ôn tập!' : 'Group related mind maps together into a Project.'}</p><button type="button" class="cmx-btn pri" data-pj-new>＋ ${LANG() === 'vi' ? 'Tạo Project đầu tiên' : 'Create first Project'}</button></div>`;
    }
  }

  // =========================================================================
  // FEATURE 5: IMPORTANCE MARKS (Customizable color, text & icon directly on SVG nodes)
  // =========================================================================
  const IMP_KEY = 'cmx-imp-levels-v1';
  const DEFAULT_IMP_LEVELS = [
    { id: 'exam', icon: '🔥', color: '#ef4444', dashed: false, label: 'Bắt buộc thi', labelEn: 'Must Know (Exam)', labelZh: '必考重点' },
    { id: 'confuse', icon: '⚠️', color: '#f59e0b', dashed: true, label: 'Hay nhầm', labelEn: 'Tricky / Confusing', labelZh: '易混易错' },
    { id: 'review', icon: '📌', color: '#8b5cf6', dashed: false, label: 'Cần ôn lại', labelEn: 'Needs Review', labelZh: '待复习' },
    { id: 'mastered', icon: '✅', color: '#10b981', dashed: false, label: 'Đã thuộc', labelEn: 'Mastered', labelZh: '已掌握' },
  ];
  const IMP_ICON_PRESETS = ['🔥', '⚠️', '📌', '✅', '⭐', '❗', '💡', '🎯', '🧠', '💎', '🚀', '❤️', '🔔', '❓', '🏆', '📝'];
  const IMP_COLOR_PRESETS = ['#ef4444', '#f97316', '#f59e0b', '#eab308', '#10b981', '#06b6d4', '#3b82f6', '#8b5cf6', '#ec4899', '#64748b'];

  let impLevels = DEFAULT_IMP_LEVELS.map((l) => ({ ...l }));
  let impMap = {};
  let activeImpFilter = null; // null or imp id

  function rebuildImpMap() {
    impMap = Object.fromEntries(impLevels.map((l) => [l.id, l]));
  }
  function impLabel(lv) {
    if (!lv) return '';
    if (lv.custom) return lv.label || '';
    const lg = LANG();
    if (lg === 'en') return lv.labelEn || lv.label || '';
    if (lg === 'zh') return lv.labelZh || lv.label || '';
    return lv.label || '';
  }
  function loadImpLevels() {
    const saved = xGet(IMP_KEY, null);
    if (Array.isArray(saved) && saved.length) {
      impLevels = saved.map((l) => ({
        id: String(l.id || makeId('imp')),
        icon: String(l.icon != null ? l.icon : '📌').slice(0, 6),
        color: /^#[0-9a-f]{6}$/i.test(l.color) ? l.color : '#3b82f6',
        dashed: Boolean(l.dashed),
        label: String(l.label || '').trim() || 'Nhãn',
        labelEn: l.labelEn || l.label || '',
        labelZh: l.labelZh || l.label || '',
        custom: l.custom !== undefined ? Boolean(l.custom) : true,
      }));
    } else {
      impLevels = DEFAULT_IMP_LEVELS.map((l) => ({ ...l }));
    }
    rebuildImpMap();
  }
  function saveImpLevels() {
    xSet(IMP_KEY, impLevels);
    rebuildImpMap();
  }
  rebuildImpMap();

  function measurePillWidth(txt) {
    try {
      const c = measurePillWidth._c || (measurePillWidth._c = document.createElement('canvas'));
      const ctx = c.getContext('2d');
      if (ctx) {
        ctx.font = "700 10.5px 'Be Vietnam Pro','Segoe UI',system-ui,sans-serif";
        return Math.max(46, Math.ceil(ctx.measureText(txt).width) + 18);
      }
    } catch (_e) {}
    return Math.max(54, txt.length * 7.2 + 16);
  }

  function setNodeImportance(levelId) {
    if (typeof S === 'undefined' || !S || !S.root || typeof find !== 'function' || typeof sel === 'undefined') return;
    const node = find(S.root, sel);
    if (!node) return;
    if (typeof snap === 'function') snap();
    node.imp = levelId || undefined;
    if (typeof render === 'function') render();
    if (typeof save === 'function') save();
    decorateSvgImportance();
    const lv = impMap[levelId];
    xToast(lv ? `${lv.icon ? lv.icon + ' ' : ''}${impLabel(lv)}` : (LANG() === 'vi' ? 'Đã bỏ đánh dấu' : 'Cleared mark'));
  }

  function decorateSvgImportance() {
    const g = document.getElementById('g');
    if (!g || typeof S === 'undefined' || !S || !S.root) return;
    g.querySelectorAll('.cmx-imp-overlay').forEach((el) => el.remove());

    const counts = {};
    impLevels.forEach((l) => { counts[l.id] = 0; });
    const nodesById = new Map();
    (function walk(n) {
      if (!n) return;
      nodesById.set(n.id, n);
      if (n.imp && impMap[n.imp]) counts[n.imp] = (counts[n.imp] || 0) + 1;
      if (Array.isArray(n.c) && !n.x) n.c.forEach(walk);
    })(S.root);

    const NS = 'http://www.w3.org/2000/svg';
    g.querySelectorAll('g.nd[data-id]').forEach((ng) => {
      const id = ng.getAttribute('data-id');
      const n = nodesById.get(id);
      if (!n) return;
      const lv = n.imp ? impMap[n.imp] : null;
      if (activeImpFilter && n.imp !== activeImpFilter) {
        ng.style.opacity = '0.2';
      } else if (activeImpFilter) {
        ng.style.opacity = '1';
      } else {
        ng.style.removeProperty('opacity');
      }
      if (!lv) return;

      const wrap = document.createElementNS(NS, 'g');
      wrap.setAttribute('class', 'cmx-imp-overlay');
      wrap.setAttribute('pointer-events', 'none');

      const rect = document.createElementNS(NS, 'rect');
      rect.setAttribute('x', (n.px - 4).toFixed(1));
      rect.setAttribute('y', (n.py - 4).toFixed(1));
      rect.setAttribute('width', (n.w + 8).toFixed(1));
      rect.setAttribute('height', (n.h + 8).toFixed(1));
      rect.setAttribute('rx', '12');
      rect.setAttribute('fill', lv.color);
      rect.setAttribute('fill-opacity', '0.11');
      rect.setAttribute('stroke', lv.color);
      rect.setAttribute('stroke-width', '2.8');
      if (lv.dashed) rect.setAttribute('stroke-dasharray', '6 4');
      wrap.appendChild(rect);

      const labelTxt = `${lv.icon ? lv.icon + ' ' : ''}${impLabel(lv)}`.trim();
      if (labelTxt) {
        const pillW = measurePillWidth(labelTxt);
        const pillX = n.px + n.w - pillW + 4;
        const pillY = n.py - 20;

        const pill = document.createElementNS(NS, 'rect');
        pill.setAttribute('x', pillX.toFixed(1));
        pill.setAttribute('y', pillY.toFixed(1));
        pill.setAttribute('width', pillW.toFixed(1));
        pill.setAttribute('height', '18');
        pill.setAttribute('rx', '9');
        pill.setAttribute('fill', lv.color);
        wrap.appendChild(pill);

        const lum = (() => {
          const hex = lv.color.replace('#', '');
          const r = parseInt(hex.slice(0, 2), 16), gr = parseInt(hex.slice(2, 4), 16), b = parseInt(hex.slice(4, 6), 16);
          return (0.299 * r + 0.587 * gr + 0.114 * b) / 255;
        })();

        const txt = document.createElementNS(NS, 'text');
        txt.setAttribute('x', (pillX + pillW / 2).toFixed(1));
        txt.setAttribute('y', (pillY + 9.5).toFixed(1));
        txt.setAttribute('dy', '.34em');
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('font-size', '10.5');
        txt.setAttribute('font-weight', '700');
        txt.setAttribute('fill', lum > 0.68 ? '#1e293b' : '#ffffff');
        txt.setAttribute('font-family', "'Be Vietnam Pro','Segoe UI',system-ui,sans-serif");
        txt.textContent = labelTxt;
        wrap.appendChild(txt);
      }

      ng.appendChild(wrap);
    });

    updateImpFilterBar(counts);
  }

  let impPosBound = false;
  function positionImpBar() {
    const bar = document.getElementById('cmx-imp-bar');
    if (!bar || !bar.classList.contains('show')) return;
    const tabsEl = document.getElementById('tabs');
    const tabsStyle = tabsEl ? window.getComputedStyle(tabsEl) : null;
    const tabsRect = (tabsEl && tabsStyle && tabsStyle.display !== 'none' && tabsStyle.visibility !== 'hidden')
      ? tabsEl.getBoundingClientRect()
      : null;

    bar.style.left = '';
    bar.style.right = '';
    bar.style.maxWidth = '';

    if (!tabsRect || tabsRect.width < 10) {
      bar.style.bottom = 'calc(12px + env(safe-area-inset-bottom, 0px))';
      return;
    }

    // Center marks pill 24px above map page tabs
    const aboveTab = Math.round(window.innerHeight - tabsRect.top + 24);
    bar.style.bottom = aboveTab + 'px';
  }

  function updateImpFilterBar(counts) {
    let bar = document.getElementById('cmx-imp-bar');
    if (!bar) {
      bar = document.createElement('div');
      bar.id = 'cmx-imp-bar';
      document.body.appendChild(bar);
      bar.addEventListener('click', (e) => {
        const ch = e.target.closest('[data-imp-flt]');
        if (!ch) return;
        const val = ch.dataset.impFlt || null;
        activeImpFilter = (activeImpFilter === val) ? null : val;
        decorateSvgImportance();
      });
    }
    if (!impPosBound) {
      impPosBound = true;
      window.addEventListener('resize', () => requestAnimationFrame(positionImpBar));
      const tabsEl = document.getElementById('tabs');
      if (tabsEl && typeof MutationObserver !== 'undefined') {
        new MutationObserver(() => requestAnimationFrame(positionImpBar))
          .observe(tabsEl, { childList: true, subtree: true, characterData: true, attributes: true });
      }
    }
    const total = Object.values(counts || {}).reduce((a, b) => a + (b || 0), 0);
    const homeOpen = document.getElementById('home')?.style.display === 'block';
    if (total === 0 || homeOpen) {
      bar.classList.remove('show', 'beside-tabs');
      return;
    }
    bar.classList.add('show');
    bar.innerHTML = `
      <button type="button" class="cmx-imp-chip ${!activeImpFilter ? 'on' : ''}" data-imp-flt="">${LANG() === 'vi' ? 'Tất cả' : 'All'} (${total})</button>
      ${impLevels.filter((l) => (counts[l.id] || 0) > 0).map((l) => `
        <button type="button" class="cmx-imp-chip ${activeImpFilter === l.id ? 'on' : ''}" style="--imp-c:${l.color}" data-imp-flt="${escHtml(l.id)}">
          <span>${escHtml(l.icon)}</span><span>${escHtml(impLabel(l))}</span><b>${counts[l.id]}</b>
        </button>`).join('')}
    `;
    positionImpBar();
    requestAnimationFrame(positionImpBar);
  }

  function openImpManagerModal(applyAfterId) {
    const ov = createOverlay('cmx-imp-ov');
    const lg = LANG();
    let draft = impLevels.map((l) => ({ ...l }));

    const renderMgr = () => {
      ov.innerHTML = `
        <div class="cmx-dialog md">
          <div class="cmx-hd">
            <div>
              <h3>🎨 ${lg === 'vi' ? 'Tùy chỉnh nhãn đánh dấu' : lg === 'zh' ? '自定义标记' : 'Customize Marks'}</h3>
              <div class="cmx-hd-sub">${lg === 'vi' ? 'Chọn màu sắc, nội dung chữ và icon cho từng nhãn đánh dấu (hoặc thêm nhãn mới).' : 'Choose color, label text and icon for each mark.'}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-im-close>✕</button>
          </div>
          <div class="cmx-bd">
            <div style="display:flex;flex-direction:column;gap:10px" id="cmx-im-list">
              ${draft.map((l, idx) => `
                <div class="cmx-imp-edit-card" data-im-row="${idx}">
                  <div class="cmx-row" style="flex-wrap:nowrap;align-items:center;margin-bottom:8px">
                    <input type="text" class="cmx-inp" data-im-ico="${idx}" value="${escHtml(l.icon)}" style="width:56px;text-align:center;font-size:18px;padding:6px" title="Icon / Emoji">
                    <input type="text" class="cmx-inp" data-im-lbl="${idx}" value="${escHtml(l.custom ? l.label : impLabel(l))}" placeholder="${lg === 'vi' ? 'Nội dung nhãn…' : 'Label text…'}" style="flex:1">
                    <input type="color" data-im-col="${idx}" value="${escHtml(l.color)}" style="width:38px;height:34px;border:0;background:none;cursor:pointer;padding:0" title="Màu">
                    <label class="cmx-toggle" style="padding:5px 8px;font-size:11.5px;white-space:nowrap">
                      <input type="checkbox" data-im-dash="${idx}" ${l.dashed ? 'checked' : ''}>
                      <span>${lg === 'vi' ? 'Nét đứt' : 'Dashed'}</span>
                    </label>
                    <button type="button" class="cmx-btn danger sm icon" data-im-rm="${idx}" ${draft.length <= 1 ? 'disabled' : ''} title="Xóa">🗑</button>
                  </div>
                  <div class="cmx-row" style="gap:5px;align-items:center">
                    <span class="cmx-badge" style="background:${escHtml(l.color)};color:${(() => {
                      const h = l.color.replace('#', '');
                      const lum = (0.299 * parseInt(h.slice(0,2),16) + 0.587 * parseInt(h.slice(2,4),16) + 0.114 * parseInt(h.slice(4,6),16)) / 255;
                      return lum > 0.68 ? '#1e293b' : '#fff';
                    })()};border:0;margin-right:4px" data-im-prev="${idx}">${escHtml(l.icon ? l.icon + ' ' : '')}${escHtml(l.custom ? l.label : impLabel(l))}</span>
                    ${IMP_COLOR_PRESETS.slice(0, 8).map((c) => `<button type="button" class="cmx-im-swatch" data-im-sw="${idx}" data-c="${c}" style="background:${c}"></button>`).join('')}
                  </div>
                  <div class="cmx-row" style="gap:4px;margin-top:6px">
                    ${IMP_ICON_PRESETS.slice(0, 12).map((ic) => `<button type="button" class="cmx-btn ghost sm icon" data-im-ip="${idx}" data-ic="${ic}" style="padding:2px 5px;min-width:26px;font-size:14px">${ic}</button>`).join('')}
                  </div>
                </div>`).join('')}
            </div>
            <button type="button" class="cmx-btn" data-im-add style="width:100%;border-style:dashed;margin-top:12px;padding:10px">＋ ${lg === 'vi' ? 'Thêm nhãn đánh dấu mới' : 'Add new mark'}</button>
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn sm" data-im-reset>↺ ${lg === 'vi' ? 'Mặc định' : 'Reset'}</button>
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn" data-im-close>${lg === 'vi' ? 'Hủy' : 'Cancel'}</button>
            <button type="button" class="cmx-btn ok" data-im-save>✓ ${lg === 'vi' ? 'Lưu & Áp dụng' : 'Save & Apply'}</button>
          </div>
        </div>`;
    };
    renderMgr();
    ov.classList.add('open');

    const refreshPreview = (idx) => {
      const l = draft[idx];
      const prev = ov.querySelector(`[data-im-prev="${idx}"]`);
      if (!prev || !l) return;
      const h = l.color.replace('#', '');
      const lum = (0.299 * parseInt(h.slice(0, 2), 16) + 0.587 * parseInt(h.slice(2, 4), 16) + 0.114 * parseInt(h.slice(4, 6), 16)) / 255;
      prev.style.background = l.color;
      prev.style.color = lum > 0.68 ? '#1e293b' : '#fff';
      prev.textContent = `${l.icon ? l.icon + ' ' : ''}${l.custom ? l.label : impLabel(l)}`;
    };

    ov.oninput = (e) => {
      const t = e.target;
      if (t.dataset.imIco != null) {
        const i = +t.dataset.imIco;
        draft[i].icon = t.value.slice(0, 6);
        refreshPreview(i);
      } else if (t.dataset.imLbl != null) {
        const i = +t.dataset.imLbl;
        draft[i].label = t.value;
        draft[i].custom = true;
        refreshPreview(i);
      } else if (t.dataset.imCol != null) {
        const i = +t.dataset.imCol;
        draft[i].color = t.value;
        refreshPreview(i);
      }
    };
    ov.onchange = (e) => {
      const t = e.target;
      if (t.dataset.imDash != null) {
        draft[+t.dataset.imDash].dashed = t.checked;
      }
    };
    ov.onclick = (e) => {
      const t = e.target;
      if (t === ov || t.closest('[data-im-close]')) { ov.classList.remove('open'); return; }
      const sw = t.closest('[data-im-sw]');
      if (sw) {
        const i = +sw.dataset.imSw;
        draft[i].color = sw.dataset.c;
        const ci = ov.querySelector(`[data-im-col="${i}"]`);
        if (ci) ci.value = sw.dataset.c;
        refreshPreview(i);
        return;
      }
      const ip = t.closest('[data-im-ip]');
      if (ip) {
        const i = +ip.dataset.imIp;
        draft[i].icon = ip.dataset.ic;
        const ii = ov.querySelector(`[data-im-ico="${i}"]`);
        if (ii) ii.value = ip.dataset.ic;
        refreshPreview(i);
        return;
      }
      const rm = t.closest('[data-im-rm]');
      if (rm) {
        if (draft.length > 1) {
          draft.splice(+rm.dataset.imRm, 1);
          renderMgr();
        }
        return;
      }
      if (t.closest('[data-im-add]')) {
        draft.push({
          id: makeId('imp'),
          icon: '⭐',
          color: IMP_COLOR_PRESETS[draft.length % IMP_COLOR_PRESETS.length],
          dashed: false,
          label: lg === 'vi' ? 'Nhãn mới' : 'New mark',
          custom: true,
        });
        renderMgr();
        const inputs = ov.querySelectorAll('[data-im-lbl]');
        if (inputs.length) {
          const last = inputs[inputs.length - 1];
          last.focus();
          last.select();
          last.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
      if (t.closest('[data-im-reset]')) {
        draft = DEFAULT_IMP_LEVELS.map((l) => ({ ...l }));
        renderMgr();
        return;
      }
      if (t.closest('[data-im-save]')) {
        impLevels = draft.map((l) => ({
          ...l,
          label: String(l.label || '').trim() || 'Nhãn',
          custom: l.custom !== undefined ? l.custom : true,
        }));
        saveImpLevels();
        if (activeImpFilter && !impMap[activeImpFilter]) activeImpFilter = null;
        if (applyAfterId) setNodeImportance(impLevels[impLevels.length - 1].id);
        decorateSvgImportance();
        ov.classList.remove('open');
        xToast(lg === 'vi' ? 'Đã lưu các nhãn đánh dấu!' : 'Marks saved!');
      }
    };
  }

  function toggleImpPopover(anchorBtn) {
    let pop = document.getElementById('cmx-imp-pop');
    if (!pop) {
      pop = document.createElement('div');
      pop.id = 'cmx-imp-pop';
      document.body.appendChild(pop);
      pop.addEventListener('click', (e) => {
        const b = e.target.closest('[data-imp-set]');
        if (b) {
          setNodeImportance(b.dataset.impSet);
          pop.classList.remove('open');
          return;
        }
        if (e.target.closest('[data-imp-manage]')) {
          pop.classList.remove('open');
          openImpManagerModal(false);
        }
      });
      document.addEventListener('click', (e) => {
        if (pop.classList.contains('open') && !pop.contains(e.target) && !e.target.closest('#cmx-btn-imp')) {
          pop.classList.remove('open');
        }
      });
    }
    if (pop.classList.contains('open')) {
      pop.classList.remove('open');
      return;
    }
    const curNode = (typeof S !== 'undefined' && S && S.root && typeof find === 'function') ? find(S.root, sel) : null;
    const curImp = curNode ? (curNode.imp || '') : '';
    pop.innerHTML = `
      <div style="font-size:12px;font-weight:700;color:var(--mute);padding:2px 4px">${LANG() === 'vi' ? 'Đánh dấu ô đang chọn' : 'Mark selected node'}</div>
      ${impLevels.map((l, idx) => `
        <button type="button" class="cmx-imp-item ${curImp === l.id ? 'on' : ''}" style="--imp-c:${l.color}" data-imp-set="${escHtml(l.id)}">
          <span style="font-size:16px">${escHtml(l.icon)}</span>
          <span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(impLabel(l))}</span>
          <small>${idx < 9 ? 'Alt+' + (idx + 1) : ''}</small>
        </button>`).join('')}
      ${curImp ? `<button type="button" class="cmx-imp-item" data-imp-set=""><span style="font-size:14px">✕</span><span>${LANG() === 'vi' ? 'Bỏ đánh dấu' : 'Clear mark'}</span><small>Alt+0</small></button>` : ''}
      <div style="border-top:1px solid var(--line);margin-top:4px;padding-top:6px">
        <button type="button" class="cmx-btn sm" data-imp-manage style="width:100%">🎨 ${LANG() === 'vi' ? 'Tùy chỉnh màu, chữ & icon…' : 'Customize marks…'}</button>
      </div>
    `;
    const r = anchorBtn.getBoundingClientRect();
    pop.style.top = (r.bottom + 8) + 'px';
    pop.style.left = Math.min(window.innerWidth - 260, Math.max(10, r.left)) + 'px';
    pop.classList.add('open');
  }

  // Alt+1..9 / Alt+0 quick shortcuts for importance marking
  document.addEventListener('keydown', (e) => {
    if (!e.altKey || e.ctrlKey || e.metaKey) return;
    if (/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    const idx = ['1', '2', '3', '4', '5', '6', '7', '8', '9'].indexOf(e.key);
    if (idx >= 0 && impLevels[idx]) {
      e.preventDefault();
      setNodeImportance(impLevels[idx].id);
    } else if (e.key === '0') {
      e.preventDefault();
      setNodeImportance('');
    }
  });

  // =========================================================================
  // BOOTSTRAP & MOUNT TOOLBAR BUTTONS + HOOKS
  // =========================================================================
  function mountToolbarButtons() {
    const bar = document.getElementById('bar');
    if (!bar || document.getElementById('cmx-btn-fc')) return;
    const anchor = document.getElementById('bP'); // Insert neatly before "Kiểu dáng"
    const sep = document.createElement('span');
    sep.className = 'sep';

    const icHtml = (name, fallback) => (typeof window.__CM_IC === 'function' ? window.__CM_IC(name) : fallback);
    const mkBtn = (id, iconHtml, label, title, onClick) => {
      const b = document.createElement('button');
      b.type = 'button';
      b.id = id;
      b.className = 'cmx-tbtn';
      b.title = title;
      const lbl = document.createElement('span');
      lbl.textContent = label;
      b.innerHTML = iconHtml;
      b.appendChild(lbl);
      b.addEventListener('click', (e) => { e.stopPropagation(); onClick(b); });
      return b;
    };

    const btnImp = mkBtn('cmx-btn-imp', icHtml('star', '★ '), LANG() === 'vi' ? 'Đánh dấu' : LANG() === 'zh' ? '标记' : 'Mark', 'Đánh dấu mức độ quan trọng (Alt+1..4)', (b) => toggleImpPopover(b));
    const btnFc = mkBtn('cmx-btn-fc', icHtml('layers', '🗂 '), 'Flashcard', 'Tạo & học Flashcard (Click / Space để lật)', () => C.openFlashcards());
    const btnQz = mkBtn('cmx-btn-quiz', icHtml('help-circle', '❓ '), LANG() === 'vi' ? 'Câu hỏi' : LANG() === 'zh' ? '题库' : 'Quiz', 'Bộ câu hỏi (Tự tạo / AI không cần API key)', () => C.openQuizHub());
    const aiWebSvg = '<svg class="cm-ic" viewBox="0 0 24 24" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>';
    const btnAiWeb = mkBtn('cmx-btn-aiweb', aiWebSvg, 'AI', LANG() === 'vi' ? 'Gửi sơ đồ sang ChatGPT, Claude, Gemini… hoặc nhập dàn ý từ AI' : LANG() === 'zh' ? '将导图发送到 AI 网站或从 AI 导入大纲' : 'Send mind map to AI sites or import an outline', () => openAiWebModal());

    const group = [sep, btnImp, btnFc, btnQz, btnAiWeb];
    if (anchor && anchor.parentNode === bar) {
      group.forEach((el) => bar.insertBefore(el, anchor));
    } else {
      group.forEach((el) => bar.appendChild(el));
    }
  }

  // =========================================================================
  // AI WEBSITE CONNECTOR (ChatGPT, Claude, Gemini, Perplexity, Grok, DeepSeek, Copilot, NotebookLM)
  // =========================================================================
  const AI_SITES = [
    { id: 'chatgpt', name: 'ChatGPT', url: 'https://chatgpt.com/', prefill: (q) => `https://chatgpt.com/?q=${encodeURIComponent(q)}`, hint: { vi: 'Điền sẵn nội dung', en: 'Prefills prompt', zh: '自动填入内容' } },
    { id: 'claude', name: 'Claude', url: 'https://claude.ai/new', prefill: (q) => `https://claude.ai/new?q=${encodeURIComponent(q)}`, hint: { vi: 'Điền sẵn nội dung', en: 'Prefills prompt', zh: '自动填入内容' } },
    { id: 'perplexity', name: 'Perplexity', url: 'https://www.perplexity.ai/', prefill: (q) => `https://www.perplexity.ai/search?q=${encodeURIComponent(q)}`, hint: { vi: 'Điền sẵn + tìm nguồn', en: 'Prefills + web search', zh: '自动填入并联网搜索' } },
    { id: 'grok', name: 'Grok', url: 'https://grok.com/', prefill: (q) => `https://grok.com/?q=${encodeURIComponent(q)}`, hint: { vi: 'Điền sẵn nội dung', en: 'Prefills prompt', zh: '自动填入内容' } },
    { id: 'gemini', name: 'Gemini', url: 'https://gemini.google.com/app', prefill: null, hint: { vi: 'Tự sao chép rồi dán', en: 'Copies prompt to paste', zh: '自动复制后粘贴' } },
    { id: 'deepseek', name: 'DeepSeek', url: 'https://chat.deepseek.com/', prefill: null, hint: { vi: 'Tự sao chép rồi dán', en: 'Copies prompt to paste', zh: '自动复制后粘贴' } },
    { id: 'copilot', name: 'Copilot', url: 'https://copilot.microsoft.com/', prefill: null, hint: { vi: 'Tự sao chép rồi dán', en: 'Copies prompt to paste', zh: '自动复制后粘贴' } },
    { id: 'notebooklm', name: 'NotebookLM', url: 'https://notebooklm.google.com/', prefill: null, hint: { vi: 'Tự sao chép rồi dán', en: 'Copies prompt to paste', zh: '自动复制后粘贴' } },
  ];

  function aiT() {
    const lg = LANG();
    if (lg === 'en') {
      return {
        title: 'AI',
        sub: 'Send your mind map to external AI sites without API keys, or paste their outline back.',
        tabSend: 'Choose AI',
        tabImport: 'Import outline',
        pickHint: 'Click any AI site below to open it in a new tab with your prompt ready.',
        scopeAll: 'Entire map',
        scopeSel: 'Selected branch only',
        copy: 'Copy prompt',
        copied: 'Prompt copied. Ready to paste.',
        openedPrefill: (n) => `Opened ${n} (prompt copied as backup).`,
        openedCopy: (n) => `Prompt copied! Paste into ${n}.`,
        presets: [
          ['summary', 'Summarize', 'Summarize this mind map clearly with key takeaways and structure:\n\n'],
          ['expand', 'Expand ideas', 'Suggest deeper sub-branches, missing angles, and concrete examples to expand this mind map:\n\n'],
          ['chain', 'Chain reaction', 'Turn this mind map into a clear cause-and-effect chain reaction simulation (Step 1 → Step 2 → outcome) and note what happens if a key step is removed:\n\n'],
          ['game', 'Study game', 'Create memorable mnemonics, matching pairs, and a quick quiz game to help memorize this mind map easily:\n\n'],
          ['quiz', 'Quiz questions', 'Create 8 review questions (multiple choice and short answer) with answers based on this mind map:\n\n'],
          ['explain', 'Explain simply', 'Explain the concepts in this mind map simply for a beginner, with everyday examples:\n\n'],
          ['outline', 'Return as map', 'Expand and reorganize this content into a clean indented Markdown outline using "- " bullets (2 spaces per level). Return ONLY the outline so I can paste it straight back into my mind map:\n\n'],
          ['custom', 'Custom', ''],
        ],
        importLbl: 'Paste Markdown / indented bullets from ChatGPT, Claude, Gemini, etc.:',
        importPh: '- Main idea\n  - Branch 1\n    - Detail A\n  - Branch 2',
        importCount: (n) => n ? `Detected ${n} nodes` : 'Paste an outline to preview node count',
        addChild: 'Add under selected cell',
        newMap: 'Create new mind map',
        importEmpty: 'No valid lines found. Use bullet or indented lines.',
        importAdded: (n) => `Added ${n} nodes from AI.`,
        importCreated: 'Created a new mind map from AI.',
        openOlBtn: 'AI',
      };
    }
    if (lg === 'zh') {
      return {
        title: 'AI',
        sub: '无需 API 密钥，将导图发送到外部 AI 网站，或将 AI 回复导回导图。',
        tabSend: '选择 AI',
        tabImport: '导入大纲',
        pickHint: '点击下方任意 AI 网站在新标签页中打开（提示词已自动复制）。',
        scopeAll: '整张导图',
        scopeSel: '仅当前分支',
        copy: '复制提示词',
        copied: '已复制提示词，可直接粘贴。',
        openedPrefill: (n) => `已打开 ${n}（提示词已备份复制）。`,
        openedCopy: (n) => `已复制提示词！请在 ${n} 中粘贴。`,
        presets: [
          ['summary', '总结', '请清晰总结以下思维导图的核心要点和结构：\n\n'],
          ['expand', '拓展想法', '请基于以下导图，补充更深入的子分支、遗漏角度和具体例子：\n\n'],
          ['chain', '连锁反应', '请将以下导图整理为因果连锁反应模拟（步骤 1 → 步骤 2 → 结果），并说明如果缺少关键步骤会发生什么：\n\n'],
          ['game', '记忆游戏', '请为以下导图设计口诀记忆法、配对题和快问快答小游戏，帮助轻松记住：\n\n'],
          ['quiz', '生成题目', '请根据以下导图生成 8 道复习题（含选择和简答）及参考答案：\n\n'],
          ['explain', '通俗解释', '请用通俗易懂的方式向初学者解释以下导图，并附上生活例子：\n\n'],
          ['outline', '返回导图大纲', '请将以下内容优化整理为缩进式 Markdown 列表（使用 "- "，每级缩进 2 个空格）。只返回大纲内容，方便我直接导回导图：\n\n'],
          ['custom', '自定义', ''],
        ],
        importLbl: '粘贴来自 ChatGPT、Claude、Gemini 等的 Markdown / 缩进列表：',
        importPh: '- 核心主题\n  - 分支 1\n    - 细节 A\n  - 分支 2',
        importCount: (n) => n ? `已识别 ${n} 个节点` : '粘贴大纲以预览节点数量',
        addChild: '添加到当前节点下',
        newMap: '新建思维导图',
        importEmpty: '未检测到有效行，请使用列表或缩进格式。',
        importAdded: (n) => `已从 AI 导入 ${n} 个节点。`,
        importCreated: '已从 AI 大纲创建新导图。',
        openOlBtn: 'AI',
      };
    }
    return {
      title: 'AI',
      sub: 'Gửi sơ đồ sang các trang AI không cần API key, hoặc dán dàn ý AI trả về lại sơ đồ.',
      tabSend: 'Chọn AI',
      tabImport: 'Nhập sơ đồ',
      pickHint: 'Bấm vào một trang AI bên dưới để mở trong tab mới (nội dung đã sao chép sẵn).',
      scopeAll: 'Toàn bộ sơ đồ',
      scopeSel: 'Chỉ nhánh đang chọn',
      copy: 'Sao chép',
      copied: 'Đã sao chép nội dung để dán vào AI.',
      openedPrefill: (n) => `Đã mở ${n} (đã sao chép dự phòng).`,
      openedCopy: (n) => `Đã sao chép! Hãy dán vào ${n}.`,
      presets: [
        ['summary', 'Tóm tắt', 'Hãy tóm tắt rõ ràng sơ đồ tư duy sau thành các ý chính dễ nhớ:\n\n'],
        ['expand', 'Mở rộng ý', 'Hãy đề xuất thêm các nhánh con chuyên sâu, góc nhìn còn thiếu và ví dụ thực tế cho sơ đồ sau:\n\n'],
        ['chain', 'Phản ứng dây chuyền', 'Hãy chuyển sơ đồ sau thành mô phỏng phản ứng dây chuyền (nguyên nhân → hệ quả từng bước) và phân tích chuyện gì xảy ra nếu đứt một mắt xích quan trọng:\n\n'],
        ['game', 'Game học thuộc', 'Hãy tạo mẹo nhớ, cặp ghép từ và câu hỏi game nhanh từ sơ đồ sau để ai cũng dễ học và dễ thuộc:\n\n'],
        ['quiz', 'Câu hỏi ôn tập', 'Hãy tạo 8 câu hỏi ôn tập (trắc nghiệm và tự luận ngắn) kèm đáp án từ sơ đồ tư duy sau:\n\n'],
        ['explain', 'Giải thích dễ hiểu', 'Hãy giải thích các ý trong sơ đồ tư duy sau thật dễ hiểu cho người mới bắt đầu, kèm ví dụ đời sống:\n\n'],
        ['outline', 'Trả về sơ đồ', 'Hãy mở rộng và sắp xếp lại nội dung sau thành dàn ý Markdown thụt lề bằng dấu "- " (mỗi cấp cách 2 khoảng trắng). Chỉ trả về phần dàn ý để tôi dán thẳng lại vào sơ đồ:\n\n'],
        ['custom', 'Tự nhập', ''],
      ],
      importLbl: 'Dán dàn ý Markdown / gạch đầu dòng từ ChatGPT, Claude, Gemini…:',
      importPh: '- Ý chính\n  - Nhánh 1\n    - Chi tiết A\n  - Nhánh 2',
      importCount: (n) => n ? `Nhận diện ${n} ô` : 'Dán dàn ý để xem trước số ô',
      addChild: 'Thêm vào ô đang chọn',
      newMap: 'Tạo sơ đồ mới',
      importEmpty: 'Chưa thấy dòng hợp lệ. Hãy dùng gạch đầu dòng hoặc thụt lề.',
      importAdded: (n) => `Đã thêm ${n} ô từ AI.`,
      importCreated: 'Đã tạo sơ đồ mới từ kết quả AI.',
      openOlBtn: 'AI',
    };
  }

  function ensureAiWebStyles() {
    if (document.getElementById('cmw-styles')) return;
    const st = document.createElement('style');
    st.id = 'cmw-styles';
    st.textContent = `
      .cmw-dialog{width:min(1040px,96vw);max-width:96vw}
      .cmw-tabs{display:flex;gap:4px;padding:3px;background:var(--soft);border:1px solid var(--line);border-radius:10px;margin-bottom:12px}
      .cmw-tabs button{flex:1;border:0;background:transparent;color:var(--mute);padding:8px 10px;border-radius:8px;font-size:13px;font-weight:600;cursor:pointer;transition:background .14s ease,color .14s ease}
      .cmw-tabs button.on{background:var(--panel-solid,#fff);color:var(--ink);box-shadow:0 2px 6px rgba(15,23,42,.1)}
      .cmw-row{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px}
      .cmw-presets{display:flex;flex-wrap:wrap;gap:6px;margin-bottom:10px}
      .cmw-presets button{border:1px solid var(--line);background:var(--soft);color:var(--ink);padding:5px 10px;border-radius:8px;font-size:12px;font-weight:600;cursor:pointer;transition:border-color .14s ease,background .14s ease,color .14s ease}
      .cmw-presets button:hover{border-color:var(--acc)}
      .cmw-presets button.on{background:var(--acc);border-color:var(--acc);color:#fff}
      .cmw-ta{width:100%;min-height:150px;max-height:240px;resize:vertical;padding:10px 12px;border-radius:10px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font:12.5px/1.55 var(--ui-font,system-ui,sans-serif);margin-bottom:10px;box-sizing:border-box}
      .cmw-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:6px}
      @media (max-width:720px){.cmw-grid{grid-template-columns:repeat(2,minmax(0,1fr))}}
      .cmw-site{display:flex;flex-direction:column;gap:2px;padding:11px 13px;border-radius:11px;border:1px solid var(--line);background:var(--soft);color:var(--ink);text-decoration:none;transition:border-color .14s ease,background .14s ease,transform .12s ease}
      .cmw-site:hover{border-color:var(--acc);background:var(--panel-solid,#fff);transform:translateY(-1px)}
      .cmw-site b{font-size:13.5px;font-weight:700;color:var(--ink)}
      .cmw-site small{font-size:11.5px;color:var(--mute);line-height:1.3}
      .cmw-meta{font-size:12px;color:var(--mute);margin:4px 0 10px}
      .cmw-acts{display:flex;gap:8px;flex-wrap:wrap;justify-content:flex-end;margin-top:8px;padding-top:10px;border-top:1px solid var(--line)}
    `;
    document.head.appendChild(st);
  }

  function serializeSubtreeMarkdown(node, depth = 0) {
    if (!node || typeof node !== 'object') return '';
    const pad = '  '.repeat(depth);
    const title = String(node.t || '').replace(/\s+/g, ' ').trim();
    const extra = [];
    if (node.note && String(node.note).trim()) extra.push(String(node.note).replace(/\s+/g, ' ').trim());
    if (node.url && String(node.url).trim()) extra.push(String(node.url).trim());
    let line = `${pad}- ${title}${extra.length ? ' (' + extra.join(' | ') + ')' : ''}`;
    const kids = Array.isArray(node.c) ? node.c : [];
    for (const k of kids) {
      const sub = serializeSubtreeMarkdown(k, depth + 1);
      if (sub) line += '\n' + sub;
    }
    return line;
  }

  function parseAiOutline(raw) {
    const lines = String(raw || '').replace(/\r\n?/g, '\n').split('\n');
    const items = [];
    for (const orig of lines) {
      if (/^\s*```/.test(orig)) continue;
      let line = orig.replace(/\t/g, '  ');
      const trimmed = line.trim();
      if (!trimmed) continue;
      const leadSpaces = (line.match(/^ */) || [''])[0].length;
      let depth = Math.floor(leadSpaces / 2);
      const heading = trimmed.match(/^(#{1,6})\s+(.*)$/);
      let text = trimmed;
      if (heading) {
        depth = heading[1].length - 1;
        text = heading[2];
      } else {
        text = text.replace(/^([-*+•]|\d+[.)])\s+/, '');
        text = text.replace(/^\[[ xX✓]\]\s+/, '');
      }
      text = text.replace(/^\*\*(.+)\*\*$/, '$1').trim();
      if (!text) continue;
      items.push({ depth, text: text.slice(0, 240) });
    }
    if (!items.length) return { count: 0, roots: [] };

    const minDepth = Math.min(...items.map((x) => x.depth));
    const roots = [];
    const stack = [];
    let count = 0;

    for (const it of items) {
      const d = Math.max(0, it.depth - minDepth);
      const node = { t: it.text, c: [] };
      count++;
      while (stack.length > 0 && stack[stack.length - 1].depth >= d) stack.pop();
      if (stack.length === 0) roots.push(node);
      else stack[stack.length - 1].node.c.push(node);
      stack.push({ depth: d, node });
    }
    return { count, roots };
  }

  function toClockMindNodes(list) {
    return list.map((it) => {
      const node = typeof N === 'function' ? N(it.t) : { id: makeId('n'), t: it.t, c: [] };
      node.c = Array.isArray(it.c) ? toClockMindNodes(it.c) : [];
      return node;
    });
  }

  function copyPromptText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(text).then(() => true).catch(() => fallbackCopy(text));
    }
    return Promise.resolve(fallbackCopy(text));
  }
  function fallbackCopy(text) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function openAiWebModal() {
    ensureAiWebStyles();
    const oldDock = document.getElementById('cmx-ai-dock');
    if (oldDock) oldDock.remove();
    const T = aiT();
    let tab = 'send';
    let scope = 'all';
    let presetId = 'summary';
    let customEdited = false;

    const getSourceNode = () => {
      if (typeof S === 'undefined' || !S || !S.root) return null;
      if (scope === 'sel' && typeof sel !== 'undefined' && typeof find === 'function') {
        return find(S.root, sel) || S.root;
      }
      return S.root;
    };
    const buildPrompt = () => {
      const p = T.presets.find((x) => x[0] === presetId) || T.presets[0];
      const srcNode = getSourceNode();
      const md = srcNode ? serializeSubtreeMarkdown(srcNode, 0) : '';
      return p[2] + md;
    };

    let promptText = buildPrompt();
    let importRaw = '';

    const ov = createOverlay('cmx-aiweb-ov');

    const updateLinks = () => {
      const len = promptText.length;
      ov.querySelectorAll('[data-cmw-site]').forEach((a) => {
        const site = AI_SITES.find((s) => s.id === a.dataset.cmwSite);
        if (!site) return;
        const canPrefill = Boolean(site.prefill && len > 0 && len <= 1600);
        a.href = canPrefill ? site.prefill(promptText) : site.url;
        a.dataset.prefilled = canPrefill ? '1' : '0';
      });
    };

    const render = () => {
      const hasMap = typeof S !== 'undefined' && S && S.root;
      const parsed = parseAiOutline(importRaw);
      const hasSel = hasMap && typeof sel !== 'undefined' && typeof find === 'function' && Boolean(find(S.root, sel));

      ov.innerHTML = `
        <div class="cmx-dialog cmw-dialog">
          <div class="cmx-hd">
            <div>
              <h3>${escHtml(T.title)}</h3>
              <div class="cmx-hd-sub">${escHtml(T.sub)}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-cmw-close>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmw-tabs">
              <button type="button" class="${tab === 'send' ? 'on' : ''}" data-cmw-tab="send">${escHtml(T.tabSend)}</button>
              <button type="button" class="${tab === 'import' ? 'on' : ''}" data-cmw-tab="import">${escHtml(T.tabImport)}</button>
            </div>
            ${tab === 'send' ? `
              <div class="cmw-row">
                <select id="cmw-scope" style="padding:6px 9px;border-radius:8px;border:1px solid var(--line);background:var(--soft);color:var(--ink);font-size:12.5px">
                  <option value="all" ${scope === 'all' ? 'selected' : ''}>${escHtml(T.scopeAll)}</option>
                  <option value="sel" ${scope === 'sel' ? 'selected' : ''} ${hasSel ? '' : 'disabled'}>${escHtml(T.scopeSel)}</option>
                </select>
                <button type="button" class="cmx-btn sm" id="cmw-copy-btn">${escHtml(T.copy)}</button>
              </div>
              <div class="cmw-presets">
                ${T.presets.map(([id, lbl]) => `<button type="button" class="${presetId === id ? 'on' : ''}" data-cmw-pre="${id}">${escHtml(lbl)}</button>`).join('')}
              </div>
              <textarea class="cmw-ta" id="cmw-prompt-ta">${escHtml(promptText)}</textarea>
              <div class="cmw-meta">${escHtml(T.pickHint)}</div>
              <div class="cmw-grid">
                ${AI_SITES.map((s) => `
                  <a class="cmw-site" href="${escHtml(s.url)}" target="_blank" rel="noopener noreferrer" data-cmw-site="${s.id}">
                    <b>${escHtml(s.name)}</b>
                    <small>${escHtml(s.hint[LANG()] || s.hint.en)}</small>
                  </a>
                `).join('')}
              </div>
            ` : `
              <div class="cmw-meta">${escHtml(T.importLbl)}</div>
              <textarea class="cmw-ta" id="cmw-import-ta" style="min-height:240px" placeholder="${escHtml(T.importPh)}">${escHtml(importRaw)}</textarea>
              <div class="cmw-meta" id="cmw-import-count">${escHtml(T.importCount(parsed.count))}</div>
              <div class="cmw-acts">
                <button type="button" class="cmx-btn" id="cmw-imp-child" ${hasSel ? '' : 'disabled'}>${escHtml(T.addChild)}</button>
                <button type="button" class="cmx-btn pri" id="cmw-imp-new">${escHtml(T.newMap)}</button>
              </div>
            `}
          </div>
        </div>
      `;

      if (tab === 'send') updateLinks();

      const ta = ov.querySelector('#cmw-prompt-ta');
      if (ta) {
        ta.oninput = () => {
          promptText = ta.value;
          customEdited = true;
          updateLinks();
        };
      }
      const sc = ov.querySelector('#cmw-scope');
      if (sc) {
        sc.onchange = () => {
          scope = sc.value;
          if (!customEdited || presetId !== 'custom') {
            promptText = buildPrompt();
            if (ta) ta.value = promptText;
          }
          updateLinks();
        };
      }
      const ita = ov.querySelector('#cmw-import-ta');
      if (ita) {
        ita.oninput = () => {
          importRaw = ita.value;
          const cntEl = ov.querySelector('#cmw-import-count');
          if (cntEl) cntEl.textContent = T.importCount(parseAiOutline(importRaw).count);
        };
      }
    };

    ov.onclick = (e) => {
      const t = e.target;
      if (t === ov || t.closest('[data-cmw-close]')) { ov.classList.remove('open'); return; }
      const tb = t.closest('[data-cmw-tab]');
      if (tb) { tab = tb.dataset.cmwTab; render(); return; }
      const pr = t.closest('[data-cmw-pre]');
      if (pr) {
        presetId = pr.dataset.cmwPre;
        customEdited = presetId === 'custom';
        promptText = buildPrompt();
        render();
        return;
      }
      if (t.closest('#cmw-copy-btn')) {
        copyPromptText(promptText).then(() => xToast(T.copied));
        return;
      }
      const siteLink = t.closest('[data-cmw-site]');
      if (siteLink) {
        const site = AI_SITES.find((s) => s.id === siteLink.dataset.cmwSite);
        copyPromptText(promptText);
        if (site) {
          xToast(siteLink.dataset.prefilled === '1' ? T.openedPrefill(site.name) : T.openedCopy(site.name));
        }
        return;
      }
      if (t.closest('#cmw-imp-child')) {
        const parsed = parseAiOutline(importRaw);
        if (!parsed.count) return xToast(T.importEmpty);
        if (typeof S === 'undefined' || !S || !S.root || typeof find !== 'function') return;
        const target = find(S.root, sel) || S.root;
        if (typeof snap === 'function') snap();
        target.c = Array.isArray(target.c) ? target.c : [];
        toClockMindNodes(parsed.roots).forEach((n) => target.c.push(n));
        if (typeof save === 'function') save();
        if (typeof render === 'function') render();
        ov.classList.remove('open');
        xToast(T.importAdded(parsed.count));
        return;
      }
      if (t.closest('#cmw-imp-new')) {
        const parsed = parseAiOutline(importRaw);
        if (!parsed.count) return xToast(T.importEmpty);
        if (typeof newDoc !== 'function') return;
        let rootNode;
        if (parsed.roots.length === 1) {
          rootNode = toClockMindNodes(parsed.roots)[0];
        } else {
          const title = LANG() === 'vi' ? 'Ý tưởng từ AI' : LANG() === 'zh' ? 'AI 导入导图' : 'AI Mind Map';
          rootNode = typeof N === 'function' ? N(title) : { id: makeId('n'), t: title, c: [] };
          rootNode.c = toClockMindNodes(parsed.roots);
        }
        newDoc(rootNode);
        ov.classList.remove('open');
        xToast(T.importCreated);
      }
    };

    render();
    ov.classList.add('open');
  }

  function injectOutlineAiButton() {
    const acts = document.querySelector('#ol .olActs');
    if (!acts || document.getElementById('cmw-ol-btn')) return;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn';
    btn.id = 'cmw-ol-btn';
    btn.textContent = aiT().openOlBtn;
    btn.onclick = () => {
      const ol = document.getElementById('ol');
      if (ol) ol.style.display = 'none';
      openAiWebModal();
    };
    const olC = document.getElementById('olC');
    if (olC && olC.parentNode === acts) acts.insertBefore(btn, olC.nextSibling);
    else acts.appendChild(btn);
  }

  C.openAiWeb = openAiWebModal;

  function removeHomeWallpaperButton() {
    const oldBtn = document.getElementById('cmx-home-bg-btn');
    if (oldBtn) oldBtn.remove();
  }

  function hookClockMind() {
    // Chain window.cmSync safely
    const prevSync = window.cmSync;
    window.cmSync = function () {
      if (typeof prevSync === 'function') { try { prevSync.apply(this, arguments); } catch (_e) {} }
      decorateSvgImportance();
      if (uiCfg.enabled && uiCfg.pattern !== 'keep') {
        const cvEl = document.getElementById('cv');
        if (cvEl) {
          const col = 'rgba(128,140,165,0.22)';
          if (uiCfg.pattern === 'none') cvEl.style.backgroundImage = 'none';
          else if (uiCfg.pattern === 'dot') cvEl.style.backgroundImage = `radial-gradient(${col} 1.4px, transparent 1.9px)`;
          else if (uiCfg.pattern === 'grid') cvEl.style.backgroundImage = `linear-gradient(${col} 1px, transparent 1px), linear-gradient(90deg, ${col} 1px, transparent 1px)`;
          else if (uiCfg.pattern === 'line') cvEl.style.backgroundImage = `linear-gradient(${col} 1px, transparent 1px)`;
        }
      }
      if (uiCfg.enabled && uiCfg.bgMode !== 'none') {
        const bgl = document.getElementById('bgl');
        if (bgl) {
          bgl.style.background = uiCfg.bgMode === 'solid'
            ? uiCfg.bgColor1
            : `linear-gradient(${uiCfg.bgAngle}deg, ${uiCfg.bgColor1}, ${uiCfg.bgColor2}, ${uiCfg.bgColor3})`;
        }
      }
    };

    // Observe #home visibility and #hL re-renders to keep Projects view & badges in sync
    const home = document.getElementById('home');
    if (home) {
      const obsHome = new MutationObserver(() => {
        if (home.style.display === 'block') {
          applyMenuBg();
          removeHomeWallpaperButton();
          renderHomeProjects();
          updateImpFilterBar({});
        } else {
          decorateSvgImportance();
        }
      });
      obsHome.observe(home, { attributes: true, attributeFilter: ['style'] });
    }
    const hL = document.getElementById('hL');
    if (hL) {
      const obsHL = new MutationObserver(() => decorateDocCardsWithProject());
      obsHL.observe(hL, { childList: true });
    }

    // Observe #set modal to inject Custom Themes panel & show all festival themes cleanly
    const setEl = document.getElementById('set');
    if (setEl) {
      const obsSet = new MutationObserver(() => {
        if (setEl.style.display && setEl.style.display !== 'none') {
          injectSettingsControls();
          updateFestivalVisibility();
          syncThemeActiveHighlight();
        }
      });
      obsSet.observe(setEl, { attributes: true, attributeFilter: ['style'] });
      setEl.addEventListener('click', (e) => {
        const builtInCard = e.target.closest('.cmThCard[data-s]');
        if (builtInCard) {
          // Wait one tick so ClockMind's own click handler sets CFG.ui & .on class first
          setTimeout(() => {
            applyBuiltInThemeReset();
            updateFestivalVisibility();
          }, 0);
        }
      });
    }

    // Re-sync FX canvas on window resize
    window.addEventListener('resize', resizeFx);
  }

  C.getProjects = function () {
    loadProjects();
    return projects.slice();
  };
  C.setProjects = function (next) {
    projects = Array.isArray(next) ? next : [];
    saveProjects(true);
    ensureHomeProjectUI();
    renderHomeProjects();
  };
  C.reloadProjects = function () {
    loadProjects();
    ensureHomeProjectUI();
    renderHomeProjects();
  };

  function boot() {
    C.initStudyModules();
    loadCustomThemes();
    loadAppearance();
    loadProjects();
    loadImpLevels();
    mountToolbarButtons();
    injectOutlineAiButton();
    ensureHomeProjectUI();
    removeHomeWallpaperButton();
    injectSettingsControls();
    updateFestivalVisibility();
    applyMenuBg();
    hookClockMind();
    renderHomeProjects();
    decorateSvgImportance();

    // Small delayed retry in case ClockMind's IndexedDB finished loading slightly after DOMContentLoaded
    setTimeout(() => {
      loadCustomThemes();
      loadAppearance();
      loadProjects();
      loadImpLevels();
      injectOutlineAiButton();
      removeHomeWallpaperButton();
      injectSettingsControls();
      updateFestivalVisibility();
      applyMenuBg();
      renderHomeProjects();
      decorateSvgImportance();
    }, 350);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
