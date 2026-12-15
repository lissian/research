/* =========================================================
 * api.js — 資料介面
 * 第一階段：MockApi，資料只存在「這台電腦的瀏覽器」(localStorage)，
 *          用來模擬後端行為，不會寫入任何 Google Sheets。
 * 第二階段：會新增 AppsScriptApi，方法名稱與回傳格式與這裡完全相同，
 *          只要在檔案最下方切換 window.API 即可，其餘程式不用改。
 *
 * 方法一覽（全部回傳 Promise）：
 *   start({consent_at, study_phase})               → {participant_id, token}（尚未分組）
 *   assign(token, {forceGroup})                   → {group, explanation, match, explanation_cond, match_cond, assigned_at}（重複呼叫回傳原組別）
 *   logEvent(token, event)                         → {ok:true}（event.event_id 用來防重複）
 *   saveProgress(token, patch)                     → {ok:true}
 *   submit(token, payload)                         → {ok:true, submitted_at}（payload.submit_id 防重複）
 *   sync(token, items)                             → {ok:true}（一次送多筆事件／進度，items: [{kind:'event',ev}|{kind:'progress',patch}]）
 * ========================================================= */
(function () {
  var DB_KEY = 'pbx_mockdb_v1';

  function load() {
    try { return JSON.parse(SafeStore.get(DB_KEY)) || null; } catch (e) { return null; }
  }
  function db() {
    var d = load();
    if (!d) d = { participants: {}, responses: {}, events: [], eventIds: {}, block: [], assignSeq: 0 };
    return d;
  }
  function save(d) { SafeStore.set(DB_KEY, JSON.stringify(d)); }

  function rid(n) {
    var a = new Uint8Array(n), s = '', c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    crypto.getRandomValues(a);
    for (var i = 0; i < n; i++) s += c[a[i] % c.length];
    return s;
  }
  function shuffle(arr) {
    for (var i = arr.length - 1; i > 0; i--) {
      var r = new Uint32Array(1); crypto.getRandomValues(r);
      var j = r[0] % (i + 1), t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function delay(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  function testCfg() {
    try { return JSON.parse(SafeStore.get(STUDY.TESTCFG_KEY)) || {}; } catch (e) { return {}; }
  }

  var MockApi = {
    name: 'mock',

    // 同意後建立受試者紀錄（此時尚未分組）
    start: function (req) {
      return delay(250).then(function () {
        var d = db();
        var pid = 'P' + rid(10);
        d.participants[pid] = {
          participant_id: pid, study_phase: req.study_phase, group: '', explanation: '', match: '', explanation_cond: '', match_cond: '',
          consent_at: req.consent_at, assigned_at: '', assign_seq: '',
          screen_age: '', screen_shop: '', quiz_attempts: '', quiz_pass_at: '', quiz_correct: '', guide_visits: '', guide_dwell_sec: '',
          list_layout: '', layout_at_order: '', list_layout_changed: '', viewport_w: '', viewport_h: '', touch: '',
          selected_product: '', selected_position: '', adopted: '', decision_time: '', first_click_time: '',
          status: 'in_progress', last_step: 'screening', completed_at: '',
          stimulus_version: STUDY.STIMULUS_VERSION, questionnaire_version: STUDY.QUESTIONNAIRE_VERSION
        };
        save(d);
        return { participant_id: pid, token: pid + '.' + rid(16) };
      });
    },

    // 通過小測驗後分派組別；同一人重複呼叫一律回傳原組別（不會重新分組）
    assign: function (token, req) {
      return delay(250).then(function () {
        var d = db(), pid = token.split('.')[0], p = d.participants[pid];
        if (!p) throw new Error('unknown participant');
        if (!p.group) {
          var group = req && req.forceGroup;
          if (!group) {
            // 隨機區塊分派（2026-12-15 區塊大小 6）：每 6 人中 G1–G6 各一，順序隨機
            d.block6 = (d.block6 || []).filter(function (x) { return STUDY.GROUPS[x]; });
            if (!d.block6.length) d.block6 = shuffle(Object.keys(STUDY.GROUPS));
            group = d.block6.shift();
          }
          var g = STUDY.GROUPS[group];
          d.assignSeq += 1;
          Object.assign(p, { group: group, explanation: g.explanation, match: g.match, explanation_cond: g.explanation_cond, match_cond: g.match_cond, assigned_at: new Date().toISOString(), assign_seq: d.assignSeq });
          save(d);
        }
        return { group: p.group, explanation: p.explanation, match: p.match, explanation_cond: p.explanation_cond, match_cond: p.match_cond, assigned_at: p.assigned_at };
      });
    },

    logEvent: function (token, ev) {
      return delay(60).then(function () {
        var d = db();
        if (d.eventIds[ev.event_id]) return { ok: true, duplicate: true };
        d.eventIds[ev.event_id] = 1;
        d.events.push(Object.assign({ participant_id: token.split('.')[0], server_at: new Date().toISOString() }, ev));
        save(d);
        return { ok: true };
      });
    },

    saveProgress: function (token, patch) {
      return delay(60).then(function () {
        var d = db(), pid = token.split('.')[0], p = d.participants[pid];
        if (!p) throw new Error('unknown participant');
        Object.assign(p, patch);
        save(d);
        return { ok: true };
      });
    },

    sync: function (token, items) {
      var self = this;
      return items.reduce(function (p, it) {
        return p.then(function () { return it.kind === 'event' ? self.logEvent(token, it.ev) : self.saveProgress(token, it.patch); });
      }, Promise.resolve()).then(function () { return { ok: true }; });
    },

    submit: function (token, payload) {
      return delay(800).then(function () {
        if (testCfg().failSubmit) throw new Error('模擬送出失敗（研究者測試模式）');
        var d = db(), pid = token.split('.')[0], p = d.participants[pid];
        if (!p) throw new Error('unknown participant');
        if (d.responses[pid]) return { ok: true, duplicate: true, submitted_at: d.responses[pid].submitted_at };
        var now = new Date().toISOString();
        d.responses[pid] = Object.assign({ participant_id: pid, submitted_at: now, questionnaire_version: STUDY.QUESTIONNAIRE_VERSION, submit_id: payload.submit_id }, payload.answers);
        Object.assign(p, payload.participant, { status: 'completed', last_step: 'complete', completed_at: now });
        save(d);
        return { ok: true, submitted_at: now };
      });
    },

    // ---- 以下僅供研究者測試模式使用 ----
    _dump: function () { return db(); },
    _clear: function () { SafeStore.remove(DB_KEY); },
    // 模擬第二階段的「一人一列」匯出：Participants ⋈ Responses
    _exportCsv: function () {
      var d = db();
      var pids = Object.keys(d.participants);
      var pCols = {}, rCols = {};
      pids.forEach(function (id) {
        Object.keys(d.participants[id]).forEach(function (k) { pCols[k] = 1; });
        if (d.responses[id]) Object.keys(d.responses[id]).forEach(function (k) { if (k !== 'participant_id') rCols[k] = 1; });
      });
      var cols = Object.keys(pCols).concat(Object.keys(rCols).filter(function (k) { return !pCols[k]; }));
      function q(v) { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v; }
      var lines = [cols.join(',')];
      pids.forEach(function (id) {
        var row = Object.assign({}, d.responses[id] || {}, d.participants[id]);
        lines.push(cols.map(function (c) { return q(row[c]); }).join(','));
      });
      return '﻿' + lines.join('\r\n');
    }
  };

  /* ---------------- 正式後端：Google Apps Script ---------------- */
  // 用 text/plain 送 JSON，屬於「簡單請求」，不會觸發 CORS 預檢；Apps Script 回應可被讀取。
  function post(action, body, timeoutMs) {
    var ctrl = (typeof AbortController !== 'undefined') ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, timeoutMs || 30000) : null;
    return fetch(STUDY.API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(Object.assign({ action: action }, body)), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(function (j) {
      if (timer) clearTimeout(timer);
      if (!j || !j.ok) { var e = new Error((j && j.error) || '伺服器未回應'); e.permanent = /unknown participant|bad token/.test(e.message); throw e; }
      return j;
    }, function (e) { if (timer) clearTimeout(timer); throw e; });
  }

  var AppsScriptApi = {
    name: 'apps_script',
    start: function (req) {
      return post('start', { data: Object.assign({}, req, { stimulus_version: STUDY.STIMULUS_VERSION, questionnaire_version: STUDY.QUESTIONNAIRE_VERSION }) });
    },
    assign: function (token, req) { return post('assign', { token: token, forceGroup: (req && req.forceGroup) || '' }); },
    sync: function (token, items) { return post('sync', { token: token, items: items }, 45000); },
    logEvent: function (token, ev) { return this.sync(token, [{ kind: 'event', ev: ev }]); },
    saveProgress: function (token, patch) { return this.sync(token, [{ kind: 'progress', patch: patch }]); },
    submit: function (token, payload) {
      if (testCfg().failSubmit) return Promise.reject(new Error('模擬送出失敗（研究者測試模式）'));
      return post('submit', { token: token, payload: payload }, 45000);
    },
    // 關閉頁面時盡量把剩下的資料送出（不等回應；伺服器端以 event_id 防重複）
    beacon: function (token, items) {
      try {
        if (!navigator.sendBeacon) return false;
        var blob = new Blob([JSON.stringify({ action: 'sync', token: token, items: items })], { type: 'text/plain;charset=utf-8' });
        return navigator.sendBeacon(STUDY.API_URL, blob);
      } catch (e) { return false; }
    }
  };

  // claude.ai 預覽網址（Artifact）不允許連到其他網站，因此在預覽中自動使用模擬後端；
  // 正式網址（GitHub Pages）才會寫入 Google 試算表。
  var isPreview = /claudeusercontent\.com$|claude\.ai$/.test(location.hostname);
  var forceMock = /[?&]mock=1/.test(location.search) || isPreview;
  window.API = (STUDY.API_URL && !forceMock) ? AppsScriptApi : MockApi;
})();
