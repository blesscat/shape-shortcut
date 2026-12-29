## Context

Phase 1 builds the holder flat: a box body with its two front vertical edges
rounded by `frontCornerRadius`, minus the compartment cutters (batches of 16).
The flat build frame has X across the wall, Y from the user (`-bodyDepth`, the
front face) to the wall (`0`, the rear face), and Z from the underside (`0`) to
the opening plane (`bodyThickness`). The shared wall-body pipeline then tilts
it, fuses the rear plate and transition, cuts the locked slots, and orients it
for print. In print, the body is back in the flat frame (underside on Z=0).

Owner decisions (binding): one centred cutout in the front wall; front row only;
margins validated against `frontCornerRadius` and rejected, not clamped; single
solid and 0.5 mm skin kept; controls hidden when disabled; Phase 1 behaviour
unchanged when disabled.

## Decisions

### 1. Parameter keys, ranges and defaults

| Key | Type | Range | Default |
| --- | --- | --- | --- |
| `frontOpeningEnabled` | boolean | `true`/`false` | `false` |
| `frontOpeningWidth` | mm | 1–300, step 0.5 in the panel | 20 |
| `frontOpeningBottomMargin` | mm | 1–500, step 0.5 in the panel | 10 |

Rationale: width plus a bottom margin fully define a rim-open notch. A separate
`frontOpeningHeight` would be redundant with the margin, so it is not added.
A margin (wall left above the floor) stays valid when the compartment height
changes, where a fixed height would not. The 1 mm minimum margin keeps a lip
and keeps the cutter's bottom face off the floor plane (no coplanar faces).
Defaults (20 mm wide, 10 mm margin) are valid on the default 42.4 mm body.

The ranges are checked even when the opening is disabled, like the organizer's
`labelGridUnits`; the fit rules below run only when it is enabled, so a hidden
control never reports a layout error.

### 2. Side-margin rule

`(outerWidth - frontOpeningWidth) / 2` MUST be at least
`max(frontCornerRadius + 0.05 mm, wallThickness)`.

- `frontCornerRadius + 0.05` keeps the cutter 0.05 mm (the existing
  `frontCornerStraightLength`) clear of the front fillets, so it never touches
  them.
- `wallThickness` keeps at least one wall of front material at each side, so
  a sharp-cornered (`r=0`) body is never cut to a sliver. In minimum mode this
  allows an opening as wide as the compartment group; in tile-multiple mode it
  can also cut into the extra side wall.

A width that breaks the rule is reported on `frontOpeningWidth`
(`validation.holderFrontOpeningTooWide`). A margin above
`compartmentHeight - 1` is reported on `frontOpeningBottomMargin`
(`validation.holderFrontOpeningTooLow`).

### 3. Geometry: a rim-open notch, front row only, flat frame

The cutter is one box, cut in the flat build frame after the compartments and
**before** the tilt rotation (research §4):

- X: `[-frontOpeningWidth/2, +frontOpeningWidth/2]` (centred on the body).
- Y: from 0.02 mm in front of the front face to
  `-bodyDepth + wallThickness + envelopeY / 4`: through the front wall and a
  quarter of the compartment depth into the front row.
- Z: from `bottomThickness + frontOpeningBottomMargin` to 0.02 mm above the
  opening plane.

The quarter-depth end was chosen over the row centre line or the full row
depth because every alternative puts a cutter face on a special position for
some shape: the centre line runs through a circle's seam and is tangent to its
side extremes, and the full depth is tangent to a circle's rear and coplanar
with a rectangle's rear face. A quarter depth crosses every shape
transversally and is far from the rear rows and the rear wall for any row
count.

The research reference (a single box subtracted from the front wall in the
flat frame) is exactly this model; no simpler model fits the binding
decisions.

### 4. Dividers inside the cut region

When the cut spans several front-row columns, it also notches the dividers
between those front-row compartments, only inside the cut region (down to the
cut bottom and a quarter depth back). This is intended: it is one cut, and the
rest of each divider keeps the compartments apart. Dividers between rows and
all rear-row walls are not touched.

### 5. Contract and persistence

The holder contract stays exact-key. Following the organizer's `labelSlot*`
injection, the validator adds `frontOpeningEnabled=false` and the default width
and margin **only when all three keys are absent**, so a Phase 1 snapshot loads
unchanged. If only some are present, the missing ones are reported as missing
fields. The raw parser and `rawFromParameters` fall back to the same defaults
for absent keys.

### 6. Filename

With the opening enabled, `-fow<frontOpeningWidth>-fob<frontOpeningBottomMargin>`
is appended to the Phase 1 stem. When disabled, no token is added, so the
default filename is unchanged. Width and margin are ignored in the filename
while disabled because they do not change the geometry.

### 7. Quality gate

The gate's Phase 1 checks stay as they are for rear rows and for the disabled
case. When the opening is enabled:

- A front-row **rectangle** compartment whose whole X extent is inside the cut
  loses its full-height front face, so it expects 3 full-height side faces;
  every other compartment still expects 4. A circle or ellipse keeps its one
  curved side face (the band below the cut keeps it connected). Floor checks
  are unchanged; the cut stays at least 1 mm above the floor.
- Four probes in the print frame (which equals the flat frame for the body):
  `front-opening-cut` (the front wall at the centre is empty above the cut
  bottom), `front-opening-bottom-margin` (it is solid below),
  `front-opening-side-margin` (the front wall just outside each cut edge is
  solid, so the cut is no wider than asked), and
  `front-opening-rear-rows-closed` (the wall behind the front row is solid at
  the centre, so the cut never reaches a rear row or the rear wall).

### 8. Progressive preview

The CAD-free preview omits the opening. `docs/cad-progressive-preview.md`
allows omitting fine detail, and the preview's job (count, size, tilt, plate)
does not depend on it. The exact result shows the opening.

### 9. Panel

A checkbox ("Front opening") sits after the tilt control. When checked, the
width and bottom-margin controls and a help line appear; when unchecked they
are removed from the page, not just disabled.

## Risks / Trade-offs

- A cut edge can land exactly on a rectangle side face or a curved extreme at
  special widths (for example `r=0` and the width equal to the group span).
  These coplanar or tangent cases are measure-zero; OCC handles the coplanar
  case, and the gate fails any candidate that does not form one valid solid.
- With an even column count, a very narrow opening can land on a divider and
  open no compartment. It is accepted: the geometry is valid, and the width is
  the user's choice.
- The progress total gains one step when the opening is enabled.
