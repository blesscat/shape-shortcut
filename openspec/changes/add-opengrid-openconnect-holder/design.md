## Context

`opengrid-openconnect-organizer` builds a flat prismatic body with cutters,
tilts it, fuses a 3.2 mm rear plate and a transition wedge, cuts locked slots,
then undoes the tilt for printing. Research
(`.orca/handoffs/openconnect-general-holder/research.md`) and the owner decisions
(`decisions.md`) fix the product shape. This design records how Phase 1 builds
the holder. Items marked **Owner to confirm** are choices not in `decisions.md`.

## Decisions

### Option A: dedicated component

A new `opengrid-openconnect-holder` keeps the organizer's exact-key contract,
"no grid rounding" rule, filenames, persistence and prismatic quality gate
untouched. Taper and front opening (later phases) would break those, and a new
persistence key needs no migration. Cost: ~39 touch points and two similar Wall
cards; copy must distinguish "item-sized pocket" (holder) from "multi-cup tray"
(organizer).

### Dependency on Phase 0

Phase 0 extracts, with no behaviour change, the neutral shared helpers: contract
layout/bounds/slot-origin/alignment helpers (`openconnect-wall-body.ts`) and
kernel transition, locked-slot cutting (batches of 16), install placement, print
orientation, single-solid assertion. Phase 1 **imports** them and MUST NOT copy
them. If Phase 0 has not landed, Phase 1 is blocked. Organizer tests and the
baseline fixture must be unchanged by Phase 0.

### Coordinate frames

- Flat local frame (build): X across the wall (width), Y from wall toward user
  (depth), Z along the compartment axis (height, floor to opening).
- Installed frame: wall in X/Z, −Y toward the user, +Z up; axis
  `[0, -sin a, cos a]`.
- Print frame: body underside on Z=0, openings up.
- Axis naming (**Owner to confirm**): width = local X, depth = local Y,
  height = axial. The default 40 × 25 × 40 reads width × depth × height.
  Note this renames the organizer's `holeHeight` (local Y) to `compartmentDepth`
  and `holeDepth` (axial) to `compartmentHeight`.

### Width-mode maths

`spanX = cols*envX + (cols-1)*wall`; `required = spanX + 2*wall`.
`minimum`: `outer = max(28, required)`. `tile-multiple`:
`outer = max(1, ceil(required/28))*28`. Spare width splits equally to both X edges
and the group stays centred. Depth and heights are never rounded. Receptacle
columns = `floor(outer/28)`, so tile-multiple yields exactly `outer/28`
columns. Floating-point: compare with a small epsilon before `ceil`, so an exact
56 mm requirement stays 56 (covered by a scenario).

### Tilt, backplate, transition

Build the body flat, rotate by +tilt about X, fuse the vertical 3.2 mm plate and the
wedge transition, cut locked slots, then rotate back for printing, mirroring the
organizer pipeline via the shared helpers. The plate stays vertical for every tilt.

### Print orientation and max-tilt rationale

Underside on Z=0; in that frame the plate leans back from vertical by `tiltAngle`
(inferred from the transform order, to be asserted by a worker test). The 45° cap is
the stated rationale. The slot openings face downward in the print frame. The
spec makes **no support-free claim**: it neither tests overhangs nor promises
printability without supports. A worker check asserts underside at Z=0.

### Quality gate

A new `opengrid-openconnect-holder/quality.ts`, separate from the organizer's
694-line gate, so later taper/opening phases can change topology rules without
touching the organizer. Checks: single solid, compartment count, per-shape
side-face count, floor count (0 when bottomless), receptacle count, residual
volumes, min 0.5 mm skin, outer width multiple of 28 in tile-multiple mode,
underside at Z=0. Wired in `cad-worker-generation.ts` beside the existing
branches.

### Progressive preview

A synchronous polygon-extrusion provider (per `docs/cad-progressive-preview.md`)
with per-compartment extrusions, floor present unless bottomless, outer width per
the width-mode rule, tilt, and vertical plate; it omits corner rounding and
receptacle detail. No loft or boolean.

### Parameter contract

Keys, ranges and defaults are in the spec. Unselected-shape fields persist but
do not affect geometry or filename.

## Owner to confirm

1. Parameter key names (`compartment*`, `columnCount`, `rowCount`, `wallThickness`,
   `frontCornerRadius`, `widthMode`) and the axis naming above.
2. A separate `compartmentDiameter` for circles (alternative: reuse width).
3. Ranges: counts 1–20, extents 1–300 (height 1–500), `wallThickness` 0.5–100,
   `bottomThickness` 0–100, `frontCornerRadius` 0–25 plus the rejection bound
   `min(wall*(2+√2), bodyDepth−0.05)`.
4. Defaults not in decisions.md: `compartmentDiameter` 30, `wallThickness` 1.2,
   `bottomThickness` 1.2, `frontCornerRadius` 2.5, alignment center/top.
5. A single `wallThickness` is used for both outer wall and spacing between
   compartments (the organizer has two parameters).
6. Front corner radius is a validated user parameter (organizer: fixed 2.5 and
   silently limited); invalid radii are rejected instead of clamped.
7. No separate compartment corner radius for rectangles (sharp pockets) in MVP.
8. Export filename pattern (stem in the spec) and that it includes alignment tokens.
9. Holder placed after the organizer in the Wall container zone; the nine-entry
   Wall panel wording; Playground integration deferred.
10. Preview image/asset naming `opengrid-openconnect-holder-wall*.webp`.
11. The `home-model-selection` delta and the broader Wall membership list in the
    entry-context delta (it also lists wall-cover and the label models, which the
    current code already places in Wall).

## Risks

- Phase 0 dependency and merge ordering.
- Front-corner limit is conservative for circles/ellipses.
- Receptacle-to-compartment skin for tall tilted bodies near the plate; the
  gate and validation must agree (validation-time derivation is a task).
- Up to 400 compartments (20×20) take 25 boolean batches; record a worst-case
  baseline.
- Tile-multiple epsilon at exact multiples.
- The print-orientation lean is inferred, not measured; the worker test confirms it.

## Migration

None. New model ID, new persistence key.
