// zh-Hant messages (reference locale). Values unchanged from the pre-split combined file.
// Domain: cad-workspace

export const messages = {
  'cad.presentation.guide': '組裝教學與設定說明',
  'cad.presentation.dimensions': '尺寸',
  'cad.presentation.structure': '結構',
  'cad.presentation.formats': '檔案用途說明',
  'cad.presentation.stlHelp': 'STL 包含模型幾何；列印設定請在切片軟體中選擇。',
  'cad.presentation.threeMfHelp':
    '此模型支援雙色 3MF，匯出會使用目前的模型配色。',
  'cad.presentation.settingsHelp':
    '設定 JSON 保存已接受的參數與配色，可匯入 Playground。',
  'cad.presentation.progressHelp': '進度說明',
  'cad.presentation.progressExplanation':
    '計數代表目前操作的進度，不是整個模型的完成百分比。完整模型更新完成後，才可下載精確結果。',
  'cad.presentation.status.booting': '正在準備工作區',
  'cad.presentation.status.loading-engine': '正在載入 CAD 引擎',
  'cad.presentation.status.generating': '正在更新模型，預覽尚未完成',
  'cad.presentation.status.ready': '模型已更新',
  'cad.presentation.status.invalid-input': '請檢查標示的參數',
  'cad.presentation.status.recoverable-error': '更新失敗，可重試',
  'cad.presentation.status.fatal-worker-error': 'CAD 引擎已停止，可重試',
  'cad.presentation.status.exporting': '正在準備下載',

  'cad.attribution.tissueBox.modified':
    '此參數化面紙盒整合經轉向配置的 OpenConnect 鎖定母座，新增向上傾斜支撐、底部抽取槽，以及省料側壁與底板。',
  'cad.currentlyEditing': '目前編輯：{name}',
  'cad.pageTitle': '{name} CAD 工作區 | Shape Shortcut',
  'cad.staticSummary': '模型摘要',
  'cad.parametersHeading': '可調參數與限制',
  'cad.fixedParameters': '這個模型使用固定幾何，沒有可調參數。',
  'cad.exportFormats': '可用匯出格式：{formats}。',
  'cad.attribution.heading': '來源與授權',
  'cad.attribution.opengrid.summary':
    '這個 OpenGrid Board 使用下列上游作者與授權資訊。',
  'cad.attribution.opengrid.credits': '上游作者：',
  'cad.attribution.snap.summary':
    '這個 OpenGrid Snap generator 使用下列 OpenGrid 與 OpenConnect 上游作者與授權資訊。',
  'cad.attribution.snap.credits': '上游作者：',
  'cad.attribution.openConnectShelf.summary':
    '這個產生器使用 OpenGrid 介面與 OpenConnect 鎖定孔幾何。',
  'cad.attribution.openConnectShelf.credits': '原始系統作者：',
  'cad.attribution.author.designRole': '設計',
  'cad.attribution.author.openScadRole': 'OpenSCAD',
  'cad.attribution.author.openConnectRole': 'OpenConnect 設計與 OpenSCAD',
  'cad.attribution.author.openConnectProjectRole': 'OpenConnect 專案',
  'cad.attribution.snap.modified':
    '`snap-half` 與 `snap-quarter` 是根據原始 Snap 修改的衍生版本；OpenConnect head 與底部介面缺口則根據 mitufy 的 OpenConnect 系統整合，來源授權為 CC BY 4.0。',
  'cad.attribution.openConnectShelf.modified':
    '產生器以附帶的鎖定孔 STEP 作為減法模板，並建立原生 OpenGrid Full 層板、支撐與列印朝向。',
  'cad.attribution.openConnectHolder.modified':
    '產生器以附帶的鎖定孔 STEP 作為減法模板，並建立單件收納架本體、依尺寸設定的格子與前傾角，以及平行牆面的整合式垂直後方母座。',
  'cad.attribution.openConnectOrganizer.modified':
    '產生器以附帶的鎖定孔 STEP 作為減法模板，並建立單件收納本體、向使用者前傾的孔軸與平行牆面的整合式後方母座。',
  'cad.attribution.licenseLabel': '授權',
  'cad.attribution.sourceCodeLicense': '上游程式碼：CC BY-NC-SA 4.0',
  'cad.attribution.derivedPartsLicense': '衍生／產生零件：CC BY 4.0',
  'cad.attribution.openConnectLicense':
    'OpenConnect 原始碼與介面幾何：CC BY 4.0',
  'cad.attribution.openConnectSocketLicense':
    'OpenConnect 原始碼與鎖定孔幾何：CC BY 4.0',
  'cad.attribution.note':
    '以上資訊說明上游作者、程式碼與衍生零件的授權，不代表 Shape Shortcut 對上游程式碼或其他模型取得額外權利。',
  'cad.loading': '正在載入 {name} CAD workspace',
  'cad.requirements':
    '需要 JavaScript、WebAssembly、Web Worker 與 WebGL 才能顯示互動式預覽。',
  'cad.selectModel.title': '請先選擇 CAD 模型',
  'cad.selectModel.description': 'CAD workspace 需要指定模型後才能開啟。',
  'cad.selectModel.link': '返回模型選擇 →',
  'unit.mm': 'mm',
  'unit.degree': '°',
  'unit.grid': '格',
  'unit.count': '支',
  'unit.dice': '顆',
  'cad.cylinder.topRimEnabled': '雙色飾圈',
  'cad.cylinder.topRimHeight': '飾圈高度',
  'cad.action.step': '下載 STEP',
  'cad.action.stl': '下載 STL',
  'cad.action.threeMf': '下載 3MF',
  'cad.wallCover.threeMfNote': '雙色效果僅適用於 3MF。',
  'cad.labelCard.threeMfNote': '雙色效果僅適用於 3MF。',
  'cad.action.retry': '重試',
  'cad.presets.opengrid-stackable-box.3x3-desk-style': '3×3 測試樣式',
  'cad.presets.game-box.tarot-70x120': '塔羅 70×120',
  'cad.presets.game-box.standard-tcg-63x88': '標準 TCG 63×88',
  'cad.presets.game-box.standard-tcg-sleeved-66x91': '標準 TCG 含套 66×91',
  'cad.presets.game-box.japanese-small-59x86': '日版小型 59×86',
  'cad.presets.game-box.japanese-small-sleeved-62x89': '日版小型 含套 62×89',
  'cad.presets.game-box.mini-american-41x63': '美式迷你 41×63',
  'cad.presets.game-box.mini-euro-44x68': '歐版迷你 44×68',
  'cad.presets.game-box.notApplicable':
    '這組卡片尺寸不適用於目前的模組或封面圖樣。請先調整模組、骰子設定或封面，再重新套用預設。',
  'cad.drawer.title': '參數',
  'cad.drawer.open': '開啟參數面板',
  'cad.drawer.close': '關閉參數面板',
  'cad.drawer.status.stale': '預覽與目前輸入不同步',
  'cad.drawer.status.invalid': '參數需要修正',
  'cad.system.current': '目前系統：{name}',
  'cad.error.title.initializing': 'CAD engine 載入失敗',
  'cad.error.title.exporting': 'CAD 匯出失敗',
  'cad.error.title.worker': 'CAD Worker 發生錯誤',
  'cad.error.title.default': '模型建立失敗',
  'cad.error.close': '關閉錯誤通知',
  'cad.error.reason': '原因：{message}',
  'cad.error.unknown': 'CAD 工作階段發生未預期錯誤。',
  'diagnostic.unknown': 'CAD 輸入無效，請檢查參數後重試。',
  'diagnostic.unexpected': 'CAD 工作階段發生未預期錯誤。',
  'diagnostic.modelBuildFailed': '模型建立失敗，請調整參數後重試。',
  'diagnostic.protocolInvalid': 'CAD Worker 訊息無效，請重新整理後重試。',
  'diagnostic.workerTerminated': 'CAD Worker 已停止，請重試。',
  'diagnostic.sceneFileMalformed': '場景檔格式無效，無法匯入。',
  'diagnostic.sceneFileUnsupportedVersion':
    '場景檔版本不支援，請更新檔案後再匯入。',
  'diagnostic.sceneUnknownModel': '場景檔包含未知的模型：{modelId}。',
  'diagnostic.sceneInstanceInvalidParameters':
    '場景檔中 {modelId} 的參數無效，無法匯入。',
  'diagnostic.sceneInvalidPlacement': '擺放位置無效。',
  'diagnostic.sceneTooManyInstances': '場景最多 {max} 個元件，已超過上限。',
  'playground.title': 'OpenGrid Playground 規劃器',
  'playground.viewMode.title': '場景方向',
  'playground.camera.reset': '恢復視角',
  'playground.grid.title': '場景格數',
  'playground.grid.axisX': '場景格數 X',
  'playground.grid.axisY': '場景格數 Y',
  'playground.viewMode.desktop': '桌面',
  'playground.viewMode.wall': '牆面',
  'playground.entry': '開啟 Playground 規劃器',
  'playground.description':
    '將多個 component 放進同一個 3D 場景，依 OpenGrid 格子擺放、調整參數與顏色，並逐片匯出 STL，也可下載整份場景檔。場景以 proxy 外觀呈現，細節檢視請回到各 component 工作區。',
  'playground.loading': 'Playground 載入中',
  'playground.addComponent': '新增元件到場景',
  'playground.chooseModel': '選擇模型',
  'playground.add': '加入',
  'playground.drawer.title': '場景面板',
  'playground.drawer.open': '開啟場景面板',
  'playground.drawer.close': '關閉場景面板',
  'playground.empty': '場景還沒有元件。選擇模型後按「加入」開始規劃。',
  'playground.scene.import': '匯入場景檔',
  'playground.scene.export': '下載場景檔',
  'playground.import.hiddenInWallMode':
    '有 {count} 個匯入元件屬於牆面場景，切換到牆面即可顯示。',
  'playground.import.hiddenInDesktopMode':
    '有 {count} 個匯入元件屬於桌面場景，切換到桌面即可顯示。',
  'playground.instance.label': '標籤（選填，用於匯出檔名）',
  'playground.instance.labelPlaceholder': '例如：底層左邊',
  'playground.instance.duplicate': '複製',
  'playground.instance.delete': '刪除',
  'playground.instance.retry': '重試',
  'playground.instance.failed': '此元件生成失敗。',
  'playground.instance.editorHint':
    '進階設定與細節預覽請使用「{name}」工作區。',
  'playground.placement.title': '擺放位置（格子座標）',
  'playground.placement.rotation': '旋轉',
  'playground.overlapWarning': '有 {count} 個元件重疊，請調整擺放位置。',
  'playground.heightLimit.title': '高度上限（mm）',
  'playground.heightLimitWarning':
    '有 {count} 個元件超過 {limit} mm 的場景高度上限。',
  'playground.colors.title': '顏色',
  'playground.export.step': '下載 STEP',
  'playground.export.stl': '下載 STL',
  'playground.export.working': '匯出中……',
  'playground.worker.initializing': 'CAD Worker 初始化中……',
  'workspace.downloadSettings': '下載設定檔',
  'diagnostic.stlMetadataInvalid': 'STL 匯出資料不正確，請重試。',
  'diagnostic.stlExportFailed': 'STL 匯出失敗，請重試。',
  'diagnostic.threeMfMetadataInvalid': '3MF 匯出資料不正確，請重試。',
  'diagnostic.threeMfExportFailed': '3MF 匯出失敗，請重試。',
  'diagnostic.opengridUnsupported':
    'OpenGrid 參數與目前規格不相容，請檢查設定後重試。',
  'diagnostic.cylinderParametersInvalid':
    'OpenGrid 可堆疊圓柱參數無效，請檢查內徑與高度。',
  'diagnostic.opengridQualityInvalid':
    'OpenGrid 幾何未通過品質檢查，請調整參數後重試。',
  'diagnostic.opengridHoneycombMemoryLimit':
    '此尺寸的省料模式蜂巢數量超過瀏覽器幾何引擎記憶體上限，請降低尺寸或高度後重試。',
  'diagnostic.honeycombMemoryLimit':
    '此尺寸的 OpenGrid 開放層架省料模式超過預設保護門檻，請縮小尺寸或關閉省料模式。',
  'diagnostic.cylinderQualityInvalid':
    'OpenGrid 可堆疊圓柱幾何未通過品質檢查，請調整參數後重試。',
  'diagnostic.snapQualityInvalid':
    'OpenGrid Snap 幾何未通過品質檢查，請調整參數後重試。',
  'diagnostic.wallCoverQualityInvalid':
    'OpenGrid Wall Cover 幾何未通過品質檢查，請重試。',
  'diagnostic.wallCoverGlyphUnsupported':
    '輸入文字有字元無法由預設字體建立，請更換文字後重試。',
  'diagnostic.wallCoverFontLoadFailed':
    'OpenGrid Wall Cover 預設字體載入失敗，請重新整理後重試。',
  'diagnostic.labelCardGlyphUnsupported':
    '標籤文字有字元無法由預設字體建立，請更換文字後重試。',
  'diagnostic.labelCardFontLoadFailed':
    'OpenGrid 標籤卡扣預設字體載入失敗，請重新整理後重試。',
  'diagnostic.labelCardIconUnknown': 'Icon 選擇無效，請重新選擇。',
  'diagnostic.labelCardIconGeometryFailed':
    'Icon 幾何建立失敗，請更換 Icon 後重試。',
  'diagnostic.labelCardQualityInvalid':
    'OpenGrid 標籤卡幾何未通過品質檢查，請重試。',
  'diagnostic.dividerQualityInvalid':
    'OpenGrid 分隔器幾何未通過品質檢查，請調整參數後重試。',
  'diagnostic.dividerHoneycombMemoryLimit':
    '此尺寸的 OpenGrid 分隔牆省料模式蜂巢數量超過保護上限，請縮小尺寸或關閉省料模式。',
  'diagnostic.openConnectOrganizerQualityInvalid':
    'OpenGrid OpenConnect 壁掛收納件未通過單一實體與接孔品質檢查，請調整參數後重試。',
  'diagnostic.browserEnvironmentRequired':
    '需要瀏覽器環境才能使用 CAD workspace。',
  'diagnostic.webAssemblyUnsupported': '此瀏覽器不支援 WebAssembly。',
  'diagnostic.workerUnsupported': '此瀏覽器不支援 Web Worker。',
  'diagnostic.webglUnsupported': '此瀏覽器不支援 WebGL。',
  'diagnostic.exportInvalid': '匯出檔案驗證失敗，請重試。',
  'diagnostic.stlExportTimeout': 'STL 匯出超時，請重試。',
  'diagnostic.stepExportTimeout': 'STEP 匯出超時，請重試。',
  'diagnostic.threeMfExportTimeout': '3MF 匯出超時，請重試。',
  'diagnostic.engineTimeout': 'CAD engine 載入超時，請重試。',
  'diagnostic.workerTimeout': 'CAD Worker 處理超時，請重試。',
  'diagnostic.meshInvalid': '預覽模型資料無效，Worker 將重新啟動。',
  'diagnostic.staleGeneration': '這次建模已被較新的輸入取代。',
  'diagnostic.gameBoxCoverArtOutsideSafeArea':
    '封面圖樣放不進這個卡片尺寸的可見區。',
  'diagnostic.gameBoxSvgUnsupported':
    '匯入的封面 SVG 無法建立。請重新匯入支援的 SVG 或關閉使用。',
  'validation.invalid': '{field} 輸入無效，請檢查參數後重試。',
  'validation.wallCoverTextRequired': '{field} 至少需要 1 個字元。',
  'validation.wallCoverTextTooLong': '{field} 不可超過 {max} 個字元。',
  'validation.labelCardStackedSingleRow': 'icon 上／文字下版式只支援一排文字。',
  'validation.labelCardStackedNeedsIcon':
    'icon 上／文字下版式需要選擇一個 icon。',
  'validation.labelCardStackedHeight':
    'icon 尺寸加文字高度超出卡片可用高度，請縮小 icon 或文字。',
  'validation.labelGridUnitsInvalid': '標籤格數必須是 1 至 10 的整數。',
  'validation.labelCardTextTooWide':
    '文字超出卡片可用寬度，請縮短文字或增加格數。',
  'validation.labelCardScrewTooWide':
    '螺絲側視圖與規格文字超出卡片可用寬度，請增加卡片寬度或縮短螺絲長度。',
  'validation.labelWallTooNarrow':
    '這面牆太窄，放不下至少 {minimum} 格的標籤。請改選其他牆面或加大盒子。',
  'validation.labelUnitsDoNotFit':
    '這面牆的標籤格數需為 {minimum} 至 {maximum}。請減少格數、改選其他牆面或加大盒子。',
  'validation.labelWallHasOpening':
    '這面牆已有開口。請移除開口，或改選其他牆面放置標籤。',
  'validation.labelBoxTooShort':
    '標籤斜台需要至少 {minimum} mm 的內高。請增加高度或關閉標籤。',
  'validation.labelBlocksBottomHole':
    '此高度下標籤斜台會蓋住底部孔位。請增加高度、改選其他牆面或關閉標籤。',
  'validation.holderFrontCornerRadiusTooLarge':
    '前方圓角半徑超出目前壁厚或本體尺寸可容許的範圍，請縮小半徑或加厚外壁。',
  'validation.holderSkinTooThin':
    '目前壁厚無法在母座與格子之間保留 0.5 mm 材料，請加厚外壁。',
  'validation.holderFrontOpeningTooWide':
    '前方開口太寬：兩側至少要保留一個壁厚，並避開前方圓角。請縮小開口或加寬收納架。',
  'validation.holderFrontOpeningTooLow':
    '開口下方保留高度太高，開口不足 1 mm。請降低保留高度或加高格子。',
  'validation.holderBottomTaperLargerThanTop':
    '底部尺寸不能大於格子頂部尺寸，請縮小底部尺寸。',
  'validation.holderBottomTaperTooSmall':
    '底部至少要在一個方向比頂部小 0.2 mm 才算收窄。請縮小底部尺寸或關閉收窄。',
  'validation.holderBottomTaperOrientation':
    '橢圓底部必須維持與頂部相同的長軸方向，請對調底部寬度與深度。',
  'validation.holderBodyTaperTooSteep':
    '外殼收窄這麼多會產生超過 30° 的懸空。請加大底部尺寸、加高格子，或改為只收窄格子。',
  'validation.holderBodyTaperWallTooThin':
    '傾斜外壁會薄於 0.5 mm，請加厚外壁或減少收窄。',
  'validation.holderBodyTaperUndercutsFloor':
    '外殼收窄後會切進格子底部下方，底下留不到設定的底部厚度。請加大底部尺寸、減少底部厚度或加厚外壁。',
  'validation.holderBodyTaperFootprintCollapsed':
    '外殼收窄後底面會消失、無法列印。請加大底部尺寸或減少底部厚度。',
  'validation.holderBodyTaperFrontCornerRadiusTooLarge':
    '前方圓角放不進收窄後的本體底面，或傾斜的圓角會切進角落的格子，請縮小圓角或加大底部尺寸。',
  'validation.holderExceedsWorkspace':
    '收納架會超出 500 mm 工作範圍，請減少格數或縮小格子。',
  'validation.labelSlotDoesNotFit':
    '卡槽超出正面可用寬度或高度，請減少標籤格數、增加本體尺寸或關閉卡槽。',
  'validation.labelCardWidthTierInvalid': '{field} 必須是 {values} 之一。',
  'validation.labelCardStyleInvalid': '{field} 必須是齊平或凸起。',
  'validation.labelCardIconUnknown': '{field} 不在內建 icon 集內。',
  'validation.labelCardTextTooLong': '{field} 不可超過 {max} 個字元。',
  'validation.gameBoxPartInvalid':
    '{field} 必須是 game-box 零件（assembly、box、lid、cover、分隔卡或轉接匣）。',
  'validation.gameBoxPartUnavailable':
    '模組 {module} 沒有對應的轉接零件；只有骰子與小卡模組有。',
  'validation.gameBoxDividerUnavailable':
    '該分隔卡需要兩個相鄰的卡片模組。請新增卡片區或改選其他零件。',
  'validation.gameBoxModuleTypeInvalid':
    '{field} 必須是 none、cards、dice 或 miniCard。',
  'validation.gameBoxModuleRequired':
    '模組 1 必須啟用；收納盒至少需要一個模組。',
  'validation.gameBoxModuleNotContiguous':
    '模組 {module} 不能出現在停用的模組之後；模組必須連續。',
  'validation.gameBoxDiceCountNotInteger': '{field} 必須是整數。',
  'validation.gameBoxDiceCapacityExceeded':
    '這個骰子模組最多只能放 {max} 顆骰子。',
  'validation.gameBoxMiniCardTooWide':
    '小卡必須比卡片窄至少 3 mm：卡片寬 {card} mm，小卡寬 {miniCard} mm。',
  'validation.gameBoxMiniCardTooTall':
    '小卡必須比卡片短至少 3 mm：卡片高 {card} mm，小卡高 {miniCard} mm。',
  'validation.gameBoxStorageDepthOutOfRange':
    '模組加總的收納深度為 {depth} mm，超出支援的 {min}–{max} mm 範圍。',
  'validation.gameBoxTabPositionInvalid':
    '{field} 必須是 left、center 或 right。',
  'validation.gameBoxStyleInvalid': '{field} 必須是 flat 或 raised。',
  'validation.gameBoxTextTooLong': '{field} 不能超過 {max} 個字元。',
  'validation.gameBoxSvgFingerprintMissing':
    '封面設定為使用匯入的 SVG，但資料遺失。請重新匯入 SVG 或關閉使用。',
  'validation.gameBoxCoverArtOutsideSafeArea':
    '封面圖樣寬度超過這個卡片尺寸的可見區。請縮小 SVG 寬或改用更大的卡片尺寸。',
  'validation.gameBoxCoverArtTooTall':
    '封面圖樣堆疊高度超過這個卡片尺寸的可見區。請縮小 SVG 寬或調降文字高。',
  'validation.gameBoxDividerTextTooWide':
    '分隔卡 {divider} 文字放不進 Tab。請縮短文字。',
  'validation.parameter': '參數',
  'validation.invalidNumber': '{field} 必須是有效數字。',
  'validation.requiredDimension': '{axis} 尺寸不可空白。',
  'validation.positiveDimension': '{axis} 尺寸必須大於 0 mm。',
  'validation.minimumGridDimension':
    '{axis} 目標至少需要 {minimum} mm 才能放入一格。',
  'validation.maximumGridDimension': '{axis} 目標不可超過 {maximum} mm。',
  'validation.noPrintPlan': '無法建立可列印的 OpenGrid 分片方案。',
  'cad.progress.aria': 'CAD 載入進度',
  'cad.progress.title': '處理進度',
  'cad.progress.step': '{label}，第 {step} / {total} 階段',
  'cad.progress.count': '{label}，{count}',
  'cad.progress.boolean': '{value}，{detail}',
  'cad.progress.withDetail': '{value}，{detail}',
  'cad.progress.elapsed.building': '建模總計已耗時 {elapsed}',
  'cad.progress.elapsed.meshing': 'mesh 階段已耗時 {elapsed}',
  'cad.progress.stage.loading.label': '載入 CAD engine',
  'cad.progress.stage.loading.message': '正在載入 CAD engine…',
  'cad.progress.stage.building.label': '建立 B-Rep',
  'cad.progress.stage.building.message': '正在建立 B-Rep…',
  'cad.progress.stage.meshing.label': '產生預覽 mesh',
  'cad.progress.stage.meshing.message': '正在產生預覽 mesh…',
  'cad.progress.stage.exporting.label': '匯出中',
  'cad.progress.stage.exporting.message': '正在匯出模型…',
  'cad.progress.unit.cells': '格',
  'cad.progress.unit.batches': '批次',
  'cad.progress.unit.steps': '步驟',
  'cad.progress.unit.columns': '支',
  'cad.progress.unit.faces': '面',
  'cad.progress.boolean.fuse': '合併（Fuse）',
  'cad.progress.boolean.cut': '切除（Cut）',
  'cad.progress.boolean.intersect': '交集（Intersect）',
  'cad.progress.remaining': '剩餘 {remaining}',
  'cad.progress.running': '進行中',
  'viewport.colors.title': '模型配色',
  'viewport.colors.scope': '所有元件共用，自動儲存在此瀏覽器。',
  'viewport.colors.primary': '主色',
  'viewport.colors.secondary': '副色',
  'viewport.colors.secondaryHint':
    '副色用於文字、邊框等雙色部件。配色也會帶入 3MF。',
  'viewport.colors.swap': '交換主副色',
  'viewport.colors.reset': '恢復預設配色',
  'cad.viewport.aria': '3D CAD 預覽',
  'cad.viewport.webglUnsupported': '無法建立 3D 預覽，請確認瀏覽器支援 WebGL。',
  'cad.viewport.empty': '尚未有可預覽的模型。',
  'cad.viewport.simplified.pending': '簡化預覽・完整模型計算中',
  'cad.viewport.simplified.invalid': '簡化預覽・保留上次有效輸入，請檢查參數',
  'cad.viewport.simplified.failed': '簡化預覽・模型計算失敗',
  'cad.viewport.stale': '預覽與目前輸入不同步',
  'viewport.dimension.width': '寬度',
  'viewport.dimension.depth': '深度',
  'viewport.dimension.height': '高度',
  'viewport.faceHover.aria': '游標所在面的 X、Y、Z 佔用範圍',
  'validation.labelCardTwoRowHeight': '兩排文字時，每排高度最多 4 mm。',
}
