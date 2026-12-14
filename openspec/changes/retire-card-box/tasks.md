## 0. 前置條件

- [x] 0.1 **前置**：確認 #214（card 尺寸 preset）、#215（骰子匣與槽架）、#216（封面卡與分隔卡）、#217（mini-card 轉接）、#218（3MF metadata 拆分）皆已合併進 `main`，且本分支已 rebase 到包含它們的 base 上（`git rebase origin/main`）。**已合併，本 change 得以開始實作。**
- [x] 0.2 確認 rebase 後 `git status` 乾淨、`pnpm install --frozen-lockfile` 後 lockfile 未變更，並記錄 rebase 的 base SHA：`a57a9e3`（`origin/main`）。
- [x] 0.3 確認 `origin/main` 的實際盤點：`git grep -n -i -E "card-?box|CARD_BOX" origin/main`，以此重建本 change 的每一份檔案清單（取代 proposal 裡過期的清單）。

## 1. 共用殼體升格（先行，game-box 行為 MUST NOT 改變）

> 本階段只搬移程式碼，不改任何邏輯。搬移必須逐字（verbatim），並以
> `cad-kernel-module-organization` 的「Readability splits are verbatim and
> behavior-preserving」規範為準。

- [x] 1.1 **先記錄殼體幾何**：在任何搬移之前，先記下 game-box 今日建構的盒體、滑蓋與分隔板體積、bbox 與 solid 數量（四組組態：預設 game-box、最小、最大、混合模組），作為 `tests/worker/card-storage-shell.fixture.ts` 的記錄值。
- [x] 1.2 建立 `src/cad-contract/units/card-storage-shell.ts`，把 `src/cad-contract/units/card-box.ts` 內共用部分逐字搬過去：`CARD_BOX_CONFIGURATION`、`cardBoxInteriorWidth`、`cardBoxOuterWidth`、`cardBoxOuterDepth`、`cardBoxDividerWidth`、`cardBoxDividerTabCenterX`、`cardBoxToken`、`CardBoxParameters`、`CardBoxStyle`、`CardBoxTabPosition`、`CardBoxSvgPoint`／`CardBoxSvgOutlineGroup`／`CardBoxSvgOutlineData`。card-box 專屬的驗證器、bounds、匯出檔名與零件清單留在 `card-box.ts`，隨元件一併刪除。
- [x] 1.3 建立 `src/cad-kernel/components/card-storage-shell/`，把下列檔案逐字搬過去：`box.ts`（`CARD_BOX_CHANNEL_SLOT_DEPTH`、`cardBoxInnerFrontY`、`buildCardBoxBoxFromGeometry`）、`lid.ts`（`buildCardBoxLidFromGeometry`、`lidStageBuild`）、`divider.ts`（`CardBoxArtPartBuild`、`buildCardBoxDividerFromGeometry`、`buildCardBoxDivider`）、`geometry.ts`（`CardBoxGeometry`、`cardBoxGeometryOf`）、`text.ts`（`makeCardBoxTextShape`、`measureCardBoxText`）、`builder.ts`（`flipLidForPrint`）。card-box 專用的 `cover.ts`、`svg-outline.ts`、`layout.ts`、`definition.ts`、`three-mf.ts` **不搬**，留在原處待刪。
- [x] 1.4 把 `src/cad-kernel/components/game-box/`（`builder.ts`、`cover.ts`、`geometry.ts`）、`src/cad-contract/units/game-box.ts`、`src/features/cad/game-box-cover-svg/`、`src/cad-kernel/scene/proxy.ts` 的 import 改指向新模組；**不改動任何匯出名稱以外的部分**。
- [x] 1.5 新增殼體特徵化測試 `tests/worker/card-storage-shell.test.ts`：對四組組態的盒體、滑蓋與分隔板，體積（相對容差 1e-6）、bbox（絕對容差 1e-4 mm）與 solid 數量 MUST 與 1.1 記錄的值一致（容差 0 變更）。以此證明 game-box 的幾何沒有改變。
- [x] 1.6 識別名稱維持 `cardBox*` 不變（design.md 決策 1）：改名為 `cardStorageShell*` 是另一個 change，且 MUST NOT 改變任何輸出。

## 2. 移除 card-box 的產品表面

- [x] 2.1 刪除 `src/features/cad/model-catalog/components/card-box.ts`，並從 `src/features/cad/model-catalog/index.ts` 移除 `cardBoxDefinition` 的匯出與 `modelDefinitions` 陣列中的項目。
- [x] 2.2 刪除 `src/components/cad/component-panels/card-box/CardBoxComponentPanel.svelte`，並從 `src/components/cad/component-panels/index.svelte` 移除其 import 與 `modelId === 'card-box'` 的分支。
- [x] 2.3 刪除 `src/workers/error-rules/card-box.ts`，並從 `src/workers/cad-worker-runtime.ts` 移除 `CARD_BOX_*` 的本地化分支。
- [x] 2.4 刪除 `src/components/cad/workspace/validation/model-raw-parsers/card-box.ts`，並從 `model-raw-parsers/index.ts` 移除其匯出與分派；從 `src/components/cad/workspace/validation/model-parameter-keys.ts` 移除 `card-box` 的參數鍵清單。
- [x] 2.5 刪除整個 `src/features/cad/card-box-svg/`（`fingerprint.ts`、`parse-svg.ts`、`store.ts`），並從 `src/components/cad/workspace/runtime/model-generation.ts` 移除 `loadCardBoxCoverSvgForRequest` 的呼叫。
- [x] 2.6 從 `src/features/cad/progressive-preview/components.ts` 移除 `cardBoxPreview` 與其 card-box 專用分支；從 `src/cad-kernel/scene/proxy.ts` 移除 `cardBoxProxy` 與 `modelId === 'card-box'` 的分派。
- [x] 2.7 從 `src/cad-contract/errors/index.ts` 與 `src/cad-contract/messages/index.ts` 移除 `CARD_BOX_GEOMETRY_INVALID` 錯誤碼。`coverSvg` 建構內容欄位 MUST 保留（`game-box` 仍在使用）。
- [x] 2.8 從 `src/components/cad/workspace/runtime/events.ts` 移除 `cardBoxFieldErrorFor` 與其呼叫點。
- [x] 2.9 移除翻譯：`src/i18n/messages/{en,zh-Hant}/cad-panels.ts` 的 `panel.cardBox.*`、`cad-workspace.ts` 的 `cad.presets.card-box.*` 與 `diagnostic.cardBox*`／`validation.cardBox*`、`models.ts` 的 `models.model.card-box.*`、`parameters.ts` 的 `parameters.cardBox*`。en 與 zh-Hant 必須同時移除，MUST NOT 留下孤兒 key。
- [x] 2.10 刪除資產 `public/model-previews/card-box.webp`、`public/model-previews/card-box-dark.webp`（已確認無其他檔案引用）。

## 3. 移除 card-box 的 component 註冊

- [x] 3.1 刪除 `src/cad-kernel/components/card-box/`（含 `definition.ts`）。刪除後 MUST NOT 有任何 `src/cad-kernel/components/*/definition.ts` 註冊 `card-box`；`card-storage-shell` 沒有 `definition.ts`，故不註冊為 component。
- [x] 3.2 從 `src/cad-contract/units/model.ts` 移除 `'card-box'` 的 `ModelId` 聯集項目、`CardBoxParameterKey` 聯集項目、`{ modelId: 'card-box' }` 參數聯合、`validateModelParameters` 的 card-box 分支、`boundsForModel` 與匯出檔名函式的 card-box 分支。
- [x] 3.3 刪除 `src/cad-contract/units/card-box.ts`（驗證器、bounds、匯出檔名）；從 `src/cad-contract/units/index.ts` 移除其值與型別再匯出。
- [x] 3.4 從 `src/features/cad/state/index.ts` 移除 `modelId === 'card-box'` 的預設參數分支。
- [x] 3.5 從 `src/workers/cad-worker-generation.ts` 移除 `boundsForCardBox`、`isCardBoxParameters`、`command.modelId === 'card-box'` 的 `coverSvg` 傳遞與 multipart 判斷；從 `src/workers/cad-worker-export.ts` 移除 card-box 的 3MF 檔名處理。

## 4. 舊連結

- [x] 4.1 確認 `src/pages/[locale]/cad/[modelId].astro` 與 `src/pages/cad/[modelId].astro` 的 `getStaticPaths()` 在 card-box 移除後不再產生 `/[locale]/cad/card-box`：兩者的路徑皆由 model 目錄產生，目錄已無 card-box，故該路徑不會被生成，舊連結回 404。
- [x] 4.2 **不新增轉址頁**：owner 決策接受 404。`public/_redirects` 不需修改（既有的 `/cad/* → /zh-Hant/cad/:splat` 仍將 legacy 路徑導到語系前綴，而該語系路徑不存在即為 404）。

## 5. 測試計畫

### 5.1 刪除的測試（11 檔）

fast 群組（`tests/unit`，由 `scripts/test-groups.mjs` 歸類）：

- [x] 5.1.1 `tests/unit/card-box-contract.test.ts`
- [x] 5.1.2 `tests/unit/card-box-layout.test.ts`
- [x] 5.1.3 `tests/unit/card-box-preview.test.ts`
- [x] 5.1.4 `tests/unit/card-box-svg-parse.test.ts`
- [x] 5.1.5 `tests/unit/card-box-svg-store.test.ts`

cad 群組（`tests/worker`）：

- [x] 5.1.6 `tests/worker/card-box-art.integration.test.ts`
- [x] 5.1.7 `tests/worker/card-box-divider.integration.test.ts`
- [x] 5.1.8 `tests/worker/card-box-geometry.integration.test.ts`
- [x] 5.1.9 `tests/worker/card-box-parts.integration.test.ts`
- [x] 5.1.10 `tests/worker/card-box.integration.test.ts`

瀏覽器端：

- [x] 5.1.11 `tests/e2e/card-box.spec.ts`

### 5.2 保留但必須修改的測試

- [x] 5.2.1 `tests/unit/cad-registry-baseline.fixture.ts`：移除 `'card-box'` 的 definition 項目、收集到的 id 清單中的 `'card-box'`，以及 4 條 `CARD_BOX_*` 的 error-rule golden case 與 `ERROR_STAGE_RULE_NAMES` 中的 card-box 名稱。**只**移除 card-box 項目，其他 component 的條目 MUST NOT 改動。
- [x] 5.2.2 `tests/unit/error-mapping.test.ts`：移除 card-box 的錯誤案例與對應斷言。
- [x] 5.2.3 `tests/unit/model-catalog.test.ts`：移除 `'card-box'` 的目錄與路由斷言（chooser 與 family 兩處清單）。
- [x] 5.2.4 `tests/unit/model-preset-parameters.test.ts`：移除 card-box 的 preset 案例與匯出；宣告 presets 的 component 清單改為 `opengrid-stackable-box` 與 `game-box`。
- [x] 5.2.5 `tests/unit/hsw-cell-kernel.test.ts`：移除 collected definition id 清單中的 `'card-box'`。
- [x] 5.2.6 `tests/unit/three-mf-component-meta.test.ts`：移除 card-box 的 3MF metadata 記錄；collector 測試的模組路徑改用仍存在的 component。
- [x] 5.2.7 `tests/worker/cad-geometry-baseline.fixture.ts`：移除 `'card-box'` 的 model 清單項、預設參數項與期望幾何項。**只**移除 card-box 項目，`game-box` 的項目 MUST NOT 改動。
- [x] 5.2.8 `tests/worker/game-box.integration.test.ts`：把「建構 card-box 再比較」的對照改為建構共用殼體再比較，保留原本的對稱差與交集體積斷言，斷言值 MUST NOT 放寬。
- [x] 5.2.9 `tests/worker/game-box-divider.integration.test.ts`：對照改為共用殼體的分隔板建構器。
- [x] 5.2.10 `tests/worker/game-box-frame.integration.test.ts`、`tests/worker/game-box-mini-card.integration.test.ts`、`tests/unit/game-box-panel.test.ts`、`tests/e2e/game-box.spec.ts`：`cardBox*` 的 import 改指向共用殼體。
- [x] 5.2.11 `tests/worker/scene-proxy.integration.test.ts`：移除 card-box 的 proxy 案例與 `CARD_BOX_CONFIGURATION` 的 import。
- [x] 5.2.12 `tests/e2e/model-card-previews.spec.ts`：移除 `definition.id === 'card-box'` 的分支。
- [x] 5.2.13 `tests/e2e/cad-progressive-preview.spec.ts`：移除 `model === 'card-box'` 的分支。

### 5.3 新增的測試

- [x] 5.3.1 殼體特徵化測試（見 1.1／1.5）：搬移前後的幾何 MUST 完全一致。
- [x] 5.3.2 持久化斷言（`tests/unit/retired-card-box-state.test.ts`）：讀取持久化紀錄時 MUST 忽略殘留的 `card-box` 條目，且在下一次寫入後該條目 MUST 已被移除；其他 component 的條目 MUST 保留。
- [x] 5.3.3 共用場景斷言：名為 `card-box` 的 playground 場景 MUST 以 `diagnostic.sceneUnknownModel` 被拒絕，MUST NOT 崩潰。
- [x] 5.3.4 舊 SVG key 斷言（`tests/unit/game-box-svg-store.test.ts` 的 "game-box never touches the card-box key"）：`shape-shortcut:card-box-cover-svg:v1` MUST 保持原狀且 MUST NOT 被讀取或遷移。
- [x] 5.3.5 **不新增轉址 e2e**：舊連結為 404，行為由「無路由產生」與建置產物驗證（見 5.4.5），不建立轉址頁。

### 5.4 完整執行

- [x] 5.4.1 `pnpm check`（`tsc --noEmit` + `svelte-check`）必須通過。
- [x] 5.4.2 `pnpm exec prettier --check` 對所有 touched 檔案必須通過。
- [x] 5.4.3 `pnpm exec openspec validate retire-card-box --strict` MUST 無 ERROR。（三條 ">500 characters" 警告為 `origin/main` 的 game-box 主規格既有現象，非本 change 引入，詳見 design.md。）
- [x] 5.4.4 `pnpm exec openspec validate --specs` 必須通過（基準 `65 passed, 0 failed`）。
- [x] 5.4.5 `pnpm vitest run --project fast` 必須通過。
- [x] 5.4.6 `tests/worker/game-box*.test.ts`、`tests/worker/scene-proxy.integration.test.ts`、`tests/worker/cad-geometry-baseline.test.ts` 必須通過。
- [x] 5.4.7 `pnpm build` 必須成功，且建置產物 MUST NOT 再包含 `card-box` 的靜態路徑。
- [x] 5.4.8 `tests/e2e/game-box.spec.ts`、`tests/e2e/model-card-previews.spec.ts`、`tests/e2e/cad-progressive-preview.spec.ts` 必須通過。
- [x] 5.4.9 關鍵新測試 MUST 在一個 scratch worktree 內以突變驗證（改動搬移後程式碼中的一個殼體尺寸），驗證其確實會失敗，之後移除該 worktree。

### 5.5 不需要修改的腳本

- [x] 5.5.1 `scripts/affected-tests.mjs` 與 `scripts/test-groups.mjs` **MUST NOT** 修改：兩者都以 glob／前綴分類，盤點確認沒有任何 card-box 專屬條目（`componentAssetMappings` 沒有 `card-box` 前綴，`nativeCadUnitTests` 沒有 card-box 檔案）。刪除 card-box 測試檔不需要腳本變更，僅需確認刪除後 `tests/worker/**/*.test.ts` 與 `tests/unit/**/*.test.ts` 的分類仍正確。

## 6. 規格同步與收尾

- [ ] 6.1 同步階段須直接編輯主規格的兩個地方（delta 不會改寫既有 capability 的 Purpose，情境標題也無法在 MODIFIED 區塊內更名）：
  (a) `openspec/specs/game-box/spec.md` 的 Purpose 目前仍寫著「沿用 `card-box` 的設計」，必須直接改寫；
  (b) 四個情境標題仍帶 `card-box` 字樣 —— `game-box` 的「card-box 不受影響」、「滑蓋與 card-box 相同」、「分隔板與 card-box 相容」、「分隔卡與 card-box 相容」，以及 `component-parameter-presets` 的「card-box 宣告七組卡片尺寸 preset」。OpenSpec 2.2.0 以情境標題作為識別鍵，MODIFIED 區塊一旦更名就會被視為「刪除舊情境 + 新增新情境」而遭拒絕（`RENAMED Requirements` 只支援 requirement 名稱，不支援情境名稱）。因此 delta 保留原標題以通過驗證，改名 MUST 在 delta 套用之後、直接於主規格上進行。
- [ ] 6.2 執行 `openspec validate --specs` 確認主規格有效。基準：`origin/main` 為 `65 passed, 0 failed`；本 change 套用後預期為 `65 passed, 0 failed`（`card-box` 退休並由 `card-storage-shell` 取代，總數不變）。
- [ ] 6.3 歸檔時執行 `openspec archive retire-card-box`；`.openspec.yaml` 已設定 `retire_capabilities: true`，歸檔會刪除 `openspec/specs/card-box/spec.md` 並建立 `openspec/specs/card-storage-shell/spec.md`。若未設定 `retire_capabilities: true`，歸檔會以「Spec must have at least one requirement」中止且不寫入任何檔案。
- [ ] 6.4 歸檔產物 **不發布**：`.gitignore` 已忽略 `openspec/changes/archive/`。歸檔時 MUST NOT 用 `git add -f` 覆蓋這條忽略規則，歸檔檔案只留在本機。
