# OpenGrid OpenConnect Tilt Bin Specification

## Purpose

Provide a Wall-only OpenGrid component `opengrid-openconnect-tilt-bin`: a
backplate that locks to the wall board with OpenConnect slots in one of four
directions, a housing that slides onto the backplate's dovetail rails, and a
bin that slides out on pins and tilts toward the user to a stop, with an
optional OpenGrid Lite top for Desk items. Each part prints without supports
apart from named bridge exceptions; the assembly is a preview only.

## Requirements

### Requirement: Stable wall-only tilt-bin component identity

The system MUST expose an independent OpenGrid component whose model ID, build key, route slug, catalog directory, and CAD-kernel directory are all `opengrid-openconnect-tilt-bin`, whose display name begins with `OpenGrid `, and which appears in the OpenGrid Wall subgroup only. Existing IDs, routes, persisted entries, and export names MUST remain unchanged.

#### Scenario: Resolve the tilt bin consistently

- **WHEN** the catalog, route resolver, persistence layer, or CAD Worker receives `opengrid-openconnect-tilt-bin`
- **THEN** every layer MUST resolve the same independent component
- **AND** its route MUST be `/cad/opengrid-openconnect-tilt-bin`
- **AND** no existing OpenGrid model MUST be substituted or migrated

#### Scenario: Show the tilt bin only in the wall system

- **WHEN** the OpenGrid catalog is grouped by system context
- **THEN** the tilt bin MUST appear in the Wall subgroup
- **AND** it MUST NOT appear in the Desk subgroup

### Requirement: Typed parameters, ranges, and defaults

The component MUST accept exactly the flat model parameters `part`, `assemblyPose`, `cols`, `rows`, `depth`, `wallThickness`, `clearance`, `tiltAngle`, `topSurface`, and `openConnectDirection`, validate them before any CAD work, and reject out-of-range or non-finite values with a field-level error. Tooth, detent, pin, track, rail, and bump dimensions MUST be configuration constants, not parameters.

#### Scenario: Defaults apply to an empty request

- **WHEN** a request provides no parameters
- **THEN** the component MUST use `part=assembly`, `assemblyPose=closed`, `cols=2`, `rows=2`, `depth=60`, `wallThickness=2.4`, `clearance=0.3`, `tiltAngle=40`, `topSurface=opengrid-lite`, and `openConnectDirection=down`

#### Scenario: Ranges and steps

- **WHEN** parameters are validated
- **THEN** `part` MUST be one of `assembly`, `backplate`, `housing`, `bin` and `assemblyPose` one of `closed`, `slid`, `tilted`
- **AND** `cols` MUST be an integer 2–4, `rows` an integer 2–3, `depth` 40–100 mm in steps of 5, `wallThickness` 2.0–3.0 mm in steps of 0.1, `clearance` 0.15–0.6 mm in steps of 0.05, and `tiltAngle` 30–45° in steps of 1
- **AND** `topSurface` MUST be `flat` or `opengrid-lite` and `openConnectDirection` one of `down`, `left`, `right`, `up`

#### Scenario: Reject an unsupported top surface

- **WHEN** a snapshot carries `topSurface=opengrid-full`
- **THEN** validation MUST report a field error attributed to `topSurface` and block generation and export

#### Scenario: Reject out-of-range values

- **WHEN** a snapshot carries `cols=5`, `rows=1`, `depth=35`, `clearance=0.7`, `tiltAngle=50`, or `wallThickness=1.9`
- **THEN** validation MUST report a field error attributed to each offending field and block generation and export

### Requirement: Derived-geometry validation

After range validation the component MUST reject, with an error attributed to a contributing field, any snapshot whose derived geometry fails the inequalities in the scenarios below. Every combination inside the declared ranges MUST pass them, and a unit test MUST sweep the ranges to prove it.

#### Scenario: Inequalities

- **WHEN** `H = 28·rows`, top thickness `tt = t` for `flat` and `4.0` for `opengrid-lite`, `Hi = H − t − tt`, `Hb = Hi − 4c`, `hb = Hb − 4.5`, pivot offset `a₁ = 14`, rear-top ramp drop `r = 2.5` over `L_r = 14`, and `R(θ) = max(a₁ sin θ − (hb − r)(1 − cos θ) − r, (a₁ − L_r) sin θ − hb (1 − cos θ))`
- **THEN** the ceiling margin `2c − max R(θ)` over `θ ∈ [0, tiltAngle]` MUST be at least 0.10 mm
- **AND** the wall behind the track `t − 1.2` MUST be at least 0.8 mm and the slide travel `S = depth − 4 − a₁` MUST be non-negative
- **AND** the arc top `zP + 10·sin(tiltAngle)` with `zP = t + 2c + 4.5` MUST be at most `Hi + t − 2c`
- **AND** `t − (2.0 − c)` MUST be at least 0.10 mm and `(t + c) − (2.0 − c)` at least 0.25 mm
- **AND** the lowest gable-relief height minus the highest pin-track height MUST be at least 2.0 mm

#### Scenario: Full parameter range stays valid

- **WHEN** the validator is run over `clearance ∈ {0.15 … 0.6}`, `wallThickness ∈ {2.0, 2.4, 3.0}`, `tiltAngle ∈ {30 … 45}`, both top surfaces, and `rows ∈ {2, 3}`
- **THEN** every combination MUST be accepted
- **AND** the minimum ceiling margin MUST be at least 0.10 mm (measured 0.30 mm, `max R(θ) = 0`) and the minimum gable-to-track separation at least 2.0 mm (measured 2.08 mm)

#### Scenario: A failing inequality is attributed

- **WHEN** a test supplies derived inputs for which the ceiling margin is below 0.10 mm
- **THEN** validation MUST fail with an error attributed to a contributing field

### Requirement: Part and pose model

`part` MUST be a model parameter so one revision builds exactly one model. `assembly` MUST be a preview-only compound of the three solids in the installed frame; `backplate`, `housing`, and `bin` MUST each be one valid solid in its own print orientation with minimum Z at 0. `assemblyPose` MUST affect only `assembly`.

#### Scenario: Assembly contains three solids

- **WHEN** `part=assembly` is generated in any pose
- **THEN** the result MUST contain exactly three solids
- **AND** its bounds MUST be those of the posed geometry in the installed frame

#### Scenario: Pose definitions

- **WHEN** the assembly is posed
- **THEN** `closed` MUST be slide `s = 0` and tilt `θ = 0`
- **AND** `slid` MUST be `s = S = depth − 4 − a₁ = depth − 18` and `θ = 0`
- **AND** `tilted` MUST be `s = S` and `θ = tiltAngle`, rotating about the pivot-pin axis with the bin's open top turning toward the user

#### Scenario: Pose does not leak into single parts

- **WHEN** `part=housing` is generated with `assemblyPose=closed` and with `assemblyPose=tilted`
- **THEN** both results MUST have identical geometry, bounds, and file names

### Requirement: Installed frame and derived dimensions

The installed plate-local frame MUST follow the repository convention: X horizontal and centred, Z up from the plate bottom, plate material in `y ∈ [0, 3.2]` with the wall face at `y = 3.2` and the user side at `y < 0`. Housing and bin dimensions MUST derive from `cols`, `rows`, `depth`, `wallThickness`, `clearance`, and `topSurface` as given in the scenarios.

#### Scenario: Derived dimensions

- **WHEN** `W = 28·cols`, `H = 28·rows`, `D = depth`, `t = wallThickness`, `c = clearance`, and the face gap `g = c`
- **THEN** the housing outer depth MUST be `t + c + D` and its interior `Wi = W − 2t`, `Hi = H − t − tt`
- **AND** the bin outer size MUST be `Wb = Wi − 2c`, `Hb = Hi − 4c`, depth `D`, with 1.2 mm walls and floor
- **AND** the bin bottom MUST sit `2c` above the floor top and its rear face `c` in front of the interior back face

#### Scenario: Default closed bounds

- **WHEN** the default assembly is built
- **THEN** its bounds MUST be `x ∈ [−28, 28]`, `z ∈ [0, 56]`, `y ∈ [−63.0, 3.2]` within 0.12 mm

#### Scenario: Bin front is flush when closed

- **WHEN** the closed assembly is measured
- **THEN** the bin front face MUST be coplanar with the housing front face within 0.01 mm

### Requirement: Backplate OpenConnect slots in four directions

The backplate MUST be a `W × 3.2 × H` plate with one locked OpenConnect slot per 28 mm cell, placed with the shared wall-body helpers. `openConnectDirection` MUST rotate every slot by the same angle about the plate normal through its own origin, without changing any slot origin or any Y coordinate.

#### Scenario: Rotation mapping

- **WHEN** `openConnectDirection` is `down`, `left`, `up`, or `right`
- **THEN** the slot MUST be rotated by 0°, 90°, 180°, or 270° with `(x, z) → (x cos θ + z sin θ, −x sin θ + z cos θ)`
- **AND** `down` MUST place every slot exactly as the shelf and organizer do

#### Scenario: Skin preserved for every direction

- **WHEN** a backplate is built for each of the four directions
- **THEN** a probe box `y ∈ [0.05, 0.45]`, 0.24 mm square about every slot origin, MUST be fully solid
- **AND** the residual volume of every placed cutter in the finished plate MUST be at most 0.01 mm³
- **AND** the slot cavity MUST occupy `y ∈ [0.5, 3.2]`

#### Scenario: Footprints stay inside the cell

- **WHEN** the slot footprint for any direction is computed from the 21.6 × 22.2 mm source footprint
- **THEN** it MUST lie within ±13.2 mm of the cell centre on both axes
- **AND** the margin to the cell boundary MUST be at least 0.8 mm and neighbouring footprints at least 1.6 mm apart

### Requirement: Backplate print orientation follows the slot direction

The backplate MUST be exported in the installed frame rotated about the plate normal by `−θ(openConnectDirection)`, so the slot is always printed in its authored attitude, translated to minimum Z 0, standing on one plate edge.

#### Scenario: Print frame per direction

- **WHEN** the backplate is generated for each direction
- **THEN** print +Z MUST be installed `+z` for `down`, `−z` for `up`, `+x` for `left`, and `−x` for `right`
- **AND** the face on Z = 0 MUST be the bottom, top, left, or right plate edge respectively
- **AND** the Z extent MUST equal `H` for `down` and `up` and `W` for `left` and `right`, with minimum Z within 0.02 mm of 0

#### Scenario: Rail entry end lies on the bed

- **WHEN** the backplate is generated for each direction
- **THEN** the rail's flush entry end MUST be the `+x` end for `down`, `up`, and `right`, and the `−x` end for `left`
- **AND** for `left` and `right` that end MUST lie on the bed so no rail end face is a free overhang

#### Scenario: Same slot attitude for every direction

- **WHEN** the slot cavity faces are expressed in the print frame
- **THEN** the set of cavity faces with `n_z < −0.7072` MUST be the same for all four directions

### Requirement: Backplate dovetail rails

The backplate MUST carry raised dovetail rails running along installed X on its housing-facing side (`y < 0`), never recessed into the plate, with a flank angle of 50° from the plate normal. One rail MUST be used for `rows = 2` and two for `rows = 3`.

#### Scenario: Rail section and positions

- **WHEN** a backplate is built
- **THEN** each rail MUST have neck width 6.0 mm at `y = 0`, height 2.0 mm, and tip width `6 + 2·2·tan 50° = 10.77` mm within 0.05 mm
- **AND** `rows = 2` MUST give one rail centred at `z = 28` and `rows = 3` two rails centred at `z = 28` and `z = 56`

#### Scenario: Rail extent

- **WHEN** the default backplate is built
- **THEN** the rail MUST span `x ∈ [−25.6, 28]`, ending at a vertical stop face `t` in from the plate edge and running flush to the other edge

#### Scenario: Flank normals

- **WHEN** the rail flank normals are evaluated
- **THEN** the lower flank MUST be `(n_y, n_z) = (+sin 50°, −cos 50°)` and the upper `(+sin 50°, +cos 50°)` in the installed frame
- **AND** a 45° flank (`n_z = −0.7071`) MUST NOT be used

#### Scenario: Rail never intrudes into the skin

- **WHEN** any backplate is built
- **THEN** no rail material MUST exist at `y ≥ 0` and the bounds MUST not extend below `y = −2.0`

### Requirement: Housing through-slot groove and gable relief

The housing MUST carry through-slot dovetail grooves in its back wall at the rails' `z` centres, cut from the outer face, breaking through into the cavity, with a blind end at the stop-side wall's inner face and a gable relief where the entry-side wall stands over the groove.

#### Scenario: Groove geometry

- **WHEN** the housing print frame has the back face on Z = 0
- **THEN** the opening MUST be `o = 6 + 2g·tan 50° + 2c / cos 50°` and the width at depth `Zp` MUST be `o + 2·Zp·tan 50°`
- **AND** the default opening MUST be 7.65 mm and the width at the interior face 13.37 mm within 0.05 mm
- **AND** the groove flanks MUST have outward normal `n_z = +sin 50° = +0.766`

#### Scenario: Gable relief

- **WHEN** the entry-side wall stands over the groove
- **THEN** the relief MUST be a triangular prism above `Zp = t` with roof faces 50° from horizontal (`n_z = −cos 50° = −0.643`) meeting at a ridge with no flat
- **AND** its rise MUST be `(o + 2t·tan 50°) / 2 · tan 50°`, 7.97 mm at the defaults
- **AND** the stop-side wall MUST contain no relief

#### Scenario: Rail tip clearance

- **WHEN** the housing is seated
- **THEN** the rail tip MUST lie `t − (2.0 − g)` below the interior face (0.7 mm at the defaults)
- **AND** the normal clearance between each rail flank and groove flank MUST be at least `c − 0.05`

#### Scenario: Left direction mirrors the housing

- **WHEN** `openConnectDirection=left`
- **THEN** the groove, gable relief, blind end, and detent dimples MUST be the mirror image across `x = 0` of the `down` housing

### Requirement: Seating, slide stop, and lateral retention

The housing MUST seat by sliding along X until the rail's stop end touches the groove's blind end, with its outer faces flush with the plate edges. The dovetail MUST block motion along the plate normal and Z. Sliding back out MUST be resisted by two snap detents, each a cone bump on the plate engaging a cone dimple in the housing back wall.

#### Scenario: Seated assembly

- **WHEN** the closed assembly is intersected pairwise
- **THEN** every pair MUST have overlap volume below 0.001 mm³
- **AND** the housing outer side faces MUST be coplanar with the plate edges within 0.01 mm

#### Scenario: Detent geometry

- **WHEN** the detents are built
- **THEN** each bump MUST have base radius 1.1 mm, height `c + 0.15`, half-angle 50° from its axis, and lower-generator `n_z = −cos 50° = −0.643` in every print frame
- **AND** each dimple MUST be a pointed cone of half-angle 40° from its axis with mouth radius `1.1 − c·tan 50° + 0.15` and roof `n_z = −0.643`
- **AND** the two detents MUST sit at `x = ±(W/2 − 8)` toward the entry side and `z = 14` and `z = H − 14`

#### Scenario: Dimple contains the bump

- **WHEN** the dimple and bump cones are compared at the seated position
- **THEN** the dimple radius minus the bump radius MUST be at least 0.15 mm at every depth from 0 to the bump height
- **AND** the holding force MUST be documented as unverified until the first print

### Requirement: Housing top surface

`topSurface` MUST select the housing top wall: a solid slab of thickness `t` for `flat`, or a native 4.0 mm OpenGrid Lite board for `opengrid-lite`. The Lite board MUST be generated by the existing OpenGrid kernel and fused with the walls into one solid. The housing top wall MUST NOT carry a finger notch.

#### Scenario: Lite board layout

- **WHEN** `topSurface=opengrid-lite`
- **THEN** the board MUST be built with `buildOpenGridBRep` using `variant: 'Lite'`, 28 mm pitch, no chamfers, no connector holes, and no screws
- **AND** it MUST cover `cols × n` cells with `n = floor((t + c + D) / 28)`, back-aligned so its first cell edge coincides with the housing back face
- **AND** the remaining front strip MUST be a solid 4.0 mm slab

#### Scenario: Cell counts at the depth range

- **WHEN** `cols = 2`, `t = 2.4`, `c = 0.3`, and `depth` is 40, 60, 80, 100
- **THEN** the board MUST have 1, 2, 2, 3 cell rows (2, 4, 4, 6 cells) and front strips of 14.7, 6.7, 26.7, 18.7 mm

#### Scenario: Interior height per top surface

- **WHEN** `rows = 2`, `t = 2.4`, `c = 0.3`
- **THEN** `Hi = 51.2` and `Hb = 50.0` for `flat`, and `Hi = 49.6` and `Hb = 48.4` for `opengrid-lite`

#### Scenario: Native cells keep their size

- **WHEN** the Lite housing is generated
- **THEN** every cell opening MUST be present at its native size
- **AND** any perimeter ledge below an edge cell MUST be no wider than `t − 1.5` mm (0.9 mm at the default)

### Requirement: Housing guide tracks and relief

Each housing side wall MUST carry a V-section guide track on its inner face containing a pivot pocket, a stop arc, a lift-over tooth, and a closed detent, and the floor MUST carry a front relief.

#### Scenario: Track geometry

- **WHEN** the housing is built
- **THEN** the track MUST have a 1.0 mm flat bottom, 1.2 mm depth, and 50° flank half-angle from the depth axis, at height `zP = t + 2c + 4.5`
- **AND** the straight track MUST run from a rear end centred on the stop pin's closed axis at `u = c + 4` to the open front face
- **AND** the pivot pocket MUST be at depth `u = D + c − 4` from the interior back face and the stop arc of radius 10 mm centred on it MUST rise from the point 10 mm behind the pocket, sweeping 0° to `tiltAngle` up and toward the front, and end in a cap at the stop pin's position at `tiltAngle`
- **AND** the wall behind the track MUST be at least 0.8 mm (1.2 mm at the default)

#### Scenario: Tooth and detent

- **WHEN** the housing is built
- **THEN** the lift-over tooth MUST be 0.45 mm high with 40° ramps on the lower flank, its rear foot 1.7 mm in front of the pivot pocket, between the pocket and the front exit
- **AND** the closed detent MUST be 0.2 mm high with 40° ramps on the lower flank, its rear foot 1.7 mm in front of the stop pin's closed axis
- **AND** the stop pin MUST NOT reach the tooth while the pivot pin travels to the pocket

#### Scenario: Floor relief clears the tilted bin

- **WHEN** the bin is tilted to `tiltAngle`
- **THEN** its bottom face MUST cross the floor plane no further forward than the floor relief end at `u = D + c − 4 − 2`

### Requirement: Bin pins and recessed finger scoop

The bin MUST be an open-top box with four cone-frustum guide pins on its outer side faces and one recessed half-round finger scoop cut from the free top edge of its own front wall. The housing MUST have no matching relief.

#### Scenario: Pins

- **WHEN** the default bin is built
- **THEN** four pins MUST exist at 14 mm (pivot, the front pin) and 4 mm (stop, the rear pin) from the rear face and 4.5 mm above the bottom, one pair per side face
- **AND** each pin MUST have base diameter 3.4 mm, height 1.2 mm from the bin face (centred, its tip stops `c` short of the track bottom), half-angle 50° from its axis, underside `n_z = −0.643`, and an inboard thickening to 2.0 mm

#### Scenario: Rear-top relief ramp

- **WHEN** the bin is built
- **THEN** its top edge MUST drop 2.5 mm at the rear face and rise linearly to the full height `Hb` 14 mm from the rear face
- **AND** every ramp face MUST face up in the print frame (`n_z > 0`)

#### Scenario: Scoop is on the bin only

- **WHEN** the housing and bin are generated
- **THEN** the bin front wall MUST contain the scoop notch open at its top edge
- **AND** the housing top wall MUST contain no notch

### Requirement: Overhang rule

A non-bed face MUST be treated as needing support if and only if its outward normal has `n_z < −0.7072` in the part's print frame; faces coplanar with Z = 0 are exempt. Every exported part MUST satisfy the rule except the named, bounded exceptions in the next requirement. Housing print: back-wall outer face on Z = 0 with +Z outward. Bin print: bottom on Z = 0.

#### Scenario: Flat-top housing has no exceptions

- **WHEN** the housing with `topSurface=flat` is scanned in its print frame
- **THEN** no face other than those on Z = 0 MUST have `n_z < −0.7072`

#### Scenario: Bin is overhang-free

- **WHEN** the bin is scanned in its print frame
- **THEN** no face other than the bottom MUST have `n_z < −0.7072`

#### Scenario: Backplate rail flanks per direction

- **WHEN** the rail face normals are expressed in each print frame
- **THEN** the minimum rail-face `n_z` MUST be −0.643 for `down` and `up`
- **AND** for `left` and `right` the flanks MUST be vertical (`n_z = 0`) and the downward end face MUST lie on the bed

#### Scenario: Gate rejects an unsupported face

- **WHEN** a test injects a face with `n_z = −0.9` outside the named exceptions
- **THEN** the scan MUST fail and record the offending face

### Requirement: Named bounded overhang exceptions

The quality gate MUST allow exactly two named exceptions and report their faces separately. `slot-asset` applies to the backplate only and `lite-cell` to the housing with `topSurface=opengrid-lite` only. The Lite cells MUST be documented as horizontal holes with bridged roofs, and the component MUST NOT claim zero-bridge printing for them.

#### Scenario: Slot-asset exception

- **WHEN** the backplate is scanned
- **THEN** every face with `n_z < −0.7072` besides the bed face MUST lie inside a placed slot's bounds
- **AND** each MUST be a planar roof of at most 9.0 × 0.8 mm or a cylindrical sliver of at most 0.3 × 0.8 mm (measured per slot: roofs 7.4 × 0.8 and 9.0 × 0.7 mm, sliver 0.2 × 0.7 mm at `n_z = −0.798`)

#### Scenario: Lite-cell exception

- **WHEN** the Lite housing is scanned
- **THEN** every face with `n_z < −0.7072` MUST lie inside the Lite board slab and have no bounding-box edge longer than 19 mm along X or 2.0 mm across the slab
- **AND** any such face outside the slab MUST fail the gate
- **AND** the measured faces (13.8 × 1.6, 18.1 × 1.0, 15.2 × 1.0 mm with `n_z` of −1 and −0.819) MUST be documented as bridges up to about 18 mm

### Requirement: Slide and tilt without collision

The bin MUST slide forward on its pins by up to `S = depth − 4 − a₁` and then rotate nose-down about the pivot-pin axis, stopped by the stop pins, which sit behind the pivot pins and rise along the stop arc to its end at `tiltAngle`. All three poses MUST be collision free for the full depth range.

#### Scenario: Zero overlap in all poses

- **WHEN** each pose is generated for `depth ∈ {40, 60, 80, 100}`, both top surfaces, and `clearance ∈ {0.15, 0.3, 0.6}`
- **THEN** every pair of the three solids MUST intersect with volume below 0.001 mm³
- **AND** the same MUST hold for `s ∈ {0, S/2, S}` at `θ = 0` and `θ ∈ {0, tiltAngle/2, tiltAngle}` at `s = S`

#### Scenario: Ceiling clearance is depth independent

- **WHEN** the rear-top corner rise `R(θ)` is evaluated for `depth ∈ {40, 60, 80, 100}`
- **THEN** the maximum rise MUST be identical for all depths
- **AND** at the defaults it MUST be 0 mm for both top surfaces, leaving the full 0.6 mm gap

#### Scenario: Stop pin engages the arc end

- **WHEN** the bin is tilted to `tiltAngle`
- **THEN** the stop pin axis MUST be at `(u, z_h) = (D + c − 4 − 10 cos θm, zP + 10 sin θm)`, the centre of the stop arc's end cap, inside the housing side wall

#### Scenario: Floor stays clear

- **WHEN** the bin is closed or slid
- **THEN** its bottom MUST stay at least `2c` above the floor top

### Requirement: Swing keep-out is disclosed

The workspace MUST disclose the tilted swing envelope from the drop and reach formulas and MUST NOT alter playground occupancy, which stays on the closed footprint.

#### Scenario: Readout matches the formulas

- **WHEN** `drop = (D − a₁)·sin θm + 4.5·cos θm − zP` and `reach = (D − a₁)·cos θm + hb·sin θm − 4` are evaluated with `a₁ = 14` for `tiltAngle=40`, `topSurface=opengrid-lite`, `depth ∈ {40, 60, 80, 100}`
- **THEN** the drop MUST read 12.7, 25.5, 38.4, 51.2 mm and the reach 44.1, 59.5, 74.8, 90.1 mm to one decimal
- **AND** for `flat` at `depth=60` the reach MUST read 60.5 mm

#### Scenario: Occupancy is unchanged

- **WHEN** a tilt bin instance is placed in the playground
- **THEN** its occupied wall footprint MUST remain the closed `W × H` cell range

### Requirement: Export gating and file names

The catalog MUST block every download for `part=assembly` through `exportBlockedHintKey` and MUST enable STEP and STL for each single part from its committed B-Rep. 3MF MUST NOT be offered. File names MUST begin with `opengrid-openconnect-tilt-bin-<part>-` and differ whenever the geometry differs.

#### Scenario: Assembly exports are disabled

- **WHEN** `part=assembly`
- **THEN** STEP, STL, and 3MF actions MUST be disabled with a localized pick-a-part hint

#### Scenario: Names follow geometry

- **WHEN** names are generated
- **THEN** backplate names MUST carry `cols`, `rows`, `wallThickness`, `clearance` (the detent bump height is `c + 0.15`), and `openConnectDirection`
- **AND** housing names MUST carry `cols`, `rows`, `depth`, `wallThickness`, `clearance`, `tiltAngle`, `topSurface`, and the entry side (`left` only for `openConnectDirection=left`, otherwise `right`)
- **AND** bin names MUST carry `cols`, `rows`, `depth`, `wallThickness`, `clearance`, and `topSurface`

#### Scenario: Irrelevant parameters do not rename

- **WHEN** two snapshots differ only in `assemblyPose`, or only in `tiltAngle` for the bin
- **THEN** their file names for that part MUST be identical
- **AND** when they differ in `clearance` the backplate, housing, and bin names MUST differ

### Requirement: Quality gate on every generated part

The Worker MUST run a quality gate before committing any single part and fail the generation with a diagnosable error otherwise.

#### Scenario: Common checks

- **WHEN** a backplate, housing, or bin is generated
- **THEN** the gate MUST verify one valid solid, shape and mesh bounds within 0.12 mm of the contract, and minimum Z within 0.02 mm of 0
- **AND** the Z = 0 face area MUST equal the expected bed area within 1 %

#### Scenario: Expected bed areas

- **WHEN** the bed area is computed
- **THEN** the backplate MUST be `3.2·B + railCount·16.77·[1 for left or right, else 0]` with `B = W` for `down` and `up` and `B = H` for `left` and `right`
- **AND** the housing MUST be `W·H − railCount·o·(W − t) − 2·π·(1.1 − c·tan 50° + 0.15)²`
- **AND** the bin MUST be `Wb·D`

#### Scenario: Part-specific checks

- **WHEN** parts are checked
- **THEN** the backplate MUST pass the skin and slot residual probes per direction and have no rail at `y ≥ 0`
- **AND** the housing MUST match the groove opening and relief rise formulas, the wall behind the tracks, and the Lite cell count
- **AND** the assembly MUST pass the pairwise overlap limit

#### Scenario: Gate passes the default parts

- **WHEN** the default backplate, housing, and bin are generated
- **THEN** the gate MUST pass and report the exception faces separately

### Requirement: Progressive preview for every part and pose

`simplifiedPreview` MUST be synchronous, CAD-free, and in the same coordinate frame as the exact model, for all four parts and all three poses.

#### Scenario: Part previews

- **WHEN** the preview is evaluated
- **THEN** `backplate` MUST show the plate with rail prisms and omit slot recesses
- **AND** `housing` MUST show the five-sided shell, the cavity opening, the groove stripe, and a solid slab or per-cell Lite openings
- **AND** `bin` MUST show the open box with the scoop notch

#### Scenario: Pose previews

- **WHEN** `part=assembly`
- **THEN** the three parts MUST be shown in the posed attitude with `slid` translating and `tilted` rotating the bin polygon by pure math
- **AND** the preview extent MUST be within 1 mm of `boundsForParameters`

### Requirement: Wall display and attribution

The component MUST declare a wall display plan for every part and MUST present attribution for OpenGrid and OpenConnect.

#### Scenario: Wall anchoring

- **WHEN** a part is shown in wall orientation
- **THEN** `assembly` and `backplate` MUST anchor on the slot origins so every slot registers with a wall board cell
- **AND** `housing` and `bin` MUST anchor on body bounds
- **AND** the backplate plan MUST compose the quarter-turn about the plate normal belonging to `openConnectDirection`

#### Scenario: Attribution is shown

- **WHEN** the component workspace is displayed
- **THEN** credits for David D's OpenGrid and mitufy's OpenConnect MUST be visible and identify CC BY 4.0 with links to the upstream pages

### Requirement: Localized panel

The panel MUST present every specified control and the keep-out readout with English and Traditional Chinese messages.

#### Scenario: Controls and readout

- **WHEN** the panel is shown
- **THEN** it MUST offer part, assembly pose, `cols`, `rows`, `depth`, `wallThickness`, `clearance`, `tiltAngle`, `topSurface`, and `openConnectDirection`
- **AND** it MUST show the keep-out readout and a first-print caution

#### Scenario: Localized strings

- **WHEN** the locale is `en` or `zh-Hant`
- **THEN** every control label, option label, hint, and readout MUST be translated

#### Scenario: Pose selector only affects the assembly

- **WHEN** `part` is not `assembly`
- **THEN** the pose selector MUST be disabled or hidden and MUST NOT change the preview
