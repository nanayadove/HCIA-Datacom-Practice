/* HCIA-Datacom V2.0 (H12-811) Interactive Practice & Knowledge Workbench */
(() => {
  "use strict";

  const STORAGE_KEY = "hcia_datacom_v2_state_v1";
  const ALL_QUESTIONS = [
    ...(window.HCIA_QUESTIONS_PART1 || []),
    ...(window.HCIA_QUESTIONS_PART2 || []),
    ...(window.HCIA_QUESTIONS_OFFICIAL_MOCK || [])
  ];
  const MODULES = window.HCIA_MODULES || [];
  const CHEATSHEETS = window.HCIA_CHEATSHEETS || {};
  const KNOWLEDGE_GRAPH = window.HCIA_KNOWLEDGE_GRAPH || {};
  const SUBNET_GUIDE = window.HCIA_SUBNET_GUIDE || {};
  const CREDIBILITY = window.HCIA_CREDIBILITY || {};

  const QUESTION_MAP = new Map(ALL_QUESTIONS.map(q => [q.id, q]));
  const MODULE_MAP = new Map(MODULES.map(m => [m.id, m]));

  const TYPE_META = {
    single: { label: "单选题", badge: "badge-blue" },
    multiple: { label: "多选题", badge: "badge-red" },
    boolean: { label: "判断题", badge: "badge-green" },
    fill: { label: "填空题", badge: "badge-amber" },
    drag: { label: "拖拽题", badge: "badge-slate" }
  };

  // ==================== Persistent State ====================
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        return {
          attempts: parsed.attempts || {},
          wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
          bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
          examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
          theme: parsed.theme === "dark" ? "dark" : "light"
        };
      }
    } catch (_) { /* ignore corrupt storage */ }
    return { attempts: {}, wrongIds: [], bookmarks: [], examHistory: [], theme: "light" };
  }

  let state = loadState();

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (_) { /* storage full */ }
  }

  // ==================== Runtime UI State ====================
  let currentTab = "overview";
  let practiceQueue = [...ALL_QUESTIONS];
  let practiceIndex = 0;
  let studyMode = false;
  let shuffleMode = false;
  let practiceDrafts = {}; // { [qid]: draftValue }
  let selectedMatchCard = null; // For click-to-match interaction
  let reviewSubtab = "wrong";
  let knowledgeSubtab = "graph";
  let selectedGraphModule = "M1";
  let lastKnowledgeReturn = null; // { fromTab, qid, isRecite }

  // Active Mock Exam state
  let activeExam = null; // { modeLabel, questions, points, answers, flagged, currentIndex, endTime, startedAt, timerId }

  // ==================== Utilities ====================
  function escapeHtml(str) {
    return String(str ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  // Lightweight safe rich-text formatting for **bold** and `inline code`
  function formatText(str) {
    let s = escapeHtml(str);
    s = s.replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>");
    s = s.replace(/`([^`]+)`/g, "<code>$1</code>");
    return s;
  }

  function shuffleArray(arr) {
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function deterministicShuffle(arr, seedStr) {
    let h = 2166136261;
    for (let i = 0; i < seedStr.length; i++) {
      h ^= seedStr.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    const copy = [...arr];
    for (let i = copy.length - 1; i > 0; i--) {
      h ^= h << 13; h ^= h >>> 17; h ^= h << 5;
      const j = (h >>> 0) % (i + 1);
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  function showToast(msg) {
    const el = document.getElementById("toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(el._tid);
    el._tid = setTimeout(() => el.classList.remove("show"), 2300);
  }

  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast("已复制到剪贴板")).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    const ta = document.createElement("textarea");
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
    showToast("已复制到剪贴板");
  }

  // ==================== Question Grading Engine ====================
  function getInitialDraft(q) {
    if (q.type === "multiple") return [];
    if (q.type === "fill") return "";
    if (q.type === "drag") {
      if (q.dragMode === "order") {
        let ids = deterministicShuffle(q.items.map(i => i.id), q.id + "_order");
        if (ids.every((id, idx) => id === q.correctOrder[idx]) && ids.length > 1) {
          [ids[0], ids[1]] = [ids[1], ids[0]];
        }
        return ids;
      }
      return {}; // { slotId: cardId }
    }
    return null;
  }

  function isDraftComplete(q, draft) {
    if (q.type === "single" || q.type === "boolean") return draft !== null && draft !== undefined;
    if (q.type === "multiple") return Array.isArray(draft) && draft.length > 0;
    if (q.type === "fill") return typeof draft === "string" && draft.trim().length > 0;
    if (q.type === "drag") {
      if (q.dragMode === "order") return Array.isArray(draft) && draft.length === q.items.length;
      return draft && q.slots.every(s => Boolean(draft[s.id]));
    }
    return false;
  }

  function gradeQuestion(q, userAnswer) {
    if (!isDraftComplete(q, userAnswer)) return false;
    if (q.type === "single") return userAnswer === q.answer;
    if (q.type === "boolean") return userAnswer === q.answer;
    if (q.type === "multiple") {
      const a = [...userAnswer].sort().join(",");
      const b = [...q.answer].sort().join(",");
      return a === b;
    }
    if (q.type === "fill") {
      const norm = userAnswer.trim().toLowerCase().replace(/\s+/g, " ");
      return q.acceptedAnswers.some(acc => acc.trim().toLowerCase().replace(/\s+/g, " ") === norm);
    }
    if (q.type === "drag") {
      if (q.dragMode === "order") {
        return q.correctOrder.every((id, idx) => userAnswer[idx] === id);
      }
      return q.slots.every(s => userAnswer[s.id] === q.correctMap[s.id]);
    }
    return false;
  }

  function formatCorrectAnswer(q) {
    if (q.type === "single") return q.answer;
    if (q.type === "multiple") return q.answer.join("、");
    if (q.type === "boolean") return q.answer ? "正确 (TRUE)" : "错误 (FALSE)";
    if (q.type === "fill") return q.displayAnswer;
    if (q.type === "drag") {
      if (q.dragMode === "order") {
        const map = new Map(q.items.map(i => [i.id, i.label]));
        return q.correctOrder.map((id, idx) => `${idx + 1}. ${map.get(id)}`).join("  →  ");
      }
      const cMap = new Map(q.cards.map(c => [c.id, c.label]));
      return q.slots.map(s => `[${s.prompt}] => ${cMap.get(q.correctMap[s.id])}`).join("； ");
    }
    return "";
  }

  function recordPracticeAttempt(q, userAnswer, isCorrect) {
    state.attempts[q.id] = {
      answer: userAnswer,
      isCorrect,
      timestamp: Date.now()
    };
    if (!isCorrect) {
      if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
    } else if (document.getElementById("filterTag").value === "WRONG") {
      // Auto-resolve from mistake notebook when mastering inside wrong-review mode
      state.wrongIds = state.wrongIds.filter(id => id !== q.id);
      showToast("答对了！已自动将该题移出错题本");
    }
    saveState();
    updateGlobalBadges();
  }

  function toggleBookmark(qid) {
    if (state.bookmarks.includes(qid)) {
      state.bookmarks = state.bookmarks.filter(id => id !== qid);
      showToast("已取消收藏");
    } else {
      state.bookmarks.push(qid);
      showToast("已加入收藏夹");
    }
    saveState();
    updateGlobalBadges();
  }

  // ==================== Theme & Navigation ====================
  function applyTheme() {
    document.documentElement.setAttribute("data-theme", state.theme);
    document.getElementById("themeIcon").textContent = state.theme === "dark" ? "☀️" : "🌙";
  }

  function switchTab(tabName) {
    currentTab = tabName;
    document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
    const panel = document.getElementById(`tab-${tabName}`);
    if (panel) panel.classList.add("active");

    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.classList.toggle("active", btn.dataset.tab === tabName);
    });

    if (tabName === "overview") renderOverview();
    if (tabName === "practice") renderPracticeView();
    if (tabName === "exam") renderExamTab();
    if (tabName === "review") renderReviewTab();
    if (tabName === "knowledge") renderKnowledgeTab();
    if (tabName === "audit") renderAuditTab();

    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function updateGlobalBadges() {
    document.getElementById("navWrongCount").textContent = state.wrongIds.length;
    document.getElementById("reviewWrongBadge").textContent = state.wrongIds.length;
    document.getElementById("reviewBookmarkBadge").textContent = state.bookmarks.length;
  }

  // ==================== 1. Overview Rendering ====================
  function renderOverview() {
    const total = ALL_QUESTIONS.length;
    const attemptedIds = Object.keys(state.attempts).filter(id => QUESTION_MAP.has(id));
    const attemptedCount = attemptedIds.length;
    const correctCount = attemptedIds.filter(id => state.attempts[id].isCorrect).length;
    const acc = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : null;

    document.getElementById("specTotalQuestions").textContent = `${total} 题`;
    document.getElementById("kpiAttempted").textContent = attemptedCount;
    document.getElementById("kpiTotalSmall").textContent = `/ ${total}`;
    document.getElementById("kpiProgressFill").style.width = `${Math.round((attemptedCount / total) * 100)}%`;
    document.getElementById("kpiAccuracy").textContent = acc === null ? "--%" : `${acc}%`;
    document.getElementById("kpiCorrectSub").textContent = attemptedCount > 0
      ? `答对 ${correctCount} / 答错 ${attemptedCount - correctCount}`
      : "尚无作答记录";
    document.getElementById("kpiWrong").textContent = state.wrongIds.length;
    document.getElementById("kpiBookmarks").textContent = state.bookmarks.length;

    if (state.examHistory.length > 0) {
      const best = Math.max(...state.examHistory.map(e => e.score));
      document.getElementById("kpiBestExam").textContent = `${best}`;
      document.getElementById("kpiExamCount").textContent = `已完成 ${state.examHistory.length} 次模拟考`;
    } else {
      document.getElementById("kpiBestExam").textContent = "--";
      document.getElementById("kpiExamCount").textContent = "尚未参加模拟考";
    }

    // Type pills
    const typeCounts = { single: 0, multiple: 0, boolean: 0, fill: 0, drag: 0 };
    ALL_QUESTIONS.forEach(q => { typeCounts[q.type]++; });
    document.getElementById("heroTypeDistribution").innerHTML = Object.entries(typeCounts)
      .map(([t, c]) => `<span class="badge ${TYPE_META[t].badge}">${TYPE_META[t].label} ${c}</span>`)
      .join("");

    // Module cards
    const grid = document.getElementById("overviewModuleGrid");
    grid.innerHTML = MODULES.map(m => {
      const qs = ALL_QUESTIONS.filter(q => q.module === m.id);
      const done = qs.filter(q => state.attempts[q.id]);
      const right = done.filter(q => state.attempts[q.id].isCorrect);
      const pct = qs.length ? Math.round((done.length / qs.length) * 100) : 0;
      const isNew = m.v1Weight === 0;
      return `
        <div class="module-card" data-jump-module="${m.id}">
          <div class="module-top">
            <span class="module-code">${m.id}</span>
            <span class="module-weight">官方权重 ${m.weight}%</span>
          </div>
          <h3>${escapeHtml(m.name)}</h3>
          <div>
            <span class="badge ${isNew ? "badge-red" : "badge-slate"}">${escapeHtml(m.changeTag)}</span>
          </div>
          <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div class="module-meta">
            <span>题量 ${qs.length} 题</span>
            <span>已刷 ${done.length} · 对 ${right.length}</span>
          </div>
        </div>
      `;
    }).join("");

    grid.querySelectorAll(".module-card").forEach(card => {
      card.addEventListener("click", () => {
        document.getElementById("filterModule").value = card.dataset.jumpModule;
        document.getElementById("filterType").value = "ALL";
        document.getElementById("filterTag").value = "ALL";
        document.getElementById("filterKeyword").value = "";
        rebuildPracticeQueue(0);
        switchTab("practice");
      });
    });
  }

  // ==================== 2. Practice Engine ====================
  function populateModuleFilter() {
    const sel = document.getElementById("filterModule");
    sel.innerHTML = `<option value="ALL">全部 8 大模块（${ALL_QUESTIONS.length} 题）</option>` +
      MODULES.map(m => {
        const count = ALL_QUESTIONS.filter(q => q.module === m.id).length;
        return `<option value="${m.id}">${m.id} ${escapeHtml(m.name)}（${m.weight}% · ${count}题）</option>`;
      }).join("");
  }

  function rebuildPracticeQueue(keepIndex = 0) {
    const mod = document.getElementById("filterModule").value;
    const type = document.getElementById("filterType").value;
    const tag = document.getElementById("filterTag").value;
    const kw = document.getElementById("filterKeyword").value.trim().toLowerCase();

    let list = ALL_QUESTIONS.filter(q => {
      if (mod !== "ALL" && q.module !== mod) return false;
      if (type !== "ALL" && q.type !== type) return false;
      if (tag === "OFFICIAL_MOCK" && !q.isOfficialMock) return false;
      if (tag === "UNANSWERED" && state.attempts[q.id]) return false;
      if (tag === "WRONG" && !state.wrongIds.includes(q.id)) return false;
      if (tag === "BOOKMARK" && !state.bookmarks.includes(q.id)) return false;
      if (tag === "V2NEW" && !(q.v2Tag && q.v2Tag.includes("新增"))) return false;
      if (tag === "ERRATA" && !q.errataNote) return false;
      if (kw) {
        const hay = `${q.id} ${q.stem} ${q.explanation} ${q.codeBlock || ""} ${(q.options || []).map(o => o.text).join(" ")}`.toLowerCase();
        if (!hay.includes(kw)) return false;
      }
      return true;
    });

    if (shuffleMode) list = shuffleArray(list);
    practiceQueue = list;
    practiceIndex = Math.max(0, Math.min(keepIndex, Math.max(0, practiceQueue.length - 1)));
    selectedMatchCard = null;
    if (currentTab === "practice") renderPracticeView();
  }

  function renderPracticeView() {
    document.getElementById("practiceQueueCount").textContent = practiceQueue.length;
    const container = document.getElementById("practiceCardContainer");
    const sheet = document.getElementById("practiceAnswerSheet");

    if (practiceQueue.length === 0) {
      container.innerHTML = `
        <div style="text-align:center; padding: 2.5rem 1rem;">
          <h3>当前筛选条件下没有匹配的题目</h3>
          <p class="muted">可以点击上方“重置筛选”恢复全部 ${ALL_QUESTIONS.length} 道交叉核验题库。</p>
        </div>
      `;
      sheet.innerHTML = "";
      document.getElementById("sheetProgressText").textContent = "0 / 0";
      document.getElementById("btnPrevQ").disabled = true;
      document.getElementById("btnNextQ").disabled = true;
      return;
    }

    const q = practiceQueue[practiceIndex];
    const attempt = state.attempts[q.id];
    const isLocked = Boolean(attempt) || studyMode;
    const draft = attempt ? attempt.answer : (practiceDrafts[q.id] ?? (practiceDrafts[q.id] = getInitialDraft(q)));

    container.innerHTML = renderQuestionCardHTML(q, {
      mode: "practice",
      index: practiceIndex,
      total: practiceQueue.length,
      draft,
      attempt,
      isLocked,
      showExplanation: isLocked
    });

    bindQuestionInteractions(container, q, {
      mode: "practice",
      isLocked,
      getDraft: () => practiceDrafts[q.id],
      setDraft: (val) => { practiceDrafts[q.id] = val; },
      onReRender: () => renderPracticeView(),
      onSubmit: () => {
        const currentDraft = practiceDrafts[q.id];
        if (!isDraftComplete(q, currentDraft)) {
          showToast("请先完成作答再提交判定");
          return;
        }
        const ok = gradeQuestion(q, currentDraft);
        recordPracticeAttempt(q, currentDraft, ok);
        renderPracticeView();
      }
    });

    // Update Prev/Next
    document.getElementById("btnPrevQ").disabled = practiceIndex <= 0;
    document.getElementById("btnNextQ").disabled = practiceIndex >= practiceQueue.length - 1;

    // Answer sheet
    const answeredInQueue = practiceQueue.filter(item => state.attempts[item.id]).length;
    document.getElementById("sheetProgressText").textContent = `${answeredInQueue} / ${practiceQueue.length}`;
    sheet.innerHTML = practiceQueue.map((item, idx) => {
      const att = state.attempts[item.id];
      const cls = ["sheet-num"];
      if (idx === practiceIndex) cls.push("current");
      else if (att) cls.push(att.isCorrect ? "correct" : "wrong");
      return `<button class="${cls.join(" ")}" data-qidx="${idx}" title="${item.id}">${idx + 1}</button>`;
    }).join("");

    sheet.querySelectorAll(".sheet-num").forEach(btn => {
      btn.addEventListener("click", () => {
        practiceIndex = Number(btn.dataset.qidx);
        selectedMatchCard = null;
        renderPracticeView();
      });
    });
  }

  // ==================== Credibility & Knowledge Deep-Link Helpers ====================
  function getQuestionCredibility(q) {
    const basis = q.sourceTrust || "官方考纲与协议规范交叉核验";
    if (q.isOfficialMock) {
      return {
        score: 99,
        grade: "S+级",
        level: "official",
        label: q.errataNote ? "官网原卷 · 含口径提示" : "华为官网V2.0模拟原卷",
        basis
      };
    }
    if (q.errataNote) {
      return { score: 97, grade: "S级", level: "s", label: "交叉勘误修正", basis };
    }
    const hasPublicBank = /(SPOTO|技术栈)/.test(basis);
    const hasStd = /(RFC|IEEE|HedEx|华为教材|CIDR验算|V2\.0大纲|排障大纲)/.test(basis);
    if (!hasPublicBank && /(华为云山OS官方文档|华为WLAN官方教材|华为HedEx|ExamHeist H12-811 V2\.0实题|V2\.0官方大纲\+|IEEE 802|RFC \d+|OSI参考模型)/.test(basis)) {
      return { score: 98, grade: "S级", level: "s", label: "官方/标准权威核验", basis };
    }
    if (!hasPublicBank) {
      return { score: 95, grade: "S级", level: "s", label: "官方考纲/教材核验", basis };
    }
    if (hasPublicBank && hasStd) {
      return { score: 94, grade: "A级", level: "a", label: "真题+权威标准交叉核验", basis };
    }
    if (/双源核验/.test(basis)) {
      return { score: 90, grade: "A-级", level: "a", label: "双源公开真题交叉核验", basis };
    }
    return { score: 85, grade: "B+级", level: "b", label: "往届真题V2.0过滤核验", basis };
  }

  function renderTrustBarHTML(q, { compact = false, allowAuditJump = true } = {}) {
    const t = getQuestionCredibility(q);
    return `
      <div class="q-trust-bar trust-level-${t.level} ${compact ? "compact" : ""}" title="核验依据：${escapeHtml(t.basis)}">
        <div class="q-trust-main">
          <span class="q-trust-badge">🛡️ 可信度 ${t.score}% · ${t.grade}（${t.label}）</span>
          <span class="q-trust-basis">依据：${escapeHtml(t.basis)}</span>
        </div>
        ${allowAuditJump ? `<button type="button" class="q-trust-link" data-action="goto-audit">审计口径 ↗</button>` : ""}
      </div>
    `;
  }

  function resolveTopicIndicesForQuestion(q) {
    const mod = MODULE_MAP.get(q.module);
    if (!mod || !Array.isArray(mod.keyTopics) || mod.keyTopics.length === 0) return [];
    const text = `${q.stem} ${q.codeBlock || ""} ${q.explanation || ""}`.toLowerCase();
    const picks = [];
    const add = (idx) => {
      if (idx >= 0 && idx < mod.keyTopics.length && !picks.includes(idx)) picks.push(idx);
    };

    if (q.module === "M1") {
      if (/yunshan|云山|两阶段|commit|immediately|命令行|报错|save|startup|视图/.test(text)) add(3);
      if (/arp|0x0806/.test(text)) add(2);
      if (/tcp|udp|protocol|telnet|协议字段|三次握手/.test(text) && !/yunshan|云山/.test(text)) add(1);
      if (picks.length === 0 || /osi|对等模型|首部长度|有效载荷|ping|路由器.*三层|目的 ip/.test(text)) add(0);
    } else if (q.module === "M2") {
      if (/eth-trunk|lacp|链路聚合/.test(text)) add(3);
      if (/stp|rstp|bpdu|edge|边缘端口|根端口|alternate|backup|forward delay|max age|环路/.test(text)) add(2);
      if (/vlan|trunk|access|hybrid|802\.1q|vid|pvid|单臂路由|dot1q/.test(text)) add(1);
      if (picks.length === 0 || /mac|双工|光接口|黑洞|泛洪/.test(text)) add(0);
    } else if (q.module === "M3") {
      if (/ipv6|ospfv3|dhcpv6|slaac|被请求节点|ff02::/.test(text)) add(4);
      if (/ospf(?!v3)|dr\b|bdr|hello|dead|lsu|lsack|dd 报文|router id|area 0|224\.0\.0\.|协议号.*89/.test(text)) add(3);
      if (/dhcp(?!v6)|dora|169\.254|apipa|地址池/.test(text)) add(1);
      if (/优先级|preference|静态路由|浮动路由|等价路由|ecmp|直连路由|最长掩码|display ip routing/.test(text)) add(2);
      if (picks.length === 0 || /子网|vlsm|汇总|汇聚|私网|广播地址|cidr|\/2[0-9]/.test(text)) add(0);
    } else if (q.module === "M4") {
      if (/acl|反掩码|通配符|2000|3000|4000|rule.*deny/.test(text)) add(0);
      if (/aaa|radius|认证|授权|计费/.test(text)) add(1);
      if (/ftp|telnet|ssh|stelnet|端口.*22|端口.*21/.test(text)) add(2);
      if (/nat|napt|easy ip|nat server/.test(text)) add(3);
      if (picks.length === 0) add(0);
    } else if (q.module === "M5") {
      if (/pfc|802\.1qbb|反压|无损|rocev2|rdma|ecn/.test(text)) add(3);
      if (/m-lag|堆叠|istack|css/.test(text)) add(2);
      if (/智算|通算|大模型|并行训练|dragonfly/.test(text)) add(0);
      if (picks.length === 0 || /dcn|spine-leaf|vxlan|vni|tor|leaf/.test(text)) add(1);
    } else if (q.module === "M6") {
      if (/wpa|sae|psk|aes|vap|安全模板|ssid模板/.test(text)) add(3);
      if (/capwap|5246|5247|option 43|上线流程|发现/.test(text)) add(2);
      if (/直接转发|隧道转发|旁挂|直连|fat ap|fit ap|瘦 ap|leader ap/.test(text)) add(1);
      if (picks.length === 0 || /wi-fi|802\.11|2\.4ghz|5ghz|6 ghz|6g|320 mhz|信道/.test(text)) add(0);
    } else if (q.module === "M7") {
      if (/paramiko|python|telnetlib|sshclient|invoke_shell|解释型|标识符/.test(text)) add(1);
      if (/排障|故障|分而治之|ping|tracert|无法.*通|失败/.test(text)) add(2);
      if (picks.length === 0 || /snmp|netconf|restconf|yang|nce|830/.test(text)) add(0);
    } else if (q.module === "M8") {
      if (/核心层|汇聚层|接入层|扁平二层|三层分层/.test(text)) add(0);
      if (picks.length === 0 || /default-route-advertise|部署|规划|出口|dhcp/.test(text)) add(1);
    }

    if (picks.length === 0) add(0);
    return picks.slice(0, 2);
  }

  function getRelatedKnowledgeLinks(q) {
    const mod = MODULE_MAP.get(q.module);
    const links = [];
    const topicIndices = resolveTopicIndicesForQuestion(q);

    if (mod) {
      for (const idx of topicIndices) {
        const topic = mod.keyTopics[idx];
        links.push({
          subtab: "modules",
          targetId: `ktopic-${mod.id}-${idx}`,
          label: `📘 ${topic.title}`,
          primary: true
        });
      }
      links.push({
        subtab: "modules",
        targetId: `kmodule-${mod.id}`,
        label: `📂 ${mod.id} 整章精讲 & CLI`,
        primary: false
      });
    }

    const text = `${q.stem} ${q.codeBlock || ""} ${q.explanation || ""}`.toLowerCase();
    if (/子网|vlsm|反掩码|通配符|路由汇总|精确汇总|广播地址|cidr/.test(text)) {
      links.push({ subtab: "subnet", targetId: "subnetFormulaGuide", label: "🧮 子网必背公式 & 计算器", primary: false });
      links.push({ subtab: "cheatsheets", targetId: "kcheat-subnetTable", label: "📋 子网/反掩码速查表", primary: false });
    }
    if (/(路由|默认|静态|直连|ospf).{0,6}优先级|preference|浮动路由|直连路由|静态路由/.test(text)) {
      links.push({ subtab: "cheatsheets", targetId: "kcheat-routePreferences", label: "📋 路由默认优先级表", primary: false });
    }
    if (/\b(access|trunk|hybrid)\b|pvid|untagged|tagged|802\.1q(?!bb)/.test(text)) {
      links.push({ subtab: "cheatsheets", targetId: "kcheat-vlanPortRules", label: "📋 VLAN 接口收发帧铁律", primary: false });
    }
    if (/端口号|tcp\s*端口|udp\s*端口|协议号|protocol\s*字段|5246|5247|\b830\b|\b161\b|\b162\b|\b547\b|知名.{0,6}端口|0x0806/.test(text)) {
      links.push({ subtab: "cheatsheets", targetId: "kcheat-portAndProto", label: "📋 端口号与协议号速查", primary: false });
    }
    return links;
  }

  function renderKnowledgeLinksHTML(q, { isRecite = false, fromTab = "practice" } = {}) {
    const links = getRelatedKnowledgeLinks(q);
    if (links.length === 0) return "";
    return `
      <div class="knowledge-links-box ${isRecite ? "recite-highlight" : ""}">
        <div class="knowledge-links-title">
          <span>🔗 ${isRecite ? "背题直达 · 跳转关联知识点精讲" : "关联知识点与考场速查直达"}</span>
          <span class="muted" style="font-weight:500; font-size:0.76rem;">点击直跳对应考点，支持一键返回本题</span>
        </div>
        <div class="knowledge-links-row">
          ${links.map(lk => `
            <button type="button"
              class="klink-btn ${lk.primary ? "" : "secondary"}"
              data-kjump-subtab="${lk.subtab}"
              data-kjump-target="${lk.targetId}"
              data-kjump-qid="${q.id}"
              data-kjump-from="${fromTab}"
              data-kjump-recite="${isRecite ? "1" : "0"}">
              ${escapeHtml(lk.label)} ↗
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function jumpToKnowledge({ subtab, targetId, qid, fromTab, isRecite }) {
    lastKnowledgeReturn = { fromTab: fromTab || "practice", qid, isRecite: Boolean(isRecite) };
    knowledgeSubtab = subtab || "modules";
    document.getElementById("knowledgeSearch").value = "";
    document.querySelectorAll("[data-kview]").forEach(b => {
      b.classList.toggle("active", b.dataset.kview === knowledgeSubtab);
    });
    switchTab("knowledge");

    requestAnimationFrame(() => {
      const targetEl = document.getElementById(targetId);
      if (targetEl) {
        targetEl.scrollIntoView({ behavior: "smooth", block: "center" });
        targetEl.classList.remove("knowledge-highlight");
        void targetEl.offsetWidth;
        targetEl.classList.add("knowledge-highlight");
        setTimeout(() => targetEl.classList.remove("knowledge-highlight"), 2800);
      }
    });
  }

  function renderKnowledgeReturnBanner() {
    const banner = document.getElementById("knowledgeReturnBanner");
    if (!banner) return;
    if (!lastKnowledgeReturn || !lastKnowledgeReturn.qid) {
      banner.classList.add("hidden");
      banner.innerHTML = "";
      return;
    }
    const { qid, fromTab, isRecite } = lastKnowledgeReturn;
    const q = QUESTION_MAP.get(qid);
    const modeLabel = isRecite ? "背题模式" : (fromTab === "review" ? "错题/收藏页" : fromTab === "exam" ? "模考诊断报告" : "刷题页");
    banner.classList.remove("hidden");
    banner.innerHTML = `
      <div>
        <strong>📍 当前由 ${escapeHtml(qid)}（${modeLabel}）跳转查看知识点</strong>
        ${q ? `<span class="muted" style="margin-left:0.45rem;">${escapeHtml(q.stem.slice(0, 34))}${q.stem.length > 34 ? "…" : ""}</span>` : ""}
      </div>
      <div style="display:flex; gap:0.45rem; align-items:center;">
        <button type="button" class="btn btn-primary btn-sm" id="btnReturnToQuestion">← 返回 ${escapeHtml(qid)} 继续${isRecite ? "背题" : "学习"}</button>
        <button type="button" class="btn btn-ghost btn-sm" id="btnDismissReturnBanner" title="关闭提示">×</button>
      </div>
    `;
    document.getElementById("btnReturnToQuestion").addEventListener("click", () => {
      const ret = lastKnowledgeReturn;
      lastKnowledgeReturn = null;
      if (ret.fromTab === "practice") {
        const idx = practiceQueue.findIndex(item => item.id === ret.qid);
        if (idx >= 0) practiceIndex = idx;
      }
      switchTab(ret.fromTab || "practice");
    });
    document.getElementById("btnDismissReturnBanner").addEventListener("click", () => {
      lastKnowledgeReturn = null;
      renderKnowledgeReturnBanner();
    });
  }

  function bindAuxiliaryLinks(container) {
    container.querySelectorAll('[data-action="goto-audit"]').forEach(btn => {
      btn.addEventListener("click", () => switchTab("audit"));
    });
    container.querySelectorAll("[data-kjump-target]").forEach(btn => {
      btn.addEventListener("click", () => {
        jumpToKnowledge({
          subtab: btn.dataset.kjumpSubtab,
          targetId: btn.dataset.kjumpTarget,
          qid: btn.dataset.kjumpQid,
          fromTab: btn.dataset.kjumpFrom,
          isRecite: btn.dataset.kjumpRecite === "1"
        });
      });
    });
  }

  // ==================== Shared Question Card Renderer ====================
  function renderQuestionCardHTML(q, ctx) {
    const mod = MODULE_MAP.get(q.module);
    const tMeta = TYPE_META[q.type];
    const isBookmarked = state.bookmarks.includes(q.id);
    const isWrongSaved = state.wrongIds.includes(q.id);

    let html = `
      <div class="q-header">
        <div class="q-badges">
          <span class="badge badge-slate" style="font-family:var(--font-mono)">#${ctx.index + 1} / ${ctx.total} · ${q.id}</span>
          <span class="badge ${tMeta.badge}">${tMeta.label}</span>
          <span class="badge badge-slate">${q.module} ${escapeHtml(mod ? mod.name : "")}</span>
          ${q.isOfficialMock ? `<span class="badge badge-green">🏆 官网原卷 第${q.officialNo}题</span>` : ""}
          ${q.isOfficialMock
            ? (q.v2Tag && q.v2Tag.includes("新增") ? `<span class="badge badge-red">V2.0新增</span>` : "")
            : (q.v2Tag ? `<span class="badge ${q.v2Tag.includes("新增") ? "badge-red" : "badge-green"}">${escapeHtml(q.v2Tag)}</span>` : "")}
          ${q.errataNote ? `<span class="badge badge-amber">${q.isOfficialMock ? "⚠️ 考场口径" : "⚠️ 全网勘误"}</span>` : ""}
          ${ctx.points ? `<span class="badge badge-blue">${ctx.points} 分</span>` : ""}
        </div>
        <div class="q-actions">
          ${ctx.mode === "practice" ? `
            <button class="btn btn-sm btn-ghost" data-action="bookmark">${isBookmarked ? "★ 已收藏" : "☆ 收藏"}</button>
            ${ctx.attempt ? `<button class="btn btn-sm btn-ghost" data-action="redo">重做本题</button>` : ""}
            ${isWrongSaved ? `<button class="btn btn-sm btn-ghost" data-action="remove-wrong">移出错题本</button>` : ""}
          ` : ""}
        </div>
      </div>

      <div class="q-stem">${formatText(q.stem)}</div>
      ${renderTrustBarHTML(q, { compact: false, allowAuditJump: ctx.mode !== "exam" })}
    `;

    if (q.codeBlock) {
      html += `
        <div class="code-block-wrap">
          <button class="copy-code-btn" data-action="copy-code">复制配置</button>
          <pre class="code-block">${escapeHtml(q.codeBlock)}</pre>
        </div>
      `;
    }

    // Body by question type
    if (q.type === "single" || q.type === "multiple") {
      html += `<div class="options-list">`;
      for (const opt of q.options) {
        const isSelected = q.type === "single"
          ? ctx.draft === opt.key
          : Array.isArray(ctx.draft) && ctx.draft.includes(opt.key);
        const isCorrectOpt = q.type === "single" ? q.answer === opt.key : q.answer.includes(opt.key);
        const cls = ["option-item"];
        if (ctx.isLocked) cls.push("locked");
        if (ctx.showExplanation) {
          if (isCorrectOpt) cls.push("correct");
          else if (isSelected && !isCorrectOpt) cls.push("wrong");
        } else if (isSelected) {
          cls.push("selected");
        }
        html += `
          <button type="button" class="${cls.join(" ")}" data-opt-key="${opt.key}">
            <span class="option-key">${opt.key}</span>
            <span>${formatText(opt.text)}</span>
          </button>
        `;
      }
      html += `</div>`;
      if (q.type === "multiple" && !ctx.isLocked && ctx.mode === "practice") {
        html += `<div class="q-submit-row"><button class="btn btn-primary" data-action="submit">提交多选判定</button><span class="muted">华为机考规则：多选题必须全选对，漏选/错选均不得分</span></div>`;
      }
    } else if (q.type === "boolean") {
      const choices = [
        { val: true, key: "T", text: "正确（TRUE）" },
        { val: false, key: "F", text: "错误（FALSE）" }
      ];
      html += `<div class="options-list">`;
      for (const c of choices) {
        const isSelected = ctx.draft === c.val;
        const isCorrectOpt = q.answer === c.val;
        const cls = ["option-item"];
        if (ctx.isLocked) cls.push("locked");
        if (ctx.showExplanation) {
          if (isCorrectOpt) cls.push("correct");
          else if (isSelected && !isCorrectOpt) cls.push("wrong");
        } else if (isSelected) {
          cls.push("selected");
        }
        html += `
          <button type="button" class="${cls.join(" ")}" data-bool-val="${c.val}">
            <span class="option-key">${c.key}</span>
            <span>${c.text}</span>
          </button>
        `;
      }
      html += `</div>`;
    } else if (q.type === "fill") {
      const val = typeof ctx.draft === "string" ? ctx.draft : "";
      html += `
        <div class="fill-box">
          <input type="text" class="fill-input" data-role="fill-input"
            value="${escapeHtml(val)}"
            placeholder="${escapeHtml(q.placeholder || "请输入准确答案（忽略大小写）")}"
            ${ctx.isLocked ? "disabled" : ""} />
          ${!ctx.isLocked && ctx.mode === "practice" ? `<button class="btn btn-primary" data-action="submit">提交判定</button>` : ""}
        </div>
      `;
    } else if (q.type === "drag") {
      if (q.dragMode === "order") {
        const itemMap = new Map(q.items.map(i => [i.id, i.label]));
        const orderList = (studyMode && !ctx.attempt && ctx.mode === "practice")
          ? q.correctOrder
          : (Array.isArray(ctx.draft) ? ctx.draft : q.items.map(i => i.id));
        html += `
          <div class="drag-hint">💡 支持鼠标拖拽排序，也可点击右侧 <strong>↑ / ↓</strong> 按钮调整顺序（手机触屏更顺手）</div>
          <div class="drag-order-list" data-role="drag-order-list">
            ${orderList.map((id, idx) => {
              const cls = ["drag-order-item"];
              if (ctx.showExplanation) {
                cls.push(q.correctOrder[idx] === id ? "correct" : "wrong");
              }
              return `
                <div class="${cls.join(" ")}" draggable="${!ctx.isLocked}" data-item-id="${id}" data-item-idx="${idx}">
                  <span class="drag-index">${idx + 1}</span>
                  <span class="drag-label">${formatText(itemMap.get(id))}</span>
                  ${!ctx.isLocked ? `
                    <div class="drag-controls">
                      <button type="button" class="drag-move-btn" data-move="up" data-idx="${idx}" ${idx === 0 ? "disabled" : ""} title="上移">↑</button>
                      <button type="button" class="drag-move-btn" data-move="down" data-idx="${idx}" ${idx === orderList.length - 1 ? "disabled" : ""} title="下移">↓</button>
                    </div>
                  ` : ""}
                </div>
              `;
            }).join("")}
          </div>
          ${!ctx.isLocked && ctx.mode === "practice" ? `<div class="q-submit-row"><button class="btn btn-primary" data-action="submit">确认顺序并判分</button></div>` : ""}
        `;
      } else {
        // dragMode === "match"
        const assigned = (studyMode && !ctx.attempt && ctx.mode === "practice")
          ? q.correctMap
          : (ctx.draft && typeof ctx.draft === "object" ? ctx.draft : {});
        const usedCardIds = new Set(Object.values(assigned).filter(Boolean));
        const cardMap = new Map(q.cards.map(c => [c.id, c.label]));
        const shuffledCards = deterministicShuffle(q.cards, q.id + "_cards");

        html += `
          <div class="drag-hint">💡 操作方式：直接把右侧卡片<strong>拖入</strong>左侧对应槽位，或<strong>先点击右侧卡片再点击左侧槽位</strong>完成配对（点击已填入槽位可撤回）</div>
          <div class="match-layout">
            <div class="match-slots">
              <div class="match-col-title">目标槽位（拖拽或点击放置）</div>
              ${q.slots.map(s => {
                const cid = assigned[s.id];
                const slotCls = ["match-slot"];
                if (!ctx.isLocked && selectedMatchCard) slotCls.push("awaiting");
                if (ctx.showExplanation) {
                  slotCls.push(cid === q.correctMap[s.id] ? "correct" : "wrong");
                }
                return `
                  <div class="${slotCls.join(" ")}" data-slot-id="${s.id}">
                    <div class="slot-prompt">${formatText(s.prompt)}</div>
                    <div class="slot-dropzone ${cid ? "filled" : ""}" data-drop-slot="${s.id}">
                      <span>${cid ? formatText(cardMap.get(cid)) : "拖入或点击放置对应卡片..."}</span>
                      ${cid && !ctx.isLocked ? `<button type="button" class="drag-move-btn" data-clear-slot="${s.id}" title="移除">×</button>` : ""}
                    </div>
                  </div>
                `;
              }).join("")}
            </div>
            <div class="match-pool">
              <div class="match-col-title">待配对卡片池</div>
              ${shuffledCards.map(c => {
                const isUsed = usedCardIds.has(c.id);
                const isSel = selectedMatchCard === c.id;
                const cls = ["match-card"];
                if (isUsed) cls.push("used");
                if (isSel) cls.push("selected");
                return `
                  <div class="${cls.join(" ")}" draggable="${!ctx.isLocked}" data-card-id="${c.id}">
                    ${formatText(c.label)}
                  </div>
                `;
              }).join("")}
            </div>
          </div>
          ${!ctx.isLocked && ctx.mode === "practice" ? `<div class="q-submit-row"><button class="btn btn-primary" data-action="submit">提交配对判分</button></div>` : ""}
        `;
      }
    }

    // Explanation block
    if (ctx.showExplanation) {
      const isReciteView = studyMode && !ctx.attempt && ctx.mode === "practice";
      const verdictClass = ctx.attempt ? (ctx.attempt.isCorrect ? "is-correct" : "is-wrong") : "";
      const verdictText = ctx.attempt
        ? (ctx.attempt.isCorrect ? "✅ 回答正确！" : "❌ 回答有误（已自动加入错题本）")
        : "📖 背题直看解析模式";
      html += `
        <div class="explanation-box ${verdictClass}">
          <div class="exp-verdict">${verdictText}</div>
          <div class="exp-answer">参考标准答案：${escapeHtml(formatCorrectAnswer(q))}</div>
          <div class="exp-text">${formatText(q.explanation)}</div>
          ${renderKnowledgeLinksHTML(q, { isRecite: isReciteView, fromTab: "practice" })}
          ${q.errataNote ? `
            <div class="errata-banner">
              <strong>⚠️ 全网题库勘误提醒：</strong>${formatText(q.errataNote)}
            </div>
          ` : ""}
        </div>
      `;
    }

    return html;
  }

  function bindQuestionInteractions(container, q, handlers) {
    // Credibility audit & Knowledge deep-link buttons (must work even when locked / in recite mode)
    bindAuxiliaryLinks(container);

    // Copy code button
    const copyBtn = container.querySelector('[data-action="copy-code"]');
    if (copyBtn && q.codeBlock) {
      copyBtn.addEventListener("click", () => copyText(q.codeBlock));
    }

    // Header actions (practice mode)
    const bmBtn = container.querySelector('[data-action="bookmark"]');
    if (bmBtn) {
      bmBtn.addEventListener("click", () => { toggleBookmark(q.id); handlers.onReRender(); });
    }
    const redoBtn = container.querySelector('[data-action="redo"]');
    if (redoBtn) {
      redoBtn.addEventListener("click", () => {
        delete state.attempts[q.id];
        practiceDrafts[q.id] = getInitialDraft(q);
        saveState();
        updateGlobalBadges();
        handlers.onReRender();
      });
    }
    const rmWrongBtn = container.querySelector('[data-action="remove-wrong"]');
    if (rmWrongBtn) {
      rmWrongBtn.addEventListener("click", () => {
        state.wrongIds = state.wrongIds.filter(id => id !== q.id);
        saveState();
        updateGlobalBadges();
        showToast("已将该题移出错题本");
        if (document.getElementById("filterTag").value === "WRONG") {
          rebuildPracticeQueue(practiceIndex);
        } else {
          handlers.onReRender();
        }
      });
    }

    if (handlers.isLocked) return;

    // Submit button
    const submitBtn = container.querySelector('[data-action="submit"]');
    if (submitBtn && handlers.onSubmit) {
      submitBtn.addEventListener("click", handlers.onSubmit);
    }

    // Single / Multiple options
    if (q.type === "single" || q.type === "multiple") {
      container.querySelectorAll("[data-opt-key]").forEach(btn => {
        btn.addEventListener("click", () => {
          const key = btn.dataset.optKey;
          if (q.type === "single") {
            handlers.setDraft(key);
            if (handlers.mode === "practice" && handlers.onSubmit) {
              handlers.onSubmit();
            } else {
              handlers.onReRender();
            }
          } else {
            const cur = Array.isArray(handlers.getDraft()) ? [...handlers.getDraft()] : [];
            const idx = cur.indexOf(key);
            if (idx >= 0) cur.splice(idx, 1);
            else cur.push(key);
            handlers.setDraft(cur);
            handlers.onReRender();
          }
        });
      });
    }

    // Boolean options
    if (q.type === "boolean") {
      container.querySelectorAll("[data-bool-val]").forEach(btn => {
        btn.addEventListener("click", () => {
          handlers.setDraft(btn.dataset.boolVal === "true");
          if (handlers.mode === "practice" && handlers.onSubmit) {
            handlers.onSubmit();
          } else {
            handlers.onReRender();
          }
        });
      });
    }

    // Fill input
    if (q.type === "fill") {
      const input = container.querySelector('[data-role="fill-input"]');
      if (input) {
        input.addEventListener("input", (e) => {
          handlers.setDraft(e.target.value);
          if (handlers.onSilentUpdate) handlers.onSilentUpdate();
        });
        input.addEventListener("keydown", (e) => {
          if (e.key === "Enter" && handlers.mode === "practice" && handlers.onSubmit) {
            e.preventDefault();
            handlers.onSubmit();
          }
        });
      }
    }

    // Drag Order
    if (q.type === "drag" && q.dragMode === "order") {
      let dragSrcIdx = null;
      const reorder = (from, to) => {
        const list = [...handlers.getDraft()];
        if (from === to || from < 0 || to < 0 || from >= list.length || to >= list.length) return;
        const [moved] = list.splice(from, 1);
        list.splice(to, 0, moved);
        handlers.setDraft(list);
        handlers.onReRender();
      };

      container.querySelectorAll(".drag-order-item").forEach(item => {
        item.addEventListener("dragstart", (e) => {
          dragSrcIdx = Number(item.dataset.itemIdx);
          item.classList.add("dragging");
          e.dataTransfer.effectAllowed = "move";
        });
        item.addEventListener("dragend", () => {
          item.classList.remove("dragging");
          container.querySelectorAll(".drag-order-item").forEach(el => el.classList.remove("drag-over"));
        });
        item.addEventListener("dragover", (e) => {
          e.preventDefault();
          item.classList.add("drag-over");
        });
        item.addEventListener("dragleave", () => item.classList.remove("drag-over"));
        item.addEventListener("drop", (e) => {
          e.preventDefault();
          const targetIdx = Number(item.dataset.itemIdx);
          if (dragSrcIdx !== null) reorder(dragSrcIdx, targetIdx);
        });
      });

      container.querySelectorAll(".drag-move-btn").forEach(btn => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.dataset.idx);
          const dir = btn.dataset.move === "up" ? -1 : 1;
          reorder(idx, idx + dir);
        });
      });
    }

    // Drag Match
    if (q.type === "drag" && q.dragMode === "match") {
      const assignCard = (slotId, cardId) => {
        const map = { ...(handlers.getDraft() || {}) };
        // Ensure card isn't assigned to two slots simultaneously
        for (const [k, v] of Object.entries(map)) {
          if (v === cardId) delete map[k];
        }
        map[slotId] = cardId;
        selectedMatchCard = null;
        handlers.setDraft(map);
        handlers.onReRender();
      };

      container.querySelectorAll(".match-card").forEach(cardEl => {
        const cardId = cardEl.dataset.cardId;
        cardEl.addEventListener("dragstart", (e) => {
          e.dataTransfer.setData("text/plain", cardId);
        });
        cardEl.addEventListener("click", () => {
          selectedMatchCard = selectedMatchCard === cardId ? null : cardId;
          handlers.onReRender();
        });
      });

      container.querySelectorAll(".match-slot").forEach(slotEl => {
        const slotId = slotEl.dataset.slotId;
        slotEl.addEventListener("dragover", (e) => {
          e.preventDefault();
          slotEl.classList.add("drag-over");
        });
        slotEl.addEventListener("dragleave", () => slotEl.classList.remove("drag-over"));
        slotEl.addEventListener("drop", (e) => {
          e.preventDefault();
          slotEl.classList.remove("drag-over");
          const cardId = e.dataTransfer.getData("text/plain");
          if (cardId) assignCard(slotId, cardId);
        });
        slotEl.querySelector("[data-drop-slot]").addEventListener("click", (e) => {
          if (e.target.closest("[data-clear-slot]")) return;
          if (selectedMatchCard) assignCard(slotId, selectedMatchCard);
        });
      });

      container.querySelectorAll("[data-clear-slot]").forEach(btn => {
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          const map = { ...(handlers.getDraft() || {}) };
          delete map[btn.dataset.clearSlot];
          handlers.setDraft(map);
          handlers.onReRender();
        });
      });
    }
  }

  // ==================== 3. Mock Exam Engine ====================
  function buildExamPaper(mode) {
    const normalizedMode = mode === true ? "full" : mode === false ? "quick" : mode;
    const questions = [];
    const points = [];
    let modeLabel = "";
    let durationSec = 90 * 60;

    if (normalizedMode === "official") {
      modeLabel = "官网 V2.0 模拟原卷（60题 / 90分钟）";
      durationSec = 90 * 60;
      const officialQs = ALL_QUESTIONS
        .filter(q => q.isOfficialMock)
        .sort((a, b) => (a.officialNo || 0) - (b.officialNo || 0));
      officialQs.forEach(q => {
        questions.push(q);
        points.push(q.type === "boolean" ? 10 : 20);
      });
    } else {
      const spec = normalizedMode === "full"
        ? {
            modeLabel: "标准全真模考（60题 / 90分钟）",
            durationSec: 90 * 60,
            plan: [
              { type: "single", count: 22, points: Array(22).fill(15) },
              { type: "multiple", count: 19, points: Array(19).fill(20) },
              { type: "boolean", count: 10, points: Array(10).fill(10) },
              { type: "fill", count: 6, points: Array(6).fill(15) },
              { type: "drag", count: 3, points: [34, 33, 33] }
            ]
          }
        : {
            modeLabel: "快速冲刺模考（20题 / 30分钟）",
            durationSec: 30 * 60,
            plan: [
              { type: "single", count: 8, points: Array(8).fill(40) },
              { type: "multiple", count: 5, points: Array(5).fill(60) },
              { type: "boolean", count: 3, points: Array(3).fill(40) },
              { type: "fill", count: 2, points: Array(2).fill(60) },
              { type: "drag", count: 2, points: [70, 70] }
            ]
          };

      modeLabel = spec.modeLabel;
      durationSec = spec.durationSec;
      for (const block of spec.plan) {
        const pool = shuffleArray(ALL_QUESTIONS.filter(q => q.type === block.type));
        const picked = pool.slice(0, block.count);
        picked.forEach((q, idx) => {
          questions.push(q);
          points.push(block.points[idx]);
        });
      }
    }

    const answers = {};
    questions.forEach(q => {
      if (q.type === "drag" && q.dragMode === "order") {
        answers[q.id] = getInitialDraft(q);
      } else if (q.type === "multiple") {
        answers[q.id] = [];
      } else if (q.type === "drag" && q.dragMode === "match") {
        answers[q.id] = {};
      } else {
        answers[q.id] = q.type === "fill" ? "" : null;
      }
    });

    return {
      modeLabel,
      durationSec,
      questions,
      points,
      answers,
      touchedOrder: new Set(),
      flagged: new Set(),
      currentIndex: 0,
      startedAt: Date.now(),
      endTime: Date.now() + durationSec * 1000,
      timerId: null
    };
  }

  function startMockExam(mode) {
    if (activeExam && activeExam.timerId) clearInterval(activeExam.timerId);
    activeExam = buildExamPaper(mode);
    selectedMatchCard = null;

    document.getElementById("examLobby").classList.add("hidden");
    document.getElementById("examReport").classList.add("hidden");
    document.getElementById("examRunning").classList.remove("hidden");
    document.getElementById("examRunningTitle").textContent = activeExam.modeLabel;

    activeExam.timerId = setInterval(() => {
      const remain = Math.max(0, Math.floor((activeExam.endTime - Date.now()) / 1000));
      const mm = String(Math.floor(remain / 60)).padStart(2, "0");
      const ss = String(remain % 60).padStart(2, "0");
      document.getElementById("examTimer").textContent = `${mm}:${ss}`;
      if (remain <= 0) {
        submitMockExam(true);
      }
    }, 500);

    renderExamQuestion();
  }

  function isExamItemAnswered(q) {
    if (!activeExam) return false;
    if (q.type === "drag" && q.dragMode === "order") {
      return activeExam.touchedOrder.has(q.id);
    }
    return isDraftComplete(q, activeExam.answers[q.id]);
  }

  function updateExamCounters() {
    if (!activeExam) return;
    const answered = activeExam.questions.filter(q => isExamItemAnswered(q)).length;
    document.getElementById("examAnsweredCounter").textContent = `已答 ${answered} / ${activeExam.questions.length}`;
    document.getElementById("examFlagCounter").textContent = `标记 ${activeExam.flagged.size}`;
  }

  function renderExamQuestion() {
    if (!activeExam) return;
    const q = activeExam.questions[activeExam.currentIndex];
    const pts = activeExam.points[activeExam.currentIndex];
    const container = document.getElementById("examCardContainer");

    container.innerHTML = renderQuestionCardHTML(q, {
      mode: "exam",
      index: activeExam.currentIndex,
      total: activeExam.questions.length,
      points: pts,
      draft: activeExam.answers[q.id],
      attempt: null,
      isLocked: false,
      showExplanation: false
    });

    bindQuestionInteractions(container, q, {
      mode: "exam",
      isLocked: false,
      getDraft: () => activeExam.answers[q.id],
      setDraft: (val) => {
        activeExam.answers[q.id] = val;
        if (q.type === "drag" && q.dragMode === "order") activeExam.touchedOrder.add(q.id);
      },
      onSilentUpdate: () => {
        updateExamCounters();
        renderExamSheet();
      },
      onReRender: () => renderExamQuestion()
    });

    const flagBtn = document.getElementById("btnExamFlag");
    const isFlagged = activeExam.flagged.has(q.id);
    flagBtn.textContent = isFlagged ? "🚩 已标记疑难（取消）" : "🚩 标记疑难";

    document.getElementById("btnExamPrev").disabled = activeExam.currentIndex <= 0;
    document.getElementById("btnExamNext").disabled = activeExam.currentIndex >= activeExam.questions.length - 1;

    updateExamCounters();
    renderExamSheet();
  }

  function renderExamSheet() {
    if (!activeExam) return;
    const sheet = document.getElementById("examAnswerSheet");
    sheet.innerHTML = activeExam.questions.map((q, idx) => {
      const cls = ["sheet-num"];
      if (idx === activeExam.currentIndex) cls.push("current");
      else if (isExamItemAnswered(q)) cls.push("done");
      if (activeExam.flagged.has(q.id)) cls.push("flagged");
      return `<button class="${cls.join(" ")}" data-eidx="${idx}">${idx + 1}</button>`;
    }).join("");

    sheet.querySelectorAll(".sheet-num").forEach(btn => {
      btn.addEventListener("click", () => {
        activeExam.currentIndex = Number(btn.dataset.eidx);
        selectedMatchCard = null;
        renderExamQuestion();
      });
    });
  }

  function submitMockExam(autoTimeout = false) {
    if (!activeExam) return;
    const answered = activeExam.questions.filter(q => isExamItemAnswered(q)).length;
    if (!autoTimeout && answered < activeExam.questions.length) {
      const ok = window.confirm(`当前还有 ${activeExam.questions.length - answered} 题未作答，确定现在交卷评分吗？`);
      if (!ok) return;
    }

    clearInterval(activeExam.timerId);
    const exam = activeExam;
    activeExam = null;

    let score = 0;
    let correctCount = 0;
    const moduleStats = {};
    const typeStats = {};
    const details = [];

    exam.questions.forEach((q, idx) => {
      const userAns = exam.answers[q.id];
      const ok = gradeQuestion(q, userAns);
      const pts = exam.points[idx];
      if (ok) {
        score += pts;
        correctCount++;
      } else {
        if (!state.wrongIds.includes(q.id)) state.wrongIds.push(q.id);
      }
      state.attempts[q.id] = { answer: userAns, isCorrect: ok, timestamp: Date.now() };

      moduleStats[q.module] = moduleStats[q.module] || { total: 0, correct: 0 };
      moduleStats[q.module].total++;
      if (ok) moduleStats[q.module].correct++;

      typeStats[q.type] = typeStats[q.type] || { total: 0, correct: 0, earned: 0, max: 0 };
      typeStats[q.type].total++;
      typeStats[q.type].max += pts;
      if (ok) {
        typeStats[q.type].correct++;
        typeStats[q.type].earned += pts;
      }
      details.push({ q, userAns, ok, pts });
    });

    const durationUsedSec = Math.max(1, Math.round((Date.now() - exam.startedAt) / 1000));
    const record = {
      date: new Date().toLocaleString("zh-CN"),
      modeLabel: exam.modeLabel,
      score,
      totalScore: 1000,
      pass: score >= 600,
      correctCount,
      totalCount: exam.questions.length,
      durationUsedSec
    };
    state.examHistory.unshift(record);
    if (state.examHistory.length > 20) state.examHistory.length = 20;
    saveState();
    updateGlobalBadges();

    renderExamReport(record, moduleStats, typeStats, details);
  }

  function renderExamReport(record, moduleStats, typeStats, details) {
    document.getElementById("examRunning").classList.add("hidden");
    document.getElementById("examLobby").classList.add("hidden");
    const report = document.getElementById("examReport");
    report.classList.remove("hidden");

    const mins = Math.floor(record.durationUsedSec / 60);
    const secs = record.durationUsedSec % 60;
    const wrongDetails = details.filter(d => !d.ok);

    report.innerHTML = `
      <div class="card" style="margin-bottom:1rem;">
        <div class="report-hero">
          <div>
            <span class="badge ${record.pass ? "badge-green" : "badge-red"}">${record.pass ? "🎉 PASS · 达到华为 600 分通过线" : "⚠️ FAIL · 未达 600 分及格线"}</span>
            <h2 style="margin-top:0.5rem;">${escapeHtml(record.modeLabel)} 成绩诊断报告</h2>
            <p class="muted">答对 ${record.correctCount} / ${record.totalCount} 题 · 用时 ${mins} 分 ${secs} 秒 · 所有错题（${wrongDetails.length} 题）已自动归入错题本</p>
            <div style="display:flex; gap:0.65rem; flex-wrap:wrap; margin-top:0.8rem;">
              <button class="btn btn-primary" id="btnReportBackLobby">返回模考大厅</button>
              <button class="btn btn-accent" id="btnReportRetryWrong">一键专刷错题本</button>
            </div>
          </div>
          <div class="score-circle ${record.pass ? "" : "fail"}">
            <strong>${record.score}</strong>
            <span>/ 1000 分</span>
          </div>
        </div>

        <h3 style="margin-top:0.75rem;">分题型得分明细</h3>
        <div class="table-wrap">
          <table>
            <thead><tr><th>官方题型</th><th>题量</th><th>答对</th><th>得分 / 满分</th><th>正确率</th></tr></thead>
            <tbody>
              ${Object.entries(typeStats).map(([t, s]) => `
                <tr>
                  <td><strong>${TYPE_META[t].label}</strong></td>
                  <td>${s.total}</td>
                  <td>${s.correct}</td>
                  <td><code>${s.earned} / ${s.max}</code></td>
                  <td>${Math.round((s.correct / s.total) * 100)}%</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>

        <h3 style="margin-top:1.15rem;">八大考纲模块掌握诊断</h3>
        <div class="module-grid" style="margin-top:0.65rem;">
          ${MODULES.filter(m => moduleStats[m.id]).map(m => {
            const st = moduleStats[m.id];
            const pct = Math.round((st.correct / st.total) * 100);
            return `
              <div class="kpi-card">
                <div class="kpi-label">${m.id} ${escapeHtml(m.name)}</div>
                <div class="kpi-value ${pct < 60 ? "text-danger" : "text-success"}" style="font-size:1.3rem;">${pct}%</div>
                <div class="kpi-sub">答对 ${st.correct} / ${st.total} 题</div>
                <div class="progress-bar"><div class="progress-fill" style="width:${pct}%"></div></div>
              </div>
            `;
          }).join("")}
        </div>
      </div>

      <div class="card">
        <h3>本次模考错题深度解析（共 ${wrongDetails.length} 题）</h3>
        ${wrongDetails.length === 0 ? `<p class="text-success" style="margin-top:0.5rem;">满分通过！本次模考没有任何错题。</p>` : `
          <div class="review-list" style="margin-top:0.8rem;">
            ${wrongDetails.map(d => `
              <div class="review-item">
                <div class="review-item-head">
                  <div class="q-badges">
                    <span class="badge badge-slate">${d.q.id}</span>
                    <span class="badge ${TYPE_META[d.q.type].badge}">${TYPE_META[d.q.type].label}</span>
                    <span class="badge badge-red">-${d.pts} 分</span>
                  </div>
                </div>
                <div style="font-weight:600;">${formatText(d.q.stem)}</div>
                ${renderTrustBarHTML(d.q, { compact: true, allowAuditJump: true })}
                ${d.q.codeBlock ? `<pre class="code-block" style="border-radius:8px;">${escapeHtml(d.q.codeBlock)}</pre>` : ""}
                <div class="text-success" style="font-weight:700; font-family:var(--font-mono);">标准答案：${escapeHtml(formatCorrectAnswer(d.q))}</div>
                <div class="muted" style="color:var(--text-secondary);">${formatText(d.q.explanation)}</div>
                ${renderKnowledgeLinksHTML(d.q, { isRecite: false, fromTab: "exam" })}
              </div>
            `).join("")}
          </div>
        `}
      </div>
    `;

    bindAuxiliaryLinks(report);

    document.getElementById("btnReportBackLobby").addEventListener("click", () => {
      report.classList.add("hidden");
      document.getElementById("examLobby").classList.remove("hidden");
      renderExamHistory();
    });
    document.getElementById("btnReportRetryWrong").addEventListener("click", () => {
      document.getElementById("filterModule").value = "ALL";
      document.getElementById("filterType").value = "ALL";
      document.getElementById("filterTag").value = "WRONG";
      document.getElementById("filterKeyword").value = "";
      rebuildPracticeQueue(0);
      switchTab("practice");
    });
  }

  function renderExamTab() {
    if (activeExam) {
      document.getElementById("examLobby").classList.add("hidden");
      document.getElementById("examReport").classList.add("hidden");
      document.getElementById("examRunning").classList.remove("hidden");
      renderExamQuestion();
    } else {
      document.getElementById("examRunning").classList.add("hidden");
      if (document.getElementById("examReport").classList.contains("hidden")) {
        document.getElementById("examLobby").classList.remove("hidden");
      }
      renderExamHistory();
    }
  }

  function renderExamHistory() {
    document.getElementById("examHistoryCount").textContent = `共 ${state.examHistory.length} 次记录`;
    const list = document.getElementById("examHistoryList");
    if (state.examHistory.length === 0) {
      list.innerHTML = `<p class="muted">暂无模拟考记录，点击上方按钮开始你的第一次 H12-811 V2.0 全真摸底测试吧！</p>`;
      return;
    }
    list.innerHTML = state.examHistory.map(h => `
      <div class="history-row">
        <div>
          <strong>${escapeHtml(h.modeLabel)}</strong>
          <div class="muted" style="font-size:0.8rem;">${escapeHtml(h.date)} · 答对 ${h.correctCount}/${h.totalCount} · 用时 ${Math.floor(h.durationUsedSec / 60)}分${h.durationUsedSec % 60}秒</div>
        </div>
        <div style="display:flex; align-items:center; gap:0.65rem;">
          <span class="badge ${h.pass ? "badge-green" : "badge-red"}">${h.pass ? "PASS" : "FAIL"}</span>
          <strong style="font-family:var(--font-mono); font-size:1.15rem;">${h.score} / 1000</strong>
        </div>
      </div>
    `).join("");
  }

  // ==================== 4. Review & Backup Tab ====================
  function renderReviewTab() {
    updateGlobalBadges();
    const wrap = document.getElementById("reviewContent");
    const actionBtn = document.getElementById("btnPracticeReviewList");

    if (reviewSubtab === "backup") {
      actionBtn.classList.add("hidden");
      wrap.innerHTML = `
        <div class="card">
          <h3>学习进度导出与跨设备恢复</h3>
          <p class="muted">本平台为纯静态零后端网站，所有刷题记录、错题本、收藏夹与模拟考历史均保存在你的浏览器 <code>localStorage</code> 中。你可以在此处随时备份为 JSON 文件，或导入到另一台设备继续刷题。</p>
          <div style="display:flex; gap:0.75rem; flex-wrap:wrap; margin-top:1rem;">
            <button class="btn btn-primary" id="btnExportJson">导出进度 JSON</button>
            <label class="btn btn-accent" style="cursor:pointer;">
              导入进度 JSON
              <input type="file" id="inputImportJson" accept=".json" style="display:none;" />
            </label>
            <button class="btn btn-danger" id="btnClearAllProgress">清空全部本地记录</button>
          </div>
        </div>
      `;
      document.getElementById("btnExportJson").addEventListener("click", () => {
        const blob = new Blob([JSON.stringify(state, null, 2)], { type: "application/json" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `hcia-datacom-v2-progress-${new Date().toISOString().slice(0, 10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        showToast("进度文件已开始下载");
      });
      document.getElementById("inputImportJson").addEventListener("change", (e) => {
        const file = e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(reader.result);
            if (!parsed || typeof parsed !== "object") throw new Error("invalid");
            state = {
              attempts: parsed.attempts || {},
              wrongIds: Array.isArray(parsed.wrongIds) ? parsed.wrongIds : [],
              bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : [],
              examHistory: Array.isArray(parsed.examHistory) ? parsed.examHistory : [],
              theme: state.theme
            };
            saveState();
            updateGlobalBadges();
            showToast("学习进度导入成功！");
            renderOverview();
          } catch (_) {
            showToast("JSON 格式无效，导入失败");
          }
        };
        reader.readAsText(file);
      });
      document.getElementById("btnClearAllProgress").addEventListener("click", () => {
        if (!window.confirm("确定要清空所有刷题进度、错题本、收藏夹与模拟考历史吗？此操作不可撤销。")) return;
        state = { attempts: {}, wrongIds: [], bookmarks: [], examHistory: [], theme: state.theme };
        practiceDrafts = {};
        saveState();
        updateGlobalBadges();
        showToast("已清空全部本地记录");
        renderReviewTab();
      });
      return;
    }

    actionBtn.classList.remove("hidden");
    const ids = reviewSubtab === "wrong" ? state.wrongIds : state.bookmarks;
    const questions = ids.map(id => QUESTION_MAP.get(id)).filter(Boolean);
    actionBtn.disabled = questions.length === 0;

    if (questions.length === 0) {
      wrap.innerHTML = `
        <div class="card" style="text-align:center; padding:2.5rem 1rem;">
          <h3>${reviewSubtab === "wrong" ? "错题本目前为空 🎉" : "收藏夹目前为空"}</h3>
          <p class="muted">${reviewSubtab === "wrong" ? "在刷题或模拟考中答错的题目会自动收集在这里。" : "刷题时点击右上角“☆ 收藏”即可把重点难题加入此处。"}</p>
        </div>
      `;
      return;
    }

    wrap.innerHTML = `<div class="review-list">` + questions.map(q => `
      <div class="review-item">
        <div class="review-item-head">
          <div class="q-badges">
            <span class="badge badge-slate">${q.id}</span>
            <span class="badge ${TYPE_META[q.type].badge}">${TYPE_META[q.type].label}</span>
            <span class="badge badge-slate">${q.module} ${escapeHtml(MODULE_MAP.get(q.module)?.name || "")}</span>
          </div>
          <div style="display:flex; gap:0.45rem;">
            <button class="btn btn-sm btn-ghost" data-jump-qid="${q.id}">跳去重刷</button>
            <button class="btn btn-sm btn-ghost" data-rm-id="${q.id}">${reviewSubtab === "wrong" ? "已掌握移出" : "取消收藏"}</button>
          </div>
        </div>
        <div style="font-weight:600;">${formatText(q.stem)}</div>
        ${renderTrustBarHTML(q, { compact: true, allowAuditJump: true })}
        <div class="text-success" style="font-size:0.9rem; font-family:var(--font-mono); font-weight:700;">答案：${escapeHtml(formatCorrectAnswer(q))}</div>
        <div class="muted" style="color:var(--text-secondary);">${formatText(q.explanation)}</div>
        ${renderKnowledgeLinksHTML(q, { isRecite: false, fromTab: "review" })}
      </div>
    `).join("") + `</div>`;

    bindAuxiliaryLinks(wrap);

    wrap.querySelectorAll("[data-jump-qid]").forEach(btn => {
      btn.addEventListener("click", () => {
        const qid = btn.dataset.jumpQid;
        document.getElementById("filterModule").value = "ALL";
        document.getElementById("filterType").value = "ALL";
        document.getElementById("filterTag").value = reviewSubtab === "wrong" ? "WRONG" : "BOOKMARK";
        document.getElementById("filterKeyword").value = "";
        shuffleMode = false;
        document.getElementById("toggleShuffle").checked = false;
        rebuildPracticeQueue(0);
        const idx = practiceQueue.findIndex(x => x.id === qid);
        if (idx >= 0) practiceIndex = idx;
        switchTab("practice");
      });
    });

    wrap.querySelectorAll("[data-rm-id]").forEach(btn => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.rmId;
        if (reviewSubtab === "wrong") {
          state.wrongIds = state.wrongIds.filter(x => x !== id);
        } else {
          state.bookmarks = state.bookmarks.filter(x => x !== id);
        }
        saveState();
        renderReviewTab();
      });
    });
  }

  // ==================== 5. Knowledge Graph, Cheat Sheets & Subnet Calc ====================
  function getModuleMasteryStats(moduleId) {
    const qs = ALL_QUESTIONS.filter(q => q.module === moduleId);
    const attempted = qs.filter(q => state.attempts[q.id]);
    const correct = attempted.filter(q => state.attempts[q.id].isCorrect);
    return {
      total: qs.length,
      attempted: attempted.length,
      correct: correct.length,
      pct: qs.length ? Math.round((correct.length / qs.length) * 100) : 0
    };
  }

  function renderSubnetFormulaGuideHTML({ showTryButtons = false } = {}) {
    if (!SUBNET_GUIDE || !Array.isArray(SUBNET_GUIDE.coreFormulas)) return "";
    return `
      <div class="card formula-card-wrap">
        <div class="q-badges" style="margin-bottom:0.4rem;">
          <span class="badge badge-red">机考无计算器必背</span>
          <span class="badge badge-blue">M3 VLSM/汇总 + M4 ACL 反掩码通用</span>
        </div>
        <h3 style="margin-bottom:0.35rem;">📐 子网划分 3 大必背公式 & 10 秒口算三步法</h3>
        <p class="muted" style="font-size:0.86rem;">${escapeHtml(SUBNET_GUIDE.intro || "")}</p>
        <div class="formula-grid">
          ${SUBNET_GUIDE.coreFormulas.map(f => `
            <div class="formula-box">
              <h4>${escapeHtml(f.name)}</h4>
              <div class="formula-eq">${escapeHtml(f.formula)}</div>
              <p>${escapeHtml(f.detail)}</p>
            </div>
          `).join("")}
        </div>
        <div class="mental-steps-box">
          <strong>⚡ 考场 10 秒口算三步法 & 路由汇总避坑铁律：</strong>
          <ul>
            ${(SUBNET_GUIDE.mentalSteps || []).map(s => `<li>${formatText(s)}</li>`).join("")}
          </ul>
        </div>
        <div class="formula-examples-grid">
          ${(SUBNET_GUIDE.classicExamples || []).map(ex => `
            <div class="formula-example-item">
              <div style="display:flex; justify-content:space-between; align-items:center; gap:0.4rem;">
                <strong>${escapeHtml(ex.title)}</strong>
                ${showTryButtons ? `<button type="button" class="btn btn-sm btn-ghost" data-try-ip="${ex.ip}" data-try-prefix="${ex.prefix}">代入计算 ↘</button>` : ""}
              </div>
              <div class="muted" style="color:var(--text-secondary); line-height:1.5;">${escapeHtml(ex.walkthrough)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderKnowledgeGraphView(kw) {
    const container = document.getElementById("kview-graph");
    if (!container) return;
    const layers = KNOWLEDGE_GRAPH.layers || [];
    const nodeMeta = KNOWLEDGE_GRAPH.nodeMeta || {};
    const lifecycle = KNOWLEDGE_GRAPH.packetLifecycle || [];
    const roadmap = KNOWLEDGE_GRAPH.learningRoadmap || [];

    const activeMod = MODULE_MAP.get(selectedGraphModule) || MODULES[0];
    const activeMeta = nodeMeta[activeMod.id] || {};
    const activeStats = getModuleMasteryStats(activeMod.id);

    const modMatchKw = (m) => {
      if (!kw) return true;
      const meta = nodeMeta[m.id] || {};
      return JSON.stringify({ m, meta }).toLowerCase().includes(kw);
    };

    container.innerHTML = `
      <div class="card kg-intro-card">
        <div class="q-badges" style="margin-bottom:0.35rem;">
          <span class="badge badge-blue">先看全局 · 再刷细节</span>
          <span class="badge badge-red">HCIA-Datacom V2.0 五层工程知识体系</span>
        </div>
        <h2>HCIA-Datacom V2.0 全景知识图谱：从单机命令行到企业全网架构</h2>
        <p class="muted" style="font-size:0.88rem;">${escapeHtml(KNOWLEDGE_GRAPH.intro || "")}</p>
      </div>

      <div class="kg-arch-layout">
        <div class="kg-layers-stack">
          ${layers.map(layer => `
            <div class="kg-layer-row layer-${layer.color || "blue"}">
              <div class="kg-layer-head">
                <span class="kg-layer-title">${escapeHtml(layer.level)}</span>
                <span class="badge badge-slate">${escapeHtml(layer.badge)}</span>
              </div>
              <div class="kg-layer-desc">${escapeHtml(layer.desc)}</div>
              <div class="kg-nodes-row">
                ${layer.nodes.map(mid => {
                  const m = MODULE_MAP.get(mid);
                  if (!m) return "";
                  const meta = nodeMeta[mid] || {};
                  const st = getModuleMasteryStats(mid);
                  const dimmed = kw && !modMatchKw(m) ? "opacity:0.4;" : "";
                  return `
                    <button type="button" class="kg-node-btn ${selectedGraphModule === mid ? "active" : ""}" data-graph-node="${mid}" style="${dimmed}">
                      <div class="kg-node-top">
                        <span class="module-code">${m.id}</span>
                        <span class="badge badge-red">权重 ${m.weight}%</span>
                        <span class="muted">掌握 ${st.pct}%</span>
                      </div>
                      <div class="kg-node-name">${escapeHtml(m.name)}</div>
                      <div class="kg-node-mini">${escapeHtml((meta.coreProtocols || []).slice(0, 4).join(" · "))}</div>
                    </button>
                  `;
                }).join("")}
              </div>
            </div>
          `).join("")}
        </div>

        <aside class="card kg-detail-panel">
          <div class="q-badges">
            <span class="module-code">${activeMod.id}</span>
            <span class="badge badge-red">V2.0 权重 ${activeMod.weight}%</span>
            <span class="badge badge-blue">${escapeHtml(activeMod.changeTag)}</span>
          </div>
          <h3>${escapeHtml(activeMod.name)}</h3>
          <p class="muted" style="font-size:0.84rem;">当前掌握：${activeStats.correct}/${activeStats.total} 题（${activeStats.pct}%）</p>

          <div class="kg-detail-block">
            <strong>🎯 在整网中解决什么核心问题</strong>
            <div>${escapeHtml(activeMeta.role || activeMod.summary)}</div>
          </div>

          <div class="kg-detail-block">
            <strong>💡 一句话全局类比</strong>
            <div>${escapeHtml(activeMeta.analogy || "")}</div>
          </div>

          <div class="kg-detail-block">
            <strong>🧩 核心协议与技术栈</strong>
            <div class="kg-proto-chips">
              ${(activeMeta.coreProtocols || []).map(p => `<span class="badge badge-slate">${escapeHtml(p)}</span>`).join("")}
            </div>
          </div>

          <div class="kg-detail-block">
            <strong>🔗 上下游依赖关系（点击切换节点）</strong>
            <div style="margin-bottom:0.35rem;">
              <span class="muted">前置基础：</span>
              <div class="kg-rel-row">
                ${(activeMeta.dependsOn || []).length === 0
                  ? `<span class="badge badge-green">零前置 · 推荐首发入门</span>`
                  : activeMeta.dependsOn.map(id => `<button type="button" class="chip-btn" data-graph-node="${id}">${id} ${escapeHtml(MODULE_MAP.get(id)?.name || "")}</button>`).join("")}
              </div>
            </div>
            <div>
              <span class="muted">支撑后续：</span>
              <div class="kg-rel-row">
                ${(activeMeta.enables || []).length === 0
                  ? `<span class="badge badge-amber">全网综合实战终点</span>`
                  : activeMeta.enables.map(id => `<button type="button" class="chip-btn" data-graph-node="${id}">${id} ${escapeHtml(MODULE_MAP.get(id)?.name || "")}</button>`).join("")}
              </div>
            </div>
          </div>

          <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.85rem;">
            <button type="button" class="btn btn-primary btn-sm" data-graph-open-module="${activeMod.id}">📖 进入 ${activeMod.id} 整章精讲 →</button>
            <button type="button" class="btn btn-outline btn-sm" data-kpractice="${activeMod.id}">🎯 专刷 ${activeMod.id} 真题</button>
          </div>
        </aside>
      </div>

      <div class="card" style="margin-bottom:1rem;">
        <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
          <div>
            <h3>🚀 一条主线串起全部八章：「一个数据包的一生」端到端协议串联</h3>
            <p class="muted" style="font-size:0.84rem;">把孤立的协议放回真实业务流里理解：从你在办公室连上 Wi-Fi 打开网页，到数据包穿越园区出公网并接受运维监控。点击任意一步直达对应精讲小节。</p>
          </div>
        </div>
        <div class="kg-lifecycle-grid">
          ${lifecycle.map(st => `
            <button type="button" class="kg-step-card" data-lifecycle-mod="${st.module}" data-lifecycle-topic="${st.topicIdx}">
              <div class="kg-step-head">
                <span class="kg-step-num">STEP ${st.step}</span>
                <span class="badge badge-slate">${st.module} ↗</span>
              </div>
              <div style="font-weight:700; font-size:0.92rem;">${escapeHtml(st.title)}</div>
              <div class="kg-step-proto">${escapeHtml(st.protocols)}</div>
              <div class="kg-step-desc">${escapeHtml(st.desc)}</div>
            </button>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <h3>🧭 零基础 5 阶段系统学习路线图（告别按题号碎片化死背）</h3>
        <p class="muted" style="font-size:0.84rem;">建议按「底层地基 → 二三层核心(45%) → 安全出口 → 无线/数据中心 → 运维与园区综合」顺序搭建知识大厦。</p>
        <div class="kg-roadmap-grid">
          ${roadmap.map(stage => `
            <div class="kg-stage-card">
              <div class="kg-stage-top">
                <span class="badge badge-blue">${escapeHtml(stage.timeHint)}</span>
                <span>权重合计 ${stage.modules.reduce((acc, id) => acc + (MODULE_MAP.get(id)?.weight || 0), 0)}%</span>
              </div>
              <div class="kg-stage-title">${escapeHtml(stage.stage)}</div>
              <div class="kg-stage-goal">${escapeHtml(stage.goal)}</div>
              <div style="display:flex; flex-wrap:wrap; gap:0.35rem; margin-top:0.2rem;">
                ${stage.modules.map(id => `<button type="button" class="chip-btn" data-graph-open-module="${id}">${id} ${escapeHtml(MODULE_MAP.get(id)?.name || "")} ↗</button>`).join("")}
              </div>
            </div>
          `).join("")}
        </div>
      </div>
    `;

    container.querySelectorAll("[data-graph-node]").forEach(btn => {
      btn.addEventListener("click", () => {
        selectedGraphModule = btn.dataset.graphNode;
        renderKnowledgeGraphView(kw);
      });
    });

    container.querySelectorAll("[data-graph-open-module]").forEach(btn => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.graphOpenModule;
        knowledgeSubtab = "modules";
        document.querySelectorAll("[data-kview]").forEach(b => b.classList.toggle("active", b.dataset.kview === "modules"));
        renderKnowledgeTab();
        requestAnimationFrame(() => {
          const el = document.getElementById(`kmodule-${mid}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            el.classList.add("knowledge-highlight");
            setTimeout(() => el.classList.remove("knowledge-highlight"), 2200);
          }
        });
      });
    });

    container.querySelectorAll("[data-lifecycle-mod]").forEach(btn => {
      btn.addEventListener("click", () => {
        const mid = btn.dataset.lifecycleMod;
        const tidx = btn.dataset.lifecycleTopic;
        knowledgeSubtab = "modules";
        document.querySelectorAll("[data-kview]").forEach(b => b.classList.toggle("active", b.dataset.kview === "modules"));
        renderKnowledgeTab();
        requestAnimationFrame(() => {
          const el = document.getElementById(`ktopic-${mid}-${tidx}`) || document.getElementById(`kmodule-${mid}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "center" });
            el.classList.add("knowledge-highlight");
            setTimeout(() => el.classList.remove("knowledge-highlight"), 2400);
          }
        });
      });
    });

    container.querySelectorAll("[data-kpractice]").forEach(btn => {
      btn.addEventListener("click", () => {
        document.getElementById("filterModule").value = btn.dataset.kpractice;
        document.getElementById("filterType").value = "ALL";
        document.getElementById("filterTag").value = "ALL";
        document.getElementById("filterKeyword").value = "";
        rebuildPracticeQueue(0);
        switchTab("practice");
      });
    });
  }

  function renderKnowledgeTab() {
    renderKnowledgeReturnBanner();
    const kw = document.getElementById("knowledgeSearch").value.trim().toLowerCase();

    document.getElementById("kview-graph").classList.toggle("hidden", knowledgeSubtab !== "graph");
    document.getElementById("kview-modules").classList.toggle("hidden", knowledgeSubtab !== "modules");
    document.getElementById("kview-cheatsheets").classList.toggle("hidden", knowledgeSubtab !== "cheatsheets");
    document.getElementById("kview-subnet").classList.toggle("hidden", knowledgeSubtab !== "subnet");

    if (knowledgeSubtab === "graph") {
      renderKnowledgeGraphView(kw);
      return;
    }

    if (knowledgeSubtab === "modules") {
      const container = document.getElementById("kview-modules");
      const nodeMeta = KNOWLEDGE_GRAPH.nodeMeta || {};
      const filtered = MODULES.filter(m => {
        if (!kw) return true;
        const text = JSON.stringify(m).toLowerCase();
        return text.includes(kw);
      });
      if (filtered.length === 0) {
        container.innerHTML = `<div class="card"><p class="muted">没有找到包含 “${escapeHtml(kw)}” 的知识点模块。</p></div>`;
        return;
      }
      container.innerHTML = filtered.map(m => {
        const meta = nodeMeta[m.id] || {};
        return `
        <div class="card knowledge-module-card" id="kmodule-${m.id}">
          <div class="km-head">
            <div>
              <div class="q-badges" style="margin-bottom:0.4rem;">
                <span class="module-code">${m.id}</span>
                <span class="badge badge-red">V2.0 权重 ${m.weight}%（V1.0 为 ${m.v1Weight}%）</span>
                <span class="badge badge-blue">${escapeHtml(m.changeTag)}</span>
              </div>
              <h2>${escapeHtml(m.name)}</h2>
              <p class="muted">${escapeHtml(m.summary)}</p>
            </div>
            <div style="display:flex; gap:0.45rem; flex-wrap:wrap;">
              <button class="btn btn-ghost btn-sm" data-goto-graph="${m.id}">🕸️ 在全景图谱中查看</button>
              <button class="btn btn-primary btn-sm" data-kpractice="${m.id}">专刷本模块真题 →</button>
            </div>
          </div>
          ${meta.role ? `
            <div class="km-context-bar">
              <div class="km-context-item">
                <strong>🌐 整网角色定位</strong>
                <div>${escapeHtml(meta.role)}</div>
              </div>
              <div class="km-context-item">
                <strong>⬅️ 前置依赖</strong>
                <div>${(meta.dependsOn || []).length ? meta.dependsOn.map(id => `<button type="button" class="chip-btn" data-jump-mod="${id}">${id} ${escapeHtml(MODULE_MAP.get(id)?.name || "")}</button>`).join(" ") : "零前置（全网入门起点）"}</div>
              </div>
              <div class="km-context-item">
                <strong>➡️ 支撑后续</strong>
                <div>${(meta.enables || []).length ? meta.enables.map(id => `<button type="button" class="chip-btn" data-jump-mod="${id}">${id} ${escapeHtml(MODULE_MAP.get(id)?.name || "")}</button>`).join(" ") : "园区全网综合落地"}</div>
              </div>
            </div>
          ` : ""}
          <div class="km-delta"><strong>V1.0 → V2.0 考纲演进说明：</strong>${formatText(m.v2Delta)}</div>
          <div class="km-topics">
            ${m.keyTopics.map((t, idx) => `
              <div class="km-topic-box" id="ktopic-${m.id}-${idx}">
                <h4>${escapeHtml(t.title)}</h4>
                <ul>${t.bullets.map(b => `<li>${formatText(b)}</li>`).join("")}</ul>
              </div>
            `).join("")}
          </div>
          ${(m.cliSnippets || []).map(sn => `
            <div style="margin-bottom:0.85rem;">
              <div style="font-size:0.85rem; font-weight:700; margin-bottom:0.35rem;">💻 实战配置模板：${escapeHtml(sn.title)}</div>
              <div class="code-block-wrap" style="margin-bottom:0;">
                <button class="copy-code-btn" data-copy-snippet>复制</button>
                <pre class="code-block">${escapeHtml(sn.code)}</pre>
              </div>
            </div>
          `).join("")}
          <div class="pitfall-box">
            <strong>🚧 考场高频避坑指南：</strong>
            <ul>${(m.pitfalls || []).map(p => `<li>${formatText(p)}</li>`).join("")}</ul>
          </div>
        </div>
      `;
      }).join("");

      container.querySelectorAll("[data-goto-graph]").forEach(btn => {
        btn.addEventListener("click", () => {
          selectedGraphModule = btn.dataset.gotoGraph;
          knowledgeSubtab = "graph";
          document.querySelectorAll("[data-kview]").forEach(b => b.classList.toggle("active", b.dataset.kview === "graph"));
          renderKnowledgeTab();
        });
      });
      container.querySelectorAll("[data-jump-mod]").forEach(btn => {
        btn.addEventListener("click", () => {
          const el = document.getElementById(`kmodule-${btn.dataset.jumpMod}`);
          if (el) {
            el.scrollIntoView({ behavior: "smooth", block: "start" });
            el.classList.add("knowledge-highlight");
            setTimeout(() => el.classList.remove("knowledge-highlight"), 2200);
          }
        });
      });
      container.querySelectorAll("[data-kpractice]").forEach(btn => {
        btn.addEventListener("click", () => {
          document.getElementById("filterModule").value = btn.dataset.kpractice;
          document.getElementById("filterType").value = "ALL";
          document.getElementById("filterTag").value = "ALL";
          document.getElementById("filterKeyword").value = "";
          rebuildPracticeQueue(0);
          switchTab("practice");
        });
      });
      container.querySelectorAll("[data-copy-snippet]").forEach(btn => {
        btn.addEventListener("click", () => {
          const code = btn.nextElementSibling.textContent;
          copyText(code);
        });
      });
    } else if (knowledgeSubtab === "cheatsheets") {
      const container = document.getElementById("kview-cheatsheets");
      const filterRows = (rows) => !kw ? rows : rows.filter(r => JSON.stringify(r).toLowerCase().includes(kw));

      container.innerHTML = `
        ${renderSubnetFormulaGuideHTML({ showTryButtons: false })}

        <div class="card" id="kcheat-subnetTable" style="margin-bottom:1rem;">
          <h3>1. IPv4 子网掩码与 ACL 反掩码（通配符）速算表</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>前缀</th><th>子网掩码</th><th>块大小</th><th>总地址数</th><th>可用主机数</th><th>ACL 反掩码</th></tr></thead>
              <tbody>
                ${filterRows(CHEATSHEETS.subnetTable || []).map(r => `
                  <tr><td><code>${r.cidr}</code></td><td><code>${r.mask}</code></td><td>${r.block}</td><td>${r.total}</td><td><strong>${r.usable}</strong></td><td><code>${r.wildcard}</code></td></tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" id="kcheat-routePreferences" style="margin-bottom:1rem;">
          <h3>2. 华为设备路由协议默认优先级表（越小越优先）</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>路由协议 / 来源</th><th>默认优先级 (Preference)</th><th>考场说明</th></tr></thead>
              <tbody>
                ${filterRows(CHEATSHEETS.routePreferences || []).map(r => `
                  <tr><td><strong>${escapeHtml(r.protocol)}</strong></td><td><code>${r.pref}</code></td><td>${escapeHtml(r.note)}</td></tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" id="kcheat-vlanPortRules" style="margin-bottom:1rem;">
          <h3>3. 华为交换机 Access / Trunk / Hybrid 端口收发帧铁律</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>接口类型</th><th>接收 Untagged 帧</th><th>接收 Tagged 帧</th><th>发送数据帧处理</th></tr></thead>
              <tbody>
                ${filterRows(CHEATSHEETS.vlanPortRules || []).map(r => `
                  <tr><td><strong>${escapeHtml(r.portType)}</strong></td><td>${escapeHtml(r.rxUntagged)}</td><td>${escapeHtml(r.rxTagged)}</td><td>${escapeHtml(r.txFrame)}</td></tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>

        <div class="card" id="kcheat-portAndProto">
          <h3>4. H12-811 V2.0 高频端口号与协议号速查</h3>
          <div class="table-wrap">
            <table>
              <thead><tr><th>协议名称</th><th>所属层级</th><th>协议号 / 端口号</th><th>核心作用</th></tr></thead>
              <tbody>
                ${filterRows(CHEATSHEETS.portAndProto || []).map(r => `
                  <tr><td><strong>${escapeHtml(r.name)}</strong></td><td>${escapeHtml(r.layer)}</td><td><code>${escapeHtml(r.id)}</code></td><td>${escapeHtml(r.note)}</td></tr>
                `).join("")}
              </tbody>
            </table>
          </div>
        </div>
      `;
    } else if (knowledgeSubtab === "subnet") {
      const guideEl = document.getElementById("subnetFormulaGuide");
      if (guideEl) {
        guideEl.innerHTML = renderSubnetFormulaGuideHTML({ showTryButtons: true });
        guideEl.querySelectorAll("[data-try-ip]").forEach(btn => {
          btn.addEventListener("click", () => {
            document.getElementById("calcIp").value = btn.dataset.tryIp;
            document.getElementById("calcPrefix").value = btn.dataset.tryPrefix;
            runSubnetCalculator();
            document.getElementById("subnetResult")?.scrollIntoView({ behavior: "smooth", block: "nearest" });
          });
        });
      }
      runSubnetCalculator();
    }
  }

  function intToIp(num) {
    return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255].join(".");
  }

  function intToBin(num) {
    return [(num >>> 24) & 255, (num >>> 16) & 255, (num >>> 8) & 255, num & 255]
      .map(o => o.toString(2).padStart(8, "0"))
      .join(".");
  }

  function classifyIp(ipInt) {
    const a = (ipInt >>> 24) & 255;
    const b = (ipInt >>> 16) & 255;
    if (a === 10) return "RFC1918 A类私网地址 (10.0.0.0/8)";
    if (a === 172 && b >= 16 && b <= 31) return "RFC1918 B类私网地址 (172.16.0.0/12)";
    if (a === 192 && b === 168) return "RFC1918 C类私网地址 (192.168.0.0/16)";
    if (a === 127) return "本地环回测试网段 (127.0.0.0/8)";
    if (a >= 224 && a <= 239) return "D类组播地址 (224.0.0.0/4)";
    if (a >= 240) return "E类科研保留地址";
    if (a === 169 && b === 254) return "链路本地 APIPA 地址 (169.254.0.0/16)";
    return "公网单播地址";
  }

  function runSubnetCalculator() {
    const ipStr = document.getElementById("calcIp").value.trim();
    const prefix = Number(document.getElementById("calcPrefix").value);
    const out = document.getElementById("subnetResult");

    const parts = ipStr.split(".");
    if (parts.length !== 4 || parts.some(p => !/^\d+$/.test(p) || Number(p) < 0 || Number(p) > 255)) {
      out.innerHTML = `<div class="errata-banner"><strong>输入无效：</strong>请输入合法的点分十进制 IPv4 地址（例如 192.168.10.37）。</div>`;
      return;
    }
    if (!Number.isInteger(prefix) || prefix < 0 || prefix > 32) {
      out.innerHTML = `<div class="errata-banner"><strong>前缀无效：</strong>CIDR 前缀长度必须在 0 到 32 之间。</div>`;
      return;
    }

    const ipInt = (((Number(parts[0]) << 24) | (Number(parts[1]) << 16) | (Number(parts[2]) << 8) | Number(parts[3])) >>> 0);
    const maskInt = prefix === 0 ? 0 : ((0xffffffff << (32 - prefix)) >>> 0);
    const wildcardInt = (~maskInt) >>> 0;
    const networkInt = (ipInt & maskInt) >>> 0;
    const broadcastInt = (networkInt | wildcardInt) >>> 0;

    const totalAddresses = Math.pow(2, 32 - prefix);
    let usableHosts, firstHost, lastHost;
    if (prefix === 32) {
      usableHosts = 1;
      firstHost = intToIp(networkInt);
      lastHost = intToIp(networkInt);
    } else if (prefix === 31) {
      usableHosts = 2;
      firstHost = intToIp(networkInt);
      lastHost = intToIp(broadcastInt);
    } else {
      usableHosts = Math.max(0, totalAddresses - 2);
      firstHost = intToIp((networkInt + 1) >>> 0);
      lastHost = intToIp((broadcastInt - 1) >>> 0);
    }

    // Build exam-style mental-math walkthrough (no calculator needed!)
    const ipOctets = parts.map(Number);
    const maskOctets = [(maskInt >>> 24) & 255, (maskInt >>> 16) & 255, (maskInt >>> 8) & 255, maskInt & 255];
    const netOctets = [(networkInt >>> 24) & 255, (networkInt >>> 16) & 255, (networkInt >>> 8) & 255, networkInt & 255];
    const bcastOctets = [(broadcastInt >>> 24) & 255, (broadcastInt >>> 16) & 255, (broadcastInt >>> 8) & 255, broadcastInt & 255];
    let changeIdx = maskOctets.findIndex(o => o !== 255);
    if (changeIdx === -1) changeIdx = 3;
    const changeOctetLabel = ["第 1 段", "第 2 段", "第 3 段", "第 4 段"][changeIdx];
    const blockSize = 256 - maskOctets[changeIdx];
    const segStart = netOctets[changeIdx];
    const segEnd = bcastOctets[changeIdx];
    const hostBits = 32 - prefix;

    let ipRoleNotice = "";
    if (prefix <= 30 && ipInt === networkInt) {
      ipRoleNotice = `<div class="errata-banner" style="margin-top:0.7rem;"><strong>⚠️ 考场高频陷阱提醒：</strong>你输入的 <code>${escapeHtml(ipStr)}/${prefix}</code> 正好是该子网的<strong>网络地址（主机位全 0）</strong>，<strong>不能</strong>配置给普通主机网卡！</div>`;
    } else if (prefix <= 30 && ipInt === broadcastInt) {
      ipRoleNotice = `<div class="errata-banner" style="margin-top:0.7rem;"><strong>⚠️ 考场高频陷阱提醒：</strong>你输入的 <code>${escapeHtml(ipStr)}/${prefix}</code> 正好是该子网的<strong>直接广播地址（主机位全 1）</strong>，<strong>不能</strong>配置给普通主机网卡！</div>`;
    }

    out.innerHTML = `
      <div class="subnet-grid">
        <div class="subnet-cell"><span>网络地址 (Network ID)</span><strong>${intToIp(networkInt)}/${prefix}</strong></div>
        <div class="subnet-cell"><span>直接广播地址 (Broadcast)</span><strong>${intToIp(broadcastInt)}</strong></div>
        <div class="subnet-cell"><span>子网掩码 (Subnet Mask)</span><strong>${intToIp(maskInt)}</strong></div>
        <div class="subnet-cell"><span>ACL 反掩码 (Wildcard Mask)</span><strong class="text-primary">${intToIp(wildcardInt)}</strong></div>
        <div class="subnet-cell"><span>可用主机范围</span><strong>${firstHost} ~ ${lastHost}</strong></div>
        <div class="subnet-cell"><span>可用主机数 / 总地址数</span><strong>${usableHosts.toLocaleString()} / ${totalAddresses.toLocaleString()}</strong></div>
      </div>
      ${ipRoleNotice}
      <div class="subnet-mental-box">
        <strong>📝 考场无计算器手算三步推导（套用公式直接复盘）：</strong>
        <ol>
          <li><strong>定变化字节与块大小：</strong>前缀 <code>/${prefix}</code> 的主机位 <code>h = 32 - ${prefix} = ${hostBits}</code>，变化发生在<strong>${changeOctetLabel}</strong>（掩码字节 <code>${maskOctets[changeIdx]}</code>），故 <strong>块大小 Block = 256 - ${maskOctets[changeIdx]} = ${blockSize}</strong>。</li>
          <li><strong>按块大小切段定位：</strong>${changeOctetLabel}按 <code>${blockSize}</code> 的倍数切分，输入值 <code>${ipOctets[changeIdx]}</code> 落在区间 <code>[${segStart}, ${segEnd}]</code> 内（下一段起点为 ${segEnd + 1}）。</li>
          <li><strong>秒出结果：</strong>网络地址为 <code>${intToIp(networkInt)}</code>，广播地址为 <code>${intToIp(broadcastInt)}</code>；可用主机数 = <code>${prefix >= 31 ? usableHosts : `2^${hostBits} - 2 = ${usableHosts.toLocaleString()}`}</code>；ACL 反掩码该段为 <code>${blockSize} - 1 = ${blockSize - 1}</code>（完整反掩码 <code>${intToIp(wildcardInt)}</code>）。</li>
        </ol>
      </div>
      <div style="margin-top:0.85rem; padding:0.8rem 1rem; background:var(--surface-alt); border:1px solid var(--border); border-radius:10px; font-size:0.85rem;">
        <div><strong>地址性质：</strong>${classifyIp(ipInt)}</div>
        <div style="font-family:var(--font-mono); margin-top:0.35rem;">
          <div>IP 二进制：${intToBin(ipInt)}</div>
          <div>掩码二进制：${intToBin(maskInt)}</div>
          <div>华为 ACL 匹配写法：<code>rule permit source ${intToIp(networkInt)} ${intToIp(wildcardInt)}</code></div>
        </div>
      </div>
    `;
  }

  // ==================== 6. Credibility Audit Tab ====================
  function renderAuditTab() {
    const container = document.getElementById("auditContainer");
    const sources = CREDIBILITY.sourcesEvaluated || [];
    const erratas = CREDIBILITY.errataCases || [];
    const retired = CREDIBILITY.retiredV1Topics || [];

    container.innerHTML = `
      <div class="card" style="margin-bottom:1rem;">
        <div class="hero-pills" style="margin-bottom:0.5rem;">
          <span class="pill pill-blue">审计基准：${escapeHtml(CREDIBILITY.examVersion || "")}</span>
          <span class="pill pill-red">${escapeHtml(CREDIBILITY.v1RetireDate || "")}</span>
        </div>
        <h2>全网 HCIA-Datacom 免费题源交叉验证与可信度审计报告</h2>
        <p class="muted">
          为什么不能直接照搬网上免费题库？我们在构建本刷题平台前，对全网 6 类主流免费题源/考纲文档进行了逐题抽样交叉核验（比对华为 V2.0 官方大纲、HedEx CLI 手册与 RFC 协议标准），发现了三大共性隐患：<strong>旧版 V1.0 淘汰废题混杂（约 22%）、拓扑缺图残题（约 12%）、民间搬运抄错多选/判断答案</strong>。以下为完整审计明细：
        </p>
      </div>

      <h3 style="margin-bottom:0.75rem;">一、六大公开来源可信度评级矩阵</h3>
      <div class="audit-grid">
        ${sources.map(s => `
          <div class="card">
            <div style="display:flex; justify-content:space-between; align-items:flex-start; gap:0.5rem;">
              <h4 style="margin:0;">${escapeHtml(s.name)}</h4>
              <span class="badge ${s.trustScore >= 90 ? "badge-green" : s.trustScore >= 80 ? "badge-blue" : "badge-amber"}">${s.trustScore} 分 · ${escapeHtml(s.grade)}</span>
            </div>
            <div class="trust-bar"><div class="trust-bar-fill" style="width:${s.trustScore}%"></div></div>
            <p style="font-size:0.86rem; margin-top:0.5rem;"><strong>覆盖范围：</strong>${escapeHtml(s.coverage)}</p>
            <p style="font-size:0.86rem; color:var(--danger);"><strong>核验风险：</strong>${escapeHtml(s.risks)}</p>
            <p style="font-size:0.86rem; color:var(--text-secondary);"><strong>采信结论：</strong>${escapeHtml(s.verdict)}</p>
            <a href="${escapeHtml(s.url)}" target="_blank" rel="noopener noreferrer" style="font-size:0.82rem;">查看原始公开来源 ↗</a>
          </div>
        `).join("")}
      </div>

      <div class="card" style="margin-bottom:1rem;">
        <h3>二、交叉验证抓出的典型全网勘误实录（已在本库全部修正）</h3>
        <p class="muted">点击“题库刷题 → 仅看全网勘误题”可直接专刷对应修正题目。</p>
        <div style="margin-top:0.8rem;">
          ${erratas.map(e => `
            <div class="errata-card">
              <h4>${formatText(e.title)}</h4>
              <div style="font-size:0.87rem; margin:0.35rem 0;">
                <span class="badge badge-red">网传错解</span> ${formatText(e.wrongInWild)}
              </div>
              <div style="font-size:0.87rem; margin:0.35rem 0;">
                <span class="badge badge-green">核验正解</span> <strong>${formatText(e.verifiedAnswer)}</strong>
              </div>
              <div style="font-size:0.87rem; color:var(--text-secondary); margin-top:0.35rem;">${formatText(e.reason)}</div>
            </div>
          `).join("")}
        </div>
      </div>

      <div class="card">
        <h3>三、V1.0 已淘汰考点黑名单（2026 备考 V2.0 请直接跳过！）</h3>
        <p class="muted">市面上大量标注“2026最新”的免费题库仍夹杂以下旧考纲题目，本平台已彻底清洗过滤，帮你节省至少 20% 的无效刷题时间：</p>
        <div style="margin-top:0.8rem;">
          ${retired.map(r => `
            <div class="retired-card">
              <strong>🚫 ${formatText(r.topic)}</strong>
              <div class="muted" style="font-size:0.85rem; margin:0.25rem 0;">常见混入真题示例：${formatText(r.examples)}</div>
              <div style="font-size:0.86rem;"><strong>处置结论：</strong>${formatText(r.status)}</div>
            </div>
          `).join("")}
        </div>
      </div>
    `;
  }

  // ==================== Event Bindings & Bootstrap ====================
  function bindGlobalEvents() {
    document.getElementById("brandHome").addEventListener("click", () => switchTab("overview"));
    document.querySelectorAll(".nav-btn").forEach(btn => {
      btn.addEventListener("click", () => switchTab(btn.dataset.tab));
    });

    document.getElementById("themeToggle").addEventListener("click", () => {
      state.theme = state.theme === "dark" ? "light" : "dark";
      applyTheme();
      saveState();
    });

    // Overview CTAs
    document.getElementById("heroStartPractice").addEventListener("click", () => switchTab("practice"));
    document.getElementById("heroOfficialMock").addEventListener("click", () => {
      document.getElementById("filterModule").value = "ALL";
      document.getElementById("filterType").value = "ALL";
      document.getElementById("filterTag").value = "OFFICIAL_MOCK";
      document.getElementById("filterKeyword").value = "";
      shuffleMode = false;
      document.getElementById("toggleShuffle").checked = false;
      rebuildPracticeQueue(0);
      switchTab("practice");
    });
    document.getElementById("heroStartExam").addEventListener("click", () => switchTab("exam"));
    document.getElementById("heroGoAudit").addEventListener("click", () => switchTab("audit"));
    document.getElementById("kpiWrongCard").addEventListener("click", () => {
      reviewSubtab = "wrong";
      document.querySelectorAll('[data-review]').forEach(b => b.classList.toggle("active", b.dataset.review === "wrong"));
      switchTab("review");
    });
    document.getElementById("kpiBookmarkCard").addEventListener("click", () => {
      reviewSubtab = "bookmarks";
      document.querySelectorAll('[data-review]').forEach(b => b.classList.toggle("active", b.dataset.review === "bookmarks"));
      switchTab("review");
    });

    // Practice filters
    ["filterModule", "filterType", "filterTag"].forEach(id => {
      document.getElementById(id).addEventListener("change", () => rebuildPracticeQueue(0));
    });
    document.getElementById("filterKeyword").addEventListener("input", () => rebuildPracticeQueue(0));
    document.getElementById("toggleStudyMode").addEventListener("change", (e) => {
      studyMode = e.target.checked;
      renderPracticeView();
    });
    document.getElementById("toggleShuffle").addEventListener("change", (e) => {
      shuffleMode = e.target.checked;
      rebuildPracticeQueue(0);
    });
    document.getElementById("btnResetFilters").addEventListener("click", () => {
      document.getElementById("filterModule").value = "ALL";
      document.getElementById("filterType").value = "ALL";
      document.getElementById("filterTag").value = "ALL";
      document.getElementById("filterKeyword").value = "";
      studyMode = false;
      shuffleMode = false;
      document.getElementById("toggleStudyMode").checked = false;
      document.getElementById("toggleShuffle").checked = false;
      rebuildPracticeQueue(0);
    });

    document.getElementById("btnPrevQ").addEventListener("click", () => {
      if (practiceIndex > 0) { practiceIndex--; selectedMatchCard = null; renderPracticeView(); }
    });
    document.getElementById("btnNextQ").addEventListener("click", () => {
      if (practiceIndex < practiceQueue.length - 1) { practiceIndex++; selectedMatchCard = null; renderPracticeView(); }
    });

    // Exam controls
    document.getElementById("btnStartOfficialExam").addEventListener("click", () => startMockExam("official"));
    document.getElementById("btnStartFullExam").addEventListener("click", () => startMockExam("full"));
    document.getElementById("btnStartQuickExam").addEventListener("click", () => startMockExam("quick"));
    document.getElementById("btnExamPrev").addEventListener("click", () => {
      if (activeExam && activeExam.currentIndex > 0) { activeExam.currentIndex--; selectedMatchCard = null; renderExamQuestion(); }
    });
    document.getElementById("btnExamNext").addEventListener("click", () => {
      if (activeExam && activeExam.currentIndex < activeExam.questions.length - 1) { activeExam.currentIndex++; selectedMatchCard = null; renderExamQuestion(); }
    });
    document.getElementById("btnExamFlag").addEventListener("click", () => {
      if (!activeExam) return;
      const q = activeExam.questions[activeExam.currentIndex];
      if (activeExam.flagged.has(q.id)) activeExam.flagged.delete(q.id);
      else activeExam.flagged.add(q.id);
      renderExamQuestion();
    });
    document.getElementById("btnExamSubmit").addEventListener("click", () => submitMockExam(false));

    // Review subtabs
    document.querySelectorAll("[data-review]").forEach(btn => {
      btn.addEventListener("click", () => {
        reviewSubtab = btn.dataset.review;
        document.querySelectorAll("[data-review]").forEach(b => b.classList.toggle("active", b === btn));
        renderReviewTab();
      });
    });
    document.getElementById("btnPracticeReviewList").addEventListener("click", () => {
      document.getElementById("filterModule").value = "ALL";
      document.getElementById("filterType").value = "ALL";
      document.getElementById("filterTag").value = reviewSubtab === "wrong" ? "WRONG" : "BOOKMARK";
      document.getElementById("filterKeyword").value = "";
      rebuildPracticeQueue(0);
      switchTab("practice");
    });

    // Knowledge subtabs & search
    document.querySelectorAll("[data-kview]").forEach(btn => {
      btn.addEventListener("click", () => {
        knowledgeSubtab = btn.dataset.kview;
        document.querySelectorAll("[data-kview]").forEach(b => b.classList.toggle("active", b === btn));
        renderKnowledgeTab();
      });
    });
    document.getElementById("knowledgeSearch").addEventListener("input", () => {
      if (knowledgeSubtab !== "subnet") renderKnowledgeTab();
    });

    // Subnet calculator
    document.getElementById("btnCalcSubnet").addEventListener("click", runSubnetCalculator);
    document.getElementById("calcIp").addEventListener("keydown", (e) => { if (e.key === "Enter") runSubnetCalculator(); });
    document.getElementById("calcPrefix").addEventListener("keydown", (e) => { if (e.key === "Enter") runSubnetCalculator(); });
    document.querySelectorAll(".chip-btn").forEach(btn => {
      btn.addEventListener("click", () => {
        document.getElementById("calcIp").value = btn.dataset.ip;
        document.getElementById("calcPrefix").value = btn.dataset.prefix;
        runSubnetCalculator();
      });
    });

    // Keyboard shortcuts in practice mode
    document.addEventListener("keydown", (e) => {
      if (currentTab !== "practice") return;
      const tag = (e.target.tagName || "").toLowerCase();
      if (tag === "input" || tag === "textarea" || tag === "select") return;
      if (e.key === "ArrowLeft" && practiceIndex > 0) {
        practiceIndex--;
        selectedMatchCard = null;
        renderPracticeView();
      } else if (e.key === "ArrowRight" && practiceIndex < practiceQueue.length - 1) {
        practiceIndex++;
        selectedMatchCard = null;
        renderPracticeView();
      } else if (e.key.toLowerCase() === "b" && practiceQueue[practiceIndex]) {
        toggleBookmark(practiceQueue[practiceIndex].id);
        renderPracticeView();
      }
    });
  }

  function init() {
    applyTheme();
    populateModuleFilter();
    updateGlobalBadges();
    bindGlobalEvents();
    rebuildPracticeQueue(0);
    renderOverview();
  }

  init();
})();
