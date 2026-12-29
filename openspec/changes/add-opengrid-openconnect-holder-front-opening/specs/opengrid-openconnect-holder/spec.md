## ADDED Requirements

### Requirement: Optional centred front opening

When `frontOpeningEnabled=true`, the holder MUST cut one notch centred on the body width from the compartment rim down the front wall, in the flat build frame before the tilt, reaching only into the front row; when it is `false`, no opening MUST be cut.

#### Scenario: Cut the default-sized opening

- **WHEN** the default holder is generated with `frontOpeningEnabled=true`, `frontOpeningWidth=20`, and `frontOpeningBottomMargin=10`
- **THEN** the front wall MUST be open for 20 mm centred on the body width, from the opening plane down to 10 mm above the compartment floor
- **AND** the front wall MUST stay solid below that and beyond each side of the cut

#### Scenario: Open only the front row

- **WHEN** a holder with `rowCount` greater than 1 has the opening enabled
- **THEN** only the front-row compartments MUST be opened, the cut reaching through the front wall and a quarter of the compartment depth into the front row
- **AND** the walls between rows, every rear-row compartment, and the rear wall MUST stay closed

#### Scenario: Notch the dividers inside the cut only

- **WHEN** the opening spans more than one front-row column
- **THEN** the dividers between those front-row compartments MUST be cut only inside the cut region
- **AND** the rest of each divider MUST remain solid

#### Scenario: Keep the opening through the tilt

- **WHEN** the opening is enabled at `tiltAngle` 0, 20, or 45
- **THEN** the result MUST be a single watertight solid with the opening in the front wall
- **AND** the 0.5 mm slot-to-compartment skin MUST still hold

#### Scenario: Match Phase 1 when disabled

- **WHEN** `frontOpeningEnabled=false`, whatever the width and margin values
- **THEN** the geometry MUST be identical to the same snapshot without the opening keys
- **AND** the default geometry baseline MUST be unchanged

### Requirement: Front opening fits the front wall

`frontOpeningWidth` MUST be 1–300 mm and `frontOpeningBottomMargin` 1–500 mm; when enabled, each side of the cut MUST keep `max(frontCornerRadius + 0.05 mm, wallThickness)` of front wall and the opening MUST be at least 1 mm tall. Violations MUST be rejected on their field, never clamped.

#### Scenario: Reject an opening that reaches the front fillets

- **WHEN** the opening is enabled on the default body (42.4 mm wide, `frontCornerRadius=2.5`) with `frontOpeningWidth=37.4`
- **THEN** validation MUST report a field-specific `frontOpeningWidth` error
- **AND** `frontOpeningWidth=37.3` MUST be accepted

#### Scenario: Keep at least one wall at each side of a sharp body

- **WHEN** the opening is enabled with `frontCornerRadius=0` and a side margin below `wallThickness`
- **THEN** validation MUST report a field-specific `frontOpeningWidth` error

#### Scenario: Reject a margin that leaves no opening

- **WHEN** the opening is enabled and `frontOpeningBottomMargin` exceeds `compartmentHeight - 1`
- **THEN** validation MUST report a field-specific `frontOpeningBottomMargin` error
- **AND** no generation, persistence, or export MUST be accepted

#### Scenario: Ignore the fit while disabled

- **WHEN** `frontOpeningEnabled=false` and an in-range width or margin would not fit the body
- **THEN** validation MUST accept the snapshot

### Requirement: Quality gate verifies the front opening

When the opening is enabled, the holder gate MUST verify the cut, the bottom margin, the side margins and that the rear rows stay closed, and MUST expect the changed side faces of opened front-row compartments; all other checks MUST be unchanged.

#### Scenario: Expect the opened front-row faces

- **WHEN** the opening covers the whole width of a front-row `rectangle` compartment
- **THEN** that compartment MUST be expected to keep three full-height side faces, and every other rectangle four
- **AND** a `circle` or `ellipse` compartment MUST still be expected to keep one side face and its floor count

#### Scenario: Fail a misplaced opening

- **WHEN** a candidate's front wall is not open where the opening is expected, is open below the bottom margin or beyond its width, or is open behind the front row
- **THEN** the gate MUST fail with a diagnosable `front-opening-` check name
- **AND** the candidate MUST NOT enable STEP or STL export

#### Scenario: Keep the Phase 1 gate when disabled

- **WHEN** the opening is disabled
- **THEN** the gate MUST run exactly the Phase 1 checks and no front-opening probe

### Requirement: Front opening controls are hidden when disabled

The holder panel MUST expose a localized front-opening toggle and MUST show the width and bottom-margin controls only while it is enabled.

#### Scenario: Show and hide the opening controls

- **WHEN** the user enables the front opening
- **THEN** localized width and bottom-margin controls MUST appear, and their valid values MUST reach generation and survive reload
- **AND** disabling it MUST remove both controls from the panel

## MODIFIED Requirements

### Requirement: Exact-key holder parameter snapshot

The normalized snapshot MUST contain exactly the holder keys listed in the scenario below, and MUST reject missing or unknown keys.

#### Scenario: Accept exactly the holder keys

- **WHEN** a snapshot is validated
- **THEN** it MUST contain exactly `compartmentShape`, `columnCount`, `rowCount`, `compartmentWidth`, `compartmentDepth`, `compartmentDiameter`, `compartmentHeight`, `wallThickness`, `bottomThickness`, `frontCornerRadius`, `widthMode`, `tiltAngle`, `frontOpeningEnabled`, `frontOpeningWidth`, `frontOpeningBottomMargin`, `openConnectHorizontalAlignment`, and `openConnectVerticalAlignment`
- **AND** `compartmentShape` MUST be `rectangle`, `circle`, or `ellipse`, `widthMode` MUST be `minimum` or `tile-multiple`, and `frontOpeningEnabled` MUST be a boolean
- **AND** alignment MUST be `left`, `center`, or `right` horizontally and `top`, `center`, or `bottom` vertically

#### Scenario: Load a Phase 1 snapshot without the opening keys

- **WHEN** a snapshot has none of `frontOpeningEnabled`, `frontOpeningWidth`, and `frontOpeningBottomMargin`
- **THEN** validation MUST normalize it with `frontOpeningEnabled=false`, `frontOpeningWidth=20`, and `frontOpeningBottomMargin=10`
- **AND** a snapshot with only some of the three keys MUST report each missing key on its field

#### Scenario: Reject unknown and missing keys

- **WHEN** a snapshot carries an extra key such as `holeShape` or `topRimEnabled`, or omits a required key
- **THEN** validation MUST identify the offending field or parameter object
- **AND** no generation, persistence, or export MUST be accepted

#### Scenario: Reject out-of-scope shapes and enum values

- **WHEN** `compartmentShape` is `triangle`, `square`, `pentagon`, `hexagon`, `null`, an empty string, or any other unsupported value
- **THEN** validation MUST report a field-specific `compartmentShape` error
- **AND** unsupported `widthMode` or alignment values MUST be rejected for their own field

### Requirement: Default snapshot is a small rectangular holder

The holder MUST initialize to the default snapshot defined in the scenario when no valid saved snapshot exists.

#### Scenario: Initialize the default holder

- **WHEN** the holder route starts without a valid saved snapshot
- **THEN** it MUST use `{ compartmentShape: 'rectangle', columnCount: 1, rowCount: 1, compartmentWidth: 40, compartmentDepth: 25, compartmentDiameter: 30, compartmentHeight: 40, wallThickness: 1.2, bottomThickness: 1.2, frontCornerRadius: 2.5, widthMode: 'minimum', tiltAngle: 0, frontOpeningEnabled: false, frontOpeningWidth: 20, frontOpeningBottomMargin: 10, openConnectHorizontalAlignment: 'center', openConnectVerticalAlignment: 'top' }`
- **AND** its first Worker request MUST use `modelId=opengrid-openconnect-holder`

### Requirement: Compartments form a centered matrix

The holder MUST contain exactly `columnCount * rowCount` identical compartments on a centered matrix whose pitch leaves `wallThickness` of material between adjacent envelopes.

#### Scenario: Lay out multiple columns and rows

- **WHEN** `columnCount=3` and `rowCount=2`
- **THEN** the result MUST contain six compartments
- **AND** the pitches MUST be `envelopeX + wallThickness` and `envelopeY + wallThickness`

#### Scenario: Derive the matrix span and body depth

- **WHEN** a layout is derived
- **THEN** `spanX` MUST equal `columnCount * envelopeX + (columnCount - 1) * wallThickness`
- **AND** `bodyDepth` MUST equal `rowCount * envelopeY + (rowCount - 1) * wallThickness + 2 * wallThickness`

#### Scenario: Keep outer walls solid

- **WHEN** a holder is generated
- **THEN** the matrix envelope MUST stay at least `wallThickness` from each body edge
- **AND** walls between compartments MUST remain solid outside the front opening cut region

### Requirement: Bottom thickness sets the floor

Each compartment MUST stop at its axial height and leave exactly `bottomThickness` of floor, or pass fully through the body underside when `bottomThickness=0`.

#### Scenario: Generate a floor

- **WHEN** `bottomThickness>0`
- **THEN** every compartment MUST leave that thickness between its floor and the parallel body underside within geometry tolerance

#### Scenario: Generate bottomless compartments

- **WHEN** `bottomThickness=0`
- **THEN** every compartment MUST open through both the opening plane and the body underside
- **AND** the outer perimeter and inter-compartment walls MUST remain solid outside the front opening cut region

### Requirement: Export filenames are stable and complete

STEP and STL filenames MUST begin with `opengrid-openconnect-holder-` and include every parameter that changes geometry.

#### Scenario: Use the filename stem

- **WHEN** a snapshot is exported
- **THEN** the stem MUST be `opengrid-openconnect-holder-x<columnCount>-y<rowCount>-<shapeToken>-h<compartmentHeight>-b<bottomThickness>-t<wallThickness>-fr<frontCornerRadius>-<widthMode>-a<tiltAngle>-oh<horizontalAlignment>-ov<verticalAlignment>`, followed by `-fow<frontOpeningWidth>-fob<frontOpeningBottomMargin>` only when `frontOpeningEnabled=true`
- **AND** the STL filename MUST differ from the STEP filename only by extension

#### Scenario: Name the default export

- **WHEN** the default snapshot is exported
- **THEN** the STEP filename MUST be `opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop.step`

#### Scenario: Name an export with the front opening

- **WHEN** the default snapshot is exported with the opening enabled at its default width and margin
- **THEN** the STEP filename MUST be `opengrid-openconnect-holder-x1-y1-rectangle-w40-d25-h40-b1.2-t1.2-fr2.5-minimum-a0-ohcenter-ovtop-fow20-fob10.step`
- **AND** with the opening disabled, the width and margin MUST NOT change the filename

#### Scenario: Name each shape distinctly

- **WHEN** a snapshot selects `rectangle`, `ellipse`, or `circle`
- **THEN** the shape token MUST be `rectangle-w<compartmentWidth>-d<compartmentDepth>`, `ellipse-w<compartmentWidth>-d<compartmentDepth>`, or `circle-d<compartmentDiameter>` respectively
- **AND** a `rectangle` filename MUST NOT contain a diameter token

### Requirement: Progressive preview precedes exact generation

The holder MUST provide a synchronous CAD-free simplified preview from its validated parameters, replaced by the exact result without a camera reset.

#### Scenario: Show a simplified holder at first load

- **WHEN** the holder initializes with valid parameters while the CAD engine is loading
- **THEN** a simplified holder with the right compartment count, open interior, outer width, tilt, and vertical plate MUST be visible
- **AND** it MUST carry the localized simplified-preview label

#### Scenario: Reflect parameter edits

- **WHEN** the user changes shape, counts, width mode, bottom thickness, or tilt
- **THEN** the preview MUST reflect the new valid values while exact generation is pending
- **AND** export MUST stay disabled until the latest exact generation commits

#### Scenario: Omit fine detail

- **WHEN** the preview is built
- **THEN** it MAY omit front corner rounding, the front opening, and receptacle detail
- **AND** it MUST NOT invoke an additional exact CAD build

### Requirement: Panel shows shape-relevant controls

The holder panel MUST expose the localized geometry controls and show only the dimension controls relevant to the selected shape.

#### Scenario: Show only the relevant dimension controls

- **WHEN** the user selects `circle`
- **THEN** the diameter control MUST be visible and the width and depth controls hidden
- **AND** selecting `rectangle` or `ellipse` MUST show width and depth and hide diameter

#### Scenario: Expose the remaining controls

- **WHEN** the panel is displayed
- **THEN** it MUST expose counts, compartment height, wall thickness, bottom thickness, front corner radius, width mode, tilt angle, and the front-opening toggle
- **AND** reset MUST restore the defaults
