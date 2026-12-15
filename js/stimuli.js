/* =========================================================
 * stimuli.js — 正式實驗刺激物（依研究者提供之設計稿逐字轉錄）
 * 來源：ListPage.dc.html、ProductCard.dc.html、Guide.dc.html、Quiz.dc.html
 * ⚠ 正式收案後不得修改；任何修改都要更新 STUDY.STIMULUS_VERSION
 * ========================================================= */
(function () {
  // 所有商品共用欄位
  var COMMON = { price: 'NT$ 990', cert: 'BSMI 商品安全標章', warranty: '一年保固' };

  // 推薦商品（第 2 位 MAVIR）的兩種規格組合
  // A = 匹配：25,000mAh／45W／IPX5；E = 不匹配：25,000mAh／30W／IPX6
  var BUNDLE_A = { capacity: '25000mAh', watt: 'PD 45W', ip: 'IPX5', weight: '500 g' };
  var BUNDLE_E = { capacity: '25000mAh', watt: 'PD 30W', ip: 'IPX6', weight: '500 g' };

  var IMGS = [   // 研究者 2026-11-25 提供，已去除多餘白邊、統一為正方形白底
    'assets/products/p1_kelno.jpg',
    'assets/products/p2_mavir.jpg',
    'assets/products/p3_zolin.jpg',
    'assets/products/p4_renqo.jpg',
    'assets/products/p5_odrin.jpg',
    'assets/products/p6_tamse.jpg'
  ];

  function buildProducts(match) {
    var list = [
      { id: 'P1_KELNO', title: '【KELNO 凱諾】行動電源 LED電量顯示 霧面質感 台灣公司貨', capacity: '20000mAh', ports: 'USB-C ×2、USB-A ×1', size: '14.8 × 7.2 × 2.6 cm', watt: 'PD 45W', weight: '450 g', ip: 'IPX5', rating: '4.7' },
      Object.assign({ id: 'P2_MAVIR', title: 'MAVIR 行動電源 Type-C輸入 簡約機身 附充電線', ports: 'USB-C ×2、USB-A ×1', size: '15.2 × 7.4 × 2.8 cm', rating: '4.7' }, match ? BUNDLE_A : BUNDLE_E),
      { id: 'P3_ZOLIN', title: '【ZOLIN】行動電源 數位電量顯示 金屬質感 原廠公司貨', capacity: '25000mAh', ports: 'USB-C ×1、USB-A ×2', size: '15.4 × 7.5 × 2.9 cm', watt: 'PD 30W', weight: '475 g', ip: 'IPX4', rating: '4.7' },
      { id: 'P4_RENQO', title: 'RENQO 任可行動電源 簡約設計 附收納袋 台灣出貨', capacity: '26800mAh', ports: 'USB-C ×2、USB-A ×1', size: '15.6 × 7.6 × 2.9 cm', watt: 'PD 22.5W', weight: '510 g', ip: 'IPX4', rating: '4.7' },
      { id: 'P5_ODRIN', title: '【ODRIN 奧德林】行動電源 LED電量指示 圓角握感 現貨速出', capacity: '20000mAh', ports: 'USB-C ×2、USB-A ×1', size: '14.9 × 7.2 × 2.7 cm', watt: 'PD 45W', weight: '440 g', ip: 'IPX6', rating: '4.7' },
      // 第 6 位：三項需求規格與 A 相同（所有條件皆符合）
      Object.assign({ id: 'P6_TAMSE', title: 'TAMSE 坦姆斯 行動電源 經典款 Type-C輸入 附充電線', ports: 'USB-C ×2、USB-A ×1', size: '15.2 × 7.4 × 2.8 cm', rating: '4.7' }, BUNDLE_A, { weight: '500 g' })
    ];
    return list.map(function (p, i) {
      return Object.assign({}, COMMON, p, { img: IMGS[i], position: i + 1 });
    });
  }

  window.STIMULI = {
    buildProducts: buildProducts,
    // 購物情境中以粗體顯示的詞（2026-12-11 研究者指定）
    SCENARIO_BOLD: ['多天', '電量夠大', '應付雨天', '高功率快速充電'],
    // 購物情境（研究者提供之正式文字）
    SCENARIO: '最近購物平台正舉辦行動電源均一價優惠活動，所有商品售價皆為 NT$990。你想買一個行動電源作為朋友的禮物。你的朋友常到郊區露營、進行多天的戶外旅遊，希望行動電源電量夠大、可應付雨天的防水能力，並有高功率快速充電能力。',
    // 2026-12-06 新增：小測驗通過後、商品列表前的一頁說明
    // text 為完整句子；chunks 是同一句切成的詞組，換行只會發生在詞組之間（不拆開詞、不吊字）
    LIST_INTRO: { bubble: '你的朋友常到郊區露營、進行多天的戶外旅遊，希望行動電源電量夠大、可應付雨天的防水能力，並有高功率快速充電能力。',   // 2026-12-11：取自購物情境原文
      text: '接下來，請依照前述購物情境瀏覽六款行動電源，並選擇一款您會購買送給朋友的商品。', next: '開始瀏覽',
      chunks: ['接下來，', '請依照前述購物情境', '瀏覽六款行動電源，', '並選擇一款', '您會購買送給朋友的商品。'] },
    // 推薦解釋文字（2026-12-15 研究者指定）：一般組與永續組唯一的差異；兩組其餘呈現完全相同
    EXPLANATIONS: {
      general: '推薦依據：受歡迎、高評價（4 星以上）、退貨率低。',
      sustainability: '推薦依據：較環保（再生材料外殼、低碳製造）。'
    },
    EXPLANATION_TEXT_OLD: 'AI 依據評分 4 星以上、退貨率低條件推薦此商品',   // S1.x（2×2 前測）使用，僅供紀錄
    BADGE_TEXT: 'AI 推薦',
    REC_PREVIEW_NOTE: '「AI推薦」商品示意圖',   // 2026-11-26：問卷第 4 部分商品卡上，取代「加入購物車」按鈕的標示
    // 搜尋框文字（設計稿：選購指南、列表頁為長句；小測驗頁為「行動電源」）
    SEARCH_LONG: '能撐多天戶外的電量、可應付雨天的防水能力，並有高功率快速充電能力的行動電源',
    SEARCH_SHORT: '行動電源',
    PROMO_TITLE: '行動電源均一價',
    PROMO_SUB: '本專區商品一律 NT$ 990',
    LOGO: '樂選購',

    // 選購指南（Guide.dc.html）
    GUIDE: {
      title: '行動電源選購指南',
      intro: '挑選行動電源前，先了解以下規格代表的意義，以便比較不同商品。',
      cards: [
        { icon: 'battery', title: '電池容量', desc: '容量越大，可充電的次數通常越多。', rows: [
          ['10,000mAh', '約可為手機充電 2 次'], ['20,000mAh', '約 4 次'], ['25,000mAh 以上', '約 5 次以上，較適合{多天戶外旅遊}']] },   // {…}：以該卡顏色畫底線（2026-12-11）
        { icon: 'bolt', title: '輸出功率', desc: '功率（W）越高，通常可提供越快的充電速度。', rows: [
          ['30W以下', '一般至中等充電功率'], ['45W 以上', '高功率快速充電']] },
        { icon: 'drop', title: '防水等級', desc: '了解不同等級的防水能力。', rows: [   // 第 3 欄：等級小標章（2026-12-11）
          ['IPX4', '防潑濺，可抵擋少量水花', '較弱'], ['IPX5', '可抵擋各方向噴水，{可應付雨天}', '中等'], ['IPX6 以上', '可抵擋較強水流', '較強']] }
      ],
      next: '我已經準備好了！',   // 2026-11-26 研究者指定（原為「我已了解，進入小測驗」）；三顆球都點開過才出現
      annotation: '不設最短停留時間，系統記錄本頁停留秒數；進入商品列表後無法返回本頁。此說明列於正式實驗頁面不顯示。'
    },

    // 小測驗（Quiz.dc.html）— 選項依原題順序排列
    QUIZ: {
      title: '選購指南小測驗',
      intro: '根據剛剛的選購指南回答下列問題。',
      questions: [
        { name: 'q1', icon: 'battery', label: '第 1 題', text: '下列哪一種規格的電池容量最大？（單選）', correct: '25000',
          options: [['10000', '10,000mAh'], ['20000', '20,000mAh'], ['25000', '25,000mAh'], ['unsure', '不確定']] },
        { name: 'q2', icon: 'bolt', label: '第 2 題', text: '下列哪一種規格標示的最大輸出功率（快充能力）最高？（單選）', correct: '45',
          options: [['45', 'PD 45W'], ['20', 'PD 20W'], ['30', 'PD 30W'], ['unsure', '不確定']] },
        { name: 'q3', icon: 'drop', label: '第 3 題', text: '下列哪一項防水等級具有**較強**的防水能力？（單選）'   /* **…** 顯示為粗體 */, correct: 'ipx6',
          options: [['ipx4', 'IPX4'], ['ipx6', 'IPX6'], ['ipx5', 'IPX5'], ['unsure', '不確定']] }
      ],
      next: '送出，開始選購',
      back: '返回選購指南',   // 2026-11-30 新增：回去再看一次指南（已作答的選項會保留）
      annotation: '正確答案：第 1 題 25,000mAh、第 2 題 PD 45W、第 3 題 IPX6；選項依原題順序排列。作答後進入商品列表頁。此說明列於正式實驗頁面不顯示。'
    }
  };
})();
