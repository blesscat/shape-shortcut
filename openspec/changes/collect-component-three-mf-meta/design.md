# Design

## Context

See `proposal.md` — Why. The constraints that shape this design:

- `src/cad-kernel/export/three-mf.ts` is a shared CAD prefix
  (`scripts/affected-tests.mjs`, `sharedCadPrefixes`). Every model id with a
  two-colour 3MF is one branch of `threeMfMetaFor` in that file today, so
  every component that gains a 3MF edits a shared file.
- `src/cad-kernel/model/types.ts` is a type-only module (`import type` and
  `export type` only) that happens to sit under the shared prefix
  `src/cad-kernel/model/`. PR #216 renamed one optional field of
  `KernelBuildContext` there, which selected the whole CAD group.
- PR #211 (`9720a02`) already moved the per-component model definitions and the
  per-component error rules out of the shared registry files. Its pattern is
  the one this change follows: one module per component, an eager
  `import.meta.glob` in the shared module, a pure collector in its own module,
  loud failures for a malformed module and a duplicated id.
- `src/cad-kernel/export/three-mf.ts` also holds the shared 3MF writer, the
  `ThreeMfPackageMeta` type, `THREE_MF_WALL_COVER_META`, `threeMfMetaFor` and
  `threeMfExpectationFor`. The writer stays shared.
- `src/cad-contract/three-mf.ts` holds the shared 3MF contract
  (`ThreeMfPackageExpectation`, `THREE_MF_WALL_COVER_EXPECTATION`, the package
  validator) and the retired `opengrid-label-tag` expectation. It is **not** a
  shared CAD prefix, so a change to it does not select the full CAD group.

## Goals / Non-Goals

**Goals:**

- A component's two-colour 3MF package metadata lives in that component's own
  folder, and adding or changing it never edits `src/cad-kernel/export/`.
- The shared 3MF writer keeps its public surface and every two-colour 3MF
  package stays byte-for-byte the same.
- A type-only edit to `src/cad-kernel/model/types.ts` no longer selects the
  full CAD group, and the exclusion cannot silently become wrong.
- The selection rules are covered by behaviour tests, including the change set
  of PR #216.

**Non-Goals:**

- The delete/rename rule, other shared prefixes,
  `KernelBuildContext`'s component-specific fields, and any geometry.
- Changing the fallback of the shared metadata lookup.
- Moving the 3MF writer, the package validator, or the shared export module.

## Decisions

### D1. The metadata lives in its own module per component, not as a field on the component definition

**Decision.** Each component that owns a two-colour 3MF gets
`src/cad-kernel/components/<component>/three-mf.ts`, exporting a `threeMfMeta`
object. The shared writer collects them with
`import.meta.glob<ComponentThreeMfMetaModule>('../components/*/three-mf.ts', { eager: true })`
and a pure collector in `src/cad-kernel/export/three-mf-collect.ts`.

**Alternative considered — a `threeMfMeta` field on the component definition
(`src/cad-kernel/components/<component>/definition.ts`).** It would keep one
file per component, but it costs the import graph of the code that calls
`threeMfMetaFor`:

- `src/workers/cad-worker-export.ts` imports `threeMfMetaFor` from
  `src/cad-kernel/export`. With the field on the definition, the lookup needs
  the collected model definitions, so `src/cad-kernel/export/three-mf.ts` has to
  import `src/cad-kernel/model/index.ts`. That module eagerly imports every
  `src/cad-kernel/components/*/definition.ts`, and each of those imports its
  component's builder. The export path would therefore pull in every
  component's builder, `replicad` and the OpenCascade helpers, to resolve one
  metadata record.
- That weight reaches further than the one caller: the export barrel is also
  what the benchmark workers import, and they need only
  `exportStepBytes`/`exportStlBytes` from it. Under the field-on-definition
  choice the barrel would transitively pull the whole model registry and every
  component builder into those modules too.
- With the own-module choice, the export path pulls in eight small metadata
  modules that import nothing but the shared 3MF contract and the shared colour
  constants. No builder, no `replicad`, no geometry.
- The field-on-definition choice also needs the metadata type in a place the
  definition modules can import without a cycle. `ThreeMfPackageMeta` lives in
  the shared export module today, so the definition module would have to
  import the type from the module that imports the definition modules. Moving
  the type to a type-only contract module would fix the cycle, but the heavy
  import graph above remains.

**Why the own-module choice wins:** the import weight of the caller is the
decisive difference, and the own-module choice keeps the shared writer's
dependency surface at "metadata constants" instead of "the whole CAD kernel".
The cost is one extra file per component that has a 3MF, which is eight files
today, and it buys a second, smaller reason to keep each component's builder
and its 3MF metadata apart.

### D2. The metadata contract lives in the shared 3MF contract module

**Decision.** `src/cad-contract/three-mf.ts` gains the types the component
modules and the shared writer share:

- `ThreeMfPackageMeta` — moved here from `src/cad-kernel/export/three-mf.ts`,
  and re-exported from there so `src/cad-kernel/export` and
  `src/cad-kernel/export/three-mf` keep exporting it exactly as before.
- `ComponentThreeMfMeta` — the shape a component module exports: the model id,
  the model settings name, the plate name, the two material names, the two
  material colours, the accent part name, and an optional fixed source file
  name.
- `ThreeMfMetaModelId` — `ModelId` plus the retired `opengrid-label-tag`, so a
  component module can name its model id with compile-time checking while a
  retired model that is no longer in the catalogue stays expressible.

**Why.** The component modules and the shared writer must agree on the shape
without either importing the other at runtime. The contract module is below
both in the layering, it already owns the 3MF package contract, and it is not
a shared CAD prefix, so it does not drag the full CAD group along.

**Why `ModelId` and not a narrow union.** The spec's model id type has to stay
wide: if it were a closed union of the model ids that own a 3MF today, then
adding a component's 3MF would require editing the shared contract, which is
exactly the edit this change removes. `ModelId` already lives in
`src/cad-contract/units/model.ts`, which is not a shared CAD prefix, and it
only grows when a model is added to the catalogue — not when a model gains a
3MF.

**Why the source file name is optional in the contract.** Today
`threeMfMetaFor` uses the caller's file name for every model except the Wall
Cover, whose package name is the fixed contract constant
`opengrid-wall-cover.3mf`. The optional field expresses exactly that: absent
means "the name of the file being written", present means "this fixed name".

### D3. The Wall Cover stays the fallback, and the retired label tag stays in the contract module

**Decision.** The Wall Cover is **not** collected from a component module. Its
package metadata stays in `src/cad-contract/three-mf.ts` as
`THREE_MF_WALL_COVER_EXPECTATION`, and `THREE_MF_WALL_COVER_META` stays the
public fallback that the shared writer builds from it, exactly as today. The
retired `opengrid-label-tag` model also owns no component module; its metadata
stays in the contract module next to `threeMfExpectationForLabelTag`, and the
writer merges it with the collected component metadata.

**Why.** The Wall Cover is the historical default of the shared writer: it is
the value the writer returns for every model id without metadata, and the
public `THREE_MF_WALL_COVER_META` is derived from it. Keeping the fallback
built from the contract constant means the public fallback keeps its exact
values and does not depend on the collection succeeding. The Wall Cover's
package name and colours are contract-level constants, so its metadata belongs
with them; moving them into a component module would either duplicate the
values or invert the layering (the contract module cannot import from the
kernel).

The retired label tag has the same property in a stronger form: the model was
retired, so it has no component folder at all. Creating one to hold four
strings would resurrect a retired model in the source tree. The contract
module is not a shared CAD prefix, so its metadata stays there without
selecting the full CAD group.

**Consequence for the hard rule.** Changing the Wall Cover's or the label
tag's 3MF metadata edits `src/cad-contract/three-mf.ts`, never
`src/cad-kernel/export/`. The hard rule holds for every model, component or
retired.

### D4. The shared writer keeps its public surface and its bytes

**Decision.** `threeMfMetaFor`, `threeMfExpectationFor`,
`THREE_MF_WALL_COVER_META` and the fallback keep their names, their signatures
and their values. `threeMfMetaFor` resolves a model id against the collected
metadata and falls back to `THREE_MF_WALL_COVER_META` when the id has no
metadata.

**The one type that widens.** `threeMfMetaFor` took a closed union of the ten
model ids that own a 3MF before the change; it takes `ThreeMfMetaModelId`
now — every model id in the catalogue plus the retired label tag. The
widening is deliberate and it is the only public type change:

- A closed union would have to be edited in the shared writer every time a
  component gains a 3MF, which is exactly the edit this change removes. The
  model id type has to stay wide for the same reason the component's spec
  type does (D2).
- The runtime result of every model id is unchanged. An id with metadata
  resolves to the same metadata as before, and an id without metadata
  resolves to the same fallback with the same values as before — the
  fallback was always reachable at runtime, because a JavaScript caller
  could pass any string.
- What changes is the compile-time surface: a caller that relied on the
  compiler rejecting an unknown model id now compiles. Nothing in `src/`,
  `tests/` or `e2e/` relied on that rejection.

The literal values, taken from the current implementation. The first eight
rows are collected from the component folders; the ninth row is the retired
label tag, which the contract module contributes; the last row is the Wall
Cover fallback, which is not collected at all (see D3).

| model id | plate name | base material | accent material | accent part | source file name | colours |
| --- | --- | --- | --- | --- | --- | --- |
| `opengrid-label-card` | OpenGrid Label Card | Label Card Body | Label Card Accent | `accent` | the exported file name | shared defaults |
| `card-box` | Card Box | Card Box Body | Card Box Accent | `accent` | the exported file name | shared defaults |
| `game-box` | Game Box | Game Box Body | Game Box Accent | `accent` | the exported file name | shared defaults |
| `opengrid-stackable-cylinder` | OpenGrid Stackable Cylinder | Cylinder Body | Cylinder Rim | `rim` | the exported file name | shared defaults |
| `opengrid-stackable-box` | OpenGrid Stackable Box | Box Body | Box Rim | `rim` | the exported file name | shared defaults |
| `opengrid-organizer-box` | OpenGrid Organizer Box | Organizer Body | Organizer Rim | `rim` | the exported file name | shared defaults |
| `opengrid-divider` | OpenGrid Divider | Divider Body | Divider Rim | `rim` | the exported file name | shared defaults |
| `opengrid-openconnect-organizer` | OpenGrid OpenConnect Organizer | Organizer Body | Organizer Rim | `rim` | the exported file name | shared defaults |
| `opengrid-label-tag` (retired) | OpenGrid Label Tag | Label Tag Body | Label Tag Icon | `icon` | the exported file name | shared defaults |
| `opengrid-wall-cover` (fallback) | OpenGrid Wall Cover | Wall Cover Body | Wall Cover Text | `text` | `opengrid-wall-cover.3mf` | the historical contract colours |

"Shared defaults" is `DEFAULT_MODEL_COLORS.primary` and
`DEFAULT_MODEL_COLORS.secondary`. The Wall Cover's colours are the historical
contract colours `#657080` and `#F4C542`, which are **not** the shared
defaults; that difference is preserved.

The model settings name of every model id in the table is its own model id,
which is what the writer resolves today.

**Why the bytes stay the same.** A package's bytes depend on the model
settings name, the plate name, the two material names and the accent part
name; they do not depend on the metadata's colours or source file name,
because the writer takes the colours from the export options and the source
file name from the exported file. Every one of those four values is unchanged
above, so every two-colour 3MF package stays byte-for-byte the same. The
metadata's colours and source file name are still part of the public metadata
object and are pinned by the literal baseline test.

### D5. `src/cad-kernel/model/types.ts` is excluded by exact path, and the exclusion is kept honest by a test

**Decision.** `scripts/affected-tests.mjs` keeps the prefix
`src/cad-kernel/model/` in `sharedCadPrefixes` and adds an exact-path
exclusion for `src/cad-kernel/model/types.ts`. A type-only module holds no
runtime code, so a change to it cannot change a generated model; its type
errors are caught by `pnpm check` and `pnpm build`. `src/cad-kernel/model/index.ts`
and `src/cad-kernel/model/collect.ts` stay shared CAD infrastructure.

**The obvious risk.** If somebody later adds runtime code to `types.ts`, the
exclusion would silently be wrong: the file would be part of the CAD runtime
and a change to it would no longer select the full CAD group.

**The safeguard.** `src/cad-kernel/model/types.ts` MUST export no runtime
value, and a fast test enforces it by importing the module and asserting that
its runtime export surface is empty. This is a behavioural assertion on the
module's public export surface, not a source-text inspection: no test reads
the file's text. If somebody adds `export const …`, or any other runtime
declaration, to `types.ts`, the module's runtime export surface stops being
empty and the test fails, so the exclusion cannot become silently wrong. The
test was confirmed to fail this way during the implementation.

**Why the exclusion is an exact path and not a wider rule.**

- An exact path is fail-safe on rename: if `types.ts` is renamed, the
  exclusion no longer matches, the file falls back under the
  `src/cad-kernel/model/` prefix, and the change selects the full CAD group
  again. A rule keyed on "the file is type-only" cannot be evaluated by the
  planner, which is a plain Node script without a TypeScript loader.
- The alternative — listing `src/cad-kernel/model/index.ts` and
  `src/cad-kernel/model/collect.ts` as shared instead of the directory prefix —
  would make a *new* runtime module added to `src/cad-kernel/model/` silently
  non-shared, which is the dangerous direction.

**Why not a lint rule instead.** A static-analysis script could check the file
with the TypeScript compiler API, but it would add a second toolchain to the
repository for a one-file invariant. The export-surface assertion is the same
invariant, expressed in the test framework the project already runs.

### D6. The delta specs

- `three-mf-export` receives the ownership rule, the collection's loud
  failures, and the unchanged-metadata guarantee. It is the capability that
  owns the 3MF package's behaviour.
- `local-affected-testing` receives the type-only module rule and the two
  selection scenarios. It is the capability that owns the affected-test
  selection rules.
- `cad-kernel-module-organization` is **not** modified. Its requirement
  "Component model definitions and error rules are owned per component" names
  the model-definition and error-rule registries, and the 3MF package metadata
  is neither. Its scenario "Changing one component touches only that
  component's files" is about the shared registry modules
  `src/cad-kernel/model/index.ts` and `src/workers/error-mapping.ts`, and this
  change touches neither.

## Risks / Trade-offs

- **[The retired label tag is resolved from two places]** The label tag's
  metadata is in the contract module while every other model's metadata is in
  a component module → The duplicate-model-id check inside the collector covers
  the merge, so a component module that later claims the label tag's model id
  fails loudly instead of silently winning.
- **[The Wall Cover's metadata is not component-owned]** A reviewer may expect
  the Wall Cover to own a `three-mf.ts` like the other components → The Wall
  Cover's package name and colours are contract-level constants and it is the
  shared writer's fallback; keeping them in the contract module avoids
  duplicating the values and keeps the public fallback independent of the
  collection. The hard rule still holds for it.
- **[A component module that forgets a field]** The collector validates every
  field of every module and fails with the offending module path → The failure
  happens at module load, in the Worker, with a named error, not as a silently
  wrong package.
- **[The type-only exclusion is an invariant, not a proof]** Somebody could add
  runtime code to `types.ts` and update the guarding test at the same time →
  The same is true of any test; the test is what makes the invariant visible
  in review and in CI, and the exact-path exclusion is fail-safe on rename.
- **[The shared writer's module grows an eager glob]** The writer now imports
  the component metadata modules at load time → Those modules are eight small
  constant modules that import the shared contract only; the writer's import
  graph does not reach a builder, `replicad` or the OpenCascade runtime.
