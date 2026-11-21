## REMOVED Requirements

### Requirement: Card Box 元件註冊

**Reason**: The owner retired the `card-box` component once `game-box` covered
the same card-storage use case, including the seven card-size presets. Keeping
both components in the catalog made two near-identical card boxes compete for
the same chooser slot.
**Migration**: Use the `game-box` component at `/[locale]/cad/game-box`. The
`card-box` route now redirects there.

### Requirement: 卡片尺寸參數合約

**Reason**: The card-box parameter contract is retired with the component. The
card-size semantics it defined are shared with `game-box` and are preserved.
**Migration**: Use the `card-storage-shell` capability for the shared card-size
semantics, and the `game-box` component for the card-size parameters and the
seven card-size presets.

### Requirement: 零件選擇器

**Reason**: The card-box part selector (`assembly`, `box`, `lid`, `divider`,
`cover`) is a card-box-only feature; `game-box` has its own part selector with
its own part set.
**Migration**: Use the `game-box` part selector, which lists `assembly`,
`box`, `lid`, `divider`, and one dice-tray part per dice module.

### Requirement: 列印方位與組裝座標框架

**Reason**: The print orientation and assembly frame rules are a property of
the shared card-storage shell, not of the retired component.
**Migration**: The shared rules are carried by the `card-storage-shell`
capability and apply to every component that builds on the shared shell.

### Requirement: Assembly 下載限制

**Reason**: The assembly download gating was a card-box-only rule; `game-box`
states its own assembly download gating.
**Migration**: Use the `game-box` assembly download gating.

### Requirement: 盒體幾何

**Reason**: The box geometry is shared: `game-box` builds its box from the same
box geometry, and only the divider slot grid differs. Retiring the capability
must not retire the geometry contract.
**Migration**: The shared box geometry, including the divider slot grid and the
reference-geometry tolerances, is carried by the `card-storage-shell`
capability.

### Requirement: 滑蓋幾何

**Reason**: The lid geometry is shared: `game-box` builds its lid from the same
lid geometry.
**Migration**: The shared lid geometry is carried by the `card-storage-shell`
capability.

### Requirement: 分隔板幾何

**Reason**: The divider plate geometry is shared, but the optional divider text
is a card-box-only feature.
**Migration**: The shared divider plate geometry is carried by the
`card-storage-shell` capability. `game-box` uses the text-free divider.

### Requirement: 封面片幾何與版面

**Reason**: The cover plate, its layout, and its accent art are card-box-only;
`game-box` has no cover plate.
**Migration**: None. Use `game-box` and place a physical card or a cover sheet
in the shared front cover channel.

### Requirement: 雙色 3MF 輸出

**Reason**: The two-color 3MF output existed for the card-box divider and cover
accent art, which no longer exist. `game-box` does not provide 3MF.
**Migration**: Use `game-box`, which provides STEP and STL.

### Requirement: 匯出檔名

**Reason**: Card-box export file names no longer exist because the component
no longer exists.
**Migration**: `game-box` export file names begin with `game-box-` and already
distinguish the part and the geometry.

### Requirement: SVG 匯入（Beta）

**Reason**: The Beta cover SVG import was a card-box-only feature and is
removed with the cover art it fed.
**Migration**: None. `game-box` has no cover art input.

### Requirement: 參數持久化

**Reason**: Card-box parameter persistence is retired with the component. The
persisted entry becomes inert and is dropped on the next parameter write.
**Migration**: Use `game-box`; its parameters are persisted under the
`game-box` model id.

### Requirement: 卡片尺寸預設

**Reason**: The seven card-size presets are not retired with the component;
they are the main reason `game-box` can replace `card-box`.
**Migration**: Use the same seven card-size presets on the `game-box`
component. They are declared by `game-box` and the preset labels keep their
existing translations.

### Requirement: 漸進式預覽

**Reason**: The card-box simplified preview was a card-box-only preview;
`game-box` states its own simplified preview.
**Migration**: Use the `game-box` simplified preview.

### Requirement: 參數邊界建構

**Reason**: The card-box boundary builds cover the `storageDepth` parameter,
which is card-box-only; the shared card-size bounds are already stated by the
`game-box` component.
**Migration**: Use the `game-box` parameter bounds.

### Requirement: 驗證與本地化錯誤

**Reason**: The card-box validation messages and panel strings are removed with
the component.
**Migration**: `game-box` states its own validation and localization
requirements in `en` and `zh-Hant`.
