/* =========================================================
 * views.js — 各頁面的 HTML（只負責畫面，不處理流程）
 * 電商頁（選購指南、小測驗、商品列表）的結構與數值依設計稿轉錄。
 * ========================================================= */
(function () {
  var S = window.STIMULI;

  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  var ICONS = {
    battery: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3f3f3a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="16" height="10" rx="2"></rect><path d="M21 11v2"></path><path d="M6 10v4M9.5 10v4M13 10v4"></path></svg>',
    bolt: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3f3f3a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7Z"></path></svg>',
    drop: '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#3f3f3a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z"></path></svg>',
    arrow: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"></path></svg>',
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#66665f" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"></circle><path d="m20 20-3.5-3.5"></path></svg>',
    cart: '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#1c1c1a" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="20" r="1.4"></circle><circle cx="18" cy="20" r="1.4"></circle><path d="M2 3h3l2.6 12.2a1.5 1.5 0 0 0 1.5 1.2h8.7a1.5 1.5 0 0 0 1.5-1.1L21 8H6.2"></path></svg>',
    check: '<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#ffffff" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 6 9 17l-5-5"></path></svg>',
    starGrey: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#d6d6d0"></path></svg>',
    starGold: '<svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" fill="#d97706"></path></svg>'
  };

  // 電商外框：搜尋框與購物車僅供視覺呈現（唯讀、無功能），避免受試者離開實驗
  function shopShell(searchText, inner) {
    return '<div class="page">' +
      '<header class="hdr"><div class="hdr-in">' +
        '<div class="logo">' + esc(S.LOGO) + '</div>' +
        '<div class="search">' + ICONS.search +
          '<label for="q" class="sr-only">搜尋商品</label>' +
          '<input id="q" type="text" readonly tabindex="-1" value="' + esc(searchText) + '">' +
        '</div>' +
        '<button type="button" class="cart" aria-label="購物車" tabindex="-1">' + ICONS.cart + '</button>' +
      '</div></header>' +
      '<div class="promo"><div class="promo-in"><span class="promo-t">' + esc(S.PROMO_TITLE) + '</span><span class="promo-s">' + esc(S.PROMO_SUB) + '</span></div></div>' +
      inner + '</div>';
  }
  function crumbHtml(last) {
    return '<a href="#" data-inert>首頁</a> › <a href="#" data-inert>3C 配件</a> › ' + last;
  }
  function anno(show, html) {
    return show ? '<div class="anno">' + html + '</div>' : '';
  }

  // 研究頁外框（設計稿未提供，採中性版面）
  function studyShell(inner) {
    return '<div class="page study"><main class="main">' + inner + '</main></div>';
  }

  /* ---------------- 各頁 ---------------- */
  function consent(T) {
    return studyShell('<section class="panel letter">' + (T.consentTitle ? '<h1>' + esc(T.consentTitle) + '</h1>' : '') +
      (T.consentGreeting ? '<p class="greet">' + esc(T.consentGreeting) + '</p>' : '') +
      esc(T.consentBody).split('\n').map(function (t) { return '<p class="para">' + t + '</p>'; }).join('') +
      (T.consentReqs && T.consentReqs.length ? '<div class="reqs"><p class="reqs-t">' + esc(T.consentReqTitle) + '</p><ul>' +
        T.consentReqs.map(function (r) { return '<li>' + ICONS.check + '<span>' + esc(r) + '</span></li>'; }).join('') + '</ul></div>' : '') +
      (T.consentClosing ? '<p class="closing">' + esc(T.consentClosing) + '</p>' : '') +
      (T.consentSign ? '<p class="sign">' + esc(T.consentSign) + '</p>' : '') +
      '<div class="btns"><button type="button" class="cta ghost" data-act="decline">' + esc(T.consentDecline) + '</button>' +
      '<button type="button" class="cta" data-act="agree">' + esc(T.consentAgree) + '</button></div></section>');
  }
  function declined(T) {
    return studyShell('<section class="panel"><h1>' + esc(T.declinedTitle) + '</h1>' + (T.declinedBody ? '<p>' + esc(T.declinedBody) + '</p>' : '') + '</section>');
  }
  function screening(T, answers) {
    return studyShell('<section class="panel"><h1>' + esc(T.screeningTitle) + '</h1>' +
      window.SCREENING.map(function (it) { return qItem(it, answers[it.id]); }).join('') +
      '<p class="err" id="qErr" hidden></p>' +
      '<div class="btns"><button type="button" class="cta" data-act="next">' + esc(T.scenarioNext) + '</button></div></section>');
  }
  // 既有購物偏好題（2026-12-16）：沿用篩選題的版面與問卷複選題樣式
  function pref(T, answers) {
    var it = window.PRE_PREF;
    return studyShell('<section class="panel"><h1>購物習慣</h1>' + qItem(it, multiVal(it, answers)) +
      '<div class="btns"><button type="button" class="cta" data-act="next" disabled>' + esc(T.scenarioNext) + '</button></div></section>');
  }
  function screenedOut(T) {
    return studyShell('<section class="panel"><h1>' + esc(T.screenedOutTitle) + '</h1><p>' + esc(T.screenedOutBody) + '</p></section>');
  }
  // 購物情境頁（2026-11-25 改版）：淺灰底、置中打字機文字卡；文字由 app.js 逐字打出
  // （原本右側的商品圖為列表第 5 位商品，可能造成促發效果，依研究者指示撤除）
  // 標出購物情境中要粗體的字（S.SCENARIO_BOLD），回傳每個字是否粗體
  function boldMask(t) {
    var m = []; for (var i = 0; i < t.length; i++) m.push(false);
    (S.SCENARIO_BOLD || []).forEach(function (w) { var k = t.indexOf(w); while (k >= 0) { for (var j = 0; j < w.length; j++) m[k + j] = true; k = t.indexOf(w, k + w.length); } });
    return m;
  }
  function scenario(T) {
    var paras = S.SCENARIO.replace(/。/g, '。\n').split('\n').filter(function (x) { return x.trim(); });   // 不用 lookbehind，舊版 iOS Safari 才能執行
    // 隱形全文也要套粗體，版面寬度才會和打字結果一致
    function boldHtml(t) { var m = boldMask(t), h = '', i = 0; while (i < t.length) { var j = i; while (j < t.length && m[j] === m[i]) j++; h += m[i] ? '<b>' + esc(t.slice(i, j)) + '</b>' : esc(t.slice(i, j)); i = j; } return h; }
    return '<div class="page scn photo-bg"><div class="bgph" aria-hidden="true"></div><main class="scn-main">' +
      '<section class="scn-text">' +
        '<div class="scn-head"><span>' + esc(T.scenarioLabel) + '</span><span class="scn-br" aria-hidden="true">[ - ]</span></div>' +
        '<p class="sr-only">' + esc(S.SCENARIO) + '</p>' +
        '<div class="scn-body" aria-hidden="true" data-paras="' + esc(JSON.stringify(paras)) + '">' +
          '<div class="scn-ghost">' + paras.map(function (t) { return '<p>' + boldHtml(t) + '<span class="scn-caret"></span></p>'; }).join('') + '</div>' +
          '<div class="scn-typed"></div></div>' +
        '<div class="scn-foot"><button type="button" class="scn-sound" data-act="sound"></button></div>' +
        '<div class="scn-cta"><button type="button" class="cta" data-act="next" tabindex="-1">' + esc(T.scenarioDone) + ICONS.arrow + '</button></div>' +
      '</section>' +
    '</main></div>';
  }


  // 選購指南（2026-11-26 改版）：三張說明卡改成三顆會落下的圓球按鈕，點球後彈出該項說明卡。
  // 說明卡內的文字（標題、說明、規格列）與舊版完全相同，只是改放在彈出卡裡。
  var GUIDE_BALL = {   // tint：小測驗選項被選取時的淡底色
    battery: { img: 'assets/guide/battery.svg', color: '#7EAE4A', tint: '#f0f6e9' },
    bolt:    { img: 'assets/guide/bolt.svg',    color: '#ECC82C', tint: '#fcf6da' },
    drop:    { img: 'assets/guide/drop.svg',    color: '#6DB8CA', tint: '#eaf5f8' }
  };
  function listIntro() {
    var L = S.LIST_INTRO, T_LABEL = (window.UI_TEXT && UI_TEXT.scenarioLabel) || '購物情境';
    // 2026-12-11：文字中的「購物情境」為綠色底線按鈕，點擊才顯示情境對話框（不改變版面位置）
    var para = L.chunks && L.chunks.join('') === L.text ? L.chunks.map(function (c) { return '<span class="nw">' + esc(c) + '</span>'; }).join('<wbr>') : esc(L.text);
    if (L.bubble) para = para.replace(esc(T_LABEL), '<button type="button" class="lscn" data-act="scn" aria-expanded="false" aria-controls="lbub">' + esc(T_LABEL) + '</button>');
    return '<div class="page lintro photo-bg"><div class="bgph" aria-hidden="true"></div><main class="main"><section class="lintro-box">' +   /* 2026-12-15：與指南頁相同的露營背景 */
      '<div class="lpara">' +
      (L.bubble ? '<div class="gbubble lbubble" id="lbub" role="dialog" aria-label="' + esc(T_LABEL) + '" hidden><b>' + esc(T_LABEL) + '</b><span>' + esc(L.bubble) + '</span></div>' : '') +
      '<p>' + para + '</p></div>' +
      '<button type="button" class="cta" data-act="next">' + esc(L.next) + ICONS.arrow + '</button>' +
      '</section></main></div>';
  }
  function guide(showAnno) {
    var G = S.GUIDE;
    var balls = G.cards.map(function (c, i) {
      var B = GUIDE_BALL[c.icon];
      return '<button type="button" class="gball" data-gi="' + i + '" aria-haspopup="dialog" aria-label="' + (i + 1) + '. ' + esc(c.title) + '">' +
        '<span class="gball-in"><img src="' + B.img + '" alt="" draggable="false"></span></button>';
    }).join('');
    var pops = G.cards.map(function (c, i) {
      var B = GUIDE_BALL[c.icon];
      return '<article class="gpop" data-gp="' + i + '" role="dialog" aria-labelledby="gpt' + i + '" tabindex="-1" hidden style="--c:' + B.color + '">' +
        '<button type="button" class="gpop-x" data-gclose aria-label="關閉"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#1c1c1a" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18"></path></svg></button>' +
        '<h2 id="gpt' + i + '"><span class="gnum">' + (i + 1) + '</span><span class="gtl">' + esc(c.title) + '</span></h2>' +
        '<p>' + esc(c.desc) + '</p><div class="rows">' +
        c.rows.map(function (r) {
          return '<div class="row"><span class="k">' + esc(r[0]) + (r[2] ? '<span class="glv">' + esc(r[2]) + '</span>' : '') + '</span>' +
            '<span class="v">' + esc(r[1]).replace(/\{([^}]+)\}/g, '<span class="ghl">$1</span>') + '</span></div>';
        }).join('') +
        '</div></article>';
    }).join('');
    // 2026-11-25 研究者指定：不使用電商外框、移除標題下的小字說明，保留購物需求提示
    return '<div class="page gpage photo-bg"><div class="bgph" aria-hidden="true"></div><main class="main">' +
      anno(showAnno, '<strong>論文說明</strong><span>' + esc(G.annotation) + '</span>') +
      // 2026-11-26：標題不加白框、直接放在背景上；需求提示改成白底對話框
      '<section class="gintro"><h1>' + esc(G.title) + '</h1>' +
      '<div class="gbubble">' + ICONS.search + '<span>' + esc(S.SEARCH_LONG) + '</span></div></section>' +
      '<section class="gstage" aria-label="' + esc(G.title) + '">' + balls +
        '<div class="gpop-layer" hidden>' + pops + '</div>' +
      '</section>' +
      '<div class="cta-wrap g-cta"><button type="button" class="cta" data-act="next" tabindex="-1" aria-hidden="true"><span>' + esc(G.next) + '</span>' + ICONS.arrow + '</button></div>' +
      '</main></div>';
  }

  function quiz(showAnno, saved) {
    var Q = S.QUIZ;
    var sets = Q.questions.map(function (q) {
      var B = GUIDE_BALL[q.icon];   // 2026-11-26：卡片樣式與指南彈出卡統一
      return '<fieldset class="gcard qcard" data-q="' + q.name + '" style="--c:' + B.color + ';--t:' + B.tint + '"><legend><span class="qball" aria-hidden="true"><img src="' + B.img + '" alt=""></span><span class="lgd-t">' + esc(q.label) + '</span></legend>' +
        '<p>' + esc(q.text).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>') + '</p><div class="opts">' +
        q.options.map(function (o) {
          var chk = saved && saved[q.name] === o[0] ? ' checked' : '';
          return '<label class="opt' + (o[0] === 'unsure' ? ' unsure' : '') + '"><input type="radio" name="' + q.name + '" value="' + o[0] + '"' + chk + '>' + esc(o[1]) + '</label>';
        }).join('') + '</div></fieldset>';
    }).join('');
    // 2026-11-26 研究者指定：小測驗不使用電商外框（無頂部列、紅色促銷列、麵包屑），與選購指南一致
    return '<div class="page"><main class="main">' +
      anno(showAnno, '<strong>論文說明</strong><span>' + esc(Q.annotation) + '</span>') +
      '<section class="intro"><h1>' + esc(Q.title) + '</h1><p>' + esc(Q.intro) + '</p></section>' +
      '<div class="grid3">' + sets + '</div>' +
      '<p class="err" id="quizErr" hidden></p>' +
      '<div class="cta-wrap two"><button type="button" class="cta ghost" data-act="back">' + esc(Q.back) + '</button>' +
      '<button type="button" class="cta" data-act="next">' + esc(Q.next) + ICONS.arrow + '</button></div>' +
      '</main></div>';
  }

  // 換行時不吊字：數字與單位不拆開（2.8 cm、500 g、×2 前的空格），最後兩個字綁在一起，避免最後一行只剩一個字
  function tidy(s) {
    var t = String(s == null ? '' : s).replace(/(\d) (cm|g|mAh|W)\b/g, '$1\u00a0$2').replace(/ ×(?=\d)/g, '\u00a0×');
    var m = t.match(/^([\s\S]*?)(\S{2})$/);
    return m ? esc(m[1]) + '<span class="nw">' + esc(m[2]) + '</span>' : esc(t);
  }
  // explainText：推薦解釋文字（空字串 = 無解釋組）。一般組與永續組只有這段文字不同
  function productCard(p, isRec, explainText) {
    var showExplain = !!explainText;
    var specs = [['電池容量', p.capacity], ['輸出埠', p.ports], ['產品尺寸', p.size], ['輸出功率', p.watt], ['重量', p.weight], ['防水等級', p.ip], ['安全認證', p.cert], ['保固', p.warranty]];
    var r = parseFloat(p.rating) || 0;
    var stars = [0, 1, 2, 3, 4].map(function (i) {
      var f = Math.max(0, Math.min(1, r - i));
      return '<span class="star">' + ICONS.starGrey + '<span class="fill" style="width:' + Math.round(f * 100) + '%">' + ICONS.starGold + '</span></span>';
    }).join('');
    var badge = isRec ? '<div class="pc-badgewrap">' +
      (showExplain ? '<div class="pc-explain"><p>' + esc(explainText) + '</p><i></i></div>' : '') +
      '<span class="pc-badge">' + ICONS.check + esc(S.BADGE_TEXT) + '</span></div>' : '';
    return '<div class="pc">' + (isRec && showExplain ? '<div class="pc-spacer"></div>' : '') +
      '<article class="pc-card"><div class="pc-imgbox">' + badge +
        '<img class="pc-img" src="' + esc(p.img) + '" alt="' + esc(p.title) + '" data-pos="' + p.position + '">' +
      '</div><div class="pc-body"><h3>' + tidy(p.title) + '</h3><div class="pc-specs">' +
        specs.map(function (s) { return '<div class="pc-spec"><span class="l">' + s[0] + '</span><span>' + tidy(s[1]) + '</span></div>'; }).join('') +
      '</div><div class="pc-rate"><span class="stars" role="img" aria-label="評分 ' + esc(p.rating) + '（滿分 5）">' + stars + '</span><b>' + esc(p.rating) + '</b></div>' +
      '<div class="pc-buy"><span class="pc-price">' + esc(p.price) + '</span>' +
      '<button type="button" class="pc-btn" data-act="pick" data-pid="' + p.id + '">加入購物車</button></div>' +
      '</div></article></div>';
  }

  function list(products, explainText, showAnno, condLabel) {
    var recPos = STUDY.REC_POSITION;
    var items = products.map(function (p) {
      var isRec = p.position === recPos;
      var tag = showAnno ? (isRec ? '<span class="pos-tag rec">位置 ' + p.position + '｜AI 推薦商品</span>' : '<span class="pos-tag">位置 ' + p.position + '</span>') : '';
      return '<div class="pwrap' + (showAnno && isRec ? ' ring' : '') + '">' + tag + productCard(p, isRec, explainText || '') + '</div>';
    }).join('');
    return shopShell(S.SEARCH_LONG, '<main class="main list">' +
      '<div class="list-meta"><nav aria-label="導覽路徑">' + crumbHtml('行動電源') + '</nav><span>共 ' + products.length + ' 項商品</span></div>' +
      anno(showAnno, '<strong>目前顯示：' + esc(condLabel) + '</strong><span>橘色虛線框為「AI 推薦」商品（固定於第 2 位）；編號與標註僅供論文說明，正式實驗頁面不顯示。</span>') +
      '<div class="plist">' + items + '</div></main>');
  }

  function multiVal(it, a) {
    var sel = {}; it.options.forEach(function (o) { sel[o[0]] = Number(a[it.id + '_' + o[0]]) === 1; });
    var ok = it.orderKey || it.id + '_order', tk = it.otherTextKey || it.id + '_other_text';
    return { order: String(a[ok] || it.options.map(function (o) { return o[0]; }).join('|')).split('|'), sel: sel, other: a[tk] || '' };
  }
  function qItem(it, val) {
    var req = it.required ? '<span class="req" aria-hidden="true">*</span>' : '';
    var qt = esc(it.text), scnBub = '';
    if (it.scnLink && S.LIST_INTRO && S.LIST_INTRO.bubble) {   // 「購物情境」可點擊查看情境對話框（2026-12-11）
      var lab = (window.UI_TEXT && UI_TEXT.scenarioLabel) || '購物情境';
      qt = qt.replace(esc(lab), '<button type="button" class="lscn" data-qscn="' + it.id + '" aria-expanded="false" aria-controls="qb_' + it.id + '">' + esc(lab) + '</button>');
      scnBub = '<div class="gbubble qbubble" id="qb_' + it.id + '" role="dialog" aria-label="' + esc(lab) + '" hidden><b>' + esc(lab) + '</b><span>' + esc(S.LIST_INTRO.bubble) + '</span></div>';
    }
    var h = '<div class="qitem" data-item="' + it.id + '"><div class="qt" id="t_' + it.id + '">' + qt + req + '</div>' + scnBub;
    if (it.type === 'likert') {
      var n = it.scale.points, cells = '';
      for (var i = 1; i <= n; i++) {
        cells += '<label><input type="radio" name="' + it.id + '" value="' + i + '"' + (String(val) === String(i) ? ' checked' : '') + '>' + i + '</label>';
      }
      h += '<div class="lk" role="radiogroup" aria-labelledby="t_' + it.id + '"><div class="lk-scale" style="grid-template-columns:repeat(' + n + ',1fr)">' + cells + '</div>' +
        '<div class="lk-ends"><span>' + esc(it.scale.left) + '</span><span>' + esc(it.scale.right) + '</span></div></div>';
    } else if (it.type === 'single') {
      h += '<div class="sg opts" role="radiogroup" aria-labelledby="t_' + it.id + '">' + it.options.map(function (o) {
        return '<label class="opt"><input type="radio" name="' + it.id + '" value="' + esc(o[0]) + '"' + (String(val) === String(o[0]) ? ' checked' : '') + '>' + esc(o[1]) + '</label>';
      }).join('') + '</div>';
    } else if (it.type === 'multi') {   // 複選（2026-12-15）：選項順序由 app.js 產生並存在 val.order，重新渲染不會改變
      var sel = val.sel || {}, full = it.max && Object.keys(sel).filter(function (k) { return sel[k]; }).length >= it.max;
      if (it.note) h += '<p class="qnote">' + esc(it.note) + '</p>';
      h += '<div class="sg opts mopts" role="group" aria-labelledby="t_' + it.id + '">' + val.order.map(function (code) {
        var o = it.options.filter(function (x) { return x[0] === code; })[0], on = !!sel[code], off = full && !on;
        return '<label class="opt' + (off ? ' is-off' : '') + '"><input type="checkbox" data-multi="' + it.id + '" value="' + esc(code) + '"' + (on ? ' checked' : '') + (off ? ' disabled' : '') + '>' + esc(o[1]) + '</label>';
      }).join('') + '</div>';
      if (it.otherOpt) h += '<input class="tin mother" type="text" maxlength="200" name="' + (it.otherTextKey || it.id + '_other_text') + '" placeholder="' + esc(it.otherPlaceholder || '請填寫原因') + '" aria-label="其他原因"' + (sel[it.otherOpt] ? '' : ' hidden') + ' value="' + esc(val.other || '') + '">';
    } else if (it.type === 'number') {
      h += '<input class="tin" type="number" inputmode="numeric" name="' + it.id + '" aria-labelledby="t_' + it.id + '"' +
        (it.min != null ? ' min="' + it.min + '"' : '') + (it.max != null ? ' max="' + it.max + '"' : '') + ' value="' + esc(val == null ? '' : val) + '">';
    } else {
      h += '<input class="tin" type="text" maxlength="200" name="' + it.id + '" aria-labelledby="t_' + it.id + '" value="' + esc(val == null ? '' : val) + '">';
    }
    return h + '</div>';
  }

  // 問卷第 4 部分：重現受試者在列表頁看到的「AI推薦」商品卡（與列表頁同一個元件、同組別規格與解釋框）
  // 只供參考，不可點擊；2026-11-26 研究者指定：「加入購物車」按鈕換成「『AI推薦』商品示意圖」標示（四組相同）
  function recPreview(p, explainText) {
    var btn = '<button type="button" class="pc-btn" data-act="pick" data-pid="' + p.id + '">加入購物車</button>';
    var card = productCard(p, true, explainText || '');
    if (card.indexOf(btn) < 0) throw new Error('recPreview: 找不到加入購物車按鈕');
    card = card.replace(btn, '<span class="pc-note">' + esc(S.REC_PREVIEW_NOTE) + '</span>');
    return '<div class="qrec" aria-label="AI推薦商品">' + card + '</div>';
  }
  function questionnaire(T, page, idx, total, answers, allowBack, recHtml) {
    var pct = Math.round((idx / total) * 100);
    var last = idx === total - 1;
    return studyShell('<section class="panel">' +
      '<div class="progress">' + esc(T.qTitle) + '　' + (idx + 1) + ' / ' + total + '<div class="progress-bar"><div style="width:' + pct + '%"></div></div></div>' +
      '<h2>' + esc(page.title) + '</h2>' + (page.instruction ? '<p>' + esc(page.instruction) + '</p>' : '') +
      (recHtml || '') +
      (page.afterCard ? '<p class="q-note">' + esc(page.afterCard) + '</p>' : '') +
      // 2026-12-06：題目不用灰框、也不加分隔線（研究者指定），以留白區隔
      page.items.map(function (it) { return qItem(it, it.type === 'multi' ? multiVal(it, answers) : answers[it.id]); }).join('') +
      '<p class="err" id="qErr" hidden></p>' +
      '<div class="btns">' + (allowBack && idx > 0 ? '<button type="button" class="cta ghost" data-act="prev">' + esc(T.qPrev) + '</button>' : '') +
      '<button type="button" class="cta" data-act="' + (last ? 'submit' : 'next') + '">' + esc(last ? T.qSubmit : T.qNext) + '</button></div>' +
      '</section>');
  }

  function submitting(T, failed, msg) {
    return studyShell('<section class="panel">' +
      (failed ? '<h2>' + esc(T.qSubmitConfirmTitle) + '</h2><p class="err" style="text-align:left">' + esc(T.qSubmitFailed) + '</p>' +
        (msg ? '<p style="font-size:12.5px;color:#8a8a83">' + esc(msg) + '</p>' : '') +
        '<div class="btns"><button type="button" class="cta" data-act="retry">' + esc(T.qRetry) + '</button></div>'
        : '<p class="busy">' + esc(T.qSubmitting) + '</p>') +
      '</section>');
  }

  function complete(T, comment) {
    // comment：前測留言板（null = 不顯示）；{ text, sent } 為已存的留言
    var board = comment ? '<section class="cboard" aria-labelledby="cbTitle"><h2 id="cbTitle">還有什麼想說的嗎?</h2>' +
      '<div class="cb-row"><label for="cbText">歡迎留言：</label><textarea id="cbText" rows="1" maxlength="1000">' + esc(comment.text || '') + '</textarea></div>' +
      '<div class="cb-foot"><span class="cb-msg" id="cbMsg" aria-live="polite">' + (comment.sent ? '已收到您的留言，謝謝！' : '') + '</span>' +
      '<button type="button" class="cb-send" id="cbSend">送出留言</button></div></section>' : '';
    return studyShell('<section class="panel letter done-letter"><h1>' + esc(T.completeTitle) + '</h1>' +
      esc(T.completeBody).split('\n').map(function (t) { return '<p class="para">' + t + '</p>'; }).join('') +
      (T.completeSign ? '<p class="sign">' + esc(T.completeSign) + '</p>' : '') + '</section>' + board);
  }

  function modal(title, body, okText, cancelText, cls) {
    return '<div class="modal-bg' + (cls ? ' ' + cls : '') + '" role="dialog" aria-modal="true" aria-labelledby="mTitle"><div class="modal">' +
      '<h2 id="mTitle">' + esc(title) + '</h2><p>' + body + '</p>' +
      '<div class="btns">' + (cancelText ? '<button type="button" class="cta ghost" data-m="cancel">' + esc(cancelText) + '</button>' : '') +
      '<button type="button" class="cta" data-m="ok">' + esc(okText) + '</button></div></div></div>';
  }

  window.VIEWS = { esc: esc, boldMask: boldMask, pref: pref, tidy: tidy, consent: consent, screening: screening, screenedOut: screenedOut, declined: declined, scenario: scenario, guide: guide, quiz: quiz, listIntro: listIntro, list: list, recPreview: recPreview,
    questionnaire: questionnaire, submitting: submitting, complete: complete, modal: modal };
})();
