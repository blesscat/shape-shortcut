# Design

## Context

### card-box 的盤點

`git grep -n -i -l -E 'card-box|cardBox|CARD_BOX'` 命中 **77 個檔案、1,373 行**；
另有 4 個僅以檔名出現的資產檔（2 張預覽圖、2 個 BREP 參考幾何）。

| 群組 | 檔案數 | 比對行數 |
| --- | --- | --- |
| 合約 `src/cad-contract` | 6 | 201 |
| Kernel `src/cad-kernel` | 15 | 273 |
| Worker `src/workers` | 4 | 31 |
| 功能層 `src/features` | 8 | 152 |
| UI `src/components` | 8 | 126 |
| 翻譯 `src/i18n` | 8 | 118 |
| 測試 `tests/` | 25 | 434 |
| OpenSpec `openspec/` | 3 | 38 |
| 腳本 `scripts/` | 0 | 0 |
| **合計** | **77** | **1,373** |

`card-box` 自有、刪除時會整份移除的內容：

- **原始碼 18 檔、3,962 行**：`src/cad-contract/units/card-box.ts`（603）、
  `src/cad-kernel/components/card-box/` 10 檔（1,971）、Svelte 面板（503）、
  raw parser（56）、SVG 匯入三檔（620）、目錄定義（164）、error rules（45）。
- **測試 11 檔、2,197 行**：unit 5 檔、worker 5 檔、e2e 1 檔。
- **規格 1 檔**：`openspec/specs/card-box/spec.md`（17 個 requirement）。
- **資產 4 檔**：`public/model-previews/card-box{,-dark}.webp`（12,932 bytes）、
  `tests/fixtures/card-box/{box-floor-fixed,lid}.brep`（364,059 bytes）。

### game-box 對 card-box 程式碼的真實依賴

這是本 change 最重要的發現：**game-box 直接 import card-box 的 kernel 與合約程式碼。**

| 消費者 | 匯入來源 |
| --- | --- |
| `src/cad-kernel/components/game-box/builder.ts:13-16` | `buildCardBoxBoxFromGeometry`、`flipLidForPrint`、`buildCardBoxDividerFromGeometry`、`buildCardBoxLidFromGeometry` |
| `src/cad-kernel/components/game-box/geometry.ts:9-10` | `cardBoxInnerFrontY`、`CardBoxGeometry` |
| `src/cad-contract/units/game-box.ts:3-8` | `CARD_BOX_CONFIGURATION`、`cardBoxDividerWidth`、`cardBoxInteriorWidth`、`cardBoxOuterDepth`、`cardBoxOuterWidth` |
| `src/features/cad/progressive-preview/components.ts:16-22` | 共用常數（game-box 的漸進式預覽亦使用） |
| `src/cad-kernel/scene/proxy.ts:12-17` | 共用常數（game-box 的 proxy 於 `:363` 使用 `cardBoxInteriorWidth`） |
| `tests/worker/game-box.integration.test.ts:14-16`、`tests/worker/game-box-frame.integration.test.ts:2`、`tests/e2e/game-box.spec.ts:4` | 共用幾何與常數 |

傳遞閉包中，game-box 真正需要的 kernel 為 `box.ts`(475) + `lid.ts`(363) +
`divider.ts`(258) + `text.ts`(206) + `builder.ts`(205，僅 `flipLidForPrint`) +
`geometry.ts`(32)＝**約 1,539 行**；合約側約 120 行（`CARD_BOX_CONFIGURATION` 與
5 個尺寸函式）。`cover.ts`、`svg-outline.ts`、`layout.ts`、`definition.ts`
（約 432 行）純屬 card-box 專用。

**判讀**：此依賴是「共用幾何實作」而非「共用行為」。只要把共用子集合以
逐字搬移（verbatim move）的方式移到中立模組，game-box 的幾何、參數、匯出
檔名與行為都不會改變。因此本 change 不觸發 stop condition，但搬移必須視為
獨立且可驗證的一步。

### OpenSpec 如何表達「移除整個 capability」

已於 `/tmp` 的獨立沙盒實測確認（openspec 2.0.0）：

1. 差異規格在 `specs/<capability>/spec.md` 以 `## REMOVED Requirements` 列出
   **該 capability 的每一個 requirement**，每個都必須帶 `**Reason**` 與
   `**Migration**`；REMOVED 的 requirement 不需要 scenario。
2. change 的 `.openspec.yaml`（除 `schema:` 外）必須加
   `retire_capabilities: true`。少了它，archive 會以
   「Spec must have at least one requirement」中止，且不會寫入任何檔案。
3. 加上後，archive 會刪除 `openspec/specs/<capability>/spec.md` 並把 change
   移入 `openspec/changes/archive/<date>-<change>/`。

## Goals / Non-Goals

**Goals:**

- 讓 `card-box` 離開模型目錄，且不留下使用者可達卻無維護的半死程式碼。
- 保持 `game-box` 的幾何、參數、匯出檔名、route 與行為**完全不變**。
- 把 game-box 依賴的殼體幾何升格為一級共用模組，讓「卡片收納盒」這份
  幾何契約不再依附在一個已下架的 component 上。
- 讓既有的 `/[locale]/cad/card-box` 連結落到仍有功能的 `game-box`。
- 不遺失任何規範性（normative）幾何契約。

**Non-Goals:**

- 不改變 `game-box` 的幾何、參數範圍、匯出格式或檔名。
- 不變更 `card-box` 以外任何 component 的 `modelId`、route、參數或幾何。
- 不改動 `add-game-box-card-presets` 的內容；本 change 只消費它的結果。
- 不做 localStorage 資料遷移（既有紀錄可安全失效）。
- 不在本 change 內合併 `main` 或發布 PR。

## Decisions

### 選項 A：隱藏（只下架目錄入口）

**做法**：在 `src/features/cad/model-catalog/components/card-box.ts` 的
`cardBoxDefinition` 加上 `chooserHidden: true`。目錄的
`groupModelDefinitions` 會濾掉 `chooserHidden` 的項目，因此 `card-box` 不再
出現在 `/models` 選單。

**觸及檔案**：3 個。
`src/features/cad/model-catalog/components/card-box.ts`（1 行）、
`openspec/changes/retire-card-box/specs/card-box/spec.md`（把「Model chooser
列出 card-box」這個「MUST NOT 被隱藏」的情境改掉）、
以及一則 delta 說明目錄行為。

**使用者效果**：`/models` 不再出現 Card Box。**直接 URL 仍然完全可用**——
`src/pages/[locale]/cad/[modelId].astro` 的 `getStaticPaths()` 是從
`modelDefinitions` 產生，而 `chooserHidden` 不影響它，所以
`/zh-Hant/cad/card-box` 與 `/en/cad/card-box` 照舊開工，封面圖稿、SVG 匯入、
分隔板文字、七組 preset、雙色 3MF 全部保留。

**保存狀態**：`shape-shortcut.component-parameters` 裡的 `card-box` 條目**仍然
有效**（`validatedEntries` 與 `serializeEntries` 都只遍歷 `modelDefinitions`，
`card-box` 仍在其中）；`shape-shortcut:card-box-cover-svg:v1` 仍被讀寫。

**風險**：最低。唯一的規範性風險是 card-box spec 原本要求 card-box 必須被
列出且不得隱藏，不改就會與程式碼互相矛盾。

**工作量**：最小。產品程式碼 1 行，規格 1 份 delta。

**弱點**：留下 3,962 行無人可達的原始碼、2,197 行測試、17 條 requirement
與 4 個資產檔；而且七組 preset 會同時存在於兩個 component（另一個 worker
正在把 preset 搬進 game-box），變成重複的產品表面。這不符合 owner 說的
「整個下架」。

### 選項 B：完全移除

**做法**：刪除 component、合約、error rules、面板、翻譯、資產、測試與
`card-box` capability 規格。

**前置步驟（不可省略）**：game-box 的 import 必須先有去處。把共用殼體幾何
逐字搬到中立模組（例如 `src/cad-kernel/components/card-storage-shell/` 與
`src/cad-contract/units/card-storage-shell.ts`），再把 game-box 的 import
改指向新位置，最後才刪 card-box。

**觸及檔案**：約 44 個刪除 + 28 個修改。刪除 3,962 行原始碼、2,197 行測試、
1 個規格檔與 4 個資產檔；搬移約 1,539 行 kernel + 120 行合約。

**使用者效果**：Card Box 從選單與網址都消失。

**直接 URL**：`getStaticPaths()` 不再產生 `/[locale]/cad/card-box`，Astro 靜態
站台會回 404（`/cad/card-box` 這條 legacy 路徑在 Cloudflare 會先被
`public/_redirects` 的 `/cad/* → /zh-Hant/cad/:splat` 轉成
`/zh-Hant/cad/card-box`，然後才會 404）。除非另外加轉址。

**保存狀態**：`shape-shortcut.component-parameters` 的 `card-box` 條目會變成
死資料——讀取時因為 `validatedEntries` 只遍歷 `modelDefinitions` 而被忽略，
**下一次任何 component 寫入參數時就會被 `serializeEntries` 順手清掉**，
不需要遷移。`shape-shortcut:card-box-cover-svg:v1` 變成沒人讀的孤兒
（上限 256 KB）。

**風險**：中高。搬移只要不是逐字，game-box 幾何就會變；而 card-box 規格裡
那些帶容差的「參考幾何比對」是**目前唯一的規範性殼體幾何契約**，整份刪掉
等於 normative 契約消失（game-box 規格會變成指向一個已不存在的 component）。
另外 game-box 規格裡三個「與 card-box 比較」的情境必須改寫。

**工作量**：最大。

### 選項 C：下架 component、把共用殼體升格為一級模組（建議採行）

**做法**：刪除的內容與選項 B 相同（同一份刪除清單），但另外做兩件選項 B
只做隱含假設的事：

1. **共用殼體升格**：把 game-box 依賴的幾何與常數，逐字搬到中立的
   `card-storage-shell` 模組與新的 `card-storage-shell` capability，並把搬移
   本身當成一個有獨立驗證的步驟（逐字搬移 + 幾何特徵化測試），使
   game-box「行為不變」這件事是可證的，而不是靠人工複查 diff。
2. **永久轉址**：`/[locale]/cad/card-box` → `/[locale]/cad/game-box`。

**觸及檔案**：與選項 B 同級（約 44 刪 + 28 改），外加 1 個轉址頁
（`src/pages/[locale]/cad/card-box.astro`）與其 e2e 斷言。

**使用者效果**：Card Box 從選單與網址都消失；舊連結落到功能相近且仍在維護的
Game Box（七組卡片尺寸 preset 已經在那裡）。

**直接 URL**：轉址後不再是 404，而是 302/頁面導向到 game-box。

**保存狀態**：與選項 B 相同——`card-box` 參數條目自動失效並在下一次寫入時
被清掉；SVG 匯入紀錄變成孤兒。

**風險**：中。幾何風險由「逐字搬移 + 特徵化測試」控制；剩下的風險主要是
改寫 game-box 規格的三個比較情境，以及清掉跨元件的測試耦合。

**工作量**：與選項 B 相當，但多一份可稽核的保證與一個小轉址頁。

### 轉址是否值得

值得，但只有一個前置條件：轉址目標必須真的能承接舊連結的用途。舊的
card-box 連結多半帶著「卡片收納盒」的語意，而 `game-box` 的第一個模組就是
卡片區、七組卡片尺寸 preset 也已移過去，因此 `game-box` 是合理的落點。

實作方式有二：

- **`public/_redirects`（Cloudflare）**：加兩條 `/zh-Hant/cad/card-box … 301`
  與 `/en/cad/card-box … 301`。最省事，但只在正式站台生效，本機 dev server
  與 e2e 測試都驗不到。
- **Astro 靜態頁**：`src/pages/[locale]/cad/card-box.astro`，用 meta refresh 加
  `window.location.replace`，比照既有的 `src/pages/cad/[modelId].astro`
  legacy 轉址寫法。Astro 的靜態路由優先於 `[modelId].astro`，且 dev 與
  正式站一致、可用 e2e 斷言。**建議採這個。**

兩者不互斥，但只做 Astro 頁即可，`_redirects` 不必動。

### 建議

**採選項 C。**

理由：

1. **符合 owner 的原話**。owner 說的是「整個下架 card-box」。選項 A 只下架
   一個入口，程式碼與規格原封不動留下來，是「半下架」，與決策不符。
2. **不留死碼**。選項 A 會留下 3,962 行原始碼、2,197 行測試與 17 條
   requirement 給一個沒有人能開到的元件；而 preset 又已經搬進 game-box，
   兩個 component 會長期並存維護同一份幾何。
3. **不傷 game-box**。真正的風險不在「刪掉 card-box」，而在「動到 game-box
   依賴的幾何」。選項 C 把這個風險隔離成一個逐字搬移步驟，並且用特徵化
   測試證明 game-box 的幾何沒有變。
4. **不丟契約**。card-box 規格裡的殼體幾何容差是唯一的 normative 來源。
   選項 B 會讓它消失；選項 C 把它搬到 `card-storage-shell` capability，
   game-box 規格改為引用該能力。
5. **舊連結有去處**。轉址成本只是一個小頁面，卻避免舊連結直接 404。

### 規格差異的形狀

| 差異檔 | 內容 |
| --- | --- |
| `specs/card-box/spec.md` | `## REMOVED Requirements` 列出全部 17 條 requirement，每條帶 Reason 與 Migration；配合 `.openspec.yaml` 的 `retire_capabilities: true` 退休整個 capability |
| `specs/card-storage-shell/spec.md` | 新 capability。以 `## ADDED Requirements` 承接共用殼體的規範性契約（盒體／滑蓋／分隔板幾何、卡片尺寸參數語意、列印方位與組裝框架） |
| `specs/game-box/spec.md` | `## MODIFIED Requirements`：把指向 `card-box` 的引用改為指向 `card-storage-shell`，並改寫三個跨元件比較情境 |
| `specs/component-parameter-presets/spec.md` | `## MODIFIED Requirements`：宣告七組卡片尺寸 preset 的 component 從 `card-box` 改為 `game-box` |

`card-storage-shell` 是新 capability，其每條 requirement 的描述必須
≤ 500 字元（`--strict` 的硬性規則），因此原本超長的「盒體幾何」「滑蓋幾何」
「分隔板幾何」會被**拆成多條單一行為的 requirement**，原有的情境與容差值
保留不刪；程式碼端則是逐字搬移。規格文字是「拆」，程式碼是「搬」。

### OpenSpec 2.0.0 的兩個硬性限制（已實測確認）

1. **情境標題是識別鍵，不能改名。** MODIFIED 區塊必須保留現行主規格的每一個
   情境標題；一改名就會被判定為「刪除舊情境 + 新增新情境」而遭驗證拒絕。
   `## RENAMED Requirements` 只處理 requirement 名稱（FROM:/TO:），不處理情境
   名稱；同一個 requirement 同時放進 REMOVED 與 ADDED 也會被拒絕。因此下列四個
   情境標題在 delta 中維持原樣，內容改為指向共用殼體，改名留到同步階段直接
   編輯主規格：
   - `game-box`：「card-box 不受影響」、「滑蓋與 card-box 相同」、
     「分隔板與 card-box 相容」
   - `component-parameter-presets`：「card-box 宣告七組卡片尺寸 preset」
2. **整個 capability 的退休需要 `retire_capabilities: true`。** 只有
   `## REMOVED Requirements` 是不夠的：歸檔會以
   「Spec must have at least one requirement」中止，且不寫入任何檔案。

## 保存狀態的處理

| 儲存位置 | 內容 | 選項 A | 選項 B / C |
| --- | --- | --- | --- |
| `shape-shortcut.component-parameters` → `values.legacy['card-box']`（另有 `desk`/`wall` bucket） | card-box 的參數快照 | 仍有效，繼續還原 | 讀取時被忽略；**下一次任何 component 寫入參數時由 `serializeEntries` 自動清除**，不需遷移 |
| `shape-shortcut:card-box-cover-svg:v1` | 匯入的封面 SVG 輪廓（上限 256 KB） | 仍被讀寫 | 沒有任何程式碼再讀它，成為孤兒；建議保留不動（見開放問題） |
| URL query | 沒有任何 query 帶 `modelId`；`?system=` 只帶 OpenGrid 系統脈絡，`?preview=` 只帶縮圖呈現 | 不變 | 不變 |
| `public/model-previews/card-box*.webp` | 目錄預覽圖 | 保留 | 刪除（無其他元件引用） |

## 開放問題（需 owner 決定）

1. **下架的範圍**：採選項 A、B 還是 C？本 change 以選項 C 提案。
2. **舊連結**：要轉址到 `game-box`，還是接受 404？本 change 以轉址提案。
3. **轉址方式**：用 Astro 靜態頁（dev／正式站一致、可 e2e 驗證）還是
   `public/_redirects`（只生效於正式站台）？本 change 以 Astro 頁提案。
4. **SVG 匯入殘留紀錄**：`shape-shortcut:card-box-cover-svg:v1` 要保留不動，
   還是在實作時順手清除？清除需要一次性讀寫程式碼，建議保留不動。
5. ~~**七組 preset 的翻譯 key**~~ — **已由 `add-game-box-card-presets` 決定**：
   新 key 為 `cad.presets.game-box.*`，`en` 與 `zh-Hant` 皆有。舊的
   `cad.presets.card-box.*` 隨 card-box 翻譯一併移除，無須再問 owner。
6. **game-box 規格的跨元件比較情境**：原本寫「game-box 的 lid 與 card-box 的
   lid 對稱差 ≤ 1 mm³」。card-box 下架後，這個比較對象要改成
   `card-storage-shell` 的參考幾何（保留 BREP fixture），還是直接刪掉這個
   跨元件情境、只保留 game-box 自己的特徵化斷言？
7. **`card-storage-shell` capability 的邊界**：目前規劃承接「盒體／滑蓋／
   分隔板幾何 + 卡片尺寸參數語意 + 列印方位」三塊。封面片幾何與版面要不要
   一併搬過去？本 change 判斷**不要**——`game-box` 沒有封面片，搬過去會讓新
   capability 承載沒有人用的規範。
