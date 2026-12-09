/* =========================================================
 * confetti.js — 完成頁彩帶效果（2026-11-25 研究者指定）
 * 從畫面左下角與右下角同時噴出柔和色系彩帶（在內容卡片後方），
 * 之後慢慢飄落到底；附「拉炮」音效。
 * 只在問卷送出成功後的完成頁使用，不影響任何實驗頁面。
 * 裝置設定「減少動態效果」者不播放。
 * ========================================================= */
(function () {
  var COLORS = ['#FFB5C2', '#FFD6A5', '#FDF1A8', '#CAFFBF', '#A8E6E2', '#A0C4FF', '#CDB4F6', '#F7C6E0'];
  var canvas = null, ctx = null, parts = [], raf = 0, last = 0;

  function resize() {
    var dpr = window.devicePixelRatio || 1;
    canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
    canvas.style.width = innerWidth + 'px'; canvas.style.height = innerHeight + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function make(fromLeft) {
    var w = innerWidth, h = innerHeight;
    var n = Math.round(Math.min(110, Math.max(60, w / 9)));
    for (var i = 0; i < n; i++) {
      // 發射角度：左下往右上、右下往左上，約 55°–80°
      var ang = (55 + Math.random() * 25) * Math.PI / 180;
      var speed = (0.9 + Math.random() * 0.55) * Math.sqrt(h) * 48;   // 依螢幕高度調整，讓彩帶飛到畫面中上方
      parts.push({
        x: fromLeft ? -10 : w + 10, y: h + 10,
        vx: Math.cos(ang) * speed * (fromLeft ? 1 : -1) * (0.55 + Math.random() * 0.6) * Math.max(0.35, Math.min(1, w / 1200)),   // 窄螢幕減少水平速度，避免彩帶直接飛出畫面
        vy: -Math.sin(ang) * speed,
        w: 6 + Math.random() * 7, h: 10 + Math.random() * 12,
        rot: Math.random() * Math.PI, vr: (Math.random() - 0.5) * 8,
        flip: Math.random() * Math.PI * 2, vf: 3 + Math.random() * 5,
        sway: Math.random() * Math.PI * 2, swaySpeed: 1 + Math.random() * 1.5,
        color: COLORS[(Math.random() * COLORS.length) | 0],
        circle: Math.random() < 0.18
      });
    }
  }

  function frame(t) {
    var dt = (t - last) / 1000; last = t;
    if (!(dt > 0)) dt = 0.016; else if (dt > 0.033) dt = 0.033;   // 防止第一格時間為負數或分頁切換後跳格
    var h = innerHeight;
    ctx.clearRect(0, 0, innerWidth, h);
    var alive = 0;
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i];
      if (p.y > h + 40 && p.vy > 0) continue;   // 只有往下掉出畫面才算結束
      alive++;
      p.vy += 900 * dt;                                   // 重力
      p.vx *= Math.pow(0.35, dt); p.vy *= Math.pow(0.55, dt); // 空氣阻力
      if (p.vy > 70) p.vy = 70;                           // 最終落下速度：慢慢飄落
      p.sway += p.swaySpeed * dt;
      p.x += (p.vx + (p.vy > 0 ? Math.sin(p.sway) * 40 : 0)) * dt;
      p.y += p.vy * dt;
      p.rot += p.vr * dt; p.flip += p.vf * dt;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.fillStyle = p.color; ctx.globalAlpha = 0.92;
      if (p.circle) { ctx.beginPath(); ctx.ellipse(0, 0, p.w / 2, p.w / 2 * Math.abs(Math.cos(p.flip)) + 0.5, 0, 0, Math.PI * 2); ctx.fill(); }
      else { var s = Math.abs(Math.cos(p.flip)); ctx.fillRect(-p.w / 2, -p.h / 2 * s, p.w, p.h * s + 0.5); }
      ctx.restore();
    }
    if (alive) raf = requestAnimationFrame(frame);
    else stop();
  }

  function stop() {
    cancelAnimationFrame(raf); parts = [];
    if (canvas) { canvas.remove(); canvas = null; }
    removeEventListener('resize', resize);
  }

  // 拉炮音效：短促的「啵」＋柔和的叮鈴聲（以 Web Audio 即時合成，不需音檔）
  function sound() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      var ac = sound.ac = sound.ac || new A(); if (ac.state === 'suspended') ac.resume();
      var t0 = ac.currentTime;
      [0, 0.06].forEach(function (d) {
        var len = 0.18, buf = ac.createBuffer(1, Math.floor(ac.sampleRate * len), ac.sampleRate), x = buf.getChannelData(0);
        for (var i = 0; i < x.length; i++) x[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / x.length, 3);
        var src = ac.createBufferSource(); src.buffer = buf;
        var f = ac.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = 1400; f.Q.value = 0.7;
        var g = ac.createGain(); g.gain.setValueAtTime(0.45, t0 + d); g.gain.exponentialRampToValueAtTime(0.001, t0 + d + len);
        src.connect(f); f.connect(g); g.connect(ac.destination); src.start(t0 + d);
        var o = ac.createOscillator(), og = ac.createGain();
        o.frequency.setValueAtTime(220, t0 + d); o.frequency.exponentialRampToValueAtTime(70, t0 + d + 0.12);
        og.gain.setValueAtTime(0.35, t0 + d); og.gain.exponentialRampToValueAtTime(0.001, t0 + d + 0.15);
        o.connect(og); og.connect(ac.destination); o.start(t0 + d); o.stop(t0 + d + 0.16);
      });
      [1318.5, 1568, 2093, 1760, 2637].forEach(function (fr, k) {
        var o = ac.createOscillator(), g = ac.createGain(), s = t0 + 0.22 + k * 0.09;
        o.type = 'sine'; o.frequency.value = fr;
        g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(0.07, s + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, s + 0.6);
        o.connect(g); g.connect(ac.destination); o.start(s); o.stop(s + 0.62);
      });
    } catch (e) { /* 不支援音效：只顯示彩帶 */ }
  }

  function burst() {
    if (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    stop();
    canvas = document.createElement('canvas'); canvas.className = 'confetti-layer'; canvas.setAttribute('aria-hidden', 'true');
    document.body.appendChild(canvas); ctx = canvas.getContext('2d');
    resize(); addEventListener('resize', resize);
    make(true); make(false); sound();
    last = performance.now(); raf = requestAnimationFrame(frame);
  }

  window.Confetti = { burst: burst, stop: stop };
})();
