/* =========================================================
 * guideballs.js — 選購指南頁「三顆球落下」的物理動畫與撞擊音效（2026-11-26 新增）
 *
 *  - 三顆球（電池容量／輸出功率／防水等級）從上方一起落下，受重力、反彈、摩擦與滾動影響，
 *    彼此碰撞後慢慢停在底部；每顆球本身就是按鈕（點擊由 app.js 處理）。
 *  - 固定時間步長（1/120 秒）＋固定起始位置 → 同一個螢幕寬度下，每位受試者看到的落下過程完全相同，
 *    不受手機效能或畫面更新率影響（四組在分派前，條件一致）。
 *  - 撞擊音效以 Web Audio 即時合成（不需音檔）；沿用情境頁的「音效開／關」設定。
 *  - 使用者設定「減少動態效果」：不播動畫、不出聲，球直接出現在最後停止的位置。
 *  - 純 ES5，無外部套件。
 * ========================================================= */
(function () {
  var DT = 1 / 120;          // 物理時間步長（秒）
  var ITER = 6;              // 每步接觸求解次數（堆疊時較穩）
  var SLOP = 0.5;            // 接觸容許誤差（像素）
  var running = null;        // 目前這一輪動畫
  var ac = null;             // 共用 AudioContext（iOS 對 AudioContext 數量有上限，所以只建一次）

  function audio() {
    try {
      var A = window.AudioContext || window.webkitAudioContext; if (!A) return null;
      ac = ac || new A();
      if (ac.state === 'suspended') ac.resume();
      return ac;
    } catch (e) { return null; }
  }

  // 可愛的「啵」：短促正弦波音高下滑＋一點高八度泛音；每顆球音高不同
  function boop(freq, vol) {
    var c = audio(); if (!c || c.state !== 'running') return;
    try {
      var t = c.currentTime, g = c.createGain(), o = c.createOscillator(), o2 = c.createOscillator(), g2 = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq * 1.25, t); o.frequency.exponentialRampToValueAtTime(freq * 0.62, t + 0.13);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.26 * vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.17);
      o2.type = 'triangle'; o2.frequency.setValueAtTime(freq * 2.5, t); o2.frequency.exponentialRampToValueAtTime(freq * 1.3, t + 0.06);
      g2.gain.setValueAtTime(0.0001, t); g2.gain.exponentialRampToValueAtTime(0.06 * vol, t + 0.004); g2.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      o.connect(g); g.connect(c.destination); o2.connect(g2); g2.connect(c.destination);
      o.start(t); o.stop(t + 0.19); o2.start(t); o2.stop(t + 0.08);
    } catch (e) { /* 靜音繼續 */ }
  }

  /* ---------------- 版面：依舞台寬度決定球的大小與舞台高度 ---------------- */
  // 窄螢幕（手機）：兩顆球放不下同一排 → 堆成「左下、右中、左上」的一疊（同手繪稿）
  // 寬螢幕（電腦）：三顆球並排落在地面
  function pileHeight(W, D) {
    var dx = W - D;                       // 左右兩顆球的圓心水平距離
    if (dx >= D) return D + D * 0.87;     // 兩顆可並排：上面那顆疊在中間
    var dy = Math.sqrt(D * D - dx * dx);
    return D + 2 * dy;
  }
  function measure(stage) {
    var W = stage.clientWidth;
    var TOP = 16;                          // 舞台頂端留白
    if (W < 600) {
      var bar = 96;                        // 手機底部固定按鈕列
      var rect = stage.getBoundingClientRect();
      var avail = Math.max(360, window.innerHeight - (rect.top + (window.pageYOffset || 0)) - bar - 12);
      var lo = 120, hi = W * 0.62;
      for (var k = 0; k < 30; k++) { var mid = (lo + hi) / 2; if (pileHeight(W, mid) + TOP <= avail) lo = mid; else hi = mid; }
      // 球要夠大（≥ 寬度 56%）才會卡成左右交錯的一疊；空間不夠時（小手機）改成「兩顆在底、一顆疊在中間」
      if (lo >= W * 0.56) { var D = Math.floor(lo); return { W: W, D: D, H: Math.ceil(pileHeight(W, D) + TOP + 6), mode: 'pile' }; }
      var D2 = Math.floor(Math.min(W * 0.47, (avail - TOP) / 1.9));
      return { W: W, D: D2, H: Math.ceil(D2 * 1.9 + TOP), mode: 'pile2' };
    }
    var Dd = Math.floor(Math.min(250, W / 3.6));
    return { W: W, D: Dd, H: Math.max(410, Math.round(Dd * 1.65)), mode: 'row' };
  }

  // 起始位置（固定值）：球的順序 0 電池（綠）、1 功率（黃）、2 防水（藍）
  function initialBodies(L) {
    var D = L.D, r = D / 2, W = L.W, b;
    if (L.mode === 'pile') {
      b = [ { x: r,     y: -r - D * 1.35, vx: 0,         vy: 0 },
            { x: W - r, y: -r - D * 0.6,  vx: -D * 0.25, vy: 0 },
            { x: r + 2, y: -r - 4,        vx: D * 0.15,  vy: 0 } ];
    } else if (L.mode === 'pile2') {
      b = [ { x: W / 2 + 3, y: -r - D * 1.2,  vx: 0,         vy: 0 },
            { x: W - r,     y: -r - D * 0.35, vx: -D * 0.2,  vy: 0 },
            { x: r,         y: -r - 4,        vx: D * 0.2,   vy: 0 } ];
    } else {
      var gap = D * 1.12;
      b = [ { x: W / 2 - gap - D * 0.3, y: -r - D * 0.55, vx: D * 0.35,  vy: 0 },
            { x: W / 2,                 y: -r - D * 0.05, vx: 0,         vy: 0 },
            { x: W / 2 + gap + D * 0.3, y: -r - D * 0.95, vx: -D * 0.35, vy: 0 } ];
    }
    for (var i = 0; i < b.length; i++) { b[i].r = r; b[i].w = 0; b[i].a = 0; b[i].lastHit = -1; }
    return b;
  }

  /* ---------------- 物理一步 ---------------- */
  function cross(ox, oy, jx, jy) { return ox * jy - oy * jx; }

  function step(sim) {
    var L = sim.L, B = sim.bodies, D = L.D, g = D * 14;
    var i, j, k, a, c;
    for (i = 0; i < B.length; i++) {
      a = B[i]; a.vy += g * DT; a.onFloor = false;
    }
    var hits = [];
    for (k = 0; k < ITER; k++) {
      // 牆與地面
      for (i = 0; i < B.length; i++) {
        a = B[i];
        // SLOP：剛好貼著地面／牆也算接觸，靜止的球才不會每一步「碰到、離開」來回跳動
        if (a.y + a.r > L.H - SLOP) { contact(a, null, 0, 1, Math.max(0, a.y + a.r - L.H), k, hits); a.onFloor = true; }
        if (a.x - a.r < SLOP) contact(a, null, -1, 0, Math.max(0, a.r - a.x), k, hits);
        if (a.x + a.r > L.W - SLOP) contact(a, null, 1, 0, Math.max(0, a.x + a.r - L.W), k, hits);
      }
      // 球與球
      for (i = 0; i < B.length; i++) for (j = i + 1; j < B.length; j++) {
        a = B[i]; c = B[j];
        var dx = c.x - a.x, dy = c.y - a.y, dist = Math.sqrt(dx * dx + dy * dy), min = a.r + c.r;
        if (dist < min + SLOP && dist > 0.0001) contact(a, c, dx / dist, dy / dist, Math.max(0, min - dist), k, hits);
      }
    }
    for (i = 0; i < B.length; i++) {
      a = B[i];
      if (a.onFloor) { var damp = Math.exp(-1.1 * DT); a.vx *= damp; a.w *= damp; }   // 滾動阻力
      a.x += a.vx * DT; a.y += a.vy * DT; a.a += a.w * DT;
    }
    sim.t += DT;
    return hits;
  }

  // n：由 a 指向接觸面（或指向 b）的單位向量；pen：重疊深度
  function contact(a, b, nx, ny, pen, iter, hits) {
    var e = b ? 0.42 : 0.5, mu = 0.35;
    a.touched = true; if (b) b.touched = true;                    // 是否已落地（碰到地面或其他球）
    var oax = a.r * nx, oay = a.r * ny;
    var vax = a.vx - a.w * oay, vay = a.vy + a.w * oax;           // a 在接觸點的速度
    var vbx = 0, vby = 0, obx = 0, oby = 0;
    if (b) { obx = -b.r * nx; oby = -b.r * ny; vbx = b.vx - b.w * oby; vby = b.vy + b.w * obx; }
    var rx = vax - vbx, ry = vay - vby;
    var vn = rx * nx + ry * ny;                                   // >0：正在靠近
    // 位置修正（避免重疊）
    if (pen > 0) {
      if (b) { a.x -= nx * pen / 2; a.y -= ny * pen / 2; b.x += nx * pen / 2; b.y += ny * pen / 2; }
      else { a.x -= nx * pen; a.y -= ny * pen; }
    }
    if (vn <= 0) return;
    var D = a.r * 2;
    if (iter === 0 && vn > D * 0.7) hits.push({ a: a, b: b, v: vn });
    if (vn < D * 0.9) e = 0;                                      // 慢速接觸不反彈，才會穩穩停住
    var invM = b ? 2 : 1;
    var jn = (1 + e) * vn / invM;
    a.vx -= jn * nx; a.vy -= jn * ny;
    if (b) { b.vx += jn * nx; b.vy += jn * ny; }
    // 摩擦（讓球轉動、滾動）
    var tx = -ny, ty = nx, vt = rx * tx + ry * ty;
    var kt = b ? 6 : 3;                                           // 圓盤：1/m + r²/I = 3（每顆）
    var jt = -vt / kt, lim = mu * jn;
    if (jt > lim) jt = lim; if (jt < -lim) jt = -lim;
    var Ia = 0.5 * a.r * a.r;
    a.vx += jt * tx; a.vy += jt * ty; a.w += cross(oax, oay, jt * tx, jt * ty) / Ia;
    if (b) { var Ib = 0.5 * b.r * b.r; b.vx -= jt * tx; b.vy -= jt * ty; b.w += cross(obx, oby, -jt * tx, -jt * ty) / Ib; }
  }

  function asleep(sim) {
    var B = sim.bodies, D = sim.L.D;
    for (var i = 0; i < B.length; i++) {
      var b = B[i];
      if (b.y < 0) return false;
      if (Math.abs(b.vx) > D * 0.08 || Math.abs(b.vy) > D * 0.08 || Math.abs(b.w) > 0.15) return false;   // 肉眼看不出的微小抖動視為靜止
    }
    return true;
  }

  /* ---------------- 畫到畫面上 ---------------- */
  function paint(sim) {
    for (var i = 0; i < sim.bodies.length; i++) {
      var b = sim.bodies[i], el = sim.els[i];
      var tr = 'translate(' + (b.x - b.r).toFixed(2) + 'px,' + (b.y - b.r).toFixed(2) + 'px)';
      el.style.webkitTransform = tr; el.style.transform = tr;
      var rot = 'rotate(' + b.a.toFixed(4) + 'rad)';
      sim.imgs[i].style.webkitTransform = rot; sim.imgs[i].style.transform = rot;
    }
  }

  function setup(sim) {
    var L = sim.L = measure(sim.stage);
    sim.stage.style.height = L.H + 'px';
    sim.stage.style.setProperty('--gd', L.D + 'px');
    for (var i = 0; i < sim.els.length; i++) { sim.els[i].style.width = L.D + 'px'; sim.els[i].style.height = L.D + 'px'; }
    sim.bodies = initialBodies(L);
    sim.t = 0; sim.still = 0; sim.landT = null; sim.landedMarked = false;
    sim.stage.classList.remove('is-landed', 'is-settled');
  }

  // 不播動畫，直接算到停止的位置（減少動態效果、或轉向／改變寬度時）
  function settleNow(sim) {
    for (var n = 0; n < 120 * 12; n++) { step(sim); if (asleep(sim)) break; }
    for (var i = 0; i < sim.bodies.length; i++) { sim.bodies[i].vx = sim.bodies[i].vy = sim.bodies[i].w = 0; }
    paint(sim);
    sim.stage.classList.add('is-landed'); sim.stage.classList.add('is-settled');
  }
  // 三顆球都落地（碰到地面或其他球）後 0.15 秒 → 加上 is-landed（手勢在這時出現；球可能還在輕微滾動）
  function checkLanded(sim) {
    if (sim.landedMarked) return;
    for (var i = 0; i < sim.bodies.length; i++) { var b = sim.bodies[i]; if (!b.touched || b.y - b.r < 0) return; }   // 已碰到東西、且整顆球都進入舞台
    if (sim.landT == null) sim.landT = sim.t;
    if (sim.t - sim.landT >= 0.15) { sim.landedMarked = true; sim.stage.classList.add('is-landed'); }
  }

  function loop(sim) {
    var last = null, acc = 0;
    function frame(ts) {
      if (running !== sim) return;
      if (last === null) last = ts;
      acc += Math.min(0.1, (ts - last) / 1000); last = ts;
      while (acc >= DT) {
        var hits = step(sim); acc -= DT;
        if (sim.sound) for (var h = 0; h < hits.length; h++) {
          var hit = hits[h], who = hit.a;
          if (sim.t - who.lastHit < 0.09) continue;              // 同一顆球短時間內只響一次
          who.lastHit = sim.t; if (hit.b) hit.b.lastHit = sim.t;
          var vol = Math.max(0.12, Math.min(1, hit.v / (sim.L.D * 9)));
          boop(sim.freq[sim.bodies.indexOf(who)], vol);
        }
        if (asleep(sim)) sim.still += DT; else sim.still = 0;
        checkLanded(sim);
      }
      paint(sim);
      if (sim.still > 0.4 || sim.t > 15) { sim.stage.classList.add('is-settled'); sim.raf = null; return; }
      sim.raf = requestAnimationFrame(frame);
    }
    sim.raf = requestAnimationFrame(frame);
  }

  function start(stage, opts) {
    stop();
    opts = opts || {};
    var els = [].slice.call(stage.querySelectorAll('.gball'));
    var sim = { stage: stage, els: els, imgs: els.map(function (e) { return e.querySelector('img'); }),
      sound: !!opts.sound, freq: [523, 784, 659], raf: null };
    running = sim;
    if (sim.sound) audio();                // 在使用者點擊的當下建立／喚醒音效（iOS 規定）
    setup(sim);
    var reduce = opts.reduce || !window.requestAnimationFrame;
    if (reduce) settleNow(sim); else { paint(sim); loop(sim); }
    // 寬度改變（轉向、視窗縮放）：直接重排到停止位置；只看寬度，避免 iOS 網址列伸縮造成重排
    var lastW = stage.clientWidth;
    sim.onResize = function () {
      var w = stage.clientWidth; if (Math.abs(w - lastW) < 2) return; lastW = w;
      if (sim.raf) cancelAnimationFrame(sim.raf); sim.raf = null;
      setup(sim); settleNow(sim);
    };
    window.addEventListener('resize', sim.onResize);
    return sim;
  }

  function stop() {
    if (!running) return;
    if (running.raf) cancelAnimationFrame(running.raf);
    window.removeEventListener('resize', running.onResize);
    running = null;
  }

  window.GuideBalls = { start: start, stop: stop, wake: audio };
})();
