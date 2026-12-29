## Why

Users arriving from the MakerWorld "General Holder" (#2985890) want an
item-sized, wall-mounted pocket. The existing `opengrid-openconnect-organizer`
covers about 70% of it, but the missing pieces (grid-multiple outer width, and
later a front opening and bottom taper) each contradict an organizer MUST
(exact key set, "no 28 mm grid rounding", prismatic-cavity quality gate).
The owner chose **Option A**: a dedicated Wall-only component, leaving the
organizer contract untouched. This change is **Phase 1 (MVP)**. It depends on
**Phase 0**, a no-behaviour-change refactor PR that extracts the shared
OpenConnect wall-body helpers from the organizer; this change assumes Phase 0
has landed.

## What Changes

- Add the new OpenGrid component `opengrid-openconnect-holder` (modelId, build
  key, route slug, catalog directory and CAD-kernel directory all use this
  name; this follows the OpenGrid naming convention and is a new ID). Display
  names: en `OpenGrid OpenConnect General Holder`, zh-Hant
  `OpenGrid OpenConnect 通用收納架`. Wall system only.
- MVP shapes: `rectangle`, `circle`, `ellipse`. Columns × rows counts,
  compartment width/depth/height, wall thickness, bottom thickness (0 allowed),
  explicit front corner radius, forward tilt 0–45° whole degrees on a vertical
  locked-slot backplate, and the OpenConnect alignment controls.
- Width mode `minimum` | `tile-multiple`. Tile-multiple rounds the outer width
  up to a multiple of 28 mm and centres the compartment group; width only.
- Default preset: one rectangular compartment 40 (width) × 25 (depth) × 40
  (height) mm, tilt 0°, width mode `minimum`.
- Exact-key parameter validation, a new persistence key (no migration), stable
  export filenames, a holder-specific quality gate, a 0.5 mm slot-to-compartment
  skin, single-solid output, an explicit print-orientation statement with no
  "support-free" claim, and a progressive (CAD-free) preview.
- Fix existing spec drift (**delta, no code**): `opengrid-system-entry-context`
  (`Context-specific model-selection entries`, lines 215-224) still says every
  other OpenGrid model appears only in Desk and the Wall subgroup contains no
  other components, contradicting the shelf, tissue-box, organizer, wall-cover
  and label specs. The delta states the real Wall membership including the
  holder.
- Update `home-model-selection` (`OpenGrid Snap 選擇入口順序` and `OpenGrid
  system entry subgroups`) so the Wall container zone order and the nine-entry
  Wall panel include the holder (placed after the organizer).

## Capabilities

### New Capabilities

- `opengrid-openconnect-holder`: the Wall-only General Holder component.

### Modified Capabilities

- `opengrid-system-entry-context`: correct the Wall/Desk chooser membership
  requirement.
- `home-model-selection`: add the holder to the Wall container zone and Wall panel.

## Impact

Touch points (from research §5; none are implemented by this change set):

- Contract: `src/cad-contract/units/opengrid-openconnect-holder.ts`,
  `units/index.ts`, `units/model.ts` (ModelId union and its switches).
- Kernel: `src/cad-kernel/components/opengrid-openconnect-holder/{builder,definition,quality}.ts`,
  reusing the Phase 0 shared wall-body helpers; branch in
  `src/workers/cad-worker-generation.ts`; error rules in
  `src/workers/error-rules/opengrid-openconnect-holder.ts`.
- Catalog and context: `src/features/cad/model-catalog/components/opengrid-openconnect-holder.ts`,
  `model-catalog/index.ts`, `src/features/cad/system-entry-context/index.ts`.
- Preview: a provider beside `connectOrganizerPreview`.
- Panel: `src/components/cad/component-panels/opengrid-openconnect-holder/`,
  `component-panels/index.svelte`, raw parser, `model-parameter-keys.ts`,
  `raw-from-parameters.ts`.
- i18n/docs/assets: `src/i18n/messages/{en,zh-Hant}/*`, attribution, docs page,
  `public/model-previews/opengrid-openconnect-holder-wall*.webp` (+dark).
- Tests: unit set mirroring the organizer, worker integration, geometry
  baseline row, e2e spec and `model-card-previews`.

Existing component IDs are intentionally preserved; the organizer is unchanged.

## Non-Goals (later phases or excluded)

- Polygon shapes (triangle, square, pentagon, hexagon).
- Label slot and two-colour top rim / 3MF (`threeMfFileName: null`); possible Phase 4.
- Front opening (Phase 2, single centred cutout, front row only).
- Bottom taper (Phase 3, `cavity` and `body` modes, the `body` mode gated by a geometry and
  performance spike).
- Playground (`cad-playground`) wall-choice and wall-display integration: the
  "exactly these four" wall choices are left unchanged here; adding the holder
  is a follow-up unless the owner asks otherwise.
- Any change to the organizer, shelf, or tissue-box behaviour; deployment config.
