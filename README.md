# 行動電源 AI 推薦實驗網站（碩士論文）— 交接說明

> 交接日期：2026-12-06（台北時間）　版本：**v15.14**
> 研究者：李思嫺（國立成功大學電信管理所，指導教授 蔡欣怡 博士）
> 本資料夾即為**完整原始碼**，不依賴任何聊天室即可執行。
> 另見 `DESIGN.md`（設計規格與**不可更改項目**）、`CHANGELOG.md`（修改紀錄與**尚未解決的問題**）。

---

## 給接手的 AI／開發者：請先讀這段

1. **不要重新設計、簡化或重構。** 研究者明確要求維持現狀；任何修改只做被要求的那一點，其餘一律不動。
2. **不得自行修改實驗刺激物與問卷文字**（商品、規格、推薦標章／解釋、情境、選購指南、小測驗、說明頁、題目、量尺、選項）。研究者沒提到的既有項目，**不可刪除**，要先問。
3. 研究者不熟程式：每次修改請用中文說明「改了哪個檔案、怎麼驗證」；**未實測的功能不得宣稱可用**。
4. 改動後用 `tools/` 的測試腳本跑四組完整流程（見第七節），並在 `CHANGELOG.md` 新增一列、必要時更新 `DESIGN.md`。
5. 必讀：`DESIGN.md` 第 1 節「不可任意更改的設計與功能」。
6. 四組畫面除了研究操弄（第 2 位商品規格、推薦解釋框）之外**必須完全相同**；新增的任何效果都要四組一致。

---

## 一、這是什麼

2×2 受試者間實驗的模擬電商網站：受試者閱讀情境、看選購指南、通過小測驗後被隨機分到四組之一，從 6 款行動電源中選一款「送給朋友」，再填問卷。

| 組別 | 推薦解釋 | 推薦匹配 | 第 2 位 MAVIR 規格 |
|---|---|---|---|
| G1 | 無 | 匹配 | 25,000mAh／PD 45W／IPX5 |
| G2 | 無 | 不匹配 | 25,000mAh／PD 30W／IPX6 |
| G3 | 有 | 匹配 | 25,000mAh／PD 45W／IPX5 |
| G4 | 有 | 不匹配 | 25,000mAh／PD 30W／IPX6 |

- 四組第 2 位都有「AI 推薦」標章（藍色膠囊，帶漣漪動畫）。
- 有解釋組（G3、G4）在標章上方多一個說明框：「AI 依據評分 4 星以上、退貨率低條件推薦此商品」（也帶漣漪動畫）。
- 受試者需求（情境）：能撐多天戶外的電量、可應付雨天的防水能力、高功率快速充電能力。

## 二、技術框架

- **純 HTML + CSS + 原生 JavaScript（ES5 風格）**：無框架、無建置工具、**無 npm 套件、無 package.json**（沒有任何套件依賴需要安裝）。
- 單頁式（SPA）：只有 `index.html`，頁面由 JS 依「狀態」繪製。
- 動畫：CSS 動畫＋自寫的 2D 物理（`js/guideballs.js`），無動畫函式庫。
- 音效：全部以 Web Audio 即時合成，**沒有音檔**。
- 資料：第一階段只存在受試者瀏覽器（localStorage，透過 `SafeStore` 包裝；被停用時改存記憶體）。**尚未連接 Google Sheets**。
- 正式架構（v16 起）：GitHub Pages（前端）＋ Google Apps Script（後端、分派、驗證，程式碼在 `backend/Code.gs`）＋ Google Sheets（資料，研究者學校帳號）。網址設定在 `js/config.js` 的 `API_URL`。claude.ai 預覽網址不能連外，會自動使用模擬後端。

### 唯一的外部依賴
| 依賴 | 用途 | 無法連線時 |
|---|---|---|
| Google Fonts：Noto Sans TC（300/400/500/700）、IBM Plex Mono（400/500） | 字體（`index.html` 的 `<link>`） | 自動改用系統字體（PingFang TC／微軟正黑體／等寬字），功能不受影響，外觀略有差異 |

沒有其他 CDN、套件或 API。

## 三、檔案架構

```
experiment-site/
├─ index.html              唯一入口；meta（viewport-fit=cover 等）、字體、JS 載入順序
├─ css/style.css           全部樣式（電腦版＋手機版 ≤640px App 式排版；檔案末段為依日期追加的區塊，越後面優先）
├─ js/config.js            研究設定 STUDY、所有介面文字 UI_TEXT、SafeStore（安全儲存）
├─ js/stimuli.js           實驗刺激物：6 款商品、規格組合、標章／解釋、情境、選購指南、小測驗、列表說明頁
├─ js/questionnaire.js     篩選題 SCREENING、正式問卷 QUESTIONNAIRE（7 頁 25 題）、停用題 QUESTIONNAIRE_DISABLED
├─ js/api.js               資料介面（目前為 MockApi；第二階段換成 Apps Script，方法名稱不變）
├─ js/views.js             各頁 HTML 產生函式（只管畫面）
├─ js/confetti.js          完成頁彩帶＋拉炮音效
├─ js/sfx.js               介面音效：點球「叮」、小測驗答對／答錯
├─ js/guideballs.js        選購指南：三顆球落下的物理動畫＋撞擊「啵」聲
├─ js/app.js               流程狀態機、續填、上一頁攔截、待送佇列、打字機、指南互動與手勢、版面紀錄、研究者測試面板
├─ assets/products/        6 張商品圖（已裁白邊、統一 640×640 白底正方形）
├─ assets/guide/           指南三顆球（battery／bolt／drop.svg，研究者提供）＋點擊示意手指 hand.svg
├─ assets/cursor/          電腦版遊戲風格游標（arrow 一般、pointer 可點處；svg＋png 備援）
├─ assets/_originals/      研究者提供的原始商品圖（網站不使用，僅供日後重新處理）
├─ docs/codebook.csv       SPSS 編碼簿（由 questionnaire.js 產生）
├─ docs/design-reference/  最早的設計稿原始檔與情境頁風格參考圖（對照用，網站不使用）
├─ tools/                  測試與產生編碼簿的腳本（開發用，網站不需要）
└─ README.md／DESIGN.md／CHANGELOG.md
```

`js/` 載入順序不可調換：config → stimuli → questionnaire → api → views → confetti → sfx → guideballs → app。

### 研究者自己改文字的位置
| 要改的內容 | 檔案／變數 |
|---|---|
| 同意書（含「填答條件」）、結束頁、各種按鈕與提示文字、購物車視窗文字 | `js/config.js` 的 `UI_TEXT`（填答條件：`consentReqs`） |
| 情境、選購指南、小測驗、商品資訊、標章與解釋、列表說明頁（`LIST_INTRO`）、問卷示意卡標示（`REC_PREVIEW_NOTE`） | `js/stimuli.js` |
| 篩選題、問卷題目、量尺、選項、第 4 部分說明句（`afterCard`） | `js/questionnaire.js` |

只改引號內文字；保留單引號與逗號；文字內不要用半形單引號。改刺激物或問卷後要更新 `config.js` 的版本字串，並重新產生編碼簿。
`LIST_INTRO` 若改了 `text`，`chunks`（同一句切成的詞組）也要一起改，且串起來必須等於 `text`，否則會退回一般換行。

## 四、安裝與執行

**不需要安裝任何東西。**

- 方法 A：直接用瀏覽器開啟 `index.html`（Chrome／Edge／Safari 皆可）。
- 方法 B（建議，較接近正式環境）：在資料夾內執行 `python3 -m http.server 8000`，開 `http://localhost:8000`。
- 部署（第二階段）：整個資料夾放上 GitHub Repository，開啟 GitHub Pages 即可（純靜態檔）。`tools/`、`assets/_originals/`、`docs/` 可不上傳。

網站執行只需要：`index.html`、`css/`、`js/`、`assets/products/`、`assets/guide/`、`assets/cursor/`。

### 研究者測試模式
開啟方式（任一）：
1. 網址加 `?test=1`（可再加 `&group=G1`～`G4`）。
2. 網址加 `#test`（部分預覽環境只能用這個）。
3. **手機無法改網址時**：在任一頁 3 秒內連點頁面大標題 5 下 → 自動重新載入並開啟（會記在這台裝置，直到按「關閉測試模式」）。

面板（電腦在右下、手機在右上）功能：下次分派組別、顯示論文標註、模擬送出失敗、重置受試者、跳至任一步驟、下載模擬 CSV／JSON、清除模擬資料庫、關閉測試模式。測試資料記為 `study_phase = test`。

### 預覽網址（claude.ai Artifact）
https://claude.ai/artifact/AqmSXHKZz4uicJkBrp16qj
- 交接時版本 `1796540477-b942`，**25 個網站檔案 SHA-256 與本資料夾完全相同**（2026-12-06 核對）。
- 研究者已將分享設為「知道連結的任何人」，不需 Claude 帳號即可開啟（供指導教授檢視）。
- 這只是預覽，**不是給受試者的正式網址**；資料只存在各自瀏覽器。
- 綁定研究者的 claude.ai 帳號：新聊天室若要更新同一網址，需由研究者在新聊天室中提供此網址並重新發布。

## 五、流程（狀態機，只能前進）

```
consent（問卷開頭＋填答條件＋同意）
 → screening（2 題篩選，任一「否」→ screened_out）
 → scenario（打字機情境）
 → guide（選購指南：三顆球落下，三顆都點開才出現「我已經準備好了！」）
 → quiz（3 題；可按「返回選購指南」；未全對 → 回 guide 重讀，次數不限；全對 → 此時才分派組別）
 → listintro（一行說明＋「開始瀏覽」）
 → list（商品列表 → 加入購物車 → 購物車視窗「確認送出訂單」／「刪除商品」）
 → questionnaire（7 頁；第 4 部分顯示該組的 AI 推薦商品示意卡）
 → submitting → complete（結束說明＋彩帶）
不同意 → declined（「感謝您的閱讀」，不建立紀錄）
```

- 重新整理回到同一步、同一組別，答案保留；瀏覽器上一頁被攔截並提示。
- 資料先進「待送佇列」，成功才移除，失敗自動重試；問卷送出失敗**不顯示完成頁**，可重新送出（以 submit_id 防重複）。
- 分派：MockApi 採區塊大小 4 的隨機區塊（每 4 人 G1–G4 各一）。

## 六、目前記錄的資料欄位（MockApi；第二階段沿用）

**Participants**：participant_id, study_phase, group, explanation, match, consent_at, assigned_at, assign_seq, screen_age, screen_shop, quiz_attempts, quiz_pass_at, quiz_correct, quiz_q1–q3, guide_visits, guide_dwell_sec, guide_dwell_first_sec, scenario_dwell_sec, list_layout, layout_at_order, list_layout_changed, viewport_w, viewport_h, touch, selected_product, selected_position, adopted（選第 2 位＝1）, decision_time（秒，列表首次出現→確認送出訂單）, first_click_time, status, last_step, completed_at, stimulus_version, questionnaire_version

**Responses**：PT1–3, PA1–4（PA4 反向）, CC1–3, PI1–3, MC1–3, CV_PK, AC1（注意力檢核，選 2＝通過）, CV_BF, CV_BP, CV_OWN（1=是 0=否）, CV_TS, CV_TB, DEM_gender, DEM_age, submitted_at, submit_id

**Events**：consent, screening_submit, scenario_view, scenario_sound, scenario_typed, scenario_leave, guide_view, guide_open, guide_close, guide_ready, guide_leave, quiz_view, quiz_back, quiz_attempt, assigned, listintro_view, listintro_leave, list_view, layout_change, add_to_cart, cart_continue_shopping（意義＝按下「刪除商品」）, order_confirm, questionnaire_start, questionnaire_page, q_rec_card_view, questionnaire_submit_success／_fail

注意：「返回選購指南」與「答錯被送回」都會使 guide_visits +1；可用 quiz_back 事件區分。

編碼與題目見 `docs/codebook.csv`（重新產生：`node tools/codebook.js $PWD/js/questionnaire.js > docs/codebook.csv`）。

## 七、測試（`tools/`）

需要 Python 3 + Playwright + Google Chrome（`pip install playwright`）。腳本內 Chrome 路徑為 `/usr/bin/google-chrome`、截圖輸出為 `/home/claude/tests/`，請依自己的環境修改。先在網站資料夾開 `python3 -m http.server 8765`。

| 腳本 | 內容 |
|---|---|
| `flow2.py` | G1–G4 完整流程（含三顆球都點開才出現按鈕、小測驗答錯重讀、列表說明頁與重新整理、購物車取消、問卷）、篩選題答否 |
| `app.py` | iPhone 13／Pixel 7／iPhone SE 模擬完整流程並截圖 |
| `layout.py` | 版面紀錄欄位（含旋轉切換） |
| `codebook.js` | 由 `questionnaire.js` 重新產生 `docs/codebook.csv` |

交接時（v15.14）以上測試全部通過、無 JavaScript 錯誤。

## 八、開發階段

- 第一階段（前端、模擬資料）：**完成**，並持續依研究者回饋微調（v15.x）。
- 第二階段（Google Sheets＋Apps Script）：v16 已完成並通過跨來源最小測試（2026-12-09）。更新 `backend/Code.gs` 後須在 Apps Script「管理部署作業 → 編輯 → 新版本」重新部署，網址不變。分析時用試算表選單「實驗資料 → 產生一人一列匯出表」。
- 第三、四階段（安全測試、實機測試、前測、版本鎖定、正式收案）：未開始。

## 九、本資料夾「沒有」包含、或無法匯出的項目（明確列出，未省略）

| 項目 | 狀況 | 影響／替代 |
|---|---|---|
| Google Fonts（Noto Sans TC、IBM Plex Mono） | 外部 CDN，未打包進資料夾 | 離線時改用系統字體，外觀略不同；如需離線一致，可另下載字型檔自行託管 |
| claude.ai 預覽網址（Artifact） | 綁定研究者帳號，無法轉移；新聊天室要更新需研究者提供網址後重新發布 | 正式網址應改用第二階段的 GitHub Pages |
| Claude 記憶中的偏好與聊天紀錄 | 無法匯出 | 與本網站相關者已全部寫入 `DESIGN.md` 第 1 節與第 8 節 |
| 另一個聊天室的平行版本（11-30，含 `quiz_back_count` 欄位） | 原始碼不在本資料夾，未合併 | 見 CHANGELOG 尚未解決的問題第 12 項 |
| 受試者／測試資料（MockApi） | 只存在操作者自己的瀏覽器 localStorage，不是研究資料 | 無需轉移；正式資料將在第二階段寫入 Google Sheets |
| 第二階段後端（Apps Script、Google Sheets） | 尚未建立 | 見 CHANGELOG 待辦 |
| 設計稿執行環境 `support.js`、`vendor/react.js`、`vendor/react-dom.js` | 從未完整提供；網站本身**不需要** | `docs/design-reference/*.dc.html` 直接開啟無法顯示，僅供對照 |
| 設計稿匯出的雜湊檔名商品圖 | 從未收到；已由研究者另提供的商品圖取代 | 無影響 |
| 自動化測試工具 | Python 3、Playwright、Google Chrome 需自行安裝；腳本路徑需修改 | 不影響網站執行 |
| Safari（WebKit）與實機測試 | 開發環境無法安裝 Safari，只用 Chrome 模擬手機 | 需以 iPhone／Android 實機測試 |
| 音效 | 無音檔，全部即時合成（已包含在程式內） | iPhone 靜音模式可能無聲；瀏覽器自動播放政策可能擋掉第一聲 |
| 網站分頁圖示（favicon） | 從未製作；瀏覽器會自動請求 `/favicon.ico` 而得到 404 | 不影響功能；需要時可另做一個圖示放在根目錄 |

除上表外，所有網站程式、樣式、圖片、游標、SVG 元件皆已包含。
