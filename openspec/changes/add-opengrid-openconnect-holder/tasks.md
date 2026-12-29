## 1. Prerequisite

- [ ] 1.1 Confirm the Phase 0 shared wall-body helper extraction has landed and organizer tests and baseline are unchanged

## 2. Contract

- [ ] 2.1 Add `src/cad-contract/units/opengrid-openconnect-holder.ts` with types, configuration constants, defaults, exact-key validator, layout derivation (`spanX`, `bodyDepth`, `outerWidth`, receptacle counts), and STEP/STL filename builders; export from `units/index.ts`
- [ ] 2.2 Register `opengrid-openconnect-holder` in the `ModelId` union and every switch in `units/model.ts`
- [ ] 2.3 Derive the unsafe compartment-to-interface and 500 mm extent checks at validation time and report field-specific issues

## 3. Kernel

- [ ] 3.1 Add `src/cad-kernel/components/opengrid-openconnect-holder/builder.ts` using the shared helpers: flat body with front corner radius, rectangle/circle/ellipse cutters in batches, bottomless overlap, tilt, plate, transition, locked slots, print orientation, single-solid assertion
- [ ] 3.2 Add `definition.ts` with `threeMfFileName: null` and register it
- [ ] 3.3 Add `src/workers/error-rules/opengrid-openconnect-holder.ts`

## 4. Quality

- [ ] 4.1 Add holder `quality.ts` (single solid, counts, side/floor faces, receptacle count, residual volumes, 0.5 mm skin, width multiple, underside at Z=0)
- [ ] 4.2 Wire the gate into `src/workers/cad-worker-generation.ts` beside the organizer branches

## 5. Catalog and system context

- [ ] 5.1 Add the catalog component (`partCategory: 'container'`, `supportedSystemContexts: ['wall']`, `wallDisplay` plan) and register it in `model-catalog/index.ts`
- [ ] 5.2 Add the model ID to the three lists in `src/features/cad/system-entry-context/index.ts`
- [ ] 5.3 Place the holder after the organizer in the Wall container zone and Wall panel of `/models`

## 6. Progressive preview

- [ ] 6.1 Add the CAD-free provider and register it; behavioral tests for shape, counts, width mode, bottomless, tilt

## 7. Panel

- [ ] 7.1 Add the holder panel with shape-dependent controls, width mode, tilt, shared collapsed OpenConnect section, raw parser, `model-parameter-keys.ts`, `raw-from-parameters.ts`, and `component-panels/index.svelte` registration

## 8. i18n, docs, previews

- [ ] 8.1 Add en and zh-Hant strings in models, parameters, cad-panels, docs, with print-orientation copy that makes no support-free claim
- [ ] 8.2 Add attribution, docs page entry, and `public/model-previews/opengrid-openconnect-holder-wall*.webp` (+dark)
- [ ] 8.3 Verify naming/catalog: modelId, build key, route slug, catalog and kernel directories all equal `opengrid-openconnect-holder`, and the display names begin with `OpenGrid `

## 9. Tests

- [ ] 9.1 Unit: contract, catalog, kernel, ownership, workspace, workspace-events, state, model-generation, cad-worker-generation, cad-worker-export, system-entry-context
- [ ] 9.2 Worker integration `tests/worker/opengrid-openconnect-holder.integration.test.ts`: each shape, counts, bottomless, tilt (axis offsets, plate lean), minimum and tile-multiple widths including exact 56 mm, receptacle counts, skin, underside at Z=0
- [ ] 9.3 E2E `tests/e2e/opengrid-openconnect-holder.spec.ts` plus updated `model-card-previews.spec.ts`
- [ ] 9.4 Confirm organizer, shelf, and tissue-box tests pass unchanged

## 10. Baseline

- [ ] 10.1 Add a default-holder row (and a worst-case count row) to `tests/worker/cad-geometry-baseline.fixture.ts`
