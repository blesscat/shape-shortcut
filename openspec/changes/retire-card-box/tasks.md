## 0. 前置條件

- [ ] 0.1 **前置**：確認 `add-game-box-card-presets`（branch `blesscat/game-box-card-presets`）已合併進 `main`，且本分支已 rebase 到包含它的 base 上（`git rebase origin/main`）。該 change 會把七組卡片尺寸 preset 加到 `game-box`，本 change 只消費其結果，不重做。若尚未合併，**本 change 不得開始實作**。
- [ ] 0.2 確認 rebase 後 `git status` 乾淨、`pnpm install --frozen-lockfile` 後 lockfile 未變更，並記錄 rebase 前的 `origin/main` SHA 供比對。
- [ ] 0.3 執行 `pnpm test` 與 `pnpm check` 取得基準，確認 rebase 後綠燈再動工。

## 1. 共用殼體升格（先行，game-box 行為 MUST NOT 改變）

> 本階段只搬移程式碼，不改任何邏輯。搬移必須逐字（verbatim），並以
> `cad-kernel-module-organization` 的「Readability splits are verbatim and
> behavior-preserving」規範為準。

- [ ] 1.1 建立 `src/cad-contract/units/card-storage-shell.ts`，把 `src/cad-contract/units/card-box.ts` 內**只有 game-box 會用到**的部分逐字搬過去：`CARD_BOX_CONFIGURATION`、`cardBoxInteriorWidth`、`cardBoxOuterWidth`、`cardBoxOuterDepth`、`cardBoxDividerWidth`、`cardBoxDividerTabCenterX`，以及 `CardBoxGeometry` 相關型別。搬移時保留原註解與常數值，僅調整檔名與匯出名稱。
- [ ] 1.2 建立 `src/cad-kernel/components/card-storage-shell/`，把下列檔案逐字搬過去並重新導出：`box.ts`（`buildCardBoxBoxFromGeometry`、`cardBoxInnerFrontY`、`CARD_BOX_CHANNEL_SLOT_DEPTH`）、`lid.ts`（`buildCardBoxLidFromGeometry`）、`divider.ts`（`buildCardBoxDividerFromGeometry`）、`geometry.ts`（`CardBoxGeometry`、`cardBoxGeometryOf`）、`text.ts`（`makeCardBoxTextShape`、`measureCardBoxText`）、`builder.ts`（僅 `flipLidForPrint`）。card-box 專用的 `cover.ts`、`svg-outline.ts`、`layout.ts`、`definition.ts` **不搬**，留在原處待刪。
- [ ] 1.3 把 `src/cad-kernel/components/game-box/builder.ts` 與 `geometry.ts` 的 import 改指向新模組，把 `src/cad-contract/units/game-box.ts` 的 import 改指向新合約檔；**不改動任何匯出名稱以外的部分**。
- [ ] 1.4 把 `src/cad-kernel/scene/proxy.ts`、`src/features/cad/progressive-preview/components.ts`、`tests/worker/game-box-frame.integration.test.ts`、`tests/e2e/game-box.spec.ts`、`tests/unit/game-box-panel.test.ts` 對 card-box 共用常數的 import 改指向新模組。
- [ ] 1.5 新增殼體特徵化測試：對同一組 cardWidth/cardHeight/storageDepth，搬移前後的殼體盒體、滑蓋、分隔板體積、bbox 與對稱差 MUST 一致（容差 0）。以此證明 game-box 的幾何沒有改變。

## 2. 移除 card-box 的產品表面

- [ ] 2.1 刪除 `src/features/cad/model-catalog/components/card-box.ts`，並從 `src/features/cad/model-catalog/index.ts` 移除 `cardBoxDefinition` 的匯出與 `modelDefinitions` 陣列中的項目。
- [ ] 2.2 刪除 `src/components/cad/component-panels/card-box/CardBoxComponentPanel.svelte`，並從 `src/components/cad/component-panels/index.svelte` 移除其 import 與 `modelId === 'card-box'` 的分支。
- [ ] 2.3 刪除 `src/workers/error-rules/card-box.ts`，並從 `src/workers/cad-worker-runtime.ts` 移除 `CARD_BOX_*` 的本地化分支（`cad-worker-runtime.ts` 的錯誤碼白名單若仍列 `CARD_BOX_GEOMETRY_INVALID` 一併移除）。
- [ ] 2.4 刪除 `src/components/cad/workspace/validation/model-raw-parsers/card-box.ts`，並從 `model-raw-parsers/index.ts` 移除其匯出與分派；從 `src/components/cad/workspace/validation/model-parameter-keys.ts` 移除 `card-box` 的參數鍵清單。
- [ ] 2.5 刪除整個 `src/features/cad/card-box-svg/`（`fingerprint.ts`、`parse-svg.ts`、`store.ts`），並從 `src/components/cad/workspace/runtime/model-generation.ts` 移除 `loadCardBoxCoverSvgForRequest` 的呼叫。
- [ ] 2.6 從 `src/features/cad/progressive-preview/components.ts` 移除 `cardBoxPreview` 與其 card-box 專用分支；從 `src/cad-kernel/scene/proxy.ts` 移除 `cardBoxProxy` 與 `modelId === 'card-box'` 的分派。
- [ ] 2.7 從 `src/cad-kernel/export/three-mf.ts` 移除 `card-box` 的模型設定分支；從 `src/workers/cad-worker-export.ts` 移除 card-box 的 3MF 檔名處理。
- [ ] 2.8 移除 `src/cad-contract/messages/index.ts` 的 `coverSvg` 欄位與 `CardBoxSvgOutlineData` import；移除 `src/cad-kernel/model/types.ts` 的 `KernelBuildContext.cardBoxCoverSvg` 與 `CardBoxSvgOutlineData` import；移除 `src/cad-contract/errors/index.ts` 的 `CARD_BOX_GEOMETRY_INVALID` 錯誤碼。
- [ ] 2.9 移除翻譯：`src/i18n/messages/{en,zh-Hant}/cad-panels.ts` 的 card-box 面板字串、`cad-workspace.ts` 的 `cad.presets.card-box.*` 與 `diagnostic.cardBox*`／`validation.cardBox*`、`models.ts` 的 `models.model.card-box.*`、`parameters.ts` 的 `parameters.cardBox*`。en 與 zh-Hant 必須同時移除，MUST NOT 留下孤兒 key。
- [ ] 2.10 刪除資產 `public/model-previews/card-box.webp`、`public/model-previews/card-box-dark.webp`。MUST 先確認沒有其他元件引用這兩個檔案。

## 3. 移除 card-box 的 component 註冊

- [ ] 3.1 刪除 `src/cad-kernel/components/card-box/`（含 `definition.ts`）。刪除後 MUST NOT 有任何 `src/cad-kernel/components/*/definition.ts` 註冊 `card-box`。
- [ ] 3.2 從 `src/cad-contract/units/model.ts` 移除 `'card-box'` 的 `ModelId` 聯集項目、`CardBoxParameterKey`／`CardBoxParameters` 型別、`validateModelParameters` 的 card-box 分支、`boundsForModel` 與匯出檔名函式的 card-box 分支。
- [ ] 3.3 從 `src/cad-contract/units/index.ts` 移除 card-box 的值與型別再匯出；從 `src/cad-contract/units/card-box.ts` 移除只屬於 card-box 的部分後刪除該檔案。
- [ ] 3.4 從 `src/features/cad/state/index.ts` 移除 `modelId === 'card-box'` 的預設參數分支。
- [ ] 3.5 從 `src/workers/cad-worker-generation.ts` 移除 `isCardBoxParameters`、`boundsForCardBox` 與 `command.modelId === 'card-box'` 的 `cardBoxCoverSvg` 傳遞與 multipart 判斷。
- [ ] 3.6 從 `src/components/cad/workspace/runtime/events.ts` 移除 `cardBoxFieldErrorFor` 與其呼叫點。

## 4. 舊連結轉址

- [ ] 4.1 新增 `src/pages/[locale]/cad/card-box.astro`，以 meta refresh 加 `window.location.replace` 導向同語系的 `/[locale]/cad/game-box`，比照既有的 `src/pages/cad/[modelId].astro` legacy 轉址寫法。Astro 的靜態路由 MUST 優先於 `[modelId].astro`，且 `getStaticPaths()` MUST 產生兩個語系各一條路徑。
- [ ] 4.2 確認 `src/pages/[locale]/cad/[modelId].astro` 與 `src/pages/cad/[modelId].astro` 的 `getStaticPaths()` 在 card-box 移除後不再產生 `/[locale]/cad/card-box`，避免與 4.1 的靜態路由衝突。
- [ ] 4.3 確認 `public/_redirects` 不需修改：既有的 `/cad/* → /zh-Hant/cad/:splat` 已把 legacy 路徑導到語系前綴，之後由 4.1 的頁面接管。
- [ ] 4.4 若 4.1 在 Astro 靜態路由上與 `[modelId].astro` 產生衝突，記錄衝突訊息並改用 `public/_redirects` 的 301 規則作為備援方案，兩者擇一， MUST NOT 同時啟用。

## 5. 測試計畫

### 5.1 刪除的測試（11 檔，2,197 行）

fast 群組（`tests/unit`，由 `scripts/test-groups.mjs` 歸類）：

- [ ] 5.1.1 `tests/unit/card-box-contract.test.ts`（233 行）
- [ ] 5.1.2 `tests/unit/card-box-layout.test.ts`（43 行）
- [ ] 5.1.3 `tests/unit/card-box-preview.test.ts`（58 行）
- [ ] 5.1.4 `tests/unit/card-box-svg-parse.test.ts`（140 行）
- [ ] 5.1.5 `tests/unit/card-box-svg-store.test.ts`（230 行）

cad 群組（`tests/worker`）：

- [ ] 5.1.6 `tests/worker/card-box-art.integration.test.ts`（287 行）
- [ ] 5.1.7 `tests/worker/card-box-divider.integration.test.ts`（239 行）
- [ ] 5.1.8 `tests/worker/card-box-geometry.integration.test.ts`（181 行）
- [ ] 5.1.9 `tests/worker/card-box-parts.integration.test.ts`（343 行）
- [ ] 5.1.10 `tests/worker/card-box.integration.test.ts`（351 行）

瀏覽器端：

- [ ] 5.1.11 `tests/e2e/card-box.spec.ts`（92 行）

### 5.2 保留但必須修改的測試（13 檔）

- [ ] 5.2.1 `tests/unit/cad-registry-baseline.fixture.ts`：移除 `'card-box'` 的 definition 項目、收集到的 id 清單中的 `'card-box'`，以及 4 條 `CARD_BOX_*` 的 error-rule golden case。
- [ ] 5.2.2 `tests/unit/error-mapping.test.ts`：移除 `MODEL_PARAMETERS_MISMATCH:card-box`、`CARD_BOX_DIVIDER_TEXT_TOO_WIDE`、`CARD_BOX_COVER_ART_OUTSIDE_SAFE_AREA`、`CARD_BOX_SVG_TOO_COMPLEX` 的案例與對應斷言。
- [ ] 5.2.3 `tests/unit/model-catalog.test.ts`：移除 `'card-box'` 的目錄、路由與參數斷言。
- [ ] 5.2.4 `tests/unit/model-preset-parameters.test.ts`：第 186 行的 `'card-box'` 改為 `'game-box'`（七組 preset 已由 `add-game-box-card-presets` 移入 game-box）。
- [ ] 5.2.5 `tests/unit/hsw-cell-kernel.test.ts`：移除 collected definition id 清單中的 `'card-box'`。
- [ ] 5.2.6 `tests/unit/game-box-panel.test.ts`：`cardBoxInteriorWidth` 的 import 改指向共用殼體合約。
- [ ] 5.2.7 `tests/worker/cad-geometry-baseline.fixture.ts`：移除 `'card-box'` 的 model 清單項、預設參數項與期望幾何項；`CARD_BOX_CONFIGURATION` 的 import 改指向共用殼體合約。
- [ ] 5.2.8 `tests/worker/game-box.integration.test.ts`：把「建構 card-box 再比較」的對照改為建構共用殼體再比較，保留原本的對稱差與交集體積斷言，斷言值 MUST NOT 放寬。
- [ ] 5.2.9 `tests/worker/game-box-frame.integration.test.ts`：`cardBoxInnerFrontY` 的 import 改指向共用殼體。
- [ ] 5.2.10 `tests/worker/scene-proxy.integration.test.ts`：移除 card-box 的 proxy 案例與 `CARD_BOX_CONFIGURATION` 的 import。
- [ ] 5.2.11 `tests/e2e/model-card-previews.spec.ts`：移除 `definition.id === 'card-box'` 的分支。
- [ ] 5.2.12 `tests/e2e/cad-progressive-preview.spec.ts`：移除 `model === 'card-box'` 的分支。
- [ ] 5.2.13 `tests/e2e/game-box.spec.ts`：`cardBoxInteriorWidth` 的 import 改指向共用殼體合約。

### 5.3 新增的測試

- [ ] 5.3.1 殼體特徵化測試（見 1.5）：搬移前後的幾何 MUST 完全一致。
- [ ] 5.3.2 轉址 e2e：`/zh-Hant/cad/card-box` MUST 導向 `/zh-Hant/cad/game-box`；`/en/cad/card-box` MUST 導向 `/en/cad/game-box`。
- [ ] 5.3.3 目錄斷言：`/models` 的 model chooser MUST NOT 再列出 card-box，且 MUST 仍列出 game-box。
- [ ] 5.3.4 持久化斷言：讀取 `shape-shortcut.component-parameters` 時 MUST 忽略殘留的 `card-box` 條目，且在下一次寫入後該條目 MUST 已被移除。

### 5.4 完整執行

- [ ] 5.4.1 `pnpm check`（`tsc --noEmit` + `svelte-check`）必須通過。
- [ ] 5.4.2 `pnpm exec prettier --check` 對所有 touched 檔案必須通過。
- [ ] 5.4.3 `pnpm test`（完整 vitest：fast 群組 + cad 群組）必須通過。
- [ ] 5.4.4 `pnpm test:e2e` 中受影響的瀏覽器規格必須通過：`tests/e2e/game-box.spec.ts`、`tests/e2e/model-card-previews.spec.ts`、`tests/e2e/cad-progressive-preview.spec.ts`，加上 5.3.2／5.3.3 的新規格。
- [ ] 5.4.5 `pnpm build` 必須成功，且建置產物 MUST NOT 再包含 `card-box` 的靜態路徑，但 MUST 包含轉址頁。
- [ ] 5.4.6 `pnpm test:branch --base origin/main` 作為最終分支檢查（依 repo 慣例一律帶 `--base origin/main`）。

### 5.5 不需要修改的腳本

- [ ] 5.5.1 `scripts/affected-tests.mjs` 與 `scripts/test-groups.mjs` **MUST NOT** 修改：兩者都以 glob／前綴分類，盤點確認沒有任何 card-box 專屬條目（`componentAssetMappings` 沒有 `card-box` 前綴，`nativeCadUnitTests` 沒有 card-box 檔案）。刪除 card-box 測試檔不需要腳本變更，僅需確認刪除後 `tests/worker/**/*.test.ts` 與 `tests/unit/**/*.test.ts` 的分類仍正確。

## 6. 規格同步與收尾

- [ ] 6.1 同步階段另行處理兩處 delta 動不了的主規格內容：
  (a) `openspec/specs/game-box/spec.md` 的 Purpose 目前仍寫著「沿用 `card-box` 的設計」，delta 不會改寫既有 capability 的 Purpose，必須直接編輯該主規格檔；
  (b) 四個情境標題仍帶 `card-box` 字樣 —— `game-box` 的「card-box 不受影響」、「滑蓋與 card-box 相同」、「分隔板與 card-box 相容」，以及 `component-parameter-presets` 的「card-box 宣告七組卡片尺寸 preset」。OpenSpec 2.0.0 以情境標題作為識別鍵，MODIFIED 區塊一旦更名就會被視為「刪除舊情境 + 新增新情境」而遭拒絕（`RENAMED Requirements` 只支援 requirement 名稱，不支援情境名稱）。因此 delta 保留原標題以通過驗證，改名 MUST 在 delta 套用之後、直接於主規格上進行；`openspec/specs/component-parameter-presets/spec.md` 同理。
- [ ] 6.2 執行 `openspec validate --specs` 確認主規格有效。基準：本 change 之前
  既有主規格為 `65 passed, 0 failed`；`--strict` 模式下倉庫既有主規格本來就有
  大量「requirement text > 500 characters」警告（基準 `9 passed, 57 failed`），
  因此 `--strict` 只用於本 change 自己的 delta 與本 change 觸及的三個
  capability（`card-storage-shell`、`game-box`、`component-parameter-presets`），
  不得要求全庫 `--strict` 變綠。本 change 套用後預期為 `10 passed, 56 failed`
  （多一項 `card-storage-shell` 通過，少一項已退休的 `card-box`）。
- [ ] 6.3 歸檔時執行 `openspec archive retire-card-box`；`.openspec.yaml` 已設定 `retire_capabilities: true`，歸檔會刪除 `openspec/specs/card-box/spec.md` 並建立 `openspec/specs/card-storage-shell/spec.md`。若未設定 `retire_capabilities: true`，歸檔會以「Spec must have at least one requirement」中止且不寫入任何檔案。
- [ ] 6.4 歸檔產物 **不發布**：`.gitignore` 第 12 行已忽略 `openspec/changes/archive/`
  （`git check-ignore` 已確認）。歸檔時 MUST NOT 用 `git add -f` 覆蓋這條忽略規則，
  歸檔檔案只留在本機。
