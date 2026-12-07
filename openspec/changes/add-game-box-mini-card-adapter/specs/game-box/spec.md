# Spec Delta

## ADDED Requirements

### Requirement: 小卡轉接幾何

每個 `miniCard` 模組 MUST 產生一個小卡轉接零件：直立放入盒內的單一 solid，高度與卡片同高，上段為頂面開口的小卡口袋，下段為實心墊高把小卡堆托到盒口附近。

小卡 MUST 立於口袋中，寬度與高度由該模組的小卡寬度與小卡高度決定，厚度由卡堆厚度決定。口袋 MUST 在小卡堆的每一側留 0.2 mm 的列印公差間隙。

轉接本體的正面牆厚 MUST 為 1.6 mm、背面牆厚 MUST 為 1.2 mm；兩側牆與底板厚度 MUST NOT 小於 1.2 mm。轉接的厚度 MUST 為 `卡堆厚度 + 0.4 + 1.6 + 1.2`（即 `卡堆厚度 + 3.2` mm）。

口袋的前後牆 MUST 在轉接頂端下方 12 mm 處截止，使卡堆頂端露出約 11 mm。

#### Scenario: 小卡轉接為單一 solid 且可列印

- **WHEN** 以任何有效參數建構小卡轉接零件
- **THEN** 輸出 MUST 恰為一個 solid 且位於 z ≥ 0
- **AND** 其高度 MUST 等於 `cardHeight`
- **AND** 轉接在口袋下方 MUST 為實心，且其底面 MUST 為本體完整截面

#### Scenario: 口袋容納卡堆

- **WHEN** 以卡堆厚度 9 mm 建構小卡轉接零件
- **THEN** 口袋的深度 MUST 為 9.4 mm（9 mm 卡堆加兩側各 0.2 mm 間隙）
- **AND** 轉接的厚度 MUST 為 12.2 mm（9 + 0.4 + 1.6 + 1.2）

#### Scenario: 前后牆厚度

- **WHEN** 以卡堆厚度 9 mm 建構小卡轉接零件
- **THEN** 轉接的正面牆厚 MUST 為 1.6 mm、背面牆厚 MUST 為 1.2 mm
- **AND** 兩側牆與底板厚度 MUST NOT 小於 1.2 mm

#### Scenario: 卡堆露出約 11 mm

- **WHEN** 以卡片高度 120 mm、小卡高度 68 mm 建構小卡轉接零件
- **THEN** 口袋底 MUST 位於 51 mm（120 − 68 − 1），使卡堆頂端位於 119 mm
- **AND** 口袋的前後牆 MUST 截止於 108 mm（120 − 12）
- **AND** 卡堆露出的高度 MUST 為 11 mm

### Requirement: 小卡轉接榫鎖

小卡轉接 MUST 以榫鎖入盒子的分隔板槽，MUST NOT 以摩擦力固定：MUST NOT 有任何薄片、肋或摩擦元件。

轉接 MUST 沿用骰子匣的榫鎖規則（共用同一份程式碼，MUST NOT 複製一份）：每一側 MUST 有**兩支榫**，榫厚 MUST 為 0.85 mm（分隔板厚度），MUST 沿轉接的全高；榫的外表面 MUST 與分隔板的外表面相同，入槽深度 MUST 與分隔板完全相同；榫 MUST 埋入本體 0.5 mm，使本體與榫為同一個 solid；兩支榫的中心距 MUST 為**能放進本體的最大 3 mm 整數倍**（`floor((厚度 − 0.85) / 3) × 3`），並以本體置中。

兩支榫的中心 MUST 落在分隔板槽上，因此兩支榫 MUST 同時落在槽上。轉接 MUST 立在其區域內**第一個能讓兩支榫落在槽架上的位置**，與骰子匣的規則相同。

#### Scenario: 榫的厚度與入槽深度

- **WHEN** 以卡堆厚度 9 mm 建構小卡轉接零件
- **THEN** 每支榫在盒深度方向的厚度 MUST 為 0.85 mm
- **AND** 榫的外表面 MUST 距盒子內壁 0.175 mm，MUST NOT 與槽底接觸
- **AND** 榫 MUST 埋入本體 0.5 mm

#### Scenario: 榫距是 3 mm 的整數倍

- **WHEN** 遍歷卡堆厚度 1 至 60 mm 的全部合法值
- **THEN** 兩支榫的中心距 MUST 為 3 mm 的整數倍
- **AND** 中心距 MUST NOT 超過轉接的厚度
- **AND** 中心距 MUST 至少為 3 mm，使兩支榫落在兩道不同的槽上

#### Scenario: 兩支榫都落在槽上

- **WHEN** 以含 `miniCard` 模組的任意有效模組清單建構組裝
- **THEN** 每個小卡轉接的每一支榫 MUST 落在盒體的分隔板槽內（榫帶 MUST 與槽帶重疊）
- **AND** 小卡轉接與盒體的交集體積 MUST 為零

#### Scenario: 沒有握持元件

- **WHEN** 以任何有效參數建構小卡轉接零件
- **THEN** 小卡轉接 MUST NOT 有薄片、肋或任何摩擦元件
- **AND** 小卡轉接的外表面 MUST 只有本體的兩側牆與兩支榫

### Requirement: 小卡轉接長度與分隔板規則

`miniCard` 模組的所需長度 MUST 為轉接本身的厚度（`卡堆厚度 + 3.2` mm），MUST NOT 另加插入遊隙或分隔板佔位。

轉接 MUST 立在其區域內**第一個能讓兩支榫落在槽架上的位置**：緊接在 `cards` 模組之後時，該位置即區域前端（相鄰的 `cards` 模組靠著轉接的牆）；緊接在另一個轉接或骰子匣之後時，該位置可比區域前端晚不到 3 mm。

轉接 MUST 是它自己的分隔板：`cards` 與 `miniCard` 相鄰時 MUST NOT 放分隔板，MUST NOT 產生分隔卡。轉接與轉接相鄰時同樣 MUST NOT 放分隔板。轉接 MUST 拆開一對相鄰的 `cards` 模組，與骰子匣的行為相同。

收納深度 MUST 與其他模組相同，為內容物所需長度**向上進位到 3 mm 的整數倍**，進位多出的空間 MUST 歸最後一個模組。

#### Scenario: 轉接的長度就是它的厚度

- **WHEN** 清單只有一個卡堆厚度 9 mm 的 `miniCard` 模組
- **THEN** 該模組的所需長度 MUST 為 12.2 mm（9 + 0.4 + 1.6 + 1.2）
- **AND** 收納深度 MUST 向上進位到 3 mm 的整數倍，即 15 mm
- **AND** 轉接 MUST 立於第一個能讓兩支榫落在槽上的位置

#### Scenario: 轉接旁沒有分隔板

- **WHEN** 清單為厚度 30 的 `cards`、卡堆厚度 9 mm 的 `miniCard`、厚度 20 的 `cards`
- **THEN** 組裝中 MUST 沒有分隔板（沒有任何兩個 `cards` 模組相鄰）
- **AND** MUST NOT 產生任何分隔卡

#### Scenario: 轉接與卡片模組相鄰

- **WHEN** 清單為厚度 30 的 `cards`、卡堆厚度 9 mm 的 `miniCard`
- **THEN** 收納深度 MUST 為 45 mm
- **AND** 轉接 MUST 立於 31.4 mm 處（前端面），其兩支榫的中心 MUST 落在 33 mm 與 42 mm 的分隔板槽位置上
- **AND** 卡片模組的可用深度 MUST 為 31.4 mm，至少為 `cardDepth` + 1.0 mm

## MODIFIED Requirements

### Requirement: 模組欄位組

系統 MUST 提供 6 個模組欄位組，編號 1 至 6。每組包含：類型 `type`（`none`、`cards`、`dice`、`miniCard`）、卡片區厚度 `cardDepth`（範圍 3–150 mm；模組 1 預設 60，其餘模組預設 30）、骰子邊長 `diceSize`（預設 16，範圍 8–30 mm，步進 0.5）、骰子顆數 `diceCount`（預設 9，範圍 1–60 的整數）、小卡寬度 `miniCardWidth`（預設 44，範圍 20–100 mm）、小卡高度 `miniCardHeight`（預設 68，範圍 30–150 mm）、卡堆厚度 `miniCardStackThickness`（預設 9，範圍 1–60 mm，以 0.01 mm 精度讀回；下限 1 mm 由兩支榫之間至少要有一道 3 mm 分隔板槽反推）。全部參數 MUST 為扁平的單一值，並 MUST 通過與其他 component 相同的驗證、持久化與 Worker 傳遞機制。

#### Scenario: 預設模組欄位值

- **WHEN** 請求未提供任何參數
- **THEN** 模組 1 MUST 為厚度 60 的 `cards`，模組 2 至 6 MUST 為 `none`

#### Scenario: 預設小卡欄位值

- **WHEN** 請求未提供任何參數
- **THEN** 每個模組的 `miniCardWidth` MUST 為 44、`miniCardHeight` MUST 為 68、`miniCardStackThickness` MUST 為 9

#### Scenario: 模組欄位超出範圍

- **WHEN** 參數快照中某模組的 `cardDepth` 為 200
- **THEN** 驗證 MUST 回報歸屬於該模組 `cardDepth` 的欄位錯誤並阻止生成與匯出

#### Scenario: 小卡欄位超出範圍

- **WHEN** 參數快照中某模組的 `miniCardHeight` 為 200，或某模組的 `miniCardStackThickness` 為 0
- **THEN** 驗證 MUST 回報歸屬於該模組對應欄位的欄位錯誤並阻止生成與匯出

### Requirement: 模組連續規則

模組 1 的類型 MUST NOT 為 `none`。類型為 `none` 的模組之後 MUST NOT 出現非 `none` 的模組。預設參數 MUST 為單一 `cards` 模組（厚度 60），其餘模組為 `none`。非有限值、超出範圍、未知類型或違反上述排列規則的參數 MUST 在 CAD 生成前以欄位級錯誤拒絕。

#### Scenario: 模組必須連續

- **WHEN** 參數快照中模組 2 為 `none` 而模組 3 為 `dice`
- **THEN** 驗證 MUST 回報欄位錯誤並阻止生成與匯出

#### Scenario: 至少一個模組

- **WHEN** 參數快照中模組 1 為 `none`
- **THEN** 驗證 MUST 回報欄位錯誤並阻止生成與匯出

#### Scenario: 非啟用模組的欄位不影響結果

- **WHEN** 兩份參數快照只在某個 `cards` 模組的 `diceSize`、`diceCount` 或某個 `miniCard` 模組的 `miniCardWidth`、`miniCardHeight`、`miniCardStackThickness` 上不同
- **THEN** 兩者推算出的盒子尺寸與全部零件幾何 MUST 相同

### Requirement: 模組清單操作

面板 MUST 以由前到後排列的清單呈現啟用中的模組，並提供新增（選擇 `cards`、`dice` 或 `miniCard`）、刪除、前移與後移操作。每個模組項目 MUST 只顯示該類型需要的欄位。`miniCard` 模組項目 MUST 另外提供三個小卡尺寸快速鍵（日式小卡 59×86、Mini American 41×63、Mini Euro 44×68），按下其中一個 MUST 只寫入該模組的小卡寬度與小卡高度。啟用模組達 6 個時新增操作 MUST 停用並顯示本地化提示；只剩 1 個啟用模組時刪除操作 MUST 停用。任何清單操作的結果 MUST 仍滿足「模組連續」的參數合約，並 MUST 觸發重新生成。

#### Scenario: 新增模組

- **WHEN** 清單有 2 個模組且使用者新增一個 `dice` 模組
- **THEN** 清單 MUST 顯示 3 個模組，第 3 個為 `dice` 並帶預設邊長與顆數
- **AND** 模型 MUST 重新生成

#### Scenario: 新增小卡轉接模組

- **WHEN** 清單有 1 個模組且使用者新增一個 `miniCard` 模組
- **THEN** 清單 MUST 顯示 2 個模組，第 2 個為 `miniCard` 並帶預設小卡寬、高與卡堆厚度
- **AND** 該模組項目 MUST 只顯示小卡寬度、小卡高度與卡堆厚度三個欄位

#### Scenario: 小卡尺寸快速鍵

- **WHEN** 使用者按下某個 `miniCard` 模組項目內的「日式小卡 59×86」快速鍵
- **THEN** 該模組的小卡寬度 MUST 變為 59、小卡高度 MUST 變為 86
- **AND** 該模組的卡堆厚度與其他模組的欄位 MUST 保持不變

#### Scenario: 刪除中間的模組

- **WHEN** 清單為 `cards`、`dice`、`cards` 且使用者刪除第 2 個
- **THEN** 清單 MUST 變為兩個 `cards` 模組且原第 3 個模組的厚度 MUST 保留在第 2 個位置
- **AND** 參數快照 MUST 仍通過驗證

#### Scenario: 調整順序

- **WHEN** 使用者將第 2 個模組前移
- **THEN** 第 1 與第 2 個模組的類型與欄位值 MUST 互換

#### Scenario: 達到上限

- **WHEN** 清單已有 6 個模組
- **THEN** 新增操作 MUST 停用
- **AND** 面板 MUST 顯示本地化的上限提示

#### Scenario: 最後一個模組不可刪除

- **WHEN** 清單只剩 1 個模組
- **THEN** 該模組的刪除操作 MUST 停用

### Requirement: 套用卡片尺寸預設只改變卡片尺寸

套用任一卡片尺寸 preset MUST 以使用者目前的參數為底疊合 overrides，因此只改變 cardWidth 與 cardHeight：模組清單、每個模組的欄位（類型、卡片區厚度、骰子邊長、骰子顆數、小卡寬度、小卡高度、卡堆厚度）、全部分隔卡欄位（每片的文字、Tab 位置與樣式）、全部封面欄位（標題、文字高、副標題、SVG 寬、垂直位置、樣式與 SVG 旗標）、推算出的收納深度與零件選擇 MUST 保持不變。game-box 的可用零件只取決於模組清單，卡片尺寸不會讓任何零件消失。

#### Scenario: 套用 preset 只改變卡片尺寸

- **GIVEN** 使用者已建立一個骰子匣模組與一個卡片區模組
- **WHEN** 使用者套用任一卡片尺寸 preset
- **THEN** 卡片寬高 MUST 變成該組 preset 的尺寸
- **AND** 模組清單與每個模組的欄位值 MUST 保持不變
- **AND** 推算出的收納深度 MUST 保持不變

#### Scenario: 零件選擇保持不變

- **GIVEN** 使用者已選擇某個骰子匣零件
- **WHEN** 使用者套用任一卡片尺寸 preset
- **THEN** 零件選擇 MUST 保持為該骰子匣

#### Scenario: 封面與分隔卡欄位保持不變

- **GIVEN** 使用者已設定某片分隔卡的文字與封面標題且參數有效
- **WHEN** 使用者套用任一卡片尺寸 preset
- **THEN** 該分隔卡的文字、Tab 位置與樣式 MUST 保持不變
- **AND** 封面標題與封面欄位值 MUST 保持不變

#### Scenario: 小卡轉接欄位保持不變

- **GIVEN** 使用者已建立一個 `miniCard` 模組並設定其小卡寬度、小卡高度與卡堆厚度
- **WHEN** 使用者套用任一卡片尺寸 preset
- **THEN** 該模組的小卡寬度、小卡高度與卡堆厚度 MUST 保持不變
- **AND** 該模組的小卡轉接零件 MUST 仍在零件選擇器中

### Requirement: 零件選擇器

面板 MUST 提供零件選擇器 `part`，預設為 `assembly`。可選項目 MUST 為：`assembly`、`box`、`lid`、`cover`、每個「兩個 `cards` 模組相鄰」邊界各一個分隔卡項目 `divider1`…`dividerN`（N 為這類邊界的數量，以邊界的先後序號識別），以及每個 `dice` 或 `miniCard` 啟用模組各一個轉接項目（以模組編號識別）。`cards` 模組與 `none` 模組 MUST NOT 產生零件項目。沒有任何分隔板時（沒有任何兩個 `cards` 模組相鄰）面板 MUST NOT 列出任何 `dividerN` 項目。`part` MUST 是模型參數：一次修訂只建構一個模型。`part` 指向不存在的零件（例如指向非 `dice` 或 `miniCard` 的模組）時 MUST 被驗證拒絕；面板在清單操作使目前選擇失效時 MUST 將選擇回到 `assembly`。

每個分隔卡項目 MUST 以序號識別；欄位完全相同的多片分隔卡 MUST 仍以各自序號分開列出。`cover` MUST 列為可選項目。

#### Scenario: 骰子模組產生零件項目

- **WHEN** 清單為 `cards`、`dice`、`cards`
- **THEN** 零件選擇器 MUST 列出 `assembly`、`box`、`lid`、`cover` 與模組 2 的骰子匣
- **AND** MUST NOT 列出任何 `dividerN` 項目（沒有任何兩個 `cards` 模組相鄰）

#### Scenario: 小卡模組產生零件項目

- **WHEN** 清單為 `cards`、`miniCard`、`cards`
- **THEN** 零件選擇器 MUST 列出 `assembly`、`box`、`lid`、`cover` 與模組 2 的小卡轉接
- **AND** MUST NOT 列出任何 `dividerN` 項目（小卡轉接自己就是分隔板）

#### Scenario: 沒有分隔板時分隔板不可選

- **WHEN** 清單為 `cards`、`dice`
- **THEN** 零件選擇器 MUST NOT 列出任何 `dividerN` 項目

#### Scenario: 指向無效零件被拒絕

- **WHEN** 參數快照的 `part` 指向模組 1 的骰子匣而模組 1 為 `cards`
- **THEN** 驗證 MUST 回報欄位錯誤並阻止生成與匯出

#### Scenario: 刪除模組後選擇回到 assembly

- **WHEN** 使用者選擇了模組 2 的骰子匣後刪除模組 2
- **THEN** 零件選擇 MUST 變為 `assembly`

#### Scenario: 每個卡片對邊界一個分隔卡項目

- **WHEN** 清單為 `cards`、`cards`、`cards`
- **THEN** 分隔卡項目 MUST 恰為 `divider1`、`divider2`
- **AND** 選擇不存在的 `divider3` MUST 被驗證拒絕

#### Scenario: 相同設定的分隔卡分開列出

- **WHEN** 兩片分隔卡的欄位完全相同（皆為空白文字）
- **THEN** 零件選擇器 MUST 仍以各自序號分開列出兩個項目

#### Scenario: 封面零件始終可選

- **WHEN** 以任何有效參數快照開啟零件選擇器
- **THEN** `cover` MUST 列為可選項目

### Requirement: 組裝預覽與下載限制

`part=assembly` 時，模型 MUST 於組裝座標框架呈現盒體、滑蓋、兩個 `cards` 模組之間的分隔卡（含各自的文字圖稿），每個 `dice` 模組位置上的骰子匣，每個 `miniCard` 模組位置上的小卡轉接，以及置入前緣封面槽的封面片（含其圖稿）。`dice` 與 `miniCard` 模組旁 MUST NOT 有分隔卡。分隔卡文字圖稿朝向的空腔由相鄰 `cards` 模組的卡片堆間隙（1.0 mm）容納凸出 0.4 mm 的圖稿。組裝中任兩個零件的交集體積 MUST 為零。`part=assembly` 時 STEP、STL 下載 MUST 全部停用並 MUST 顯示本地化的「請選擇零件以下載」提示；`part` 為單一零件時 MUST 啟用該零件的 STEP 與 STL 下載。3MF 下載 MUST 僅依「雙色 3MF 輸出」的規則提供；其餘零件 MUST NOT 提供 3MF。

#### Scenario: 組裝呈現全部零件

- **WHEN** 清單為 `cards`、`dice`、`cards` 且 `part=assembly`
- **THEN** 模型 MUST 包含盒體、滑蓋、1 個骰子匣與 1 片封面片
- **AND** MUST NOT 包含分隔卡

#### Scenario: 組裝呈現小卡轉接

- **WHEN** 清單為 `cards`、`miniCard`、`cards` 且 `part=assembly`
- **THEN** 模型 MUST 包含盒體、滑蓋、1 個小卡轉接與 1 片封面片
- **AND** MUST NOT 包含分隔卡

#### Scenario: 組裝呈現帶文字的分隔卡

- **WHEN** 清單為 `cards`、`cards` 且 `divider1Text` 非空、`part=assembly`
- **THEN** 模型 MUST 包含盒體、滑蓋、1 片帶文字圖稿的分隔卡與 1 片封面片

#### Scenario: 組裝零件不重疊

- **WHEN** 以預設、最小與最大卡片尺寸搭配含 `dice` 模組的清單建構組裝，且 `dice` 模組分別位於第一、中間與最後
- **THEN** 任兩個零件的交集體積 MUST 為零

#### Scenario: 轉接在第一、中間與最後都不重疊

- **WHEN** 以含 `miniCard` 模組的清單建構組裝，且該模組分別位於第一、中間與最後
- **THEN** 任兩個零件的交集體積 MUST 為零
- **AND** 小卡轉接與盒體的交集體積 MUST 為零

#### Scenario: Assembly 停用下載

- **WHEN** `part=assembly` 的修訂完成
- **THEN** 下載按鈕 MUST 全部停用且面板 MUST 顯示本地化提示

#### Scenario: 單一零件可下載

- **WHEN** 使用者選擇某個骰子匣零件且修訂完成
- **THEN** STEP 與 STL 下載 MUST 啟用且提示 MUST 消失

### Requirement: 匯出檔名

匯出檔名 MUST 以 `game-box-` 開頭並包含零件名稱與足以區分幾何的尺寸：`box` MUST 包含卡片寬、卡片高、推算收納深度與依序的模組清單；`lid` MUST 包含卡片寬、卡片高與推算收納深度；每片分隔卡 MUST 包含邊界序號、卡片寬、卡片高、推算收納深度、Tab 位置、樣式與文字的短穩定 token（空文字使用 `blank`），使設定相同的不同分隔卡檔名不同；封面片 MUST 包含卡片寬、卡片高、推算收納深度、樣式與圖稿的短穩定 token（由標題、副標題、兩個文字高、SVG 寬與高寬比、垂直位置與 SVG 指紋推導，使不同幾何的封面 MUST NOT 共用檔名）；骰子匣 MUST 包含卡片寬、卡片高、骰子邊長與顆數；小卡轉接 MUST 包含小卡尺寸與卡堆厚度。模組清單 MUST 以每個模組的代號依序串接：`cards` 模組為 `c` 加卡片深度，`dice` 模組為 `d` 加骰子邊長，`miniCard` 模組為 `m` 加小卡尺寸與卡堆厚度。不同幾何 MUST NOT 產生相同檔名；`part=assembly` MUST NOT 產生檔名。

#### Scenario: 盒體檔名

- **WHEN** 卡片尺寸 70 × 120、清單為厚度 30 的 `cards` 模組與邊長 16 的 `dice` 模組，且 `part=box`
- **THEN** STEP 檔名 MUST 為 `game-box-box-70x120x54-c30-d16.step`

#### Scenario: 不同模組清單不得共用檔名

- **WHEN** 卡片尺寸 70 × 120，清單分別為厚度 30 的 `cards` 與邊長 16 的 `dice`、厚度 33 的 `cards` 與邊長 13 的 `dice`
- **THEN** 兩種清單的收納深度 MUST 都是 54 mm
- **AND** 兩者的盒體檔名 MUST 不同

#### Scenario: 骰子匣檔名

- **WHEN** 卡片尺寸 70 × 120、某 `dice` 模組邊長 16 顆數 9 且選擇該骰子匣
- **THEN** STEP 檔名 MUST 為 `game-box-dice-holder-70x120-d16x9.step`

#### Scenario: 小卡轉接檔名

- **WHEN** 卡片尺寸 70 × 120、某 `miniCard` 模組小卡寬 44 小卡高 68 卡堆厚度 9 且選擇該小卡轉接
- **THEN** STEP 檔名 MUST 為 `game-box-mini-card-adapter-70x120-m44x68-t9.step`

#### Scenario: 不同卡堆厚度不得共用檔名

- **WHEN** 兩個 `miniCard` 模組的小卡尺寸相同但卡堆厚度分別為 9 與 12
- **THEN** 兩者的盒體檔名 MUST 不同

#### Scenario: 盒體檔名帶小卡模組代號

- **WHEN** 卡片尺寸 70 × 120、清單只有一個小卡寬 44、小卡高 68、卡堆厚度 9 的 `miniCard` 模組，且 `part=box`
- **THEN** 盒體檔名的模組清單 MUST 為 `m44x68t9`（`m` 加小卡寬度與小卡高度，再加 `t` 加卡堆厚度）

#### Scenario: 分隔卡檔名以序號區分

- **WHEN** 兩片分隔卡欄位完全相同，分別選擇 `divider1` 與 `divider2` 匯出
- **THEN** 兩者的匯出檔名 MUST 不同
- **AND** 每個檔名 MUST 各自包含邊界序號

#### Scenario: 僅文字不同的分隔卡檔名不同

- **WHEN** 兩個分隔卡修訂僅 `dividerNText` 不同，其餘參數相同
- **THEN** 兩者的匯出檔名 MUST 不同

#### Scenario: 封面檔名

- **WHEN** 卡片尺寸 70 × 120、樣式 `flat` 且有標題，選擇 `cover` 匯出
- **THEN** STEP 檔名 MUST 以 `game-box-cover-` 開頭且含卡片尺寸與樣式 tokens
- **AND** 圖稿不同時檔名 token MUST 不同

#### Scenario: 3MF 檔名與 STEP 同名

- **WHEN** 具 accent 圖稿的封面片匯出 3MF
- **THEN** 3MF 檔名 MUST 為對應 STEP 檔名的 `.3mf` 版本

### Requirement: 分隔卡欄位組

系統 MUST 提供 5 個分隔卡欄位組，對應「兩個 `cards` 模組相鄰」的邊界，由前到後編號 1 至 5：第 N 個這類邊界即 `dividerN`。每組包含：標籤文字 `dividerNText`（預設空字串，上限 20 字元）、Tab 位置 `dividerNTabPosition`（`left`／`center`／`right`，預設 `left`）、樣式 `dividerNStyle`（`raised`／`flat`，預設 `raised`）。樣式 MUST 是每片分隔卡各自的設定。全部參數 MUST 為扁平的單一值，並 MUST 通過與其他 component 相同的驗證、持久化與 Worker 傳遞機制。只有存在的邊界（第 1 個至「兩個 `cards` 模組相鄰的邊界數」）的分隔卡欄位參與幾何；其餘欄位仍 MUST 通過範圍驗證但 MUST NOT 影響幾何。`dividerN` 與模組邊界序號（含骰子邊界與小卡轉接邊界）無關：骰子模組與小卡轉接模組旁 MUST NOT 有分隔卡。

#### Scenario: 預設分隔卡欄位

- **WHEN** 請求未提供任何分隔卡欄位
- **THEN** 全部分隔卡 MUST 為空白文字、`left` Tab 與 `raised` 樣式

#### Scenario: 分隔卡欄位超出範圍

- **WHEN** 參數快照中 `divider1Text` 超過 20 字元
- **THEN** 驗證 MUST 回報歸屬於 `divider1Text` 的欄位錯誤並阻止生成與匯出

#### Scenario: 卡片與骰子相鄰時沒有分隔卡欄位參與幾何

- **WHEN** 清單為 `cards`、`dice`、`cards`，且 `divider1Text` 為任意文字
- **THEN** 驗證 MUST 通過（欄位仍在範圍內）
- **AND** 組裝與零件 MUST NOT 產生任何分隔卡

#### Scenario: 卡片與小卡轉接相鄰時沒有分隔卡欄位參與幾何

- **WHEN** 清單為 `cards`、`miniCard`、`cards`，且 `divider1Text` 為任意文字
- **THEN** 驗證 MUST 通過（欄位仍在範圍內）
- **AND** 組裝與零件 MUST NOT 產生任何分隔卡

#### Scenario: 新增模組帶入預設分隔卡

- **WHEN** 使用者新增模組使「兩個 `cards` 模組相鄰」的邊界數增加
- **THEN** 新邊界的分隔卡 MUST 以預設欄位出現
- **AND** 既有邊界的分隔卡欄位 MUST 全部保留

#### Scenario: 刪除模組依邊界保留分隔卡

- **WHEN** 使用者刪除中間的模組
- **THEN** 其餘邊界的分隔卡欄位 MUST 依編號保留
- **AND** 消失邊界的分隔卡欄位 MUST 回到預設值

#### Scenario: 調整順序不改變分隔卡

- **WHEN** 使用者將任一模組前移或後移，且該操作未改變「兩個 `cards` 模組相鄰」的邊界數
- **THEN** 每個存在的分隔卡欄位 MUST 保持不變

#### Scenario: 清單操作新建的邊界從預設開始

- **WHEN** 任一清單操作（新增、刪除、移動）使某個序號的分隔卡從不存在變為存在（例如刪除 `cards`、`miniCard`、`cards` 中間的小卡轉接模組，或移動小卡轉接模組使兩個 `cards` 模組相鄰）
- **THEN** 該序號的分隔卡 MUST 以預設欄位出現
- **AND** MUST NOT 帶有任何先前的欄位值

#### Scenario: 清單操作移除的邊界重置為預設

- **WHEN** 任一清單操作使某個序號的分隔卡從存在變為不存在（例如刪除或移動小卡轉接模組拆開原本相鄰的兩個 `cards` 模組）
- **THEN** 該序號的分隔卡欄位 MUST 回到預設值
- **AND** 之後任何操作重建該序號時 MUST 以預設欄位出現

#### Scenario: 移動使序號換到不同的實體邊界

- **WHEN** 清單為 `cards`、`dice`、`cards`、`cards`（分隔卡 1 在模組 3|4 之間），使用者將骰子模組後移，清單變為 `cards`、`cards`、`dice`、`cards`（分隔卡 1 在模組 1|2 之間）
- **THEN** 邊界數 MUST 保持 1
- **AND** 分隔卡 1 MUST 保留其全部欄位值，即使它所在的實體邊界已不同

### Requirement: 驗證與本地化

`game-box` 的全部面板文字、零件名稱、提示與驗證錯誤 MUST 提供 `zh-Hant` 與 `en` 翻譯，MUST NOT 直接渲染未翻譯的訊息鍵。模組相關的驗證錯誤 MUST 顯示在對應的模組項目上；分隔卡欄位的驗證錯誤 MUST 顯示在對應的分隔卡項目上。分隔卡文字過寬與封面圖稿超出安全區 MUST 以本地化錯誤回報、阻止生成與匯出，且 MUST NOT 以靜默縮小、省略或替代的方式處理。小卡轉接的欄位錯誤（小卡過寬或過高）MUST 以本地化錯誤回報並歸屬於該模組的對應欄位。

#### Scenario: 錯誤顯示在對應模組

- **WHEN** 模組 2 的骰子邊長超出範圍
- **THEN** 錯誤訊息 MUST 顯示在模組 2 的項目內
- **AND** 其他模組項目 MUST NOT 顯示該錯誤

#### Scenario: 小卡過寬回報欄位錯誤

- **WHEN** 模組 2 的小卡寬度沒有比卡片寬度窄至少 3 mm（即大於 `cardWidth` 減 3 mm）
- **THEN** 驗證 MUST 回報歸屬於模組 2 `miniCardWidth` 的欄位錯誤並阻止生成與匯出
- **AND** 錯誤訊息 MUST 帶出卡片寬度與小卡寬度兩個數值

#### Scenario: 兩種語系皆有文案

- **WHEN** 分別以 `zh-Hant` 與 `en` 開啟 game-box 面板
- **THEN** 全部標籤、提示與錯誤 MUST 以該語系顯示

#### Scenario: 分隔卡錯誤顯示在對應分隔卡

- **WHEN** `divider1Text` 超過長度上限
- **THEN** 錯誤訊息 MUST 顯示在 `divider1` 的項目內
- **AND** 其他分隔卡項目 MUST NOT 顯示該錯誤
