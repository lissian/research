/* =========================================================
 * sfx.js — 介面音效（2026-11-26 新增，四組共用；以 Web Audio 即時合成，不需音檔）
 *   Sfx.tap()   點擊圓球：短促清脆的「叮」（像 App 開啟頁面的提示音）
 *   Sfx.right() 小測驗全部答對：上行四音和弦
 *   Sfx.wrong() 小測驗答錯：兩個往下的柔和低音「嘟嘟」
 * 是否發聲沿用情境頁的「音效開／關」設定（由 app.js 以 Sfx.setEnabled 告知）。
 * ========================================================= */
(function () {
  var ac = null, enabled = function () { return true; };
  function ctx() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      ac = ac || new A();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }
  // 單一音：type 波形、f0→f1 音高滑動、開始時間 at（秒，相對現在）、長度 len、音量 vol
  function tone(c, type, f0, f1, at, len, vol) {
    var t = c.currentTime + at, o = c.createOscillator(), g = c.createGain();
    o.type = type; o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + len * 0.6);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + len + 0.02);
  }
  function play(fn) {
    if (!enabled()) return;
    var c = ctx(); if (!c) return;
    try { fn(c); } catch (e) { /* 不支援音效：靜音繼續 */ }
  }
  window.Sfx = {
    setEnabled: function (fn) { enabled = fn; },
    wake: ctx,
    tap: function () { play(function (c) {
      tone(c, 'sine', 988, 988, 0, 0.09, 0.16);
      tone(c, 'sine', 1480, 1480, 0.055, 0.16, 0.13);
      tone(c, 'triangle', 2960, 2960, 0.055, 0.06, 0.025);
    }); },
    right: function () { play(function (c) {
      [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
        tone(c, 'sine', f, f, i * 0.09, 0.42, 0.15);
        tone(c, 'triangle', f * 2, f * 2, i * 0.09, 0.12, 0.03);
      });
      tone(c, 'sine', 2093, 2093, 0.4, 0.6, 0.05);
    }); },
    wrong: function () { play(function (c) {
      tone(c, 'triangle', 330, 311, 0, 0.2, 0.2);
      tone(c, 'triangle', 262, 220, 0.2, 0.34, 0.2);
    }); }
  };
})();
