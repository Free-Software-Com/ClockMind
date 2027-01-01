/* ClockMind Learning Lab, Chain Reaction Simulator & Web Image UI Upgrade */
(function () {
  'use strict';

  const C = (window.CMX = window.CMX || {});
  const LANG = () => (window.__LANG || 'vi');
  const BEST_KEY = 'cml-lab-best-v1';

  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');

  const norm = (s) =>
    String(s || '')
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/đ/g, 'd')
      .replace(/[^a-z0-9\s]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

  const shuffle = (arr) => {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  function loadBest() {
    try {
      return JSON.parse(localStorage.getItem(BEST_KEY) || '{}') || {};
    } catch (_e) {
      return {};
    }
  }
  function saveBest(key, val) {
    const b = loadBest();
    b[key] = val;
    try {
      localStorage.setItem(BEST_KEY, JSON.stringify(b));
    } catch (_e) {}
  }

  function mapKey() {
    try {
      return String((typeof S !== 'undefined' && S && S.id) || (typeof S !== 'undefined' && S && S.root && S.root.t) || 'default');
    } catch (_e) {
      return 'default';
    }
  }

  function T() {
    const lg = LANG();
    if (lg === 'en') {
      return {
        btnLab: 'Lab',
        btnLabTip: 'Chain reaction simulator & study games built from this mind map',
        title: 'Learning Lab & Simulator',
        sub: 'Interactive chain reactions and active-recall games powered by your current mind map.',
        wiTitle: 'Web image',
        wiSub: 'Search free photos or paste a direct image URL.',
        wiSearch: 'Search',
        wiClose: 'Close',
        wiGoogle: 'Google Images',
        wiQPh: 'Image keyword…',
        wiUPh: 'Or paste image URL (https://…) and press Enter',
        tabs: {
          chain: 'Chain Reaction',
          match: 'Match Pairs',
          cloze: 'Fill Blanks',
          seq: 'Order Steps',
          quiz: 'Speed Quiz',
          stats: 'Stats & Insights',
        },
        emptyTitle: 'Add a few branches first',
        emptyBody: 'This mind map needs at least 3 cells to run simulations and learning games.',
        emptyAi: 'Open AI to build an outline',
        // Chain
        chainHint: 'Click any cell to trigger the cascade. Switch to Block mode to test what-if impact.',
        modeLabel: 'Propagation',
        modes: { bfs: 'Breadth wave (BFS)', dfs: 'Deep chain (DFS)', up: 'Reverse to root' },
        blockMode: 'Click mode',
        clickTrigger: 'Trigger origin',
        clickBlock: 'Block / unblock cell',
        speed: 'Step speed',
        maxDepth: 'Wave depth',
        run: 'Run',
        pause: 'Pause',
        step: 'Next step',
        reset: 'Reset',
        loop: 'Loop cascade',
        statActive: 'Activated',
        statBlocked: 'Cut off',
        statDepth: 'Depth reached',
        statStep: 'Step',
        logTitle: 'Event log',
        logEmpty: 'Press Run or click a cell to start the chain reaction.',
        originLbl: 'Origin',
        blockedLbl: 'Blocked',
        // Match
        matchMode: 'Pair mode',
        matchParentChild: 'Parent ↔ Child',
        matchTitleNote: 'Title ↔ Note',
        matchMoves: 'Moves',
        matchTime: 'Time',
        matchPairs: 'Matched',
        matchBest: 'Best',
        matchNew: 'New board',
        matchDone: (m, sec) => `Completed in ${sec}s with ${m} moves.`,
        matchNoNotes: 'Add notes to at least 3 cells to use Title ↔ Note mode.',
        // Cloze
        clozeDiff: 'Difficulty',
        clozeEasy: 'Leaves only',
        clozeMed: '50% hidden',
        clozeHard: '80% hidden',
        clozeCheck: 'Check',
        clozeHint: 'Hint',
        clozeReveal: 'Reveal all',
        clozeNew: 'Shuffle blanks',
        clozeScore: (ok, total) => `Recalled ${ok} / ${total}`,
        clozePh: 'Type answer…',
        // Seq
        seqBranch: 'Branch',
        seqCheck: 'Check order',
        seqShuffle: 'Shuffle',
        seqNone: 'Add at least 3 child cells under any branch to play Order Steps.',
        seqResult: (ok, total) => `${ok} / ${total} in the right spot`,
        seqRight: 'Correct spot',
        seqMoveUp: 'Move earlier',
        seqMoveDown: 'Move later',
        // Quiz
        quizNext: 'Next',
        quizRetryMissed: 'Review missed',
        quizRestart: 'New quiz',
        quizScore: 'Score',
        quizStreak: 'Streak',
        quizPath: 'Path',
        quizQChild: (p) => `Which item is a child branch of "${p}"?`,
        quizQParent: (c) => `Which branch directly contains "${c}"?`,
        quizQNote: (n) => `Which cell matches this note: "${n}"?`,
        quizCorrect: 'Correct',
        quizWrong: 'Not quite',
        quizDone: (ok, tot) => `Finished ${ok} / ${tot} correct.`,
      };
    }
    if (lg === 'zh') {
      return {
        btnLab: '模拟学习',
        btnLabTip: '基于当前导图的连锁反应模拟器与记忆小游戏',
        title: '学习实验室与模拟器',
        sub: '直接基于当前思维导图生成连锁反应模拟与互动记忆游戏。',
        wiTitle: '网络图片',
        wiSub: '搜索免费图片或粘贴图片链接。',
        wiSearch: '搜索',
        wiClose: '关闭',
        wiGoogle: 'Google 图片',
        wiQPh: '输入图片关键词…',
        wiUPh: '或粘贴图片链接 (https://…) 后按回车',
        tabs: {
          chain: '连锁反应',
          match: '配对游戏',
          cloze: '填空记忆',
          seq: '顺序排列',
          quiz: '快速测验',
          stats: '统计与分析',
        },
        emptyTitle: '请先添加几个分支',
        emptyBody: '当前导图至少需要 3 个节点才能运行模拟与小游戏。',
        emptyAi: '打开 AI 生成大纲',
        chainHint: '点击任意节点设为触发起点；切换到“阻断模式”可模拟缺少某一步的连锁影响。',
        modeLabel: '传播方式',
        modes: { bfs: '广度波浪 (BFS)', dfs: '深度链条 (DFS)', up: '反向回溯至根' },
        blockMode: '点击模式',
        clickTrigger: '设为起点',
        clickBlock: '阻断 / 恢复节点',
        speed: '步进速度',
        maxDepth: '传播层数',
        run: '运行',
        pause: '暂停',
        step: '单步',
        reset: '重置',
        loop: '循环播放',
        statActive: '已触发',
        statBlocked: '受阻断',
        statDepth: '当前层数',
        statStep: '步骤',
        logTitle: '事件记录',
        logEmpty: '点击运行或节点以开始模拟连锁反应。',
        originLbl: '起点',
        blockedLbl: '已阻断',
        matchMode: '配对方式',
        matchParentChild: '父节点 ↔ 子节点',
        matchTitleNote: '标题 ↔ 备注',
        matchMoves: '步数',
        matchTime: '用时',
        matchPairs: '已配对',
        matchBest: '最佳',
        matchNew: '重新洗牌',
        matchDone: (m, sec) => `已完成！用时 ${sec} 秒，共 ${m} 步。`,
        matchNoNotes: '请先为至少 3 个节点添加备注。',
        clozeDiff: '难度',
        clozeEasy: '仅末级',
        clozeMed: '隐藏 50%',
        clozeHard: '隐藏 80%',
        clozeCheck: '检查',
        clozeHint: '提示',
        clozeReveal: '全部显示',
        clozeNew: '重新抽题',
        clozeScore: (ok, total) => `已记住 ${ok} / ${total}`,
        clozePh: '输入答案…',
        seqBranch: '分支',
        seqCheck: '检查顺序',
        seqShuffle: '打乱',
        seqNone: '请先在任意分支下添加至少 3 个子节点。',
        seqResult: (ok, total) => `${ok} / ${total} 位置正确`,
        seqRight: '位置正确',
        seqMoveUp: '应靠前',
        seqMoveDown: '应靠后',
        quizNext: '下一题',
        quizRetryMissed: '复习错题',
        quizRestart: '重新开始',
        quizScore: '得分',
        quizStreak: '连对',
        quizPath: '路径',
        quizQChild: (p) => `以下哪项是「${p}」的子分支？`,
        quizQParent: (c) => `「${c}」直接属于哪个分支？`,
        quizQNote: (n) => `以下备注对应哪个节点：「${n}」？`,
        quizCorrect: '回答正确',
        quizWrong: '答错了',
        quizDone: (ok, tot) => `已完成：答对 ${ok} / ${tot} 题。`,
      };
    }
    return {
      btnLab: 'Phòng thí nghiệm',
      btnLabTip: 'Phòng thí nghiệm học tập, kiểm chứng thông tin & game từ sơ đồ này',
      title: 'Phòng thí nghiệm & Game học tập',
      sub: 'Kiểm chứng thông tin, mô phỏng phản ứng dây chuyền và game ghi nhớ trực tiếp từ sơ đồ hiện tại.',
      wiTitle: 'Tìm ảnh web',
      wiSub: 'Tìm ảnh miễn phí hoặc dán link ảnh trực tiếp vào ô.',
      wiSearch: 'Tìm ảnh',
      wiClose: 'Đóng',
      wiGoogle: 'Google Hình ảnh',
      wiQPh: 'Nhập từ khóa tìm ảnh…',
      wiUPh: 'Hoặc dán link ảnh (https://…) rồi nhấn Enter',
      tabs: {
        chain: 'Phản ứng dây chuyền',
        match: 'Ghép cặp',
        cloze: 'Đục lỗ ghi nhớ',
        seq: 'Sắp xếp trình tự',
        quiz: 'Trắc nghiệm nhanh',
        stats: 'Thống kê & Nhận xét',
      },
      emptyTitle: 'Cần thêm vài nhánh để bắt đầu',
      emptyBody: 'Sơ đồ cần ít nhất 3 ô để chạy mô phỏng và tạo game học tập.',
      emptyAi: 'Mở AI để tạo dàn ý',
      chainHint: 'Bấm vào ô bất kỳ để kích hoạt phản ứng. Chuyển sang chế độ Cắt đứt để thử kịch bản thiếu bước (What-if).',
      modeLabel: 'Kiểu lan truyền',
      modes: { bfs: 'Lan rộng theo tầng (BFS)', dfs: 'Đi sâu dây chuyền (DFS)', up: 'Truy ngược về gốc' },
      blockMode: 'Thao tác khi bấm ô',
      clickTrigger: 'Chọn điểm phát',
      clickBlock: 'Cắt đứt / nối lại',
      speed: 'Tốc độ bước',
      maxDepth: 'Độ sâu lan truyền',
      run: 'Chạy',
      pause: 'Tạm dừng',
      step: 'Bước tiếp',
      reset: 'Đặt lại',
      loop: 'Tự lặp lại',
      statActive: 'Đã kích hoạt',
      statBlocked: 'Bị cắt đứt',
      statDepth: 'Tầng đạt tới',
      statStep: 'Bước',
      logTitle: 'Dòng sự kiện',
      logEmpty: 'Nhấn Chạy hoặc bấm trực tiếp vào một ô để bắt đầu phản ứng dây chuyền.',
      originLbl: 'Gốc phát',
      blockedLbl: 'Đã ngắt',
      matchMode: 'Kiểu ghép',
      matchParentChild: 'Nhánh cha ↔ Nhánh con',
      matchTitleNote: 'Tiêu đề ô ↔ Ghi chú',
      matchMoves: 'Lượt',
      matchTime: 'Thời gian',
      matchPairs: 'Đã ghép',
      matchBest: 'Kỷ lục',
      matchNew: 'Ván mới',
      matchDone: (m, sec) => `Hoàn thành trong ${sec} giây với ${m} lượt ghép.`,
      matchNoNotes: 'Cần ít nhất 3 ô có ghi chú để chơi chế độ Tiêu đề ↔ Ghi chú.',
      clozeDiff: 'Mức độ',
      clozeEasy: 'Ẩn lá',
      clozeMed: 'Ẩn 50%',
      clozeHard: 'Ẩn 80%',
      clozeCheck: 'Kiểm tra',
      clozeHint: 'Gợi ý',
      clozeReveal: 'Hiện tất cả',
      clozeNew: 'Đổi bộ khác',
      clozeScore: (ok, total) => `Đã nhớ ${ok} / ${total}`,
      clozePh: 'Gõ đáp án…',
      seqBranch: 'Nhánh',
      seqCheck: 'Kiểm tra thứ tự',
      seqShuffle: 'Xáo trộn',
      seqNone: 'Hãy thêm ít nhất 3 ô con vào một nhánh để chơi Sắp xếp trình tự.',
      seqResult: (ok, total) => `${ok} / ${total} ô đúng vị trí`,
      seqRight: 'Đúng chỗ',
      seqMoveUp: 'Cần lên trên',
      seqMoveDown: 'Cần xuống dưới',
      quizNext: 'Câu tiếp',
      quizRetryMissed: 'Ôn câu sai',
      quizRestart: 'Làm lại',
      quizScore: 'Điểm',
      quizStreak: 'Chuỗi đúng',
      quizPath: 'Đường dẫn',
      quizQChild: (p) => `Mục nào là nhánh con trực tiếp của “${p}”?`,
      quizQParent: (c) => `“${c}” nằm trực tiếp trong nhánh nào?`,
      quizQNote: (n) => `Ghi chú sau thuộc về ô nào: “${n}”?`,
      quizCorrect: 'Chính xác',
      quizWrong: 'Chưa đúng',
      quizDone: (ok, tot) => `Hoàn thành: đúng ${ok} / ${tot} câu.`,
    };
  }

  function injectStyles() {
    if (document.getElementById('cml-styles')) return;
    const st = document.createElement('style');
    st.id = 'cml-styles';
    st.textContent = `
      /* ===== WEB IMAGE DIALOG UPGRADE (#wiD) ===== */
      #wiD {
        background: rgba(15, 23, 42, 0.56) !important;
        backdrop-filter: blur(8px);
        -webkit-backdrop-filter: blur(8px);
        padding: 16px !important;
      }
      #wiD.cml-wi > div {
        background: var(--panel-solid, var(--panel, #fff)) !important;
        color: var(--ink, #0f172a) !important;
        border: 1px solid var(--line, rgba(15,23,42,.14)) !important;
        border-radius: 20px !important;
        max-width: 820px !important;
        width: min(820px, 95vw) !important;
        max-height: 88vh !important;
        padding: 0 !important;
        gap: 0 !important;
        overflow: hidden !important;
        box-shadow: 0 28px 68px rgba(2, 6, 23, 0.42) !important;
      }
      .cml-wi-hd {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        padding: 16px 20px;
        border-bottom: 1px solid var(--line, rgba(15,23,42,.12));
        background: color-mix(in srgb, var(--panel-solid, #fff) 86%, var(--soft, #f1f5f9));
      }
      .cml-wi-hd h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.01em;
        color: var(--ink, #0f172a);
      }
      .cml-wi-hd p {
        margin: 2px 0 0;
        font-size: 12px;
        color: var(--mute, #64748b);
      }
      .cml-wi-bd {
        padding: 16px 20px 18px;
        display: flex;
        flex-direction: column;
        gap: 12px;
        overflow: hidden;
        flex: 1;
        min-height: 0;
      }
      #wiD.cml-wi .cml-wi-row {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: nowrap;
      }
      #wiD.cml-wi input#wiQ,
      #wiD.cml-wi input#wiU {
        flex: 1;
        min-width: 0;
        height: 40px;
        padding: 0 14px !important;
        border-radius: 11px !important;
        border: 1px solid var(--line, rgba(15,23,42,.15)) !important;
        background: var(--soft, #f1f5f9) !important;
        color: var(--ink, #0f172a) !important;
        font-size: 13.5px !important;
        outline: none !important;
        transition: border-color 150ms cubic-bezier(0.16, 1, 0.3, 1), box-shadow 150ms ease, background 150ms ease;
      }
      #wiD.cml-wi input#wiQ:focus,
      #wiD.cml-wi input#wiU:focus {
        border-color: var(--acc, #2563eb) !important;
        background: var(--panel-solid, #fff) !important;
        box-shadow: 0 0 0 3px color-mix(in srgb, var(--acc, #2563eb) 20%, transparent) !important;
      }
      #wiD.cml-wi button#wiS,
      #wiD.cml-wi button#wiG,
      #wiD.cml-wi button#wiX {
        height: 40px;
        padding: 0 18px;
        border-radius: 11px;
        font-family: inherit;
        font-size: 13px;
        font-weight: 600;
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        border: 1px solid transparent;
        transition: transform 140ms cubic-bezier(0.16, 1, 0.3, 1), background 140ms ease, border-color 140ms ease, box-shadow 140ms ease, color 140ms ease;
      }
      #wiD.cml-wi button#wiS {
        background: var(--acc, #2563eb);
        color: #fff;
        box-shadow: 0 4px 12px color-mix(in srgb, var(--acc, #2563eb) 32%, transparent);
      }
      #wiD.cml-wi button#wiS:hover {
        filter: brightness(1.07);
        transform: translateY(-1px);
      }
      #wiD.cml-wi button#wiS:active { transform: translateY(0); }
      #wiD.cml-wi button#wiG {
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        border-color: var(--line, rgba(15,23,42,.16));
      }
      #wiD.cml-wi button#wiG:hover {
        border-color: var(--acc, #2563eb);
        background: var(--panel-solid, #fff);
        color: var(--acc, #2563eb);
        transform: translateY(-1px);
      }
      #wiD.cml-wi button#wiX {
        height: 36px;
        padding: 0 14px;
        background: transparent;
        color: var(--mute, #64748b);
        border-color: var(--line, rgba(15,23,42,.14));
      }
      #wiD.cml-wi button#wiX:hover {
        color: var(--ink, #0f172a);
        background: var(--soft, #f1f5f9);
        border-color: var(--line, rgba(15,23,42,.26));
      }
      #wiD.cml-wi #wiS:focus-visible,
      #wiD.cml-wi #wiG:focus-visible,
      #wiD.cml-wi #wiX:focus-visible {
        outline: 2px solid var(--acc, #2563eb);
        outline-offset: 2px;
      }
      #wiD.cml-wi #wiR {
        display: grid !important;
        grid-template-columns: repeat(auto-fill, minmax(136px, 1fr)) !important;
        gap: 10px !important;
        min-height: 120px !important;
        max-height: 52vh;
        overflow: auto !important;
        padding: 2px 2px 4px;
      }
      #wiD.cml-wi #wiR button {
        border-radius: 12px !important;
        border: 1px solid var(--line, rgba(15,23,42,.12)) !important;
        overflow: hidden !important;
        background: var(--soft, #f1f5f9) !important;
        transition: transform 160ms cubic-bezier(0.16, 1, 0.3, 1), border-color 160ms ease, box-shadow 160ms ease;
      }
      #wiD.cml-wi #wiR button:hover {
        transform: translateY(-2px);
        border-color: var(--acc, #2563eb) !important;
        box-shadow: 0 8px 18px color-mix(in srgb, var(--acc, #2563eb) 22%, transparent);
      }
      #wiD.cml-wi #wiR button img {
        transition: transform 220ms cubic-bezier(0.16, 1, 0.3, 1);
      }
      #wiD.cml-wi #wiR button:hover img {
        transform: scale(1.04);
      }
      #wiD.cml-wi #wiM {
        font-size: 12.5px;
        color: var(--mute, #64748b);
        min-height: 16px;
        opacity: 1 !important;
      }
      @media (max-width: 600px) {
        #wiD.cml-wi .cml-wi-row { flex-wrap: wrap; }
        #wiD.cml-wi button#wiG { width: 100%; }
      }

      /* ===== LEARNING LAB MODAL ===== */
      #cml-ov {
        position: fixed;
        inset: 0;
        width: 100%;
        height: 100dvh;
        max-width: 100vw;
        box-sizing: border-box;
        z-index: 99980;
        display: none;
        align-items: stretch;
        justify-content: stretch;
        padding: 0;
        overflow: hidden;
        background: var(--panel-solid, var(--panel, #fff));
      }
      #cml-ov *, #cml-ov *::before, #cml-ov *::after {
        box-sizing: border-box;
      }
      #cml-ov.open { display: flex; }
      .cml-dlg {
        width: 100%;
        max-width: 100vw;
        height: 100dvh;
        max-height: 100dvh;
        min-width: 0;
        min-height: 0;
        display: flex;
        flex-direction: column;
        background: var(--panel-solid, var(--panel, #fff));
        color: var(--ink, #0f172a);
        border: 0;
        border-radius: 0;
        box-shadow: none;
        overflow: hidden;
        user-select: text;
      }
      .cml-hd {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-width: 0;
        padding: max(10px, env(safe-area-inset-top, 10px)) 18px 10px;
        border-bottom: 1px solid var(--line, rgba(15,23,42,.12));
        background: color-mix(in srgb, var(--panel-solid, #fff) 90%, var(--soft, #f1f5f9));
        flex: none;
      }
      .cml-hd > div {
        min-width: 0;
        flex: 1;
      }
      .cml-hd h3 {
        margin: 0;
        font-size: 16px;
        font-weight: 700;
        letter-spacing: -0.015em;
        color: var(--ink, #0f172a);
      }
      .cml-hd-sub {
        font-size: 11.5px;
        color: var(--mute, #64748b);
        margin-top: 1px;
        line-height: 1.3;
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cml-tabs {
        display: flex;
        gap: 4px;
        min-width: 0;
        max-width: 100%;
        padding: 6px 18px 7px;
        border-bottom: 1px solid var(--line, rgba(15,23,42,.1));
        background: var(--panel-solid, #fff);
        overflow-x: auto;
        -webkit-overflow-scrolling: touch;
        scrollbar-width: thin;
        scrollbar-color: color-mix(in srgb, var(--line, #cbd5e1) 55%, transparent) transparent;
        flex: none;
      }
      .cml-tabs::-webkit-scrollbar { height: 4px; }
      .cml-tabs::-webkit-scrollbar-track { background: transparent; }
      .cml-tabs::-webkit-scrollbar-thumb {
        background: color-mix(in srgb, var(--line, #cbd5e1) 55%, transparent);
        border-radius: 99px;
      }
      .cml-tabs button {
        border: 1px solid transparent;
        background: transparent;
        color: var(--mute, #64748b);
        padding: 7px 12px;
        border-radius: 9px;
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        white-space: nowrap;
        flex-shrink: 0;
        cursor: pointer;
        transition: background 140ms ease, color 140ms ease, border-color 140ms ease;
      }
      .cml-tabs button:hover {
        color: var(--ink, #0f172a);
        background: var(--soft, #f1f5f9);
      }
      .cml-tabs button.on {
        color: var(--ink, #0f172a);
        background: var(--soft, #f1f5f9);
        border-color: var(--line, rgba(15,23,42,.14));
      }
      .cml-body {
        flex: 1;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
        display: flex;
        flex-direction: column;
      }
      .cml-btn {
        height: 36px;
        padding: 0 14px;
        border-radius: 9px;
        border: 1px solid var(--line, rgba(15,23,42,.16));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font-family: inherit;
        font-size: 12.5px;
        font-weight: 600;
        white-space: nowrap;
        cursor: pointer;
        transition: background 140ms ease, border-color 140ms ease, color 140ms ease, transform 120ms ease;
      }
      .cml-btn:hover:not(:disabled) {
        border-color: var(--acc, #2563eb);
        color: var(--acc, #2563eb);
      }
      .cml-btn:disabled { opacity: 0.48; cursor: not-allowed; }
      .cml-btn.pri {
        background: var(--acc, #2563eb);
        border-color: var(--acc, #2563eb);
        color: #fff;
      }
      .cml-btn.pri:hover:not(:disabled) {
        filter: brightness(1.07);
        color: #fff;
      }
      .cml-btn.on {
        background: var(--acc, #2563eb);
        border-color: var(--acc, #2563eb);
        color: #fff;
      }
      .cml-btn.ghost {
        background: transparent;
      }
      .cml-num { font-variant-numeric: tabular-nums; }
      .cml-meta {
        font-size: 12.5px;
        color: var(--mute, #64748b);
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
      }
      .cml-sep { opacity: 0.45; }

      /* Empty state */
      .cml-empty {
        flex: 1;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        text-align: center;
        padding: 40px 24px;
        gap: 10px;
      }
      .cml-empty h4 { margin: 0; font-size: 16px; color: var(--ink); }
      .cml-empty p { margin: 0 0 8px; font-size: 13px; color: var(--mute); max-width: 380px; line-height: 1.5; }

      /* ===== CHAIN REACTION TWO-ZONE LAYOUT ===== */
      .cml-split {
        flex: 1;
        min-height: 0;
        height: 100%;
        display: grid;
        grid-template-columns: minmax(0, 1fr) 332px;
      }
      .cml-stage {
        position: relative;
        min-width: 0;
        min-height: 0;
        overflow: auto;
        background:
          radial-gradient(color-mix(in srgb, var(--line, #cbd5e1) 58%, transparent) 1px, transparent 1px),
          var(--soft, #f8fafc);
        background-size: 22px 22px;
        padding: 12px;
        display: flex;
        align-items: safe center;
        justify-content: safe center;
      }
      .cml-stage.cml-fit {
        overflow: hidden;
        padding: 10px;
        align-items: center;
        justify-content: center;
      }
      .cml-stage svg {
        display: block;
        max-width: 100%;
        height: auto;
        flex-shrink: 0;
        overflow: visible;
      }
      .cml-stage.cml-fit svg {
        width: 100%;
        height: 100%;
        max-width: 100%;
        max-height: 100%;
        flex: 1 1 0;
        min-width: 0;
        min-height: 0;
        overflow: visible;
      }
      .cml-stage svg.cmp-radar-svg {
        width: 100%;
        max-width: 100%;
        height: 100%;
        max-height: 100%;
        flex: 1 1 0;
        min-width: 0;
        min-height: 0;
        overflow: hidden;
      }
      .cml-edge {
        fill: none;
        stroke: color-mix(in srgb, var(--mute, #64748b) 42%, transparent);
        stroke-width: 2;
        transition: stroke 220ms ease, stroke-width 220ms ease;
      }
      .cml-edge.active {
        stroke: var(--acc, #2563eb);
        stroke-width: 3;
      }
      .cml-edge.blocked {
        stroke: #dc2626;
        stroke-dasharray: 5 5;
        opacity: 0.55;
      }
      .cml-node { cursor: pointer; }
      .cml-node rect {
        fill: var(--panel-solid, #fff);
        stroke: var(--line, rgba(15,23,42,.22));
        stroke-width: 1.5;
        rx: 10;
        ry: 10;
        transition: fill 180ms ease, stroke 180ms ease, stroke-width 180ms ease;
      }
      .cml-node text {
        fill: var(--ink, #0f172a);
        font-size: 12.5px;
        font-weight: 600;
        pointer-events: none;
      }
      .cml-node .cml-nstate {
        font-size: 10px;
        font-weight: 700;
        fill: var(--mute, #64748b);
      }
      .cml-node.origin rect {
        fill: color-mix(in srgb, var(--acc, #2563eb) 16%, var(--panel-solid, #fff));
        stroke: var(--acc, #2563eb);
        stroke-width: 2.5;
      }
      .cml-node.active rect {
        fill: color-mix(in srgb, #0284c7 14%, var(--panel-solid, #fff));
        stroke: #0284c7;
        stroke-width: 2.2;
      }
      .cml-node.wave rect {
        fill: var(--acc, #2563eb);
        stroke: var(--acc, #2563eb);
        stroke-width: 2.5;
      }
      .cml-node.wave text,
      .cml-node.wave .cml-nstate {
        fill: #fff;
      }
      .cml-node.blocked rect {
        fill: color-mix(in srgb, #dc2626 12%, var(--panel-solid, #fff));
        stroke: #dc2626;
        stroke-dasharray: 5 4;
        stroke-width: 2;
      }
      .cml-node.blocked .cml-nstate { fill: #dc2626; }
      .cml-node.cut rect {
        fill: var(--soft, #f1f5f9);
        stroke: color-mix(in srgb, var(--mute, #64748b) 35%, transparent);
        opacity: 0.52;
      }
      .cml-pulse {
        fill: var(--acc, #2563eb);
        pointer-events: none;
      }
      .cml-deck {
        border-left: 1px solid var(--line, rgba(15,23,42,.12));
        background: var(--panel-solid, #fff);
        padding: 12px 14px max(12px, env(safe-area-inset-bottom, 12px));
        display: flex;
        flex-direction: column;
        gap: 10px;
        overflow-y: auto;
        min-height: 0;
      }
      .cml-deck > * { flex-shrink: 0; }
      .cml-field {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cml-field.cml-log-field {
        flex: 1 0 180px;
        min-height: 180px;
        max-height: 360px;
        overflow: hidden;
      }
      .cml-field label {
        font-size: 12px;
        font-weight: 600;
        color: var(--mute, #64748b);
        display: flex;
        justify-content: space-between;
        align-items: center;
      }
      .cml-field select,
      .cml-input {
        height: 36px;
        padding: 0 11px;
        border-radius: 9px;
        border: 1px solid var(--line, rgba(15,23,42,.16));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font-family: inherit;
        font-size: 12.5px;
      }
      .cml-field input[type="range"] {
        width: 100%;
        accent-color: var(--acc, #2563eb);
      }
      .cml-seg {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 4px;
        padding: 3px;
        background: var(--soft, #f1f5f9);
        border: 1px solid var(--line, rgba(15,23,42,.12));
        border-radius: 10px;
      }
      .cml-seg button {
        border: 0;
        background: transparent;
        color: var(--mute, #64748b);
        padding: 6px 8px;
        border-radius: 7px;
        font-family: inherit;
        font-size: 12px;
        font-weight: 600;
        line-height: 1.25;
        cursor: pointer;
        white-space: normal;
        text-align: center;
      }
      .cml-seg button.on {
        background: var(--panel-solid, #fff);
        color: var(--ink, #0f172a);
        box-shadow: 0 1px 4px rgba(15,23,42,.1);
      }
      .cml-stats {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 8px 12px;
        padding: 10px 0;
        border-top: 1px solid var(--line, rgba(15,23,42,.1));
        border-bottom: 1px solid var(--line, rgba(15,23,42,.1));
      }
      .cml-stat span {
        display: block;
        font-size: 11px;
        color: var(--mute, #64748b);
      }
      .cml-stat b {
        font-size: 18px;
        font-weight: 700;
        color: var(--ink, #0f172a);
        font-variant-numeric: tabular-nums;
      }
      .cml-log {
        flex: 1 1 auto;
        min-height: 0;
        overflow-y: auto;
        display: flex;
        flex-direction: column;
        gap: 4px;
        font-size: 12px;
        overscroll-behavior: contain;
      }
      .cml-log > * { flex-shrink: 0; }
      .cml-log-item {
        width: 100%;
        text-align: left;
        background: transparent;
        border: 0;
        border-bottom: 1px solid color-mix(in srgb, var(--line, #e2e8f0) 60%, transparent);
        padding: 6px 4px;
        color: var(--ink, #0f172a);
        cursor: pointer;
        font-family: inherit;
        font-size: 12px;
        line-height: 1.4;
        overflow-wrap: anywhere;
      }
      .cml-log-item:hover { color: var(--acc, #2563eb); }
      .cml-log-item span { color: var(--mute, #64748b); font-variant-numeric: tabular-nums; margin-right: 6px; }
      .cml-hint {
        font-size: 11.5px;
        line-height: 1.45;
        color: var(--mute, #64748b);
        margin: 0;
      }
      .cml-row-btns {
        display: flex;
        gap: 6px;
        flex-wrap: wrap;
      }

      /* ===== SCROLLABLE STUDY GAME PANES ===== */
      .cml-pane {
        flex: 1;
        width: 100%;
        min-width: 0;
        max-width: 100%;
        min-height: 0;
        overflow-y: auto;
        padding: 14px 20px max(16px, env(safe-area-inset-bottom, 16px));
        display: flex;
        flex-direction: column;
        gap: 12px;
      }
      .cml-pane > * { flex-shrink: 0; }
      .cml-toolbar {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        flex-wrap: wrap;
        padding-bottom: 10px;
        border-bottom: 1px solid var(--line, rgba(15,23,42,.1));
      }

      /* Match game */
      .cml-match-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px 18px;
        flex: 0 0 auto;
        align-content: start;
      }
      .cml-match-col {
        display: flex;
        flex-direction: column;
        gap: 7px;
      }
      .cml-tile {
        text-align: left;
        padding: 9px 13px;
        border-radius: 10px;
        border: 1px solid var(--line, rgba(15,23,42,.15));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font-family: inherit;
        font-size: 13px;
        line-height: 1.35;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease, transform 120ms ease, opacity 180ms ease;
      }
      .cml-tile:hover:not(:disabled) {
        border-color: var(--acc, #2563eb);
        background: var(--panel-solid, #fff);
        transform: translateY(-1px);
      }
      .cml-tile.sel {
        border-color: var(--acc, #2563eb);
        background: color-mix(in srgb, var(--acc, #2563eb) 14%, var(--panel-solid, #fff));
        box-shadow: 0 0 0 2px color-mix(in srgb, var(--acc, #2563eb) 22%, transparent);
      }
      .cml-tile.ok {
        border-color: #059669;
        background: color-mix(in srgb, #059669 12%, var(--panel-solid, #fff));
        color: #065f46;
        cursor: default;
        opacity: 0.72;
      }
      .cml-tile.bad {
        border-color: #dc2626;
        background: color-mix(in srgb, #dc2626 12%, var(--panel-solid, #fff));
      }

      /* Cloze / Active recall */
      .cml-cloze-list {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }
      .cml-cloze-row {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 8px;
        padding: 8px 10px;
        border-bottom: 1px solid color-mix(in srgb, var(--line, #e2e8f0) 65%, transparent);
        font-size: 13.5px;
      }
      .cml-cloze-row input {
        flex: 1;
        min-width: min(160px, 100%);
        max-width: 520px;
        height: 36px;
        padding: 0 10px;
        border-radius: 8px;
        border: 1px solid var(--line, rgba(15,23,42,.2));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font-family: inherit;
        font-size: 13px;
      }
      .cml-cloze-row input.ok {
        border-color: #059669;
        background: color-mix(in srgb, #059669 10%, var(--panel-solid, #fff));
      }
      .cml-cloze-row input.bad {
        border-color: #dc2626;
        background: color-mix(in srgb, #dc2626 9%, var(--panel-solid, #fff));
      }
      .cml-cloze-fb {
        font-size: 12px;
        color: var(--mute, #64748b);
      }

      /* Sequence game */
      .cml-seq-list {
        display: flex;
        flex-direction: column;
        gap: 8px;
        width: 100%;
        max-width: 100%;
      }
      .cml-seq-item {
        display: flex;
        align-items: center;
        flex-wrap: wrap;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 11px;
        border: 1px solid var(--line, rgba(15,23,42,.15));
        background: var(--soft, #f1f5f9);
      }
      .cml-seq-item.ok {
        border-color: #059669;
        background: color-mix(in srgb, #059669 10%, var(--panel-solid, #fff));
      }
      .cml-seq-item.bad {
        border-color: #d97706;
        background: color-mix(in srgb, #d97706 10%, var(--panel-solid, #fff));
      }
      .cml-seq-idx {
        font-size: 12.5px;
        font-weight: 700;
        color: var(--mute, #64748b);
        min-width: 24px;
        font-variant-numeric: tabular-nums;
      }
      .cml-seq-txt {
        flex: 1;
        min-width: 0;
        overflow-wrap: anywhere;
        font-size: 13.5px;
        font-weight: 600;
      }

      /* Speed Quiz */
      .cml-quiz-card {
        width: 100%;
        max-width: 100%;
        display: flex;
        flex-direction: column;
        gap: 14px;
        padding: 8px 0;
      }
      .cml-quiz-q {
        font-size: 18px;
        font-weight: 700;
        line-height: 1.45;
        letter-spacing: -0.01em;
        color: var(--ink, #0f172a);
        margin: 0;
      }
      .cml-quiz-opts {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 10px;
      }
      .cml-quiz-opt {
        text-align: left;
        padding: 13px 15px;
        border-radius: 11px;
        border: 1px solid var(--line, rgba(15,23,42,.16));
        background: var(--soft, #f1f5f9);
        color: var(--ink, #0f172a);
        font-family: inherit;
        font-size: 13.5px;
        line-height: 1.4;
        cursor: pointer;
        transition: border-color 140ms ease, background 140ms ease;
      }
      .cml-quiz-opt:hover:not(:disabled) {
        border-color: var(--acc, #2563eb);
        background: var(--panel-solid, #fff);
      }
      .cml-quiz-opt.ok {
        border-color: #059669;
        background: color-mix(in srgb, #059669 14%, var(--panel-solid, #fff));
      }
      .cml-quiz-opt.bad {
        border-color: #dc2626;
        background: color-mix(in srgb, #dc2626 12%, var(--panel-solid, #fff));
      }
      .cml-note-line {
        font-size: 13px;
        color: var(--mute, #64748b);
        padding: 10px 0;
        border-top: 1px solid var(--line, rgba(15,23,42,.1));
      }

      /* ===== STATS & INSIGHTS TAB ===== */
      .cml-kpi-strip {
        display: grid;
        grid-template-columns: repeat(6, minmax(0, 1fr));
        gap: 10px;
        padding-bottom: 14px;
        border-bottom: 1px solid var(--line, rgba(15,23,42,.1));
      }
      .cml-kpi {
        padding: 10px 12px;
        border-radius: 12px;
        background: var(--soft, #f1f5f9);
      }
      .cml-kpi span {
        display: block;
        font-size: 11.5px;
        color: var(--mute, #64748b);
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
      }
      .cml-kpi b {
        display: block;
        margin-top: 3px;
        font-size: 20px;
        font-weight: 700;
        color: var(--ink, #0f172a);
        font-variant-numeric: tabular-nums;
      }
      .cml-kpi small {
        display: block;
        margin-top: 1px;
        font-size: 11px;
        color: var(--mute, #64748b);
        font-variant-numeric: tabular-nums;
      }
      .cml-st-grid {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: 18px 24px;
      }
      .cml-st-sec h4 {
        margin: 0 0 10px;
        font-size: 14px;
        font-weight: 700;
        color: var(--ink, #0f172a);
      }
      .cml-bar-list {
        display: flex;
        flex-direction: column;
        gap: 9px;
      }
      .cml-bar-row {
        display: grid;
        grid-template-columns: minmax(90px, 160px) 1fr auto;
        align-items: center;
        gap: 10px;
        font-size: 12.5px;
      }
      .cml-bar-lbl {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        color: var(--ink, #0f172a);
      }
      .cml-bar-track {
        height: 9px;
        border-radius: 99px;
        background: var(--soft, #e2e8f0);
        overflow: hidden;
      }
      .cml-bar-fill {
        height: 100%;
        border-radius: 99px;
        background: var(--acc, #2563eb);
      }
      .cml-bar-fill.alt { background: #0284c7; }
      .cml-bar-val {
        font-size: 12px;
        color: var(--mute, #64748b);
        font-variant-numeric: tabular-nums;
        white-space: nowrap;
      }
      .cml-ins-list {
        display: flex;
        flex-direction: column;
      }
      .cml-ins-item {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        flex-wrap: wrap;
        gap: 12px;
        padding: 10px 0;
        border-bottom: 1px solid color-mix(in srgb, var(--line, #e2e8f0) 68%, transparent);
        font-size: 13px;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }
      .cml-ins-item:last-child { border-bottom: 0; }
      .cml-ins-tag {
        font-size: 11px;
        font-weight: 700;
        white-space: nowrap;
        margin-right: 8px;
      }
      .cml-ins-tag.ok { color: #059669; }
      .cml-ins-tag.warn { color: #b45309; }
      .cml-ins-tag.tip { color: var(--acc, #2563eb); }
      .cml-miss-list {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        font-size: 12.5px;
        color: var(--mute, #64748b);
      }

      @media (max-width: 960px) {
        .cml-kpi-strip { grid-template-columns: repeat(3, minmax(0, 1fr)); }
        .cml-st-grid { grid-template-columns: 1fr; }
      }
      @media (max-width: 820px) {
        #cml-ov {
          padding: 0;
          align-items: stretch;
        }
        .cml-dlg {
          width: 100%;
          height: 100dvh;
          max-height: 100dvh;
          border-radius: 0;
        }
        .cml-split {
          grid-template-columns: minmax(0, 1fr);
          grid-template-rows: minmax(0, 52%) minmax(0, 48%);
        }
        .cml-stage { padding: 8px; }
        .cml-deck { border-left: 0; border-top: 1px solid var(--line, rgba(15,23,42,.12)); padding: 10px 12px max(10px, env(safe-area-inset-bottom, 10px)); gap: 8px; }
        .cml-field.cml-log-field { flex: 1 0 140px; min-height: 140px; max-height: 280px; }
        .cml-pane { padding: 12px 12px max(16px, env(safe-area-inset-bottom, 16px)); }
        .cml-match-grid, .cml-quiz-opts { grid-template-columns: 1fr; }
      }
      @media (max-width: 560px) {
        .cml-kpi-strip { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      }
      @media (prefers-reduced-motion: reduce) {
        .cml-edge, .cml-node rect, .cml-tile, #wiD.cml-wi button, #wiD.cml-wi #wiR button img {
          transition: none !important;
        }
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================================
  // 1. WEB IMAGE DIALOG BEAUTIFIER (#wiD)
  // =========================================================================
  function enhanceWebImageDialog(o) {
    if (!o || o.dataset.cmlUpgraded === '1') return;
    o.dataset.cmlUpgraded = '1';
    o.classList.add('cml-wi');
    const card = o.firstElementChild;
    if (!card) return;

    const L = T();
    const row1 = card.children[0];
    const row2 = card.children[1];
    const grid = o.querySelector('#wiR');
    const msg = o.querySelector('#wiM');
    const qInput = o.querySelector('#wiQ');
    const uInput = o.querySelector('#wiU');
    const btnS = o.querySelector('#wiS');
    const btnX = o.querySelector('#wiX');
    const btnG = o.querySelector('#wiG');

    const hd = document.createElement('div');
    hd.className = 'cml-wi-hd';
    const titleWrap = document.createElement('div');
    titleWrap.innerHTML = `<h3>${esc(L.wiTitle)}</h3><p>${esc(L.wiSub)}</p>`;
    hd.appendChild(titleWrap);
    if (btnX) {
      btnX.textContent = L.wiClose;
      hd.appendChild(btnX);
    }

    const bd = document.createElement('div');
    bd.className = 'cml-wi-bd';
    if (row1) {
      row1.removeAttribute('style');
      row1.className = 'cml-wi-row';
      bd.appendChild(row1);
    }
    if (row2) {
      row2.removeAttribute('style');
      row2.className = 'cml-wi-row';
      bd.appendChild(row2);
    }
    if (msg) bd.appendChild(msg);
    if (grid) bd.appendChild(grid);

    if (qInput) qInput.placeholder = L.wiQPh;
    if (uInput) uInput.placeholder = L.wiUPh;
    if (btnS) btnS.textContent = L.wiSearch;
    if (btnG) btnG.textContent = L.wiGoogle;

    card.appendChild(hd);
    card.appendChild(bd);

    const onEsc = (e) => {
      if (e.key === 'Escape' && document.body.contains(o)) {
        o.remove();
        window.removeEventListener('keydown', onEsc);
      }
    };
    window.addEventListener('keydown', onEsc);
  }

  function watchWebImageDialog() {
    const existing = document.getElementById('wiD');
    if (existing) enhanceWebImageDialog(existing);
    const obs = new MutationObserver((muts) => {
      for (const m of muts) {
        m.addedNodes.forEach((n) => {
          if (n && n.id === 'wiD') enhanceWebImageDialog(n);
        });
      }
    });
    obs.observe(document.body, { childList: true });
  }

  // =========================================================================
  // 2. TREE EXTRACTION HELPERS (FROM LIVE CLOCKMIND S.root)
  // =========================================================================
  function collectTree(maxNodes = 140) {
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
        hasUrl: Boolean(node.url && String(node.url).trim()),
        hasImg: Boolean(node.img && String(node.img).trim()),
        isTask: Boolean(node.chk),
        isDone: Boolean(node.done),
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
      const kids = Array.isArray(node.c) ? node.c : [];
      kids.forEach((k) => walk(k, item, depth + 1, curPath));
    };
    walk(root, null, 0, []);
    return { list, byId, maxDepth };
  }

  function layoutTree(tree) {
    const pos = {};
    const nodeW = 158;
    const nodeH = 44;
    const gapX = 56;
    const gapY = 18;
    let leafCursor = 0;

    const place = (id) => {
      const n = tree.byId[id];
      if (!n) return 0;
      const kids = n.childrenIds.filter((cid) => tree.byId[cid]);
      let y;
      if (!kids.length) {
        y = leafCursor * (nodeH + gapY);
        leafCursor += 1;
      } else {
        const ys = kids.map(place);
        y = (ys[0] + ys[ys.length - 1]) / 2;
      }
      const x = n.depth * (nodeW + gapX);
      pos[id] = { x, y, w: nodeW, h: nodeH };
      return y;
    };

    const root = tree.list[0];
    if (root) place(root.id);
    let maxX = 0;
    let maxY = 0;
    Object.values(pos).forEach((p) => {
      if (p.x + p.w > maxX) maxX = p.x + p.w;
      if (p.y + p.h > maxY) maxY = p.y + p.h;
    });
    return { pos, width: Math.max(420, maxX + 48), height: Math.max(260, maxY + 48) };
  }

  function trunc(s, max = 20) {
    const str = String(s || '');
    return str.length > max ? str.slice(0, max - 1) + '…' : str;
  }

  // =========================================================================
  // 3. LEARNING LAB MODAL
  // =========================================================================
  function openLabModal(initialTab) {
    injectStyles();
    let ov = document.getElementById('cml-ov');
    if (!ov) {
      ov = document.createElement('div');
      ov.id = 'cml-ov';
      document.body.appendChild(ov);
    }

    const L = T();
    const tree = collectTree(140);
    let tab = initialTab || 'chain';
    let timerId = null;
    let pulseRaf = null;

    const clearTimers = () => {
      if (timerId) { clearTimeout(timerId); timerId = null; }
      if (pulseRaf) { cancelAnimationFrame(pulseRaf); pulseRaf = null; }
      if (pro && pro.stopTimers) pro.stopTimers();
    };

    const close = () => {
      clearTimers();
      if (pro && pro.cleanup) pro.cleanup();
      ov.classList.remove('open');
      window.removeEventListener('keydown', onKey);
    };

    let pro = null;
    const proTabs = (C.labPro && typeof C.labPro.getTabs === 'function') ? C.labPro.getTabs() : {};
    const allTabs = {};
    if (proTabs.factcheck) allTabs.factcheck = proTabs.factcheck;
    Object.assign(allTabs, L.tabs, proTabs);
    if (C.labPro && typeof C.labPro.createSession === 'function') {
      pro = C.labPro.createSession(tree, {
        rerender: () => renderBody(),
        close,
        getTab: () => tab,
      });
    }

    const onKey = (e) => {
      if (e.key === 'Escape') close();
    };
    window.addEventListener('keydown', onKey);

    // ---- Shared state per tab ----
    const rootId = tree.list[0] ? tree.list[0].id : null;
    const selId = typeof sel !== 'undefined' && tree.byId[sel] ? String(sel) : rootId;

    const chain = {
      originId: selId || rootId,
      mode: 'bfs',
      clickMode: 'trigger',
      blocked: new Set(),
      speed: 480,
      maxDepth: Math.max(1, tree.maxDepth || 1),
      running: false,
      loop: false,
      steps: [],
      cursor: 0,
      activeSet: new Set(),
      waveSet: new Set(),
      cutSet: new Set(),
      activeEdges: new Set(),
      depthReached: 0,
      log: [],
    };

    const match = {
      mode: 'pc',
      round: null,
      selLeft: null,
      selRight: null,
      matched: new Set(),
      badPair: null,
      moves: 0,
      startedAt: 0,
      elapsed: 0,
      tickTimer: null,
    };

    const cloze = {
      diff: 'med',
      items: [],
      inputs: {},
      checked: false,
      hints: new Set(),
    };

    const seq = {
      branchId: null,
      order: [],
      targetIds: [],
      checked: false,
    };

    const quiz = {
      questions: [],
      idx: 0,
      picked: null,
      score: 0,
      streak: 0,
      missed: [],
      done: false,
    };

    function computeChainOrder() {
      const blocked = chain.blocked;
      const start = chain.originId;
      if (!start || !tree.byId[start]) return { steps: [], cut: new Set() };

      const steps = [];
      const visited = new Set();
      const cut = new Set();

      if (chain.mode === 'up') {
        let cur = tree.byId[start];
        let d = 0;
        let prev = null;
        while (cur && d <= chain.maxDepth) {
          if (blocked.has(cur.id)) {
            cut.add(cur.id);
            break;
          }
          steps.push({ id: cur.id, from: prev, depth: d });
          prev = cur.id;
          cur = cur.parentId ? tree.byId[cur.parentId] : null;
          d += 1;
        }
        return { steps, cut };
      }

      if (blocked.has(start)) {
        // mark whole subtree cut
        const q = [start];
        while (q.length) {
          const cid = q.shift();
          if (cut.has(cid)) continue;
          cut.add(cid);
          (tree.byId[cid]?.childrenIds || []).forEach((k) => q.push(k));
        }
        return { steps: [], cut };
      }

      const markSubtreeCut = (id) => {
        const stack = [id];
        while (stack.length) {
          const cid = stack.pop();
          if (cut.has(cid)) continue;
          cut.add(cid);
          (tree.byId[cid]?.childrenIds || []).forEach((k) => stack.push(k));
        }
      };

      if (chain.mode === 'dfs') {
        const dfs = (id, from, d) => {
          if (d > chain.maxDepth || visited.has(id)) return;
          if (blocked.has(id)) { markSubtreeCut(id); return; }
          visited.add(id);
          steps.push({ id, from, depth: d });
          (tree.byId[id]?.childrenIds || []).forEach((kid) => dfs(kid, id, d + 1));
        };
        dfs(start, null, 0);
      } else {
        const queue = [{ id: start, from: null, depth: 0 }];
        while (queue.length) {
          const cur = queue.shift();
          if (cur.depth > chain.maxDepth || visited.has(cur.id)) continue;
          if (blocked.has(cur.id)) { markSubtreeCut(cur.id); continue; }
          visited.add(cur.id);
          steps.push(cur);
          (tree.byId[cur.id]?.childrenIds || []).forEach((kid) => {
            if (!visited.has(kid)) queue.push({ id: kid, from: cur.id, depth: cur.depth + 1 });
          });
        }
      }
      return { steps, cut };
    }

    function resetChain(keepBlocked = true) {
      clearTimers();
      chain.running = false;
      if (!keepBlocked) chain.blocked.clear();
      const plan = computeChainOrder();
      chain.steps = plan.steps;
      chain.cutSet = plan.cut;
      chain.cursor = 0;
      chain.activeSet = new Set();
      chain.waveSet = new Set();
      chain.activeEdges = new Set();
      chain.depthReached = 0;
      chain.log = [];
    }

    function animatePulse(fromId, toId) {
      if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const svg = ov.querySelector('#cml-chain-svg');
      const path = svg && svg.querySelector(`[data-edge="${CSS.escape(fromId)}->${CSS.escape(toId)}"],[data-edge="${CSS.escape(toId)}->${CSS.escape(fromId)}"]`);
      if (!svg || !path || typeof path.getTotalLength !== 'function') return;
      const len = path.getTotalLength();
      const dot = document.createElementNS('http://www.w3.org/2000/svg', 'circle');
      dot.setAttribute('r', '5.5');
      dot.setAttribute('class', 'cml-pulse');
      svg.appendChild(dot);
      const t0 = performance.now();
      const dur = Math.min(420, Math.max(160, chain.speed * 0.85));
      const reverse = path.getAttribute('data-edge') === `${toId}->${fromId}`;
      const tick = (now) => {
        const p = Math.min(1, (now - t0) / dur);
        const dist = reverse ? len * (1 - p) : len * p;
        const pt = path.getPointAtLength(dist);
        dot.setAttribute('cx', pt.x);
        dot.setAttribute('cy', pt.y);
        dot.setAttribute('opacity', String(1 - p * 0.25));
        if (p < 1 && svg.contains(dot)) pulseRaf = requestAnimationFrame(tick);
        else dot.remove();
      };
      pulseRaf = requestAnimationFrame(tick);
    }

    function stepChain() {
      if (!chain.steps.length) return false;
      if (chain.cursor >= chain.steps.length) {
        if (chain.loop && chain.running) {
          resetChain(true);
          chain.running = true;
        } else {
          chain.running = false;
          renderBody();
          return false;
        }
      }
      const st = chain.steps[chain.cursor];
      chain.waveSet = new Set([st.id]);
      chain.activeSet.add(st.id);
      if (st.from) {
        chain.activeEdges.add(`${st.from}->${st.id}`);
        chain.activeEdges.add(`${st.id}->${st.from}`);
      }
      if (st.depth > chain.depthReached) chain.depthReached = st.depth;
      const node = tree.byId[st.id];
      const fromNode = st.from ? tree.byId[st.from] : null;
      chain.log.unshift({
        step: chain.cursor + 1,
        id: st.id,
        text: fromNode ? `${fromNode.title} → ${node.title}` : `${L.originLbl}: ${node.title}`,
      });
      chain.cursor += 1;
      renderBody();
      if (st.from) animatePulse(st.from, st.id);
      return true;
    }

    function scheduleChain() {
      if (!chain.running || tab !== 'chain') return;
      timerId = setTimeout(() => {
        if (!chain.running) return;
        const more = stepChain();
        if (more && chain.running) scheduleChain();
      }, chain.speed);
    }

    // ---- Match builder ----
    function buildMatch() {
      if (match.tickTimer) { clearInterval(match.tickTimer); match.tickTimer = null; }
      match.selLeft = null;
      match.selRight = null;
      match.matched = new Set();
      match.badPair = null;
      match.moves = 0;
      match.elapsed = 0;
      match.startedAt = Date.now();

      let pairs = [];
      if (match.mode === 'note') {
        pairs = shuffle(tree.list.filter((n) => n.note && n.note.length >= 2))
          .slice(0, 7)
          .map((n) => ({ id: n.id, left: n.title, right: trunc(n.note, 68) }));
      } else {
        pairs = shuffle(tree.list.filter((n) => n.parentId && tree.byId[n.parentId]))
          .slice(0, 7)
          .map((n) => ({ id: n.id, left: tree.byId[n.parentId].title, right: n.title }));
      }
      if (!pairs.length) {
        match.round = null;
        return;
      }
      match.round = {
        pairs,
        lefts: shuffle(pairs.map((p) => ({ id: p.id, text: p.left }))),
        rights: shuffle(pairs.map((p) => ({ id: p.id, text: p.right }))),
      };
      match.tickTimer = setInterval(() => {
        if (tab !== 'match' || !ov.classList.contains('open') || !match.round || match.matched.size >= match.round.pairs.length) {
          clearInterval(match.tickTimer);
          match.tickTimer = null;
          return;
        }
        match.elapsed = Math.floor((Date.now() - match.startedAt) / 1000);
        const el = ov.querySelector('#cml-match-time');
        if (el) el.textContent = match.elapsed + 's';
      }, 1000);
    }

    // ---- Cloze builder ----
    function buildCloze() {
      cloze.inputs = {};
      cloze.checked = false;
      cloze.hints = new Set();
      const nonRoot = tree.list.filter((n) => n.parentId);
      let pool = [];
      if (cloze.diff === 'easy') {
        pool = nonRoot.filter((n) => !n.childrenIds.length);
        if (!pool.length) pool = nonRoot;
      } else if (cloze.diff === 'hard') {
        pool = shuffle(nonRoot).slice(0, Math.max(1, Math.round(nonRoot.length * 0.8)));
      } else {
        pool = shuffle(nonRoot).slice(0, Math.max(1, Math.round(nonRoot.length * 0.5)));
      }
      const hiddenIds = new Set(pool.map((x) => x.id));
      cloze.items = tree.list.map((n) => ({ ...n, hidden: hiddenIds.has(n.id) }));
    }

    // ---- Sequence builder ----
    function getSeqBranches() {
      return tree.list.filter((n) => n.childrenIds.length >= 3);
    }
    function buildSeq(branchId) {
      const branches = getSeqBranches();
      if (!branches.length) { seq.branchId = null; seq.order = []; seq.targetIds = []; return; }
      const br = branches.find((b) => b.id === branchId) || branches[0];
      seq.branchId = br.id;
      seq.targetIds = br.childrenIds.slice();
      let shuffled = shuffle(seq.targetIds);
      if (shuffled.every((id, i) => id === seq.targetIds[i]) && shuffled.length > 1) {
        [shuffled[0], shuffled[1]] = [shuffled[1], shuffled[0]];
      }
      seq.order = shuffled;
      seq.checked = false;
    }

    // ---- Speed Quiz builder ----
    function buildQuiz(customQs) {
      quiz.idx = 0;
      quiz.picked = null;
      quiz.score = 0;
      quiz.streak = 0;
      quiz.missed = [];
      quiz.done = false;
      if (Array.isArray(customQs)) {
        quiz.questions = customQs;
        return;
      }
      const qs = [];
      const titles = Array.from(new Set(tree.list.map((n) => n.title)));
      const pickDistractors = (correct, pool, count = 3) => {
        const out = [];
        for (const x of shuffle(pool)) {
          if (x !== correct && !out.includes(x)) out.push(x);
          if (out.length >= count) break;
        }
        return out;
      };

      tree.list.forEach((n) => {
        if (n.parentId && tree.byId[n.parentId]) {
          const parent = tree.byId[n.parentId];
          const childTitles = new Set(parent.childrenIds.map((cid) => tree.byId[cid]?.title));
          const distChild = pickDistractors(n.title, titles.filter((t) => !childTitles.has(t) && t !== parent.title), 3);
          if (distChild.length >= 2) {
            qs.push({
              prompt: L.quizQChild(parent.title),
              answer: n.title,
              options: shuffle([n.title, ...distChild]),
              path: n.path.join(' → '),
            });
          }
          const distParent = pickDistractors(parent.title, titles.filter((t) => t !== n.title), 3);
          if (distParent.length >= 2) {
            qs.push({
              prompt: L.quizQParent(n.title),
              answer: parent.title,
              options: shuffle([parent.title, ...distParent]),
              path: n.path.join(' → '),
            });
          }
        }
        if (n.note && n.note.length >= 4) {
          const distNote = pickDistractors(n.title, titles, 3);
          if (distNote.length >= 2) {
            qs.push({
              prompt: L.quizQNote(trunc(n.note, 80)),
              answer: n.title,
              options: shuffle([n.title, ...distNote]),
              path: n.path.join(' → '),
            });
          }
        }
      });
      quiz.questions = shuffle(qs).slice(0, 10);
    }

    resetChain(false);
    buildMatch();
    buildCloze();
    buildSeq();
    buildQuiz();

    // ---- Rendering ----
    function renderChain() {
      const layout = layoutTree(tree);
      const edgesHtml = tree.list
        .filter((n) => n.parentId && layout.pos[n.id] && layout.pos[n.parentId])
        .map((n) => {
          const p = layout.pos[n.parentId];
          const c = layout.pos[n.id];
          const x1 = p.x + p.w;
          const y1 = p.y + p.h / 2;
          const x2 = c.x;
          const y2 = c.y + c.h / 2;
          const mx = (x1 + x2) / 2;
          const key1 = `${n.parentId}->${n.id}`;
          const key2 = `${n.id}->${n.parentId}`;
          const isAct = chain.activeEdges.has(key1) || chain.activeEdges.has(key2);
          const isBlk = chain.blocked.has(n.id) || chain.blocked.has(n.parentId) || (chain.cutSet.has(n.id) && chain.cutSet.has(n.parentId));
          const cls = `cml-edge${isAct ? ' active' : ''}${isBlk ? ' blocked' : ''}`;
          return `<path class="${cls}" data-edge="${esc(key1)}" d="M${x1 + 24},${y1 + 24} C${mx + 24},${y1 + 24} ${mx + 24},${y2 + 24} ${x2 + 24},${y2 + 24}"/>`;
        })
        .join('');

      const nodesHtml = tree.list
        .map((n) => {
          const p = layout.pos[n.id];
          if (!p) return '';
          const isOrigin = chain.originId === n.id;
          const isWave = chain.waveSet.has(n.id);
          const isActive = chain.activeSet.has(n.id);
          const isBlocked = chain.blocked.has(n.id);
          const isCut = !isBlocked && chain.cutSet.has(n.id);
          const cls = `cml-node${isOrigin ? ' origin' : ''}${isActive ? ' active' : ''}${isWave ? ' wave' : ''}${isBlocked ? ' blocked' : ''}${isCut ? ' cut' : ''}`;
          let stateTxt = '';
          if (isBlocked) stateTxt = '✕ ' + L.blockedLbl;
          else if (isWave) stateTxt = '▸ ' + L.statActive;
          else if (isOrigin) stateTxt = '● ' + L.originLbl;
          return `
            <g class="${cls}" data-node="${esc(n.id)}" transform="translate(${p.x + 24},${p.y + 24})">
              <title>${esc(n.path.join(' → '))}</title>
              <rect width="${p.w}" height="${p.h}"/>
              <text x="12" y="${stateTxt ? 20 : 27}">${esc(trunc(n.title, 18))}</text>
              ${stateTxt ? `<text class="cml-nstate" x="12" y="34">${esc(stateTxt)}</text>` : ''}
            </g>
          `;
        })
        .join('');

      return `
        <div class="cml-split">
          <div class="cml-stage cml-fit">
            <svg id="cml-chain-svg" viewBox="0 0 ${layout.width} ${layout.height}" preserveAspectRatio="xMidYMid meet">
              ${edgesHtml}
              ${nodesHtml}
            </svg>
          </div>
          <aside class="cml-deck">
            <div class="cml-row-btns">
              <button type="button" class="cml-btn pri" id="cml-ch-run">${esc(chain.running ? L.pause : L.run)}</button>
              <button type="button" class="cml-btn" id="cml-ch-step">${esc(L.step)}</button>
              <button type="button" class="cml-btn" id="cml-ch-reset">${esc(L.reset)}</button>
            </div>
            <div class="cml-field">
              <label>${esc(L.blockMode)}</label>
              <div class="cml-seg">
                <button type="button" class="${chain.clickMode === 'trigger' ? 'on' : ''}" data-cmode="trigger">${esc(L.clickTrigger)}</button>
                <button type="button" class="${chain.clickMode === 'block' ? 'on' : ''}" data-cmode="block">${esc(L.clickBlock)}</button>
              </div>
            </div>
            <div class="cml-field">
              <label for="cml-ch-mode">${esc(L.modeLabel)}</label>
              <select id="cml-ch-mode">
                <option value="bfs" ${chain.mode === 'bfs' ? 'selected' : ''}>${esc(L.modes.bfs)}</option>
                <option value="dfs" ${chain.mode === 'dfs' ? 'selected' : ''}>${esc(L.modes.dfs)}</option>
                <option value="up" ${chain.mode === 'up' ? 'selected' : ''}>${esc(L.modes.up)}</option>
              </select>
            </div>
            <div class="cml-field">
              <label for="cml-ch-speed"><span>${esc(L.speed)}</span><span class="cml-num" id="cml-ch-speed-val">${chain.speed} ms</span></label>
              <input id="cml-ch-speed" type="range" min="150" max="1200" step="30" value="${chain.speed}">
            </div>
            <div class="cml-field">
              <label for="cml-ch-depth"><span>${esc(L.maxDepth)}</span><span class="cml-num" id="cml-ch-depth-val">${chain.maxDepth}</span></label>
              <input id="cml-ch-depth" type="range" min="1" max="${Math.max(1, tree.maxDepth)}" step="1" value="${chain.maxDepth}">
            </div>
            <label style="display:flex;align-items:center;gap:8px;font-size:12.5px;cursor:pointer">
              <input id="cml-ch-loop" type="checkbox" ${chain.loop ? 'checked' : ''}>
              <span>${esc(L.loop)}</span>
            </label>
            <div class="cml-stats">
              <div class="cml-stat"><span>${esc(L.statActive)}</span><b>${chain.activeSet.size} / ${tree.list.length}</b></div>
              <div class="cml-stat"><span>${esc(L.statBlocked)}</span><b>${chain.cutSet.size}</b></div>
              <div class="cml-stat"><span>${esc(L.statDepth)}</span><b>${chain.depthReached}</b></div>
              <div class="cml-stat"><span>${esc(L.statStep)}</span><b>${chain.cursor} / ${chain.steps.length}</b></div>
            </div>
            <div class="cml-field cml-log-field">
              <label>${esc(L.logTitle)}</label>
              <div class="cml-log">
                ${chain.log.length
                  ? chain.log.map((item) => `<button type="button" class="cml-log-item" data-log-id="${esc(item.id)}"><span>#${item.step}</span>${esc(item.text)}</button>`).join('')
                  : `<p class="cml-hint">${esc(L.logEmpty)}</p>`}
              </div>
            </div>
            <p class="cml-hint">${esc(L.chainHint)}</p>
          </aside>
        </div>
      `;
    }

    function renderMatch() {
      const bestMap = loadBest();
      const bKey = `match:${mapKey()}:${match.mode}`;
      const best = bestMap[bKey];
      const total = match.round ? match.round.pairs.length : 0;
      const done = match.round && match.matched.size >= total && total > 0;
      return `
        <div class="cml-pane">
          <div class="cml-toolbar">
            <div class="cml-row-btns" style="align-items:center">
              <select id="cml-match-mode" class="cml-input">
                <option value="pc" ${match.mode === 'pc' ? 'selected' : ''}>${esc(L.matchParentChild)}</option>
                <option value="note" ${match.mode === 'note' ? 'selected' : ''}>${esc(L.matchTitleNote)}</option>
              </select>
              <button type="button" class="cml-btn pri" id="cml-match-new">${esc(L.matchNew)}</button>
            </div>
            <div class="cml-meta cml-num">
              <span>${esc(L.matchPairs)}: <b>${match.matched.size}/${total}</b></span>
              <span class="cml-sep">·</span>
              <span>${esc(L.matchMoves)}: <b>${match.moves}</b></span>
              <span class="cml-sep">·</span>
              <span>${esc(L.matchTime)}: <b id="cml-match-time">${match.elapsed}s</b></span>
              ${best != null ? `<span class="cml-sep">·</span><span>${esc(L.matchBest)}: <b>${best}s</b></span>` : ''}
            </div>
          </div>
          ${!match.round ? `<div class="cml-empty"><p>${esc(match.mode === 'note' ? L.matchNoNotes : L.emptyBody)}</p></div>` : `
            ${done ? `<div class="cml-note-line" style="color:#059669;font-weight:700">${esc(L.matchDone(match.moves, match.elapsed))}</div>` : ''}
            <div class="cml-match-grid">
              <div class="cml-match-col">
                ${match.round.lefts.map((it, idx) => {
                  const isOk = match.matched.has(it.id);
                  const isSel = match.selLeft === idx;
                  const isBad = match.badPair && match.badPair.l === idx;
                  return `<button type="button" class="cml-tile${isOk ? ' ok' : ''}${isSel ? ' sel' : ''}${isBad ? ' bad' : ''}" data-ml="${idx}" ${isOk ? 'disabled' : ''}>${isOk ? '✓ ' : ''}${esc(it.text)}</button>`;
                }).join('')}
              </div>
              <div class="cml-match-col">
                ${match.round.rights.map((it, idx) => {
                  const isOk = match.matched.has(it.id);
                  const isSel = match.selRight === idx;
                  const isBad = match.badPair && match.badPair.r === idx;
                  return `<button type="button" class="cml-tile${isOk ? ' ok' : ''}${isSel ? ' sel' : ''}${isBad ? ' bad' : ''}" data-mr="${idx}" ${isOk ? 'disabled' : ''}>${isOk ? '✓ ' : ''}${esc(it.text)}</button>`;
                }).join('')}
              </div>
            </div>
          `}
        </div>
      `;
    }

    function renderCloze() {
      const blanks = cloze.items.filter((x) => x.hidden);
      let okCount = 0;
      blanks.forEach((x) => {
        if (norm(cloze.inputs[x.id]) && norm(cloze.inputs[x.id]) === norm(x.title)) okCount++;
      });
      return `
        <div class="cml-pane">
          <div class="cml-toolbar">
            <div class="cml-row-btns" style="align-items:center">
              <div class="cml-seg" style="display:flex;width:auto">
                <button type="button" class="${cloze.diff === 'easy' ? 'on' : ''}" data-cdiff="easy">${esc(L.clozeEasy)}</button>
                <button type="button" class="${cloze.diff === 'med' ? 'on' : ''}" data-cdiff="med">${esc(L.clozeMed)}</button>
                <button type="button" class="${cloze.diff === 'hard' ? 'on' : ''}" data-cdiff="hard">${esc(L.clozeHard)}</button>
              </div>
              <button type="button" class="cml-btn pri" id="cml-cl-check">${esc(L.clozeCheck)}</button>
              <button type="button" class="cml-btn" id="cml-cl-reveal">${esc(L.clozeReveal)}</button>
              <button type="button" class="cml-btn" id="cml-cl-new">${esc(L.clozeNew)}</button>
            </div>
            <div class="cml-meta cml-num">${esc(L.clozeScore(okCount, blanks.length))}</div>
          </div>
          <div class="cml-cloze-list">
            ${cloze.items.map((item) => {
              const pad = Math.min(5, item.depth) * 20;
              if (!item.hidden) {
                return `<div class="cml-cloze-row" style="padding-left:${10 + pad}px"><span style="font-weight:${item.depth === 0 ? 700 : 500}">${esc(item.title)}</span></div>`;
              }
              const val = cloze.inputs[item.id] || '';
              const isOk = cloze.checked && norm(val) && norm(val) === norm(item.title);
              const isBad = cloze.checked && !isOk;
              const hinted = cloze.hints.has(item.id);
              const hintTxt = item.title.slice(0, Math.max(1, Math.ceil(item.title.length * 0.35))) + '…';
              return `
                <div class="cml-cloze-row" style="padding-left:${10 + pad}px">
                  <input type="text" class="${isOk ? 'ok' : isBad ? 'bad' : ''}" data-cid="${esc(item.id)}" value="${esc(val)}" placeholder="${esc(hinted ? hintTxt : L.clozePh)}">
                  <button type="button" class="cml-btn ghost" data-chint="${esc(item.id)}" style="height:32px;padding:0 10px">${esc(L.clozeHint)}</button>
                  ${cloze.checked ? `<span class="cml-cloze-fb" style="color:${isOk ? '#059669' : '#dc2626'}">${isOk ? '✓' : esc(item.title)}</span>` : ''}
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function renderSeq() {
      const branches = getSeqBranches();
      if (!branches.length) {
        return `<div class="cml-pane"><div class="cml-empty"><p>${esc(L.seqNone)}</p></div></div>`;
      }
      let okCount = 0;
      if (seq.checked) {
        seq.order.forEach((id, i) => { if (id === seq.targetIds[i]) okCount++; });
      }
      return `
        <div class="cml-pane">
          <div class="cml-toolbar">
            <div class="cml-row-btns" style="align-items:center">
              <select id="cml-seq-br" class="cml-input">
                ${branches.map((b) => `<option value="${esc(b.id)}" ${b.id === seq.branchId ? 'selected' : ''}>${esc(b.title)} (${b.childrenIds.length})</option>`).join('')}
              </select>
              <button type="button" class="cml-btn pri" id="cml-seq-check">${esc(L.seqCheck)}</button>
              <button type="button" class="cml-btn" id="cml-seq-shuf">${esc(L.seqShuffle)}</button>
            </div>
            ${seq.checked ? `<div class="cml-meta cml-num">${esc(L.seqResult(okCount, seq.targetIds.length))}</div>` : ''}
          </div>
          <div class="cml-seq-list">
            ${seq.order.map((id, i) => {
              const targetIdx = seq.targetIds.indexOf(id);
              const isOk = seq.checked && i === targetIdx;
              const isBad = seq.checked && i !== targetIdx;
              const fb = isOk ? '✓ ' + L.seqRight : isBad ? (targetIdx < i ? '↑ ' + L.seqMoveUp : '↓ ' + L.seqMoveDown) : '';
              return `
                <div class="cml-seq-item${isOk ? ' ok' : isBad ? ' bad' : ''}">
                  <span class="cml-seq-idx">${i + 1}.</span>
                  <span class="cml-seq-txt">${esc(tree.byId[id]?.title || '')}</span>
                  ${fb ? `<span class="cml-cloze-fb" style="color:${isOk ? '#059669' : '#b45309'}">${esc(fb)}</span>` : ''}
                  <button type="button" class="cml-btn" data-sup="${i}" ${i === 0 ? 'disabled' : ''} style="height:32px;padding:0 10px">↑</button>
                  <button type="button" class="cml-btn" data-sdn="${i}" ${i === seq.order.length - 1 ? 'disabled' : ''} style="height:32px;padding:0 10px">↓</button>
                </div>
              `;
            }).join('')}
          </div>
        </div>
      `;
    }

    function renderQuiz() {
      if (!quiz.questions.length) {
        return `<div class="cml-pane"><div class="cml-empty"><p>${esc(L.emptyBody)}</p></div></div>`;
      }
      if (quiz.done) {
        return `
          <div class="cml-pane">
            <div class="cml-empty">
              <h4>${esc(L.quizDone(quiz.score, quiz.questions.length))}</h4>
              <div class="cml-row-btns" style="margin-top:8px">
                ${quiz.missed.length ? `<button type="button" class="cml-btn" id="cml-qz-missed">${esc(L.quizRetryMissed)} (${quiz.missed.length})</button>` : ''}
                <button type="button" class="cml-btn pri" id="cml-qz-restart">${esc(L.quizRestart)}</button>
              </div>
            </div>
          </div>
        `;
      }
      const q = quiz.questions[quiz.idx];
      const answered = quiz.picked !== null;
      const isRight = answered && quiz.picked === q.answer;
      return `
        <div class="cml-pane">
          <div class="cml-toolbar">
            <div class="cml-meta cml-num">
              <span>${quiz.idx + 1} / ${quiz.questions.length}</span>
              <span class="cml-sep">·</span>
              <span>${esc(L.quizScore)}: <b>${quiz.score}</b></span>
              <span class="cml-sep">·</span>
              <span>${esc(L.quizStreak)}: <b>${quiz.streak}</b></span>
            </div>
            <button type="button" class="cml-btn" id="cml-qz-restart">${esc(L.quizRestart)}</button>
          </div>
          <div class="cml-quiz-card">
            <p class="cml-quiz-q">${esc(q.prompt)}</p>
            <div class="cml-quiz-opts">
              ${q.options.map((opt) => {
                let cls = 'cml-quiz-opt';
                if (answered) {
                  if (opt === q.answer) cls += ' ok';
                  else if (opt === quiz.picked) cls += ' bad';
                }
                return `<button type="button" class="${cls}" data-qopt="${esc(opt)}" ${answered ? 'disabled' : ''}>${esc(opt)}</button>`;
              }).join('')}
            </div>
            ${answered ? `
              <div class="cml-note-line">
                <b style="color:${isRight ? '#059669' : '#dc2626'}">${esc(isRight ? L.quizCorrect : L.quizWrong)}</b>
                <span class="cml-sep"> · </span>
                <span>${esc(L.quizPath)}: ${esc(q.path)}</span>
              </div>
              <div class="cml-row-btns">
                <button type="button" class="cml-btn pri" id="cml-qz-next">${esc(L.quizNext)}</button>
              </div>
            ` : ''}
          </div>
        </div>
      `;
    }

    function renderStats() {
      const lg = LANG();
      const sT = lg === 'en' ? {
        totalNodes: 'Total cells',
        topBranches: 'Main branches',
        maxDepth: 'Max depth',
        withNotes: 'With notes',
        withMedia: 'Links / images',
        totalWords: 'Total words',
        depthChart: 'Distribution by level',
        branchChart: 'Main branch balance',
        insightsTitle: 'Observations & study advice',
        missingTitle: 'Cells worth adding short notes to',
        historyTitle: 'Saved study records on this device',
        lvlLbl: (d) => d === 0 ? 'Level 0 (Root)' : `Level ${d}`,
        noBranches: 'Add level-1 branches to inspect balance.',
        noHistory: 'Play Match Pairs or Speed Quiz to record progress here.',
        matchBestLbl: (m, s) => m === 'pc' ? `Match (Parent ↔ Child) best: ${s}s` : `Match (Title ↔ Note) best: ${s}s`,
        quizBestLbl: (sc, tot) => `Latest Speed Quiz: ${sc}/${tot}`,
        tagWarn: '▲ NOTE',
        tagTip: '◆ TIP',
        tagOk: '● GOOD',
        tryBtn: 'Open',
      } : lg === 'zh' ? {
        totalNodes: '节点总数',
        topBranches: '一级分支',
        maxDepth: '最大层级',
        withNotes: '含备注',
        withMedia: '含链接/图片',
        totalWords: '总字数',
        depthChart: '各层级节点分布',
        branchChart: '主分支均衡度',
        insightsTitle: '结构分析与学习建议',
        missingTitle: '建议补充简短备注的节点',
        historyTitle: '本机学习记录',
        lvlLbl: (d) => d === 0 ? '第 0 层 (根)' : `第 ${d} 层`,
        noBranches: '添加一级分支后可查看均衡度。',
        noHistory: '完成配对游戏或快速测验后将自动记录在此。',
        matchBestLbl: (m, s) => m === 'pc' ? `配对（父↔子）最佳：${s}秒` : `配对（标题↔备注）最佳：${s}秒`,
        quizBestLbl: (sc, tot) => `最近快速测验：${sc}/${tot}`,
        tagWarn: '▲ 注意',
        tagTip: '◆ 建议',
        tagOk: '● 良好',
        tryBtn: '前往',
      } : {
        totalNodes: 'Tổng số ô',
        topBranches: 'Nhánh cấp 1',
        maxDepth: 'Độ sâu tối đa',
        withNotes: 'Ô có ghi chú',
        withMedia: 'Liên kết / ảnh',
        totalWords: 'Tổng số từ',
        depthChart: 'Phân bố số ô theo tầng',
        branchChart: 'Độ cân đối các nhánh chính',
        insightsTitle: 'Nhận xét & đề xuất học tập',
        missingTitle: 'Một số ô nên bổ sung ghi chú ngắn',
        historyTitle: 'Kết quả ôn tập đã lưu trên máy',
        lvlLbl: (d) => d === 0 ? 'Tầng 0 (Gốc)' : `Tầng ${d}`,
        noBranches: 'Hãy thêm nhánh cấp 1 để so sánh độ cân đối.',
        noHistory: 'Hoàn thành Ghép cặp hoặc Trắc nghiệm nhanh để lưu thành tích tại đây.',
        matchBestLbl: (m, s) => m === 'pc' ? `Kỷ lục Ghép cặp (Cha ↔ Con): ${s}s` : `Kỷ lục Ghép cặp (Ô ↔ Ghi chú): ${s}s`,
        quizBestLbl: (sc, tot) => `Lần Trắc nghiệm gần nhất: ${sc}/${tot}`,
        tagWarn: '▲ LƯU Ý',
        tagTip: '◆ GỢI Ý',
        tagOk: '● TỐT',
        tryBtn: 'Mở ngay',
      };

      const total = tree.list.length;
      const nonRoot = tree.list.filter((n) => n.depth > 0);
      const leaves = tree.list.filter((n) => !n.childrenIds.length);
      const withNotes = tree.list.filter((n) => n.note && n.note.length > 0);
      const withMedia = tree.list.filter((n) => n.hasUrl || n.hasImg);
      const tasks = tree.list.filter((n) => n.isTask);
      const tasksDone = tasks.filter((n) => n.isDone).length;
      const totalWords = tree.list.reduce((acc, n) => {
        const txt = `${n.title} ${n.note}`.trim();
        return acc + (txt ? txt.split(/\s+/).length : 0);
      }, 0);
      const notePct = total ? Math.round((withNotes.length / total) * 100) : 0;

      // Depth distribution
      const byDepth = {};
      tree.list.forEach((n) => { byDepth[n.depth] = (byDepth[n.depth] || 0) + 1; });
      const depthRows = Object.keys(byDepth)
        .map(Number)
        .sort((a, b) => a - b)
        .map((d) => ({ depth: d, count: byDepth[d], pct: total ? Math.round((byDepth[d] / total) * 100) : 0 }));
      const maxDepthCount = Math.max(1, ...depthRows.map((r) => r.count));

      // Top-level branch subtree sizes
      const rootNode = tree.list[0];
      const countSubtree = (id) => {
        let c = 1;
        const st = [id];
        const seen = new Set();
        while (st.length) {
          const cur = st.pop();
          if (seen.has(cur)) continue;
          seen.add(cur);
          (tree.byId[cur]?.childrenIds || []).forEach((k) => { c += 1; st.push(k); });
        }
        return c;
      };
      const branchRows = (rootNode ? rootNode.childrenIds : [])
        .map((id) => tree.byId[id])
        .filter(Boolean)
        .map((b) => ({ id: b.id, title: b.title, count: countSubtree(b.id) }))
        .sort((a, b) => b.count - a.count)
        .map((r) => ({ ...r, pct: nonRoot.length ? Math.round((r.count / nonRoot.length) * 100) : 0 }));
      const maxBranchCount = Math.max(1, ...branchRows.map((r) => r.count));

      // Duplicate titles check
      const titleMap = {};
      tree.list.forEach((n) => {
        const k = norm(n.title);
        if (k && k.length > 1) titleMap[k] = (titleMap[k] || []).concat(n.title);
      });
      const dups = Object.values(titleMap).filter((arr) => arr.length >= 2).map((arr) => arr[0]);

      // Overloaded parents (> 7 direct children)
      const overloaded = tree.list.filter((n) => n.childrenIds.length >= 8).sort((a, b) => b.childrenIds.length - a.childrenIds.length);

      // Insights computed strictly from real tree measurements
      const insights = [];
      if (branchRows.length >= 2 && branchRows[0].pct >= 50) {
        insights.push({
          cls: 'warn', tag: sT.tagWarn,
          text: lg === 'en'
            ? `Branch “${branchRows[0].title}” holds ${branchRows[0].pct}% of the map (${branchRows[0].count} cells). Consider splitting it into clearer top-level branches.`
            : lg === 'zh'
            ? `主分支“${branchRows[0].title}”占比达到 ${branchRows[0].pct}%（${branchRows[0].count} 个节点），结构偏重，建议拆分以更均衡。`
            : `Nhánh “${branchRows[0].title}” chiếm tới ${branchRows[0].pct}% nội dung (${branchRows[0].count} ô). Nên tách nhỏ hoặc cân lại các nhánh chính cho dễ nhớ.`,
        });
      } else if (branchRows.length >= 3) {
        insights.push({
          cls: 'ok', tag: sT.tagOk,
          text: lg === 'en'
            ? `Your ${branchRows.length} main branches are reasonably balanced (largest is ${branchRows[0].pct}%).`
            : lg === 'zh'
            ? `${branchRows.length} 个一级分支分布较均衡（最大占比 ${branchRows[0].pct}%）。`
            : `${branchRows.length} nhánh chính được phân bổ khá cân đối (nhánh lớn nhất chiếm ${branchRows[0].pct}%).`,
        });
      }

      if (overloaded.length) {
        const o = overloaded[0];
        insights.push({
          cls: 'warn', tag: sT.tagWarn,
          text: lg === 'en'
            ? `“${o.title}” has ${o.childrenIds.length} direct children. Grouping them into 2–3 sub-themes makes recall much faster.`
            : lg === 'zh'
            ? `“${o.title}”下有 ${o.childrenIds.length} 个并列子节点，建议再分 2–3 组以降低记忆负担。`
            : `“${o.title}” đang có ${o.childrenIds.length} nhánh con trực tiếp (hơi nhiều để nhớ một lúc). Nên gom thành 2–3 nhóm nhỏ.`,
        });
      }

      if (tree.maxDepth >= 5) {
        insights.push({
          cls: 'tip', tag: sT.tagTip,
          text: lg === 'en'
            ? `This map reaches ${tree.maxDepth} levels deep — ideal for reviewing cause-and-effect in Chain Reaction.`
            : lg === 'zh'
            ? `导图层级达 ${tree.maxDepth} 层，非常适合用“连锁反应”梳理因果流程。`
            : `Sơ đồ sâu ${tree.maxDepth} tầng — rất hợp để chạy thử mô phỏng Phản ứng dây chuyền để nắm luồng nguyên nhân → hệ quả.`,
          jump: 'chain',
        });
      }

      if (notePct < 35) {
        insights.push({
          cls: 'tip', tag: sT.tagTip,
          text: lg === 'en'
            ? `Only ${notePct}% of cells have notes (${withNotes.length}/${total}). Adding brief definitions unlocks Title ↔ Note matching and stronger flashcards.`
            : lg === 'zh'
            ? `目前仅 ${notePct}% 的节点含有备注（${withNotes.length}/${total}）。补充简短解释后可解锁“标题↔备注”配对和更好的闪卡。`
            : `Mới có ${notePct}% số ô có ghi chú (${withNotes.length}/${total}). Thêm giải thích ngắn sẽ giúp Flashcard và game Ghép cặp (Ô ↔ Ghi chú) hiệu quả hơn nhiều.`,
        });
      } else {
        insights.push({
          cls: 'ok', tag: sT.tagOk,
          text: lg === 'en'
            ? `Good note coverage (${notePct}%). Try Title ↔ Note Match Pairs to test real comprehension.`
            : lg === 'zh'
            ? `备注覆盖率良好（${notePct}%），建议体验“标题↔备注”配对来检验理解程度。`
            : `Tỷ lệ ghi chú tốt (${notePct}%). Bạn có thể chơi ngay Ghép cặp (Ô ↔ Ghi chú) để kiểm tra hiểu sâu.`,
          jump: 'match',
        });
      }

      if (dups.length) {
        insights.push({
          cls: 'warn', tag: sT.tagWarn,
          text: lg === 'en'
            ? `Found repeated titles: ${dups.slice(0, 4).join(', ')}. Renaming them avoids confusion in quizzes.`
            : lg === 'zh'
            ? `检测到重复标题：${dups.slice(0, 4).join('、')}，建议区分命名以免测验混淆。`
            : `Phát hiện tên ô bị trùng: ${dups.slice(0, 4).join(', ')}. Nên đổi tên rõ nghĩa hơn để tránh nhầm khi làm trắc nghiệm.`,
        });
      }

      if (tasks.length) {
        const tp = Math.round((tasksDone / tasks.length) * 100);
        insights.push({
          cls: tp === 100 ? 'ok' : 'tip', tag: tp === 100 ? sT.tagOk : sT.tagTip,
          text: lg === 'en'
            ? `Task checklist progress: ${tasksDone}/${tasks.length} done (${tp}%).`
            : lg === 'zh'
            ? `任务完成进度：${tasksDone}/${tasks.length}（${tp}%）。`
            : `Tiến độ công việc trong sơ đồ: hoàn thành ${tasksDone}/${tasks.length} mục (${tp}%).`,
        });
      }

      // Recommend best game based on map shape
      const recTab = tree.list.some((n) => n.childrenIds.length >= 3) ? 'seq' : total >= 6 ? 'cloze' : 'quiz';
      insights.push({
        cls: 'tip', tag: sT.tagTip,
        text: lg === 'en'
          ? recTab === 'seq' ? 'You have branches with 3+ items — try Order Steps to lock in exact sequence.' : 'Try Fill Blanks to actively recall hidden nodes from memory.'
          : lg === 'zh'
          ? recTab === 'seq' ? '存在 3 项以上的分支，推荐玩“顺序排列”巩固步骤顺序。' : '推荐用“填空记忆”主动回忆隐藏节点。'
          : recTab === 'seq' ? 'Có nhánh chứa từ 3 ý trở lên — thử chơi Sắp xếp trình tự để thuộc thứ tự nhanh hơn.' : 'Thử chế độ Đục lỗ ghi nhớ để luyện nhớ chủ động từ sơ đồ.',
        jump: recTab,
      });

      const missingNotes = leaves.filter((n) => !n.note).slice(0, 8);
      const bestMap = loadBest();
      const mk = mapKey();
      const records = [];
      if (bestMap[`match:${mk}:pc`] != null) records.push(sT.matchBestLbl('pc', bestMap[`match:${mk}:pc`]));
      if (bestMap[`match:${mk}:note`] != null) records.push(sT.matchBestLbl('note', bestMap[`match:${mk}:note`]));
      if (bestMap[`quiz:${mk}`]) {
        const qz = bestMap[`quiz:${mk}`];
        records.push(sT.quizBestLbl(qz.score, qz.total));
      }

      return `
        <div class="cml-pane">
          <div class="cml-kpi-strip">
            <div class="cml-kpi"><span>${esc(sT.totalNodes)}</span><b>${total}</b></div>
            <div class="cml-kpi"><span>${esc(sT.topBranches)}</span><b>${branchRows.length}</b></div>
            <div class="cml-kpi"><span>${esc(sT.maxDepth)}</span><b>${tree.maxDepth}</b></div>
            <div class="cml-kpi"><span>${esc(sT.withNotes)}</span><b>${withNotes.length}</b><small>${notePct}%</small></div>
            <div class="cml-kpi"><span>${esc(sT.withMedia)}</span><b>${withMedia.length}</b></div>
            <div class="cml-kpi"><span>${esc(sT.totalWords)}</span><b>${totalWords}</b></div>
          </div>

          <div class="cml-st-grid">
            <section class="cml-st-sec">
              <h4>${esc(sT.depthChart)}</h4>
              <div class="cml-bar-list">
                ${depthRows.map((r) => `
                  <div class="cml-bar-row">
                    <span class="cml-bar-lbl">${esc(sT.lvlLbl(r.depth))}</span>
                    <div class="cml-bar-track"><div class="cml-bar-fill" style="width:${Math.max(4, Math.round((r.count / maxDepthCount) * 100))}%"></div></div>
                    <span class="cml-bar-val">${r.count} · ${r.pct}%</span>
                  </div>
                `).join('')}
              </div>
            </section>
            <section class="cml-st-sec">
              <h4>${esc(sT.branchChart)}</h4>
              ${branchRows.length ? `
                <div class="cml-bar-list">
                  ${branchRows.slice(0, 8).map((r) => `
                    <div class="cml-bar-row">
                      <span class="cml-bar-lbl" title="${esc(r.title)}">${esc(r.title)}</span>
                      <div class="cml-bar-track"><div class="cml-bar-fill alt" style="width:${Math.max(4, Math.round((r.count / maxBranchCount) * 100))}%"></div></div>
                      <span class="cml-bar-val">${r.count} · ${r.pct}%</span>
                    </div>
                  `).join('')}
                </div>
              ` : `<p class="cml-hint">${esc(sT.noBranches)}</p>`}
            </section>
          </div>

          <section class="cml-st-sec">
            <h4>${esc(sT.insightsTitle)}</h4>
            <div class="cml-ins-list">
              ${insights.map((it) => `
                <div class="cml-ins-item">
                  <div><span class="cml-ins-tag ${it.cls}">${esc(it.tag)}</span><span>${esc(it.text)}</span></div>
                  ${it.jump ? `<button type="button" class="cml-btn" data-cml-jump="${it.jump}" style="height:30px;padding:0 11px">${esc(sT.tryBtn)}</button>` : ''}
                </div>
              `).join('')}
            </div>
          </section>

          <div class="cml-st-grid">
            ${missingNotes.length ? `
              <section class="cml-st-sec">
                <h4>${esc(sT.missingTitle)}</h4>
                <div class="cml-miss-list">${missingNotes.map((n) => `<span>${esc(n.title)}</span>`).join(' <span class="cml-sep">·</span> ')}</div>
              </section>
            ` : ''}
            <section class="cml-st-sec">
              <h4>${esc(sT.historyTitle)}</h4>
              ${records.length
                ? `<div class="cml-meta cml-num" style="flex-direction:column;align-items:flex-start;gap:4px">${records.map((r) => `<span>${esc(r)}</span>`).join('')}</div>`
                : `<p class="cml-hint">${esc(sT.noHistory)}</p>`}
            </section>
          </div>
        </div>
      `;
    }

    function renderBody() {
      const body = ov.querySelector('.cml-body');
      if (!body) return;
      const allowSmall = tab === 'stats' || tab === 'factcheck' || tab === 'voice' || tab === 'decay' || tab === 'energy' || tab === 'urgency' || tab === 'pomodoro' || tab === 'timetravel';
      if (tree.list.length < 3 && !allowSmall) {
        body.innerHTML = `
          <div class="cml-empty">
            <h4>${esc(L.emptyTitle)}</h4>
            <p>${esc(L.emptyBody)}</p>
            ${typeof C.openAiWeb === 'function' ? `<button type="button" class="cml-btn pri" id="cml-open-ai">${esc(L.emptyAi)}</button>` : ''}
          </div>
        `;
        return;
      }
      if (pro && proTabs[tab]) {
        body.innerHTML = pro.render(tab);
        pro.bind(body, tab);
        return;
      }
      if (tab === 'chain') body.innerHTML = renderChain();
      else if (tab === 'match') body.innerHTML = renderMatch();
      else if (tab === 'cloze') body.innerHTML = renderCloze();
      else if (tab === 'seq') body.innerHTML = renderSeq();
      else if (tab === 'stats') body.innerHTML = renderStats();
      else body.innerHTML = renderQuiz();

      // Bind sliders & selects without re-render lag
      const sp = body.querySelector('#cml-ch-speed');
      if (sp) {
        sp.oninput = () => {
          chain.speed = Number(sp.value);
          const v = body.querySelector('#cml-ch-speed-val');
          if (v) v.textContent = chain.speed + ' ms';
        };
      }
      const dp = body.querySelector('#cml-ch-depth');
      if (dp) {
        dp.oninput = () => {
          chain.maxDepth = Number(dp.value);
          const v = body.querySelector('#cml-ch-depth-val');
          if (v) v.textContent = String(chain.maxDepth);
          resetChain(true);
          renderBody();
        };
      }
      const md = body.querySelector('#cml-ch-mode');
      if (md) {
        md.onchange = () => {
          chain.mode = md.value;
          resetChain(true);
          renderBody();
        };
      }
      const lp = body.querySelector('#cml-ch-loop');
      if (lp) lp.onchange = () => { chain.loop = lp.checked; };

      const mm = body.querySelector('#cml-match-mode');
      if (mm) mm.onchange = () => { match.mode = mm.value; buildMatch(); renderBody(); };

      const sb = body.querySelector('#cml-seq-br');
      if (sb) sb.onchange = () => { buildSeq(sb.value); renderBody(); };

      body.querySelectorAll('[data-cid]').forEach((inp) => {
        inp.oninput = () => { cloze.inputs[inp.dataset.cid] = inp.value; };
      });
    }

    function renderShell() {
      ov.innerHTML = `
        <div class="cml-dlg">
          <div class="cml-hd">
            <div>
              <h3>${esc(L.title)}</h3>
              <div class="cml-hd-sub">${esc(L.sub)}</div>
            </div>
            <button type="button" class="cml-btn ghost" data-cml-close>✕</button>
          </div>
          <div class="cml-tabs">
            ${Object.entries(allTabs).map(([k, lbl]) => `<button type="button" class="${tab === k ? 'on' : ''}" data-cml-tab="${k}">${esc(lbl)}</button>`).join('')}
          </div>
          <div class="cml-body"></div>
        </div>
      `;
      const activeBtn = ov.querySelector('[data-cml-tab].on');
      if (activeBtn && typeof activeBtn.scrollIntoView === 'function') {
        try { activeBtn.scrollIntoView({ inline: 'nearest', block: 'nearest' }); } catch (_e) {}
      }
      renderBody();
    }

    ov.onclick = (e) => {
      const t = e.target;
      if (t === ov || t.closest('[data-cml-close]')) { close(); return; }
      if (t.closest('#cml-open-ai')) {
        close();
        if (typeof C.openAiWeb === 'function') C.openAiWeb();
        return;
      }
      const tb = t.closest('[data-cml-tab]');
      if (tb) {
        clearTimers();
        chain.running = false;
        tab = tb.dataset.cmlTab;
        ov.querySelectorAll('[data-cml-tab]').forEach((b) => b.classList.toggle('on', b.dataset.cmlTab === tab));
        renderBody();
        return;
      }
      if (pro && proTabs[tab] && pro.handleClick(t, tab)) return;

      // Chain actions
      const cmode = t.closest('[data-cmode]');
      if (cmode) { chain.clickMode = cmode.dataset.cmode; renderBody(); return; }
      if (t.closest('#cml-ch-run')) {
        if (chain.running) {
          chain.running = false;
          clearTimers();
          renderBody();
        } else {
          if (chain.cursor >= chain.steps.length) resetChain(true);
          chain.running = true;
          const more = stepChain();
          if (more && chain.running) scheduleChain();
        }
        return;
      }
      if (t.closest('#cml-ch-step')) {
        chain.running = false;
        clearTimers();
        stepChain();
        return;
      }
      if (t.closest('#cml-ch-reset')) {
        resetChain(false);
        renderBody();
        return;
      }
      const gNode = t.closest('[data-node]');
      if (gNode && tab === 'chain') {
        const nid = gNode.dataset.node;
        if (chain.clickMode === 'block') {
          if (chain.blocked.has(nid)) chain.blocked.delete(nid);
          else chain.blocked.add(nid);
          resetChain(true);
          renderBody();
        } else {
          chain.originId = nid;
          resetChain(true);
          chain.running = true;
          const more = stepChain();
          if (more && chain.running) scheduleChain();
        }
        return;
      }
      const logItem = t.closest('[data-log-id]');
      if (logItem) {
        chain.waveSet = new Set([logItem.dataset.logId]);
        renderBody();
        return;
      }

      // Match actions
      if (t.closest('#cml-match-new')) { buildMatch(); renderBody(); return; }
      const ml = t.closest('[data-ml]');
      const mr = t.closest('[data-mr]');
      if ((ml || mr) && match.round) {
        if (match.badPair) match.badPair = null;
        if (ml) match.selLeft = Number(ml.dataset.ml);
        if (mr) match.selRight = Number(mr.dataset.mr);
        if (match.selLeft !== null && match.selRight !== null) {
          match.moves += 1;
          const Litem = match.round.lefts[match.selLeft];
          const Ritem = match.round.rights[match.selRight];
          if (Litem && Ritem && Litem.id === Ritem.id) {
            match.matched.add(Litem.id);
            match.selLeft = null;
            match.selRight = null;
            if (match.matched.size >= match.round.pairs.length) {
              match.elapsed = Math.max(1, Math.floor((Date.now() - match.startedAt) / 1000));
              if (match.tickTimer) { clearInterval(match.tickTimer); match.tickTimer = null; }
              const bKey = `match:${mapKey()}:${match.mode}`;
              const prev = loadBest()[bKey];
              if (prev == null || match.elapsed < prev) saveBest(bKey, match.elapsed);
            }
          } else {
            match.badPair = { l: match.selLeft, r: match.selRight };
            match.selLeft = null;
            match.selRight = null;
          }
        }
        renderBody();
        return;
      }

      // Cloze actions
      const cd = t.closest('[data-cdiff]');
      if (cd) { cloze.diff = cd.dataset.cdiff; buildCloze(); renderBody(); return; }
      if (t.closest('#cml-cl-check')) { cloze.checked = true; renderBody(); return; }
      if (t.closest('#cml-cl-reveal')) {
        cloze.items.filter((x) => x.hidden).forEach((x) => { cloze.inputs[x.id] = x.title; });
        cloze.checked = true;
        renderBody();
        return;
      }
      if (t.closest('#cml-cl-new')) { buildCloze(); renderBody(); return; }
      const ch = t.closest('[data-chint]');
      if (ch) { cloze.hints.add(ch.dataset.chint); renderBody(); return; }

      // Sequence actions
      if (t.closest('#cml-seq-check')) { seq.checked = true; renderBody(); return; }
      if (t.closest('#cml-seq-shuf')) { buildSeq(seq.branchId); renderBody(); return; }
      const sup = t.closest('[data-sup]');
      if (sup) {
        const i = Number(sup.dataset.sup);
        if (i > 0) {
          [seq.order[i - 1], seq.order[i]] = [seq.order[i], seq.order[i - 1]];
          seq.checked = false;
          renderBody();
        }
        return;
      }
      const sdn = t.closest('[data-sdn]');
      if (sdn) {
        const i = Number(sdn.dataset.sdn);
        if (i < seq.order.length - 1) {
          [seq.order[i], seq.order[i + 1]] = [seq.order[i + 1], seq.order[i]];
          seq.checked = false;
          renderBody();
        }
        return;
      }

      // Quiz actions
      const qo = t.closest('[data-qopt]');
      if (qo && quiz.picked === null) {
        const q = quiz.questions[quiz.idx];
        quiz.picked = qo.dataset.qopt;
        if (quiz.picked === q.answer) {
          quiz.score += 1;
          quiz.streak += 1;
        } else {
          quiz.streak = 0;
          quiz.missed.push(q);
        }
        renderBody();
        return;
      }
      const jump = t.closest('[data-cml-jump]');
      if (jump) {
        clearTimers();
        chain.running = false;
        tab = jump.dataset.cmlJump;
        ov.querySelectorAll('[data-cml-tab]').forEach((b) => b.classList.toggle('on', b.dataset.cmlTab === tab));
        renderBody();
        return;
      }
      if (t.closest('#cml-qz-next')) {
        if (quiz.idx + 1 >= quiz.questions.length) {
          quiz.done = true;
          saveBest(`quiz:${mapKey()}`, { score: quiz.score, total: quiz.questions.length });
        } else {
          quiz.idx += 1;
          quiz.picked = null;
        }
        renderBody();
        return;
      }
      if (t.closest('#cml-qz-missed')) { buildQuiz(shuffle(quiz.missed)); renderBody(); return; }
      if (t.closest('#cml-qz-restart')) { buildQuiz(); renderBody(); return; }
    };

    renderShell();
    ov.classList.add('open');
  }

  function mountLabButton() {
    const bar = document.getElementById('bar');
    if (!bar || document.getElementById('cmx-btn-lab')) return;
    const L = T();
    const b = document.createElement('button');
    b.type = 'button';
    b.id = 'cmx-btn-lab';
    b.className = 'cmx-tbtn';
    b.title = L.btnLabTip;
    b.innerHTML = `<svg class="cm-ic" viewBox="0 0 24 24" aria-hidden="true"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg><span>${esc(L.btnLab)}</span>`;
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      openLabModal('factcheck');
    });
    const aiBtn = document.getElementById('cmx-btn-aiweb');
    if (aiBtn && aiBtn.parentNode === bar) {
      bar.insertBefore(b, aiBtn);
    } else {
      bar.appendChild(b);
    }
  }

  C.openLab = openLabModal;

  function boot() {
    injectStyles();
    watchWebImageDialog();
    mountLabButton();
    setTimeout(mountLabButton, 400);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
