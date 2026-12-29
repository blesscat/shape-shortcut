## 1. Contract

- [ ] 1.1 Add `frontOpeningEnabled`, `frontOpeningWidth` and `frontOpeningBottomMargin` to the holder types, configuration, defaults and exact key list
- [ ] 1.2 Inject the three defaults only when all three keys are absent (Phase 1 snapshots), and report partial sets as missing fields
- [ ] 1.3 Validate the ranges always and, when enabled, the side-margin and bottom-margin fit, each on its own field without clamping
- [ ] 1.4 Add the front-opening cut region and opened-compartment helpers, and append `-fow<w>-fob<m>` to the filename only when enabled

## 2. Kernel

- [ ] 2.1 Cut the single centred front-row notch in the flat frame after the compartments and before the tilt, only when enabled
- [ ] 2.2 Teach the holder quality gate the opened front-row rectangle side counts and the four `front-opening-` probes, leaving rear-row and disabled checks unchanged

## 3. Catalog, panel and workspace

- [ ] 3.1 Add the width and bottom-margin fields to the catalog parameter schema
- [ ] 3.2 Add the front-opening toggle and show its controls only while enabled
- [ ] 3.3 Parse and serialize the new keys in the raw parser and `rawFromParameters`, falling back to the defaults for absent keys

## 4. i18n and docs

- [ ] 4.1 Add en and zh-Hant labels, help and validation messages; mention the opening in the docs card copy

## 5. Tests

- [ ] 5.1 Unit: contract (keys, legacy load, fit rules, filename), catalog schema, workspace parse/serialize, panel helpers
- [ ] 5.2 Worker: cut region present, one solid, margin and side-margin rules, front row only for several rows, at 0°, 20° and 45° tilt, and disabled equals Phase 1
- [ ] 5.3 Geometry baseline: add one front-opening variant row; existing rows unchanged
- [ ] 5.4 E2E: the toggle shows and hides the controls, generation and the export filename with the opening

## 6. Verification

- [ ] 6.1 Confirm the default baseline row, default filename and organizer tests are unchanged
