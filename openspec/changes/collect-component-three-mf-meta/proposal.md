# Proposal

## Why

PR #216 (game-box) added a two-colour 3MF package to one component and renamed
one optional field of `KernelBuildContext`. It had to touch exactly two shared
CAD paths to do it: `src/cad-kernel/export/three-mf.ts`, which held the
per-component 3MF package metadata of every model, and
`src/cad-kernel/model/types.ts`, a type-only file that happened to sit under
the shared `src/cad-kernel/model/` prefix.

Both paths are in the `sharedCadPrefixes` list of `scripts/affected-tests.mjs`,
so the branch was classified as "shared CAD infrastructure changed" and
`pnpm test:branch` ran the whole CAD group — about 950 tests, about 55
minutes, `maxWorkers: 1` — for a change that only touched game-box files.
PR #211 (`9720a02`) had already moved the per-component model definitions and
error rules out of the two shared registry files for exactly this reason, and
left the 3MF package metadata behind.

## Owner decision

- 2026-12-07, after the lead explained why PR #216 made `pnpm test:branch` run
  the whole CAD group even after #211: "216 這個有辦法拆嗎？" The lead proposed
  three items and recommended the first two; item 3 (relaxing the delete/rename
  rule) is **out of scope**.
- Owner: "好 按照流程直接跑完" — run it through the normal process without
  stopping for proposal approval. The lead runs the two-reviewer gate.
  **Nobody merges**; the owner decides the merge.
- Standing rule: "worker都要按照 /openspec-to-main-pr 的規則".

## What Changes

- **Per-component 3MF package metadata moves into the component's own folder.**
  Each component that owns a two-colour 3MF gets
  `src/cad-kernel/components/<component>/three-mf.ts`, and the shared 3MF
  writer collects those modules with an eager `import.meta.glob` and a pure
  collector, the way #211 collects the per-component model definitions. The
  collector fails loudly for a malformed module and for a duplicated model id.
- **The shared 3MF writer keeps its behaviour.** `threeMfMetaFor`,
  `threeMfExpectationFor`, `THREE_MF_WALL_COVER_META` and the fallback for a
  model id without metadata keep their names, their signatures and their
  values, and every two-colour 3MF package stays byte-for-byte the same.
  One type widens on purpose: `threeMfMetaFor` accepts any model id instead
  of a closed list of the ids that own a 3MF, because a closed list would
  have to be edited in the shared writer every time a component gains a 3MF.
  The runtime result of every model id is unchanged — an id with metadata
  resolves to the same metadata as before, and an id without metadata
  resolves to the same fallback as before.
- **The hard rule extends.** Adding or changing a component's two-colour 3MF
  never edits `src/cad-kernel/export/`.
- **`src/cad-kernel/model/types.ts` no longer triggers the whole CAD group.**
  The file is a type-only module, so a change to it cannot change a generated
  model; `pnpm check` and `pnpm build` still catch its type errors.
  `src/cad-kernel/model/index.ts` and `src/cad-kernel/model/collect.ts` stay
  shared CAD infrastructure.
- **The Wall Cover and the retired `opengrid-label-tag` model keep their
  metadata in the contract layer.** The Wall Cover is the historical default of
  the shared writer — the fallback for a model id without metadata — and the
  label tag model was retired and owns no component module, so neither is
  collected from a component folder. Their metadata stays next to its
  expectation in `src/cad-contract/three-mf.ts`, which is not a shared CAD
  prefix.
- Out of scope: the delete/rename rule, other shared prefixes,
  `KernelBuildContext`'s component-specific fields, and any geometry.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `three-mf-export`: the per-component ownership of the 3MF package metadata,
  its collection, and the unchanged package bytes and fallback. The delta goes
  here rather than to `cad-kernel-module-organization`, because that capability
  describes the model-definition and error-rule registries, and the 3MF package
  metadata is neither; stating the same ownership rule in two capabilities
  would let the two drift apart.
- `local-affected-testing`: a type-only shared CAD module no longer selects
  the full CAD group, and the rule that keeps that exclusion honest.

## Impact

- Affected code: `src/cad-kernel/export/three-mf.ts` (metadata lookup only),
  a new shared collector module, eight new per-component metadata modules,
  `src/cad-contract/three-mf.ts` (shared 3MF types and the retired model's
  metadata), and `scripts/affected-tests.mjs` (one type-only exclusion).
- Affected tests: the 3MF metadata baseline, the collector's loud failures, the
  type-only module safeguard, and the affected-test selection rules.
- No user-visible change: the same 3MF packages, the same file names, the same
  validation, the same geometry.
- No new runtime dependency, no package or lockfile change, no new branch
  beyond this one, no pull request from this change.
