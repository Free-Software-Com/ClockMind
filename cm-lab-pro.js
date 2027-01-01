/* ClockMind Lab Pro Extensions:
 * - Quiz Maze Challenge (maze)
 * - Time-Travel Slider (timetravel)
 * - Pomodoro Node Focus Spotlight (pomodoro)
 * - Auto-Layout by Urgency Radar (urgency)
 * - Node Decay / Dust Manager (decay)
 * - Voice-to-Branch (voice) — Web Speech API + /api/ai/voice-branches + local parser
 * - Energy Level Filter (energy)
 */
(function () {
  'use strict';

  const C = (window.CMX = window.CMX || {});
  const LANG = () => (window.__LANG || 'vi');
  const META_KEY = 'cml-node-meta-v1';
  const BEST_KEY = 'cml-lab-best-v1';
  const FC_KEY = 'cml-factcheck-v1';
  const DAY_MS = 86400000;

  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function todayIso() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  function addDaysIso(n) {
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() + n);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  function diffDaysFromToday(iso) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(iso || ''))) return null;
    const t = new Date(todayIso() + 'T12:00:00').getTime();
    const d = new Date(iso + 'T12:00:00').getTime();
    return Math.round((d - t) / DAY_MS);
  }

  function mapKey() {
    try {
      return String((typeof S !== 'undefined' && S && (S.id || (S.root && S.root.t))) || 'default');
    } catch (_e) {
      return 'default';
    }
  }

  // ---- Persistent Node Metadata (createdAt, touchedAt, due, energy) ----
  function loadAllMeta() {
    try {
      return JSON.parse(localStorage.getItem(META_KEY) || '{}') || {};
    } catch (_e) {
      return {};
    }
  }
  function saveAllMeta(all) {
    try {
      localStorage.setItem(META_KEY, JSON.stringify(all));
    } catch (_e) {}
  }
  function getMapMeta(mk) {
    const all = loadAllMeta();
    const k = mk || mapKey();
    if (!all[k]) all[k] = {};
    return { all, map: all[k] };
  }
  function syncTreeMeta(tree) {
    const { all, map } = getMapMeta();
    const now = Date.now();
    let dirty = false;
    tree.list.forEach((n, idx) => {
      if (!map[n.id]) {
        // Stagger initial createdAt slightly so Time-Travel immediately feels organic
        map[n.id] = {
          createdAt: now - (tree.list.length - idx) * 60000,
          touchedAt: now,
          due: n.due || '',
          energy: '',
        };
        dirty = true;
      } else if (n.due && map[n.id].due !== n.due) {
        map[n.id].due = n.due;
        dirty = true;
      }
    });
    if (dirty) saveAllMeta(all);
    return map;
  }
  function updateNodeMeta(nodeId, patch) {
    const { all, map } = getMapMeta();
    const now = Date.now();
    if (!map[nodeId]) map[nodeId] = { createdAt: now, touchedAt: now, due: '', energy: '' };
    Object.assign(map[nodeId], patch);
    saveAllMeta(all);
    // Also mirror due date onto live S.root node when present
    if ('due' in patch && typeof find === 'function' && typeof S !== 'undefined' && S && S.root) {
      const live = find(S.root, nodeId);
      if (live) {
        if (patch.due) live.due = patch.due;
        else delete live.due;
        if (typeof save === 'function') save();
      }
    }
  }

  function loadBest() {
    try { return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {}; } catch (_e) { return {}; }
  }
  function saveBest(k, v) {
    const b = loadBest();
    b[k] = v;
    try { localStorage.setItem(BEST_KEY, JSON.stringify(b)); } catch (_e) {}
  }

  // ---- Fact-check history (tracks previously verified-correct nodes) ----
  const normTxt = (s) => String(s || '').toLowerCase().replace(/\s+/g, ' ').trim();
  function loadFcHistory() {
    try { return JSON.parse(localStorage.getItem(FC_KEY) || '{}') || {}; } catch (_e) { return {}; }
  }
  function saveFcHistory(all) {
    try { localStorage.setItem(FC_KEY, JSON.stringify(all)); } catch (_e) {}
  }
  function getMapFcHistory() {
    const all = loadFcHistory();
    const k = mapKey();
    if (!all[k]) all[k] = {};
    return { all, map: all[k] };
  }
  function safeHref(url) {
    try {
      const u = new URL(String(url || ''));
      return (u.protocol === 'https:' || u.protocol === 'http:') ? u.href : '';
    } catch (_e) { return ''; }
  }

  // Gentle synthesized game audio (Web Audio API)
  function playTone(freq, dur = 0.09, type = 'sine', vol = 0.05) {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      const ctx = new AC();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      gain.gain.value = vol;
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.stop(ctx.currentTime + dur);
      setTimeout(() => { try { ctx.close(); } catch (_e) {} }, Math.ceil(dur * 1000) + 60);
    } catch (_e) {}
  }

  // Live canvas state flags
  const LIVE = {
    focusNodeId: null,
    focusEndAt: 0,
    focusPausedLeft: 0,
    focusPaused: false,
    focusTimer: null,
    energyFilter: 'all', // 'all' | 'low' | 'med' | 'high'
    decayOn: false,
    decayDays: 7,
    ttActive: false,
    ttMode: 'growth', // 'growth' | 'deadline'
    ttStep: 0,
    ttTimer: null,
  };

  function collectFullTree(maxNodes = 160) {
    const root = typeof S !== 'undefined' && S && S.root ? S.root : null;
    if (!root) return { list: [], byId: {}, maxDepth: 0 };
    const list = [];
    const byId = {};
    let maxDepth = 0;
    const walk = (node, parent, depth, path) => {
      if (!node || list.length >= maxNodes) return;
      const title = String(node.t || '').replace(/\s+/g, ' ').trim() || '(…)';
      const curPath = path.concat(title);
      const item = {
        id: String(node.id),
        title,
        note: String(node.note || '').replace(/\s+/g, ' ').trim(),
        due: /^\d{4}-\d{2}-\d{2}$/.test(String(node.due || '')) ? String(node.due) : '',
        parentId: parent ? parent.id : null,
        depth,
        childrenIds: [],
        path: curPath,
      };
      list.push(item);
      byId[item.id] = item;
      if (parent) parent.childrenIds.push(item.id);
      if (depth > maxDepth) maxDepth = depth;
      (Array.isArray(node.c) ? node.c : []).forEach((k) => walk(k, item, depth + 1, curPath));
    };
    walk(root, null, 0, []);
    return { list, byId, maxDepth };
  }

  function injectProStyles() {
    if (document.getElementById('cml-pro-styles')) return;
    const st = document.createElement('style');
    st.id = 'cml-pro-styles';
    st.textContent = `
      /* ===== LIVE CANVAS EFFECTS (Pomodoro, Energy, Decay, Time-Travel) ===== */
      #g .cml-dim { opacity: 0.14 !important; filter: grayscale(0.85) blur(1.4px); transition: opacity 220ms ease, filter 220ms ease; }
      #g .cml-focus-hi { filter: drop-shadow(0 0 12px color-mix(in srgb, var(--acc, #2563eb) 55%, transparent)); opacity: 1 !important; }
      #g .cml-dusty { opacity: 0.42 !important; filter: sepia(0.75) contrast(0.88) brightness(0.92); transition: opacity 240ms ease, filter 240ms ease; }
      #g .cml-dusty rect, #g .cml-dusty .nd { stroke-dasharray: 4 3; }
      #g .cml-tt-hide { opacity: 0.06 !important; transform: scale(0.92); transition: opacity 180ms ease, transform 180ms ease; }

      #cml-focus-bar {
        position: fixed;
        top: 66px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99930;
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 8px 14px;
        border-radius: 14px;
        background: var(--panel-solid, #fff);
        color: var(--ink, #0f172a);
        border: 1px solid var(--line, rgba(15,23,42,.16));
        box-shadow: 0 16px 40px rgba(2,6,23,.28);
        font-size: 13px;
        flex-wrap: wrap;
        max-width: 94vw;
      }
      #cml-focus-bar b { font-variant-numeric: tabular-nums; font-size: 16px; color: var(--acc, #2563eb); }
      #cml-focus-node-badge {
        position: fixed;
        z-index: 99925;
        pointer-events: none;
        padding: 3px 9px;
        border-radius: 99px;
        background: var(--acc, #2563eb);
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
        box-shadow: 0 6px 18px color-mix(in srgb, var(--acc, #2563eb) 42%, transparent);
        white-space: nowrap;
      }
      #cml-tt-live {
        position: fixed;
        bottom: 18px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99930;
        width: min(740px, 94vw);
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 10px 14px;
        border-radius: 14px;
        background: var(--panel-solid, #fff);
        color: var(--ink, #0f172a);
        border: 1px solid var(--line, rgba(15,23,42,.16));
        box-shadow: 0 18px 46px rgba(2,6,23,.28);
        font-size: 12.5px;
      }
      #cml-tt-live input[type="range"] { flex: 1; accent-color: var(--acc, #2563eb); }
      #cml-energy-live {
        position: fixed;
        bottom: 18px;
        left: 50%;
        transform: translateX(-50%);
        z-index: 99928;
        display: flex;
        align-items: center;
        gap: 8px;
        padding: 8px 14px;
        border-radius: 12px;
        background: var(--panel-solid, #fff);
        color: var(--ink, #0f172a);
        border: 1px solid var(--line, rgba(15,23,42,.16));
        box-shadow: 0 12px 32px rgba(2,6,23,.22);
        font-size: 12.5px;
      }

      /* ===== MAZE GAME (ZERO-SCROLL AUTO-FIT) ===== */
      .cml-stage.cmp-maze-stage {
        overflow: hidden;
        container-type: size;
        padding: 10px;
        display: flex;
        align-items: center;
        justify-content: center;
      }
      .cmp-maze-grid {
        --mz-w: 11;
        --mz-h: 9;
        --cell-sz: clamp(
          16px,
          min(
            calc((100cqw - 34px - (var(--mz-w) - 1) * 3px) / var(--mz-w)),
            calc((100cqh - 34px - (var(--mz-h) - 1) * 3px) / var(--mz-h))
          ),
          72px
        );
        display: grid;
        grid-template-columns: repeat(var(--mz-w), var(--cell-sz));
        grid-template-rows: repeat(var(--mz-h), var(--cell-sz));
        gap: 3px;
        background: var(--line, #cbd5e1);
        padding: 5px;
        border-radius: 12px;
        max-width: 100%;
        max-height: 100%;
      }
      .cmp-cell {
        width: 100%;
        height: 100%;
        min-width: 0;
        min-height: 0;
        border-radius: clamp(4px, calc(var(--cell-sz) * 0.16), 8px);
        display: grid;
        place-items: center;
        font-size: clamp(11px, calc(var(--cell-sz) * 0.42), 24px);
        font-weight: 700;
        border: 0;
        padding: 0;
        cursor: pointer;
        user-select: none;
        transition: transform 120ms ease, background 150ms ease;
      }
      .cmp-cell.wall { background: color-mix(in srgb, var(--ink, #0f172a) 78%, var(--soft, #e2e8f0)); cursor: default; }
      .cmp-cell.floor { background: var(--panel-solid, #fff); color: var(--ink, #0f172a); }
      .cmp-cell.gate { background: #fef3c7; color: #92400e; }
      .cmp-cell.gate.open { background: #d1fae5; color: #065f46; }
      .cmp-cell.goal { background: #dbeafe; color: #1d4ed8; }
      .cmp-cell.player { background: var(--acc, #2563eb); color: #fff; transform: scale(1.06); }
      .cmp-mz-deck .cml-stats {
        padding: 7px 0;
        gap: 5px 10px;
      }
      .cmp-mz-deck .cml-stat b { font-size: 16px; }
      .cmp-dpad-wrap {
        margin-top: auto;
        padding-top: 6px;
        border-top: 1px solid var(--line, rgba(15,23,42,.1));
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: 6px;
      }
      .cmp-dpad {
        display: grid;
        grid-template-columns: repeat(3, 44px);
        gap: 4px;
        justify-content: center;
      }
      .cmp-dpad button {
        height: 36px;
        border-radius: 9px;
        border: 1px solid var(--line, rgba(15,23,42,.18));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font-size: 15px;
        font-weight: 700;
        cursor: pointer;
      }
      .cmp-dpad button:hover { border-color: var(--acc, #2563eb); color: var(--acc, #2563eb); }
      .cmp-mz-bottom {
        display: flex;
        flex-direction: column;
        gap: 8px;
        flex: 1 0 auto;
      }
      .cmp-radar-stage {
        flex-direction: column;
        gap: 6px;
      }

      /* ===== TIME-TRAVEL BOTTOM BAR ===== */
      .cmp-tt-wrap { flex: 1; display: flex; flex-direction: column; min-height: 0; }
      .cmp-tt-bar {
        display: flex;
        align-items: center;
        gap: 10px;
        padding: 12px 18px;
        border-top: 1px solid var(--line, rgba(15,23,42,.12));
        background: var(--panel-solid, #fff);
        flex-wrap: wrap;
        flex: none;
      }
      .cmp-tt-bar input[type="range"] { flex: 1; min-width: 160px; accent-color: var(--acc, #2563eb); }

      /* ===== DECAY / DUST CARDS ===== */
      .cmp-dust-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
        gap: 12px;
      }
      .cmp-dust-card {
        position: relative;
        overflow: hidden;
        padding: 14px;
        border-radius: 13px;
        border: 1px dashed rgba(120, 96, 68, 0.45);
        background:
          radial-gradient(rgba(120, 96, 68, 0.16) 1px, transparent 1.5px),
          radial-gradient(rgba(120, 96, 68, 0.12) 1.5px, transparent 2px),
          color-mix(in srgb, var(--soft, #f1f5f9) 82%, #d6cbb8);
        background-size: 16px 16px, 28px 28px, 100% 100%;
        background-position: 0 0, 8px 10px, 0 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .cmp-dust-card.fresh {
        border-style: solid;
        border-color: var(--line, rgba(15,23,42,.12));
        background: var(--soft, #f1f5f9);
      }
      .cmp-dust-card b { font-size: 13.5px; color: var(--ink, #0f172a); }
      .cmp-dust-card small { font-size: 12px; color: var(--mute, #64748b); }
      .cmp-crack {
        position: absolute;
        inset: 0;
        pointer-events: none;
        opacity: 0.25;
      }

      /* ===== ENERGY & VOICE LISTS ===== */
      .cmp-list { display: flex; flex-direction: column; }
      .cmp-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 0;
        border-bottom: 1px solid color-mix(in srgb, var(--line, #e2e8f0) 68%, transparent);
        flex-wrap: wrap;
      }
      .cmp-row:last-child { border-bottom: 0; }
      .cmp-mic-btn {
        height: 46px;
        padding: 0 22px;
        border-radius: 12px;
        border: 1px solid var(--acc, #2563eb);
        background: var(--acc, #2563eb);
        color: #fff;
        font-family: inherit;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        transition: transform 140ms ease, filter 140ms ease;
      }
      .cmp-mic-btn.rec {
        background: #dc2626;
        border-color: #dc2626;
        transform: scale(1.02);
      }
      .cmp-preview-row {
        display: grid;
        grid-template-columns: minmax(160px, 1fr) 142px 124px auto;
        gap: 8px;
        align-items: center;
        padding: 8px 0;
        border-bottom: 1px solid color-mix(in srgb, var(--line, #e2e8f0) 65%, transparent);
      }
      @media (max-width: 640px) {
        .cmp-preview-row {
          grid-template-columns: minmax(0, 1fr) minmax(0, 1fr) auto;
        }
        .cmp-preview-row input[type="text"] {
          grid-column: 1 / -1;
        }
      }
      .cmp-ta {
        width: 100%;
        min-height: 110px;
        padding: 12px 14px;
        border-radius: 12px;
        border: 1px solid var(--line, rgba(15,23,42,.16));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font: 13.5px/1.55 inherit;
        resize: vertical;
        box-sizing: border-box;
      }
      /* ===== URGENCY RANKING SPACING ===== */
      .cmp-urg-row {
        display: flex;
        align-items: baseline;
        gap: 10px;
        width: 100%;
        flex-shrink: 0;
        text-align: left;
        background: transparent;
        border: 0;
        border-bottom: 1px solid color-mix(in srgb, var(--line, #e2e8f0) 65%, transparent);
        padding: 7px 4px;
        color: var(--ink, #0f172a);
        cursor: pointer;
        font-family: inherit;
        font-size: 12.5px;
        line-height: 1.4;
      }
      .cmp-urg-row:hover { color: var(--acc, #2563eb); }
      .cmp-urg-row.sel {
        background: color-mix(in srgb, var(--acc, #2563eb) 10%, transparent);
        border-radius: 7px;
      }
      .cmp-urg-badge {
        flex: 0 0 auto;
        min-width: 72px;
        font-size: 11.5px;
        font-weight: 700;
        font-variant-numeric: tabular-nums;
      }
      .cmp-urg-title {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
      }
      .cmp-radar-legend {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        font-size: 11.5px;
        font-weight: 600;
        color: var(--mute, #64748b);
        justify-content: center;
      }
      .cmp-radar-legend i {
        display: inline-block;
        width: 9px;
        height: 9px;
        border-radius: 50%;
        margin-right: 5px;
        vertical-align: middle;
      }

      /* ===== FACT-CHECK (KIỂM CHỨNG) ===== */
      .cmp-fc-sum {
        display: flex;
        flex-wrap: wrap;
        gap: 14px;
        padding: 10px 0;
        border-bottom: 1px solid var(--line, rgba(15,23,42,.1));
        font-size: 12.5px;
        font-weight: 600;
        font-variant-numeric: tabular-nums;
      }
      .cmp-fc-list {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(min(380px, 100%), 1fr));
        gap: 12px;
        width: 100%;
      }
      @media (max-width: 860px) {
        .cmp-fc-list { grid-template-columns: 1fr; }
      }
      .cmp-fc-card {
        padding: 14px 16px;
        border-radius: 13px;
        border: 1px solid var(--line, rgba(15,23,42,.14));
        background: var(--panel-solid, #fff);
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .cmp-fc-card.is-incorrect {
        border-color: color-mix(in srgb, #dc2626 42%, var(--line, #e2e8f0));
        background: color-mix(in srgb, #dc2626 5%, var(--panel-solid, #fff));
      }
      .cmp-fc-card.is-outdated {
        border-color: color-mix(in srgb, #d97706 45%, var(--line, #e2e8f0));
        background: color-mix(in srgb, #d97706 5%, var(--panel-solid, #fff));
      }
      .cmp-fc-card.is-correct {
        border-color: color-mix(in srgb, #059669 40%, var(--line, #e2e8f0));
        background: color-mix(in srgb, #059669 4%, var(--panel-solid, #fff));
      }
      .cmp-fc-card.is-unchanged_correct {
        border-color: color-mix(in srgb, var(--acc, #2563eb) 42%, var(--line, #e2e8f0));
        background: color-mix(in srgb, var(--acc, #2563eb) 5%, var(--panel-solid, #fff));
      }
      .cmp-fc-card.is-unverified {
        border-color: color-mix(in srgb, #64748b 36%, var(--line, #e2e8f0));
        background: color-mix(in srgb, #64748b 4%, var(--panel-solid, #fff));
      }
      .cmp-fc-top {
        display: flex;
        align-items: baseline;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
      }
      .cmp-fc-title {
        font-size: 14px;
        font-weight: 700;
        color: var(--ink, #0f172a);
        overflow-wrap: anywhere;
      }
      .cmp-fc-status {
        font-size: 12px;
        font-weight: 700;
        white-space: nowrap;
      }
      @media (max-width: 520px) {
        .cmp-fc-status { white-space: normal; }
      }
      .cmp-fc-status.st-incorrect { color: #dc2626; }
      .cmp-fc-status.st-outdated { color: #b45309; }
      .cmp-fc-status.st-correct { color: #059669; }
      .cmp-fc-status.st-unchanged_correct { color: var(--acc, #2563eb); }
      .cmp-fc-status.st-unverified { color: var(--mute, #64748b); }
      .cmp-fc-exp {
        margin: 0;
        font-size: 13px;
        line-height: 1.5;
        color: var(--ink, #0f172a);
      }
      .cmp-fc-fix {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding: 9px 12px;
        border-radius: 9px;
        background: var(--soft, #f1f5f9);
        font-size: 13px;
      }
      .cmp-fc-ideas {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding-top: 6px;
        border-top: 1px dashed var(--line, rgba(15,23,42,.14));
      }
      .cmp-fc-idea {
        display: flex;
        align-items: center;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 8px 10px;
        font-size: 13px;
        padding: 4px 0;
        overflow-wrap: anywhere;
      }
      .cmp-fc-sources {
        display: flex;
        flex-wrap: wrap;
        gap: 6px 14px;
        padding-top: 10px;
        border-top: 1px solid var(--line, rgba(15,23,42,.1));
        font-size: 12px;
      }
      .cmp-fc-sources a {
        color: var(--acc, #2563eb);
        text-decoration: none;
        font-weight: 600;
      }
      .cmp-fc-sources a:hover { text-decoration: underline; }
      .cmp-fc-err {
        padding: 12px 14px;
        border-radius: 10px;
        border: 1px solid color-mix(in srgb, #dc2626 42%, var(--line, #e2e8f0));
        background: color-mix(in srgb, #dc2626 7%, var(--panel-solid, #fff));
        color: var(--ink, #0f172a);
        font-size: 13px;
        line-height: 1.45;
      }

      @media (max-width: 820px) {
        .cmp-mz-deck .cml-stats {
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 4px 6px;
          padding: 5px 0;
        }
        .cmp-mz-deck .cml-stat span { font-size: 10px; }
        .cmp-mz-deck .cml-stat b { font-size: 13.5px; }
        .cmp-mz-bottom {
          flex-direction: row;
          align-items: center;
          gap: 10px;
        }
        .cmp-mz-bottom > .cml-hint { flex: 1; font-size: 11px; }
        .cmp-dpad-wrap {
          margin-top: 0;
          padding-top: 0;
          border-top: 0;
          flex-shrink: 0;
        }
        .cmp-dpad {
          grid-template-columns: repeat(3, 38px);
          gap: 3px;
        }
        .cmp-dpad button { height: 32px; font-size: 14px; }
      }
      @media (max-width: 720px) {
        .cmp-preview-row { grid-template-columns: 1fr 1fr; }
        .cmp-fc-idea { flex-direction: column; align-items: flex-start; gap: 6px; }
      }
      @media (prefers-reduced-motion: reduce) {
        #g .cml-dim, #g .cml-dusty, #g .cml-tt-hide, .cmp-cell { transition: none !important; }
      }
    `;
    document.head.appendChild(st);
  }

  // ---- Apply live canvas visual states cleanly via window.cmSync ----
  function applyLiveCanvasEffects() {
    const g = document.getElementById('g');
    if (!g) return;
    const tree = collectFullTree(200);
    const meta = syncTreeMeta(tree);
    const nodes = g.querySelectorAll('[data-id]');

    nodes.forEach((el) => {
      const id = el.getAttribute('data-id');
      el.classList.remove('cml-dim', 'cml-focus-hi', 'cml-dusty', 'cml-tt-hide');
      if (!id) return;

      // 1. Pomodoro Focus spotlight (keep selected node + its subtree crisp)
      if (LIVE.focusNodeId) {
        const focusedIds = new Set();
        const stack = [LIVE.focusNodeId];
        while (stack.length) {
          const cid = stack.pop();
          if (focusedIds.has(cid)) continue;
          focusedIds.add(cid);
          (tree.byId[cid]?.childrenIds || []).forEach((k) => stack.push(k));
        }
        if (focusedIds.has(id)) el.classList.add('cml-focus-hi');
        else el.classList.add('cml-dim');
      }

      // 2. Energy Level Filter
      if (LIVE.energyFilter !== 'all' && !LIVE.focusNodeId) {
        const tag = (meta[id] && meta[id].energy) || 'med';
        const rank = { low: 1, med: 2, high: 3 };
        if (rank[tag] > rank[LIVE.energyFilter]) el.classList.add('cml-dim');
      }

      // 3. Node Decay / Dust
      if (LIVE.decayOn) {
        const touched = (meta[id] && meta[id].touchedAt) || Date.now();
        const ageDays = (Date.now() - touched) / DAY_MS;
        if (ageDays >= LIVE.decayDays) el.classList.add('cml-dusty');
      }

      // 4. Time-Travel Live Hide
      if (LIVE.ttActive) {
        if (LIVE.ttMode === 'growth') {
          const ordered = tree.list.slice().sort((a, b) => (meta[a.id]?.createdAt || 0) - (meta[b.id]?.createdAt || 0));
          const allowed = new Set(ordered.slice(0, Math.max(1, LIVE.ttStep)).map((x) => x.id));
          if (!allowed.has(id)) el.classList.add('cml-tt-hide');
        }
      }
    });
  }

  function positionFocusBadge() {
    const badge = document.getElementById('cml-focus-node-badge');
    if (!badge || !LIVE.focusNodeId) return;
    const nodeEl = document.querySelector(`#g [data-id="${CSS.escape(LIVE.focusNodeId)}"]`);
    if (!nodeEl) { badge.style.display = 'none'; return; }
    const rect = nodeEl.getBoundingClientRect();
    if (rect.width === 0 || rect.bottom < 0 || rect.top > window.innerHeight) {
      badge.style.display = 'none';
      return;
    }
    badge.style.display = 'block';
    badge.style.left = Math.max(12, Math.min(window.innerWidth - 96, rect.left + rect.width / 2 - 34)) + 'px';
    badge.style.top = Math.max(10, rect.top - 28) + 'px';
  }

  function fmtMMSS(sec) {
    const s = Math.max(0, Math.ceil(sec));
    return `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
  }

  function stopPomodoro() {
    if (LIVE.focusTimer) { clearInterval(LIVE.focusTimer); LIVE.focusTimer = null; }
    LIVE.focusNodeId = null;
    LIVE.focusPaused = false;
    document.getElementById('cml-focus-bar')?.remove();
    document.getElementById('cml-focus-node-badge')?.remove();
    applyLiveCanvasEffects();
  }

  function startPomodoroOnCanvas(nodeId, title, minutes) {
    stopPomodoro();
    injectProStyles();
    LIVE.focusNodeId = nodeId;
    LIVE.focusPaused = false;
    LIVE.focusEndAt = Date.now() + minutes * 60000;
    LIVE.focusPausedLeft = minutes * 60;

    const bar = document.createElement('div');
    bar.id = 'cml-focus-bar';
    bar.innerHTML = `
      <span style="font-weight:600;max-width:220px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(title)}</span>
      <b id="cml-fc-clock">${fmtMMSS(minutes * 60)}</b>
      <button type="button" class="cml-btn" id="cml-fc-pause">${LANG() === 'en' ? 'Pause' : LANG() === 'zh' ? '暂停' : 'Tạm dừng'}</button>
      <button type="button" class="cml-btn" id="cml-fc-plus">+5m</button>
      <button type="button" class="cml-btn pri" id="cml-fc-done">${LANG() === 'en' ? 'Done' : LANG() === 'zh' ? '完成' : 'Xong'}</button>
      <button type="button" class="cml-btn ghost" id="cml-fc-stop">✕</button>
    `;
    document.body.appendChild(bar);

    const badge = document.createElement('div');
    badge.id = 'cml-focus-node-badge';
    badge.textContent = fmtMMSS(minutes * 60);
    document.body.appendChild(badge);

    const tick = () => {
      if (!LIVE.focusNodeId) return;
      const leftSec = LIVE.focusPaused
        ? LIVE.focusPausedLeft
        : Math.max(0, (LIVE.focusEndAt - Date.now()) / 1000);
      const txt = fmtMMSS(leftSec);
      const cl = bar.querySelector('#cml-fc-clock');
      if (cl) cl.textContent = txt;
      badge.textContent = txt;
      positionFocusBadge();
      if (leftSec <= 0 && !LIVE.focusPaused) {
        playTone(660, 0.25, 'triangle', 0.08);
        setTimeout(() => playTone(880, 0.35, 'triangle', 0.08), 220);
        updateNodeMeta(nodeId, { touchedAt: Date.now() });
        stopPomodoro();
      }
    };

    bar.onclick = (e) => {
      if (e.target.closest('#cml-fc-stop')) { stopPomodoro(); return; }
      if (e.target.closest('#cml-fc-pause')) {
        if (LIVE.focusPaused) {
          LIVE.focusPaused = false;
          LIVE.focusEndAt = Date.now() + LIVE.focusPausedLeft * 1000;
          e.target.textContent = LANG() === 'en' ? 'Pause' : LANG() === 'zh' ? '暂停' : 'Tạm dừng';
        } else {
          LIVE.focusPausedLeft = Math.max(0, (LIVE.focusEndAt - Date.now()) / 1000);
          LIVE.focusPaused = true;
          e.target.textContent = LANG() === 'en' ? 'Resume' : LANG() === 'zh' ? '继续' : 'Tiếp tục';
        }
        return;
      }
      if (e.target.closest('#cml-fc-plus')) {
        if (LIVE.focusPaused) LIVE.focusPausedLeft += 300;
        else LIVE.focusEndAt += 300000;
        tick();
        return;
      }
      if (e.target.closest('#cml-fc-done')) {
        updateNodeMeta(nodeId, { touchedAt: Date.now() });
        if (typeof find === 'function' && typeof S !== 'undefined' && S && S.root) {
          const live = find(S.root, nodeId);
          if (live && live.chk) { live.done = true; if (typeof save === 'function') save(); if (typeof render === 'function') render(); }
        }
        playTone(784, 0.18, 'triangle', 0.07);
        stopPomodoro();
      }
    };

    LIVE.focusTimer = setInterval(tick, 400);
    applyLiveCanvasEffects();
    tick();
  }

  function showLiveEnergyBar() {
    let el = document.getElementById('cml-energy-live');
    if (LIVE.energyFilter === 'all') { el?.remove(); return; }
    if (!el) {
      el = document.createElement('div');
      el.id = 'cml-energy-live';
      document.body.appendChild(el);
    }
    const labels = {
      low: LANG() === 'en' ? 'Low energy filter active' : LANG() === 'zh' ? '低电量筛选已开启' : 'Đang lọc: Pin yếu (Nhẹ nhàng)',
      med: LANG() === 'en' ? 'Medium energy filter active' : LANG() === 'zh' ? '中等精力筛选已开启' : 'Đang lọc: Pin vừa',
      high: LANG() === 'en' ? 'High energy filter active' : LANG() === 'zh' ? '高专注筛选已开启' : 'Đang lọc: Full pin (Sâu)',
    };
    el.innerHTML = `<span>${esc(labels[LIVE.energyFilter])}</span><button type="button" class="cml-btn" id="cml-en-clear" style="height:28px;padding:0 10px">${LANG() === 'en' ? 'Clear' : LANG() === 'zh' ? '清除' : 'Hiện tất cả'}</button>`;
    el.querySelector('#cml-en-clear').onclick = () => {
      LIVE.energyFilter = 'all';
      showLiveEnergyBar();
      applyLiveCanvasEffects();
    };
  }

  function startLiveTimeTravel() {
    stopLiveTimeTravel();
    const tree = collectFullTree(200);
    if (!tree.list.length) return;
    LIVE.ttActive = true;
    LIVE.ttMode = 'growth';
    LIVE.ttStep = 1;
    const bar = document.createElement('div');
    bar.id = 'cml-tt-live';
    bar.innerHTML = `
      <button type="button" class="cml-btn pri" id="cml-ttl-play" style="height:32px;padding:0 12px">▶</button>
      <input type="range" id="cml-ttl-r" min="1" max="${tree.list.length}" value="1">
      <span class="cml-num" id="cml-ttl-lbl">1 / ${tree.list.length}</span>
      <button type="button" class="cml-btn ghost" id="cml-ttl-x" style="height:32px;padding:0 10px">✕</button>
    `;
    document.body.appendChild(bar);
    const rng = bar.querySelector('#cml-ttl-r');
    const lbl = bar.querySelector('#cml-ttl-lbl');
    const playBtn = bar.querySelector('#cml-ttl-play');
    const sync = () => {
      rng.value = String(LIVE.ttStep);
      lbl.textContent = `${LIVE.ttStep} / ${tree.list.length}`;
      applyLiveCanvasEffects();
    };
    rng.oninput = () => { LIVE.ttStep = Number(rng.value); sync(); };
    playBtn.onclick = () => {
      if (LIVE.ttTimer) { clearInterval(LIVE.ttTimer); LIVE.ttTimer = null; playBtn.textContent = '▶'; return; }
      if (LIVE.ttStep >= tree.list.length) LIVE.ttStep = 1;
      playBtn.textContent = '❚❚';
      LIVE.ttTimer = setInterval(() => {
        if (LIVE.ttStep >= tree.list.length) {
          clearInterval(LIVE.ttTimer);
          LIVE.ttTimer = null;
          playBtn.textContent = '▶';
          return;
        }
        LIVE.ttStep += 1;
        sync();
      }, 360);
    };
    bar.querySelector('#cml-ttl-x').onclick = stopLiveTimeTravel;
    sync();
  }

  function stopLiveTimeTravel() {
    if (LIVE.ttTimer) { clearInterval(LIVE.ttTimer); LIVE.ttTimer = null; }
    LIVE.ttActive = false;
    document.getElementById('cml-tt-live')?.remove();
    applyLiveCanvasEffects();
  }

  // ---- Vietnamese / English local voice parser (transparent non-AI fallback) ----
  function resolveLocalDate(clause) {
    const low = clause.toLowerCase();
    if (/(hôm nay|hom nay|today|今天)/.test(low)) return addDaysIso(0);
    if (/(ngày mai|ngay mai|tomorrow|明天)/.test(low)) return addDaysIso(1);
    if (/(ngày kia|ngay kia|mốt|day after tomorrow|后天)/.test(low)) return addDaysIso(2);
    if (/(tuần sau|tuan sau|next week|下周)/.test(low)) return addDaysIso(7);
    if (/(cuối tháng|cuoi thang|end of month|月底)/.test(low)) {
      const d = new Date();
      const last = new Date(d.getFullYear(), d.getMonth() + 1, 0);
      return `${last.getFullYear()}-${String(last.getMonth() + 1).padStart(2, '0')}-${String(last.getDate()).padStart(2, '0')}`;
    }
    const dmy = low.match(/(\d{1,2})[\/\-](\d{1,2})/);
    if (dmy) {
      const day = Number(dmy[1]);
      const mon = Number(dmy[2]);
      if (day >= 1 && day <= 31 && mon >= 1 && mon <= 12) {
        const d = new Date();
        const year = mon < d.getMonth() + 1 ? d.getFullYear() + 1 : d.getFullYear();
        return `${year}-${String(mon).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      }
    }
    // Weekday mapping (JS: 0=Sun, 1=Mon ... 6=Sat)
    const wdMap = [
      [/(thứ\s*2|thu\s*2|thứ hai|monday|周一)/, 1],
      [/(thứ\s*3|thu\s*3|thứ ba|tuesday|周二)/, 2],
      [/(thứ\s*4|thu\s*4|thứ tư|wednesday|周三)/, 3],
      [/(thứ\s*5|thu\s*5|thứ năm|thursday|周四)/, 4],
      [/(thứ\s*6|thu\s*6|thứ sáu|friday|周五)/, 5],
      [/(thứ\s*7|thu\s*7|thứ bảy|saturday|周六)/, 6],
      [/(chủ nhật|chu nhat|sunday|周日)/, 0],
    ];
    for (const [re, target] of wdMap) {
      if (re.test(low)) {
        const now = new Date().getDay();
        let delta = (target - now + 7) % 7;
        if (delta === 0) delta = 7;
        return addDaysIso(delta);
      }
    }
    return '';
  }

  function guessEnergy(clause) {
    const low = clause.toLowerCase();
    if (/(code|lập trình|báo cáo|nghiên cứu|phân tích|thiết kế|ôn thi|học sâu|viết bài|deep|design|build|exam|study)/.test(low)) return 'high';
    if (/(mua|gọi|nhắn|dọn|sắp xếp|kiểm tra|gửi mail|in|photo|clean|email|call|check|quick)/.test(low)) return 'low';
    return 'med';
  }

  function localParseVoice(transcript) {
    const parts = String(transcript || '')
      .split(/(?:[\n;.!?]+|\b(?:sau đó|tiếp theo|rồi thì|rồi|với lại|ngoài ra|then|also|and then)\b|,\s+)/i)
      .map((s) => s.replace(/^(?:và|cần|phải|nhớ|mình|tôi|ta|hãy|and|need to|remember to)\s+/i, '').trim())
      .filter((s) => s.length >= 2);
    const out = parts.slice(0, 14).map((p) => ({
      text: p.slice(0, 120),
      dueDate: resolveLocalDate(p),
      energy: guessEnergy(p),
      note: '',
    }));
    return out;
  }

  // ---- Solvable Grid Maze Generator (Recursive Backtracking) ----
  function generateMaze(cols, rows) {
    // Ensure odd dimensions
    const W = cols % 2 === 0 ? cols + 1 : cols;
    const H = rows % 2 === 0 ? rows + 1 : rows;
    const grid = Array.from({ length: H }, () => Array(W).fill(1)); // 1 = wall, 0 = floor
    const dirs = [[0, -2], [2, 0], [0, 2], [-2, 0]];
    const carve = (x, y) => {
      grid[y][x] = 0;
      shuffle(dirs).forEach(([dx, dy]) => {
        const nx = x + dx;
        const ny = y + dy;
        if (nx > 0 && nx < W - 1 && ny > 0 && ny < H - 1 && grid[ny][nx] === 1) {
          grid[y + dy / 2][x + dx / 2] = 0;
          carve(nx, ny);
        }
      });
    };
    carve(1, 1);

    // Find BFS shortest path from (1,1) to (W-2,H-2)
    const start = { x: 1, y: 1 };
    const goal = { x: W - 2, y: H - 2 };
    const q = [{ x: start.x, y: start.y, path: [] }];
    const seen = new Set([`1,1`]);
    let solution = [];
    while (q.length) {
      const cur = q.shift();
      if (cur.x === goal.x && cur.y === goal.y) { solution = cur.path; break; }
      for (const [dx, dy] of [[0, -1], [1, 0], [0, 1], [-1, 0]]) {
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        const key = `${nx},${ny}`;
        if (nx >= 0 && nx < W && ny >= 0 && ny < H && grid[ny][nx] === 0 && !seen.has(key)) {
          seen.add(key);
          q.push({ x: nx, y: ny, path: cur.path.concat({ x: nx, y: ny }) });
        }
      }
    }
    return { W, H, grid, start, goal, solution };
  }

  // ---- Build Quiz Questions from live mind map ----
  function buildRiddles(tree) {
    const titles = Array.from(new Set(tree.list.map((n) => n.title)));
    const qs = [];
    const dist = (ans, pool) => shuffle(pool.filter((t) => t !== ans)).slice(0, 3);
    tree.list.forEach((n) => {
      if (n.parentId && tree.byId[n.parentId]) {
        const p = tree.byId[n.parentId];
        const kidTitles = new Set(p.childrenIds.map((id) => tree.byId[id]?.title));
        const d1 = dist(n.title, titles.filter((t) => !kidTitles.has(t) && t !== p.title));
        if (d1.length >= 2) {
          qs.push({
            q: LANG() === 'en' ? `Which is a child of “${p.title}”?` : LANG() === 'zh' ? `哪项属于「${p.title}」的子分支？` : `Mục nào là nhánh con của “${p.title}”?`,
            a: n.title,
            opts: shuffle([n.title, ...d1]),
          });
        }
        const d2 = dist(p.title, titles.filter((t) => t !== n.title));
        if (d2.length >= 2) {
          qs.push({
            q: LANG() === 'en' ? `Which branch contains “${n.title}”?` : LANG() === 'zh' ? `「${n.title}」位于哪个分支下？` : `“${n.title}” nằm trong nhánh nào?`,
            a: p.title,
            opts: shuffle([p.title, ...d2]),
          });
        }
      }
      if (n.note && n.note.length >= 4) {
        const d3 = dist(n.title, titles);
        if (d3.length >= 2) {
          qs.push({
            q: LANG() === 'en' ? `Matches note: “${n.note.slice(0, 68)}”` : LANG() === 'zh' ? `哪项对应备注：「${n.note.slice(0, 50)}」` : `Ô nào khớp ghi chú: “${n.note.slice(0, 68)}”?`,
            a: n.title,
            opts: shuffle([n.title, ...d3]),
          });
        }
      }
    });
    return shuffle(qs);
  }

  // ---- Tab Definitions Exported to cm-lab.js ----
  C.labPro = {
    getTabs() {
      const lg = LANG();
      if (lg === 'en') return {
        factcheck: 'Fact-Check',
        maze: 'Quiz Maze',
        timetravel: 'Time-Travel',
        pomodoro: 'Focus Timer',
        urgency: 'Urgency Map',
        decay: 'Decay & Dust',
        voice: 'Voice → Branch',
        energy: 'Energy Filter',
      };
      if (lg === 'zh') return {
        factcheck: '信息核查',
        maze: '知识迷宫',
        timetravel: '时间轴',
        pomodoro: '番茄专注',
        urgency: '紧急雷达',
        decay: '积灰清理',
        voice: '语音建分支',
        energy: '精力筛选',
      };
      return {
        factcheck: 'Kiểm chứng',
        maze: 'Mê cung đố',
        timetravel: 'Dòng thời gian',
        pomodoro: 'Tập trung',
        urgency: 'Độ gấp',
        decay: 'Héo úa / Bụi',
        voice: 'Giọng nói',
        energy: 'Pin não',
      };
    },

    createSession(tree, ctx) {
      injectProStyles();
      const meta = syncTreeMeta(tree);
      const riddles = buildRiddles(tree);

      // 1. Maze state
      const mz = {
        size: 'med',
        data: null,
        player: { x: 1, y: 1 },
        gates: {}, // 'x,y' -> { riddle, open }
        activeGate: null,
        shields: 3,
        moves: 0,
        score: 0,
        startedAt: 0,
        elapsed: 0,
        state: 'PLAYING', // PLAYING | VICTORY | GAME_OVER
        feedback: '',
      };
      const buildMazeRound = () => {
        const dims = mz.size === 'easy' ? [9, 7] : mz.size === 'hard' ? [13, 9] : [11, 9];
        const m = generateMaze(dims[0], dims[1]);
        mz.data = m;
        mz.player = { x: m.start.x, y: m.start.y };
        mz.gates = {};
        const gateCount = Math.min(mz.size === 'easy' ? 3 : mz.size === 'hard' ? 6 : 4, Math.max(1, riddles.length), Math.max(1, m.solution.length - 2));
        const pool = m.solution.slice(1, m.solution.length - 1);
        for (let i = 0; i < gateCount; i++) {
          const idx = Math.floor(((i + 0.5) / gateCount) * pool.length);
          const cell = pool[Math.min(pool.length - 1, idx)];
          mz.gates[`${cell.x},${cell.y}`] = { riddle: riddles[i % Math.max(1, riddles.length)], open: false };
        }
        mz.activeGate = null;
        mz.shields = 3;
        mz.moves = 0;
        mz.score = 0;
        mz.startedAt = Date.now();
        mz.elapsed = 0;
        mz.state = 'PLAYING';
        mz.feedback = '';
      };
      buildMazeRound();

      // 2. Time-Travel state
      const tt = {
        mode: 'growth', // 'growth' | 'deadline'
        step: tree.list.length,
        playing: false,
        timer: null,
        speed: 380,
      };
      const getOrderedGrowth = () =>
        tree.list.slice().sort((a, b) => (meta[a.id]?.createdAt || 0) - (meta[b.id]?.createdAt || 0));
      const getDeadlineDates = () =>
        Array.from(new Set(tree.list.map((n) => meta[n.id]?.due || n.due).filter(Boolean))).sort();

      // 3. Pomodoro state
      const pm = {
        nodeId: (typeof sel !== 'undefined' && tree.byId[sel]) ? String(sel) : (tree.list[0]?.id || ''),
        minutes: 25,
      };

      // 4. Urgency state
      const ug = {
        selectedId: tree.list[0]?.id || '',
      };

      // 5. Decay state
      const dc = {
        days: LIVE.decayDays || 7,
        confirmClean: false,
      };

      // 6. Voice state
      const vc = {
        transcript: '',
        recording: false,
        recObj: null,
        countdown: 15,
        recTimer: null,
        busy: false,
        status: '',
        source: '',
        preview: [],
      };

      // 7. Energy state
      const en = {
        filter: LIVE.energyFilter || 'all',
      };

      // 8. Fact-check state
      const fc = {
        scope: (typeof sel !== 'undefined' && tree.byId[sel]) ? 'selected' : 'all', // selected | branch | all | custom
        engine: 'auto', // 'auto' (Wikipedia + on-device AI if ready) | 'wiki' | 'gemini'
        customText: '',
        busy: false,
        error: '',
        usedEngine: '',
        checkedAt: '',
        results: [], // [{ id, origText, status, verdict, explanation, suggestedText, freshIdeas, applied, addedIdeas: {} }]
        sources: [],
      };

      async function tryDeviceNanoRefine(items, wikiResults, lang) {
        try {
          const api = window.LanguageModel || (window.ai && window.ai.languageModel);
          if (!api || typeof api.create !== 'function') return null;
          if (typeof api.availability === 'function') {
            const avail = await api.availability();
            if (avail !== 'available' && avail !== 'readily') return null;
          } else if (typeof api.capabilities === 'function') {
            const cap = await api.capabilities();
            if (!cap || cap.available !== 'readily') return null;
          }
          const langName = lang === 'en' ? 'English' : lang === 'zh' ? 'Simplified Chinese' : 'Vietnamese';
          const session = await api.create({
            systemPrompt: `You verify short mind-map notes using ONLY the provided Wikipedia evidence. Respond strictly in JSON in ${langName}.`,
          });
          try {
            const evMap = new Map(wikiResults.map((w) => [w.id, w]));
            const payload = items.map((it) => {
              const ev = evMap.get(it.id) || {};
              return {
                id: it.id,
                text: it.text,
                previouslyVerifiedCorrect: it.previouslyVerifiedCorrect,
                wikiTitle: ev.pageTitle || '',
                wikiEvidence: ev.evidence || '',
                wikiTopics: ev.freshIdeas || [],
              };
            });
            const prompt = [
              `Write explanations, suggestedText, and freshIdeas strictly in ${langName}.`,
              `For each item, return JSON: {"results":[{"id":"","status":"correct|incorrect|outdated|unchanged_correct","verdict":"","explanation":"","suggestedText":"","freshIdeas":[]}]}`,
              `If wrong vs wikiEvidence -> "incorrect" with concise suggestedText.`,
              `If outdated -> "outdated" with updated suggestedText.`,
              `If accurate and previouslyVerifiedCorrect=true -> "unchanged_correct" with 2-3 freshIdeas.`,
              `Else -> "correct" with short confirmation and 1-2 freshIdeas.`,
              `Data: ${JSON.stringify(payload)}`,
            ].join('\n');
            const out = await session.prompt(prompt);
            const txt = String(out || '').trim();
            const fenced = txt.match(/```(?:json)?\s*([\s\S]*?)```/i);
            const jsonStr = fenced ? fenced[1].trim() : txt.slice(txt.indexOf('{'), txt.lastIndexOf('}') + 1);
            const parsed = JSON.parse(jsonStr);
            if (!Array.isArray(parsed.results) || !parsed.results.length) return null;
            return parsed.results;
          } finally {
            if (session && typeof session.destroy === 'function') session.destroy();
          }
        } catch (_e) {
          return null;
        }
      }

      const stopProTimers = () => {
        if (tt.timer) { clearInterval(tt.timer); tt.timer = null; tt.playing = false; }
        if (vc.recObj) { try { vc.recObj.stop(); } catch (_e) {} vc.recObj = null; }
        if (vc.recTimer) { clearInterval(vc.recTimer); vc.recTimer = null; }
        vc.recording = false;
      };

      const movePlayer = (dx, dy) => {
        if (mz.state !== 'PLAYING' || mz.activeGate) return;
        const nx = mz.player.x + dx;
        const ny = mz.player.y + dy;
        if (!mz.data || nx < 0 || ny < 0 || nx >= mz.data.W || ny >= mz.data.H) return;
        if (mz.data.grid[ny][nx] === 1) return;
        const key = `${nx},${ny}`;
        if (mz.gates[key] && !mz.gates[key].open) {
          mz.activeGate = key;
          mz.feedback = '';
          playTone(420, 0.08, 'sine', 0.04);
          ctx.rerender();
          return;
        }
        mz.player = { x: nx, y: ny };
        mz.moves += 1;
        playTone(300, 0.04, 'sine', 0.025);
        if (nx === mz.data.goal.x && ny === mz.data.goal.y) {
          mz.elapsed = Math.max(1, Math.round((Date.now() - mz.startedAt) / 1000));
          mz.state = 'VICTORY';
          const bk = `maze:${mapKey()}:${mz.size}`;
          const prev = loadBest()[bk];
          if (prev == null || mz.elapsed < prev) saveBest(bk, mz.elapsed);
          playTone(523, 0.12, 'triangle', 0.06);
          setTimeout(() => playTone(659, 0.12, 'triangle', 0.06), 110);
          setTimeout(() => playTone(784, 0.25, 'triangle', 0.07), 220);
        }
        ctx.rerender();
      };

      const onMazeKey = (e) => {
        if (ctx.getTab() !== 'maze' || mz.state !== 'PLAYING') return;
        if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
        const map = { ArrowUp: [0, -1], w: [0, -1], W: [0, -1], ArrowDown: [0, 1], s: [0, 1], S: [0, 1], ArrowLeft: [-1, 0], a: [-1, 0], A: [-1, 0], ArrowRight: [1, 0], d: [1, 0], D: [1, 0] };
        const d = map[e.key];
        if (d) { e.preventDefault(); movePlayer(d[0], d[1]); }
      };
      window.addEventListener('keydown', onMazeKey);

      const cleanup = () => {
        stopProTimers();
        window.removeEventListener('keydown', onMazeKey);
      };

      // ---- Renderers ----
      function renderMaze() {
        const lg = LANG();
        const m = mz.data;
        const openGates = Object.values(mz.gates).filter((g) => g.open).length;
        const totalGates = Object.keys(mz.gates).length;
        const best = loadBest()[`maze:${mapKey()}:${mz.size}`];
        const gateObj = mz.activeGate ? mz.gates[mz.activeGate] : null;
        return `
          <div class="cml-split">
            <div class="cml-stage cml-fit cmp-maze-stage">
              <div class="cmp-maze-grid" style="--mz-w:${m.W};--mz-h:${m.H}">
                ${m.grid.map((row, y) => row.map((v, x) => {
                  const key = `${x},${y}`;
                  const isPlayer = mz.player.x === x && mz.player.y === y;
                  const isGoal = m.goal.x === x && m.goal.y === y;
                  const g = mz.gates[key];
                  let cls = 'cmp-cell ' + (v === 1 ? 'wall' : 'floor');
                  let ch = '';
                  if (isPlayer) { cls = 'cmp-cell player'; ch = '●'; }
                  else if (isGoal) { cls = 'cmp-cell goal'; ch = '★'; }
                  else if (g) { cls = 'cmp-cell gate' + (g.open ? ' open' : ''); ch = g.open ? '✓' : '?'; }
                  return `<button type="button" class="${cls}" data-mz-cell="${x},${y}" ${v === 1 ? 'disabled' : ''}>${ch}</button>`;
                }).join('')).join('')}
              </div>
            </div>
            <aside class="cml-deck cmp-mz-deck">
              <div class="cml-row-btns" style="align-items:center;flex-wrap:nowrap">
                <select id="cmp-mz-size" class="cml-input" style="flex:1;min-width:0">
                  <option value="easy" ${mz.size === 'easy' ? 'selected' : ''}>${lg === 'en' ? 'Easy (9×7)' : lg === 'zh' ? '简单 (9×7)' : 'Dễ (9×7)'}</option>
                  <option value="med" ${mz.size === 'med' ? 'selected' : ''}>${lg === 'en' ? 'Normal (11×9)' : lg === 'zh' ? '标准 (11×9)' : 'Vừa (11×9)'}</option>
                  <option value="hard" ${mz.size === 'hard' ? 'selected' : ''}>${lg === 'en' ? 'Hard (13×9)' : lg === 'zh' ? '困难 (13×9)' : 'Khó (13×9)'}</option>
                </select>
                <button type="button" class="cml-btn pri" id="cmp-mz-new">${lg === 'en' ? 'New maze' : lg === 'zh' ? '新迷宫' : 'Mê cung mới'}</button>
              </div>
              <div class="cml-stats">
                <div class="cml-stat"><span>${lg === 'en' ? 'Shields' : lg === 'zh' ? '护盾' : 'Lượt bảo vệ'}</span><b>${'♥'.repeat(mz.shields)}${'·'.repeat(Math.max(0, 3 - mz.shields))}</b></div>
                <div class="cml-stat"><span>${lg === 'en' ? 'Gates' : lg === 'zh' ? '门锁' : 'Cổng đã mở'}</span><b>${openGates} / ${totalGates}</b></div>
                <div class="cml-stat"><span>${lg === 'en' ? 'Score' : lg === 'zh' ? '得分' : 'Điểm'}</span><b>${mz.score}</b></div>
                <div class="cml-stat"><span>${lg === 'en' ? 'Moves' : lg === 'zh' ? '步数' : 'Bước đi'}</span><b>${mz.moves}</b></div>
              </div>
              ${best != null ? `<p class="cml-hint cml-num">${lg === 'en' ? 'Best time' : lg === 'zh' ? '最佳用时' : 'Kỷ lục'}: <b>${best}s</b></p>` : ''}
              ${mz.state === 'VICTORY' ? `
                <div style="padding:10px 12px;border-radius:11px;background:color-mix(in srgb,#059669 12%,var(--panel-solid,#fff));border:1px solid #059669">
                  <b>${lg === 'en' ? 'Escaped the maze!' : lg === 'zh' ? '成功通关迷宫！' : 'Thoát khỏi mê cung!'}</b>
                  <p class="cml-hint cml-num" style="margin-top:4px">${mz.elapsed}s · ${mz.moves} ${lg === 'en' ? 'moves' : lg === 'zh' ? '步' : 'bước'} · ${mz.score} pts</p>
                </div>
              ` : mz.state === 'GAME_OVER' ? `
                <div style="padding:10px 12px;border-radius:11px;background:color-mix(in srgb,#dc2626 12%,var(--panel-solid,#fff));border:1px solid #dc2626">
                  <b>${lg === 'en' ? 'Out of shields' : lg === 'zh' ? '护盾耗尽' : 'Hết lượt bảo vệ'}</b>
                  <p class="cml-hint" style="margin-top:4px">${lg === 'en' ? 'Try again with a fresh maze.' : lg === 'zh' ? '再试一次吧。' : 'Bấm Mê cung mới để chinh phục lại.'}</p>
                </div>
              ` : gateObj ? `
                <div style="display:flex;flex-direction:column;gap:6px;padding:10px 12px;border-radius:11px;border:1px solid var(--acc,#2563eb);background:var(--soft,#f1f5f9)">
                  <b style="font-size:12.5px">${lg === 'en' ? 'Answer to unlock gate' : lg === 'zh' ? '回答正确即可开门' : 'Giải đố để mở cổng'}</b>
                  <div style="font-size:13px;line-height:1.4">${esc(gateObj.riddle.q)}</div>
                  ${gateObj.riddle.opts.map((opt) => `<button type="button" class="cml-btn" style="height:auto;padding:7px 10px;text-align:left;white-space:normal;font-size:12.5px" data-mz-ans="${esc(opt)}">${esc(opt)}</button>`).join('')}
                  ${mz.feedback ? `<small style="color:#dc2626;font-weight:600">${esc(mz.feedback)}</small>` : ''}
                </div>
              ` : `
                <div class="cmp-mz-bottom">
                  <p class="cml-hint">${lg === 'en' ? 'Move with Arrow/WASD keys, D-pad, or click an adjacent tile. Unlock ? gates by answering riddles to reach ★.' : lg === 'zh' ? '用方向键/WASD、点击相邻格子或按钮移动。答对 ? 门锁谜题即可到达 ★。' : 'Dùng phím mũi tên / WASD, nút điều hướng hoặc bấm ô cạnh bên để đi. Trả lời câu đố ở cổng ? để mở đường tới ★.'}</p>
                  <div class="cmp-dpad-wrap">
                    <div class="cmp-dpad">
                      <span></span><button type="button" data-mz-dir="0,-1" aria-label="Up">↑</button><span></span>
                      <button type="button" data-mz-dir="-1,0" aria-label="Left">←</button>
                      <button type="button" data-mz-dir="0,1" aria-label="Down">↓</button>
                      <button type="button" data-mz-dir="1,0" aria-label="Right">→</button>
                    </div>
                  </div>
                </div>
              `}
            </aside>
          </div>
        `;
      }

      function renderTimeTravel() {
        const lg = LANG();
        const ordered = getOrderedGrowth();
        const dates = getDeadlineDates();
        const maxVal = tt.mode === 'growth' ? Math.max(1, ordered.length) : Math.max(1, dates.length);
        const curStep = Math.min(maxVal, Math.max(1, tt.step));
        const activeIds = new Set();
        let statusLbl = '';
        if (tt.mode === 'growth') {
          ordered.slice(0, curStep).forEach((n) => activeIds.add(n.id));
          const latest = ordered[curStep - 1];
          statusLbl = `${curStep} / ${ordered.length}` + (latest ? ` · ${latest.title}` : '');
        } else if (dates.length) {
          const curDate = dates[curStep - 1];
          tree.list.forEach((n) => {
            const d = meta[n.id]?.due || n.due;
            if (!d || d <= curDate) activeIds.add(n.id);
          });
          statusLbl = `${curDate} · ${activeIds.size}/${tree.list.length}`;
        } else {
          statusLbl = lg === 'en' ? 'No deadlines yet — set dates in Urgency Map or Voice.' : lg === 'zh' ? '暂无截止日期，可在紧急雷达或语音中设置。' : 'Chưa có deadline — hãy gắn ngày ở mục Độ gấp hoặc Giọng nói.';
        }

        // Build simple clean SVG layout
        const pos = {};
        let leafY = 0;
        const nW = 152, nH = 40, gX = 52, gY = 14;
        const place = (id) => {
          const n = tree.byId[id];
          if (!n) return 0;
          const kids = n.childrenIds.filter((c) => tree.byId[c]);
          const y = !kids.length ? (leafY++) * (nH + gY) : (() => { const ys = kids.map(place); return (ys[0] + ys[ys.length - 1]) / 2; })();
          pos[id] = { x: n.depth * (nW + gX), y };
          return y;
        };
        if (tree.list[0]) place(tree.list[0].id);
        let maxX = 400, maxY = 240;
        Object.values(pos).forEach((p) => { maxX = Math.max(maxX, p.x + nW); maxY = Math.max(maxY, p.y + nH); });

        return `
          <div class="cmp-tt-wrap">
            <div class="cml-toolbar" style="padding:10px 18px">
              <div class="cml-seg" style="display:flex;width:auto">
                <button type="button" class="${tt.mode === 'growth' ? 'on' : ''}" data-tt-mode="growth">${lg === 'en' ? 'Growth order' : lg === 'zh' ? '生长过程' : 'Sơ đồ mọc dần'}</button>
                <button type="button" class="${tt.mode === 'deadline' ? 'on' : ''}" data-tt-mode="deadline">${lg === 'en' ? 'By deadline' : lg === 'zh' ? '按截止日期' : 'Theo deadline'}</button>
              </div>
              <button type="button" class="cml-btn" id="cmp-tt-canvas">${lg === 'en' ? 'Scrub on main canvas' : lg === 'zh' ? '在主画布播放' : 'Xem trực tiếp trên sơ đồ chính'}</button>
            </div>
            <div class="cml-stage cml-fit" style="flex:1">
              <svg viewBox="0 0 ${maxX + 48} ${maxY + 48}" preserveAspectRatio="xMidYMid meet">
                ${tree.list.filter((n) => n.parentId && pos[n.id] && pos[n.parentId]).map((n) => {
                  const p = pos[n.parentId], c = pos[n.id];
                  const vis = activeIds.has(n.id) && activeIds.has(n.parentId);
                  return `<path d="M${p.x + nW + 24},${p.y + nH / 2 + 24} C${p.x + nW + 50},${p.y + nH / 2 + 24} ${c.x - 2},${c.y + nH / 2 + 24} ${c.x + 24},${c.y + nH / 2 + 24}" fill="none" stroke="${vis ? 'var(--acc,#2563eb)' : 'var(--line,#cbd5e1)'}" stroke-width="${vis ? 2.4 : 1.2}" opacity="${vis ? 1 : 0.25}"/>`;
                }).join('')}
                ${tree.list.map((n) => {
                  const p = pos[n.id];
                  if (!p) return '';
                  const vis = activeIds.has(n.id);
                  const d = meta[n.id]?.due || n.due;
                  return `
                    <g transform="translate(${p.x + 24},${p.y + 24})" opacity="${vis ? 1 : 0.14}">
                      <rect width="${nW}" height="${nH}" rx="9" fill="${vis ? 'var(--panel-solid,#fff)' : 'var(--soft,#f1f5f9)'}" stroke="${vis ? 'var(--acc,#2563eb)' : 'var(--line,#cbd5e1)'}" stroke-width="${vis ? 2 : 1}"/>
                      <text x="10" y="${d ? 18 : 24}" font-size="12" font-weight="600" fill="var(--ink,#0f172a)">${esc(n.title.length > 18 ? n.title.slice(0, 17) + '…' : n.title)}</text>
                      ${d ? `<text x="10" y="32" font-size="10" fill="var(--mute,#64748b)">${esc(d)}</text>` : ''}
                    </g>
                  `;
                }).join('')}
              </svg>
            </div>
            <div class="cmp-tt-bar">
              <button type="button" class="cml-btn pri" id="cmp-tt-play">${tt.playing ? '❚❚' : '▶'}</button>
              <input type="range" id="cmp-tt-slider" min="1" max="${maxVal}" value="${curStep}" ${tt.mode === 'deadline' && !dates.length ? 'disabled' : ''}>
              <span class="cml-num" id="cmp-tt-lbl" style="font-size:12.5px;min-width:140px;text-align:right">${esc(statusLbl)}</span>
            </div>
          </div>
        `;
      }

      function renderPomodoro() {
        const lg = LANG();
        return `
          <div class="cml-pane">
            <h4 style="margin:0;font-size:16px">${lg === 'en' ? 'Pomodoro Node Focus' : lg === 'zh' ? '节点番茄专注' : 'Ép xung tập trung (Pomodoro)'}</h4>
            <p class="cml-hint">${lg === 'en' ? 'Select one branch and start the timer. The rest of your mind map dims out while a live countdown floats right on that branch.' : lg === 'zh' ? '选择一个分支开启倒计时。画布其余部分将自动变暗虚化，倒计时悬浮在该节点上方。' : 'Chọn 1 nhánh và bấm bắt đầu: toàn bộ phần còn lại của sơ đồ sẽ mờ tối đi, chỉ giữ sáng nhánh đang làm kèm đồng hồ đếm ngược ngay trên ô.'}</p>
            <div class="cml-field">
              <label for="cmp-pm-node">${lg === 'en' ? 'Target branch' : lg === 'zh' ? '目标分支' : 'Chọn nhánh tập trung'}</label>
              <select id="cmp-pm-node">
                ${tree.list.map((n) => `<option value="${esc(n.id)}" ${n.id === pm.nodeId ? 'selected' : ''}>${'— '.repeat(Math.min(4, n.depth))}${esc(n.title)}</option>`).join('')}
              </select>
            </div>
            <div class="cml-field">
              <label>${lg === 'en' ? 'Duration (minutes)' : lg === 'zh' ? '时长（分钟）' : 'Thời gian (phút)'}</label>
              <div class="cml-row-btns">
                ${[5, 15, 25, 45].map((m) => `<button type="button" class="cml-btn ${pm.minutes === m ? 'on' : ''}" data-pm-min="${m}">${m} min</button>`).join('')}
                <input type="number" id="cmp-pm-custom" class="cml-input cml-num" min="1" max="180" value="${pm.minutes}" style="width:90px">
              </div>
            </div>
            <div class="cml-row-btns" style="margin-top:6px">
              <button type="button" class="cml-btn pri" id="cmp-pm-start">${lg === 'en' ? 'Start Focus Spotlight' : lg === 'zh' ? '开启专注聚光' : 'Bắt đầu tập trung'}</button>
              ${LIVE.focusNodeId ? `<button type="button" class="cml-btn" id="cmp-pm-stop">${lg === 'en' ? 'Stop active timer' : lg === 'zh' ? '结束当前专注' : 'Tắt đồng hồ đang chạy'}</button>` : ''}
            </div>
          </div>
        `;
      }

      function renderUrgency() {
        const lg = LANG();
        const W = 680, H = 540;
        const cx = 340, cy = 282;
        const ringR = [76, 142, 208];
        const raw = tree.list.map((n) => {
          const due = meta[n.id]?.due || n.due;
          const dLeft = diffDaysFromToday(due);
          let ring = 2;
          let lbl = lg === 'en' ? 'No date' : lg === 'zh' ? '未设期限' : 'Chưa hẹn';
          let col = '#64748b';
          if (dLeft !== null) {
            if (dLeft < 0) { ring = 0; lbl = lg === 'en' ? `Overdue ${-dLeft}d` : lg === 'zh' ? `逾期 ${-dLeft}天` : `Quá hạn ${-dLeft}n`; col = '#dc2626'; }
            else if (dLeft <= 1) { ring = 0; lbl = dLeft === 0 ? (lg === 'en' ? 'Today' : lg === 'zh' ? '今天' : 'Hôm nay') : (lg === 'en' ? 'Tomorrow' : lg === 'zh' ? '明天' : 'Ngày mai'); col = '#dc2626'; }
            else if (dLeft <= 7) { ring = 1; lbl = lg === 'en' ? `${dLeft}d left` : lg === 'zh' ? `剩 ${dLeft}天` : `Còn ${dLeft}n`; col = '#b45309'; }
            else { ring = 2; lbl = lg === 'en' ? `${dLeft}d left` : lg === 'zh' ? `剩 ${dLeft}天` : `Còn ${dLeft}n`; col = '#0284c7'; }
          }
          return { n, due, dLeft, ring, lbl, col };
        });

        // Group by ring and place outside the 12-o'clock label corridor (-90° ± 26°)
        const byRing = [[], [], []];
        raw.forEach((o) => byRing[o.ring].push(o));
        const nodes = [];
        const arcStart = -Math.PI / 2 + 0.48; // ~-62.5°
        const arcSpan = Math.PI * 2 - 0.96;   // ~305° clear of top label corridor
        byRing.forEach((grp, rIdx) => {
          const baseR = ringR[rIdx];
          grp.forEach((o, i) => {
            const frac = grp.length === 1 ? 0.5 : (i + 0.5) / grp.length;
            const angle = arcStart + frac * arcSpan;
            const jitter = grp.length > 8 ? ((i % 2 === 0 ? -1 : 1) * 14) : 0;
            const rad = baseR + jitter;
            const x = cx + Math.cos(angle) * rad;
            const y = cy + Math.sin(angle) * rad;
            const shortTitle = o.n.title.length > 15 ? o.n.title.slice(0, 14) + '…' : o.n.title;
            const lw = Math.max(54, Math.min(132, shortTitle.length * 6.5 + 14));
            const lh = 19;
            // Initial label offset away from center
            const dyInit = Math.sin(angle) >= 0 ? 18 : -16;
            nodes.push({
              ...o,
              x, y,
              shortTitle,
              lw, lh,
              lx: Math.max(lw / 2 + 12, Math.min(W - lw / 2 - 12, x)),
              ly: Math.max(lh + 10, Math.min(H - 12, y + dyInit)),
            });
          });
        });

        // Reserve bounding boxes for the 3 top ring labels so node labels never touch them
        const ringLabelBoxes = [
          { lx: cx, ly: cy - ringR[0] - 8, lw: 108, lh: 18, text: lg === 'en' ? 'URGENT (0–1d)' : lg === 'zh' ? '紧急 (0–1天)' : 'GẤP (0–1 ngày)', col: '#dc2626' },
          { lx: cx, ly: cy - ringR[1] - 8, lw: 118, lh: 18, text: lg === 'en' ? 'SOON (2–7d)' : lg === 'zh' ? '近期 (2–7天)' : 'SẮP TỚI (2–7 ngày)', col: '#b45309' },
          { lx: cx, ly: cy - ringR[2] - 8, lw: 142, lh: 18, text: lg === 'en' ? 'LATER / NO DATE' : lg === 'zh' ? '远期 / 未设期限' : 'CÒN XA / CHƯA HẸN', col: 'var(--mute,#64748b)' },
        ];

        // Iterative repulsion to keep all node labels mutually non-overlapping
        for (let iter = 0; iter < 14; iter++) {
          for (let i = 0; i < nodes.length; i++) {
            const a = nodes[i];
            // Push away from reserved ring labels
            for (const rb of ringLabelBoxes) {
              const ox = (a.lw + rb.lw) / 2 + 6 - Math.abs(a.lx - rb.lx);
              const oy = (a.lh + rb.lh) / 2 + 5 - Math.abs(a.ly - rb.ly);
              if (ox > 0 && oy > 0) {
                a.lx += a.lx >= rb.lx ? Math.max(8, ox * 0.7) : -Math.max(8, ox * 0.7);
                a.ly += oy * 0.35;
              }
            }
            // Push away from other node labels
            for (let j = i + 1; j < nodes.length; j++) {
              const b = nodes[j];
              const ox = (a.lw + b.lw) / 2 + 6 - Math.abs(a.lx - b.lx);
              const oy = (a.lh + b.lh) / 2 + 4 - Math.abs(a.ly - b.ly);
              if (ox > 0 && oy > 0) {
                if (oy <= ox) {
                  const push = oy / 2 + 2;
                  if (a.ly <= b.ly) { a.ly -= push; b.ly += push; }
                  else { a.ly += push; b.ly -= push; }
                } else {
                  const push = ox / 2 + 2;
                  if (a.lx <= b.lx) { a.lx -= push; b.lx += push; }
                  else { a.lx += push; b.lx -= push; }
                }
              }
            }
            // Clamp cleanly inside SVG viewBox
            a.lx = Math.max(a.lw / 2 + 10, Math.min(W - a.lw / 2 - 10, a.lx));
            a.ly = Math.max(a.lh + 8, Math.min(H - 10, a.ly));
          }
        }

        const selObj = nodes.find((x) => x.n.id === ug.selectedId) || nodes[0];
        return `
          <div class="cml-split">
            <div class="cml-stage cml-fit cmp-radar-stage">
              <div class="cmp-radar-legend">
                <span><i style="background:#dc2626"></i>${lg === 'en' ? 'Urgent (0–1d)' : lg === 'zh' ? '紧急 (0–1天)' : 'Gấp (0–1 ngày)'}</span>
                <span><i style="background:#b45309"></i>${lg === 'en' ? 'Soon (2–7d)' : lg === 'zh' ? '近期 (2–7天)' : 'Sắp tới (2–7 ngày)'}</span>
                <span><i style="background:#0284c7"></i>${lg === 'en' ? 'Later' : lg === 'zh' ? '远期' : 'Còn xa'}</span>
                <span><i style="background:#64748b"></i>${lg === 'en' ? 'No date' : lg === 'zh' ? '未设期限' : 'Chưa hẹn'}</span>
              </div>
              <svg class="cmp-radar-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet">
                <circle cx="${cx}" cy="${cy}" r="${ringR[2]}" fill="none" stroke="var(--line,#cbd5e1)" stroke-dasharray="5 5"/>
                <circle cx="${cx}" cy="${cy}" r="${ringR[1]}" fill="none" stroke="rgba(217,119,6,0.42)" stroke-dasharray="5 5"/>
                <circle cx="${cx}" cy="${cy}" r="${ringR[0]}" fill="rgba(220,38,38,0.06)" stroke="rgba(220,38,38,0.48)"/>
                <circle cx="${cx}" cy="${cy}" r="11" fill="var(--ink,#0f172a)"/>
                ${ringLabelBoxes.map((rb) => `
                  <g pointer-events="none">
                    <rect x="${rb.lx - rb.lw / 2}" y="${rb.ly - 12}" width="${rb.lw}" height="${rb.lh}" rx="5" fill="var(--soft,#f8fafc)" opacity="0.94"/>
                    <text x="${rb.lx}" y="${rb.ly + 1}" text-anchor="middle" font-size="10.5" font-weight="700" fill="${rb.col}">${esc(rb.text)}</text>
                  </g>
                `).join('')}
                ${nodes.map((o) => {
                  const distLbl = Math.hypot(o.lx - o.x, o.ly - o.y);
                  return `
                    <g class="cml-node" data-ug-node="${esc(o.n.id)}">
                      ${distLbl > 26 ? `<line x1="${o.x}" y1="${o.y}" x2="${o.lx}" y2="${o.ly - 4}" stroke="${o.col}" stroke-width="1" opacity="0.45"/>` : ''}
                      <circle cx="${o.x}" cy="${o.y}" r="${o.n.id === ug.selectedId ? 10 : 7.5}" fill="${o.col}" stroke="var(--panel-solid,#fff)" stroke-width="2"/>
                      <rect x="${o.lx - o.lw / 2}" y="${o.ly - 12}" width="${o.lw}" height="${o.lh}" rx="5" fill="var(--soft,#f8fafc)" opacity="0.9"/>
                      <text x="${o.lx}" y="${o.ly + 1}" text-anchor="middle" font-size="11" font-weight="${o.n.id === ug.selectedId ? 700 : 600}" fill="var(--ink,#0f172a)">${esc(o.shortTitle)}</text>
                    </g>
                  `;
                }).join('')}
              </svg>
            </div>
            <aside class="cml-deck">
              <p class="cml-hint">${lg === 'en' ? 'Urgent and overdue cells are pulled straight to the center; distant or unscheduled ideas drift to the outer ring.' : lg === 'zh' ? '逾期或紧急节点会自动吸附到中心并标红；远期或未安排的任务被推向外圈。' : 'Các ô sắp tới hạn hoặc quá hạn sẽ tự hút gần tâm và chuyển đỏ; ô còn xa hoặc chưa hẹn sẽ dạt ra rìa ngoài.'}</p>
              ${selObj ? `
                <div class="cml-field">
                  <label>${esc(selObj.n.title)}</label>
                  <small style="color:${selObj.col};font-weight:700">${esc(selObj.lbl)}</small>
                  <input type="date" id="cmp-ug-date" class="cml-input" value="${esc(selObj.due || '')}">
                  <div class="cml-row-btns">
                    <button type="button" class="cml-btn" data-ug-q="0">${lg === 'en' ? 'Today' : lg === 'zh' ? '今天' : 'Hôm nay'}</button>
                    <button type="button" class="cml-btn" data-ug-q="1">${lg === 'en' ? '+1d' : lg === 'zh' ? '明天' : 'Mai'}</button>
                    <button type="button" class="cml-btn" data-ug-q="5">+5d</button>
                    <button type="button" class="cml-btn ghost" data-ug-q="clear">${lg === 'en' ? 'Clear' : lg === 'zh' ? '清除' : 'Bỏ hạn'}</button>
                  </div>
                </div>
              ` : ''}
              <div class="cml-field cml-log-field">
                <label>${lg === 'en' ? 'All nodes by urgency' : lg === 'zh' ? '按紧急度排序' : 'Xếp hạng độ gấp'}</label>
                <div class="cml-log">
                  ${nodes.slice().sort((a, b) => (a.dLeft ?? 9999) - (b.dLeft ?? 9999)).map((o) => `
                    <button type="button" class="cmp-urg-row ${o.n.id === ug.selectedId ? 'sel' : ''}" data-ug-node="${esc(o.n.id)}">
                      <span class="cmp-urg-badge" style="color:${o.col}">${esc(o.lbl)}</span>
                      <span class="cmp-urg-title">${esc(o.n.title)}</span>
                    </button>
                  `).join('')}
                </div>
              </div>
            </aside>
          </div>
        `;
      }

      // ---- Fact-Check (Kiểm chứng) Helpers & Renderer ----
      function gatherFactCheckItems() {
        if (fc.scope === 'custom') {
          const lines = fc.customText
            .split(/\n+/)
            .map((s) => s.trim())
            .filter(Boolean)
            .slice(0, 12);
          return lines.map((line, i) => ({
            id: `custom-${i}`,
            text: line,
            note: '',
            path: '',
            isCustom: true,
            previouslyVerifiedCorrect: false,
          }));
        }
        const { map: hist } = getMapFcHistory();
        const curSel = (typeof sel !== 'undefined' && tree.byId[sel]) ? String(sel) : (tree.list[0]?.id || '');
        let picked = [];
        if (fc.scope === 'selected' && curSel && tree.byId[curSel]) {
          picked = [tree.byId[curSel]];
        } else if (fc.scope === 'branch' && curSel && tree.byId[curSel]) {
          const out = [];
          const stack = [curSel];
          const seen = new Set();
          while (stack.length && out.length < 15) {
            const id = stack.shift();
            if (seen.has(id) || !tree.byId[id]) continue;
            seen.add(id);
            out.push(tree.byId[id]);
            (tree.byId[id].childrenIds || []).forEach((cid) => stack.push(cid));
          }
          picked = out;
        } else {
          picked = tree.list.slice(0, 15);
        }
        return picked.map((n) => {
          const prev = hist[n.id];
          const prevOk = Boolean(
            prev &&
            (prev.status === 'correct' || prev.status === 'unchanged_correct') &&
            normTxt(prev.checkedText) === normTxt(n.title)
          );
          return {
            id: n.id,
            text: n.title,
            note: n.note || '',
            path: n.path.slice(0, -1).join(' → '),
            isCustom: false,
            previouslyVerifiedCorrect: prevOk,
          };
        });
      }

      function fcStatusMeta(status) {
        const lg = LANG();
        if (status === 'incorrect') return { cls: 'st-incorrect', card: 'is-incorrect', glyph: '✕', lbl: lg === 'en' ? 'Needs correction' : lg === 'zh' ? '需要修正' : 'Cần chỉnh sửa' };
        if (status === 'outdated') return { cls: 'st-outdated', card: 'is-outdated', glyph: '▲', lbl: lg === 'en' ? 'Outdated' : lg === 'zh' ? '需更新' : 'Cần cập nhật' };
        if (status === 'unchanged_correct') return { cls: 'st-unchanged_correct', card: 'is-unchanged_correct', glyph: '✓', lbl: lg === 'en' ? 'Still accurate — Fresh ideas' : lg === 'zh' ? '依然正确 — 新建议' : 'Đúng nhưng cũ — Gợi ý mới' };
        if (status === 'unverified') return { cls: 'st-unverified', card: 'is-unverified', glyph: '?', lbl: lg === 'en' ? 'Not enough source match' : lg === 'zh' ? '暂无直接依据' : 'Chưa đủ dữ liệu đối chiếu' };
        return { cls: 'st-correct', card: 'is-correct', glyph: '✓', lbl: lg === 'en' ? 'Accurate' : lg === 'zh' ? '准确' : 'Chính xác' };
      }

      function renderFactCheck() {
        const lg = LANG();
        const { map: hist } = getMapFcHistory();
        const prevCount = tree.list.filter((n) => hist[n.id] && (hist[n.id].status === 'correct' || hist[n.id].status === 'unchanged_correct')).length;
        const selNode = (typeof sel !== 'undefined' && tree.byId[sel]) ? tree.byId[sel] : null;
        const hasDeviceAi = Boolean(window.LanguageModel || (window.ai && window.ai.languageModel));
        const counts = { correct: 0, unchanged_correct: 0, outdated: 0, incorrect: 0, unverified: 0 };
        fc.results.forEach((r) => { if (counts[r.status] != null) counts[r.status] += 1; });
        const engineLbl = fc.usedEngine === 'nano+wiki'
          ? (lg === 'en' ? 'On-device AI + Wikipedia' : lg === 'zh' ? '本地 AI + 维基百科' : 'AI cục bộ trên máy + Wikipedia')
          : fc.usedEngine === 'gemini'
            ? 'Gemini AI (Google Search)'
            : (lg === 'en' ? 'Wikipedia (No API key)' : lg === 'zh' ? '维基百科（免 API 密钥）' : 'Wikipedia (Không cần API key)');
        return `
          <div class="cml-pane">
            <div class="cml-toolbar">
              <div class="cml-seg" style="display:flex;flex-wrap:wrap;width:auto">
                <button type="button" class="${fc.scope === 'selected' ? 'on' : ''}" data-fc-scope="selected">${lg === 'en' ? 'Selected cell' : lg === 'zh' ? '当前节点' : 'Ô đang chọn'}</button>
                <button type="button" class="${fc.scope === 'branch' ? 'on' : ''}" data-fc-scope="branch">${lg === 'en' ? 'Branch' : lg === 'zh' ? '当前分支' : 'Cả nhánh'}</button>
                <button type="button" class="${fc.scope === 'all' ? 'on' : ''}" data-fc-scope="all">${lg === 'en' ? 'Whole map' : lg === 'zh' ? '整张导图' : 'Toàn bộ sơ đồ'}</button>
                <button type="button" class="${fc.scope === 'custom' ? 'on' : ''}" data-fc-scope="custom">${lg === 'en' ? 'Custom text' : lg === 'zh' ? '自定义文本' : 'Tự nhập'}</button>
              </div>
              <div class="cml-row-btns" style="align-items:center">
                <select id="cmp-fc-engine" class="cml-input" aria-label="Engine">
                  <option value="auto" ${fc.engine === 'auto' ? 'selected' : ''}>${lg === 'en' ? 'Free (Wikipedia + Local AI)' : lg === 'zh' ? '免费（维基 + 本地 AI）' : 'Miễn phí (Wikipedia + AI cục bộ)'}</option>
                  <option value="wiki" ${fc.engine === 'wiki' ? 'selected' : ''}>${lg === 'en' ? 'Wikipedia only (No key)' : lg === 'zh' ? '仅维基百科（免密钥）' : 'Chỉ Wikipedia (Không cần API key)'}</option>
                  <option value="gemini" ${fc.engine === 'gemini' ? 'selected' : ''}>Gemini AI (Search)</option>
                </select>
                <button type="button" class="cml-btn pri" id="cmp-fc-run" ${fc.busy ? 'disabled' : ''}>
                  ${fc.busy ? (lg === 'en' ? 'Checking…' : lg === 'zh' ? '核查中…' : 'Đang kiểm chứng…') : (lg === 'en' ? 'Verify now' : lg === 'zh' ? '立即核查' : 'Kiểm chứng ngay')}
                </button>
              </div>
            </div>
            <p class="cml-hint">
              ${lg === 'en'
                ? `No API key needed in Free mode: verifies directly against live Wikipedia${hasDeviceAi ? ' and refines with on-device Chrome AI' : ''}. Mismatches offer a 1-click fix; unchanged accurate notes get fresh sub-branch ideas.`
                : lg === 'zh'
                  ? `免费模式无需 API 密钥：直接对比实时维基百科${hasDeviceAi ? '并结合浏览器本地 AI 推理' : ''}。不一致项支持一键修正，依然正确的节点会推荐新子分支。`
                  : `Chế độ Miễn phí không cần API key: đối chiếu trực tiếp Wikipedia${hasDeviceAi ? ' kết hợp AI cục bộ trên thiết bị' : ''}. Mục sai hoặc cũ có gợi ý chỉnh sửa 1 chạm; mục đúng nhưng cũ sẽ gợi ý thêm nhánh con mới.`}
              ${selNode && fc.scope === 'selected' ? ` <b>(${esc(selNode.t || selNode.title)})</b>` : ''}
              ${prevCount ? ` · <span class="cml-num">${lg === 'en' ? `${prevCount} verified earlier` : lg === 'zh' ? `已核查 ${prevCount} 项` : `Đã từng xác nhận đúng ${prevCount} ô`}</span>` : ''}
            </p>
            ${fc.scope === 'custom' ? `
              <textarea class="cmp-ta" id="cmp-fc-ta" placeholder="${lg === 'en' ? 'Enter one claim per line to verify…' : lg === 'zh' ? '每行输入一条要核查的内容…' : 'Mỗi dòng 1 ý cần kiểm chứng (ví dụ: Việt Nam có 65 tỉnh thành)…'}">${esc(fc.customText)}</textarea>
            ` : ''}
            ${fc.error ? `<div class="cmp-fc-err">${esc(fc.error)}</div>` : ''}
            ${fc.results.length ? `
              <div class="cmp-fc-sum">
                <span style="color:#059669">✓ ${counts.correct} ${lg === 'en' ? 'accurate' : lg === 'zh' ? '准确' : 'chính xác'}</span>
                <span style="color:var(--acc,#2563eb)">✓ ${counts.unchanged_correct} ${lg === 'en' ? 'still accurate' : lg === 'zh' ? '依然正确' : 'đúng nhưng cũ'}</span>
                <span style="color:#b45309">▲ ${counts.outdated} ${lg === 'en' ? 'outdated' : lg === 'zh' ? '需更新' : 'cần cập nhật'}</span>
                <span style="color:#dc2626">✕ ${counts.incorrect} ${lg === 'en' ? 'needs fix' : lg === 'zh' ? '需修正' : 'cần chỉnh sửa'}</span>
                ${counts.unverified ? `<span style="color:var(--mute,#64748b)">? ${counts.unverified} ${lg === 'en' ? 'unverified' : lg === 'zh' ? '待核实' : 'chưa đủ nguồn đối chiếu'}</span>` : ''}
                <span class="cml-hint" style="margin-left:auto">${esc(engineLbl)}${fc.checkedAt ? ` · ${esc(fc.checkedAt)}` : ''}</span>
              </div>
              <div class="cmp-fc-list">
                ${fc.results.map((r, i) => {
                  const sm = fcStatusMeta(r.status);
                  const canEdit = !r.isCustom && (r.status === 'incorrect' || r.status === 'outdated') && r.suggestedText;
                  return `
                    <div class="cmp-fc-card ${sm.card}">
                      <div class="cmp-fc-top">
                        <span class="cmp-fc-title">${esc(r.origText)}</span>
                        <span class="cmp-fc-status ${sm.cls}">${sm.glyph} ${esc(sm.lbl)}</span>
                      </div>
                      ${r.explanation ? `<p class="cmp-fc-exp">${esc(r.explanation)}</p>` : ''}
                      ${r.suggestedText ? `
                        <div class="cmp-fc-fix">
                          <span><b>${lg === 'en' ? 'Suggested:' : lg === 'zh' ? '建议改为：' : 'Gợi ý chỉnh sửa:'}</b> ${esc(r.suggestedText)}</span>
                          ${canEdit ? `
                            <button type="button" class="cml-btn pri" data-fc-apply="${i}" ${r.applied ? 'disabled' : ''} style="height:30px;padding:0 12px">
                              ${r.applied ? (lg === 'en' ? '✓ Applied' : lg === 'zh' ? '✓ 已应用' : '✓ Đã cập nhật') : (r.status === 'outdated' ? (lg === 'en' ? 'Update' : lg === 'zh' ? '更新' : 'Cập nhật') : (lg === 'en' ? 'Apply fix' : lg === 'zh' ? '应用修正' : 'Áp dụng chỉnh sửa'))}
                            </button>
                          ` : ''}
                        </div>
                      ` : ''}
                      ${r.freshIdeas && r.freshIdeas.length ? `
                        <div class="cmp-fc-ideas">
                          <span class="cml-hint" style="font-weight:700">${lg === 'en' ? 'Fresh suggestions:' : lg === 'zh' ? '新思路建议：' : 'Gợi ý mới đáng thêm:'}</span>
                          ${r.freshIdeas.map((idea, j) => `
                            <div class="cmp-fc-idea">
                              <span>→ ${esc(idea)}</span>
                              <button type="button" class="cml-btn" data-fc-addidea="${i}|${j}" ${r.addedIdeas && r.addedIdeas[j] ? 'disabled' : ''} style="height:28px;padding:0 10px">
                                ${r.addedIdeas && r.addedIdeas[j] ? (lg === 'en' ? '✓ Added' : lg === 'zh' ? '✓ 已添加' : '✓ Đã thêm') : (lg === 'en' ? '+ Add branch' : lg === 'zh' ? '+ 添加分支' : '+ Thêm nhánh con')}
                              </button>
                            </div>
                          `).join('')}
                        </div>
                      ` : ''}
                    </div>
                  `;
                }).join('')}
              </div>
              ${fc.sources.length ? `
                <div class="cmp-fc-sources">
                  <span style="color:var(--mute,#64748b);font-weight:600">${lg === 'en' ? 'Sources:' : lg === 'zh' ? '参考来源：' : 'Nguồn đối chiếu:'}</span>
                  ${fc.sources.map((s) => `<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`).join('')}
                </div>
              ` : ''}
            ` : (!fc.busy && !fc.error ? `<p class="cml-hint">${lg === 'en' ? 'Choose a scope above (max 15 items per batch) and click Verify now.' : lg === 'zh' ? '选择上方范围（每批最多 15 项），点击「立即核查」。' : 'Chọn phạm vi ở trên (tối đa 15 ô mỗi lượt) rồi bấm “Kiểm chứng ngay”.'}</p>` : '')}
          </div>
        `;
      }

      function renderDecay() {
        const lg = LANG();
        const now = Date.now();
        const items = tree.list.filter((n) => n.parentId).map((n) => {
          const touched = meta[n.id]?.touchedAt || now;
          const age = Math.floor((now - touched) / DAY_MS);
          return { n, age, dusty: age >= dc.days };
        }).sort((a, b) => b.age - a.age);
        const dustyCount = items.filter((x) => x.dusty).length;
        return `
          <div class="cml-pane">
            <div class="cml-toolbar">
              <div class="cml-row-btns" style="align-items:center">
                <label style="font-size:12.5px;display:flex;align-items:center;gap:8px">
                  <span>${lg === 'en' ? 'Dust threshold' : lg === 'zh' ? '积灰天数' : 'Ngưỡng bám bụi'}:</span>
                  <input type="range" id="cmp-dc-days" min="1" max="30" value="${dc.days}" style="width:110px;accent-color:var(--acc,#2563eb)">
                  <b class="cml-num" id="cmp-dc-days-v">${dc.days}d</b>
                </label>
                <button type="button" class="cml-btn ${LIVE.decayOn ? 'on' : ''}" id="cmp-dc-live">${LIVE.decayOn ? (lg === 'en' ? 'Dust ON (canvas)' : 'Đang bám bụi (tắt)') : (lg === 'en' ? 'Show dust on canvas' : 'Hiện bụi trên sơ đồ chính')}</button>
              </div>
              <div class="cml-row-btns">
                <button type="button" class="cml-btn" id="cmp-dc-sim">${lg === 'en' ? 'Simulate old node (+8d)' : lg === 'zh' ? '模拟过期 (+8天)' : 'Giả lập 1 ô cũ (+8 ngày)'}</button>
                <button type="button" class="cml-btn" id="cmp-dc-refresh-all">${lg === 'en' ? 'Refresh all' : 'Làm mới tất cả'}</button>
              </div>
            </div>
            <p class="cml-hint cml-num">${lg === 'en' ? `${dustyCount} dusty ideas untouched for ≥ ${dc.days} days.` : `${dustyCount} ô bị bám bụi vì quá ${dc.days} ngày chưa đụng vào.`}</p>
            <div class="cmp-dust-grid">
              ${items.map((x) => `
                <div class="cmp-dust-card ${x.dusty ? '' : 'fresh'}">
                  ${x.dusty ? `<svg class="cmp-crack" viewBox="0 0 200 100" preserveAspectRatio="none"><path d="M0,20 L48,38 L70,28 L120,62 L152,55 L200,82" fill="none" stroke="#6b4f35" stroke-width="1.2"/></svg>` : ''}
                  <b>${esc(x.n.title)}</b>
                  <small class="cml-num">${x.dusty ? '▲ ' : ''}${x.age} ${lg === 'en' ? 'days untouched' : lg === 'zh' ? '天未操作' : 'ngày chưa đụng'}</small>
                  <div class="cml-row-btns">
                    <button type="button" class="cml-btn" data-dc-touch="${esc(x.n.id)}" style="height:30px;padding:0 10px">${lg === 'en' ? 'Refresh' : 'Làm mới'}</button>
                    <button type="button" class="cml-btn" data-dc-due="${esc(x.n.id)}" style="height:30px;padding:0 10px">${lg === 'en' ? 'Due tomorrow' : 'Hẹn ngày mai'}</button>
                    <button type="button" class="cml-btn ghost" data-dc-del="${esc(x.n.id)}" style="height:30px;padding:0 10px;color:#dc2626">${lg === 'en' ? 'Delete' : 'Xóa'}</button>
                  </div>
                </div>
              `).join('')}
            </div>
          </div>
        `;
      }

      function renderVoice() {
        const lg = LANG();
        const hasSpeech = Boolean(window.SpeechRecognition || window.webkitSpeechRecognition);
        const parentNode = (typeof find === 'function' && typeof S !== 'undefined' && S && S.root) ? (find(S.root, sel) || S.root) : null;
        return `
          <div class="cml-pane">
            <div class="cml-toolbar">
              <div class="cml-row-btns" style="align-items:center">
                <button type="button" class="cmp-mic-btn ${vc.recording ? 'rec' : ''}" id="cmp-vc-mic" ${hasSpeech ? '' : 'disabled'}>
                  ${vc.recording ? `${lg === 'en' ? 'Stop' : 'Dừng ghi'} (${vc.countdown}s)` : (lg === 'en' ? 'Record voice' : lg === 'zh' ? '开始录音' : 'Bấm nói nhanh (15 giây)')}
                </button>
                <span class="cml-hint">${parentNode ? `${lg === 'en' ? 'Target' : 'Nhánh đích'}: <b>${esc(parentNode.t)}</b>` : ''}</span>
              </div>
              ${!hasSpeech ? `<span class="cml-hint">${lg === 'en' ? 'Browser has no mic speech API — type or paste below.' : 'Trình duyệt không hỗ trợ mic — bạn vẫn có thể gõ/dán nhanh bên dưới.'}</span>` : ''}
            </div>
            <textarea class="cmp-ta" id="cmp-vc-ta" placeholder="${lg === 'en' ? 'Example: Finish slides by Friday, then review chapter 3 tomorrow, and clean up emails later...' : 'Ví dụ: Thứ 6 phải làm xong slide thuyết trình, ngày mai ôn chương 3, rồi cuối tuần dọn lại mail…'}">${esc(vc.transcript)}</textarea>
            <div class="cml-row-btns">
              <button type="button" class="cml-btn pri" id="cmp-vc-ai" ${vc.busy ? 'disabled' : ''}>${vc.busy ? '…' : (lg === 'en' ? 'Extract with AI' : lg === 'zh' ? 'AI 拆分分支' : 'Tách bằng AI')}</button>
              <button type="button" class="cml-btn" id="cmp-vc-local">${lg === 'en' ? 'Quick split (local)' : lg === 'zh' ? '本地快速拆分' : 'Tách nhanh (không cần AI)'}</button>
              ${vc.status ? `<span class="cml-hint" style="align-self:center">${esc(vc.status)}</span>` : ''}
            </div>
            ${vc.preview.length ? `
              <div style="margin-top:6px">
                <div class="cml-hint" style="margin-bottom:6px"><b>${vc.preview.length}</b> ${lg === 'en' ? 'branches ready to add' : 'nhánh sẵn sàng thêm'} ${vc.source ? `· ${esc(vc.source)}` : ''}</div>
                ${vc.preview.map((b, i) => `
                  <div class="cmp-preview-row">
                    <input type="text" class="cml-input" data-vc-t="${i}" value="${esc(b.text)}">
                    <input type="date" class="cml-input" data-vc-d="${i}" value="${esc(b.dueDate || '')}">
                    <select class="cml-input" data-vc-e="${i}">
                      <option value="low" ${b.energy === 'low' ? 'selected' : ''}>${lg === 'en' ? 'Low' : 'Nhẹ nhàng'}</option>
                      <option value="med" ${b.energy === 'med' ? 'selected' : ''}>${lg === 'en' ? 'Medium' : 'Vừa sức'}</option>
                      <option value="high" ${b.energy === 'high' ? 'selected' : ''}>${lg === 'en' ? 'Deep' : 'Não căng'}</option>
                    </select>
                    <button type="button" class="cml-btn ghost" data-vc-rm="${i}" style="height:34px;padding:0 10px">✕</button>
                  </div>
                `).join('')}
                <div class="cml-row-btns" style="margin-top:10px;justify-content:flex-end">
                  <button type="button" class="cml-btn pri" id="cmp-vc-add">${lg === 'en' ? 'Add branches to map' : 'Thêm vào sơ đồ'}</button>
                </div>
              </div>
            ` : ''}
          </div>
        `;
      }

      function renderEnergy() {
        const lg = LANG();
        const rank = { low: 1, med: 2, high: 3 };
        const lbl = {
          low: lg === 'en' ? 'Light / easy' : lg === 'zh' ? '轻松' : 'Nhẹ nhàng',
          med: lg === 'en' ? 'Medium' : lg === 'zh' ? '适中' : 'Vừa sức',
          high: lg === 'en' ? 'Deep focus' : lg === 'zh' ? '烧脑' : 'Não căng',
        };
        const items = tree.list.filter((n) => n.parentId);
        const shown = en.filter === 'all' ? items : items.filter((n) => rank[meta[n.id]?.energy || 'med'] <= rank[en.filter]);
        return `
          <div class="cml-pane">
            <div class="cml-toolbar">
              <div class="cml-seg" style="display:flex;width:auto">
                <button type="button" class="${en.filter === 'all' ? 'on' : ''}" data-en-f="all">${lg === 'en' ? 'All' : 'Tất cả'}</button>
                <button type="button" class="${en.filter === 'low' ? 'on' : ''}" data-en-f="low">${lg === 'en' ? 'Low battery' : 'Pin yếu (Nhẹ)'}</button>
                <button type="button" class="${en.filter === 'med' ? 'on' : ''}" data-en-f="med">${lg === 'en' ? 'Medium' : 'Pin vừa'}</button>
                <button type="button" class="${en.filter === 'high' ? 'on' : ''}" data-en-f="high">${lg === 'en' ? 'Full battery' : 'Full pin'}</button>
              </div>
              <button type="button" class="cml-btn ${LIVE.energyFilter !== 'all' ? 'on' : ''}" id="cmp-en-apply">${LIVE.energyFilter !== 'all' ? (lg === 'en' ? 'Clear canvas filter' : 'Tắt lọc trên sơ đồ') : (lg === 'en' ? 'Apply to main canvas' : 'Lọc trực tiếp trên sơ đồ chính')}</button>
            </div>
            <p class="cml-hint cml-num">${lg === 'en' ? `Showing ${shown.length} / ${items.length} doable branches right now.` : `Đang hiển thị ${shown.length} / ${items.length} việc vừa sức với mức pin hiện tại.`}</p>
            <div class="cmp-list">
              ${shown.map((n) => {
                const cur = meta[n.id]?.energy || 'med';
                return `
                  <div class="cmp-row">
                    <div>
                      <b style="font-size:13.5px">${esc(n.title)}</b>
                      <div class="cml-hint">${esc(n.path.slice(0, -1).join(' → '))}</div>
                    </div>
                    <div class="cml-seg" style="display:flex;width:auto">
                      <button type="button" class="${cur === 'low' ? 'on' : ''}" data-en-set="${esc(n.id)}|low">${esc(lbl.low)}</button>
                      <button type="button" class="${cur === 'med' ? 'on' : ''}" data-en-set="${esc(n.id)}|med">${esc(lbl.med)}</button>
                      <button type="button" class="${cur === 'high' ? 'on' : ''}" data-en-set="${esc(n.id)}|high">${esc(lbl.high)}</button>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </div>
        `;
      }

      const render = (tab) => {
        if (tab === 'factcheck') return renderFactCheck();
        if (tab === 'maze') return renderMaze();
        if (tab === 'timetravel') return renderTimeTravel();
        if (tab === 'pomodoro') return renderPomodoro();
        if (tab === 'urgency') return renderUrgency();
        if (tab === 'decay') return renderDecay();
        if (tab === 'voice') return renderVoice();
        if (tab === 'energy') return renderEnergy();
        return '';
      };

      const bind = (body, tab) => {
        const mzSz = body.querySelector('#cmp-mz-size');
        if (mzSz) mzSz.onchange = () => { mz.size = mzSz.value; buildMazeRound(); ctx.rerender(); };

        const ttS = body.querySelector('#cmp-tt-slider');
        if (ttS) {
          ttS.oninput = () => {
            tt.step = Number(ttS.value);
            ctx.rerender();
          };
        }
        const pmN = body.querySelector('#cmp-pm-node');
        if (pmN) pmN.onchange = () => { pm.nodeId = pmN.value; };
        const pmC = body.querySelector('#cmp-pm-custom');
        if (pmC) pmC.oninput = () => { pm.minutes = Math.max(1, Math.min(180, Number(pmC.value) || 25)); };

        const ugD = body.querySelector('#cmp-ug-date');
        if (ugD) {
          ugD.onchange = () => {
            updateNodeMeta(ug.selectedId, { due: ugD.value, touchedAt: Date.now() });
            ctx.rerender();
          };
        }

        const dcD = body.querySelector('#cmp-dc-days');
        if (dcD) {
          dcD.oninput = () => {
            dc.days = Number(dcD.value);
            LIVE.decayDays = dc.days;
            const v = body.querySelector('#cmp-dc-days-v');
            if (v) v.textContent = dc.days + 'd';
          };
          dcD.onchange = () => { applyLiveCanvasEffects(); ctx.rerender(); };
        }

        const vcTa = body.querySelector('#cmp-vc-ta');
        if (vcTa) vcTa.oninput = () => { vc.transcript = vcTa.value; };

        const fcTa = body.querySelector('#cmp-fc-ta');
        if (fcTa) fcTa.oninput = () => { fc.customText = fcTa.value; };

        const fcEng = body.querySelector('#cmp-fc-engine');
        if (fcEng) fcEng.onchange = () => { fc.engine = fcEng.value; fc.error = ''; ctx.rerender(); };

        body.querySelectorAll('[data-vc-t]').forEach((el) => {
          el.oninput = () => { vc.preview[Number(el.dataset.vcT)].text = el.value; };
        });
        body.querySelectorAll('[data-vc-d]').forEach((el) => {
          el.onchange = () => { vc.preview[Number(el.dataset.vcD)].dueDate = el.value; };
        });
        body.querySelectorAll('[data-vc-e]').forEach((el) => {
          el.onchange = () => { vc.preview[Number(el.dataset.vcE)].energy = el.value; };
        });
      };

      const handleClick = (t, tab) => {
        // Fact-Check
        const fcs = t.closest('[data-fc-scope]');
        if (fcs) {
          fc.scope = fcs.dataset.fcScope;
          fc.error = '';
          ctx.rerender();
          return true;
        }
        if (t.closest('#cmp-fc-run')) {
          const items = gatherFactCheckItems();
          if (!items.length) {
            fc.error = LANG() === 'en' ? 'Enter at least one item to verify.' : LANG() === 'zh' ? '请至少输入一条内容。' : 'Hãy chọn ô hoặc nhập ít nhất 1 dòng cần kiểm chứng.';
            ctx.rerender();
            return true;
          }
          fc.busy = true;
          fc.error = '';
          fc.usedEngine = '';
          fc.results = [];
          fc.sources = [];
          ctx.rerender();

          const applyFactResults = (itemsList, rawResults, rawSources, checkedAt, engineName) => {
            const byId = new Map(itemsList.map((x) => [x.id, x]));
            const { all, map: hist } = getMapFcHistory();
            let dirtyHist = false;
            fc.checkedAt = checkedAt || todayIso();
            fc.usedEngine = engineName;
            fc.sources = Array.isArray(rawSources)
              ? rawSources.map((s) => ({ url: safeHref(s.url), title: String(s.title || '').trim() })).filter((s) => s.url)
              : [];
            fc.results = rawResults.map((r) => {
              const orig = byId.get(r.id);
              const status = ['correct', 'incorrect', 'outdated', 'unchanged_correct', 'unverified'].includes(r.status) ? r.status : 'unverified';
              if (orig && !orig.isCustom && status !== 'unverified') {
                hist[orig.id] = {
                  status,
                  checkedText: orig.text,
                  checkedAt: fc.checkedAt,
                };
                dirtyHist = true;
              }
              return {
                id: r.id,
                status,
                verdict: String(r.verdict || '').trim(),
                explanation: String(r.explanation || '').trim(),
                suggestedText: String(r.suggestedText || '').trim(),
                freshIdeas: Array.isArray(r.freshIdeas) ? r.freshIdeas.filter(Boolean).slice(0, 4) : [],
                origText: orig ? orig.text : r.id,
                isCustom: orig ? orig.isCustom : true,
                applied: false,
                addedIdeas: {},
              };
            });
            if (dirtyHist) saveFcHistory(all);
          };

          const payloadItems = items.map(({ id, text, note, path, previouslyVerifiedCorrect }) => ({
            id, text, note, path, previouslyVerifiedCorrect,
          }));
          const endpoint = fc.engine === 'gemini' ? '/api/ai/fact-check' : '/api/local/fact-check';

          fetch(endpoint, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              items: payloadItems,
              lang: LANG(),
              today: todayIso(),
            }),
          })
            .then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }))
            .then(async ({ ok, status, data }) => {
              if (ok && Array.isArray(data.results)) {
                let finalResults = data.results;
                let used = fc.engine === 'gemini' ? 'gemini' : 'wiki';
                if (fc.engine === 'auto') {
                  const nanoRes = await tryDeviceNanoRefine(items, data.results, LANG());
                  if (nanoRes && nanoRes.length) {
                    finalResults = nanoRes;
                    used = 'nano+wiki';
                  }
                }
                applyFactResults(items, finalResults, data.sources, data.checkedAt, used);
              } else if (status === 503 && fc.engine === 'gemini') {
                fc.error = LANG() === 'en'
                  ? 'Server AI key is not set. Switch the dropdown to “Free (Wikipedia + Local AI)” to verify with no API key.'
                  : LANG() === 'zh'
                    ? '服务器未配置 AI 密钥。请切换为「免费（维基 + 本地 AI）」免密钥核查。'
                    : 'Máy chủ chưa cấu hình khóa AI — hãy chọn chế độ “Miễn phí (Wikipedia + AI cục bộ)” để kiểm chứng không cần API key.';
              } else {
                fc.error = data.message || (LANG() === 'en' ? 'Fact-check request failed.' : LANG() === 'zh' ? '核查请求失败。' : 'Không kiểm chứng được lúc này, hãy thử lại.');
              }
              fc.busy = false;
              ctx.rerender();
            })
            .catch(() => {
              fc.busy = false;
              fc.error = LANG() === 'en' ? 'Network error calling fact-check.' : LANG() === 'zh' ? '网络错误。' : 'Lỗi mạng khi gọi kiểm chứng.';
              ctx.rerender();
            });
          return true;
        }
        const fcApply = t.closest('[data-fc-apply]');
        if (fcApply) {
          const idx = Number(fcApply.dataset.fcApply);
          const item = fc.results[idx];
          if (item && !item.isCustom && item.suggestedText && typeof find === 'function' && typeof S !== 'undefined' && S && S.root) {
            const live = find(S.root, item.id);
            if (live) {
              if (typeof snap === 'function') snap();
              live.t = item.suggestedText;
              if (typeof save === 'function') save();
              if (typeof render === 'function') render();
              item.origText = item.suggestedText;
              item.applied = true;
              updateNodeMeta(item.id, { touchedAt: Date.now() });
              const { all, map: hist } = getMapFcHistory();
              hist[item.id] = { status: 'correct', checkedText: item.suggestedText, checkedAt: todayIso() };
              saveFcHistory(all);
              const fresh = collectFullTree(160);
              tree.list = fresh.list;
              tree.byId = fresh.byId;
              syncTreeMeta(tree);
              ctx.rerender();
            }
          }
          return true;
        }
        const fcIdea = t.closest('[data-fc-addidea]');
        if (fcIdea) {
          const [ri, ii] = fcIdea.dataset.fcAddidea.split('|').map(Number);
          const item = fc.results[ri];
          const idea = item && item.freshIdeas ? item.freshIdeas[ii] : '';
          if (item && idea && typeof S !== 'undefined' && S && S.root) {
            const parent = (!item.isCustom && typeof find === 'function' ? find(S.root, item.id) : null)
              || (typeof find === 'function' && typeof sel !== 'undefined' ? find(S.root, sel) : null)
              || S.root;
            if (typeof snap === 'function') snap();
            parent.c = Array.isArray(parent.c) ? parent.c : [];
            const node = typeof N === 'function' ? N(idea) : { id: 'n' + Date.now() + Math.floor(Math.random() * 999), t: idea, c: [] };
            parent.c.push(node);
            updateNodeMeta(node.id, { createdAt: Date.now(), touchedAt: Date.now(), due: '', energy: 'med' });
            if (typeof save === 'function') save();
            if (typeof render === 'function') render();
            item.addedIdeas = item.addedIdeas || {};
            item.addedIdeas[ii] = true;
            const fresh = collectFullTree(160);
            tree.list = fresh.list;
            tree.byId = fresh.byId;
            syncTreeMeta(tree);
            ctx.rerender();
          }
          return true;
        }

        // Maze
        if (t.closest('#cmp-mz-new')) { buildMazeRound(); ctx.rerender(); return true; }
        const dir = t.closest('[data-mz-dir]');
        if (dir) { const [dx, dy] = dir.dataset.mzDir.split(',').map(Number); movePlayer(dx, dy); return true; }
        const cell = t.closest('[data-mz-cell]');
        if (cell) {
          const [cx, cy] = cell.dataset.mzCell.split(',').map(Number);
          const dx = cx - mz.player.x;
          const dy = cy - mz.player.y;
          if (Math.abs(dx) + Math.abs(dy) === 1) movePlayer(dx, dy);
          return true;
        }
        const ans = t.closest('[data-mz-ans]');
        if (ans && mz.activeGate) {
          const g = mz.gates[mz.activeGate];
          if (ans.dataset.mzAns === g.riddle.a) {
            g.open = true;
            const [gx, gy] = mz.activeGate.split(',').map(Number);
            mz.player = { x: gx, y: gy };
            mz.activeGate = null;
            mz.score += 100;
            mz.feedback = '';
            playTone(620, 0.14, 'triangle', 0.06);
          } else {
            mz.shields -= 1;
            mz.feedback = LANG() === 'en' ? 'Wrong answer — try again!' : 'Chưa đúng — thử lại nhé!';
            playTone(180, 0.16, 'sawtooth', 0.04);
            if (mz.shields <= 0) { mz.state = 'GAME_OVER'; mz.activeGate = null; }
          }
          ctx.rerender();
          return true;
        }

        // Time-Travel
        const ttm = t.closest('[data-tt-mode]');
        if (ttm) {
          tt.mode = ttm.dataset.ttMode;
          tt.playing = false;
          if (tt.timer) { clearInterval(tt.timer); tt.timer = null; }
          tt.step = tt.mode === 'growth' ? tree.list.length : Math.max(1, getDeadlineDates().length);
          ctx.rerender();
          return true;
        }
        if (t.closest('#cmp-tt-play')) {
          if (tt.playing) {
            tt.playing = false;
            if (tt.timer) { clearInterval(tt.timer); tt.timer = null; }
          } else {
            const maxVal = tt.mode === 'growth' ? tree.list.length : Math.max(1, getDeadlineDates().length);
            if (tt.step >= maxVal) tt.step = 1;
            tt.playing = true;
            tt.timer = setInterval(() => {
              if (tt.step >= maxVal) { tt.playing = false; clearInterval(tt.timer); tt.timer = null; ctx.rerender(); return; }
              tt.step += 1;
              ctx.rerender();
            }, tt.speed);
          }
          ctx.rerender();
          return true;
        }
        if (t.closest('#cmp-tt-canvas')) {
          ctx.close();
          startLiveTimeTravel();
          return true;
        }

        // Pomodoro
        const pmm = t.closest('[data-pm-min]');
        if (pmm) { pm.minutes = Number(pmm.dataset.pmMin); ctx.rerender(); return true; }
        if (t.closest('#cmp-pm-start')) {
          const n = tree.byId[pm.nodeId] || tree.list[0];
          if (n) { ctx.close(); startPomodoroOnCanvas(n.id, n.title, pm.minutes); }
          return true;
        }
        if (t.closest('#cmp-pm-stop')) { stopPomodoro(); ctx.rerender(); return true; }

        // Urgency
        const ugn = t.closest('[data-ug-node]');
        if (ugn) { ug.selectedId = ugn.dataset.ugNode; ctx.rerender(); return true; }
        const ugq = t.closest('[data-ug-q]');
        if (ugq && ug.selectedId) {
          const due = ugq.dataset.ugQ === 'clear' ? '' : addDaysIso(Number(ugq.dataset.ugQ));
          updateNodeMeta(ug.selectedId, { due, touchedAt: Date.now() });
          ctx.rerender();
          return true;
        }

        // Decay
        if (t.closest('#cmp-dc-live')) {
          LIVE.decayOn = !LIVE.decayOn;
          LIVE.decayDays = dc.days;
          applyLiveCanvasEffects();
          ctx.rerender();
          return true;
        }
        if (t.closest('#cmp-dc-sim')) {
          const target = tree.list.find((n) => n.parentId);
          if (target) {
            updateNodeMeta(target.id, { touchedAt: Date.now() - 8 * DAY_MS });
            meta[target.id].touchedAt = Date.now() - 8 * DAY_MS;
            applyLiveCanvasEffects();
            ctx.rerender();
          }
          return true;
        }
        if (t.closest('#cmp-dc-refresh-all')) {
          const now = Date.now();
          tree.list.forEach((n) => { updateNodeMeta(n.id, { touchedAt: now }); meta[n.id].touchedAt = now; });
          applyLiveCanvasEffects();
          ctx.rerender();
          return true;
        }
        const dct = t.closest('[data-dc-touch]');
        if (dct) {
          const now = Date.now();
          updateNodeMeta(dct.dataset.dcTouch, { touchedAt: now });
          meta[dct.dataset.dcTouch].touchedAt = now;
          applyLiveCanvasEffects();
          ctx.rerender();
          return true;
        }
        const dcd = t.closest('[data-dc-due]');
        if (dcd) {
          const d = addDaysIso(1);
          updateNodeMeta(dcd.dataset.dcDue, { due: d, touchedAt: Date.now() });
          meta[dcd.dataset.dcDue].due = d;
          meta[dcd.dataset.dcDue].touchedAt = Date.now();
          applyLiveCanvasEffects();
          ctx.rerender();
          return true;
        }
        const dcdel = t.closest('[data-dc-del]');
        if (dcdel && typeof S !== 'undefined' && S && S.root) {
          const targetId = dcdel.dataset.dcDel;
          const removeFrom = (node) => {
            if (!node || !Array.isArray(node.c)) return false;
            const idx = node.c.findIndex((c) => String(c.id) === String(targetId));
            if (idx >= 0) { node.c.splice(idx, 1); return true; }
            return node.c.some(removeFrom);
          };
          if (typeof snap === 'function') snap();
          if (removeFrom(S.root)) {
            if (typeof save === 'function') save();
            if (typeof render === 'function') render();
            const fresh = collectFullTree(160);
            tree.list = fresh.list;
            tree.byId = fresh.byId;
            ctx.rerender();
          }
          return true;
        }

        // Voice
        if (t.closest('#cmp-vc-mic')) {
          const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SR) return true;
          if (vc.recording) {
            try { vc.recObj?.stop(); } catch (_e) {}
            vc.recording = false;
            if (vc.recTimer) { clearInterval(vc.recTimer); vc.recTimer = null; }
            ctx.rerender();
          } else {
            const rec = new SR();
            rec.lang = LANG() === 'en' ? 'en-US' : LANG() === 'zh' ? 'zh-CN' : 'vi-VN';
            rec.continuous = true;
            rec.interimResults = true;
            let base = vc.transcript ? vc.transcript + ' ' : '';
            rec.onresult = (ev) => {
              let txt = '';
              for (let i = 0; i < ev.results.length; i++) txt += ev.results[i][0].transcript + ' ';
              vc.transcript = (base + txt).trim();
              const ta = document.getElementById('cmp-vc-ta');
              if (ta) ta.value = vc.transcript;
            };
            rec.onerror = () => {
              vc.recording = false;
              vc.status = LANG() === 'en' ? 'Mic error or permission denied.' : 'Không truy cập được micro.';
              if (vc.recTimer) { clearInterval(vc.recTimer); vc.recTimer = null; }
              ctx.rerender();
            };
            rec.onend = () => {
              vc.recording = false;
              if (vc.recTimer) { clearInterval(vc.recTimer); vc.recTimer = null; }
              ctx.rerender();
            };
            vc.recObj = rec;
            vc.recording = true;
            vc.countdown = 15;
            rec.start();
            vc.recTimer = setInterval(() => {
              vc.countdown -= 1;
              if (vc.countdown <= 0) { try { rec.stop(); } catch (_e) {} }
              else ctx.rerender();
            }, 1000);
            ctx.rerender();
          }
          return true;
        }
        if (t.closest('#cmp-vc-local')) {
          vc.preview = localParseVoice(vc.transcript);
          vc.source = LANG() === 'en' ? 'Local parser' : 'Tách tại máy';
          vc.status = vc.preview.length ? '' : (LANG() === 'en' ? 'Enter a sentence first.' : 'Hãy nói hoặc gõ câu trước.');
          ctx.rerender();
          return true;
        }
        if (t.closest('#cmp-vc-ai')) {
          if (!vc.transcript.trim()) {
            vc.status = LANG() === 'en' ? 'Speak or type something first.' : 'Hãy nói hoặc gõ nội dung trước.';
            ctx.rerender();
            return true;
          }
          vc.busy = true;
          vc.status = '';
          ctx.rerender();
          const parentNode = (typeof find === 'function' && typeof S !== 'undefined' && S && S.root) ? (find(S.root, sel) || S.root) : null;
          fetch('/api/ai/voice-branches', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              transcript: vc.transcript,
              lang: LANG(),
              today: todayIso(),
              parentTitle: parentNode ? parentNode.t : '',
            }),
          })
            .then(async (r) => ({ ok: r.ok, status: r.status, data: await r.json().catch(() => ({})) }))
            .then(({ ok, status, data }) => {
              vc.busy = false;
              if (ok && Array.isArray(data.branches)) {
                vc.preview = data.branches;
                vc.source = 'Gemini AI';
                vc.status = data.branches.length ? '' : (LANG() === 'en' ? 'No branches found.' : 'Chưa tách được nhánh nào.');
              } else if (status === 503) {
                vc.status = LANG() === 'en'
                  ? 'Server AI key is not set. Use “Quick split (local)” right next to it.'
                  : 'Chưa cấu hình AI trên máy chủ — bạn có thể bấm “Tách nhanh (không cần AI)” bên cạnh.';
              } else {
                vc.status = data.message || (LANG() === 'en' ? 'AI request failed.' : 'Không gọi được AI lúc này.');
              }
              ctx.rerender();
            })
            .catch(() => {
              vc.busy = false;
              vc.status = LANG() === 'en' ? 'Network error calling AI.' : 'Lỗi mạng khi gọi AI.';
              ctx.rerender();
            });
          return true;
        }
        const vcRm = t.closest('[data-vc-rm]');
        if (vcRm) { vc.preview.splice(Number(vcRm.dataset.vcRm), 1); ctx.rerender(); return true; }
        if (t.closest('#cmp-vc-add')) {
          if (!vc.preview.length || typeof S === 'undefined' || !S || !S.root) return true;
          const target = (typeof find === 'function' ? find(S.root, sel) : null) || S.root;
          if (typeof snap === 'function') snap();
          target.c = Array.isArray(target.c) ? target.c : [];
          vc.preview.forEach((b) => {
            if (!b.text || !b.text.trim()) return;
            const node = typeof N === 'function' ? N(b.text.trim()) : { id: 'n' + Date.now() + Math.floor(Math.random() * 999), t: b.text.trim(), c: [] };
            if (b.note) node.note = b.note;
            if (b.dueDate) node.due = b.dueDate;
            target.c.push(node);
            updateNodeMeta(node.id, { createdAt: Date.now(), touchedAt: Date.now(), due: b.dueDate || '', energy: b.energy || 'med' });
          });
          if (typeof save === 'function') save();
          if (typeof render === 'function') render();
          vc.preview = [];
          vc.transcript = '';
          vc.status = LANG() === 'en' ? 'Added to mind map!' : 'Đã thêm nhánh mới vào sơ đồ!';
          const fresh = collectFullTree(160);
          tree.list = fresh.list;
          tree.byId = fresh.byId;
          syncTreeMeta(tree);
          ctx.rerender();
          return true;
        }

        // Energy
        const enf = t.closest('[data-en-f]');
        if (enf) {
          en.filter = enf.dataset.enF;
          if (LIVE.energyFilter !== 'all') {
            LIVE.energyFilter = en.filter;
            showLiveEnergyBar();
            applyLiveCanvasEffects();
          }
          ctx.rerender();
          return true;
        }
        const ens = t.closest('[data-en-set]');
        if (ens) {
          const [nid, val] = ens.dataset.enSet.split('|');
          updateNodeMeta(nid, { energy: val, touchedAt: Date.now() });
          meta[nid].energy = val;
          applyLiveCanvasEffects();
          ctx.rerender();
          return true;
        }
        if (t.closest('#cmp-en-apply')) {
          LIVE.energyFilter = LIVE.energyFilter === 'all' ? (en.filter === 'all' ? 'low' : en.filter) : 'all';
          en.filter = LIVE.energyFilter;
          showLiveEnergyBar();
          applyLiveCanvasEffects();
          ctx.rerender();
          return true;
        }

        return false;
      };

      return { render, bind, handleClick, stopTimers: stopProTimers, cleanup };
    },
  };

  // Hook window.cmSync safely for persistent live canvas effects
  function hookCanvas() {
    injectProStyles();
    const prev = window.cmSync;
    window.cmSync = function () {
      if (typeof prev === 'function') { try { prev.apply(this, arguments); } catch (_e) {} }
      applyLiveCanvasEffects();
      positionFocusBadge();
    };
    window.addEventListener('resize', positionFocusBadge);
    window.addEventListener('wheel', () => requestAnimationFrame(positionFocusBadge), { passive: true });
    window.addEventListener('keydown', (e) => { if (e.key === 'Escape' && LIVE.focusNodeId) stopPomodoro(); });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hookCanvas);
  else hookCanvas();
})();
