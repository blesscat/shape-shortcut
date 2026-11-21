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

- **WHEN** 目錄載入 game-box 之後，`card-box` 已自目錄下架，且以預設參數建構任一其他 component
- **THEN** 其幾何 MUST 仍符合該 component 規格的參考幾何比對
- **AND** 該 component 的參數鍵、route 與匯出檔名 MUST 維持原狀
- **AND** `card-box` 的 modelId、route 與匯出檔名 MUST 已不存在

### Requirement: 卡片尺寸參數

面板 MUST 暴露卡片寬 `cardWidth`（預設 70，範圍 40–100 mm）與卡片高 `cardHeight`（預設 120，範圍 60–150 mm），其意義與 `card-storage-shell` 的卡片尺寸語意相同（內部寬度為 `cardWidth + 0.5`，此調整 MUST NOT 暴露）。面板 MUST NOT 暴露收納深度參數。卡片尺寸 MUST 為扁平的單一值，並 MUST 通過與其他 component 相同的驗證、持久化與 Worker 傳遞機制；非有限值或超出範圍的值 MUST 在 CAD 生成前以欄位級錯誤拒絕。

#### Scenario: 預設卡片尺寸

- **WHEN** 請求未提供任何參數
- **THEN** 元件 MUST 使用 cardWidth 70 與 cardHeight 120

#### Scenario: 卡片尺寸超出範圍

- **WHEN** 參數快照中的 cardWidth 為 120
- **THEN** 驗證 MUST 回報歸屬於 cardWidth 的欄位錯誤並阻止生成與匯出

### Requirement: 盒子尺寸推算

盒子的內部寬度與高度 MUST 由 `cardWidth` 與 `cardHeight` 決定，規則與 `card-storage-shell` 的卡片尺寸語意相同。收納深度 MUST 由模組清單推算：每個啟用模組佔用整數個分隔板槽距（槽距 3 mm），收納深度為全部模組佔用長度的總和。

- `cards` 模組佔用的槽數 MUST 為使「佔用長度減去一片分隔板厚度」不小於 `cardDepth` 的最小整數。
- `dice` 模組佔用的槽數 MUST 為能容納該骰子匣厚度（含與相鄰分隔板的間隙）的最小整數。

相鄰模組之間 MUST 各有一片分隔板，且盒體 MUST 在每個模組邊界處有對應的分隔板槽。推算出的收納深度 MUST 落在 20–150 mm；超出時 MUST 在 CAD 生成前以欄位級錯誤拒絕，錯誤 MUST 歸屬於最後一個啟用模組。面板 MUST 以唯讀方式顯示推算出的內部與外部尺寸，以及每個模組佔用的長度。

#### Scenario: 卡片區進位到槽距

- **WHEN** 清單只有一個厚度 30 的 `cards` 模組
- **THEN** 該模組 MUST 佔用 33 mm（11 個槽距）
- **AND** 收納深度 MUST 為 33 mm

#### Scenario: 多個模組加總

- **WHEN** 清單為厚度 30 的 `cards`、邊長 16 顆數 9 的 `dice`、厚度 20 的 `cards`
- **THEN** 收納深度 MUST 等於三個模組佔用長度的總和，且為 3 mm 的整數倍
- **AND** 組裝中 MUST 恰有 2 片分隔板，分別位於兩個模組邊界

#### Scenario: 每個邊界都有槽

- **WHEN** 以任何有效的模組清單建構 `box` 零件
- **THEN** 兩側牆在每個模組邊界處 MUST 有分隔板槽

#### Scenario: 總深度超出上限

- **WHEN** 模組清單推算出的收納深度超過 150 mm
- **THEN** 驗證 MUST 回報歸屬於最後一個啟用模組的欄位錯誤並阻止生成與匯出

#### Scenario: 面板顯示推算尺寸

- **WHEN** 使用者變更任一模組欄位且參數有效
- **THEN** 面板 MUST 更新唯讀的內部尺寸、外部尺寸與各模組佔用長度

### Requirement: 盒體、滑蓋與分隔板幾何

`game-box` 的盒體、滑蓋與分隔板 MUST 採用與 `card-storage-shell` 相同的設計：牆厚、地板、前緣封面槽與開窗、V 軌、卡扣、圓角、分隔板槽的寬度與深度、分隔板外形皆 MUST 相同，僅收納深度改用推算值。封面槽 MUST 能容納厚度不超過 0.6 mm 的封面片或一張實體卡片。分隔板 MUST 為無文字的版本。單一零件 MUST 以列印方位輸出於列印床（z ≥ 0）。

以相同的 `cardWidth`、`cardHeight` 與收納深度建構時，`game-box` 的 `lid` MUST 與共用殼體的 `lid` 幾何相同；`game-box` 的 `box` 除分隔板槽的位置外 MUST 與共用殼體的 `box` 幾何相同。

#### Scenario: 滑蓋與 card-box 相同

- **WHEN** `game-box` 以推算收納深度 72 mm 建構 `lid`，且共用殼體以 storageDepth 72 與相同卡片尺寸建構 `lid`
- **THEN** 兩者的對稱差體積 MUST 不超過 1 mm³

#### Scenario: 盒體輸出為單一 solid

- **WHEN** 以任何有效參數建構 `box`
- **THEN** 輸出 MUST 恰為一個 solid 且位於 z ≥ 0

#### Scenario: 分隔板與 card-box 相容

- **WHEN** 以相同卡片尺寸建構 `game-box` 的 `divider` 與共用殼體的無文字 `divider`
- **THEN** 兩者的外形 MUST 相同
