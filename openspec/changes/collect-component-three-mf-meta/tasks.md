# Tasks

## 1. Per-component 3MF package metadata

- [x] 1.1 Add the shared 3MF metadata contract to `src/cad-contract/three-mf.ts`: move `ThreeMfPackageMeta` there and re-export it from `src/cad-kernel/export/three-mf.ts`, add `ComponentThreeMfMeta` and `ThreeMfMetaModelId`, and add the retired `opengrid-label-tag` metadata next to `threeMfExpectationForLabelTag`. Verify with `pnpm check` that the public export paths still resolve and that no model id changed.
- [x] 1.2 Add `src/cad-kernel/components/<component>/three-mf.ts` for `card-box`, `game-box`, `opengrid-divider`, `opengrid-label-card`, `opengrid-openconnect-organizer`, `opengrid-organizer-box`, `opengrid-stackable-box` and `opengrid-stackable-cylinder`, with the literal values of the table in `design.md`. Verify that each module's plate name, material names, colours and accent part match that table.
- [x] 1.3 Add the pure collector `src/cad-kernel/export/three-mf-collect.ts` that turns the collected modules into the metadata list, and fails loudly for a malformed module and for a duplicated model id. Verify with a unit test that both failures name the offending module or model id.

## 2. The shared writer resolves the collected metadata

- [x] 2.1 Replace the per-model branches in `threeMfMetaFor` with the collected lookup, keep `THREE_MF_WALL_COVER_META` as the fallback, and keep `threeMfExpectationFor` unchanged. Verify that `src/cad-kernel/export` still exports exactly `exportThreeMfBytes`, `isThreeMfPackage`, `threeMfExpectationFor`, `threeMfMetaFor`, `THREE_MF_WALL_COVER_META`, `ThreeMfPackageMeta` and `ThreeMfShapePart`.
- [x] 2.2 Add the literal metadata baseline test: every model id that owns a two-colour 3MF resolves to its historical metadata, the retired label tag keeps its metadata, and a model id without metadata still resolves to the Wall Cover fallback with its historical source file name. Verify that the test fails when one component's metadata is changed and when the fallback is changed.
- [x] 2.3 Run `tests/unit/three-mf-colors.test.ts` and the Worker 3MF tests that call `threeMfMetaFor` (`tests/worker/card-box-parts.integration.test.ts`, `tests/worker/game-box-art.integration.test.ts`, `tests/worker/opengrid-label-card.integration.test.ts`) and verify that every two-colour 3MF package is unchanged.

## 3. A type-only shared CAD module

- [x] 3.1 Exclude `src/cad-kernel/model/types.ts` from the shared CAD prefixes in `scripts/affected-tests.mjs` by exact path, keeping `src/cad-kernel/model/index.ts` and `src/cad-kernel/model/collect.ts` shared. Verify that a change to `types.ts` plans `related` and that a change to the other two plans `all-cad`.
- [x] 3.2 Add the guard test that asserts `src/cad-kernel/model/types.ts` exports no runtime value, by importing the module and inspecting its runtime export surface. Verify that the test fails when a runtime export is added to the file.
- [x] 3.3 Add the selection tests to `tests/unit/affected-test-selection.test.ts`: a change set like PR #216's — the game-box component files, the game-box 3MF metadata in its new place and `model/types.ts` — plans `related`, while `model/index.ts`, `model/collect.ts` and the shared 3MF writer plan `all-cad`. Verify that the test fails when `types.ts` is put back into the shared list.
- [x] 3.4 Record the plan for PR #216's real file list (`git diff --name-status f3976c9 0b9746a`) before and after the change, both as the file list stands and as it would stand after the move, in `report.md`.

## 4. Verification and handoff

- [x] 4.1 Run `pnpm check`, `pnpm exec prettier --check` on every file changed since `origin/main`, `pnpm exec openspec validate collect-component-three-mf-meta --strict` and `pnpm exec openspec validate --specs`, and quote the real final output of each command in `report.md`.
- [x] 4.2 Run `pnpm vitest run --project fast`, the CAD test files that exercise the 3MF export, `tests/worker/cad-geometry-baseline.test.ts` and `pnpm build`, and quote the real final output of each command in `report.md`.
- [x] 4.3 Write `report.md` in the handoff folder with the Traditional Chinese summary, the English details, the command outputs and the measured selection plans, then send the lead the phase-1 message with the full commit SHA.
