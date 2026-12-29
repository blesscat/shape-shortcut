# card-storage-shell Specification

## Purpose

Defines the shared card-storage shell: the box, lid and divider geometry, the
card-size parameter semantics, and the print orientation rules that every
component building on this shell inherits. It exists so the geometry contract
outlives any single component and stays referenceable by the components that
build on it.

The shell carries the code that the retired `card-box` component and the
surviving `game-box` component have in common. The identifiers keep their
`cardBox*` names in this change: the move must be verbatim, and a rename is a
separate change that may not touch the geometry.

## Requirements

### Requirement: 共用殼體的卡片尺寸參數語意

The shared shell MUST derive its interior width as `cardWidth + 0.5` mm and MUST
NOT expose that 0.5 mm allowance as a parameter. `cardWidth` MUST be accepted in
40–100 mm and `cardHeight` in 60–150 mm. The wall thickness, the floor thickness
and the rail-to-groove clearance MUST be fixed constants of the shell rather
than parameters. A component built on the shell MUST expose the card size as
flat single-value parameters.

#### Scenario: 內部寬度由卡片寬度推導

- **WHEN** a component built on the shared shell is requested with a card width
  of 70 mm
- **THEN** the shell MUST use an interior width of 70.5 mm
- **AND** the 0.5 mm allowance MUST NOT appear as a separate exposed parameter

#### Scenario: 卡片尺寸超出範圍

- **WHEN** a parameter snapshot carries a card width of 120 mm
- **THEN** validation MUST report a field error attributed to the card width
- **AND** it MUST block generation and export

### Requirement: 共用殼體的盒體外形與卡扣

The shared shell box MUST keep the external width `W + 2t`, the shell wall
thickness `t`, the constant 2 mm floor, the front cover channel, the front lip
and the `W−10` window, the extended back wall with its 0.4 mm lip, the
`z = H−8` external step, the side lid rails, the snap bumps, the 1.85 mm front
flange, and the 1 mm fillets on the outer bottom edges and the four outer
vertical corners. The inner cavity bottom MUST NOT be filleted.

#### Scenario: 預設尺寸符合參考幾何

- **WHEN** the shared shell box is built at the default card size and storage
  depth in the assembly frame
- **THEN** its bounding box MUST be 76.5 × 78.05 × 127.4 mm within 0.05 mm per
  axis
- **AND** the output MUST be exactly one solid

#### Scenario: 前緣信道與兩側牆

- **WHEN** the shared shell box is built at the default card size
- **THEN** the front cover channel MUST leave a 0.85 mm gap at
  y −38.95..−38.1 so a 0.6 mm cover sheet passes through it
- **AND** the channel width MUST equal the interior width `W`
- **AND** the side walls MUST stay solid at the channel

#### Scenario: 滑蓋軌道與卡扣凸點

- **WHEN** the shared shell box is built at the default card size (70 × 120 mm)
- **THEN** each side MUST carry a lid rail that stands 1 mm beyond the upper
  side wall, with its base at z 115..119, its flat face at z 116..118, 45
  degree side flanks and its cross-section open at both ends of the box depth
- **AND** each side MUST carry 4 mirrored snap bumps of 0.9 mm size at
  z 119.4..121.5, spaced evenly within the storage depth minus 5 mm
- **AND** the outer front edge of each snap bump MUST keep its 0.4 mm chamfer

### Requirement: 共用殼體的分隔板槽網格

The shared shell MUST cut 1 mm wide divider slots exactly 0.25 mm deep into
both side walls at the slot centres the component built on the shell supplies,
spaced at the shell's 3 mm slot pitch. Every supplied centre MUST be cut into
both side walls and the positions between them MUST stay solid. The slots
MUST start at the top of the floor (`z = 2`) and MUST NOT cut through the 2 mm
floor.

#### Scenario: 分隔板槽涵蓋整個盒體

- **WHEN** the shared shell box is built at a storage depth of 72 mm with the
  divider slot centres of a component built on the shell
- **THEN** both side walls MUST carry a slot at every supplied centre
- **AND** the positions beyond the last slot and between slots MUST stay solid
- **AND** the 23 distinct slot positions MUST be present

#### Scenario: 分隔板槽不切穿地板

- **WHEN** the shared shell box is built at any valid card size
- **THEN** the side wall divider slots MUST exist only at z ≥ 2
- **AND** the floor between z ∈ [0, 2] MUST stay intact

### Requirement: 共用殼體的滑蓋幾何

The shared shell lid MUST be a back-skirt-free U-shaped sliding lid that slides
from the front towards the back. Its groove MUST be open at the back so the
box rail can enter, and MUST be closed at the front so the lid stops 0.2 mm
before the rail end. The groove MUST mesh with the box rails with the shell
clearance and MUST carry 4 mirrored snap recesses per side. The lid top MUST
be filleted 1 mm at the front and both side edges and MUST stay square at the
back edge.

#### Scenario: 滑蓋預設尺寸符合參考幾何

- **WHEN** the shared shell lid is built at the default card size in the
  assembly frame
- **THEN** its bounding box MUST be 76.5 × 78 × 16.8 mm with z from 112.2 to
  129, within 0.05 mm per axis
- **AND** the snap recess cross-section MUST correspond to the box snap bumps

#### Scenario: 軌道槽與軌道嚙合

- **WHEN** the shared shell box and lid are built with the same card size
- **THEN** the lid groove cross-section MUST keep the shell clearance from the
  box rail cross-section
- **AND** the groove cross-section MUST be the rail cross-section offset
  vertically by the shell clearance, with its bevel below the rail bevel
- **AND** the snap recesses MUST correspond to the box snap bumps

### Requirement: 共用殼體的分隔板幾何

The shared shell divider MUST be a single plate 0.85 mm thick so it fits the
1 mm divider slot, and MUST be `W + 0.5 − 0.15` mm wide and centred so each
edge enters the 0.25 mm side wall slot without touching the slot bottom. The
plate body MUST be as tall as the card height, with only the top pull tab
rising 5 mm above it. The tab MUST offer left, centre and right positions, and
its side edges MUST taper 20 degrees inwards towards the tab.

#### Scenario: 板件與槽相容

- **WHEN** the shared shell divider is built at the default card size
- **THEN** the plate MUST be about 0.85 mm thick and fit the 1 mm divider slot
- **AND** the plate body MUST be as tall as the card height, with the overall
  height 5 mm taller including the tab

#### Scenario: 預設素板外形

- **WHEN** the shared shell divider is built without text at the default card
  size
- **THEN** its outline MUST be 70.85 × 125 × 0.85 mm within 0.05 mm
- **AND** its volume MUST be within 0.5 % of 7347.9 mm³
- **AND** it MUST be a single solid

#### Scenario: 板緣進入側牆分隔板槽

- **WHEN** the divider is placed in the assembled shell
- **THEN** the plate's X range MUST exceed the inner wall at ±`W/2` and MUST
  not exceed the slot bottom at ±(`W/2` + 0.25)
- **AND** the intersection volume with the box MUST be zero

#### Scenario: Tab 位置選項

- **WHEN** the divider is built with the left, centre and right tab positions
- **THEN** the tab MUST sit at the left end, the centre and the right end of
  the plate respectively
- **AND** the rest of the plate MUST behave identically

### Requirement: 共用殼體的列印方位與組裝框架

A single part built from the shared shell MUST be exported in its print
orientation on the print bed at z ≥ 0: the box with its opening up, the lid
flipped so its flat top rests on the bed, and the divider lying flat. The
assembly MUST place every part in the assembly coordinate frame, and reference
geometry comparisons MUST be made in that frame. Components building on the
shared shell MUST provide the assembly frame part shapes to their tests.

#### Scenario: 單一零件以列印方位輸出

- **WHEN** the box, lid and divider are built individually
- **THEN** each part MUST sit at z ≥ 0 in its print orientation, with the lid
  flipped into its bed-resting orientation

#### Scenario: 組裝維持組裝框架

- **WHEN** the assembly is built
- **THEN** every part MUST sit at its relative position in the assembly
  coordinate frame

#### Scenario: 組裝後零件不重疊

- **WHEN** the lid, divider and cover sheet are placed in the assembly frame
- **THEN** the intersection volume with the box MUST be zero for each of them
- **AND** the intersection volume between the cover sheet and the lid MUST be
  zero

### Requirement: 共用殼體的參考幾何特徵化

The shared shell MUST keep a recorded characterization of its own geometry: for
a set of card sizes and storage depths that covers the accepted range and
includes the default `game-box`, the box, lid and divider plate MUST be built
the way `game-box` builds them, and their volume, bounding box and solid count
MUST match the recorded values. The characterization replaces the comparison
against the retired `card-box` component and is the proof that the geometry
`game-box` builds is unchanged.

#### Scenario: 殼體幾何符合記錄值

- **WHEN** the shared shell box, lid and divider plate are built for each
  recorded case
- **THEN** their volume MUST match the recorded volume within one part per
  million
- **AND** their bounding box MUST match the recorded bounding box within
  0.0001 mm per axis
- **AND** their solid count MUST equal the recorded solid count

#### Scenario: 特徵化涵蓋預設 game-box

- **WHEN** the shared shell is characterized
- **THEN** the recorded cases MUST include the default `game-box` card size and
  its derived storage depth
- **AND** they MUST include the smallest and the largest accepted card size

#### Scenario: 幾何改變時特徵化失敗

- **WHEN** a shell dimension changes
- **THEN** the characterization MUST fail, so the change cannot pass unnoticed

### Requirement: 共用殼體的識別名稱

The shared shell MUST keep the `cardBox*` and `CARD_BOX_*` identifier names it
inherited from the retired `card-box` component in this change. The shell move
MUST be verbatim, so it MUST NOT rename anything. A rename to
`cardStorageShell*` MUST be a separate change, and it MUST NOT change the
shell geometry.

#### Scenario: 識別名稱維持不變

- **WHEN** the shell module is read
- **THEN** its constants and builders MUST still be named `cardBox*` and
  `CARD_BOX_*`
- **AND** their values and bodies MUST be the ones the retired `card-box`
  component used
