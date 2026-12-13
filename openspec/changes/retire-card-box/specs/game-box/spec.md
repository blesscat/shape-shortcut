## MODIFIED Requirements

### Requirement: Game Box 元件註冊


系統 MUST 以獨立 component 註冊 `game-box`：`modelId`、`buildKey` 與 route slug 皆為 `game-box`，目錄 family 為 `other`，顯示名稱 MUST NOT 使用 `OpenGrid ` 前綴。`game-box` MUST 擁有自己的目錄定義、參數驗證器、kernel builder、Worker 分派、Svelte 面板與 route `/[locale]/cad/game-box`。既有全部 component 的 modelId、route、參數、幾何行為與匯出檔名 MUST 保持不變。

#### Scenario: Route 解析到 game-box

- **WHEN** 使用者開啟 `/[locale]/cad/game-box`
- **THEN** 該 route MUST 解析到 game-box 的目錄定義與專屬面板
- **AND** modelId、buildKey 與 route slug MUST 一致為 `game-box`

#### Scenario: Model chooser 列出 game-box

- **WHEN** 使用者開啟模型 chooser
- **THEN** game-box MUST 以 `other` family 列出且 MUST NOT 被隱藏
- **AND** 其項目 MUST 帶預覽圖

#### Scenario: card-box 不受影響

- **WHEN** 目錄載入 game-box 之後以預設參數建構 `card-storage-shell` 的盒體、滑蓋與分隔板
- **THEN** 其幾何 MUST 仍符合 `card-storage-shell` 規格的參考幾何特徵化
- **AND** `game-box` 的參數鍵、route 與匯出檔名 MUST 維持原狀

### Requirement: 卡片尺寸參數


面板 MUST 暴露卡片寬 `cardWidth`（預設 70，範圍 40–100 mm）與卡片高 `cardHeight`（預設 120，範圍 60–150 mm），其意義與 `card-storage-shell` 相同（內部寬度為 `cardWidth + 0.5`，此調整 MUST NOT 暴露）。面板 MUST NOT 暴露收納深度參數。卡片尺寸 MUST 為扁平的單一值，並 MUST 通過與其他 component 相同的驗證、持久化與 Worker 傳遞機制；非有限值或超出範圍的值 MUST 在 CAD 生成前以欄位級錯誤拒絕。

#### Scenario: 預設卡片尺寸

- **WHEN** 請求未提供任何參數
- **THEN** 元件 MUST 使用 cardWidth 70 與 cardHeight 120

#### Scenario: 卡片尺寸超出範圍

- **WHEN** 參數快照中的 cardWidth 為 120
- **THEN** 驗證 MUST 回報歸屬於 cardWidth 的欄位錯誤並阻止生成與匯出

### Requirement: 盒子尺寸推算


盒子的內部寬度與高度 MUST 由 `cardWidth` 與 `cardHeight` 決定，規則與 `card-storage-shell` 相同。收納深度 MUST 由模組清單推算：模組由前到後排列在盒子的分隔板槽架上，每個模組邊界 MUST 取讓該模組至少取得所需長度的**第一個可行位置**。

每個模組在空腔中佔一個**區域**；區域的長度是**區域長度**，各區域的長度之和 MUST 等於收納深度。模組的**所需長度**是它自己需要的長度。

- `cards` 模組的所需長度 MUST 為 `cardDepth` 與 1.0 mm 卡片堆間隙之和；邊界上有分隔板時，該分隔板 MUST 由邊界兩側的模組各分得 0.425 mm。
- `dice` 模組的所需長度 MUST 為骰子匣厚度（`diceSize` + 0.6 mm 骰子間隙 + 1.6 mm 正面牆 + 1.2 mm 背面牆）。骰子匣 MUST 立在其區域內**第一個能讓兩支榫落在槽架上的位置**：緊接在 `cards` 模組之後時，該位置即區域前端（相鄰的 `cards` 模組靠著骰子匣的牆）；緊接在另一個 `dice` 模組之後時，該位置可比區域前端晚不到 3 mm（兩個骰子模組之間留一段空腔）。
- `miniCard` 模組的所需長度 MUST 為小卡轉接的厚度（`卡堆厚度 + 3.2` mm，即 `卡堆厚度` + 0.4 mm 兩側列印公差 + 1.6 mm 正面牆 + 1.2 mm 背面牆），MUST NOT 另加插入遊隙或分隔板佔位。轉接 MUST 立在其區域內**第一個能讓兩支榫落在槽架上的位置**，與骰子匣相同；轉接自己就是分隔板，`cards` 與 `miniCard` 相鄰時 MUST NOT 放分隔板、MUST NOT 產生分隔卡，且轉接 MUST 拆開一對相鄰的 `cards` 模組。
- 分隔板 MUST 只放在**兩個 `cards` 模組之間**，且該分隔板 MUST 立在槽架的分隔板槽上。`cards` 與 `dice` 相鄰時 MUST NOT 放分隔板：骰子匣自己就是分隔板。
- 盒體的兩側牆 MUST 每 3 mm 開一道分隔板槽，自前內牆面起算、間隔 3 mm；收納深度 MUST 為 3 mm 的整數倍，槽架因此在前後各留 3 mm 餘裕，最後一道槽的整個槽帶 MUST 落在空腔內。
- 收納深度 MUST 為內容物所需長度**向上進位到 3 mm 的整數倍**；進位多出的空間 MUST 歸最後一個模組。

卡片深度、骰子邊長與卡堆厚度沒有輸入級距，MUST 以 0.01 mm 的精度讀回，使推算深度與匯出檔名不因輸入雜訊而指向不同幾何。推算出的收納深度 MUST 落在 15–150 mm；超出時 MUST 在 CAD 生成前以欄位級錯誤拒絕，錯誤 MUST 歸屬於最後一個啟用模組，且訊息中的深度 MUST 以兩位小數呈現。面板 MUST 以唯讀方式顯示推算出的內部與外部尺寸、收納深度，以及每個模組佔用的長度。

#### Scenario: 卡片區進位到槽距

- **WHEN** 清單只有一個厚度 30 的 `cards` 模組
- **THEN** 該模組所需的長度 MUST 為 31 mm（30 mm 卡片深度 + 1 mm 卡片堆間隙）
- **AND** 收納深度 MUST 向上進位到 3 mm 的整數倍，即 33 mm（MUST NOT 為 31 mm）
- **AND** 該模組的可用深度 MUST 為 33 mm，卡片實際有 3 mm 的間隙

#### Scenario: 骰子模組的長度不進位

- **WHEN** 清單只有一個邊長 16 顆數 9 的 `dice` 模組
- **THEN** 該模組的所需長度 MUST 為 19.4 mm（16 mm 骰子 + 0.6 mm 間隙 + 1.6 mm 正面牆 + 1.2 mm 背面牆），MUST NOT 進位到 21 mm
- **AND** 該模組的區域長度 MUST 為 24 mm（最後一個模組收掉深度進位的餘數）
- **AND** 收納深度 MUST 為 24 mm
- **AND** 骰子匣的前端 MUST 距離前內牆面 2.3 mm，MUST NOT 貼著前內牆

#### Scenario: 多個模組加總

- **WHEN** 清單為厚度 30 的 `cards`、邊長 16 顆數 9 的 `dice`、厚度 20 的 `cards`
- **THEN** 收納深度 MUST 等於三個模組所需長度之和再向上進位到 3 mm 的整數倍，即 75 mm
- **AND** 收納深度 MUST 為 3 mm 的整數倍
- **AND** 組裝中 MUST 沒有分隔板（沒有任何兩個 `cards` 模組相鄰）

#### Scenario: 槽架覆蓋整個空腔

- **WHEN** 以任何有效的模組清單建構 `box` 零件
- **THEN** 槽架 MUST 覆蓋整個空腔：兩側牆自前內牆面起每 3 mm 開一道分隔板槽，數量 MUST 等於收納深度除以 3 再減一
- **AND** 每道槽與前內牆面的距離 MUST 是 3 mm 的整數倍，MUST NOT 只開在模組邊界
- **AND** 需要分隔板的邊界（兩個 `cards` 模組之間）MUST 落在槽架上
- **AND** 與骰子匣相鄰的邊界 MUST NOT 立分隔板；槽的位置 MUST 只由 3 mm 的槽距決定，該邊界落在槽架之外也無妨

#### Scenario: 分隔板槽不落在固定間距上

- **WHEN** 清單為邊長 16 顆數 9 的 `dice` 模組、厚度 30 的 `cards` 模組
- **THEN** 兩者的分界處 MUST NOT 有分隔板：骰子匣自己就是分隔板
- **AND** 該分界與前內牆面的距離 MUST NOT 為 3 mm 的整數倍

#### Scenario: 總深度超出上限

- **WHEN** 模組清單推算出的收納深度超過 150 mm
- **THEN** 驗證 MUST 回報歸屬於最後一個啟用模組的欄位錯誤並阻止生成與匯出

#### Scenario: 面板顯示推算尺寸

- **WHEN** 使用者變更任一模組欄位且參數有效
- **THEN** 面板 MUST 更新唯讀的內部尺寸、外部尺寸、收納深度與各模組佔用的長度

#### Scenario: 卡片模組與骰子模組相鄰

- **WHEN** 清單為厚度 30 的 `cards`、邊長 16 顆數 9 的 `dice`
- **THEN** 收納深度 MUST 為 54 mm
- **AND** 卡片模組的可用深度 MUST 為 32.3 mm（卡片有 2.3 mm 的間隙）
- **AND** 骰子匣 MUST 立於 32.3 mm 處，其兩支榫的中心 MUST 在 33 mm 與 51 mm，兩者 MUST 都是分隔板槽的位置
- **AND** 組裝中 MUST 沒有分隔板

#### Scenario: 卡片模組得到額外空間

- **WHEN** 清單為任意有效的模組組合
- **THEN** 每個 `cards` 模組的可用深度 MUST 至少為 `cardDepth` + 1.0 mm
- **AND** 每個 `cards` 模組的可用深度 MUST 小於 `cardDepth` + 4.0 mm
- **AND** 面板 MUST 以唯讀方式顯示每個模組佔用的長度

#### Scenario: 分隔板只放在兩個卡片模組之間

- **WHEN** 清單為厚度 30 的 `cards`、厚度 30 的 `cards`
- **THEN** 組裝中 MUST 恰有 1 片分隔板
- **AND** 該分隔板 MUST 立於兩個 `cards` 模組之間的分隔板槽上

#### Scenario: 兩個卡片模組之間的分隔板落在槽上

- **WHEN** 清單為厚度 30 的 `cards`、厚度 30 的 `cards`
- **THEN** 兩者的分界處 MUST 有分隔板槽
- **AND** 該槽與前內牆面的距離 MUST 為 3 mm 的整數倍，即 33 mm

### Requirement: 盒體、滑蓋與分隔板幾何


`game-box` 的盒體、滑蓋與分隔板 MUST 採用與 `card-storage-shell` 相同的設計：牆厚、地板、前緣封面槽與開窗、V 軌、卡扣、圓角、分隔板槽的寬度與深度、分隔板外形皆 MUST 相同，僅收納深度改用推算值與分隔板槽的位置改用槽架。盒體的兩側牆 MUST 每 3 mm 開一道分隔板槽，槽位自前內牆面起算；槽的數量 MUST 等於收納深度除以 3 再減一。封面槽 MUST 能容納厚度不超過 0.6 mm 的封面片或一張實體卡片。每片分隔板 MUST 依其分隔卡欄位建構（Tab 位置、選配文字、樣式）；文字為空且 Tab 為預設 `left` 時，該分隔板 MUST 與無文字版本幾何相同。分隔卡文字放不進 Tab 時 MUST 回報本地化錯誤並阻止生成與匯出，MUST NOT 縮小文字或靜默省略。單一零件 MUST 以列印方位輸出於列印床（z ≥ 0）。

`game-box` MUST 建構於 `card-storage-shell` 之上：相同的 `cardWidth`、`cardHeight` 與收納深度 MUST 產出相同的滑蓋幾何，且 `game-box` 的盒體除分隔板槽的位置外 MUST 與共用殼體的盒體幾何相同。共用殼體的幾何 MUST 由參考幾何特徵化固定住，該特徵化取代已退休的 `card-box` 元件之間的幾何比對。

#### Scenario: 滑蓋與 card-box 相同

- **WHEN** `game-box` 以推算收納深度 72 mm 建構 `lid`，且共用殼體以 storageDepth 72 與相同卡片尺寸建構 `lid`
- **THEN** 兩者的對稱差體積 MUST 不超過 1 mm³
- **AND** 共用殼體的滑蓋 MUST 符合 `card-storage-shell` 規格的參考幾何特徵化

#### Scenario: 盒體輸出為單一 solid

- **WHEN** 以任何有效參數建構 `box`
- **THEN** 輸出 MUST 恰為一個 solid 且位於 z ≥ 0

#### Scenario: 分隔板與 card-box 相容

- **WHEN** 以相同卡片尺寸建構 `game-box` 的 `divider` 與共用殼體的無文字 `divider`
- **THEN** 兩者的外形 MUST 相同

#### Scenario: 盒體每 3 mm 一道槽

- **WHEN** 以推算收納深度 63 mm 建構 `box`
- **THEN** 兩側牆 MUST 各有 20 道分隔板槽（63 ÷ 3 − 1）
- **AND** 相鄰兩道槽的間距 MUST 為 3 mm
- **AND** 第一道槽 MUST 距離前內牆面 3 mm，最後一道 MUST 距離後內牆面 3 mm

#### Scenario: 分隔卡文字過寬回報錯誤

- **WHEN** 某片分隔卡的文字無法放入其 Tab 寬度
- **THEN** 生成 MUST 失敗並回報本地化錯誤，錯誤訊息 MUST 以該分隔卡的序號指出是哪一片（例如「分隔卡 2」）
- **AND** 系統 MUST NOT 縮小文字或靜默省略文字

#### Scenario: 分隔卡與 card-box 相容

- **WHEN** 以相同卡片尺寸、空白文字與 Tab `left` 建構 `game-box` 的分隔卡與共用殼體的無文字 `divider`
- **THEN** 兩者的外形 MUST 相同
- **AND** 分別以 `left`、`center`、`right` 建構時，外形 MUST 與共用殼體對應 Tab 的無文字分隔板相同

### Requirement: 封面片幾何


選擇 `cover` 時，系統 MUST 建構封面片：寬為內部寬度（`cardWidth + 0.5`）、高為 `cardHeight`、厚 0.6 mm 的單一平板，自前緣封面槽滑入；其與封面槽、盒體卡唇與上蓋薄化凸緣的相對尺寸 MUST 與 `card-storage-shell` 的封面片規則相同。封面片 MUST 隨 game-box 的卡片尺寸推算；推算收納深度 MUST NOT 影響封面片幾何。封面片 MUST 以平放、圖稿朝上的列印方位輸出於 z ≥ 0。

#### Scenario: 預設封面尺寸

- **WHEN** 以預設卡片尺寸建構 `cover`
- **THEN** 板件 MUST 為 70.5 × 120 × 0.6 mm（各軸容差 0.05 mm）

#### Scenario: 封面片為單一 solid

- **WHEN** 以無圖稿的有效參數建構 `cover`
- **THEN** 輸出 MUST 恰為一個 solid 且位於 z ≥ 0

#### Scenario: 深度不影響封面片

- **WHEN** 兩份參數快照只差推算收納深度
- **THEN** 兩者建構的封面片幾何 MUST 相同

### Requirement: 封面版面與安全區


封面版面 MUST 與 `card-storage-shell` 相同：可見區為（內部寬 − 10）×（`cardHeight` − 10）mm，安全區為可見區再內縮固定邊距（預設卡片尺寸下 x 7..63.5、y 7..113）。任一版面元素超出安全區 MUST 回報本地化錯誤並阻止生成與匯出，MUST NOT 縮小、裁切或靜默省略。版面 MUST 是置中堆疊（由上至下：選配 SVG、標題、選配副標題），水平置中；垂直位置 0% = 群組頂貼齊安全區頂、50% = 置中、100% = 群組底貼齊安全區底；只有群組高度超過安全區時才 MUST 回報錯誤。

#### Scenario: 預設封面版面

- **WHEN** 以預設封面參數建構 `cover`
- **THEN** 版面 MUST 顯示預設標題「GAME」，無 SVG 與副標題
- **AND** 垂直位置 MUST 為 30%

#### Scenario: 圖稿超出安全區回報錯誤

- **WHEN** 任一版面元素（SVG 或文字行）超出安全區
- **THEN** 生成 MUST 失敗並回報本地化錯誤
- **AND** 系統 MUST NOT 縮小、裁切或靜默省略該元素

#### Scenario: 垂直位置滑桿

- **WHEN** 垂直位置設為 0%、50% 或 100%
- **THEN** 版面群組 MUST 分別貼齊安全區頂、置中、貼齊安全區底
- **AND** 群組高度未超過安全區時 MUST NOT 產生錯誤

### Requirement: 封面樣式


封面片 MUST 提供 `raised` 單色（圖稿凸出 0.4 mm）與 `flat` 雙色（圖稿齊平於 0.4 mm 凹槽）兩種樣式，預設 `raised`；凹槽與圖稿輪廓 MUST 對齊，行為與 `card-storage-shell` 相同。

#### Scenario: Flat 封面凹槽對齊圖稿

- **WHEN** 以樣式 `flat` 建構含標題的 `cover`
- **THEN** 圖稿 MUST 齊平於板面的 0.4 mm 凹槽
- **AND** 凹槽輪廓 MUST 與圖稿輪廓一致

### Requirement: 封面 SVG 匯入（Beta）


封面 MUST 支援使用者 SVG 匯入，控制項 MUST 帶「Beta」徽章。系統 MUST 在主執行緒以 DOMParser 僅作 XML 解析，MUST NOT 將使用者 SVG 插入頁面 DOM；MUST 保留填色形狀、套用 transform 與 viewBox、攤平曲線；MUST 以清楚訊息拒絕僅描邊路徑、`<text>`、`<image>` 與超過點數上限的輸入。清理後的輪廓資料（非原始 SVG）MUST 存在 game-box 專屬的 localStorage key（`shape-shortcut:game-box-cover-svg:v1`），上限 256 KB，僅保存一組，新匯入 MUST 取代舊資料。參數紀錄 MUST 保存 `usesCoverSvg` 旗標、資料指紋與高寬比 `coverSvgAspect`。資料遺失或損毀時 MUST 回退純文字版面並顯示提示；超過大小上限時資料 MUST 僅當前工作階段有效並告知使用者。Worker 建構請求 MUST 收到輪廓資料。game-box MUST NOT 讀取已退休的 `card-box` 元件之 SVG key。

#### Scenario: Beta 徽章顯示

- **WHEN** 使用者開啟 game-box 面板的 SVG 匯入控制項
- **THEN** 控制項 MUST 帶「Beta」徽章（en 與 zh-Hant 皆有對應翻譯 key）

#### Scenario: 有效 SVG 轉為輪廓

- **WHEN** 使用者匯入只含填色形狀的有效 SVG
- **THEN** 系統 MUST 產生清理後的輪廓資料並存入 game-box 專屬 key
- **AND** 參數紀錄 MUST 只更新 `usesCoverSvg` 旗標、指紋與高寬比

#### Scenario: 不支援內容被拒絕

- **WHEN** SVG 含僅描邊路徑、`<text>`、`<image>` 或超過點數上限
- **THEN** 匯入 MUST 失敗並顯示對應的清楚錯誤訊息
- **AND** 先前已保存的 SVG 資料 MUST 保持不變

#### Scenario: 超過大小上限僅當前工作階段有效

- **WHEN** 清理後的輪廓資料超過 256 KB
- **THEN** 系統 MUST 告知使用者資料僅本次工作階段有效
- **AND** MUST NOT 寫入 localStorage

#### Scenario: 資料遺失或損毀回退純文字

- **WHEN** 參數紀錄標記使用 SVG 但專屬 key 資料遺失或損毀
- **THEN** 封面 MUST 回退純文字版面並顯示提示
- **AND** 其他 component 的資料與行為 MUST 不受影響

#### Scenario: 不遷移 card-box 的 SVG 資料

- **WHEN** game-box workspace 初始化
- **THEN** game-box MUST NOT 讀取 `shape-shortcut:card-box-cover-svg:v1`
- **AND** 該 key 的已存資料 MUST 保持原狀，且 MUST NOT 遷移至 game-box 的 key
