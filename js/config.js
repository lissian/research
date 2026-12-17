/* =========================================================
 * config.js — 研究設定（第一階段）
 * 這個檔案只放「設定值」，不放實驗刺激物內容。
 * 正式收案前，版本字串必須鎖定，之後不可再改。
 * ========================================================= */
window.STUDY = {
  STUDY_ID: 'powerbank-ai-rec',

  // 研究階段：'pilot'（前測）或 'formal'（正式）。研究者測試模式一律記為 'test'。
  STUDY_PHASE: 'pilot',
  // 前測留言板（完成頁）：只在 STUDY_PHASE 為 'pilot' 時顯示；正式收案改成 'formal' 後自動隱藏（2026-12-15）
  PILOT_COMMENT: true,
  // Events 工作表只記這些重點事件（2026-12-15 研究者要求精簡；約每人 8–12 列）。
  // 停留時間、指南瀏覽、版面切換等指標已彙整在 Participants，不受影響。想恢復全部記錄：把這行改成 EVENTS_KEEP: null
  EVENTS_KEEP: ['consent', 'screening_submit', 'quiz_attempt', 'assigned', 'listintro_scenario_open', 'add_to_cart', 'cart_continue_shopping',
    'order_confirm', 'q_scenario_open', 'questionnaire_submit_success', 'questionnaire_submit_fail', 'pilot_comment'],

  // 版本字串：任何刺激物或問卷變動都必須改版本號
  STIMULUS_VERSION: 'S2.0-draft-20261215', // S2.0：3×2 設計（新增永續解釋 G5、G6；一般解釋文字改為「推薦依據：…」）；S1.x 為 2×2 前測
  QUESTIONNAIRE_VERSION: 'Q2.3-draft-20261216', // Q2.3：Pre／REASON 的「商品規格」選項加註「如電池容量…」； Q2.2：購物情境前新增既有購物偏好題（Pre_*）； Q2.1：REASON 題目縮短為「…為何？（至多三項）」； 待確認項目確認後改為正式版號；Q2.0：新增 REASON 複選題、品牌題改為 CV_BC；Q1.x 見 CHANGELOG

  // 3×2 組別定義（2026-12-15 由 2×2 擴充；G1–G4 編號與對應不變，新增 G5、G6 永續解釋組）
  // explanation：0=無解釋框、1=有解釋框（沿用舊欄位）；match：0=不匹配、1=匹配（沿用舊欄位）
  // explanation_cond：none / general / sustainability；match_cond：match / mismatch（新欄位）
  GROUPS: {
    G1: { explanation: 0, match: 1, explanation_cond: 'none', match_cond: 'match' },
    G2: { explanation: 0, match: 0, explanation_cond: 'none', match_cond: 'mismatch' },
    G3: { explanation: 1, match: 1, explanation_cond: 'general', match_cond: 'match' },
    G4: { explanation: 1, match: 0, explanation_cond: 'general', match_cond: 'mismatch' },
    G5: { explanation: 1, match: 1, explanation_cond: 'sustainability', match_cond: 'match' },
    G6: { explanation: 1, match: 0, explanation_cond: 'sustainability', match_cond: 'mismatch' }
  },

  // AI 推薦商品固定位置（1 起算）
  REC_POSITION: 2,

  // 流程順序（狀態機依此前進，不可倒退）
  STEPS: ['consent', 'screening', 'scenario', 'guide', 'quiz', 'list', 'questionnaire', 'complete'],
  // 組別在「通過小測驗」後才分派（研究者 2026-11-21 指定）

  // 小測驗每題都必須作答（可選「不確定」）；未全部答對者回到選購指南重讀，直到通過
  QUIZ_REQUIRED: true,
  // 小測驗結果只顯示「是否全部答對」，不顯示哪一題錯（避免直接洩漏答案）— 【待研究者確認】
  QUIZ_SHOW_WHICH_WRONG: false,

  // 問卷內是否允許回上一頁（僅限問卷分頁之間）— 【待研究者確認】
  QUESTIONNAIRE_ALLOW_BACK: true,

  // 瀏覽器端暫存的鍵名（改版時更換可避免舊資料干擾）
  STORAGE_KEY: 'pbx_state_v1',
  OUTBOX_KEY: 'pbx_outbox_v1',
  TESTCFG_KEY: 'pbx_testcfg_v1',

  // 正式後端（Google Apps Script 網頁應用程式網址，2026-12-09 部署）。
  // 留空 = 使用模擬後端（資料只存在本機瀏覽器）。網址加 ?mock=1 也可強制使用模擬後端。
  API_URL: 'https://script.google.com/macros/s/AKfycbyhm0RcIjiP0CCPxJenKIv9zOx9WCKLzdYLyz-pEH8RK1dsQbiS_lz2c0x-L3zzdw2a/exec'
};

/* 系統介面文字（非實驗刺激物）。
 * 這些是為了讓網站能運作而新增的提示語，請研究者逐條確認或修改。
 * 標示【待補】者為研究內容，必須由研究者提供正式版本。 */
window.UI_TEXT = {
  // 問卷開頭（研究者 2026-11-25 提供之正式文字）
  consentTitle: '',
  consentGreeting: '親愛的先生/女士您好：',
  consentBody: '感謝您抽空參與本研究。本問卷將請您閱讀一段購物情境、瀏覽商品資訊並選擇商品，再回答您對此次購物過程的感受。\n本問卷採匿名方式，僅供學術用途，不對外公開。參與完全出於自願，您可以選擇不參與，或於填答過程中停止作答。\n除另有說明的知識理解題外，其他問題沒有標準答案，請依照您的實際想法回答即可。您的寶貴意見將對本研究有極大貢獻，由衷感謝您的熱心支持與協助！',
  // 2026-12-05 新增：首頁標示填答條件（與篩選題一致）
  consentReqTitle: '填答條件',
  consentReqs: ['年滿 18 歲', '曾有網路購物的經驗'],
  consentClosing: '敬祝 平安順心',
  consentSign: '國立成功大學電信管理所\n指導教授：蔡欣怡 博士\n研究生：李思嫺 敬上\n聯絡信箱：r96141027@gs.ncku.edu.tw',
  consentAgree: '我已閱讀並同意參與',
  consentDecline: '我不同意',
  declinedTitle: '感謝您的閱讀',
  declinedBody: '',

  screeningTitle: '基本條件確認',
  screenedOutTitle: '問卷結束',
  screenedOutBody: '問卷結束，感謝填寫。',

  scenarioTitle: '購物情境',
  scenarioNext: '下一步',
  scenarioLabel: '購物情境',
  scenarioDone: '已了解，進行下一步',
  scenarioSoundOn: '[ 聲音：開 ]',
  scenarioSoundOff: '[ 聲音：關 ]',

  quizIncomplete: '請完成所有題目後再送出。',
  quizPassTitle: '測驗結果',
  quizPassBody: '全部答對！接下來請開始選購。',
  quizPassOk: '開始選購',
  quizFailTitle: '測驗結果',
  quizFailBody: '尚未全部答對。請重新閱讀選購指南後再作答一次。',
  quizFailWhich: '答錯的題目：',
  quizFailOk: '重新閱讀選購指南',

  cartTitle: '已加入購物車',   // 2026-11-26 研究者指定（原為「購物車」）
  cartBody: '已加入購物車：',
  cartOk: '確認送出訂單',
  cartCancel: '刪除商品',   // 2026-11-26 研究者指定（原為「繼續選購」）；資料事件名稱仍為 cart_continue_shopping

  qTitle: '研究問卷',
  qNext: '下一頁',
  qPrev: '上一頁',
  qSubmit: '送出問卷',
  qIncomplete: '尚有題目未作答，請完成標示的題目。',
  qSubmitConfirmTitle: '確認送出',
  qSubmitConfirmBody: '送出後將無法修改答案，確定要送出嗎？',
  qSubmitConfirmOk: '確定送出',
  qSubmitConfirmCancel: '再檢查一下',
  qSubmitting: '資料儲存中，請勿關閉或重新整理頁面……',
  qSubmitFailed: '資料尚未成功儲存。您的答案已保留在此裝置上，請確認網路連線後按「重新送出」。',
  qRetry: '重新送出',

  // 問卷結束說明（研究者 2026-11-25 提供之正式文字）
  completeTitle: '感謝您完成本問卷！',
  completeSign: '國立成功大學電信管理所\n李思嫺敬上',
  completeBody: '本研究使用模擬購物情境，頁面中的平台、品牌與推薦標章均為研究用途而設計。研究旨在了解推薦資訊的呈現方式如何影響商品選擇，以及消費者在決策過程中的感受。\n感謝您提供寶貴的意見與協助。\n問卷填答完畢，再次感謝您的幫忙。',

  noBack: '本研究無法返回上一頁，請依畫面指示繼續。'
};

/* 瀏覽器儲存的安全包裝：部分瀏覽器（無痕模式、內嵌預覽框）會停用 localStorage 或丟出錯誤，
 * 這時改存在記憶體中，網站仍可正常完成流程（但重新整理後無法續填）。 */
window.SafeStore = (function () {
  var mem = {}, ok = false;
  try { localStorage.setItem('__pbx_t', '1'); localStorage.removeItem('__pbx_t'); ok = true; } catch (e) { ok = false; }
  return {
    available: ok,
    get: function (k) { if (ok) { try { return localStorage.getItem(k); } catch (e) {} } return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; },
    set: function (k, v) { mem[k] = String(v); if (ok) { try { localStorage.setItem(k, v); } catch (e) {} } },
    remove: function (k) { delete mem[k]; if (ok) { try { localStorage.removeItem(k); } catch (e) {} } }
  };
})();
