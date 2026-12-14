# Design

## Context

The owner retired `card-box` on 2026-12-13 ("開始下架 card-box"). The
prerequisite changes are merged: the card-size presets (#214), the dice
holder and slot rack (#215), the cover and labelled divider cards (#216), the
mini-card adapter (#217) and the per-component 3MF metadata split (#218). What
is left in the catalog is a card box and a game box that build the same shell.

`game-box` reads more of `card-box` than the original proposal expected. The
cover and divider change (#216) moved the cover builder, the labelled divider
builder, the SVG outline types, `cardBoxToken` and the `coverSvg` build-context
field into `game-box`, and the dice holder and mini-card adapter (#215, #217)
added the slot rack, the tenons and the mini-card adapter on top of the same
shell. The inventory below is rebuilt from
`git grep -n -i -E "card-?box|CARD_BOX" origin/main`, not from the original
proposal.

## Options the owner chose between

The proposal offered three ways to take the component down. The owner chose
the third one in full.

| Option | What it does | Effect for the user | Risk | Size |
| --- | --- | --- | --- | --- |
| A. Hide | The catalog entry and the navigation go, the code, tests and spec stay. | The chooser no longer lists card-box; a direct URL still opens it. | Low. Two copies of the shell stay maintained. | Small. |
| B. Remove with a redirect | The component, contract, error rules, UI, translations, assets, tests and spec go; `/[locale]/cad/card-box` redirects to `game-box`. | Old links keep working. | Medium: a redirect route must be generated next to the dynamic `[modelId]` route, and the redirect is a permanent promise about a component that is gone. | Large. |
| C. Remove completely, no redirect (chosen) | Everything of option B goes, and the old path answers 404. | Old links are dead; the chooser no longer lists card-box. | The shell that `game-box` uses must be re-homed first, or `game-box` breaks. | Large, and it is the only option that leaves one copy of the shell. |

The owner also decided:

- The shared shell moves **verbatim** into its own module, `card-storage-shell`,
  and `game-box` geometry is provably unchanged.
- The cover and the labelled divider stay with `game-box`; nothing
  `game-box` uses may be deleted.
- The old SVG storage key is **not** migrated.
- The game-box spec keeps a reference so the verbatim move is provable — a
  fixture of the shell geometry — and drops the comparison against the deleted
  `card-box` component.

## Decision 1: the shell becomes its own module

`game-box` builds its box, its lid and its divider plates from the card-box
kernel code, so that code cannot simply be deleted with the component. It moves
into `src/cad-kernel/components/card-storage-shell/` and
`src/cad-contract/units/card-storage-shell.ts`.

What moves, and what stays behind:

| Moved to the shell | Stays with the retired card-box (then deleted) |
| --- | --- |
| `card-box/box.ts`: `CARD_BOX_CHANNEL_SLOT_DEPTH`, `cardBoxInnerFrontY`, `buildCardBoxBoxFromGeometry` | `cardBoxDividerSlotCentres` (the card-box-only slot grid), `buildCardBoxBox` (the parameter adapter) |
| `card-box/lid.ts`: `buildCardBoxLidFromGeometry`, `lidStageBuild` | `buildCardBoxLid` (the parameter adapter) |
| `card-box/divider.ts`: `CardBoxArtPartBuild`, `buildCardBoxDividerFromGeometry`, `buildCardBoxDivider` | — |
| `card-box/text.ts`: `makeCardBoxTextShape`, `measureCardBoxText` | — |
| `card-box/geometry.ts`: `CardBoxGeometry`, `cardBoxGeometryOf` | — |
| `card-box/builder.ts`: `flipLidForPrint` | the assembly builder, the multipart build type and the art placement helpers |
| `card-box.ts`: the shell constants (`CARD_BOX_CONFIGURATION` and the card-size helpers), the card-shaped parameter view (`CardBoxParameters`) and the SVG outline types | the parameter validator, the part catalogue, the bounds and the export file names |

The card-box component kept its own files until the registration commit, so
every commit in the branch is a working slice.

### Identifiers keep their `cardBox*` names in this change

The shell module is called `card-storage-shell`, but its constants and builders
keep the `cardBox*` and `CARD_BOX_*` names they had inside the card-box
component. The reason is that the move must be **verbatim**: renaming the
identifiers in the same change would make the diff unreadable and would mix a
mechanical move with a rename, which is exactly what the geometry proof must
rule out. The `card-storage-shell` capability states this explicitly, so the
next change knows it is expected.

A rename to `cardStorageShell*` is a **separate** change, and it must not
change any output: the shell characterization fixture and the unchanged
`game-box` entry of the geometry baseline are the guard rails for it.

### The proof that the move changed nothing

The shell characterization fixture is the proof. It records, for four
configurations, the box, lid and divider plate volumes, bounding boxes and
solid counts as `game-box` builds them:

| Case | Card size | Storage depth | Slot rack |
| --- | --- | --- | --- |
| `default` | 70 × 120 (the default game-box) | 63 (derived) | 20 slots |
| `smallest` | 40 × 60 | 21 | 6 slots |
| `largest` | 100 × 150 | 150 | 49 slots |
| `mixed` | 70 × 120 | 87 | 28 slots (cards + dice + mini-card + cards) |

Every case is a game-box design, so every case carries the game-box rack: the
divider slot centres come from the game-box layout, not from the retired
component. The values were captured **before** the move, from the code as it
stood in the card-box component: the same game-box designs, built by the
game-box of that time, which imported the shell from the card-box folder. The
test rebuilds the same parts after the move and compares them with the
recorded numbers, so a passing fixture is the proof that the move was
value-preserving.

The `default` case is the shell box, lid and divider at the game-box's default
parameters. Its box and lid together are the 108989.878666 mm³ shell aggregate
the game-box spec documents on `origin/main`. It is **not** the whole game box:
the full assembly, the seated cover plate included, is the separate and
unchanged `game-box` entry of `tests/worker/cad-geometry-baseline.test.ts`
(114090.238551 mm³, 7 solids), which this change does not touch.

The cross-component comparisons against the retired component (the game-box lid
and divider tests that built a card box to compare against) are rewritten
against the shared shell instead: they now compare `game-box` with the shell,
which is the comparison that still means something. The shell's own focused
probes live in `tests/worker/card-storage-shell.integration.test.ts`: the front
cover channel and the side walls beside it, the divider slots and the floor
under them, the lid rail, the snap bumps and the lid groove that fits them.

## Decision 2: old links answer 404, no redirect

The owner accepted the 404. Nothing has to be generated for the retired path:
`src/pages/[locale]/cad/[modelId].astro` builds its static paths from the
model catalog, so a model that is no longer in the catalog produces no path and
the old URL is simply not emitted. `src/pages/cad/[modelId].astro` (the legacy
language-less path) behaves the same way, and `public/_redirects` keeps
sending `/cad/*` to the localized prefix.

This avoids the redirect's cost: a permanent promise about a component that no
longer exists, a static route that has to win over `[modelId].astro`, and a
page that would exist only to be deleted later.

## Decision 3: the state a browser still carries

The retirement leaves three kinds of stale state behind. None of them may
crash the app.

1. **The persisted component parameters.** The parameter store hydrates and
   serializes only the models that are in the catalog
   (`validatedEntries` and `serializeEntries` iterate over `modelDefinitions`).
   A persisted `card-box` entry is therefore ignored on read and disappears
   from storage on the next write. No migration code is needed, and no other
   component's saved values are affected.
2. **A shared playground scene.** The scene file parser looks the model id up
   in the catalog and rejects an unknown one with the localized
   `diagnostic.sceneUnknownModel` diagnostic naming the model. A scene that
   names `card-box` is rejected as a whole, with a message instead of a crash.
3. **The old cover-SVG key.** `shape-shortcut:card-box-cover-svg:v1` is left
   where it is. `game-box` reads its own key
   (`shape-shortcut:game-box-cover-svg:v1`) and never the retired one; the
   record is not migrated, and it stays readable in the browser's storage.

## Decision 4: the inventory that was removed

Everything below is rebuilt from the inventory at `origin/main` (`a57a9e3`),
89 files changed in total.

**The card-box product surface (removed):**

- `src/features/cad/model-catalog/components/card-box.ts` and its entry in
  `src/features/cad/model-catalog/index.ts`
- `src/components/cad/component-panels/card-box/CardBoxComponentPanel.svelte`
  and its branch in `src/components/cad/component-panels/index.svelte`
- `src/workers/error-rules/card-box.ts` and the `CARD_BOX_*` branches of
  `src/workers/cad-worker-runtime.ts`
- `src/components/cad/workspace/validation/model-raw-parsers/card-box.ts` and
  its dispatch in `model-raw-parsers/index.ts`
- the card-box branch of
  `src/components/cad/workspace/validation/model-parameter-keys.ts`
- `src/features/cad/card-box-svg/` (`fingerprint.ts`, `parse-svg.ts`,
  `store.ts`) and the card-box branch of
  `src/components/cad/workspace/runtime/model-generation.ts`
- `src/components/cad/workspace/runtime/events.ts`: the card-box field error
- `cardBoxPreview` in `src/features/cad/progressive-preview/components.ts` and
  `cardBoxProxy` in `src/cad-kernel/scene/proxy.ts`
- `CARD_BOX_GEOMETRY_INVALID` in `src/cad-contract/errors/index.ts` and
  `src/cad-contract/messages/index.ts`
- the `en` and `zh-Hant` strings in `cad-panels.ts`, `cad-workspace.ts`,
  `models.ts` and `parameters.ts`
- `public/model-previews/card-box.webp` and `public/model-previews/card-box-dark.webp`

**The card-box registration (removed):**

- `src/cad-kernel/components/card-box/` (`builder.ts`, `cover.ts`,
  `definition.ts`, `layout.ts`, `svg-outline.ts`, `three-mf.ts`)
- `src/cad-contract/units/card-box.ts` (the validator, the bounds and the
  export file names)
- `'card-box'` in the `ModelId` union and the card-box branches of
  `src/cad-contract/units/model.ts`
- the card-box dispatch in `src/workers/cad-worker-generation.ts` and
  `src/workers/cad-worker-export.ts`
- the card-box default parameters in `src/features/cad/state/index.ts`

**The tests (removed or updated):**

- deleted: `tests/unit/card-box-contract.test.ts`,
  `tests/unit/card-box-layout.test.ts`, `tests/unit/card-box-preview.test.ts`,
  `tests/unit/card-box-svg-parse.test.ts`, `tests/unit/card-box-svg-store.test.ts`,
  `tests/worker/card-box-art.integration.test.ts`,
  `tests/worker/card-box-divider.integration.test.ts`,
  `tests/worker/card-box-geometry.integration.test.ts`,
  `tests/worker/card-box-parts.integration.test.ts`,
  `tests/worker/card-box.integration.test.ts`, `tests/e2e/card-box.spec.ts`
- deleted: the reference BREP fixtures `tests/fixtures/card-box/box-floor-fixed.brep`
  and `tests/fixtures/card-box/lid.brep`; the comparison against the retired
  component they served is replaced by the recorded characterization
- updated: `tests/unit/cad-registry-baseline.fixture.ts` (only the card-box
  entries), `tests/unit/error-mapping.test.ts` (only the card-box cases),
  `tests/unit/model-catalog.test.ts`, `tests/unit/model-preset-parameters.test.ts`,
  `tests/unit/hsw-cell-kernel.test.ts`, `tests/unit/three-mf-component-meta.test.ts`,
  `tests/worker/cad-geometry-baseline.fixture.ts` (only the card-box entry),
  `tests/worker/scene-proxy.integration.test.ts`,
  `tests/e2e/cad-progressive-preview.spec.ts`,
  `tests/e2e/model-card-previews.spec.ts`
- added: `tests/worker/card-storage-shell.fixture.ts`,
  `tests/worker/card-storage-shell.test.ts` (the shell characterization),
  `tests/worker/card-storage-shell.integration.test.ts` (the shell probes) and
  `tests/unit/retired-card-box-state.test.ts` (the saved state)
- `scripts/affected-tests.mjs` and `scripts/test-groups.mjs` are **not**
  changed: both classify by glob, and neither has a card-box specific entry.

## Risks

- **The shell move touches game-box.** Mitigated by the characterization
  fixture, by the unchanged game-box geometry baseline entry, and by the
  game-box unit, worker and end-to-end tests.
- **A retired identifier survives in the shell.** Deliberate (decision 1) and
  stated in the `card-storage-shell` capability.
- **The saved state of a retired component.** Handled explicitly (decision 3)
  and covered by a test.

## OpenSpec notes

Two constraints of OpenSpec 2.2.0 shape the delta specs:

- A `MODIFIED` requirement replaces the whole block, so the game-box delta
  repeats the **full** requirement text and **every** scenario of the
  requirement at `origin/main`. The scenario titles are therefore unchanged in
  the delta, even where they still read `card-box`; they are renamed directly
  on the main spec during the sync step.
- `pnpm exec openspec validate retire-card-box --strict` reports three
  ">500 characters" warnings for the game-box requirements "盒子尺寸推算",
  "盒體、滑蓋與分隔板幾何" and "封面 SVG 匯入（Beta）". They are inherited:
  `openspec validate --specs --strict` reports the same three warnings for the
  same three requirements at `origin/main`, and shortening the repeated text
  would drop normative content from the main spec. The change itself has no
  validation error.
