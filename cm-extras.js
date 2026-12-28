/* ClockMind Extras — Part 1: Core, Flashcards & Quiz Sets (Manual + Local AI + Optional Gemini) */
(function () {
  'use strict';

  const LANG = () => (window.__LANG === 'en' || window.__LANG === 'zh' ? window.__LANG : 'vi');

  // Compact UI string helper (VI primary as requested, full EN/ZH support)
  const T_MAP = {
    done: { vi: 'Xong', en: 'Done', zh: '完成' },
    cancel: { vi: 'Hủy', en: 'Cancel', zh: '取消' },
    close: { vi: 'Đóng', en: 'Close', zh: '关闭' },
    back: { vi: 'Quay lại', en: 'Back', zh: '返回' },
    save: { vi: 'Lưu', en: 'Save', zh: '保存' },
    del: { vi: 'Xóa', en: 'Delete', zh: '删除' },
    edit: { vi: 'Sửa', en: 'Edit', zh: '编辑' },
    sureTitle: { vi: 'Bạn có chắc chắn?', en: 'Are you sure?', zh: '你确定吗？' },
    yesContinue: { vi: 'Chắc chắn', en: 'Yes, continue', zh: '确定' },
    stayHere: { vi: 'Ở lại', en: 'Stay', zh: '留下' },
    // Flashcards
    fcTitle: { vi: 'Flashcard', en: 'Flashcards', zh: '闪卡' },
    fcNewDeck: { vi: 'Tạo bộ thẻ mới', en: 'New deck', zh: '新建卡组' },
    fcFromMap: { vi: 'Tạo từ sơ đồ này', en: 'From current map', zh: '从当前导图生成' },
    fcDeckName: { vi: 'Tên bộ flashcard', en: 'Deck name', zh: '卡组名称' },
    fcAddCard: { vi: 'Thêm thẻ mới', en: 'Add new card', zh: '添加新卡片' },
    fcFront: { vi: 'Mặt trước', en: 'Front', zh: '正面' },
    fcBack: { vi: 'Mặt sau', en: 'Back', zh: '背面' },
    fcStudy: { vi: 'Học ngay', en: 'Study', zh: '开始学习' },
    fcFlipHint: { vi: 'Nhấp vào thẻ hoặc nhấn phím Space để lật', en: 'Click card or press Space to flip', zh: '点击卡片或按空格键翻转' },
    fcShuffle: { vi: 'Trộn thẻ', en: 'Shuffle', zh: '打乱' },
    fcKnown: { vi: 'Đã nhớ', en: 'Got it', zh: '已记住' },
    fcAgain: { vi: 'Cần ôn lại', en: 'Review again', zh: '需复习' },
    fcPrev: { vi: 'Trước', en: 'Prev', zh: '上一张' },
    fcNext: { vi: 'Sau', en: 'Next', zh: '下一张' },
    fcEmpty: { vi: 'Chưa có bộ flashcard nào. Hãy tạo bộ đầu tiên!', en: 'No flashcard decks yet. Create your first one!', zh: '还没有闪卡组，先创建一个吧！' },
    fcAllDone: { vi: 'Hoàn thành lượt học!', en: 'Session complete!', zh: '本轮学习完成！' },
    fcReviewOnly: { vi: 'Ôn thẻ chưa nhớ', en: 'Review missed', zh: '只复习未记住' },
    fcRestart: { vi: 'Học lại từ đầu', en: 'Restart all', zh: '重新开始' },
    fcCards: { vi: 'thẻ', en: 'cards', zh: '张卡片' },
    // Quiz
    qTitle: { vi: 'Bộ câu hỏi', en: 'Quiz Sets', zh: '题库练习' },
    qChoiceManual: { vi: 'Tự tạo riêng', en: 'Create manually', zh: '手动创建' },
    qChoiceManualDesc: { vi: 'Tự nhập câu hỏi, đáp án đúng/sai theo 4 dạng: trắc nghiệm, đúng sai, trả lời ngắn, tự luận.', en: 'Author questions & answer keys across 4 types: MCQ, True/False, Short Answer, Essay.', zh: '自定义题目和答案，支持选择、判断、简答和论述四种题型。' },
    qChoiceAI: { vi: 'Tạo bằng AI', en: 'Generate with AI', zh: 'AI 智能出题' },
    qChoiceAIDesc: { vi: 'Tự động dựa trên sơ đồ tư duy & ghi chú để tạo bộ câu hỏi. Không bắt buộc API key!', en: 'Automatically builds a quiz from your mind map & notes. No API key required!', zh: '根据导图和笔记自动生成题库，无需强制 API Key！' },
    qSavedSets: { vi: 'Các bộ câu hỏi đã lưu', en: 'Saved quiz sets', zh: '已保存的题库' },
    qEmpty: { vi: 'Chưa có bộ câu hỏi nào.', en: 'No quiz sets yet.', zh: '还没有题库。' },
    qSetName: { vi: 'Tên bộ câu hỏi', en: 'Quiz set name', zh: '题库名称' },
    qTypeMcq: { vi: 'Trắc nghiệm', en: 'Multiple Choice', zh: '选择题' },
    qTypeTf: { vi: 'Đúng / Sai', en: 'True / False', zh: '判断题' },
    qTypeShort: { vi: 'Trả lời ngắn', en: 'Short Answer', zh: '简答题' },
    qTypeEssay: { vi: 'Tự luận', en: 'Essay', zh: '论述题' },
    qWarnSwitch: { vi: 'Bạn đang nhập dở câu hỏi hiện tại. Đổi sang dạng câu hỏi khác sẽ xóa nội dung đang nhập. Bạn có chắc chắn?', en: 'You have unsaved input in the current question. Switching types will discard it. Are you sure?', zh: '当前题目有未保存的输入，切换题型将丢失正在输入的内容。确定继续吗？' },
    qWarnExit: { vi: 'Bạn đang tạo dở bộ câu hỏi và có nội dung chưa lưu. Thoát giữa chừng có thể mất dữ liệu đang nhập. Bạn có chắc chắn?', en: 'You have unsaved changes in this quiz set. Leaving now may lose your edits. Are you sure?', zh: '当前题库有未保存的更改，中途退出可能会丢失输入。确定退出吗？' },
    qTrue: { vi: 'Đúng', en: 'True', zh: '正确' },
    qFalse: { vi: 'Sai', en: 'False', zh: '错误' },
    qAddQ: { vi: 'Lưu câu hỏi này', en: 'Add question', zh: '保存此题' },
    qUpdateQ: { vi: 'Cập nhật câu hỏi', en: 'Update question', zh: '更新此题' },
    qResetForm: { vi: 'Làm mới ô nhập', en: 'Clear form', zh: '清空输入' },
    qTake: { vi: 'Làm bài', en: 'Take quiz', zh: '开始答题' },
    qSubmit: { vi: 'Nộp bài & đối chiếu', en: 'Submit & check', zh: '提交并核对答案' },
    qRetry: { vi: 'Làm lại', en: 'Retry', zh: '重做' },
    qRetryWrong: { vi: 'Làm lại câu sai', en: 'Retry missed', zh: '重做错题' },
    qGenBtn: { vi: 'Tạo bộ câu hỏi', en: 'Generate quiz', zh: '生成题库' },
    qTotal: { vi: 'Tổng số câu', en: 'Total questions', zh: '总题数' },
    qQuestions: { vi: 'câu', en: 'questions', zh: '题' },
    qSrcLocal: { vi: 'AI cục bộ (Không cần API key)', en: 'Smart Local AI (No API key)', zh: '本地智能 AI（无需 API Key）' },
    qSrcGemini: { vi: 'Gemini AI (Máy chủ)', en: 'Gemini AI (Server)', zh: 'Gemini AI（服务端）' },
  };
  const tr = (k) => (T_MAP[k] && T_MAP[k][LANG()]) || (T_MAP[k] && T_MAP[k].vi) || k;

  const escHtml = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (m) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[m]));

  // Safe storage bridge using ClockMind's IndexedDB engine (`cmGet`/`cmSet`) + localStorage fallback
  function xGet(key, fallback) {
    try {
      let raw = null;
      if (typeof cmGet === 'function') raw = cmGet(key);
      if (raw == null) raw = localStorage.getItem(key);
      if (raw == null) return fallback;
      const val = JSON.parse(raw);
      return val == null ? fallback : val;
    } catch (_e) {
      return fallback;
    }
  }
  function xSet(key, value) {
    try {
      const str = JSON.stringify(value);
      if (typeof cmSet === 'function') cmSet(key, str);
      try { localStorage.setItem(key, str); } catch (_e) { /* quota fallback handled by IDB */ }
      return true;
    } catch (_e) {
      return false;
    }
  }

  function makeId(prefix) {
    return prefix + '_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7);
  }

  // Toast
  let toastTimer = null;
  function xToast(msg) {
    let el = document.getElementById('cmx-toast');
    if (!el) {
      el = document.createElement('div');
      el.id = 'cmx-toast';
      document.body.appendChild(el);
    }
    el.textContent = msg;
    el.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove('show'), 2500);
  }

  // Custom modal factory & confirm dialog (no window.confirm/alert)
  function createOverlay(id, topLayer) {
    let el = document.getElementById(id);
    if (!el) {
      el = document.createElement('div');
      el.id = id;
      el.className = 'cmx-overlay' + (topLayer ? ' top-layer' : '');
      el.setAttribute('role', 'dialog');
      el.setAttribute('aria-modal', 'true');
      document.body.appendChild(el);
    }
    return el;
  }

  function xConfirm(message, opts = {}) {
    return new Promise((resolve) => {
      const ov = createOverlay('cmx-confirm-ov', true);
      ov.innerHTML = `
        <div class="cmx-dialog sm">
          <div class="cmx-hd"><h3>⚠️ ${escHtml(opts.title || tr('sureTitle'))}</h3></div>
          <div class="cmx-bd"><p style="margin:0;line-height:1.55;font-size:14.5px">${escHtml(message)}</p></div>
          <div class="cmx-ft">
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn" data-cx="0">${escHtml(opts.cancelText || tr('stayHere'))}</button>
            <button type="button" class="cmx-btn ${opts.danger ? 'danger-solid' : 'pri'}" data-cx="1">${escHtml(opts.okText || tr('yesContinue'))}</button>
          </div>
        </div>`;
      const finish = (v) => {
        ov.classList.remove('open');
        ov.onclick = null;
        document.removeEventListener('keydown', onKey, true);
        resolve(v);
      };
      const onKey = (e) => {
        if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); finish(false); }
        if (e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); finish(true); }
      };
      ov.onclick = (e) => {
        const b = e.target.closest('[data-cx]');
        if (b) finish(b.dataset.cx === '1');
        else if (e.target === ov) finish(false);
      };
      document.addEventListener('keydown', onKey, true);
      ov.classList.add('open');
    });
  }

  // Mind map node extraction helper (works on current S.root or arbitrary doc root)
  function extractMapData(docRoot, docName) {
    const nodes = [];
    const lines = [];
    function walk(n, depth, parentText, pathArr) {
      if (!n || typeof n !== 'object') return;
      const text = String(n.t || '').trim();
      const note = String(n.note || '').trim();
      const lb = String(n.lb || '').trim();
      const imp = n.imp || '';
      const curPath = text ? pathArr.concat([text]) : pathArr;
      if (text) {
        nodes.push({
          id: n.id,
          text,
          note,
          label: lb,
          url: n.url || '',
          imp,
          depth,
          parent: parentText,
          path: curPath.join(' › '),
          children: Array.isArray(n.c) ? n.c.map((c) => String(c.t || '').trim()).filter(Boolean) : [],
        });
        const pad = '  '.repeat(Math.min(depth, 6));
        const extra = [];
        if (lb) extra.push(`[${lb}]`);
        if (imp) extra.push(`[importance:${imp}]`);
        if (note) extra.push(`— Note: ${note}`);
        lines.push(`${pad}- ${text} ${extra.join(' ')}`.trimEnd());
      }
      if (Array.isArray(n.c)) n.c.forEach((c) => walk(c, depth + 1, text, curPath));
    }
    walk(docRoot, 0, '', []);
    return {
      title: docName || (docRoot && docRoot.t) || 'Mind map',
      nodes,
      contextText: lines.join('\n'),
    };
  }

  function getCurrentMapData() {
    if (typeof S === 'undefined' || !S || !S.root) return { title: 'ClockMind', nodes: [], contextText: '' };
    return extractMapData(S.root, S.root.t);
  }

  // Expose shared helpers for cm-extras-ui.js
  window.__CMX = {
    LANG, tr, escHtml, xGet, xSet, makeId, xToast, xConfirm, createOverlay,
    extractMapData, getCurrentMapData,
  };

  // =========================================================================
  // FEATURE 1: FLASHCARDS
  // =========================================================================
  const FC_KEY = 'cmx-flashcards-v1';
  let fcDecks = [];
  let fcState = { view: 'list', deckId: null, draft: null, dirty: false, study: null };

  function loadFc() {
    const raw = xGet(FC_KEY, []);
    fcDecks = Array.isArray(raw) ? raw : [];
  }
  function saveFc() {
    xSet(FC_KEY, fcDecks);
  }

  function openFlashcards(opts = {}) {
    loadFc();
    const ov = createOverlay('cmx-fc-ov');
    if (opts.customNodes && opts.customNodes.length) {
      createDeckFromNodes(opts.customTitle || 'Flashcards', opts.customNodes);
      return;
    }
    fcState = { view: 'list', deckId: opts.deckId || null, draft: null, dirty: false, study: null };
    if (opts.deckId && fcDecks.some((d) => d.id === opts.deckId)) {
      startFcStudy(opts.deckId);
    } else {
      renderFc();
    }
    ov.classList.add('open');
  }

  function closeFc(force) {
    const ov = document.getElementById('cmx-fc-ov');
    if (!ov) return;
    if (!force && fcState.view === 'edit' && fcState.dirty) {
      xConfirm(LANG() === 'vi'
        ? 'Bạn có thẻ flashcard chưa lưu. Thoát mà không lưu?'
        : 'You have unsaved flashcards. Leave without saving?', { danger: true }
      ).then((ok) => { if (ok) { fcState.dirty = false; ov.classList.remove('open'); } });
      return;
    }
    ov.classList.remove('open');
  }

  function createDeckFromNodes(title, nodes) {
    const cards = [];
    const seen = new Set();
    nodes.forEach((n) => {
      if (n.depth === 0 && nodes.length > 1) return;
      const frontText = String(n.text || '').trim();
      if (!frontText) return;
      const key = frontText.toLowerCase();
      if (seen.has(key)) return;
      if (n.note && String(n.note).trim()) {
        seen.add(key);
        cards.push({ id: makeId('c'), front: frontText, back: String(n.note).trim(), status: '' });
      } else if (n.children && n.children.length) {
        seen.add(key);
        cards.push({
          id: makeId('c'),
          front: frontText,
          back: n.children.map((c) => '• ' + String(c).trim()).join('\n'),
          status: '',
        });
      } else if (n.parent) {
        const backVal = n.label ? `${n.label}: ${n.parent}` : String(n.parent).trim();
        if (backVal) {
          seen.add(key);
          cards.push({ id: makeId('c'), front: frontText, back: backVal, status: '' });
        }
      }
    });
    if (!cards.length) {
      cards.push({ id: makeId('c'), front: '', back: '', status: '' });
    }
    fcState = {
      view: 'edit',
      deckId: null,
      dirty: true,
      draft: {
        id: makeId('fc'),
        name: title || 'Flashcards',
        cards,
        updated: Date.now(),
      },
      study: null,
    };
    const ov = createOverlay('cmx-fc-ov');
    ov.classList.add('open');
    renderFc();
  }

  function startFcStudy(deckId, onlyReview) {
    const deck = fcDecks.find((d) => d.id === deckId);
    if (!deck || !deck.cards.length) {
      xToast(LANG() === 'vi' ? 'Bộ thẻ chưa có thẻ nào!' : 'This deck has no cards!');
      return;
    }
    let indices = deck.cards.map((_, i) => i);
    if (onlyReview) {
      const rev = indices.filter((i) => deck.cards[i].status !== 'known');
      if (rev.length) indices = rev;
    }
    fcState = {
      view: 'study',
      deckId,
      draft: null,
      dirty: false,
      study: { order: indices, pos: 0, flipped: false, finished: false, shuffled: false },
    };
    renderFc();
  }

  function flipFcCard() {
    const st = fcState.study;
    if (!st || st.finished) return;
    st.flipped = !st.flipped;
    const cardEl = document.querySelector('#cmx-fc-ov .cmx-fc-card');
    if (cardEl) cardEl.classList.toggle('flipped', st.flipped);
  }

  function moveFcCard(delta) {
    const st = fcState.study;
    if (!st) return;
    if (st.finished && delta < 0) {
      st.finished = false;
      st.pos = st.order.length - 1;
      st.flipped = false;
      renderFc();
      return;
    }
    const next = st.pos + delta;
    if (next < 0) return;
    if (next >= st.order.length) {
      st.finished = true;
      renderFc();
      return;
    }
    st.pos = next;
    st.flipped = false;
    renderFc();
  }

  function markFcCard(status) {
    const deck = fcDecks.find((d) => d.id === fcState.deckId);
    const st = fcState.study;
    if (!deck || !st || st.finished) return;
    const card = deck.cards[st.order[st.pos]];
    if (card) {
      card.status = status;
      deck.updated = Date.now();
      saveFc();
    }
    moveFcCard(1);
  }

  function renderFc() {
    const ov = createOverlay('cmx-fc-ov');
    if (fcState.view === 'list') {
      const hasMap = getCurrentMapData().nodes.length > 0;
      const cardsHtml = fcDecks.length
        ? `<div class="cmx-grid">${fcDecks.map((d) => {
            const known = (d.cards || []).filter((c) => c.status === 'known').length;
            return `
              <div class="cmx-card">
                <div class="cmx-row" style="justify-content:space-between;flex-wrap:nowrap">
                  <b style="font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(d.name)}</b>
                  <span class="cmx-badge acc">${(d.cards || []).length} ${tr('fcCards')}</span>
                </div>
                <div style="font-size:12.5px;color:var(--mute)">
                  ${LANG() === 'vi' ? `Đã nhớ: ${known}/${(d.cards || []).length}` : `Mastered: ${known}/${(d.cards || []).length}`}
                </div>
                <div class="cmx-row" style="margin-top:auto;padding-top:4px">
                  <button type="button" class="cmx-btn pri sm" data-fc-study="${escHtml(d.id)}">▶ ${tr('fcStudy')}</button>
                  <button type="button" class="cmx-btn sm" data-fc-edit="${escHtml(d.id)}">✎ ${tr('edit')}</button>
                  <button type="button" class="cmx-btn danger sm icon" data-fc-del="${escHtml(d.id)}" title="${tr('del')}">🗑</button>
                </div>
              </div>`;
          }).join('')}</div>`
        : `<div class="cmx-empty"><div class="ico">🗂️</div><p>${tr('fcEmpty')}</p><button type="button" class="cmx-btn pri" data-fc-new>＋ ${tr('fcNewDeck')}</button></div>`;

      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div>
              <h3>🗂️ ${tr('fcTitle')}</h3>
              <div class="cmx-hd-sub">${tr('fcFlipHint')}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-fc-close>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-row" style="margin-bottom:16px">
              <button type="button" class="cmx-btn pri" data-fc-new>＋ ${tr('fcNewDeck')}</button>
              ${hasMap ? `<button type="button" class="cmx-btn" data-fc-from-map>✨ ${tr('fcFromMap')}</button>` : ''}
            </div>
            ${cardsHtml}
          </div>
        </div>`;
    } else if (fcState.view === 'edit') {
      const dr = fcState.draft;
      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div>
              <h3>✎ ${escHtml(dr.id && fcDecks.some((d) => d.id === dr.id) ? tr('edit') + ' ' + tr('fcTitle') : tr('fcNewDeck'))}</h3>
              <div class="cmx-hd-sub">${dr.cards.length} ${tr('fcCards')}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-fc-back>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-field">
              <label>${tr('fcDeckName')}</label>
              <input type="text" class="cmx-inp" id="cmx-fc-name" value="${escHtml(dr.name)}" placeholder="VD: Từ vựng chương 1, Công thức Toán...">
            </div>
            <div class="cmx-fc-editor-list" id="cmx-fc-rows">
              ${dr.cards.map((c, idx) => `
                <div class="cmx-fc-edit-row" data-fc-row="${idx}">
                  <div class="cmx-fc-num">${idx + 1}</div>
                  <div>
                    <textarea class="cmx-ta" rows="2" data-fc-f="${idx}" placeholder="${tr('fcFront')}...">${escHtml(c.front)}</textarea>
                  </div>
                  <div>
                    <textarea class="cmx-ta" rows="2" data-fc-b="${idx}" placeholder="${tr('fcBack')}...">${escHtml(c.back)}</textarea>
                  </div>
                  <button type="button" class="cmx-btn danger sm icon" data-fc-rm="${idx}" title="${tr('del')}">🗑</button>
                </div>`).join('')}
            </div>
            <div style="margin-top:14px">
              <button type="button" class="cmx-btn" data-fc-add style="width:100%;border-style:dashed;padding:12px">＋ ${tr('fcAddCard')}</button>
            </div>
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn" data-fc-back>← ${tr('back')}</button>
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn" data-fc-add>＋ ${tr('fcAddCard')}</button>
            <button type="button" class="cmx-btn ok" data-fc-save>✓ ${tr('done')}</button>
          </div>
        </div>`;
    } else if (fcState.view === 'study') {
      const deck = fcDecks.find((d) => d.id === fcState.deckId);
      const st = fcState.study;
      if (!deck || !st) { fcState.view = 'list'; return renderFc(); }
      const knownAll = deck.cards.filter((c) => c.status === 'known').length;
      const pct = st.finished ? 100 : Math.round(((st.pos + 1) / st.order.length) * 100);
      if (st.finished) {
        const missed = deck.cards.length - knownAll;
        ov.innerHTML = `
          <div class="cmx-dialog md">
            <div class="cmx-hd">
              <h3>🎉 ${escHtml(deck.name)}</h3>
              <button type="button" class="cmx-btn ghost icon" data-fc-close>✕</button>
            </div>
            <div class="cmx-bd" style="text-align:center;padding:30px 24px">
              <div style="font-size:50px;margin-bottom:10px">🏆</div>
              <h2 style="margin:0 0 8px">${tr('fcAllDone')}</h2>
              <p style="color:var(--mute);margin:0 0 20px">
                ${LANG() === 'vi'
                  ? `Đã nhớ: ${knownAll} / ${deck.cards.length} thẻ · Cần ôn lại: ${missed} thẻ`
                  : `Mastered: ${knownAll} / ${deck.cards.length} · To review: ${missed}`}
              </p>
              <div class="cmx-row" style="justify-content:center">
                ${missed > 0 ? `<button type="button" class="cmx-btn warn" data-fc-study-rev>↻ ${tr('fcReviewOnly')} (${missed})</button>` : ''}
                <button type="button" class="cmx-btn pri" data-fc-study-all>↺ ${tr('fcRestart')}</button>
                <button type="button" class="cmx-btn" data-fc-list>← ${tr('back')}</button>
              </div>
            </div>
          </div>`;
        return;
      }
      const card = deck.cards[st.order[st.pos]];
      const stBadge = card.status === 'known'
        ? `<span class="cmx-badge ok">✅ ${tr('fcKnown')}</span>`
        : card.status === 'again'
        ? `<span class="cmx-badge warn">🔁 ${tr('fcAgain')}</span>`
        : '';
      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div>
              <h3>🗂️ ${escHtml(deck.name)}</h3>
              <div class="cmx-hd-sub">${st.pos + 1} / ${st.order.length} · ${LANG() === 'vi' ? 'Đã nhớ' : 'Mastered'}: ${knownAll}/${deck.cards.length}</div>
            </div>
            <div class="cmx-row">
              <button type="button" class="cmx-btn sm ${st.shuffled ? 'pri' : ''}" data-fc-shuf>🔀 ${tr('fcShuffle')}</button>
              <button type="button" class="cmx-btn sm" data-fc-edit="${escHtml(deck.id)}">✎ ${tr('edit')}</button>
              <button type="button" class="cmx-btn ghost icon" data-fc-close>✕</button>
            </div>
          </div>
          <div class="cmx-bd">
            <div class="cmx-fc-stage">
              <div class="cmx-fc-progress"><div style="width:${pct}%"></div></div>
              <div class="cmx-fc-scene" data-fc-flip role="button" tabindex="0" aria-label="Flip flashcard">
                <div class="cmx-fc-card ${st.flipped ? 'flipped' : ''}">
                  <div class="cmx-fc-face front">
                    <span class="cmx-fc-label">${tr('fcFront')}</span>
                    <span class="cmx-fc-status-tag">${stBadge}</span>
                    <div class="cmx-fc-text">${escHtml(card.front || '—')}</div>
                    <span class="cmx-fc-hint">${tr('fcFlipHint')}</span>
                  </div>
                  <div class="cmx-fc-face back">
                    <span class="cmx-fc-label">${tr('fcBack')}</span>
                    <span class="cmx-fc-status-tag">${stBadge}</span>
                    <div class="cmx-fc-text">${escHtml(card.back || '—')}</div>
                    <span class="cmx-fc-hint">${tr('fcFlipHint')}</span>
                  </div>
                </div>
              </div>
              <div class="cmx-row" style="justify-content:center;width:100%;margin-top:4px">
                <button type="button" class="cmx-btn" data-fc-nav="-1" ${st.pos === 0 ? 'disabled' : ''}>← ${tr('fcPrev')}</button>
                <button type="button" class="cmx-btn warn" data-fc-mark="again">🔁 ${tr('fcAgain')}</button>
                <button type="button" class="cmx-btn ok" data-fc-mark="known">✅ ${tr('fcKnown')}</button>
                <button type="button" class="cmx-btn" data-fc-nav="1">${tr('fcNext')} →</button>
              </div>
            </div>
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn" data-fc-list>← ${tr('back')}</button>
            <span style="font-size:12px;color:var(--mute)">Space: Lật thẻ · ← / →: Chuyển thẻ · 1: Cần ôn · 2: Đã nhớ</span>
            <span class="cmx-spacer"></span>
          </div>
        </div>`;
    }
  }

  function bindFcEvents() {
    const ov = createOverlay('cmx-fc-ov');
    ov.addEventListener('input', (e) => {
      if (fcState.view !== 'edit' || !fcState.draft) return;
      if (e.target.id === 'cmx-fc-name') {
        fcState.draft.name = e.target.value;
        fcState.dirty = true;
      } else if (e.target.dataset.fcF != null) {
        fcState.draft.cards[+e.target.dataset.fcF].front = e.target.value;
        fcState.dirty = true;
      } else if (e.target.dataset.fcB != null) {
        fcState.draft.cards[+e.target.dataset.fcB].back = e.target.value;
        fcState.dirty = true;
      }
    });
    ov.addEventListener('click', (e) => {
      const t = e.target;
      if (t === ov) return closeFc(false);
      if (t.closest('[data-fc-close]')) return closeFc(false);
      if (t.closest('[data-fc-list]')) { fcState.view = 'list'; return renderFc(); }
      if (t.closest('[data-fc-new]')) {
        fcState = {
          view: 'edit', deckId: null, dirty: false, study: null,
          draft: { id: makeId('fc'), name: LANG() === 'vi' ? 'Bộ thẻ mới' : 'New Deck', cards: [{ id: makeId('c'), front: '', back: '', status: '' }], updated: Date.now() },
        };
        return renderFc();
      }
      if (t.closest('[data-fc-from-map]')) {
        const md = getCurrentMapData();
        return createDeckFromNodes(md.title + ' — Flashcards', md.nodes);
      }
      const stBtn = t.closest('[data-fc-study]');
      if (stBtn) return startFcStudy(stBtn.dataset.fcStudy, false);
      if (t.closest('[data-fc-study-rev]')) return startFcStudy(fcState.deckId, true);
      if (t.closest('[data-fc-study-all]')) return startFcStudy(fcState.deckId, false);
      const edBtn = t.closest('[data-fc-edit]');
      if (edBtn) {
        const d = fcDecks.find((x) => x.id === edBtn.dataset.fcEdit);
        if (d) {
          fcState = { view: 'edit', deckId: d.id, dirty: false, study: null, draft: JSON.parse(JSON.stringify(d)) };
          if (!fcState.draft.cards.length) fcState.draft.cards.push({ id: makeId('c'), front: '', back: '', status: '' });
          renderFc();
        }
        return;
      }
      const delBtn = t.closest('[data-fc-del]');
      if (delBtn) {
        xConfirm(LANG() === 'vi' ? 'Xóa bộ flashcard này?' : 'Delete this flashcard deck?', { danger: true }).then((ok) => {
          if (!ok) return;
          fcDecks = fcDecks.filter((x) => x.id !== delBtn.dataset.fcDel);
          saveFc();
          renderFc();
          xToast(LANG() === 'vi' ? 'Đã xóa bộ thẻ' : 'Deck deleted');
        });
        return;
      }
      if (t.closest('[data-fc-add]')) {
        if (!fcState.draft) return;
        fcState.draft.cards.push({ id: makeId('c'), front: '', back: '', status: '' });
        fcState.dirty = true;
        renderFc();
        const rows = ov.querySelectorAll('[data-fc-f]');
        if (rows.length) {
          const last = rows[rows.length - 1];
          last.focus();
          last.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        return;
      }
      const rmBtn = t.closest('[data-fc-rm]');
      if (rmBtn) {
        const idx = +rmBtn.dataset.fcRm;
        if (fcState.draft.cards.length <= 1) {
          fcState.draft.cards[0].front = '';
          fcState.draft.cards[0].back = '';
        } else {
          fcState.draft.cards.splice(idx, 1);
        }
        fcState.dirty = true;
        return renderFc();
      }
      if (t.closest('[data-fc-back]')) {
        if (fcState.dirty) {
          xConfirm(LANG() === 'vi' ? 'Bạn có thay đổi chưa lưu. Quay lại không lưu?' : 'Discard unsaved changes?', { danger: true })
            .then((ok) => { if (ok) { fcState.dirty = false; fcState.view = 'list'; renderFc(); } });
        } else {
          fcState.view = 'list';
          renderFc();
        }
        return;
      }
      if (t.closest('[data-fc-save]')) {
        const dr = fcState.draft;
        const cleanCards = (dr.cards || []).filter((c) => c.front.trim() || c.back.trim());
        if (!cleanCards.length) {
          xToast(LANG() === 'vi' ? 'Hãy nhập ít nhất 1 thẻ có nội dung!' : 'Please add at least 1 card!');
          return;
        }
        dr.name = (dr.name || '').trim() || (LANG() === 'vi' ? 'Bộ thẻ mới' : 'New Deck');
        dr.cards = cleanCards.map((c) => ({ ...c, front: c.front.trim(), back: c.back.trim() }));
        dr.updated = Date.now();
        const idx = fcDecks.findIndex((d) => d.id === dr.id);
        if (idx >= 0) fcDecks[idx] = dr;
        else fcDecks.unshift(dr);
        saveFc();
        fcState.dirty = false;
        xToast(LANG() === 'vi' ? `Đã lưu "${dr.name}" (${dr.cards.length} thẻ)!` : `Saved "${dr.name}"!`);
        return startFcStudy(dr.id, false);
      }
      if (t.closest('[data-fc-flip]')) return flipFcCard();
      const navBtn = t.closest('[data-fc-nav]');
      if (navBtn) return moveFcCard(+navBtn.dataset.fcNav);
      const mkBtn = t.closest('[data-fc-mark]');
      if (mkBtn) return markFcCard(mkBtn.dataset.fcMark);
      if (t.closest('[data-fc-shuf]')) {
        const st = fcState.study;
        if (!st) return;
        st.shuffled = !st.shuffled;
        const deck = fcDecks.find((d) => d.id === fcState.deckId);
        if (st.shuffled) {
          for (let i = st.order.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [st.order[i], st.order[j]] = [st.order[j], st.order[i]];
          }
        } else if (deck) {
          st.order = deck.cards.map((_, i) => i);
        }
        st.pos = 0;
        st.flipped = false;
        return renderFc();
      }
    });
  }

  // =========================================================================
  // FEATURE 2: QUIZ SETS (Manual + Smart Local AI + Optional Gemini AI)
  // =========================================================================
  const QZ_KEY = 'cmx-quizzes-v1';
  let qzSets = [];
  let qzAiStatus = { checked: false, available: false };
  let qzState = {
    view: 'hub', // hub | build | ai | take | result
    set: null,
    dirtySet: false,
    dirtyForm: false,
    activeType: 'mcq', // mcq | tf | short | essay
    editingIdx: -1,
    form: null,
    aiCtx: null, // optional custom context (e.g. from a Project)
    answers: {},
    submitted: false,
    essayGrades: {},
    subsetIds: null,
  };

  function loadQz() {
    const raw = xGet(QZ_KEY, []);
    qzSets = Array.isArray(raw) ? raw : [];
  }
  function saveQz() {
    xSet(QZ_KEY, qzSets);
  }

  function blankForm(type) {
    return {
      type,
      question: '',
      options: ['', '', '', ''],
      answer: type === 'tf' ? true : type === 'mcq' ? 0 : '',
      explanation: '',
    };
  }

  function typeLabel(t) {
    return t === 'mcq' ? tr('qTypeMcq') : t === 'tf' ? tr('qTypeTf') : t === 'short' ? tr('qTypeShort') : tr('qTypeEssay');
  }

  function checkAiStatus() {
    if (qzAiStatus.checked) return Promise.resolve(qzAiStatus.available);
    return fetch('/api/ai/status')
      .then((r) => (r.ok ? r.json() : { available: false }))
      .then((d) => { qzAiStatus = { checked: true, available: Boolean(d && d.available) }; return qzAiStatus.available; })
      .catch(() => { qzAiStatus = { checked: true, available: false }; return false; });
  }

  function openQuizHub(opts = {}) {
    loadQz();
    const ov = createOverlay('cmx-qz-ov');
    qzState = {
      view: opts.mode || 'hub',
      set: null,
      dirtySet: false,
      dirtyForm: false,
      activeType: 'mcq',
      editingIdx: -1,
      form: blankForm('mcq'),
      aiCtx: opts.aiCtx || null,
      answers: {},
      submitted: false,
      essayGrades: {},
      subsetIds: null,
    };
    if (opts.mode === 'ai') {
      checkAiStatus().then(() => { if (qzState.view === 'ai') renderQz(); });
    }
    ov.classList.add('open');
    renderQz();
  }

  function closeQz(force) {
    const ov = document.getElementById('cmx-qz-ov');
    if (!ov) return;
    if (!force && qzState.view === 'build' && (qzState.dirtyForm || qzState.dirtySet)) {
      xConfirm(tr('qWarnExit'), { danger: true }).then((ok) => {
        if (ok) {
          qzState.dirtyForm = false;
          qzState.dirtySet = false;
          ov.classList.remove('open');
        }
      });
      return;
    }
    ov.classList.remove('open');
  }

  function startNewQuizBuild() {
    qzState.view = 'build';
    qzState.set = {
      id: makeId('qz'),
      name: LANG() === 'vi' ? 'Bộ câu hỏi mới' : 'New Quiz Set',
      source: 'manual',
      questions: [],
      updated: Date.now(),
    };
    qzState.activeType = 'mcq';
    qzState.editingIdx = -1;
    qzState.form = blankForm('mcq');
    qzState.dirtySet = false;
    qzState.dirtyForm = false;
    renderQz();
  }

  function startEditQuizSet(id) {
    const found = qzSets.find((s) => s.id === id);
    if (!found) return;
    qzState.view = 'build';
    qzState.set = JSON.parse(JSON.stringify(found));
    qzState.activeType = 'mcq';
    qzState.editingIdx = -1;
    qzState.form = blankForm('mcq');
    qzState.dirtySet = false;
    qzState.dirtyForm = false;
    renderQz();
  }

  function startTakeQuiz(id, subsetIds) {
    const found = qzSets.find((s) => s.id === id);
    if (!found || !found.questions.length) {
      xToast(LANG() === 'vi' ? 'Bộ câu hỏi chưa có câu nào!' : 'This quiz has no questions!');
      return;
    }
    qzState.view = 'take';
    qzState.set = JSON.parse(JSON.stringify(found));
    qzState.answers = {};
    qzState.essayGrades = {};
    qzState.submitted = false;
    qzState.subsetIds = subsetIds || null;
    renderQz();
  }

  function isFormHasContent(f) {
    if (!f) return false;
    if (String(f.question || '').trim()) return true;
    if (String(f.explanation || '').trim()) return true;
    if (f.type === 'mcq' && (f.options || []).some((o) => String(o || '').trim())) return true;
    if ((f.type === 'short' || f.type === 'essay') && String(f.answer || '').trim()) return true;
    return false;
  }

  // ---- Smart Local / Offline AI Quiz Generator (NO API KEY NEEDED!) ----
  function shuffleArr(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  function normalizeText(s) {
    return String(s || '').toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd').replace(/[^\p{L}\p{N}\s]/gu, ' ').replace(/\s+/g, ' ').trim();
  }

  function generateLocalQuiz(mapData, counts) {
    const lg = LANG();
    const nodes = mapData.nodes || [];
    const usable = nodes.filter((n) => n.text && n.text.trim().length >= 1);
    const nonRoot = usable.filter((n) => n.depth > 0);
    const basePool = nonRoot.length ? nonRoot : usable;
    const withNotes = shuffleArr(usable.filter((n) => n.note && n.note.trim().length >= 6));
    const withChildren = shuffleArr(usable.filter((n) => n.children && n.children.length >= 1));
    const withMultiChildren = shuffleArr(usable.filter((n) => n.children && n.children.length >= 3));
    const withParents = shuffleArr(basePool.filter((n) => n.parent));
    const allTexts = [...new Set(usable.map((n) => n.text.trim()))];
    const allNotes = [...new Set(withNotes.map((n) => n.note.trim()))];

    const usedMcq = new Set();
    const usedTf = new Set();
    const usedShort = new Set();
    const usedEssay = new Set();
    const questions = [];

    const trimStr = (s, max) => {
      const t = String(s || '').replace(/\s+/g, ' ').trim();
      return t.length > max ? t.slice(0, max - 1).trim() + '…' : t;
    };

    const pickDistractors = (correct, count, excludeSet) => {
      const ex = new Set([String(correct || '').toLowerCase()]);
      if (excludeSet) excludeSet.forEach((x) => ex.add(String(x || '').toLowerCase()));
      const pool = shuffleArr(allTexts).filter((t) => !ex.has(t.toLowerCase()));
      const fallbackPool = lg === 'vi'
        ? ['Phương án không được đề cập', 'Nội dung khác ngoài phạm vi bài', 'Yếu tố không liên quan', 'Tất cả đều sai']
        : lg === 'zh'
        ? ['未提及的内容', '超出本课范围的观点', '无关因素', '以上均不正确']
        : ['Not covered in this topic', 'Unrelated factor', 'Outside the lesson scope', 'None of the above'];
      fallbackPool.forEach((f) => { if (!ex.has(f.toLowerCase()) && !pool.includes(f)) pool.push(f); });
      return pool.slice(0, count);
    };

    const pickNoteDistractors = (correctNote, count) => {
      const c = String(correctNote || '').trim().toLowerCase();
      const pool = shuffleArr(allNotes)
        .filter((nt) => nt.toLowerCase() !== c)
        .map((nt) => trimStr(nt, 120));
      const fallback = lg === 'vi'
        ? ['Không liên quan đến nội dung đang xét', 'Là đặc điểm chỉ xuất hiện ở trường hợp ngoại lệ', 'Trái ngược với bản chất của vấn đề']
        : ['Unrelated to the concept', 'Applies only to exceptions', 'Opposite of the actual definition'];
      fallback.forEach((f) => { if (pool.length < count) pool.push(f); });
      return pool.slice(0, count);
    };

    const makeCloze = (sentence, target) => {
      if (!sentence || !target || target.length < 2) return null;
      const esc = target.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const rx = new RegExp(esc, 'i');
      if (rx.test(sentence)) return sentence.replace(rx, '________');
      return null;
    };

    // 1. Multiple Choice (MCQ) — varied authentic exam patterns
    const mcqCandidates = shuffleArr([
      ...withNotes.map((n) => ({ kind: 'def-to-term', n })),
      ...withNotes.map((n) => ({ kind: 'term-to-def', n })),
      ...withMultiChildren.map((n) => ({ kind: 'except', n })),
      ...withChildren.map((n) => ({ kind: 'include', n })),
      ...withParents.map((n) => ({ kind: 'group', n })),
    ]);

    for (let i = 0; i < counts.mcq; i++) {
      let q = null;
      for (const item of mcqCandidates) {
        const key = item.kind + ':' + item.n.id;
        if (usedMcq.has(key)) continue;
        const n = item.n;

        if (item.kind === 'term-to-def' && withNotes.length >= 2) {
          usedMcq.add(key);
          const correct = trimStr(n.note, 120);
          const opts = shuffleArr([correct, ...pickNoteDistractors(n.note, 3)]);
          q = {
            id: makeId('q'),
            type: 'mcq',
            question: lg === 'vi'
              ? `Nhận định nào sau đây mô tả đúng nhất về "${n.text}"?`
              : lg === 'zh'
              ? `以下哪一项最准确地描述了“${n.text}”？`
              : `Which statement best describes "${n.text}"?`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: lg === 'vi' ? `Đáp án đúng là nội dung của "${n.text}": ${n.note}` : n.note,
          };
          break;
        }
        if (item.kind === 'def-to-term') {
          usedMcq.add(key);
          const desc = trimStr(n.note, 150);
          const opts = shuffleArr([n.text, ...pickDistractors(n.text, 3, new Set([n.parent]))]);
          q = {
            id: makeId('q'),
            type: 'mcq',
            question: lg === 'vi'
              ? `Đoạn thông tin sau đang đề cập đến khái niệm/yếu tố nào?\n"${desc}"`
              : lg === 'zh'
              ? `以下内容描述的是哪一个概念/要素？\n“${desc}”`
              : `Which concept or element is described below?\n"${desc}"`,
            options: opts,
            answer: opts.indexOf(n.text),
            explanation: lg === 'vi' ? `Thông tin này ứng với "${n.text}".` : `This describes "${n.text}".`,
          };
          break;
        }
        if (item.kind === 'except') {
          const outsiders = pickDistractors('', 1, new Set([n.text, ...n.children]));
          if (outsiders.length) {
            usedMcq.add(key);
            const pickedChildren = shuffleArr(n.children).slice(0, 3);
            const wrong = outsiders[0];
            const opts = shuffleArr([...pickedChildren, wrong]);
            q = {
              id: makeId('q'),
              type: 'mcq',
              question: lg === 'vi'
                ? `Nội dung nào sau đây KHÔNG thuộc về "${n.text}"?`
                : lg === 'zh'
                ? `以下哪一项不属于“${n.text}”？`
                : `Which of the following does NOT belong to "${n.text}"?`,
              options: opts,
              answer: opts.indexOf(wrong),
              explanation: lg === 'vi'
                ? `"${wrong}" không nằm trong các nội dung của "${n.text}" (${n.children.join(', ')}).`
                : `"${wrong}" is not part of "${n.text}" (${n.children.join(', ')}).`,
            };
            break;
          }
        }
        if (item.kind === 'include') {
          usedMcq.add(key);
          const correct = shuffleArr(n.children)[0];
          const opts = shuffleArr([correct, ...pickDistractors(correct, 3, new Set([n.text, ...n.children]))]);
          q = {
            id: makeId('q'),
            type: 'mcq',
            question: lg === 'vi'
              ? `Khi tìm hiểu về "${n.text}", yếu tố nào sau đây là phù hợp?`
              : lg === 'zh'
              ? `关于“${n.text}”，以下哪一项是正确的要点？`
              : `When studying "${n.text}", which of the following is a key element?`,
            options: opts,
            answer: opts.indexOf(correct),
            explanation: lg === 'vi'
              ? `Các nội dung chính của "${n.text}" gồm: ${n.children.join(', ')}.`
              : `Key points of "${n.text}": ${n.children.join(', ')}.`,
          };
          break;
        }
        if (item.kind === 'group') {
          usedMcq.add(key);
          const opts = shuffleArr([n.parent, ...pickDistractors(n.parent, 3, new Set([n.text]))]);
          q = {
            id: makeId('q'),
            type: 'mcq',
            question: lg === 'vi'
              ? `"${n.text}" là nội dung gắn liền với chủ đề nào sau đây?`
              : lg === 'zh'
              ? `“${n.text}”主要归属于以下哪个主题？`
              : `"${n.text}" is most closely associated with which topic?`,
            options: opts,
            answer: opts.indexOf(n.parent),
            explanation: lg === 'vi'
              ? `"${n.text}" nằm trong phần "${n.parent}".`
              : `"${n.text}" belongs to "${n.parent}".`,
          };
          break;
        }
      }
      if (!q && basePool.length) {
        const n = basePool[i % basePool.length];
        const correct = n.note ? trimStr(n.note, 110) : n.text;
        const opts = n.note
          ? shuffleArr([correct, ...pickNoteDistractors(n.note, 3)])
          : shuffleArr([correct, ...pickDistractors(correct, 3)]);
        q = {
          id: makeId('q'),
          type: 'mcq',
          question: n.note
            ? (lg === 'vi' ? `Phát biểu đúng về "${n.text}" là gì?` : `Which statement is true about "${n.text}"?`)
            : (lg === 'vi' ? `Trong nội dung "${mapData.title}", yếu tố nào sau đây được đề cập?` : `Which element is part of "${mapData.title}"?`),
          options: opts,
          answer: opts.indexOf(correct),
          explanation: n.note || n.parent || mapData.title,
        };
      }
      if (q) questions.push(q);
    }

    // 2. True / False (TF) — natural exam statement verification
    const tfPool = shuffleArr([...withNotes, ...withParents]);
    for (let i = 0; i < counts.tf; i++) {
      const makeTrue = i % 2 === 0;
      let q = null;
      const cand = tfPool.find((n) => !usedTf.has(n.id)) || tfPool[i % tfPool.length];
      if (cand) {
        usedTf.add(cand.id);
        if (cand.note && withNotes.length >= 2 && !makeTrue) {
          const fakeNote = pickNoteDistractors(cand.note, 1)[0];
          q = {
            id: makeId('q'),
            type: 'tf',
            question: lg === 'vi'
              ? `Nhận định: "${cand.text}" có đặc điểm / ý nghĩa là: "${fakeNote}".`
              : `Statement: "${cand.text}" is described as: "${fakeNote}".`,
            answer: false,
            explanation: lg === 'vi'
              ? `Sai. Nội dung đúng của "${cand.text}" là: ${cand.note}`
              : `False. Accurate description: ${cand.note}`,
          };
        } else if (cand.note && makeTrue) {
          const sn = trimStr(cand.note, 130);
          q = {
            id: makeId('q'),
            type: 'tf',
            question: lg === 'vi'
              ? `Nhận định: "${cand.text}" có nội dung là "${sn}".`
              : `Statement: "${cand.text}" means "${sn}".`,
            answer: true,
            explanation: cand.note,
          };
        } else if (cand.parent) {
          if (makeTrue) {
            q = {
              id: makeId('q'),
              type: 'tf',
              question: lg === 'vi'
                ? `Khi nghiên cứu về "${cand.parent}", ta cần xem xét yếu tố "${cand.text}".`
                : `When studying "${cand.parent}", "${cand.text}" is one of the relevant points.`,
              answer: true,
              explanation: lg === 'vi' ? `Đúng. "${cand.text}" thuộc nội dung "${cand.parent}".` : `True.`,
            };
          } else {
            const wrongP = pickDistractors(cand.parent, 1, new Set([cand.text, ...(cand.children || [])]))[0];
            q = {
              id: makeId('q'),
              type: 'tf',
              question: lg === 'vi'
                ? `"${cand.text}" là nội dung thuộc về "${wrongP}", không phải "${cand.parent}".`
                : `"${cand.text}" belongs to "${wrongP}" rather than "${cand.parent}".`,
              answer: false,
              explanation: lg === 'vi'
                ? `Sai. "${cand.text}" thực chất gắn với "${cand.parent}".`
                : `False. "${cand.text}" actually relates to "${cand.parent}".`,
            };
          }
        }
      }
      if (!q && basePool.length) {
        const n = basePool[i % basePool.length];
        q = {
          id: makeId('q'),
          type: 'tf',
          question: lg === 'vi'
            ? `Khái niệm "${n.text}" nằm trong trọng tâm của bài "${mapData.title}".`
            : `"${n.text}" is part of the core content of "${mapData.title}".`,
          answer: true,
          explanation: n.note || n.parent || mapData.title,
        };
      }
      if (q) questions.push(q);
    }

    // 3. Short Answer — cloze, term identification, recall
    const shPool = shuffleArr([...withNotes, ...withChildren, ...withParents]);
    for (let i = 0; i < counts.short; i++) {
      let q = null;
      const cand = shPool.find((n) => !usedShort.has(n.id)) || shPool[i % shPool.length];
      if (cand) {
        usedShort.add(cand.id);
        if (cand.note) {
          const cloze = makeCloze(trimStr(cand.note, 160), cand.text);
          if (cloze) {
            q = {
              id: makeId('q'),
              type: 'short',
              question: lg === 'vi'
                ? `Điền thuật ngữ thích hợp vào chỗ trống:\n"${cloze}"`
                : `Fill in the blank:\n"${cloze}"`,
              answer: cand.text,
              explanation: cand.note,
            };
          } else {
            const sn = trimStr(cand.note, 150);
            q = {
              id: makeId('q'),
              type: 'short',
              question: lg === 'vi'
                ? `Nội dung dưới đây đang nói về khái niệm nào?\n"${sn}"`
                : `Which concept does the following describe?\n"${sn}"`,
              answer: cand.text,
              explanation: cand.note,
            };
          }
        } else if (cand.children && cand.children.length) {
          q = {
            id: makeId('q'),
            type: 'short',
            question: lg === 'vi'
              ? `Hãy nêu một đặc điểm / thành phần chính của "${cand.text}".`
              : `Name one key component or aspect of "${cand.text}".`,
            answer: cand.children.join(' | '),
            explanation: lg === 'vi'
              ? `Các đáp án đúng: ${cand.children.join(', ')}`
              : `Accepted answers: ${cand.children.join(', ')}`,
          };
        } else if (cand.parent) {
          q = {
            id: makeId('q'),
            type: 'short',
            question: lg === 'vi'
              ? `"${cand.text}" thuộc phạm vi của nhóm kiến thức / chủ đề nào?`
              : `Under which main theme is "${cand.text}" studied?`,
            answer: cand.parent,
            explanation: cand.parent,
          };
        }
      }
      if (!q && basePool.length) {
        q = {
          id: makeId('q'),
          type: 'short',
          question: lg === 'vi' ? 'Nêu tên chủ đề chính của bài học này.' : 'What is the main topic of this lesson?',
          answer: mapData.title,
          explanation: mapData.title,
        };
      }
      if (q) questions.push(q);
    }

    // 4. Essay — authentic analysis & comparison prompts
    const esPool = shuffleArr([...withChildren, ...withNotes, ...basePool]);
    for (let i = 0; i < counts.essay; i++) {
      const cand = esPool.find((n) => !usedEssay.has(n.id)) || esPool[i % esPool.length];
      if (!cand) break;
      usedEssay.add(cand.id);

      // Try sibling comparison prompt for variety
      const sib = cand.parent
        ? usable.find((x) => x.id !== cand.id && x.parent === cand.parent && !usedEssay.has(x.id))
        : null;

      if (sib && i % 2 === 1) {
        usedEssay.add(sib.id);
        const pts = [];
        pts.push(`${cand.text}: ${cand.note || (cand.children.length ? cand.children.join(', ') : cand.parent)}`);
        pts.push(`${sib.text}: ${sib.note || (sib.children.length ? sib.children.join(', ') : sib.parent)}`);
        questions.push({
          id: makeId('q'),
          type: 'essay',
          question: lg === 'vi'
            ? `Phân biệt và làm rõ mối liên hệ giữa "${cand.text}" và "${sib.text}" trong chủ đề "${cand.parent}".`
            : `Compare and explain the relationship between "${cand.text}" and "${sib.text}" in "${cand.parent}".`,
          answer: pts.map((p) => '• ' + p).join('\n'),
          explanation: lg === 'vi' ? 'Gợi ý chấm: nêu đủ ý chính của cả hai nội dung và rút ra điểm giống/khác nhau.' : 'Cover both concepts and highlight distinctions.',
        });
      } else {
        const pts = [];
        if (cand.note) pts.push(cand.note);
        if (cand.children && cand.children.length) {
          pts.push((lg === 'vi' ? 'Các ý trọng tâm: ' : 'Core points: ') + cand.children.join(', '));
        }
        if (!pts.length && cand.parent) pts.push(cand.parent);
        if (!pts.length) pts.push(cand.text);
        questions.push({
          id: makeId('q'),
          type: 'essay',
          question: lg === 'vi'
            ? `Trình bày hiểu biết của em về "${cand.text}"${cand.parent ? ` (trong phần "${cand.parent}")` : ''} và nêu các ý chính liên quan.`
            : lg === 'zh'
            ? `结合所学内容，论述“${cand.text}”的核心要点及其意义。`
            : `Discuss "${cand.text}"${cand.parent ? ` within "${cand.parent}"` : ''} and explain its key points.`,
          answer: pts.map((p) => '• ' + p).join('\n'),
          explanation: lg === 'vi' ? 'Gợi ý chấm: đối chiếu đủ các ý chính đã nêu trong đáp án mẫu.' : 'Compare your answer against the key rubric points.',
        });
      }
    }

    return questions;
  }

  function gradeShort(userAns, expectedRaw) {
    const u = normalizeText(userAns);
    if (!u) return false;
    const alts = String(expectedRaw || '').split('|').map((s) => normalizeText(s)).filter(Boolean);
    return alts.some((a) => u === a || (a.length >= 3 && u.includes(a)) || (u.length >= 3 && a.includes(u)));
  }

  function renderQz() {
    const ov = createOverlay('cmx-qz-ov');
    const v = qzState.view;

    if (v === 'hub') {
      const listHtml = qzSets.length
        ? `<div class="cmx-grid">${qzSets.map((s) => {
            const cnt = (s.questions || []).length;
            const badge = s.source === 'gemini'
              ? `<span class="cmx-badge ok">✨ Gemini AI</span>`
              : s.source === 'local-ai'
              ? `<span class="cmx-badge acc">🤖 AI cục bộ</span>`
              : `<span class="cmx-badge">✎ Tự tạo</span>`;
            return `
              <div class="cmx-card">
                <div class="cmx-row" style="justify-content:space-between;flex-wrap:nowrap">
                  <b style="font-size:15px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${escHtml(s.name)}</b>
                  ${badge}
                </div>
                <div style="font-size:12.5px;color:var(--mute)">${cnt} ${tr('qQuestions')}</div>
                <div class="cmx-row" style="margin-top:auto;padding-top:4px">
                  <button type="button" class="cmx-btn pri sm" data-qz-take="${escHtml(s.id)}">▶ ${tr('qTake')}</button>
                  <button type="button" class="cmx-btn sm" data-qz-edit="${escHtml(s.id)}">✎ ${tr('edit')}</button>
                  <button type="button" class="cmx-btn danger sm icon" data-qz-del="${escHtml(s.id)}" title="${tr('del')}">🗑</button>
                </div>
              </div>`;
          }).join('')}</div>`
        : `<div class="cmx-empty"><div class="ico">📝</div><p>${tr('qEmpty')}</p></div>`;

      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div>
              <h3>❓ ${tr('qTitle')}</h3>
              <div class="cmx-hd-sub">${LANG() === 'vi' ? 'Chọn tự tạo riêng hoặc để AI tạo tự động từ sơ đồ & ghi chú.' : 'Create your own quiz or generate one from your mind map & notes.'}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-qz-close>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-grid" style="grid-template-columns:repeat(auto-fit,minmax(260px,1fr));margin-bottom:22px">
              <div class="cmx-card cmx-card-choice" data-qz-start-manual>
                <div class="cmx-choice-ico">✍️</div>
                <h4>1. ${tr('qChoiceManual')}</h4>
                <p>${tr('qChoiceManualDesc')}</p>
              </div>
              <div class="cmx-card cmx-card-choice" data-qz-start-ai>
                <div class="cmx-choice-ico" style="background:color-mix(in srgb,#8b5cf6 16%,transparent)">🤖</div>
                <h4>2. ${tr('qChoiceAI')}</h4>
                <p>${tr('qChoiceAIDesc')}</p>
              </div>
            </div>
            <h4 style="margin:0 0 10px;font-size:14px;color:var(--mute)">${tr('qSavedSets')} (${qzSets.length})</h4>
            ${listHtml}
          </div>
        </div>`;
    } else if (v === 'build') {
      const f = qzState.form || blankForm(qzState.activeType);
      const set = qzState.set;
      let editorBody = '';
      if (f.type === 'mcq') {
        editorBody = `
          <div class="cmx-field">
            <label>${LANG() === 'vi' ? 'Các đáp án (chọn nút tròn trước đáp án đúng)' : 'Options (select the correct answer)'}</label>
            ${f.options.map((o, i) => `
              <div class="cmx-q-opt-row">
                <input type="radio" name="cmx-mcq-ans" data-qz-ans-idx="${i}" ${Number(f.answer) === i ? 'checked' : ''} style="width:18px;height:18px;accent-color:var(--cmx-ok);cursor:pointer">
                <input type="text" class="cmx-inp" data-qz-opt="${i}" value="${escHtml(o)}" placeholder="${LANG() === 'vi' ? 'Đáp án' : 'Option'} ${String.fromCharCode(65 + i)}…">
                <button type="button" class="cmx-btn ghost icon sm" data-qz-opt-rm="${i}" ${f.options.length <= 2 ? 'disabled' : ''}>✕</button>
              </div>`).join('')}
            ${f.options.length < 6 ? `<button type="button" class="cmx-btn sm" data-qz-opt-add style="align-self:flex-start">＋ ${LANG() === 'vi' ? 'Thêm đáp án' : 'Add option'}</button>` : ''}
          </div>`;
      } else if (f.type === 'tf') {
        editorBody = `
          <div class="cmx-field">
            <label>${LANG() === 'vi' ? 'Đáp án đúng là:' : 'Correct answer:'}</label>
            <div class="cmx-row">
              <button type="button" class="cmx-btn ${f.answer === true ? 'ok' : ''}" data-qz-tf="true" style="min-width:120px">✓ ${tr('qTrue')}</button>
              <button type="button" class="cmx-btn ${f.answer === false ? 'danger-solid' : ''}" data-qz-tf="false" style="min-width:120px">✕ ${tr('qFalse')}</button>
            </div>
          </div>`;
      } else if (f.type === 'short') {
        editorBody = `
          <div class="cmx-field">
            <label>${LANG() === 'vi' ? 'Đáp án đúng (nhiều đáp án chấp nhận cách nhau bởi dấu |)' : 'Expected answer (separate alternatives with |)'}</label>
            <input type="text" class="cmx-inp" id="cmx-qz-ans-txt" value="${escHtml(f.answer)}" placeholder="VD: quang hợp | photosynthesis">
          </div>`;
      } else {
        editorBody = `
          <div class="cmx-field">
            <label>${LANG() === 'vi' ? 'Đáp án mẫu / ý chính chấm tự luận' : 'Model answer / grading rubric'}</label>
            <textarea class="cmx-ta" id="cmx-qz-ans-txt" rows="3" placeholder="${LANG() === 'vi' ? 'Nhập ý chính để đối chiếu khi làm bài xong...' : 'Key points to compare after answering...'}">${escHtml(f.answer)}</textarea>
          </div>`;
      }

      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div style="flex:1;min-width:200px">
              <h3>✍️ ${tr('qChoiceManual')}</h3>
              <div class="cmx-hd-sub">${set.questions.length} ${tr('qQuestions')}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-qz-exit>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-field">
              <label>${tr('qSetName')}</label>
              <input type="text" class="cmx-inp" id="cmx-qz-name" value="${escHtml(set.name)}" placeholder="VD: Kiểm tra 15 phút Lịch sử…">
            </div>

            <div class="cmx-tabs" style="margin-bottom:16px">
              ${['mcq', 'tf', 'short', 'essay'].map((t) => `
                <button type="button" class="cmx-tab ${qzState.activeType === t ? 'on' : ''}" data-qz-type="${t}">${typeLabel(t)}</button>
              `).join('')}
            </div>

            <div class="cmx-q-split">
              <div class="cmx-q-card" style="margin:0">
                <div class="cmx-row" style="justify-content:space-between;margin-bottom:10px">
                  <span class="cmx-badge acc">${qzState.editingIdx >= 0 ? `#${qzState.editingIdx + 1} · ` : ''}${typeLabel(f.type)}</span>
                  <button type="button" class="cmx-btn ghost sm" data-qz-clear-form>${tr('qResetForm')}</button>
                </div>
                <div class="cmx-field">
                  <label>${LANG() === 'vi' ? 'Nội dung câu hỏi' : 'Question'}</label>
                  <textarea class="cmx-ta" id="cmx-qz-question" rows="2" placeholder="${LANG() === 'vi' ? 'Nhập câu hỏi của bạn…' : 'Type your question…'}">${escHtml(f.question)}</textarea>
                </div>
                ${editorBody}
                <div class="cmx-field">
                  <label>${LANG() === 'vi' ? 'Giải thích (không bắt buộc)' : 'Explanation (optional)'}</label>
                  <input type="text" class="cmx-inp" id="cmx-qz-exp" value="${escHtml(f.explanation || '')}" placeholder="Hiển thị khi đối chiếu kết quả…">
                </div>
                <button type="button" class="cmx-btn pri" data-qz-add-q>
                  ${qzState.editingIdx >= 0 ? '💾 ' + tr('qUpdateQ') : '＋ ' + tr('qAddQ')}
                </button>
              </div>

              <div class="cmx-q-side">
                <b style="display:block;font-size:13px;margin-bottom:8px">${LANG() === 'vi' ? 'Danh sách câu hỏi' : 'Questions'} (${set.questions.length})</b>
                ${set.questions.length ? set.questions.map((q, idx) => `
                  <div class="cmx-q-item ${qzState.editingIdx === idx ? 'editing' : ''}" data-qz-q-edit="${idx}">
                    <span style="font-weight:700;color:var(--acc)">${idx + 1}.</span>
                    <div style="flex:1;min-width:0">
                      <div style="font-weight:600;overflow:hidden;text-overflow:ellipsis;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical">${escHtml(q.question)}</div>
                      <small style="color:var(--mute)">${typeLabel(q.type)}</small>
                    </div>
                    <button type="button" class="cmx-btn ghost icon sm" data-qz-q-rm="${idx}" style="padding:2px 5px">✕</button>
                  </div>`).join('')
                  : `<div style="font-size:12.5px;color:var(--mute);padding:16px 6px;text-align:center">${LANG() === 'vi' ? 'Chưa có câu hỏi nào. Nhập bên trái rồi bấm "Lưu câu hỏi này".' : 'No questions yet.'}</div>`}
              </div>
            </div>
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn" data-qz-exit>← ${tr('back')}</button>
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn ok" data-qz-finish>✓ ${tr('done')}</button>
          </div>
        </div>`;
    } else if (v === 'ai') {
      const md = qzState.aiCtx || getCurrentMapData();
      const noteCount = md.nodes.filter((n) => n.note).length;
      ov.innerHTML = `
        <div class="cmx-dialog md">
          <div class="cmx-hd">
            <div>
              <h3>🤖 ${tr('qChoiceAI')}</h3>
              <div class="cmx-hd-sub">${LANG() === 'vi'
                ? `Nguồn: "${md.title}" (${md.nodes.length} nhánh, ${noteCount} ghi chú)`
                : `Source: "${md.title}" (${md.nodes.length} nodes, ${noteCount} notes)`}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-qz-hub>✕</button>
          </div>
          <div class="cmx-bd">
            <div class="cmx-field">
              <label>${tr('qSetName')}</label>
              <input type="text" class="cmx-inp" id="cmx-ai-name" value="${escHtml(md.title + ' — ' + (LANG() === 'vi' ? 'Bộ câu hỏi AI' : 'AI Quiz'))}">
            </div>
            <div class="cmx-field">
              <label>${tr('qTotal')}</label>
              <input type="number" class="cmx-inp" id="cmx-ai-total" min="1" max="40" value="8" style="width:120px">
            </div>
            <div class="cmx-field">
              <label>${LANG() === 'vi' ? 'Phân bổ số lượng từng dạng (tùy chọn)' : 'Per-type breakdown (optional)'}</label>
              <div class="cmx-ai-grid">
                <div class="cmx-ai-type-box"><span>${tr('qTypeMcq')}</span><input type="number" class="cmx-inp" id="cmx-ai-mcq" min="0" max="25" value="4"></div>
                <div class="cmx-ai-type-box"><span>${tr('qTypeTf')}</span><input type="number" class="cmx-inp" id="cmx-ai-tf" min="0" max="25" value="2"></div>
                <div class="cmx-ai-type-box"><span>${tr('qTypeShort')}</span><input type="number" class="cmx-inp" id="cmx-ai-short" min="0" max="25" value="1"></div>
                <div class="cmx-ai-type-box"><span>${tr('qTypeEssay')}</span><input type="number" class="cmx-inp" id="cmx-ai-essay" min="0" max="25" value="1"></div>
              </div>
            </div>
            <div class="cmx-field">
              <label>${LANG() === 'vi' ? 'Chế độ tạo' : 'Generation engine'}</label>
              <div class="cmx-row">
                <span class="cmx-badge ok">✓ ${tr('qSrcLocal')}</span>
                ${qzAiStatus.available ? `<span class="cmx-badge acc">✨ ${tr('qSrcGemini')} sẵn sàng</span>` : ''}
              </div>
              <small style="color:var(--mute);margin-top:4px;line-height:1.45">
                ${qzAiStatus.available
                  ? (LANG() === 'vi' ? 'Máy chủ đã có Gemini AI — sẽ ưu tiên dùng Gemini và tự dự phòng sang AI cục bộ nếu mất kết nối.' : 'Server Gemini AI is available with seamless offline fallback.')
                  : (LANG() === 'vi' ? 'Không bắt buộc Gemini API key! Bộ AI cục bộ sẽ tự phân tích cấu trúc nhánh, quan hệ cha-con và ghi chú của sơ đồ để tạo câu hỏi ngay lập tức.' : 'No Gemini API key required! Smart Local AI analyzes your mind map structure and notes immediately.')}
              </small>
            </div>
            <div id="cmx-ai-err" style="color:var(--cmx-danger);font-size:13px;min-height:18px"></div>
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn" data-qz-hub>← ${tr('back')}</button>
            <span class="cmx-spacer"></span>
            <button type="button" class="cmx-btn pri" id="cmx-ai-go" data-qz-ai-go>✨ ${tr('qGenBtn')}</button>
          </div>
        </div>`;
    } else if (v === 'take') {
      const set = qzState.set;
      const qs = qzState.subsetIds
        ? set.questions.filter((q) => qzState.subsetIds.includes(q.id))
        : set.questions;
      const submitted = qzState.submitted;

      let autoCorrect = 0, autoTotal = 0, essayOk = 0, essayTotal = 0;
      const wrongIds = [];
      const cardsHtml = qs.map((q, idx) => {
        const ans = qzState.answers[q.id];
        let isOk = null;
        if (submitted) {
          if (q.type === 'mcq') { autoTotal++; isOk = Number(ans) === Number(q.answer); if (isOk) autoCorrect++; else wrongIds.push(q.id); }
          else if (q.type === 'tf') { autoTotal++; isOk = ans === q.answer; if (isOk) autoCorrect++; else wrongIds.push(q.id); }
          else if (q.type === 'short') { autoTotal++; isOk = gradeShort(ans, q.answer); if (isOk) autoCorrect++; else wrongIds.push(q.id); }
          else { essayTotal++; if (qzState.essayGrades[q.id] === true) essayOk++; if (qzState.essayGrades[q.id] === false) wrongIds.push(q.id); }
        }
        let body = '';
        if (q.type === 'mcq') {
          body = (q.options || []).map((opt, oi) => {
            let cls = 'cmx-q-opt-btn';
            if (submitted) {
              if (oi === Number(q.answer)) cls += ' correct';
              else if (Number(ans) === oi) cls += ' wrong';
            } else if (Number(ans) === oi) cls += ' selected';
            return `<button type="button" class="${cls}" style="margin-bottom:7px" data-qz-pick="${escHtml(q.id)}" data-val="${oi}" ${submitted ? 'disabled' : ''}>
              <span class="cmx-opt-letter">${String.fromCharCode(65 + oi)}</span>
              <span>${escHtml(opt)}</span>
            </button>`;
          }).join('');
        } else if (q.type === 'tf') {
          const mkCls = (bv) => {
            let c = 'cmx-btn';
            if (submitted) {
              if (q.answer === bv) c += ' ok';
              else if (ans === bv) c += ' danger-solid';
            } else if (ans === bv) c += ' pri';
            return c;
          };
          body = `<div class="cmx-row">
            <button type="button" class="${mkCls(true)}" data-qz-pick="${escHtml(q.id)}" data-val="true" ${submitted ? 'disabled' : ''} style="min-width:120px">✓ ${tr('qTrue')}</button>
            <button type="button" class="${mkCls(false)}" data-qz-pick="${escHtml(q.id)}" data-val="false" ${submitted ? 'disabled' : ''} style="min-width:120px">✕ ${tr('qFalse')}</button>
          </div>`;
        } else if (q.type === 'short') {
          body = `<input type="text" class="cmx-inp" data-qz-input="${escHtml(q.id)}" value="${escHtml(ans || '')}" placeholder="${LANG() === 'vi' ? 'Nhập câu trả lời ngắn…' : 'Your short answer…'}" ${submitted ? 'disabled' : ''}>`;
        } else {
          body = `<textarea class="cmx-ta" rows="3" data-qz-input="${escHtml(q.id)}" placeholder="${LANG() === 'vi' ? 'Nhập bài làm tự luận của bạn…' : 'Write your answer…'}" ${submitted ? 'disabled' : ''}>${escHtml(ans || '')}</textarea>`;
        }

        let resHtml = '';
        if (submitted) {
          if (q.type === 'essay') {
            resHtml = `
              <div style="margin-top:10px;padding:12px;border-radius:12px;background:var(--soft);font-size:13px">
                <b style="display:block;margin-bottom:4px">📌 ${LANG() === 'vi' ? 'Đáp án mẫu / Ý chính:' : 'Reference answer:'}</b>
                <div style="white-space:pre-wrap;line-height:1.5">${escHtml(q.answer || '—')}</div>
                ${q.explanation ? `<div style="margin-top:6px;color:var(--mute)">${escHtml(q.explanation)}</div>` : ''}
                <div class="cmx-row" style="margin-top:8px">
                  <span style="font-size:12px;color:var(--mute)">${LANG() === 'vi' ? 'Tự đối chiếu:' : 'Self-check:'}</span>
                  <button type="button" class="cmx-btn sm ${qzState.essayGrades[q.id] === true ? 'ok' : ''}" data-qz-es="${escHtml(q.id)}" data-val="true">✓ ${LANG() === 'vi' ? 'Đạt' : 'Correct'}</button>
                  <button type="button" class="cmx-btn sm ${qzState.essayGrades[q.id] === false ? 'danger-solid' : ''}" data-qz-es="${escHtml(q.id)}" data-val="false">✕ ${LANG() === 'vi' ? 'Chưa đạt' : 'Needs work'}</button>
                </div>
              </div>`;
          } else {
            const ansText = q.type === 'mcq'
              ? `${String.fromCharCode(65 + Number(q.answer))}. ${(q.options || [])[Number(q.answer)] || ''}`
              : q.type === 'tf'
              ? (q.answer ? tr('qTrue') : tr('qFalse'))
              : String(q.answer || '').replace(/\|/g, ' / ');
            resHtml = `
              <div style="margin-top:10px;padding:10px 12px;border-radius:10px;background:${isOk ? 'color-mix(in srgb,var(--cmx-ok) 12%,transparent)' : 'color-mix(in srgb,var(--cmx-danger) 10%,transparent)'};font-size:13px">
                <b>${isOk ? '✅ Chính xác!' : '❌ Chưa chính xác'}</b> · ${LANG() === 'vi' ? 'Đáp án đúng:' : 'Answer:'} <b>${escHtml(ansText)}</b>
                ${q.explanation ? `<div style="margin-top:4px;color:var(--mute)">${escHtml(q.explanation)}</div>` : ''}
              </div>`;
          }
        }

        return `
          <div class="cmx-q-card ${submitted ? (isOk === true ? 'res-ok' : isOk === false ? 'res-bad' : '') : ''}">
            <div class="cmx-row" style="justify-content:space-between;margin-bottom:8px">
              <span class="cmx-badge">${LANG() === 'vi' ? 'Câu' : 'Q'} ${idx + 1} / ${qs.length}</span>
              <span class="cmx-badge acc">${typeLabel(q.type)}</span>
            </div>
            <div style="font-weight:700;font-size:15px;margin-bottom:12px;white-space:pre-wrap;line-height:1.45">${escHtml(q.question)}</div>
            ${body}
            ${resHtml}
          </div>`;
      }).join('');

      const scoreBanner = submitted ? `
        <div class="cmx-score-banner">
          <div>
            <div style="font-size:12.5px;color:var(--mute);font-weight:600">${LANG() === 'vi' ? 'KẾT QUẢ ĐỐI CHIẾU' : 'RESULTS'}</div>
            <div class="cmx-score-big">${autoCorrect + essayOk} / ${autoTotal + essayTotal}</div>
            <div style="font-size:12.5px;color:var(--mute);margin-top:4px">
              ${autoTotal ? `${LANG() === 'vi' ? 'Tự động chấm' : 'Auto-graded'}: ${autoCorrect}/${autoTotal}` : ''}
              ${essayTotal ? ` · ${LANG() === 'vi' ? 'Tự luận tự chấm' : 'Essay self-check'}: ${essayOk}/${essayTotal}` : ''}
            </div>
          </div>
          <div class="cmx-row">
            ${wrongIds.length ? `<button type="button" class="cmx-btn warn" data-qz-retry-wrong="${escHtml(wrongIds.join(','))}">↻ ${tr('qRetryWrong')} (${wrongIds.length})</button>` : ''}
            <button type="button" class="cmx-btn pri" data-qz-retry-all>↺ ${tr('qRetry')}</button>
          </div>
        </div>` : '';

      ov.innerHTML = `
        <div class="cmx-dialog lg">
          <div class="cmx-hd">
            <div>
              <h3>▶ ${escHtml(set.name)}</h3>
              <div class="cmx-hd-sub">${qs.length} ${tr('qQuestions')} ${set.source === 'gemini' ? '· Gemini AI' : set.source === 'local-ai' ? '· AI cục bộ' : ''}</div>
            </div>
            <button type="button" class="cmx-btn ghost icon" data-qz-hub>✕</button>
          </div>
          <div class="cmx-bd">
            ${scoreBanner}
            ${cardsHtml}
          </div>
          <div class="cmx-ft">
            <button type="button" class="cmx-btn" data-qz-hub>← ${tr('back')}</button>
            <button type="button" class="cmx-btn sm" data-qz-edit="${escHtml(set.id)}">✎ ${tr('edit')}</button>
            <span class="cmx-spacer"></span>
            ${!submitted
              ? `<button type="button" class="cmx-btn ok" data-qz-submit>✓ ${tr('qSubmit')}</button>`
              : `<button type="button" class="cmx-btn pri" data-qz-retry-all>↺ ${tr('qRetry')}</button>`}
          </div>
        </div>`;
    }
  }

  function syncTotalFromBreakdown(changedId) {
    const tEl = document.getElementById('cmx-ai-total');
    const mEl = document.getElementById('cmx-ai-mcq');
    const fEl = document.getElementById('cmx-ai-tf');
    const sEl = document.getElementById('cmx-ai-short');
    const eEl = document.getElementById('cmx-ai-essay');
    if (!tEl || !mEl || !fEl || !sEl || !eEl) return;
    if (changedId === 'cmx-ai-total') {
      const total = Math.max(1, Math.min(40, Number(tEl.value) || 8));
      const m = Math.round(total * 0.5);
      const tf = Math.round(total * 0.25);
      const sh = Math.max(0, Math.floor((total - m - tf) / 2));
      const es = Math.max(0, total - m - tf - sh);
      mEl.value = m; fEl.value = tf; sEl.value = sh; eEl.value = es;
    } else {
      const sum = (Number(mEl.value) || 0) + (Number(fEl.value) || 0) + (Number(sEl.value) || 0) + (Number(eEl.value) || 0);
      tEl.value = Math.max(0, sum);
    }
  }

  function saveCurrentQuestion() {
    const f = qzState.form;
    const qText = String(f.question || '').trim();
    if (!qText) {
      xToast(LANG() === 'vi' ? 'Vui lòng nhập nội dung câu hỏi!' : 'Please enter a question!');
      return false;
    }
    const item = {
      id: qzState.editingIdx >= 0 && qzState.set.questions[qzState.editingIdx]
        ? qzState.set.questions[qzState.editingIdx].id
        : makeId('q'),
      type: f.type,
      question: qText,
      explanation: String(f.explanation || '').trim(),
    };
    if (f.type === 'mcq') {
      const opts = f.options.map((o) => String(o || '').trim()).filter(Boolean);
      if (opts.length < 2) {
        xToast(LANG() === 'vi' ? 'Cần ít nhất 2 đáp án trắc nghiệm!' : 'Need at least 2 options!');
        return false;
      }
      const chosenRaw = f.options[Number(f.answer)] || '';
      const newIdx = opts.indexOf(String(chosenRaw).trim());
      item.options = opts;
      item.answer = newIdx >= 0 ? newIdx : 0;
    } else if (f.type === 'tf') {
      item.answer = Boolean(f.answer);
    } else {
      item.answer = String(f.answer || '').trim();
      if (!item.answer) {
        xToast(LANG() === 'vi' ? 'Vui lòng nhập đáp án đúng / gợi ý chấm!' : 'Please enter the expected answer!');
        return false;
      }
    }
    if (qzState.editingIdx >= 0) {
      qzState.set.questions[qzState.editingIdx] = item;
      xToast(LANG() === 'vi' ? 'Đã cập nhật câu hỏi!' : 'Question updated!');
    } else {
      qzState.set.questions.push(item);
      xToast(LANG() === 'vi' ? `Đã thêm câu hỏi #${qzState.set.questions.length}` : 'Question added!');
    }
    qzState.editingIdx = -1;
    qzState.form = blankForm(qzState.activeType);
    qzState.dirtyForm = false;
    qzState.dirtySet = true;
    renderQz();
    return true;
  }

  function handleAiGenerate() {
    const md = qzState.aiCtx || getCurrentMapData();
    if (!md.nodes.length) {
      const err = document.getElementById('cmx-ai-err');
      if (err) err.textContent = LANG() === 'vi'
        ? 'Sơ đồ hiện chưa có nội dung. Hãy tạo ít nhất vài nhánh trước khi nhờ AI tạo câu hỏi!'
        : 'Mind map is empty. Add a few nodes first!';
      return;
    }
    const name = (document.getElementById('cmx-ai-name')?.value || '').trim() || (md.title + ' — Quiz AI');
    const counts = {
      mcq: Math.max(0, Math.min(25, Number(document.getElementById('cmx-ai-mcq')?.value) || 0)),
      tf: Math.max(0, Math.min(25, Number(document.getElementById('cmx-ai-tf')?.value) || 0)),
      short: Math.max(0, Math.min(25, Number(document.getElementById('cmx-ai-short')?.value) || 0)),
      essay: Math.max(0, Math.min(25, Number(document.getElementById('cmx-ai-essay')?.value) || 0)),
    };
    const total = counts.mcq + counts.tf + counts.short + counts.essay;
    if (total <= 0) {
      const err = document.getElementById('cmx-ai-err');
      if (err) err.textContent = LANG() === 'vi' ? 'Tổng số câu phải lớn hơn 0.' : 'Total must be at least 1.';
      return;
    }

    const goBtn = document.getElementById('cmx-ai-go');
    if (goBtn) { goBtn.disabled = true; goBtn.textContent = '⏳ ' + (LANG() === 'vi' ? 'Đang tạo câu hỏi…' : 'Generating…'); }

    const finishWith = (questions, source) => {
      const newSet = {
        id: makeId('qz'),
        name,
        source,
        questions: questions.map((q) => ({ ...q, id: q.id || makeId('q') })),
        updated: Date.now(),
      };
      qzSets.unshift(newSet);
      saveQz();
      xToast(source === 'gemini'
        ? (LANG() === 'vi' ? `Đã tạo ${newSet.questions.length} câu bằng Gemini AI!` : `Created ${newSet.questions.length} Gemini AI questions!`)
        : (LANG() === 'vi' ? `Đã tạo ${newSet.questions.length} câu bằng AI cục bộ (không cần API key)!` : `Created ${newSet.questions.length} questions with Smart Local AI!`));
      startTakeQuiz(newSet.id);
    };

    if (qzAiStatus.available) {
      fetch('/api/ai/quiz', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ title: name, lang: LANG(), counts, context: md.contextText }),
      })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error('HTTP ' + r.status))))
        .then((data) => {
          if (data && Array.isArray(data.questions) && data.questions.length) {
            finishWith(data.questions, 'gemini');
          } else {
            finishWith(generateLocalQuiz(md, counts), 'local-ai');
          }
        })
        .catch(() => {
          finishWith(generateLocalQuiz(md, counts), 'local-ai');
        });
    } else {
      // Pure local AI mode — instant & zero API key required
      setTimeout(() => finishWith(generateLocalQuiz(md, counts), 'local-ai'), 220);
    }
  }

  function bindQzEvents() {
    const ov = createOverlay('cmx-qz-ov');
    ov.addEventListener('input', (e) => {
      const t = e.target;
      if (qzState.view === 'ai' && /^cmx-ai-(total|mcq|tf|short|essay)$/.test(t.id)) {
        syncTotalFromBreakdown(t.id);
        return;
      }
      if (qzState.view === 'build' && qzState.form) {
        if (t.id === 'cmx-qz-name') { qzState.set.name = t.value; qzState.dirtySet = true; }
        else if (t.id === 'cmx-qz-question') { qzState.form.question = t.value; qzState.dirtyForm = true; }
        else if (t.id === 'cmx-qz-exp') { qzState.form.explanation = t.value; qzState.dirtyForm = true; }
        else if (t.id === 'cmx-qz-ans-txt') { qzState.form.answer = t.value; qzState.dirtyForm = true; }
        else if (t.dataset.qzOpt != null) { qzState.form.options[+t.dataset.qzOpt] = t.value; qzState.dirtyForm = true; }
      }
      if (qzState.view === 'take' && t.dataset.qzInput) {
        qzState.answers[t.dataset.qzInput] = t.value;
      }
    });
    ov.addEventListener('change', (e) => {
      const t = e.target;
      if (qzState.view === 'build' && t.dataset.qzAnsIdx != null) {
        qzState.form.answer = +t.dataset.qzAnsIdx;
        qzState.dirtyForm = true;
      }
    });
    ov.addEventListener('click', (e) => {
      const t = e.target;
      if (t === ov) return closeQz(false);
      if (t.closest('[data-qz-close]')) return closeQz(true);
      if (t.closest('[data-qz-hub]')) {
        qzState.view = 'hub';
        qzState.aiCtx = null;
        return renderQz();
      }
      if (t.closest('[data-qz-start-manual]')) return startNewQuizBuild();
      if (t.closest('[data-qz-start-ai]')) {
        qzState.view = 'ai';
        renderQz();
        checkAiStatus().then(() => { if (qzState.view === 'ai') renderQz(); });
        return;
      }
      const edBtn = t.closest('[data-qz-edit]');
      if (edBtn) return startEditQuizSet(edBtn.dataset.qzEdit);
      const tkBtn = t.closest('[data-qz-take]');
      if (tkBtn) return startTakeQuiz(tkBtn.dataset.qzTake, null);
      const delBtn = t.closest('[data-qz-del]');
      if (delBtn) {
        xConfirm(LANG() === 'vi' ? 'Xóa bộ câu hỏi này?' : 'Delete this quiz set?', { danger: true }).then((ok) => {
          if (!ok) return;
          qzSets = qzSets.filter((s) => s.id !== delBtn.dataset.qzDel);
          saveQz();
          renderQz();
          xToast(LANG() === 'vi' ? 'Đã xóa bộ câu hỏi' : 'Quiz deleted');
        });
        return;
      }
      // Question type switcher with unsaved input warning!
      const typeBtn = t.closest('[data-qz-type]');
      if (typeBtn) {
        const nextType = typeBtn.dataset.qzType;
        if (nextType === qzState.activeType) return;
        const doSwitch = () => {
          qzState.activeType = nextType;
          qzState.editingIdx = -1;
          qzState.form = blankForm(nextType);
          qzState.dirtyForm = false;
          renderQz();
        };
        if (qzState.dirtyForm && isFormHasContent(qzState.form)) {
          xConfirm(tr('qWarnSwitch'), { danger: true }).then((ok) => { if (ok) doSwitch(); });
        } else {
          doSwitch();
        }
        return;
      }
      // Exit builder with unsaved warning!
      if (t.closest('[data-qz-exit]')) {
        if (qzState.dirtyForm || qzState.dirtySet) {
          xConfirm(tr('qWarnExit'), { danger: true }).then((ok) => {
            if (ok) { qzState.dirtyForm = false; qzState.dirtySet = false; qzState.view = 'hub'; renderQz(); }
          });
        } else {
          qzState.view = 'hub';
          renderQz();
        }
        return;
      }
      if (t.closest('[data-qz-tf]')) {
        qzState.form.answer = t.closest('[data-qz-tf]').dataset.qzTf === 'true';
        qzState.dirtyForm = true;
        return renderQz();
      }
      if (t.closest('[data-qz-opt-add]')) {
        if (qzState.form.options.length < 6) {
          qzState.form.options.push('');
          qzState.dirtyForm = true;
          renderQz();
        }
        return;
      }
      const optRm = t.closest('[data-qz-opt-rm]');
      if (optRm) {
        const i = +optRm.dataset.qzOptRm;
        if (qzState.form.options.length > 2) {
          qzState.form.options.splice(i, 1);
          if (Number(qzState.form.answer) >= qzState.form.options.length) qzState.form.answer = 0;
          qzState.dirtyForm = true;
          renderQz();
        }
        return;
      }
      if (t.closest('[data-qz-clear-form]')) {
        qzState.editingIdx = -1;
        qzState.form = blankForm(qzState.activeType);
        qzState.dirtyForm = false;
        return renderQz();
      }
      if (t.closest('[data-qz-add-q]')) return saveCurrentQuestion();
      const qRm = t.closest('[data-qz-q-rm]');
      if (qRm) {
        e.stopPropagation();
        const idx = +qRm.dataset.qzQRm;
        qzState.set.questions.splice(idx, 1);
        if (qzState.editingIdx === idx) { qzState.editingIdx = -1; qzState.form = blankForm(qzState.activeType); qzState.dirtyForm = false; }
        qzState.dirtySet = true;
        return renderQz();
      }
      const qEd = t.closest('[data-qz-q-edit]');
      if (qEd) {
        const idx = +qEd.dataset.qzQEdit;
        const loadItem = () => {
          const item = qzState.set.questions[idx];
          if (!item) return;
          qzState.activeType = item.type;
          qzState.editingIdx = idx;
          qzState.form = JSON.parse(JSON.stringify(item));
          if (item.type === 'mcq' && !Array.isArray(qzState.form.options)) qzState.form.options = ['', '', '', ''];
          qzState.dirtyForm = false;
          renderQz();
        };
        if (qzState.dirtyForm && isFormHasContent(qzState.form)) {
          xConfirm(tr('qWarnSwitch'), { danger: true }).then((ok) => { if (ok) loadItem(); });
        } else {
          loadItem();
        }
        return;
      }
      if (t.closest('[data-qz-finish]')) {
        // Auto-offer saving pending question if user typed one
        const finishSave = () => {
          const set = qzState.set;
          if (!set.questions.length) {
            xToast(LANG() === 'vi' ? 'Hãy thêm ít nhất 1 câu hỏi trước khi bấm Xong!' : 'Add at least 1 question first!');
            return;
          }
          set.name = (set.name || '').trim() || (LANG() === 'vi' ? 'Bộ câu hỏi mới' : 'New Quiz Set');
          set.updated = Date.now();
          const idx = qzSets.findIndex((s) => s.id === set.id);
          if (idx >= 0) qzSets[idx] = set;
          else qzSets.unshift(set);
          saveQz();
          qzState.dirtyForm = false;
          qzState.dirtySet = false;
          xToast(LANG() === 'vi' ? `Đã lưu bộ "${set.name}" (${set.questions.length} câu)!` : `Saved "${set.name}"!`);
          qzState.view = 'hub';
          renderQz();
        };
        if (qzState.dirtyForm && isFormHasContent(qzState.form)) {
          if (saveCurrentQuestion()) finishSave();
        } else {
          finishSave();
        }
        return;
      }
      if (t.closest('[data-qz-ai-go]')) return handleAiGenerate();
      const pick = t.closest('[data-qz-pick]');
      if (pick && !qzState.submitted) {
        const qid = pick.dataset.qzPick;
        const val = pick.dataset.val;
        const parsedVal = val === 'true' ? true : val === 'false' ? false : Number(val);
        qzState.answers[qid] = parsedVal;
        const card = pick.closest('.cmx-q-card');
        if (card) {
          card.querySelectorAll(`[data-qz-pick="${qid.replace(/"/g, '\\"')}"]`).forEach((btn) => {
            const isSel = btn.dataset.val === val;
            if (btn.classList.contains('cmx-q-opt-btn')) {
              btn.classList.toggle('selected', isSel);
            } else {
              btn.classList.toggle('pri', isSel);
            }
          });
        }
        return;
      }
      if (t.closest('[data-qz-submit]')) {
        const bdPrev = ov.querySelector('.cmx-bd');
        const savedScroll = bdPrev ? bdPrev.scrollTop : 0;
        qzState.submitted = true;
        renderQz();
        const bdNext = ov.querySelector('.cmx-bd');
        if (bdNext) bdNext.scrollTop = savedScroll;
        const banner = ov.querySelector('.cmx-score-big');
        if (banner) {
          xToast((LANG() === 'vi' ? 'Đã nộp bài! Điểm: ' : 'Submitted! Score: ') + banner.textContent.trim());
        }
        return;
      }
      const esBtn = t.closest('[data-qz-es]');
      if (esBtn) {
        const bdPrev = ov.querySelector('.cmx-bd');
        const savedScroll = bdPrev ? bdPrev.scrollTop : 0;
        qzState.essayGrades[esBtn.dataset.qzEs] = esBtn.dataset.val === 'true';
        renderQz();
        const bdNext = ov.querySelector('.cmx-bd');
        if (bdNext) bdNext.scrollTop = savedScroll;
        return;
      }
      if (t.closest('[data-qz-retry-all]')) {
        return startTakeQuiz(qzState.set.id, null);
      }
      const rw = t.closest('[data-qz-retry-wrong]');
      if (rw) {
        return startTakeQuiz(qzState.set.id, rw.dataset.qzRetryWrong.split(',').filter(Boolean));
      }
    });
  }

  // Global capture-phase keyboard handler for Flashcards (Space to flip, Arrows to nav) & modals (Escape)
  document.addEventListener('keydown', (e) => {
    const fcOv = document.getElementById('cmx-fc-ov');
    const qzOv = document.getElementById('cmx-qz-ov');
    const cfOv = document.getElementById('cmx-confirm-ov');
    if (cfOv && cfOv.classList.contains('open')) return;

    if (fcOv && fcOv.classList.contains('open')) {
      const inInput = /INPUT|TEXTAREA|SELECT/.test(e.target.tagName);
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        closeFc(false);
        return;
      }
      if (fcState.view === 'study' && !inInput) {
        if (e.code === 'Space' || e.key === ' ') {
          e.stopPropagation();
          e.preventDefault();
          flipFcCard();
        } else if (e.key === 'ArrowRight') {
          e.stopPropagation();
          e.preventDefault();
          moveFcCard(1);
        } else if (e.key === 'ArrowLeft') {
          e.stopPropagation();
          e.preventDefault();
          moveFcCard(-1);
        } else if (e.key === '1') {
          e.stopPropagation();
          markFcCard('again');
        } else if (e.key === '2') {
          e.stopPropagation();
          markFcCard('known');
        }
      }
      return;
    }

    if (qzOv && qzOv.classList.contains('open')) {
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        closeQz(false);
      }
    }
  }, true);

  // Expose openers
  window.__CMX.openFlashcards = openFlashcards;
  window.__CMX.openQuizHub = openQuizHub;
  window.__CMX.initStudyModules = function () {
    loadFc();
    loadQz();
    bindFcEvents();
    bindQzEvents();
  };
})();
