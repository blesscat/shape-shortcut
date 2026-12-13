# Proposal

## Why

The owner now has a table-game storage box (`game-box`) that already covers the
card-box use case, including the seven card-size presets that used to live only
in `card-box` (`整個下架 card-box`). Keeping both components in the catalog
makes two near-identical card boxes compete for the same chooser slot.

The owner decided how far the retirement goes: **full removal**. The card-box
product surface, code, tests and capability spec all go away, and the shell
that `game-box` builds on moves verbatim into its own module so the geometry
contract outlives the component that first carried it.

## What Changes

- **BREAKING** Remove `card-box` from the model catalog. `card-box` leaves the
  model chooser, loses its `/[locale]/cad/card-box` route, and is no longer a
  registered CAD component.
- **BREAKING** Retire the `card-box` capability spec. Every `card-box`
  requirement is removed; the shared shell geometry that `game-box` inherits is
  re-homed in a new `card-storage-shell` capability so no normative geometry
  contract is lost.
- Promote the shared card-storage box shell (box, lid, divider, and the
  constants and parameter semantics they read) out of the `card-box`
  component into a first-class shared module that `game-box` uses. The move is
  verbatim, so `game-box` geometry, export names, and behavior are unchanged.
  The `cardBox*` identifier names are kept in this change; the rename is a
  separate change that may not touch the geometry.
- Delete the `card-box`-only surface: its catalog definition, Svelte panel,
  Worker error rules, raw-parameter parser, cover-SVG import feature (Beta) and
  its dedicated localStorage record, the divider-text feature, the two-color
  3MF path, the progressive-preview and scene-proxy silhouettes, the
  `en`/`zh-Hant` translation strings, and the preview images.
- Old links to `/[locale]/cad/card-box` answer 404. No redirect page is added:
  the dynamic route only generates a path per catalog model, so the retired
  path is never emitted.
- Keep a recorded characterization of the shell geometry (box, lid and divider
  plate volumes, bounding boxes and solid counts over a set of card sizes and
  storage depths, including the default `game-box`). It replaces the
  cross-component comparison against the retired `card-box` component and is
  the proof that the shell move was verbatim.
- Handle the state a browser still carries for `card-box` without crashing: the
  persisted parameter entry is ignored on read and dropped on the next write, a
  shared playground scene names `card-box` as an unknown model, and the old
  cover-SVG key is left unread and never migrated.
- Move the seven card-size presets to `game-box`. This is already implemented
  by the separate `add-game-box-card-presets` change; this change consumes that
  result and MUST be applied after it merges.
- Preserve every other component's `modelId`, route, parameters, geometry, and
  export file names.

## Capabilities

### New Capabilities

- `card-storage-shell`: the shared card-storage box shell — box, lid and
  divider geometry, the card-size parameter semantics, the divider-slot
  grid, the print orientation rules and the reference-geometry
  characterization — that `game-box` builds on. This capability is created by
  moving the shared parts of the retired `card-box` contract into it.

### Modified Capabilities

- `card-box`: every requirement is removed and the capability is retired
  (`retire_capabilities: true`). Users move to `game-box`, which carries the
  same seven card-size presets.
- `game-box`: the requirements that referenced `card-box` by name now reference
  the shared `card-storage-shell` capability, and the cross-component
  comparison scenarios are rewritten against the shared shell instead of a
  retired component.
- `component-parameter-presets`: the component that declares the seven
  card-size presets is `game-box`; `card-box` no longer declares any.

Naming: `card-storage-shell` is a shared geometry capability, not a CAD
component, so it takes no `opengrid-` prefix and registers no `modelId` or
route. The existing component IDs are preserved; the only ID this change
retires is `card-box`, and that retirement is explicitly scoped here.

## Impact

- Affected code: the CAD contract, the CAD kernel component directories, the
  model catalog, the component panel registry, the CAD workspace runtime and
  validation, the CAD Worker, the translation catalogs, the static preview
  assets, and the unit, worker, and end-to-end test suites.
- Affected specs: `card-box` (retired), `game-box`, `component-parameter-presets`,
  and the new `card-storage-shell`.
- `game-box` keeps its current geometry, parameters, export file names, and
  route. The seven card-size presets arrive from the separate
  `add-game-box-card-presets` change; this change is rebased on it.
- The persisted `card-box` parameter entry is ignored on read and dropped on
  the next parameter write; the retired SVG import record is left unread in
  browser storage.
- No new runtime dependency, backend service, or storage migration is
  required.
