/* =========================================================
 * app.js — 實驗流程控制（狀態機）
 *  - 流程只能前進：consent → screening → scenario → guide ⇄ quiz → list → questionnaire → complete
 *    （小測驗未全對 → 回選購指南重讀；通過後才分派組別）
 *  - 每一步的狀態都存在瀏覽器，重新整理會回到同一步、同一組別
 *  - 上一頁按鈕會被攔下
 *  - 資料先放入「待送佇列」(outbox)，送成功才移除；失敗會自動重試
 *  - 研究者測試模式：網址加上 ?test=1
 * ========================================================= */
(function () {
  var T = window.UI_TEXT, V = window.VIEWS, Q = window.QUESTIONNAIRE;
  var app = document.getElementById('app');
  var params = new URLSearchParams(location.search);
  // 研究者測試模式：?test=1、#test，或在手機上「連點頁面標題 5 下」開啟（手機無法改網址時使用；會記在本機，可在面板中關閉）
  var TEST = params.get('test') === '1' || location.hash === '#test' || SafeStore.get('pbx_test_on') === '1';
  (function () {
    var taps = [];
    document.addEventListener('click', function (e) {
      if (TEST || !e.target.closest || !e.target.closest('#app h1, #app h2')) return;
      var t = Date.now(); taps = taps.filter(function (x) { return t - x < 3000; }); taps.push(t);
      if (taps.length >= 5) { SafeStore.set('pbx_test_on', '1'); location.reload(); }
    });
  })();
  var ACTIVE_STEPS = { screening: 1, scenario: 1, guide: 1, quiz: 1, listintro: 1, list: 1, questionnaire: 1, submitting: 1 };

  /* ---------------- 狀態存取 ---------------- */
  function loadJSON(k, d) { try { var v = JSON.parse(SafeStore.get(k)); return v == null ? d : v; } catch (e) { return d; } }
  var state = loadJSON(STUDY.STORAGE_KEY, null);
  function persist() { SafeStore.set(STUDY.STORAGE_KEY, JSON.stringify(state)); }
  function testCfg() { return loadJSON(STUDY.TESTCFG_KEY, {}); }
  function setTestCfg(patch) { SafeStore.set(STUDY.TESTCFG_KEY, JSON.stringify(Object.assign(testCfg(), patch))); }
  function now() { return new Date().toISOString(); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }

  /* ---------------- 待送佇列（事件與進度） ---------------- */
  var outbox = loadJSON(STUDY.OUTBOX_KEY, []);
  var flushing = false, flushTimer = null;
  function saveOutbox() { SafeStore.set(STUDY.OUTBOX_KEY, JSON.stringify(outbox)); }
  function logEvent(type, data) {
    if (!state || !state.token) return;
    if (STUDY.EVENTS_KEEP && STUDY.EVENTS_KEEP.indexOf(type) < 0) return;   // 只記重點事件（config.js 的 EVENTS_KEEP）
    outbox.push({ kind: 'event', token: state.token, ev: { event_id: uid(), type: type, client_at: now(), step: state.step, data: data || {} } });
    saveOutbox(); flush();
  }
  function saveProgress(patch) {
    if (!state || !state.token) return;
    outbox.push({ kind: 'progress', token: state.token, patch: patch });
    saveOutbox(); flush();
  }
  // 一次最多打包 50 筆（同一位受試者）送出，送成功才從佇列移除
  function takeBatch() {
    var tok = outbox[0].token, batch = [];
    for (var i = 0; i < outbox.length && batch.length < 50; i++) {
      if (outbox[i].token !== tok) break;
      batch.push(outbox[i]);
    }
    return batch;
  }
  function wire(b) { return b.map(function (it) { return it.kind === 'event' ? { kind: 'event', ev: it.ev } : { kind: 'progress', patch: it.patch }; }); }
  function flush() {
    if (flushing || !outbox.length) return;
    flushing = true;
    var batch = takeBatch();
    function done() {
      outbox = outbox.filter(function (x) { return batch.indexOf(x) < 0; });
      saveOutbox(); flushing = false; updatePanel(); flush();
    }
    API.sync(batch[0].token, wire(batch)).then(done).catch(function (e) {
      if (e && e.permanent) { done(); return; } // 受試者紀錄不存在（例如測試資料已刪除）：丟棄，避免無限重試
      flushing = false; clearTimeout(flushTimer); flushTimer = setTimeout(flush, 5000);
    });
  }
  // 等待佇列送完（最多 timeoutMs 毫秒；逾時也繼續，佇列仍保留在本機之後重送）
  function drainOutbox(timeoutMs) {
    var t0 = Date.now();
    return new Promise(function (resolve) {
      (function check() {
        if (!outbox.length || Date.now() - t0 > timeoutMs) return resolve(!outbox.length);
        flush(); setTimeout(check, 300);
      })();
    });
  }
  // 關閉或離開頁面時，盡量把剩下的資料送出
  window.addEventListener('pagehide', function () {
    if (!outbox.length || !API.beacon) return;
    var b = takeBatch(); API.beacon(b[0].token, wire(b));
  });

  /* ---------------- 前往下一步 ---------------- */
  function go(step) {
    state.step = step;
    persist();
    saveProgress({ last_step: step });
    render();
    window.scrollTo(0, 0);
  }

  /* ---------------- 上一頁攔截 ---------------- */
  try { history.replaceState({ pbx: 1 }, ''); history.pushState({ pbx: 2 }, ''); } catch (e) { /* 內嵌預覽框可能不允許 */ }
  window.addEventListener('popstate', function () {
    try { history.pushState({ pbx: 2 }, ''); } catch (e) {}
    if (state && ACTIVE_STEPS[state.step]) toast(T.noBack);
  });
  window.addEventListener('beforeunload', function (e) {
    if (TEST || !state || !ACTIVE_STEPS[state.step]) return;
    e.preventDefault(); e.returnValue = '';
  });

  function toast(msg) {
    var t = document.createElement('div'); t.className = 'toast'; t.textContent = msg;
    document.body.appendChild(t); setTimeout(function () { t.remove(); }, 2600);
  }

  function confirmModal(title, bodyHtml, okText, cancelText, cls) {
    return new Promise(function (resolve) {
      var wrap = document.createElement('div');
      wrap.innerHTML = V.modal(title, bodyHtml, okText, cancelText, cls);
      var el = wrap.firstChild; document.body.appendChild(el);
      var ok = el.querySelector('[data-m="ok"]');
      ok.focus();
      el.addEventListener('click', function (e) {
        var m = e.target.closest('[data-m]'); if (!m) return;
        el.remove(); resolve(m.getAttribute('data-m') === 'ok');
      });
    });
  }

  function on(act, fn) {
    var b = app.querySelector('[data-act="' + act + '"]');
    if (b) b.addEventListener('click', fn);
    return b;
  }

  /* 選項選取的外觀：舊版 Android Chrome / iOS Safari 不支援 CSS :has，改由這裡加上 .is-checked */
  function syncChecked(root) {
    (root || app).querySelectorAll('label').forEach(function (l) {
      var i = l.querySelector('input[type="radio"], input[type="checkbox"]'); if (i) l.classList.toggle('is-checked', i.checked);
    });
  }
  app.addEventListener('change', function (e) { if (e.target.type === 'radio' || e.target.type === 'checkbox') syncChecked(); });

  /* ---------------- 主繪製 ---------------- */
  function render() {
    if (typeof typeTimer !== 'undefined') clearTimeout(typeTimer);
    if (window.Confetti) Confetti.stop();
    if (window.GuideBalls) GuideBalls.stop();
    var step = state ? state.step : 'consent';
    var annotate = TEST && !!testCfg().annotate;
    // 非實驗頁才啟用按鈕動態回饋（見 style.css 末段）
    var STUDY_STEPS = { consent: 1, declined: 1, screening: 1, pref: 1, screened_out: 1, scenario: 1, questionnaire: 1, submitting: 1, complete: 1 };
    document.body.classList.toggle('study-step', !!STUDY_STEPS[step]);
    document.body.setAttribute('data-step', step);   // 2026-12-05：讓篩選題、問卷頁可用綠色主色
    if (step === 'consent') renderConsent();
    else if (step === 'declined') app.innerHTML = V.declined(T);
    else if (step === 'screening') renderScreening();
    else if (step === 'screened_out') app.innerHTML = V.screenedOut(T);
    else if (step === 'pref') renderPref();
    else if (step === 'scenario') renderScenario();
    else if (step === 'guide') renderGuide(annotate);
    else if (step === 'quiz') renderQuiz(annotate);
    else if (step === 'listintro') renderListIntro();
    else if (step === 'list') renderList(annotate);
    else if (step === 'questionnaire') renderQuestionnaire();
    else if (step === 'submitting') doSubmit();
    else if (step === 'complete') { renderComplete(); if (window.Confetti) Confetti.burst(); }
    syncChecked();
    app.querySelectorAll('[data-inert]').forEach(function (a) { a.addEventListener('click', function (e) { e.preventDefault(); }); });
    updatePanel();
  }

  function renderConsent() {
    app.innerHTML = V.consent(T);
    on('decline', function () {
      // 不同意者不建立受試者紀錄、不蒐集任何資料
      state = { step: 'declined', declined_at: now() }; persist(); render();
    });
    var agree = on('agree', function () {
      agree.disabled = true;
      var consentAt = now();
      var cfg = testCfg();
      API.start({ consent_at: consentAt, study_phase: TEST ? 'test' : STUDY.STUDY_PHASE })
        .then(function (r) {
          state = newState(r, consentAt);
          persist();
          logEvent('consent', {});
          go('screening');
        })
        .catch(function () { agree.disabled = false; toast('連線失敗，請稍後再試。'); });
    });
  }

  function newState(r, consentAt) {
    return { step: 'screening', participant_id: r.participant_id, token: r.token, group: '', consent_at: consentAt,
      screen: {}, quiz: {}, quiz_attempts: 0, guide_visits: [], answers: {}, q_page: 0, study_phase: TEST ? 'test' : STUDY.STUDY_PHASE };
  }

  /* ---------------- 篩選題 ---------------- */
  function renderScreening() {
    app.innerHTML = V.screening(T, state.screen);
    bindInputs(state.screen);
    var btn = on('next', function () {
      if (!validateItems(window.SCREENING, state.screen)) return;
      btn.disabled = true;
      var passed = window.SCREENING.every(function (it) { return state.screen[it.id] === it.pass; });
      var patch = { screen_age: state.screen.SCR_age, screen_shop: state.screen.SCR_shop };
      logEvent('screening_submit', Object.assign({ passed: passed }, patch));
      if (passed) { saveProgress(patch); go('pref'); }   // 2026-12-16：先回答既有購物偏好題
      else { saveProgress(Object.assign(patch, { status: 'screened_out' })); go('screened_out'); }
    });
  }

  // 既有購物偏好題（2026-12-16）：有效作答（1–3 項；勾「其他」需填寫）後「下一步」才可按
  function renderPref() {
    var it = window.PRE_PREF;
    state.pref = state.pref || {};
    multiInit(it, state.pref);
    app.innerHTML = V.pref(T, state.pref);
    bindInputs(state.pref);
    var btn = app.querySelector('[data-act="next"]');
    function valid() { return validateItems([it], state.pref, true); }
    function upd() { btn.disabled = !valid(); }
    app.addEventListener('change', upd); app.addEventListener('input', upd); upd();
    btn.addEventListener('click', function () {
      if (!valid()) return;
      btn.disabled = true;
      var patch = {};
      it.options.forEach(function (o) { patch[it.id + '_' + o[0]] = Number(state.pref[it.id + '_' + o[0]]) === 1 ? 1 : 0; });
      patch[it.otherTextKey] = patch[it.id + '_' + it.otherOpt] ? String(state.pref[it.otherTextKey] || '').trim() : '';
      patch[it.orderKey] = state.pref[it.orderKey];
      saveProgress(patch);
      go('scenario');
    });
  }

  /* 共用：輸入綁定與驗證（篩選題與問卷共用） */
  /* ---------------- 複選題（2026-12-15）----------------
   * 第一次顯示時產生選項順序並存起來（之後重新整理、返回、重新渲染都沿用）；
   * 資料依固定識別碼存成 <id>_<code> = 0/1，順序存在 <id>_order。 */
  function multiItems() {
    var out = window.PRE_PREF ? [window.PRE_PREF] : [];   // 2026-12-16：購物情境前的「既有購物偏好」題
    QUESTIONNAIRE.pages.forEach(function (pg) { pg.items.forEach(function (it) { if (it.type === 'multi') out.push(it); }); }); return out;
  }
  // 欄位名稱：預設 <id>_order／<id>_other_text；題目可用 orderKey／otherTextKey 指定（例如 Pre_Other_Text）
  function oKey(it) { return it.orderKey || it.id + '_order'; }
  function tKey(it) { return it.otherTextKey || it.id + '_other_text'; }
  function multiInit(it, store) {
    if (store[oKey(it)]) return;
    var fixed = it.fixedLast || [], move = it.options.map(function (o) { return o[0]; }).filter(function (c) { return fixed.indexOf(c) < 0; });
    if (it.shuffle) for (var i = move.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = move[i]; move[i] = move[j]; move[j] = t; }
    store[oKey(it)] = move.concat(fixed).join('|');
    it.options.forEach(function (o) { if (store[it.id + '_' + o[0]] == null) store[it.id + '_' + o[0]] = 0; });
    if (it.otherOpt && store[tKey(it)] == null) store[tKey(it)] = '';
    persist();
  }
  function multiCount(it, store) { return it.options.filter(function (o) { return Number(store[it.id + '_' + o[0]]) === 1; }).length; }
  function bindMulti(store) {
    app.querySelectorAll('input[data-multi]').forEach(function (cb) {
      cb.addEventListener('change', function () {
        var it = multiItems().filter(function (x) { return x.id === cb.getAttribute('data-multi'); })[0];
        if (cb.checked && it.max && multiCount(it, store) >= it.max) { cb.checked = false; return; }   // 已選滿：不能再勾
        store[it.id + '_' + cb.value] = cb.checked ? 1 : 0; persist();
        var box = cb.closest('.qitem'), n = multiCount(it, store);
        box.querySelectorAll('input[data-multi]').forEach(function (x) {   // 選滿三項：其餘選項停用（已勾的仍可取消）
          var off = !!it.max && n >= it.max && !x.checked; x.disabled = off; x.closest('label').classList.toggle('is-off', off);
        });
        var other = box.querySelector('.mother');
        if (other && cb.value === it.otherOpt) { other.hidden = !cb.checked; if (cb.checked) other.focus(); }
        box.classList.remove('missing');
      });
    });
  }

  function bindInputs(store) {
    bindMulti(store);
    app.querySelectorAll('.qitem input:not([data-multi])').forEach(function (inp) {
      inp.addEventListener(inp.type === 'radio' ? 'change' : 'input', function () {
        store[inp.name] = inp.value; persist();
        var box = inp.closest('.qitem'); if (box) box.classList.remove('missing');
      });
    });
  }
  function validateItems(items, store, silent) {   // silent：只檢查、不標紅不捲動（購物偏好題即時判斷按鈕用）
    var bad = [];
    items.forEach(function (it) {
      var v = store[it.id], ok = true;
      if (it.type === 'multi') {   // 至少 min 項、至多 max 項；勾「其他」須填寫原因
        var n = multiCount(it, store);
        ok = (!it.required || n >= (it.min || 1)) && (!it.max || n <= it.max) &&
          (!it.otherOpt || Number(store[it.id + '_' + it.otherOpt]) !== 1 || String(store[tKey(it)] || '').trim() !== '');
      } else if (v == null || String(v).trim() === '') ok = !it.required;
      else if (it.type === 'number') {
        var n = Number(v);
        ok = /^-?\d+$/.test(String(v).trim()) && (it.min == null || n >= it.min) && (it.max == null || n <= it.max);
      }
      var box = app.querySelector('[data-item="' + it.id + '"]');
      if (!silent) box.classList.toggle('missing', !ok);
      if (!ok) bad.push(box);
    });
    if (silent) return !bad.length;
    var err = document.getElementById('qErr');
    if (bad.length) { err.textContent = T.qIncomplete; err.hidden = false; bad[0].scrollIntoView({ behavior: 'smooth', block: 'center' }); }
    return !bad.length;
  }

  /* ---------------- 購物情境：打字機動畫 + 打字音效 ----------------
   * 文字全部打完後，按鈕才慢慢出現；按鈕出現前無法點擊。
   * 四組條件完全相同（分組在小測驗之後）。 */
  var TYPE_MS = 55, PAUSE_MS = { '，': 180, '、': 140, '。': 420, '；': 260 };
  var audioCtx = null;
  function tick() {
    if (state.sound === false) return;
    try {
      audioCtx = audioCtx || new (window.AudioContext || window.webkitAudioContext)();
      if (audioCtx.state === 'suspended') audioCtx.resume();
      var t = audioCtx.currentTime, len = 0.03;
      var buf = audioCtx.createBuffer(1, Math.floor(audioCtx.sampleRate * len), audioCtx.sampleRate), d = buf.getChannelData(0);
      for (var i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / d.length, 6);
      var src = audioCtx.createBufferSource(); src.buffer = buf;
      var bp = audioCtx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 1800 + Math.random() * 900; bp.Q.value = 1.2;
      var g = audioCtx.createGain(); g.gain.setValueAtTime(0.18, t);
      src.connect(bp); bp.connect(g); g.connect(audioCtx.destination); src.start(t);
    } catch (e) { /* 不支援音效的瀏覽器：靜音繼續 */ }
  }
  var typeTimer = null;
  function renderScenario() {
    clearTimeout(typeTimer);
    app.innerHTML = V.scenario(T);
    logEvent('scenario_view', {});
    var shownAt = Date.now();
    var paras = JSON.parse(app.querySelector('.scn-body').getAttribute('data-paras'));
    var body = app.querySelector('.scn-typed');  // 打字層；下方隱形全文先撐好版面，避免邊打邊跳動
    var btn = app.querySelector('[data-act="next"]');
    var soundBtn = app.querySelector('[data-act="sound"]');
    function paintSound() { soundBtn.textContent = state.sound === false ? T.scenarioSoundOff : T.scenarioSoundOn; }
    paintSound();
    soundBtn.addEventListener('click', function () { state.sound = state.sound === false; persist(); paintSound(); logEvent('scenario_sound', { on: state.sound }); });

    var caret = document.createElement('span'); caret.className = 'scn-caret';
    var pi = 0, ci = 0, p = null;
    function done() {
      caret.classList.add('done');
      logEvent('scenario_typed', { ms: Date.now() - shownAt });
      typeTimer = setTimeout(function () {
        btn.parentNode.classList.add('show');
        btn.tabIndex = 0;
        btn.addEventListener('click', function () {
          logEvent('scenario_leave', { dwell_ms: Date.now() - shownAt });
          saveProgress({ scenario_dwell_sec: +((Date.now() - shownAt) / 1000).toFixed(2) });
          go('guide');
        });
      }, 500);
    }
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (reduce) {   // 使用者設定「減少動態效果」：直接顯示全文
      paras.forEach(function (t) { var el = document.createElement('p'); el.innerHTML = app.querySelector('.scn-ghost').children[paras.indexOf(t)].innerHTML; var c = el.querySelector('.scn-caret'); if (c) c.remove(); body.appendChild(el); });
      body.lastChild.appendChild(caret); return done();
    }
    var masks = paras.map(V.boldMask), cur = null, curBold = null;
    function step() {
      if (!p) { p = document.createElement('p'); body.appendChild(p); p.appendChild(caret); cur = null; }
      var text = paras[pi], ch = text.charAt(ci), b = masks[pi][ci];
      if (!cur || curBold !== b) {   // 粗體詞（2026-12-11）：遇到粗體／一般字切換時開新的節點
        var holder = b ? document.createElement('b') : null, tn = document.createTextNode('');
        if (holder) { holder.appendChild(tn); p.insertBefore(holder, caret); } else p.insertBefore(tn, caret);
        cur = tn; curBold = b;
      }
      cur.nodeValue += ch; ci++;
      if (ch.trim()) tick();
      var wait = PAUSE_MS[ch] || TYPE_MS;
      if (ci >= text.length) { pi++; ci = 0; p = null; if (pi >= paras.length) { body.lastChild.appendChild(caret); return done(); } wait += 250; }
      typeTimer = setTimeout(step, wait);
    }
    typeTimer = setTimeout(step, 600);
  }

  /* 選購指南（2026-11-26 改版）：三顆球落下（js/guideballs.js），點球彈出說明卡。
   * 事件紀錄：guide_open（打開哪一張）、guide_close（該卡停留毫秒數）。 */
  var guideKey = null;
  if (window.Sfx) Sfx.setEnabled(function () { return !state || state.sound !== false; });
  function renderGuide(annotate) {
    app.innerHTML = V.guide(annotate);
    var reload = !!state.guide_enter_at;
    if (!state.guide_enter_at) { state.guide_enter_at = Date.now(); persist(); }
    logEvent('guide_view', { visit: state.guide_visits.length + 1, reload: reload });

    var stage = app.querySelector('.gstage'), layer = stage.querySelector('.gpop-layer');
    var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (window.GuideBalls) GuideBalls.start(stage, { sound: state.sound !== false, reduce: reduce });
    var openIdx = -1, openAt = 0, openBall = null;
    // 三顆球都點開過，才出現「我已經準備好了！」按鈕（每次進入指南重新計算；重新整理則延續本次進度）
    // 從小測驗按「返回選購指南」回來：三顆球已看過，按鈕直接出現
    if (state.guide_back) { state.guide_back = false; persist(); }
    else if (!reload || !state.guide_seen) { state.guide_seen = []; persist(); }
    var ctaWrap = app.querySelector('.g-cta'), ctaBtn = ctaWrap.querySelector('[data-act="next"]');
    function showCta() { ctaWrap.classList.add('show'); ctaBtn.tabIndex = 0; ctaBtn.removeAttribute('aria-hidden'); }
    function markSeen(i) {
      if (state.guide_seen.indexOf(i) < 0) { state.guide_seen.push(i); persist(); }
      if (state.guide_seen.length >= STIMULI.GUIDE.cards.length && !ctaWrap.classList.contains('show')) {
        showCta(); logEvent('guide_ready', { ms: Date.now() - state.guide_enter_at });
      }
    }
    if (state.guide_seen.length >= STIMULI.GUIDE.cards.length) showCta();

    // 2026-12-05：點擊示意手勢——漂浮、若隱若現，停在下一顆還沒點開的球上；三顆都點開後消失
    var hand = document.createElement('div');
    hand.className = 'ghand'; hand.setAttribute('aria-hidden', 'true');
    hand.innerHTML = '<span class="ghand-ring"></span><img src="assets/guide/hand.svg" alt="" draggable="false">';
    stage.insertBefore(hand, layer);
    function placeHand() {
      if (!document.body.contains(hand)) { window.removeEventListener('resize', onHandResize); return; }
      var next = -1;
      for (var k = 0; k < STIMULI.GUIDE.cards.length; k++) if (state.guide_seen.indexOf(k) < 0) { next = k; break; }
      if (next < 0 || openIdx >= 0 || !handReady) { hand.classList.remove('show'); return; }
      var ball = stage.querySelector('[data-gi="' + next + '"]'), sr = stage.getBoundingClientRect(), br = ball.getBoundingClientRect();
      var r = br.width / 2;
      hand.style.left = (br.left - sr.left + r + r * 0.34 - 26) + 'px';   // 指尖（圖內約 26,5）落在球心右下方，不遮住球上的圖示
      hand.style.top = (br.top - sr.top + r + r * 0.3 - 5) + 'px';
      hand.classList.add('show');
    }
    function onHandResize() { setTimeout(placeHand, 60); }
    window.addEventListener('resize', onHandResize);
    // 2026-12-05 研究者指定：所有球靜止後 0.5 秒才出現
    var handReady = false;
    function startHand() { setTimeout(function () { handReady = true; placeHand(); }, 500); }
    if (stage.classList.contains('is-settled')) startHand();
    else if (window.MutationObserver) {
      var settleObs = new MutationObserver(function () {
        if (stage.classList.contains('is-settled')) { settleObs.disconnect(); startHand(); }
      });
      settleObs.observe(stage, { attributes: true, attributeFilter: ['class'] });
    } else startHand();
    function openCard(i, ball) {
      if (openIdx >= 0) closeCard();
      if (window.GuideBalls) GuideBalls.wake();
      var pop = layer.querySelector('[data-gp="' + i + '"]');
      layer.hidden = false; pop.hidden = false;
      // 彈出卡從被點的那顆球的位置長出來
      var sr = stage.getBoundingClientRect(), br = ball.getBoundingClientRect(), pr = pop.getBoundingClientRect();
      pop.style.transformOrigin = (br.left + br.width / 2 - pr.left) + 'px ' + (br.top + br.height / 2 - pr.top) + 'px';
      pop.classList.remove('in'); void pop.offsetWidth; pop.classList.add('in');
      openIdx = i; openAt = Date.now(); openBall = ball;
      hand.classList.remove('show');
      pop.focus();
      logEvent('guide_open', { idx: i + 1, topic: STIMULI.GUIDE.cards[i].title });
      markSeen(i);
    }
    function closeCard() {
      if (openIdx < 0) return;
      layer.querySelector('[data-gp="' + openIdx + '"]').hidden = true; layer.hidden = true;
      logEvent('guide_close', { idx: openIdx + 1, ms: Date.now() - openAt });
      openIdx = -1;
      setTimeout(placeHand, 250);
      if (openBall) { try { openBall.focus({ preventScroll: true }); } catch (e) { openBall.focus(); } }
    }
    [].forEach.call(stage.querySelectorAll('.gball'), function (b) {
      b.addEventListener('click', function () { if (window.Sfx) Sfx.tap(); openCard(+b.getAttribute('data-gi'), b); });
    });
    layer.addEventListener('click', function (e) {
      if (e.target === layer || e.target.closest('[data-gclose]')) closeCard();   // 點卡片外或 × 關閉
    });
    if (guideKey) document.removeEventListener('keydown', guideKey);
    guideKey = function (e) { if ((e.key === 'Escape' || e.key === 'Esc') && openIdx >= 0) closeCard(); };
    document.addEventListener('keydown', guideKey);

    on('next', function () {
      if (!ctaWrap.classList.contains('show')) return;
      closeCard();
      var dwell = Date.now() - state.guide_enter_at;
      state.guide_visits.push(dwell);
      state.guide_enter_at = null;
      persist();
      var total = state.guide_visits.reduce(function (x, y) { return x + y; }, 0);
      logEvent('guide_leave', { visit: state.guide_visits.length, dwell_ms: dwell });
      saveProgress({ guide_visits: state.guide_visits.length, guide_dwell_sec: +(total / 1000).toFixed(2),
        guide_dwell_first_sec: +(state.guide_visits[0] / 1000).toFixed(2) });
      go('quiz');
    });
  }

  // 「購物情境」按鈕：點擊顯示／隱藏情境對話框；點旁邊或按 Esc 關閉（2026-12-11）
  function bindScnBubble(btn, bub, evName, evData) {
    if (!btn || !bub) return;
    var opens = 0;
    function setBub(open) {
      bub.hidden = !open; btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {   // 對話框的小三角指向「購物情境」
        var bb = bub.getBoundingClientRect(), sr = btn.getBoundingClientRect();
        bub.style.setProperty('--ax', Math.max(18, Math.min(bb.width - 30, sr.left + sr.width / 2 - bb.left - 10)) + 'px');
      }
    }
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      var open = bub.hidden; setBub(open);
      if (open) { opens += 1; logEvent(evName, Object.assign({ n: opens }, evData)); }
    });
    function outside(e) {
      if (!document.body.contains(btn)) { document.removeEventListener('click', outside); document.removeEventListener('keydown', key); return; }
      if (!bub.hidden && !bub.contains(e.target) && e.target !== btn) setBub(false);
    }
    function key(e) { if (e.key === 'Escape' && !bub.hidden) setBub(false); }
    document.addEventListener('click', outside); document.addEventListener('keydown', key);
  }

  // 2026-12-06：小測驗通過後、進入商品列表前的說明頁（分組已完成，四組文字相同）
  function renderListIntro() {
    app.innerHTML = V.listIntro();
    var t0 = Date.now();
    logEvent('listintro_view', {});
    bindScnBubble(app.querySelector('[data-act="scn"]'), app.querySelector('#lbub'), 'listintro_scenario_open', {});
    // 分派在背景進行（說明頁四組相同）；按「開始瀏覽」時若尚未完成才等待
    var nb = app.querySelector('[data-act="next"]'), label = nb ? nb.innerHTML : '';
    if (!state.group) ensureAssigned().catch(function () {});
    on('next', function () {
      logEvent('listintro_leave', { ms: Date.now() - t0 });
      if (state.group) return go('list');
      nb.disabled = true; nb.textContent = '載入中……';
      ensureAssigned().then(function () { go('list'); }, function () {
        nb.disabled = false; nb.innerHTML = label; toast('連線失敗，請再按一次。');
      });
    });
  }

  function renderQuiz(annotate) {
    // 已通過但尚未完成分派（例如剛好重新整理或網路中斷）：直接續做分派，不重算作答次數
    if (state.quiz_passed) return go('listintro');   // 分派在說明頁背景續做
    app.innerHTML = V.quiz(annotate, state.quiz);
    logEvent('quiz_view', {});
    app.addEventListener('change', onQuizChange);
    // 2026-11-30：返回選購指南（不算作答次數；已選的答案保留；指南造訪次數會 +1）
    on('back', function () {
      app.removeEventListener('change', onQuizChange);
      state.step = 'guide'; state.guide_back = true; persist();
      logEvent('quiz_back', { answered: Object.keys(state.quiz || {}).length });
      go('guide');
    });
    on('next', function () {
      var qs = STIMULI.QUIZ.questions, missing = [];
      qs.forEach(function (q) {
        var fs = app.querySelector('[data-q="' + q.name + '"]');
        fs.classList.toggle('missing', !state.quiz[q.name]);
        if (!state.quiz[q.name]) missing.push(fs);
      });
      var err = document.getElementById('quizErr');
      if (STUDY.QUIZ_REQUIRED && missing.length) {
        err.textContent = T.quizIncomplete; err.hidden = false;
        missing[0].scrollIntoView({ behavior: 'smooth', block: 'center' });
        return;
      }
      app.removeEventListener('change', onQuizChange);
      var wrong = qs.filter(function (q) { return state.quiz[q.name] !== q.correct; });
      state.quiz_attempts += 1; persist();
      var attempt = { attempt: state.quiz_attempts, q1: state.quiz.q1 || '', q2: state.quiz.q2 || '', q3: state.quiz.q3 || '', correct: qs.length - wrong.length };
      logEvent('quiz_attempt', attempt);
      var nextBtn = app.querySelector('[data-act="next"]'); nextBtn.disabled = true;
      if (!wrong.length) {
        var patch = { quiz_attempts: state.quiz_attempts, quiz_pass_at: now(), quiz_correct: attempt.correct, quiz_q1: attempt.q1, quiz_q2: attempt.q2, quiz_q3: attempt.q3 };
        saveProgress(patch);
        state.quiz_passed = true; persist();
        if (window.Sfx) Sfx.right();
        // 2026-12-12：通過當下就開始分派（正式後端每次要 2–5 秒），受試者看對話框的時間剛好蓋過等待
        ensureAssigned().catch(function () {});
        confirmModal(T.quizPassTitle, V.esc(T.quizPassBody), T.quizPassOk, '').then(function () { go('listintro'); });
      } else {
        var body = V.esc(T.quizFailBody);
        if (STUDY.QUIZ_SHOW_WHICH_WRONG) body += '<br>' + V.esc(T.quizFailWhich) + wrong.map(function (q) { return V.esc(q.label); }).join('、');
        // 先存好「回到選購指南、清空作答」，避免在對話框出現時重新整理而重複計算
        state.quiz = {}; state.step = 'guide'; state.guide_back = false; persist();
        if (window.Sfx) Sfx.wrong();
        confirmModal(T.quizFailTitle, body, T.quizFailOk, '').then(function () { go('guide'); });
      }
    });
  }

  // 分派組別（通過小測驗後）。已分派者不會重新分組。
  // 組別條件（2026-12-15，3×2）：一律由組別編號對照 STUDY.GROUPS，舊受試者（尚無新欄位）也能正確顯示
  function groupCond() { return STUDY.GROUPS[state.group] || { explanation_cond: state.explanation ? 'general' : 'none', match_cond: state.match ? 'match' : 'mismatch' }; }
  function explainText() { var c = groupCond().explanation_cond; return c === 'none' ? '' : (STIMULI.EXPLANATIONS[c] || ''); }
  // 完成頁＋前測留言板（2026-12-15）：留言存在 Participants 的 pilot_comment 欄位（經由既有的進度佇列送出）
  function renderComplete() {
    var show = STUDY.PILOT_COMMENT && (state.study_phase === 'pilot' || state.study_phase === 'test');
    app.innerHTML = V.complete(T, show ? { text: state.pilot_comment || '', sent: !!state.pilot_comment_sent } : null);
    if (!show) return;
    var ta = app.querySelector('#cbText'), btn = app.querySelector('#cbSend'), msg = app.querySelector('#cbMsg');
    function grow() { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 'px'; }
    grow(); setTimeout(grow, 60); if (document.fonts && document.fonts.ready) document.fonts.ready.then(grow);   // 字型載入後再量一次高度
    ta.addEventListener('input', function () { state.pilot_comment = ta.value; state.pilot_comment_sent = false; persist(); grow(); msg.textContent = ''; });
    btn.addEventListener('click', function () {
      var t = ta.value.trim();
      if (!t) { msg.textContent = '請先輸入留言內容。'; ta.focus(); return; }
      saveProgress({ pilot_comment: t, pilot_comment_at: now() });
      logEvent('pilot_comment', { length: t.length });
      state.pilot_comment = t; state.pilot_comment_sent = true; persist();
      msg.textContent = '已收到您的留言，謝謝！';
    });
  }

  var assignP = null;   // 同一時間只送一次分派請求
  function ensureAssigned() {
    if (state.group) return Promise.resolve();
    if (assignP) return assignP;
    var cfg = testCfg();
    assignP = API.assign(state.token, { forceGroup: TEST ? (cfg.forceGroup || params.get('group') || '') : '' }).then(function (r) {
      assignP = null;
      var gd = STUDY.GROUPS[r.group] || {};
      state.group = r.group; state.explanation = r.explanation; state.match = r.match; state.assigned_at = r.assigned_at;
      state.explanation_cond = r.explanation_cond || gd.explanation_cond || ''; state.match_cond = r.match_cond || gd.match_cond || '';
      persist();
      logEvent('assigned', { group: r.group });
    }, function (e) { assignP = null; throw e; });
    return assignP;
  }
  function onQuizChange(e) {
    if (e.target.type !== 'radio' || !e.target.closest('[data-q]') || state.step !== 'quiz') return;
    state.quiz[e.target.name] = e.target.value; persist();
    var fs = e.target.closest('fieldset'); if (fs) fs.classList.remove('missing');
  }

  function renderList(annotate) {
    if (!state.group) { app.innerHTML = V.submitting(T, false).replace(T.qSubmitting, '載入中……'); return ensureAssigned().then(render); }
    var products = STIMULI.buildProducts(state.match === 1);
    var cond = groupCond();
    var label = { none: '無推薦解釋', general: '一般推薦解釋', sustainability: '永續推薦解釋' }[cond.explanation_cond] + ' × ' + (state.match ? '推薦匹配' : '推薦不匹配');
    app.innerHTML = V.list(products, explainText(), annotate, label);
    // 圖片尚未提供時顯示佔位框（四組相同）
    app.querySelectorAll('img.pc-img').forEach(function (img) {
      img.addEventListener('error', function () {
        var d = document.createElement('div'); d.className = 'pc-img-missing'; d.textContent = '商品圖片待補（位置 ' + img.getAttribute('data-pos') + '）';
        img.replaceWith(d);
      });
    });
    var reload = !!state.list_first_shown_at;
    if (!state.list_first_shown_at) { state.list_first_shown_at = Date.now(); persist(); }
    // 記錄受試者看到的版面（手機版／電腦版）與畫面大小，供分析時當控制變數
    var mq = window.matchMedia ? matchMedia('(max-width: 640px)') : null;
    function layoutNow() { return mq && mq.matches ? 'mobile' : 'desktop'; }
    var layoutInfo = { list_layout: layoutNow(), viewport_w: window.innerWidth, viewport_h: window.innerHeight,
      touch: window.matchMedia && matchMedia('(pointer: coarse)').matches ? 1 : 0 };
    if (!state.list_layout) { state.list_layout = layoutInfo.list_layout; persist(); saveProgress(Object.assign({ list_layout_changed: 0 }, layoutInfo)); }
    logEvent('list_view', Object.assign({ reload: reload }, layoutInfo));
    if (mq && mq.addEventListener) {
      var onLayout = function () {
        if (state.step !== 'list') { mq.removeEventListener('change', onLayout); return; }
        logEvent('layout_change', { to: layoutNow(), viewport_w: window.innerWidth, viewport_h: window.innerHeight });
        if (!state.list_layout_changed) { state.list_layout_changed = 1; persist(); saveProgress({ list_layout_changed: 1 }); }
      };
      mq.addEventListener('change', onLayout);
    }

    var busy = false;
    app.querySelectorAll('[data-act="pick"]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        if (busy) return; busy = true;
        var p = products.filter(function (x) { return x.id === btn.getAttribute('data-pid'); })[0];
        var t = Date.now();
        if (!state.first_click_ms) { state.first_click_ms = t - state.list_first_shown_at; persist(); }
        logEvent('add_to_cart', { product: p.id, position: p.position });
        btn.classList.add('picked');   // 按下後變紅底白字（六款商品相同）
        confirmModal(T.cartTitle, '<span class="cart-item"><img src="' + V.esc(p.img) + '" alt=""><span>' + V.esc(T.cartBody) + '<br><b>' + V.tidy(p.title) + '</b><br>' + V.esc(p.price) + '</span></span>', T.cartOk, T.cartCancel, 'm-float')
          .then(function (ok) {
            busy = false;
            if (!ok) { btn.classList.remove('picked'); logEvent('cart_continue_shopping', { product: p.id, position: p.position }); return; }
            var decisionMs = Date.now() - state.list_first_shown_at;
            state.selected_product = p.id; state.selected_position = p.position;
            state.adopted = p.position === STUDY.REC_POSITION ? 1 : 0;
            state.decision_time_ms = decisionMs;
            persist();
            var patch = { layout_at_order: layoutNow(), selected_product: p.id, selected_position: p.position, adopted: state.adopted,
              decision_time: +(decisionMs / 1000).toFixed(3), first_click_time: +(state.first_click_ms / 1000).toFixed(3) };
            logEvent('order_confirm', patch);
            saveProgress(patch);
            state.q_page = 0;
            logEvent('questionnaire_start', {});
            go('questionnaire');
          });
      });
    });
  }

  /* ---------------- 問卷 ---------------- */
  function renderQuestionnaire() {
    var pages = Q.pages, idx = Math.min(state.q_page || 0, pages.length - 1), page = pages[idx];
    var recHtml = '';
    if (page.showRecCard && state.group) {   // 依組別呈現：匹配／不匹配規格 × 有／無推薦解釋
      var rec = STIMULI.buildProducts(state.match === 1).filter(function (x) { return x.position === STUDY.REC_POSITION; })[0];
      recHtml = V.recPreview(rec, explainText());
    }
    page.items.forEach(function (it) { if (it.type === 'multi') multiInit(it, state.answers); });
    app.innerHTML = V.questionnaire(T, page, idx, pages.length, state.answers, STUDY.QUESTIONNAIRE_ALLOW_BACK, recHtml);
    if (recHtml) logEvent('q_rec_card_view', { page: page.id, group: state.group });
    bindInputs(state.answers);
    Array.prototype.forEach.call(app.querySelectorAll('.lscn[data-qscn]'), function (b) {
      bindScnBubble(b, app.querySelector('#qb_' + b.getAttribute('data-qscn')), 'q_scenario_open', { item: b.getAttribute('data-qscn') });
    });
    function validate() { return validateItems(page.items, state.answers); }
    on('prev', function () { state.q_page = idx - 1; persist(); render(); window.scrollTo(0, 0); });
    on('next', function () {
      if (!validate()) return;
      logEvent('questionnaire_page', { page: page.id });
      state.q_page = idx + 1; persist(); render(); window.scrollTo(0, 0);
    });
    var sb = on('submit', function () {
      if (!validate()) return;
      sb.disabled = true;
      confirmModal(T.qSubmitConfirmTitle, V.esc(T.qSubmitConfirmBody), T.qSubmitConfirmOk, T.qSubmitConfirmCancel).then(function (ok) {
        if (!ok) { sb.disabled = false; return; }
        state.submit_id = state.submit_id || uid();
        go('submitting');
      });
    });
  }

  var submitInFlight = false;
  function doSubmit(failedMsg) {
    if (failedMsg !== undefined) { app.innerHTML = V.submitting(T, true, failedMsg); on('retry', function () { doSubmit(); }); return; }
    app.innerHTML = V.submitting(T, false);
    if (submitInFlight) return;
    submitInFlight = true;
    // 只送正式題項的答案（依問卷設定的題目 id）
    var answers = {};
    Q.pages.forEach(function (pg) { pg.items.forEach(function (it) {
      if (it.type === 'multi') {   // 依固定識別碼送出：各選項 0/1、其他原因文字、實際顯示順序
        it.options.forEach(function (o) { answers[it.id + '_' + o[0]] = Number(state.answers[it.id + '_' + o[0]]) === 1 ? 1 : 0; });
        if (it.otherOpt) answers[it.id + '_other_text'] = Number(state.answers[it.id + '_' + it.otherOpt]) === 1 ? String(state.answers[it.id + '_other_text'] || '').trim() : '';
        answers[it.id + '_order'] = state.answers[it.id + '_order'] || '';
      } else answers[it.id] = state.answers[it.id] == null ? '' : state.answers[it.id];
    }); });
    // 先把排隊中的事件與進度送完，再送出問卷
    drainOutbox(30000)
      .then(function () { return API.submit(state.token, { submit_id: state.submit_id, answers: answers, participant: { questionnaire_version: STUDY.QUESTIONNAIRE_VERSION } }); })
      .then(function (r) {
        submitInFlight = false;
        if (!r || !r.ok) throw new Error('伺服器未確認儲存');
        state.completed_at = r.submitted_at;
        logEvent('questionnaire_submit_success', {});
        go('complete');
      })
      .catch(function (e) {
        submitInFlight = false;
        logEvent('questionnaire_submit_fail', { message: String(e && e.message || e) });
        doSubmit(TEST ? String(e && e.message || e) : '');
      });
  }

  /* ---------------- 研究者測試面板（?test=1） ---------------- */
  var panel = null;
  // 跳頁選項（2026-12-15 擴充）：[顯示名稱, 步驟, 問卷頁碼]
  var JUMPS = [['1 同意書', 'consent'], ['2 基本條件確認（篩選題）', 'screening'], ['　篩選未通過頁', 'screened_out'], ['　不同意參與頁', 'declined'],
    ['2b 購物習慣（既有購物偏好）', 'pref'],
    ['3 購物情境', 'scenario'], ['4 選購指南', 'guide'], ['5 小測驗', 'quiz'], ['6 列表說明頁', 'listintro'], ['7 商品列表', 'list']]
    .concat(QUESTIONNAIRE.pages.map(function (pg, i) { return ['8 問卷' + pg.title + '（' + pg.construct.replace(/（(.+)）/, '：$1') + '）', 'questionnaire', i]; }))
    .concat([['9 完成頁（含留言板）', 'complete']]);
  function ensureTestParticipant() {
    return (state && state.token) ? Promise.resolve() : API.start({ consent_at: now(), study_phase: 'test' }).then(function (r) { state = newState(r, now()); persist(); });
  }
  function buildPanel() {
    if (!TEST) return;
    panel = document.createElement('details');
    panel.className = 'tp'; panel.open = window.innerWidth > 640; // 手機上預設收合，避免遮住按鈕
    panel.innerHTML = '<summary>研究者測試模式</summary><div class="tp-b">' +
      '<div id="tpInfo"></div>' +
      // 2026-12-15：組別可立即切換（已分組時會換成一位新的測試受試者，資料才會和畫面一致）
      '<div class="r">組別 <select id="tpGroup"><option value="">隨機</option>' + Object.keys(STUDY.GROUPS).map(function (k) {
        var c = STUDY.GROUPS[k]; return '<option value="' + k + '">' + k + ' ' + ({ none: '無解釋', general: '一般解釋', sustainability: '永續解釋' })[c.explanation_cond] + '×' + (c.match ? '匹配' : '不匹配') + '</option>'; }).join('') + '</select></div>' +
      '<div class="r tp-hint" id="tpGroupHint"></div>' +
      '<label class="r"><input type="checkbox" id="tpAnno"> 顯示論文標註</label>' +
      '<label class="r"><input type="checkbox" id="tpFail"> 模擬問卷送出失敗</label>' +
      '<div class="r"><button id="tpReset">重置受試者（重新開始）</button></div>' +
      '<div class="r">跳至 <select id="tpJump"><option value="">—</option>' + JUMPS.map(function (j, i) { return '<option value="' + i + '" data-to="' + j[1] + '">' + j[0] + '</option>'; }).join('') + '</select></div>' +
      (API.name === 'mock'
        ? '<div class="r"><button id="tpCsv">下載模擬 CSV</button><button id="tpJson">下載完整 JSON</button></div>' +
          '<div class="r"><button id="tpWipe">清除模擬資料庫</button></div>'
        : '<div class="r">資料寫入 Google 試算表（study_phase = test）</div>') +
      '<div class="r"><button id="tpOff">關閉測試模式</button></div>' +
      '</div>';
    document.body.appendChild(panel);
    var cfg = testCfg();
    var g = panel.querySelector('#tpGroup');
    g.onchange = function () {
      var to = g.value; setTestCfg({ forceGroup: to });
      if (!state || !state.group || !to || to === state.group) { updatePanel(); return; }
      // 已分組：換成一位新的測試受試者並指定組別，停在原本的頁面（避免試算表的組別和畫面不一致）
      var keepStep = state.step, keepPage = state.q_page || 0;
      g.disabled = true; toast('切換到 ' + to + '……');
      API.start({ consent_at: now(), study_phase: 'test' }).then(function (r) {
        state = newState(r, now()); persist(); outbox = outbox.filter(function (x) { return x.token === state.token; }); saveOutbox();
        return ensureAssigned();
      }).then(function () {
        g.disabled = false; state.q_page = keepPage; toast('已切換到 ' + to + '（新的測試受試者 ' + state.participant_id + '）');
        go(keepStep === 'consent' || keepStep === 'screening' ? 'list' : keepStep);
      }, function () { g.disabled = false; toast('切換失敗，請再試一次。'); });
    };
    var a = panel.querySelector('#tpAnno'); a.checked = !!cfg.annotate;
    a.onchange = function () { setTestCfg({ annotate: a.checked }); render(); };
    var f = panel.querySelector('#tpFail'); f.checked = !!cfg.failSubmit;
    f.onchange = function () { setTestCfg({ failSubmit: f.checked }); };
    panel.querySelector('#tpOff').onclick = function () { SafeStore.remove('pbx_test_on'); location.href = location.href.split('#')[0].replace(/[?&]test=1/, ''); };
    panel.querySelector('#tpReset').onclick = function () {
      SafeStore.remove(STUDY.STORAGE_KEY); SafeStore.remove(STUDY.OUTBOX_KEY);
      state = null; outbox = []; render(); window.scrollTo(0, 0);
    };
    panel.querySelector('#tpJump').onchange = function (e) {
      var j = JUMPS[e.target.value]; e.target.value = ''; if (!j) return;
      var to = j[1];
      if (to === 'consent') { SafeStore.remove(STUDY.STORAGE_KEY); SafeStore.remove(STUDY.OUTBOX_KEY); state = null; outbox = []; render(); window.scrollTo(0, 0); return; }
      var needGroup = { listintro: 1, list: 1, questionnaire: 1, complete: 1 }[to];
      ensureTestParticipant().then(function () { return needGroup ? ensureAssigned() : null; }).then(function () {
        if (to === 'questionnaire') state.q_page = j[2] || 0;
        go(to);
      });
    };
    function dl(name, text, type) {
      var b = new Blob([text], { type: type }), u = URL.createObjectURL(b), l = document.createElement('a');
      l.href = u; l.download = name; l.click(); setTimeout(function () { URL.revokeObjectURL(u); }, 1000);
    }
    if (API.name === 'mock') {
      panel.querySelector('#tpCsv').onclick = function () { dl('mock_export.csv', API._exportCsv(), 'text/csv'); };
      panel.querySelector('#tpJson').onclick = function () { dl('mock_db.json', JSON.stringify(API._dump(), null, 2), 'application/json'); };
      panel.querySelector('#tpWipe').onclick = function () { if (confirm('確定清除所有模擬資料？')) { API._clear(); toast('已清除'); } };
    }
  }
  function updatePanel() {
    if (!panel) return;
    var s = state || {};
    var g = panel.querySelector('#tpGroup'), hint = panel.querySelector('#tpGroupHint');
    if (g && !g.disabled) g.value = s.group || testCfg().forceGroup || params.get('group') || '';
    if (hint) hint.textContent = s.group ? '已分組：換組會建立新的測試受試者並停在目前頁面' : '尚未分組：通過小測驗時會分到這一組';
    panel.querySelector('#tpInfo').innerHTML = '後端：' + (API.name === 'mock' ? '模擬（本機）' : 'Google 試算表') + '<br>ID：' + (s.participant_id || '—') + '<br>組別：' + (s.group || '—') +
      (s.group ? '（' + (STUDY.GROUPS[s.group] ? STUDY.GROUPS[s.group].explanation_cond + '×' + STUDY.GROUPS[s.group].match_cond : '解釋=' + s.explanation + '，匹配=' + s.match) + '）' : '') + '<br>步驟：' + (s.step || 'consent') +
      '<br>待送佇列：' + outbox.length + (Q.placeholder ? '<br><span style="color:#fca5a5">問卷為佔位題目</span>' : '') + (Q.pendingConfirm && Q.pendingConfirm.length ? '<br><span style="color:#fca5a5">問卷待確認：' + Q.pendingConfirm.length + ' 項</span>' : '');
  }

  buildPanel();
  render();
  flush();
})();
