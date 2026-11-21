# Proposal

## Why

The owner now has a table-game storage box (`game-box`) that already covers the
card-box use case, including the seven card-size presets that used to live only
in `card-box` (`整個下架 card-box`). Keeping both components in the catalog
makes two near-identical card boxes compete for the same chooser slot, and
leaves a second copy of the shared box/lid/divider geometry maintained by two
components at once.

The owner has not yet said how far "下架" must go: hiding the catalog entry and
deleting the component outright are materially different amounts of work and
have different consequences for old links and for `game-box`. `design.md`
compares those options; this change implements the recommended one.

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
- Delete the `card-box`-only surface: its catalog definition, Svelte panel,
  Worker error rules, raw-parameter parser, cover art and cover layout, the
  SVG import feature (Beta) and its dedicated localStorage record, the
  divider-text feature, the two-color 3MF path, the progressive-preview and
  scene-proxy silhouettes, the `en`/`zh-Hant` translation strings, and the
  preview images.
- Keep a permanent redirect from `/[locale]/cad/card-box` to
  `/[locale]/cad/game-box` so saved and shared links land on the surviving
  component instead of a 404.
- Move the seven card-size presets to `game-box`. This is already implemented
  by the separate `add-game-box-card-presets` change; this change consumes that
  result and MUST be applied after it merges.
- Preserve every other component's `modelId`, route, parameters, geometry, and
  export file names.

## Capabilities

### New Capabilities

- `card-storage-shell`: the shared card-storage box shell — box, lid and
  divider geometry, the card-size parameter semantics, and the divider-slot
  grid — that `game-box` builds on. This capability is created by moving the
  shared parts of the retired `card-box` contract into it.

### Modified Capabilities

- `card-box`: every requirement is removed and the capability is retired
  (`retire_capabilities: true`). Users are migrated to `game-box`, which
  carries the same seven card-size presets.
- `game-box`: the requirements that referenced `card-box` by name now reference
  the shared `card-storage-shell` capability, and the cross-component
  comparison scenarios are rewritten against the shared shell instead of a
  retired component.
- `component-parameter-presets`: the component that declares the seven
  card-size presets changes from `card-box` to `game-box`.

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
- The persisted `card-box` parameter entry becomes inert and is dropped on the
  next parameter write; the retired SVG import record is left unread in
  browser storage.
- No new runtime dependency, backend service, or storage migration is
  required.
