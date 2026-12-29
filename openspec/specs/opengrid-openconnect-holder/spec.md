# opengrid-openconnect-holder Specification

## Purpose

Defines the OpenGrid OpenConnect General Holder (`opengrid-openconnect-holder`): a Wall-only, one-piece parametric holder whose rectangular, circular or elliptical compartments are sized to the stored item, with an optional floor, an explicit front corner radius, an optional centred front opening, a minimum or 28 mm tile-multiple outer width, a whole-degree forward tilt, and OpenConnect locked receptacles cut into a vertical rear plate. It covers the parameter contract, geometry, quality gate, exports, preview, panel and attribution.

## Requirements

### Requirement: Stable Wall-only holder identity

The system MUST expose an independent Wall-only OpenGrid component whose model ID, build key, route slug, catalog directory, and CAD-kernel directory are all `opengrid-openconnect-holder`.

#### Scenario: Resolve the holder consistently

- **WHEN** the catalog, route resolver, persistence layer, or CAD Worker receives `opengrid-openconnect-holder`
- **THEN** every layer MUST resolve the same independent component
- **AND** its CAD route MUST be `/cad/opengrid-openconnect-holder`

#### Scenario: Show the holder only in the wall system

- **WHEN** the OpenGrid catalog is grouped by system context
- **THEN** `opengrid-openconnect-holder` MUST appear in the Wall subgroup
- **AND** it MUST NOT appear in the Desk subgroup

#### Scenario: Use the localized display names

- **WHEN** the holder is listed in English or Traditional Chinese
- **THEN** the English name MUST be `OpenGrid OpenConnect General Holder`
- **AND** the Traditional Chinese name MUST be `OpenGrid OpenConnect 通用收納架`

### Requirement: Organizer contract stays untouched

Adding the holder MUST NOT change the model ID, route, parameter contract, persistence entry, filenames, generator, or quality gate of any existing component.

#### Scenario: Leave the organizer untouched

- **WHEN** the holder is registered
- **THEN** `opengrid-openconnect-organizer` MUST keep its exact keys, defaults, filenames, persistence entry, and quality gate
- **AND** every existing organizer test and geometry baseline row MUST pass without modification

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

### Requirement: Numeric parameters stay within documented ranges

Every numeric parameter MUST be finite and within the range given in the scenarios, with integer counts and whole-degree tilt.

#### Scenario: Bound counts and compartment extents

- **WHEN** a snapshot is validated
- **THEN** `columnCount` and `rowCount` MUST be safe integers from 1 through 20
- **AND** `compartmentWidth`, `compartmentDepth`, and `compartmentDiameter` MUST each be from 1 through 300 mm
- **AND** `compartmentHeight` MUST be from 1 through 500 mm

#### Scenario: Bound thicknesses

- **WHEN** a snapshot is validated
- **THEN** `wallThickness` MUST be from 0.5 through 100 mm
- **AND** `bottomThickness` MUST be from 0 through 100 mm

#### Scenario: Accept a bottomless holder

- **WHEN** `bottomThickness=0`
- **THEN** validation MUST accept it
- **AND** a negative `bottomThickness` MUST be rejected with a `bottomThickness` error

#### Scenario: Use whole-degree forward tilt

- **WHEN** the user changes the forward-tilt control
- **THEN** the accepted value MUST change in one-degree steps from 0 through 45
- **AND** a fractional value or a value above 45 MUST be rejected

#### Scenario: Reject oversized layouts

- **WHEN** any derived installed or print-oriented extent exceeds 500 mm
- **THEN** validation MUST report a field-specific diagnostic
- **AND** no generation or export MUST be accepted

### Requirement: Front corner radius is validated against the body

`frontCornerRadius` MUST be a finite value from 0 through 25 mm that does not exceed `min(wallThickness * (2 + sqrt(2)), bodyDepth - 0.05 mm, outerWidth / 2 - 0.05 mm)`, so the two front fillets never overlap.

#### Scenario: Reject an out-of-range front corner radius

- **WHEN** `frontCornerRadius` is negative or exceeds that bound
- **THEN** validation MUST report a field-specific `frontCornerRadius` error
- **AND** no generation, persistence, or export MUST be accepted

#### Scenario: Reject front fillets that would overlap on a narrow body

- **WHEN** `wallThickness=5`, `compartmentWidth=1`, `compartmentDepth=50`, and `frontCornerRadius=17` on the 28 mm minimum outer width
- **THEN** validation MUST report a field-specific `frontCornerRadius` error
- **AND** no generation, persistence, or export MUST be accepted

#### Scenario: Accept the default radius

- **WHEN** the default snapshot is validated
- **THEN** `frontCornerRadius=2.5` MUST be accepted

### Requirement: Default snapshot is a small rectangular holder

The holder MUST initialize to the default snapshot defined in the scenario when no valid saved snapshot exists.

#### Scenario: Initialize the default holder

- **WHEN** the holder route starts without a valid saved snapshot
- **THEN** it MUST use `{ compartmentShape: 'rectangle', columnCount: 1, rowCount: 1, compartmentWidth: 40, compartmentDepth: 25, compartmentDiameter: 30, compartmentHeight: 40, wallThickness: 1.2, bottomThickness: 1.2, frontCornerRadius: 2.5, widthMode: 'minimum', tiltAngle: 0, frontOpeningEnabled: false, frontOpeningWidth: 20, frontOpeningBottomMargin: 10, openConnectHorizontalAlignment: 'center', openConnectVerticalAlignment: 'top' }`
- **AND** its first Worker request MUST use `modelId=opengrid-openconnect-holder`

### Requirement: Invalid input never generates or exports

Invalid input MUST produce a field-specific diagnostic and MUST NOT replace the last valid revision, persist, generate, or become exportable.

#### Scenario: Reject invalid input

- **WHEN** any field is missing, unknown, malformed, out of range, or produces an unsafe layout
- **THEN** validation MUST identify the affected field or parameter object
- **AND** the last valid revision MUST remain unchanged and export MUST stay disabled

### Requirement: Holder persists independently without migration

The holder MUST persist its snapshot only under its own key `opengrid-openconnect-holder`, with no migration from any other component.

#### Scenario: Persist parameters independently

- **WHEN** a valid holder snapshot is accepted
- **THEN** only the `opengrid-openconnect-holder` persistence entry MUST change
- **AND** no other component snapshot MUST inherit its values

#### Scenario: Fall back from a malformed entry

- **WHEN** the holder entry is absent or malformed
- **THEN** hydration MUST fall back to the default snapshot through the existing malformed-entry path
- **AND** an organizer snapshot MUST NOT be read as a holder snapshot

### Requirement: Compartment shapes and axes are fixed

Each compartment MUST be a rectangle, true analytic ellipse, or circle whose width is along local X, depth along local Y, and height along its axis.

#### Scenario: Generate the default rectangular compartment

- **WHEN** the default holder is generated
- **THEN** it MUST contain one sharp-cornered compartment measuring 40 mm along local X, 25 mm along local Y, and 40 mm along its axis
- **AND** it MUST leave a 1.2 mm floor and 1.2 mm outer walls

#### Scenario: Generate circular and elliptical compartments

- **WHEN** a snapshot selects `circle` with `compartmentDiameter=30`, or `ellipse` with `compartmentWidth=40` and `compartmentDepth=25`
- **THEN** every compartment MUST be a true circle of 30 mm diameter, or a true ellipse with 40 mm local X and 25 mm local Y extents
- **AND** no faceted approximation MUST be used

#### Scenario: Ignore fields of an unselected shape

- **WHEN** two snapshots differ only in `compartmentDiameter` while `compartmentShape=rectangle`
- **THEN** their geometry and export filenames MUST be identical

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

### Requirement: Width mode controls the outer width

The outer body width MUST follow the selected `widthMode`, computed from `requiredWidth = spanX + 2 * wallThickness`, and MUST keep the compartment group centered.

#### Scenario: Minimum mode uses the continuous width

- **WHEN** `widthMode=minimum` and `requiredWidth` is 42.4 mm
- **THEN** `outerWidth` MUST be exactly 42.4 mm
- **AND** for `requiredWidth` below 28 mm `outerWidth` MUST be exactly 28 mm

#### Scenario: Tile-multiple mode rounds the width up

- **WHEN** `widthMode=tile-multiple` and `requiredWidth` is 42.4 mm
- **THEN** `outerWidth` MUST be exactly 56 mm, equal to `max(1, ceil(requiredWidth / 28)) * 28`
- **AND** the extra 13.6 mm MUST be split equally, 6.8 mm per X edge, as outer wall beyond `wallThickness`

#### Scenario: Keep an exact multiple unchanged

- **WHEN** `widthMode=tile-multiple` and `requiredWidth` is exactly 56 mm
- **THEN** `outerWidth` MUST be exactly 56 mm with no extra outer wall

#### Scenario: Round width only

- **WHEN** two snapshots differ only in `widthMode`
- **THEN** their `bodyDepth`, compartment height, and bottom thickness MUST be identical
- **AND** only the outer width, the symmetric X edge wall, and the receptacle column count MAY differ

### Requirement: Front corners use the explicit radius

The two front vertical outer corners, farthest from the wall, MUST be rounded with `frontCornerRadius`, and the rear corners MUST NOT be rounded.

#### Scenario: Round the default front corners

- **WHEN** the default holder is generated
- **THEN** each front vertical outer corner MUST have a 2.5 mm radius
- **AND** the rear vertical corners MUST remain unrounded

#### Scenario: Produce sharp front corners

- **WHEN** `frontCornerRadius=0`
- **THEN** the front vertical corners MUST be sharp
- **AND** the result MUST remain a valid connected solid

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

### Requirement: Installed frame and tilt direction

In installed coordinates the wall MUST lie in the X/Z plane with negative Y toward the user and positive Z up, and each compartment axis MUST be `[0, -sin(a), cos(a)]` for `tiltAngle = a`.

#### Scenario: Keep zero tilt vertical

- **WHEN** `tiltAngle=0`
- **THEN** every compartment axis MUST be parallel to positive Z
- **AND** an opening center MUST have the same wall distance as its floor center

#### Scenario: Tilt the top toward the user

- **WHEN** `tiltAngle` is greater than zero
- **THEN** every opening center MUST be farther from the wall than its floor center by `compartmentHeight * sin(tiltAngle)` within geometry tolerance
- **AND** every floor center MUST remain below its opening by `compartmentHeight * cos(tiltAngle)`

### Requirement: Tilt changes only the frame

Changing only `tiltAngle` MUST rigidly change the holder's local frame relative to the wall interface without changing local measurements or rotating the OpenConnect interface.

#### Scenario: Preserve local geometry across angle changes

- **WHEN** two accepted snapshots differ only by `tiltAngle`
- **THEN** their compartment shape, count, extents, wall thickness, and bottom thickness MUST be identical
- **AND** their female opening planes MUST both remain parallel to the wall

### Requirement: Receptacles are cut into a vertical backplate

The holder MUST be one connected body with a vertical 3.2 mm rear plate whose locked OpenConnect female receptacles are subtracted directly, with no separate mounting part.

#### Scenario: Mount directly with the default interface

- **WHEN** the default holder is generated
- **THEN** its plate MUST derive one OpenConnect column and one row
- **AND** it MUST contain exactly one locked receptacle and no second printable solid

#### Scenario: Keep female openings parallel to the wall

- **WHEN** any valid `tiltAngle` is generated in installed coordinates
- **THEN** every opening plane MUST remain parallel to the wall
- **AND** every insertion axis MUST remain perpendicular to the wall

### Requirement: Plate size and receptacle count follow the 28 mm pitch

The plate width MUST equal the outer width and its height `max(28 mm, compartmentHeight + bottomThickness)`, with one receptacle per derived 28 mm cell.

#### Scenario: Derive counts without forcing a pitch multiple

- **WHEN** the plate is sized
- **THEN** the column count MUST be `max(1, floor(outerWidth / 28))`
- **AND** the row count MUST be `max(1, floor(plateHeight / 28))`

#### Scenario: Derive one receptacle per tile in tile-multiple mode

- **WHEN** `widthMode=tile-multiple` yields `outerWidth=84`
- **THEN** the plate MUST contain three receptacle columns
- **AND** the column group MUST fill the plate width without unused span

### Requirement: OpenConnect alignment places the receptacle group

The selected horizontal and vertical alignment MUST translate only the complete receptacle group, exactly as the Organizer does.

#### Scenario: Default alignment

- **WHEN** the default center/top alignment is used
- **THEN** unused width MUST be split equally left and right
- **AND** unused height MUST remain below the row group

#### Scenario: Keep all nine choices usable

- **WHEN** an axis has no spare span
- **THEN** all choices on that axis MUST remain selectable and persistable
- **AND** they MUST yield identical geometry

#### Scenario: Preserve pitch and cutter geometry

- **WHEN** any alignment combination is selected
- **THEN** the group MUST keep its 28 mm pitch, count, and authored cutter geometry
- **AND** receptacle origins MUST stay 14 mm inside their cell edges

### Requirement: Receptacles use the shared locked negative

Every receptacle MUST use the shared locked OpenConnect negative at its authored millimetre scale, with only rigid placement.

#### Scenario: Accept the existing OpenConnect head

- **WHEN** an assembled OpenGrid Snap OpenConnect head is placed at a locked position
- **THEN** the complete head MUST fit the authored negative within CAD tolerance
- **AND** no scaling, mirroring, or shape substitution MAY be required

### Requirement: Transition joins the tilted body to the plate

At every positive `tiltAngle` a transition MUST join the tilted body to the front top edge of the plate without a separate projecting lip.

#### Scenario: Keep the transition flush with the plate

- **WHEN** the holder is generated with a positive `tiltAngle`
- **THEN** the transition MUST extend continuously from the tilted body to the plate's front top edge
- **AND** the plate MUST NOT form a separate projecting upper lip

### Requirement: Slot-to-compartment skin is preserved

Receptacles, compartments, and the transition MUST retain at least 0.5 mm of separating material and form one watertight solid.

#### Scenario: Preserve the skin

- **WHEN** a valid holder of any shape, count, width mode, bottom thickness, or tilt is generated
- **THEN** at least 0.5 mm of material MUST separate every receptacle from every compartment
- **AND** the result MUST be a single watertight solid

#### Scenario: Reject a layout that cannot keep the skin

- **WHEN** a snapshot's layout cannot retain 0.5 mm of skin
- **THEN** validation MUST reject it with a field-specific diagnostic

### Requirement: Print orientation rests on the body underside

The committed result MUST use a deterministic print orientation with the flat body underside on `Z=0` and the compartments open upward.

#### Scenario: Rest on the body underside for printing

- **WHEN** a valid holder is prepared for preview or export
- **THEN** its body underside MUST lie on `Z=0` within geometry tolerance
- **AND** every compartment MUST open upward in print coordinates

#### Scenario: Lean the plate by the tilt angle

- **WHEN** a valid holder with `tiltAngle=a` is oriented for printing
- **THEN** the rear plate's wall-facing plane MUST be inclined from vertical by `a` within geometry tolerance
- **AND** no accepted `a` MUST exceed 45 degrees, which is the stated maximum-tilt rationale

### Requirement: No support-free claim

The specification, panel copy, and documentation MUST NOT claim that the holder is support-free.

#### Scenario: Avoid a support-free claim

- **WHEN** the holder panel, docs page, or model description describes printing
- **THEN** it MUST state the print orientation
- **AND** it MUST NOT state or imply that the model is support-free or needs no supports

### Requirement: Holder-specific quality gate

The Worker MUST run a holder-owned quality gate, separate from the Organizer's, before committing a candidate, and a failing candidate MUST NOT become exportable.

#### Scenario: Pass a valid candidate

- **WHEN** a valid candidate completes generation
- **THEN** the report MUST show a single watertight solid, the expected compartment count, and the expected receptacle count
- **AND** it MUST show a minimum slot-to-compartment skin of at least 0.5 mm

#### Scenario: Check shape topology

- **WHEN** the gate inspects compartments
- **THEN** a `rectangle` MUST have four side faces and a `circle` or `ellipse` one
- **AND** each compartment MUST have exactly one floor face when `bottomThickness>0` and none when it is 0

#### Scenario: Check width and underside

- **WHEN** `widthMode=tile-multiple`
- **THEN** the gate MUST verify the outer width is a multiple of 28 mm
- **AND** it MUST verify the print underside lies on `Z=0`

#### Scenario: Fail on a mismatch

- **WHEN** a candidate has a wrong compartment count, floor count, side-face count, or an underside off `Z=0`
- **THEN** the gate MUST fail with a diagnosable error naming the check
- **AND** the candidate MUST NOT enable STEP or STL export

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

### Requirement: Generation is a deterministic single solid

Every valid snapshot MUST generate a non-empty watertight single solid, and equivalent normalized snapshots MUST produce identical bounds.

#### Scenario: Generate and export a valid holder

- **WHEN** a valid candidate completes generation, quality gating, and mesh validation
- **THEN** the viewport MUST commit one non-empty single-solid revision
- **AND** STEP and binary STL export MUST be enabled for that same revision

#### Scenario: Keep failed candidates out of exports

- **WHEN** asset loading, Boolean construction, quality gating, topology validation, or meshing fails
- **THEN** the candidate MUST report a diagnosable failure without replacing the last committed revision
- **AND** the failed candidate MUST NOT enable STEP or STL export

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

### Requirement: No three-color export in this version

The holder model definition MUST report no 3MF filename for every valid snapshot.

#### Scenario: Report no three-color export

- **WHEN** the holder model definition is queried for its 3MF filename
- **THEN** it MUST return `null`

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

### Requirement: Front opening controls are hidden when disabled

The holder panel MUST expose a localized front-opening toggle and MUST show the width and bottom-margin controls only while it is enabled.

#### Scenario: Show and hide the opening controls

- **WHEN** the user enables the front opening
- **THEN** localized width and bottom-margin controls MUST appear, and their valid values MUST reach generation and survive reload
- **AND** disabling it MUST remove both controls from the panel

#### Scenario: Never block generation on a hidden value

- **WHEN** the opening is disabled while its hidden width or margin input is empty or out of range
- **THEN** the panel MUST read that value as its default, so generation and export are not blocked by an error the user cannot see

### Requirement: OpenConnect settings are collapsed

The panel MUST place the two alignment fields in the shared OpenConnect section, initially collapsed and expandable by pointer or keyboard.

#### Scenario: Expand and edit rear-grid settings

- **WHEN** the user opens the holder panel
- **THEN** the OpenConnect controls MUST initially be hidden inside a collapsed section
- **AND** activating its header MUST expose localized alignment controls whose valid selections reach generation and survive reload

### Requirement: OpenGrid and OpenConnect sources are attributed

The holder workspace MUST expose the OpenGrid attribution and the OpenConnect attribution for the locked female source.

#### Scenario: Show attribution on the holder route

- **WHEN** the holder workspace is displayed
- **THEN** the user MUST be able to view both OpenGrid and OpenConnect credits
- **AND** the OpenConnect credit MUST identify its source license and project
