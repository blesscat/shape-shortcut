## MODIFIED Requirements

### Requirement: OpenGrid Snap 選擇入口順序

The `/models` chooser MUST render each system panel's entries in three
part-category zones in this order: the 容器 zone first, then the compact 基礎 zone,
then the collapsed 工具與配件 zone. Within the 基礎 zone the order MUST be
`opengrid`（Board）then `opengrid-snap` in both system panels. The Desk 容器
zone MUST render `opengrid-stackable-box`, `opengrid-stackable-cylinder`,
`opengrid-organizer-box`, `opengrid-open-shelf` in this order. The Wall 容器
zone MUST render `opengrid-openconnect-shelf`,
`opengrid-openconnect-organizer`, `opengrid-openconnect-holder`,
`opengrid-openconnect-tissue-box` in this order. The Desk 工具與配件 zone MUST render `opengrid-snap-remover`,
`opengrid-pillar`, `opengrid-divider`, `opengrid-label-card`,
`opengrid-label-ledge-test` in this order.
The Wall 工具與配件 zone MUST render `opengrid-wall-cover`,
`opengrid-label-card`, `opengrid-label-slot-test` in this order. The 基礎
compact rows MUST render Board（底版）first and Snap（咔咔）second, stacked
vertically in this order at every viewport width. Every entry MUST retain its
existing model-specific route.

#### Scenario: Desk 子分組分區順序

- **WHEN** 使用者檢視 `/models` 的 Desk System 面板
- **THEN** 容器區 MUST 位於基礎區之前，工具與配件區 MUST 位於基礎區之後
- **AND** 基礎區 MUST 依序顯示 `Board (底版)`、`Snap (咔咔)`
- **AND** 容器區 MUST 依序顯示 `Grid Box (方盒)`、`Round Box (圓盒)`、
  Organizer Box、`Open Shelf (斜開格櫃)`
- **AND** 工具與配件區展開後 MUST 依序顯示 Snap Remover、
  `Locating Post (定位柱)`、`divider (分隔牆)`、Label Card、Label Ledge Test

#### Scenario: Snap 與底板在寬版相鄰

- **WHEN** 使用者以支援至少雙欄卡片排列的視窗開啟 `/models`
- **THEN** 基礎區的第一列 緊湊橫條 MUST 是 `Board (底版)`
- **AND** 第二列 MUST 是 `Snap (咔咔)`，兩列以垂直堆疊呈現
- **AND** `Board (底版)` 的入口 MUST 導向 `/cad/opengrid`
- **AND** `Snap (咔咔)` 的入口 MUST 導向 `/cad/opengrid-snap`

#### Scenario: 其他 OpenGrid 入口仍保留

- **WHEN** 使用者開啟 `/models`
- **THEN** OpenGrid 系列 MUST 仍包含 `opengrid-pillar`、`opengrid-divider`、`opengrid-stackable-box`、`opengrid-stackable-cylinder`、`opengrid-snap-remover` 與 `opengrid-open-shelf`
- **AND** 這些入口的既有 model ID 與 `/cad/<modelId>` 路由 MUST 維持不變

#### Scenario: Wall 子分組分區順序

- **WHEN** 使用者檢視 `/models` 的 Wall System 面板
- **THEN** 容器區 MUST 位於基礎區之前，工具與配件區 MUST 位於基礎區之後
- **AND** 基礎區 MUST 依序顯示 `Board (底版)`、`Snap (咔咔)`
- **AND** 容器區 MUST 依序顯示 OpenConnect Shelf、OpenConnect Organizer、
  OpenConnect 通用收納架（General Holder）、OpenConnect 面紙盒
- **AND** 工具與配件區展開後 MUST 依序顯示 Wall Cover、Label Card、
  Label Slot Test

### Requirement: OpenGrid system entry subgroups

The static `/models` chooser MUST present the visible OpenGrid catalog entries
in a single system panel selected by a segmented control with three options:
`Desk`（Desk System）, `Wall`（Wall System）, and `其他`（`其他模型`）. The
Desk panel MUST contain `opengrid`, `opengrid-snap`, `opengrid-pillar`,
`opengrid-divider`, `opengrid-stackable-box`, `opengrid-stackable-cylinder`,
`opengrid-organizer-box`, `opengrid-snap-remover`, `opengrid-open-shelf`,
`opengrid-label-card`, and `opengrid-label-ledge-test`. The Wall panel MUST contain `opengrid`,
`opengrid-snap`, `opengrid-wall-cover`, `opengrid-label-card`,
`opengrid-openconnect-shelf`, `opengrid-openconnect-organizer`,
`opengrid-openconnect-holder`, `opengrid-openconnect-tissue-box`, and
`opengrid-label-slot-test`. The
`其他模型` panel MUST contain `hsw-cell`. When scripting is available, exactly
one panel MUST be visible at a time with Desk preselected, and the active
option MUST be exposed via `aria-pressed`. Without scripting, all three
panels MUST render stacked and fully accessible. Panel switching MUST NOT
change any entry's selection label, part-category badge, or model-specific
route.

#### Scenario: Desk and Wall groups are visible

- **WHEN** 使用者在可用腳本的瀏覽器開啟 `/models`
- **THEN** 分段切換 MUST 提供 `Desk`、`Wall`、`其他` 三個選項且預設選
  `Desk`
- **AND** Desk 面板 MUST 顯示上列十一個 Desk 入口
- **AND** 切換到 Wall 後 MUST 顯示上列九個 Wall 入口
- **AND** 切換到其他後 MUST 顯示 `hsw-cell`

#### Scenario: No-script fallback keeps every entry reachable

- **WHEN** 瀏覽器停用 JavaScript 時開啟 `/models`
- **THEN** 三個面板 MUST 全部堆疊可見
- **AND** 每個入口的連結 MUST 維持既有 model ID 與 `/cad/<modelId>` 路由

