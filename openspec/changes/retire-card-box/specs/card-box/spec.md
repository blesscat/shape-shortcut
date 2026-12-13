## REMOVED Requirements

### Requirement: Card Box 元件註冊

**Reason**: The owner retired the `card-box` component once `game-box` covered the same card-storage use case, including the seven card-size presets. Keeping both components in the catalog made two near-identical card boxes compete for the same chooser slot.
**Migration**: Use the `game-box` component at `/[locale]/cad/game-box`. The old `/[locale]/cad/card-box` path is no longer generated and answers 404; no redirect is added.

### Requirement: 卡片尺寸參數合約

**Reason**: The card-box parameter contract is retired with the component. The card-size semantics it defined are shared with `game-box` and are preserved.
**Migration**: Use the `card-storage-shell` capability for the shared card-size semantics, and the `game-box` component for the card-size parameters and the seven card-size presets.

### Requirement: 零件選擇器

**Reason**: The card-box part selector (`assembly`, `box`, `lid`, `divider`, `cover`) is a card-box-only feature; `game-box` has its own part selector with its own part set.
**Migration**: Use the `game-box` part selector, which lists `assembly`, `box`, `lid`, `cover`, one divider card per divider boundary and one holder part per dice or mini-card module.

### Requirement: 列印方位與組裝座標框架

**Reason**: The print orientation and assembly frame rules are a property of the shared card-storage shell, not of the retired component.
**Migration**: The shared rules are carried by the `card-storage-shell` capability and apply to every component that builds on the shared shell.

### Requirement: Assembly 下載限制

**Reason**: The assembly download gating was a card-box-only rule; `game-box` states its own assembly download gating.
**Migration**: Use the `game-box` assembly download gating.

### Requirement: 盒體幾何

**Reason**: The box geometry is shared: `game-box` builds its box from the same box geometry, and only the divider slot grid differs. Retiring the capability must not retire the geometry contract.
**Migration**: The shared box geometry, including the divider slot grid, is carried by the `card-storage-shell` capability and pinned by its reference-geometry characterization.

### Requirement: 滑蓋幾何

**Reason**: The lid geometry is shared: `game-box` builds its lid from the same lid geometry.
**Migration**: The shared lid geometry is carried by the `card-storage-shell` capability and pinned by its reference-geometry characterization.

### Requirement: 分隔板幾何

**Reason**: The divider plate geometry is shared, but the optional divider text is a card-box-only feature.
**Migration**: The shared plate geometry is carried by the `card-storage-shell` capability. The labelled divider card is a `game-box` feature.

### Requirement: 封面片幾何與版面

**Reason**: The card-box cover sheet and its layout are card-box-only features; `game-box` has its own cover sheet and cover layout.
**Migration**: Use the `game-box` cover sheet and cover layout.

### Requirement: 雙色 3MF 輸出

**Reason**: The two-colour 3MF rule was a card-box-only export rule; `game-box` states its own rule.
**Migration**: Use the `game-box` two-colour 3MF output.

### Requirement: 匯出檔名

**Reason**: The card-box export file names are retired with the component.
**Migration**: Use the `game-box` export file names.

### Requirement: SVG 匯入（Beta）

**Reason**: The card-box cover-SVG import is a card-box-only feature; `game-box` has its own cover-SVG import with its own storage key.
**Migration**: Use the `game-box` cover-SVG import. The retired `shape-shortcut:card-box-cover-svg:v1` record is left unread and is not migrated.

### Requirement: 參數持久化

**Reason**: The card-box parameter persistence is retired with the component; the shared card-size parameters are persisted by `game-box`.
**Migration**: Use the `game-box` parameters. A persisted `card-box` entry is ignored on read and dropped from storage on the next write.

### Requirement: 卡片尺寸預設

**Reason**: The seven card-size presets now belong to `game-box`; the card-box declaration is retired with the component.
**Migration**: Use the seven card-size presets in the `game-box` panel.

### Requirement: 漸進式預覽

**Reason**: The card-box progressive-preview silhouette is retired with the component.
**Migration**: The `game-box` progressive preview is unchanged.

### Requirement: 參數邊界建構

**Reason**: The card-box boundary builds are retired with the component.
**Migration**: Use the `game-box` builds; their geometry is unchanged.

### Requirement: 驗證與本地化錯誤

**Reason**: The card-box validation rules and their localized errors are retired with the component.
**Migration**: Use the `game-box` validation rules and their localized errors.
