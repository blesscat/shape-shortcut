## Why

The General Holder MVP (Phase 1, `opengrid-openconnect-holder`) gives every
compartment a closed front wall. Items that are pulled out from the front, read
from the front, or grabbed with a finger (cards, cables, tools) need an opening
in that wall. The owner decided (decisions.md item 2) to add **one centred
cutout in the front wall, front row only when there are several rows**. This
change is **Phase 2** of the holder line. It extends the holder only; the
organizer and every other component are untouched. No new component or ID is
added, so the OpenGrid naming convention is unaffected and the existing
`opengrid-openconnect-holder` ID is intentionally preserved.

## What Changes

- Add three holder parameters: `frontOpeningEnabled` (default `false`),
  `frontOpeningWidth` (default 20 mm) and `frontOpeningBottomMargin`
  (default 10 mm).
- When enabled, the builder cuts one notch, centred on the body width, from the
  compartment rim down the front wall. It stops `frontOpeningBottomMargin`
  above the compartment floor and reaches a quarter of the compartment depth
  into the front row. Rear rows stay closed.
- Validation rejects, with a field error and without clamping, a width that
  would leave less than `max(frontCornerRadius + 0.05 mm, wallThickness)` of
  front wall at each side, and a bottom margin that would leave an opening
  lower than 1 mm.
- Phase 1 snapshots, which have none of the three keys, load as
  `frontOpeningEnabled=false` with the default width and margin (the
  organizer's `labelSlot*` precedent).
- The STEP/STL filename gains a `fow<width>-fob<margin>` suffix only when the
  opening is enabled. With it disabled, the filename, geometry and baseline are
  exactly Phase 1's.
- The holder quality gate learns the opening: the expected side faces of opened
  front-row rectangle compartments, and probes for the cut, the bottom margin,
  the side margins and the closed rear rows. Rear rows and the disabled case
  keep the Phase 1 checks unchanged.
- The panel adds a front-opening toggle; its width and margin controls are
  hidden while it is off. en and zh-Hant strings are added.
- The progressive preview omits the opening.

## Capabilities

### New Capabilities

### Modified Capabilities

- `opengrid-openconnect-holder`: adds the optional front opening and its
  parameters, validation, filename token, quality gate checks, panel controls
  and legacy snapshot normalization.

## Impact

- Contract: `src/cad-contract/units/opengrid-openconnect-holder.ts`.
- Kernel: holder `builder.ts` and `quality.ts`.
- Catalog: `src/features/cad/model-catalog/components/opengrid-openconnect-holder.ts`.
- Panel and workspace: the holder panel, `holder-parameters.ts`, the raw parser
  and `raw-from-parameters.ts`.
- i18n (en, zh-Hant): parameters, cad-panels, cad-workspace, docs.
- Tests: unit, worker integration, a new geometry baseline variant row, e2e.
- Out of scope: bottom taper (Phase 3), organizer files, the Phase 0 shared
  modules, the label slot, 3MF and Playground.
