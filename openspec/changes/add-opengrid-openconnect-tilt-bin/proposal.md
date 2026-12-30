## Why

Wall organizers today are one rigid body per OpenConnect interface. A bin that slides out and tilts toward the user gives access to the whole contents without removing the bin, and a dovetailed housing with an OpenGrid Lite top lets Desk-system items (Grid Box, Round Box, Lite Snap, Locating Post) ride on top. The owner wants this as a printable, support-free MVP, mountable in four lock directions so an upward pull on a top-mounted item cannot unseat it. `research.md` proved the kinematics; this change locks the owner decisions and the three engineering verifications into a testable contract before any code.

## What Changes

- Add a new Wall-only OpenGrid component `opengrid-openconnect-tilt-bin` with parts `assembly | backplate | housing | bin` and assembly poses `closed | slid | tilted`. The assembly is preview-only; each single part exports in its own print orientation at Z = 0.
- **Backplate**: `cols × rows` locked OpenConnect slots in one of four directions (`openConnectDirection: down | left | right | up`, default `down`), plus horizontal raised 50° dovetail rails (1 rail for `rows = 2`, 2 for `rows = 3`) and two snap-detent bumps. The print frame rotates with the direction so the slot is always printed in its authored attitude; the 0.5 mm skin is preserved.
- **Housing**: through-slot dovetail groove in the 2.4 mm back wall with a 50° gable relief on the entry-side wall, blind stop on the other side, V-section guide tracks with pivot pocket, stop arc, lift-over tooth (0.45 mm), closed detent (0.2 mm), floor relief, and a `topSurface` of `flat` or a native `opengrid-lite` board back-aligned on whole 28 mm cells. No finger notch.
- **Bin**: open box with four 50° cone-frustum pins (a front pivot pair and a rear stop pair), an up-facing rear-top relief ramp, and a recessed finger scoop on its own front-wall top edge.
- Parameters: `cols` 2–4, `rows` 2–3, `depth` 40–100, `wallThickness` 2.0–3.0, `clearance` 0.15–0.6, `tiltAngle` 30–45, `topSurface`, `openConnectDirection`, `part`, `assemblyPose`.
- A bounded overhang rule (`n_z < −0.7072`) with two named exceptions, a quality gate, a swing keep-out disclosure, progressive previews for every part and pose, wall display, en and zh-Hant messages, and a physical first-print checklist.
- The change ships as two implementation PRs after this proposal: PR A (contract, builders, quality gate, worker overlap tests) and PR B (catalog, preview, panel, wall display, i18n, E2E).

## Capabilities

### New Capabilities

- `opengrid-openconnect-tilt-bin`: the component contract, geometry, parts and poses, print orientation, overhang rule, kinematics, quality gate, exports, preview, wall display, and panel.

### Modified Capabilities

- `cad-playground`: one additional requirement — a wall display plan may carry a quarter-turn about the wall normal, so the rotated backplate registers its slots with wall cells. No existing requirement text changes.

No other capability needs a delta: the catalog, progressive preview, export gating, and workspace behaviours the component uses are already generic in `cad-component-catalog`, `cad-progressive-preview`, and `cad-workspace`, and `game-box` already sets the multi-part and preview-only-assembly precedent.

## Impact

- New files only under `src/cad-contract/units/opengrid-openconnect-tilt-bin.ts`, `src/cad-kernel/components/opengrid-openconnect-tilt-bin/`, `src/features/cad/model-catalog/components/opengrid-openconnect-tilt-bin.ts`, `src/components/cad/component-panels/opengrid-openconnect-tilt-bin/`, tests, docs, and i18n entries; registration touchpoints in the model registry, validation key lists, system entry context, and workspace state.
- Small additive edits to shared code: an optional `rotationDegrees` on `openConnectWallBodyCutLockedSlots` (default 0, existing callers unchanged) and an optional rotation field on `WallDisplayPlan` (existing plans unchanged).
- Naming convention (`openspec/config.yaml`): the new ID, build key, route slug, catalog directory, and kernel directory all use `opengrid-openconnect-tilt-bin`; the display name begins with `OpenGrid `. Existing IDs are intentionally preserved.
- No deployment files, existing specs' behaviour, exports, or persisted data change. Reuses the Phase 0 wall-body helpers, the existing locked-slot asset, and the existing OpenGrid Lite generator.
- Verification uses the existing CAD worker tests; a physical 2 × 2 × 60 mm print (owner task) confirms tooth, detent, clearance, and the unverified print items listed in `design.md` (DFM surprises S1–S10).
