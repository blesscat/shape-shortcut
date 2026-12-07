# Tasks

本清單依 design.md 的決策 1–7 實作。owner 決定（2026-11-21 / 2026-12-07）：**預設 44×68 ＋三個快速鍵**、**卡堆厚度以 mm 輸入**、**卡堆露出約 11 mm**、**沒有手指凹口**、**轉接的牆跟骰子匣一樣：正面 1.6 mm、背面 1.2 mm**、**轉接用跟骰子匣一樣的榫鎖方式**。

## 0. 合併後的基底

- [x] 0.1 確認 PR #216 已合併、`gb-cover` worktree 乾淨，移除該 worktree 與分支（保留 `backup/gb-cover-pre-rework`）。
- [x] 0.2 將本分支重放到 `origin/main`（`0b9746a`）。舊分支的合約層建立在 #215 重寫前的排版上，無法逐段套用，因此改為在 `origin/main` 上重建實作（決策 1–7 與規格 delta 全部重寫），提交維持小而按主題分組。

## 1. 合約層：miniCard 欄位與共用榫規則

- [x] 1.1 `GameBoxModuleType` 增加 `miniCard`；新增三個欄位鍵 `module{N}MiniCardWidth`／`module{N}MiniCardHeight`／`module{N}MiniCardStackThickness` 與其型別、取值函式；扁平鍵數由 52 增至 70。
- [x] 1.2 `GAME_BOX_CONFIGURATION` 新增 `miniCardPocketClearance = 0.2`、`miniCardFrontWall = 1.6`、`miniCardBackWall = 1.2`、`miniCardWall = 1.2`、`miniCardRimDrop = 12`、`miniCardStackTopMargin = 1`，以及三個新欄位的範圍（20–100／30–150／1–60）與預設（44／68／9）。
- [x] 1.3 `gameBoxMiniCardAdapterThickness(stack)` = `stack + 0.4 + 1.6 + 1.2`（決策 1）；卡堆下限 1 mm 由「兩支榫之間至少要有一道 3 mm 槽」反推（厚度 ≥ 3.85 mm）。
- [x] 1.4 共用榫規則：新增 `gameBoxHolderTenonSpan(thickness)` 與 `gameBoxHolderTenonOffset(thickness)`，`gameBoxDiceHolderTenonSpan`／`gameBoxDiceHolderTenonOffset` 改為呼叫它們（決策 2）；新增 `gameBoxHolderBodyWidth` 與 `gameBoxHolderOuterWidth`，骰子匣的同名函式改為呼叫它們。
- [x] 1.5 `gameBoxLayout` 支援 `miniCard`：模組類型進入 `ActiveModule`、厚度由卡堆推導、榫偏移用共用規則；`boundaryResidue` 對 `miniCard` 與 `dice` 回傳相同的負偏移（決策 3）。
- [x] 1.6 `gameBoxAvailableParts` 讓 `miniCard` 模組也產生 `moduleN` 零件；`boundsForGameBox` 的模組零件外框改依模組類型取厚度。
- [x] 1.7 驗證：小卡必須比卡片窄至少 3 mm、短至少 3 mm，否則回報歸屬於該模組欄位的錯誤；收納深度超限的錯誤歸屬最後一個模組的對應欄位（`miniCard` 為卡堆厚度）。
- [x] 1.8 `gameBoxFileName`：小卡轉接為 `game-box-mini-card-adapter-<卡片尺寸>-m<寬>x<高>-t<厚度>`；盒體模組清單中 `miniCard` 為 `m<寬>x<高>t<厚度>`。

## 2. Kernel：共用榫程式碼與小卡轉接

- [x] 2.1 新增 `src/cad-kernel/components/game-box/tenon.ts`：`gameBoxHolderTenonCentres`、`gameBoxHolderTenonShape`、`addGameBoxHolderTenons`（決策 2）。
- [x] 2.2 `dice-holder.ts` 改用共用榫程式碼，輸出 MUST 與重構前完全相同（既有 worker 測試與幾何基準不變）。
- [x] 2.3 新增 `src/cad-kernel/components/game-box/mini-card-adapter.ts`：本體、口袋、rim 切口與兩支榫；護欄：riser 厚度 < 1.2 mm 與榫距 < 3 mm 時以 `GAME_BOX_GEOMETRY_INVALID` 拒絕。
- [x] 2.4 `geometry.ts` 的 `gameBoxModulePlacements` 讓 `miniCard` 回傳轉接的實際位置（與骰子匣同一個型別）。
- [x] 2.5 `builder.ts`：`part=moduleN` 在 `miniCard` 模組時建構小卡轉接；組裝把每個轉接安裝在槽架上（與骰子匣同一條路徑）。
- [x] 2.6 `scene/proxy.ts` 與漸進式預覽：轉接與骰子匣共用同一條預覽路徑，外寬為含榫的 `cardBoxDividerWidth`。

## 3. 面板與文案

- [x] 3.1 `module-list.ts`：`miniCard` 類型、三個欄位的讀取、預設與快照寫入。
- [x] 3.2 `fields.ts`：三個欄位定義與 `GAME_BOX_MINI_CARD_QUICK_PICKS`（日式小卡 59×86、Mini American 41×63、Mini Euro 44×68）。
- [x] 3.3 `GameBoxComponentPanel.svelte`：新增模組選單的「小卡轉接」按鈕、`miniCard` 欄位與三個快速鍵（快速鍵只寫該模組的小卡寬高）、零件選擇器的「小卡轉接（模組 N）」名稱。
- [x] 3.4 `en` 與 `zh-Hant` 訊息：模組類型、欄位標籤、按鈕、零件名稱與兩條新驗證訊息；既有訊息維持原文（#216 的 `coverSvgAspect` 與 `{divider}` 版本不動）。

## 4. 測試

- [x] 4.1 合約單元測試：欄位鍵數 70、miniCard 欄位範圍與預設、交叉欄位錯誤（過寬／過高）、模組清單操作的 miniCard 群組、零件選擇器、檔名（小卡轉接檔名 `game-box-mini-card-adapter-70x120-m44x68-t9.step`、盒體模組代號 `m44x68t9`、不同堆厚不共用檔名）。
- [x] 4.2 排版單元測試：轉接的長度＝厚度、深度進位、轉接立在第一個能讓榫落在槽上的位置、`dividerN` 序號在新增／刪除／移動 miniCard 時的行為。
- [x] 4.3 worker 整合測試（量測在 solid 上）：單一 solid 且 z ≥ 0、口袋容納卡堆（0.2 mm 間隙）、露出 11 mm、正面牆 1.6 mm 與背面牆 1.2 mm（以探針量在 solid 上）、側牆與口袋底板 ≥ 1.2 mm（以水平切片量在 solid 上）、榫厚 0.85 mm 與入槽深度（量在 solid 上，外表面距內壁 0.175 mm）、榫距為 3 mm 倍數（堆厚 1–60 全範圍，含 1.01／3.55／59.99 等小數）、兩支榫都落在槽帶、轉接與盒體零交集、轉接在第一／中間／最後的組裝零交集（每個位置各有一種**有標籤分隔卡**的排法，分隔卡樣式 raised 與 flat 各測一次，並量測**封面已就位**在正面溝槽的預期範圍）、分隔板與分隔卡只在兩個卡片模組之間（轉接拆開一對、兩個卡片模組保留分隔板）、深度進位、**各極限值**（堆厚 1／60 mm、三個快速鍵、最寬合法小卡、最高合法小卡）的牆厚／底板／間隙／榫、**沒有握持元件**（本體外只有榫帶）。
- [x] 4.4 刪除只為握把與讓位帶而存在的測試（#215 與 #216 已移除那兩件東西）。
- [x] 4.5 突變檢查：榫位偏移 0.6 mm（轉接 3 條 worker 與骰子匣 22 條失敗）、背面牆改回 0.8 mm（轉接 4 條 worker 與 5 條單元失敗）、檔名 token 改字、封面不再就位、轉接不再拆開卡片模組對時，關鍵測試 MUST 失敗，還原後 MUST 全綠（4.5 的後三項在獨立 worktree 執行，避免與 reviewer B 的突變互相干擾）。
- [x] 4.6 e2e：小卡轉接零件的下載控制（STEP 與 STL 可用、3MF 不提供）與下載檔名（`game-box-mini-card-adapter-70x120-m44x68-t9.step`／`.stl`）。

## 5. 檢查

- [x] 5.1 `pnpm check`（`tsc --noEmit` 與 `svelte-check`）。
- [x] 5.2 `prettier --check` 涵蓋 `origin/main` 之後變更的每個檔案。
- [x] 5.3 `pnpm exec openspec validate add-game-box-mini-card-adapter --strict` 與 `pnpm exec openspec validate --specs`。
- [x] 5.4 `pnpm vitest run --project fast`。
- [x] 5.5 game-box 與 card-box 的 `cad` 測試檔與 `tests/worker/cad-geometry-baseline.test.ts`。
- [x] 5.6 `PLAYWRIGHT_PORT=<free port> pnpm exec playwright test tests/e2e/game-box.spec.ts tests/e2e/card-box.spec.ts --project=chromium`。

## 5b. Round-1 審查修正（lead 的 findings-rework-r1.md）

- [x] 5b.1 delta 規格的深度數字改為程式碼推導的值（45 mm、轉接立於 31.4 mm、榫中心 33／42 mm、卡片模組可用深度 31.4 mm），並逐條核對 delta 內其餘數字與程式碼一致。
- [x] 5b.2 delta 規格的「小卡過寬」情境改為與驗證器一致（小卡寬度沒有比卡片寬度窄至少 3 mm 即拒絕）。
- [x] 5b.3 轉接在第一／中間／最後都各有一種有標籤分隔卡的排法（分隔卡 raised 與 flat 兩種樣式），封面量測改為比對正面溝槽的預期範圍。
- [x] 5b.4 各極限值（堆厚 1／60 mm、三個快速鍵、最寬合法小卡、最高合法小卡）都以 solid 量測牆厚、底板、間隙與榫。
- [x] 5b.5 e2e 檢查小卡轉接的下載控制與檔名。
- [x] 5b.6 「沒有握持元件」情境補上以 solid 行為檢查的測試（本體外只有榫帶）。
- [x] 5b.7 榫距掃描加入合約接受的小數值（1.01／3.55／59.99）。
- [x] 5b.8 移除自己先前重複的檔名單元測試，只留一條真正新的測試，並在報告加上更正說明。

## 6. 同步與發布（phase 2）

- [ ] 6.5 同步階段：把「小卡轉接」的長度規則以 `miniCard` 條目寫進主規格的「盒子尺寸推算」（決策 1 的公式：所需長度＝`卡堆厚度 + 3.2` mm，轉接立在第一個能讓兩支榫落在槽架上的位置，且轉接自帶分隔板、不產生分隔卡）。
- [ ] 6.6 同步階段：`pnpm exec openspec validate --specs`、封存（Archive now）、複製封存資料夾到 handoff 資料夾、提交 `docs(openspec): sync and archive add-game-box-mini-card-adapter`。
- [ ] 6.7 發布階段：推送分支、開 draft PR、等檢查、貼上 Cloudflare 預覽網址（不得合併）。

## 7. 測印（owner）

- [ ] 7.1 owner 測印：預設 44×68 卡堆 9 mm、三個快速鍵各一個、轉接在第一／中間／最後並與卡片區與骰子匣相鄰、榫確實落進槽、卡堆露出約 11 mm、卡片拿得出来。
- [ ] 7.2 owner 測印結果回報後，再決定是否需要手指凹口或掏空 riser。
