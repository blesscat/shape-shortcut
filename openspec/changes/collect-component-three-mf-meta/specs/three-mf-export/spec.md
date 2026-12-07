# Spec Delta

## ADDED Requirements

### Requirement: Per-component 3MF package metadata is owned by the component

Every CAD component that owns a two-colour 3MF package MUST own that package's metadata in a module inside its own component directory, and the shared 3MF writer MUST discover those modules automatically. Adding or changing a component's two-colour 3MF MUST NOT require an edit to the shared 3MF writer under `src/cad-kernel/export/`. A model that owns no component module MUST keep its metadata in the shared 3MF contract module, which is not the shared 3MF writer.

#### Scenario: Adding a component's two-colour 3MF does not edit the shared 3MF writer

- **WHEN** a component adds a module that carries its two-colour 3MF package metadata
- **THEN** the shared 3MF writer under `src/cad-kernel/export/` MUST NOT require any change
- **AND** the shared metadata lookup MUST resolve the new component's metadata after the change

#### Scenario: Changing a component's two-colour 3MF metadata does not edit the shared 3MF writer

- **WHEN** a component changes the plate name, the material names or the accent part of its two-colour 3MF package
- **THEN** the shared 3MF writer under `src/cad-kernel/export/` MUST NOT require any change
- **AND** the changed paths MUST remain confined to files owned by that component

#### Scenario: A model without a component module keeps its metadata in the 3MF contract

- **WHEN** a model owns no component module, like the Wall Cover fallback or the retired label tag model
- **THEN** its 3MF package metadata MUST live in the shared 3MF contract module
- **AND** that module MUST NOT be under `src/cad-kernel/export/`
- **AND** changing that metadata MUST NOT require an edit to the shared 3MF writer

#### Scenario: The shared metadata lookup keeps its public surface

- **WHEN** the exports of the shared 3MF writer are inspected after the change
- **THEN** the metadata lookup, the expectation builder and the Wall Cover package metadata MUST remain exported under their existing names and signatures
- **AND** the metadata lookup MUST keep resolving every model id to the metadata it resolved to before the change

#### Scenario: The metadata lookup resolves any model id

- **WHEN** the metadata lookup is called with a model id that owns no 3MF package metadata
- **THEN** it MUST accept that model id and resolve it to the historical Wall Cover package metadata
- **AND** a model id with metadata MUST resolve to the metadata it resolved to before the change

### Requirement: Every collected 3MF metadata module is validated

The collection of the per-component 3MF package metadata MUST fail loudly instead of silently ignoring a module that is malformed or that claims a model id another module already claimed.

#### Scenario: A malformed metadata module fails the collection

- **WHEN** a component module does not carry a usable 3MF package metadata object
- **THEN** the collection MUST fail with an error that names the offending module
- **AND** it MUST NOT silently skip that module

#### Scenario: A duplicated model id fails the collection

- **WHEN** two component modules claim the same model id
- **THEN** the collection MUST fail with an error that names the duplicated model id
- **AND** it MUST NOT resolve the model id to only one of the two modules

### Requirement: Every dual-color 3MF package stays byte-for-byte the same

The per-component 3MF package metadata MUST resolve to exactly the metadata every model id resolved to before the metadata moved. No exported package, file name, plate name, material name, material colour, accent part or validation result may change.

#### Scenario: Every model id with 3MF metadata keeps its metadata

- **WHEN** the metadata of every model id that owns a two-colour 3MF package is compared before and after the change
- **THEN** each model id MUST resolve to the identical package metadata, including the model settings name, the source file name, the plate name, the material names, the material colours and the accent part name

#### Scenario: A model id without metadata keeps the historical fallback

- **WHEN** the metadata of a model id that owns no two-colour 3MF package is resolved
- **THEN** it MUST resolve to the historical Wall Cover package metadata
- **AND** the source file name of that fallback MUST keep its historical value

#### Scenario: The retired label tag model keeps its metadata

- **WHEN** the metadata of the retired `opengrid-label-tag` model id is resolved
- **THEN** it MUST resolve to the metadata it resolved to before the change
- **AND** the model id MUST stay resolvable even though the model owns no component module
