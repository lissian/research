/* =========================================================
 * questionnaire.js — 問卷設定
 * 題目文字依研究者 2026-11-25 提供之正式題項逐字放入。
 * 標示 TBC（To Be Confirmed）者為研究者未指定、暫定的設定，正式收案前必須確認：
 *   TBC-1 李克特量表兩端標籤
 *   TBC-2 「每天花在網路上的時間」兩題的中間區間
 *   TBC-3 年齡區間
 *   TBC-4 品牌題（CV_BC）是否為七點量表
 * 任何修改都要更新 config.js 的 QUESTIONNAIRE_VERSION。
 *
 * 支援的題型：
 *   likert  — 李克特量表：需要 scale（點數、兩端標籤）
 *   single  — 單選：需要 options [[資料值, 顯示文字], ...]
 *   number  — 數字輸入：可設 min / max
 *   text    — 簡短文字輸入
 *   multi   — 複選：options [[固定識別碼, 顯示文字], ...]、min／max（可選數量）、shuffle（隨機排列，fixedLast 內的選項固定在最後）、
 *             otherOpt（勾選後需填寫原因的選項）。資料存成 <id>_<識別碼>＝0/1、<id>_other_text、<id>_order（實際顯示順序）
 * 其他欄位：id（資料欄位名稱）、required（必填）、reverse（反向題，只做標記，資料存原始分數）
 * ========================================================= */
(function () {
  // TBC-1：七點量表，1 = 非常不同意、7 = 非常同意（兩端標籤為暫定）
  var L7 = { points: 7, left: '非常不同意', right: '非常同意' };

  // TBC-2：研究者指定兩端為「從不」與「3 小時以上」，中間區間為暫定
  var TIME = [['1', '從不'], ['2', '未滿 30 分鐘'], ['3', '30 分鐘～未滿 1 小時'], ['4', '1 小時～未滿 2 小時'], ['5', '2 小時～未滿 3 小時'], ['6', '3 小時以上']];

  // TBC-3：年齡區間為暫定（篩選題已排除未滿 18 歲者）
  var AGE = [['1', '18～24 歲'], ['2', '25～34 歲'], ['3', '35～44 歲'], ['4', '45～54 歲'], ['5', '55 歲以上']];

  function lk(id, text, extra) { return Object.assign({ id: id, type: 'likert', text: text, required: true, scale: L7 }, extra || {}); }

  // 篩選題（研究者提供之正式題目）：任一題答「否」即結束
  window.SCREENING = [
    { id: 'SCR_age', type: 'single', text: '您是否已年滿 18 歲？（單選）', required: true, options: [['1', '是。'], ['0', '否。']], pass: '1' },
    { id: 'SCR_shop', type: 'single', text: '您是否曾有網路購物的經驗？（單選）', required: true, options: [['1', '是。'], ['0', '否。']], pass: '1' }
  ];

  // 問卷順序：感知透明度 → 感知自主性 → 選擇信心 → 助推效果（推薦採納）→ 操弄檢核 → 控制變數 → 基本資料
  // 頁面標題刻意不寫構念名稱（避免受試者猜到研究假設），只標「第 N 部分」
  window.QUESTIONNAIRE = {
    placeholder: false,
    pendingConfirm: ['TBC-1 量表兩端標籤', 'TBC-2 上網時間區間', 'TBC-3 年齡區間', 'TBC-4 品牌題量尺'],
    pages: [
      // 2026-11-30 研究者修改 PT1–PT3 題目文字
      { id: 'pg_pt', construct: '感知透明度', title: '第 1 部分', instruction: '', items: [
        lk('PT1', '我了解商品列表中被標示為「AI 推薦」的商品為何受到推薦。'),
        lk('PT2', '我了解平台在推薦該「AI 推薦」商品時考量了哪些因素。'),
        lk('PT3', '對我而言，理解該商品受到「AI 推薦」的原因是容易的。')
      ] },
      { id: 'pg_pa', construct: '感知自主性', title: '第 2 部分', instruction: '', items: [
        lk('PA1', '剛剛購物過程中，我能依個人判斷，自由選擇商品。'),
        lk('PA2', '剛剛的商品選擇，是出於我自己的意願。'),
        lk('PA3', '我認為最終選擇哪一項商品，是由我自己作主。'),
        lk('PA4', '剛剛購物過程中，我覺得自己在做出選擇時受到控制。', { reverse: true })
      ] },
      { id: 'pg_cc', construct: '選擇信心', title: '第 3 部分', instruction: '', items: [
        lk('CC1', '我有信心，在網站提供的商品中，選出了最符合朋友需求的商品。'),
        lk('CC2', '我選擇的商品顯然是網站中最適合我朋友的行動電源。'),
        lk('CC3', '如果需要再次選擇，我仍會選擇相同的行動電源給我朋友。')
      ] },
      // showRecCard：題目上方顯示該受試者組別看到的「AI推薦」商品卡（2026-11-26 研究者指定）
      { id: 'pg_pi', construct: '助推效果（推薦採納）', title: '第 4 部分', instruction: '', showRecCard: true, afterCard: '以下問題請針對「商品列表中被標示為 AI 推薦的商品」回答。',   // afterCard：2026-12-06 新增，顯示在商品卡下方、第一題之前
        items: [
        lk('PI1', '我購買這項「AI推薦」商品的意願很高。'),
        lk('PI2', '我購買這項「AI推薦」商品的可能性很高。'),
        lk('PI3', '如果有機會，我會購買這項「AI推薦」商品。')
      ] },
      { id: 'pg_mc', construct: '操弄檢核', title: '第 5 部分', instruction: '', items: [
        { id: 'MC1', type: 'single', text: '該推薦標章上方是否附有推薦原因的說明？', required: true, options: [['1', '有說明'], ['2', '無說明'], ['3', '不確定']] },
        lk('MC2', '被標示「AI推薦」的商品（可查看前一頁）符合購物情境所述之需求。', { scnLink: true }),   // 2026-12-11 研究者修改；「購物情境」可點擊查看情境對話框
        // 2026-12-15 新增：商品選擇理由（六組皆顯示）。前五項每位受試者隨機排列、「其他」固定最後；至少 1 項、至多 3 項
        { id: 'REASON', type: 'multi', construct: '商品選擇理由', text: '請問您剛剛選擇該項商品的主要考量因素為何？（至多三項）', required: true,   /* 2026-12-16 研究者縮短：作答說明併入題目 */
          min: 1, max: 3, shuffle: true, fixedLast: ['other'], otherOpt: 'other',
          options: [['spec', '商品規格（如電池容量、充電功率、防水能力）'], ['look', '商品外觀'], ['pop', '商品受歡迎程度與評價'], ['eco', '商品環保特性'], ['ai', 'AI 推薦'], ['other', '其他']] },
        lk('MC3', '我注意到有其他未被標示「AI推薦」的商品，比被推薦的商品更能滿足購物情境所述的所有需求。')
      ] },
      { id: 'pg_cv', construct: '控制變數', title: '第 6 部分', instruction: '', items: [
        lk('CV_PK', '與一般人相比，我對行動電源相當了解。'),
        lk('AC1', '為確認您有閱讀題目，這一題請選擇「2」。', { attention: '2' }),   // 注意力檢核（第 6 部分第 2 題）：2026-12-05 改為正確答案 = 2（避開量表兩端）
        lk('CV_BC', '我在剛剛的商品選擇過程中，有將品牌納入考量。'),   // 2026-12-15 取代 CV_BF（題意改變，改用新變數名稱，舊資料的 CV_BF 欄位保留不覆寫）；TBC-4
        { id: 'CV_OWN', type: 'single', text: '您是否曾經自己購買過行動電源？', required: true, options: [['1', '是'], ['0', '否']] },   // 2026-12-05 新增
        { id: 'CV_TS', type: 'single', text: '我每天平均花在網路上搜尋商品資訊的時間。', required: true, options: TIME },
        { id: 'CV_TB', type: 'single', text: '我每天平均花在網路上實際購物的時間。', required: true, options: TIME }
      ] },
      { id: 'pg_demo', construct: '基本資料', title: '第 7 部分', instruction: '', items: [
        { id: 'DEM_gender', type: 'single', text: '性別', required: true, options: [['1', '生理男'], ['2', '生理女']] },
        { id: 'DEM_age', type: 'single', text: '年齡', required: true, options: AGE }
      ] }
    ]
  };

  // 先前版本有、但這次正式題項沒有列出的佔位題 —— 暫時停用（不顯示、不收資料），保留在此待研究者確認是否刪除
  window.QUESTIONNAIRE_DISABLED = [
    { id: 'PK2', note: '產品知識第 2 題（正式題項只有 1 題）' },
    { id: 'PK3', note: '產品知識第 3 題（正式題項只有 1 題）' },
    { id: 'DEM_other', note: '其他控制變數文字題' }
  ];
})();

/* 既有購物偏好（2026-12-16 新增）：放在篩選題之後、購物情境之前；六組相同，與問卷第 5 部分的 REASON 分開記錄。
 * 欄位：Pre_Specification … Pre_Other（0/1，依固定識別碼）、Pre_Other_Text、Pre_Order（實際顯示順序） */
window.PRE_PREF = { id: 'Pre', type: 'multi', construct: '既有購物偏好', text: '平常購買行動電源時重視什麼？（最多選擇三項）', required: true,
  min: 1, max: 3, shuffle: true, fixedLast: ['Other'], otherOpt: 'Other', otherTextKey: 'Pre_Other_Text', orderKey: 'Pre_Order', otherPlaceholder: '請填寫其他因素',
  options: [['Specification', '商品規格（如電池容量、充電功率等）'], ['Appearance', '商品外觀'], ['Popularity', '受歡迎程度／評價'], ['Environmental', '環保特性'],
            ['Brand', '品牌'], ['Price', '商品價格'], ['Other', '其他']] };
