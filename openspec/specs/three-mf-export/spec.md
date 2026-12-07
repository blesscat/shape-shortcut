## Purpose

定義瀏覽器端 CAD Worker 如何把可分色的 Snap body 與平面文字 part 封裝成可驗證、可下載且可交給一般切片器匯入的 3MF 檔案。

## Requirements

### Requirement: 3MF is generated from the committed multipart revision

For a committed supported dual-color revision — `opengrid-wall-cover`, an
`opengrid-stackable-cylinder` revision with `topRimEnabled=true`, a committed
`opengrid-stackable-box`, `opengrid-organizer-box`, `opengrid-divider`, or
`opengrid-openconnect-organizer` revision with `topRimEnabled=true`, an
`opengrid-label-tag` revision with valid body and icon accent parts, or an
`opengrid-label-card` revision with valid body and accent parts — the
system MUST generate 3MF bytes inside the CAD Worker from the pinned multipart
B-Rep parts of that model. It MUST NOT reconstruct the package from the
viewport mesh alone or run CAD export on the main thread. The system MUST
reject unsupported models or configurations without rim or accent parts with a
structured recoverable export error. The former `opengrid-snap` `topText=SNAP`
path MUST not be an export target.
#### Scenario: Successful Wall Cover 3MF export

- **WHEN** the workspace is ready and the user requests 3MF for a committed
  `opengrid-wall-cover` revision
- **THEN** the Worker MUST pin that revision before writing the package
- **AND** the package MUST be non-empty and contain a body object and a flat
  text object with their relative placement preserved
- **AND** the main thread MUST receive one validated `.3mf` download

#### Scenario: Successful Stackable Cylinder 3MF export

- **WHEN** the workspace is ready and the user requests 3MF for a committed
  `opengrid-stackable-cylinder` revision with `topRimEnabled=true`
- **THEN** the Worker MUST pin that revision before writing the package
- **AND** the package MUST be non-empty and contain a body object and a rim
  object with their relative placement preserved
- **AND** the main thread MUST receive one validated `.3mf` download

#### Scenario: Successful container 3MF export with accent rim

- **WHEN** the workspace is ready and the user requests 3MF for a committed
  `opengrid-stackable-box`, `opengrid-organizer-box`, `opengrid-divider`, or
  `opengrid-openconnect-organizer` revision with `topRimEnabled=true`
- **THEN** the Worker MUST pin that revision before writing the package
- **AND** the package MUST be non-empty and contain a body object and a rim
  object with their relative placement preserved
- **AND** the main thread MUST receive one validated `.3mf` download

#### Scenario: Successful Label Tag 3MF export

- **WHEN** the workspace is ready and the user requests 3MF for a committed
  `opengrid-label-tag` revision with valid body and icon parts
- **THEN** the Worker MUST pin that revision before writing the package
- **AND** the package MUST be non-empty and contain a body object and an icon
  accent object with their relative placement preserved
- **AND** the main thread MUST receive one validated `.3mf` download named
  after `opengrid-label-tag`

#### Scenario: Unsupported 3MF export is rejected

- **WHEN** the user requests 3MF for a revision without supported multipart
  data, including an `opengrid-snap` revision, a supported container or
  cylinder revision with `topRimEnabled=false`, or a label revision
  without valid body/accent parts
- **THEN** the Worker MUST emit a structured recoverable 3MF export error
- **AND** it MUST NOT emit export-ready bytes or trigger a download

### Requirement: 3MF package carries distinct parts and material metadata

The generated 3MF package MUST be a valid ZIP-based 3MF package with a model
part, package relationships, content types, and a separate object model. Its
Bambu-compatible model MUST contain one parent object with distinct primary-body
and secondary-accent (`text`, `rim`, `icon`, or `accent`) component mesh objects, two
material entries using the shared primary and secondary palette captured at export
initiation, and preserved part coordinates. The parent
object MUST be the only build item; the component parts MUST remain
independently addressable through `Metadata/model_settings.config`. The accent
part naming inside the package distinguishes the models (`body`/`text` for
Wall Cover, `body`/`rim` for rim containers, `body`/`icon` for Label Tag, and
`body`/`accent` for Label Card). The
package MUST use millimetres without a hidden scale; its build item MUST apply the
supported printer's plate-centering translation while component and part
matrices remain identity. It MUST also carry a valid Bambu project
configuration in `Metadata/project_settings.config` identifying a supported Bambu
printer and two project filament slots. Bambu Studio metadata MUST assign model
part `1` (`body`) to extruder/filament slot `1`, model part `2` (`text`,
`rim`, `icon`, or `accent`) to extruder/filament slot `2`, and declare the
plate filament map `1 2`.

#### Scenario: Body and accent have separate material assignments

- **WHEN** a generated 3MF package is inspected
- **THEN** it MUST contain two non-empty mesh objects for the primary body and
  secondary accent
- **AND** it MUST contain two material entries with the selected primary and secondary
  display colours, using distinct defaults but permitting equal user-selected colours
- **AND** the accent object MUST be assigned to the accent material while the
  body object MUST be assigned to the base material

#### Scenario: Parts remain independently selectable

- **WHEN** a slicer imports a generated 3MF package
- **THEN** the build MUST expose one parent item containing independently
  addressable body and accent parts
- **AND** the package MUST NOT flatten the two color parts into one mesh or
  emit unrelated build items

#### Scenario: Package structure is importable

- **WHEN** a 3MF response is passed to a ZIP/XML structural validator
- **THEN** it MUST contain `[Content_Types].xml`, `_rels/.rels`,
  `3D/3dmodel.model`, `3D/_rels/3dmodel.model.rels`,
  `3D/Objects/object_1.model`, `Metadata/project_settings.config`, and
  `Metadata/model_settings.config`
- **AND** the model XML MUST declare millimetre units, finite vertices, and
  valid triangle indices

#### Scenario: Parent object is centered on the supported printer plate

- **WHEN** a 3MF package is generated for the supported Bambu A1 project profile
- **THEN** the single parent build item MUST use the plate-centering transform
  `1 0 0 0 1 0 0 0 1 128 128 0`
- **AND** component and part transforms MUST remain identity so their
  relative placement is unchanged

#### Scenario: Bambu Studio receives distinct default filament assignments

- **WHEN** Bambu Studio imports the generated package
- **THEN** its model settings MUST map body part `1` to filament slot `1`
- **AND** its model settings MUST map accent part `2` to filament slot `2`
- **AND** the plate metadata MUST contain `filament_maps=1 2`

### Requirement: 3MF export metadata and response are validated

The versioned Worker contract MUST support an `export.3mf` command and an
export-ready response carrying request correlation, Worker epoch, model
revision, `format: 3mf`, a `.3mf` filename, `model/3mf` MIME, and non-empty
ArrayBuffer bytes. Runtime validation MUST reject unknown, mismatched, empty,
stale, or malformed 3MF metadata and MUST NOT trigger a download for a rejected
response. The contract MUST identify supported multipart dual-color models
(`opengrid-wall-cover`, `opengrid-stackable-cylinder` with `topRimEnabled=true`,
`opengrid-stackable-box` / `opengrid-organizer-box` / `opengrid-divider` /
`opengrid-openconnect-organizer` with `topRimEnabled=true`, or
`opengrid-label-tag` / `opengrid-label-card`) when export is requested and
MUST reject unsupported configurations and MUST NOT treat an `opengrid-snap`
revision as a supported multipart export.

#### Scenario: Valid 3MF metadata is accepted

- **WHEN** the main thread receives a 3MF response matching the active
  operation, Worker epoch, model revision, filename, MIME, and non-empty
  package bytes for a supported multipart model

- **THEN** the response MUST pass validation
- **AND** the browser MUST trigger exactly one `.3mf` download

#### Scenario: Invalid 3MF metadata is rejected

- **WHEN** a 3MF response has the wrong format, MIME, extension, request
  correlation, Worker epoch, model revision, empty bytes, unsupported model,
  or invalid package structure
- **THEN** the main thread MUST reject the response
- **AND** the system MUST show a diagnosable 3MF metadata/export error
- **AND** no download MUST be triggered

### Requirement: 3MF download follows existing model lifecycle gates

The 3MF action MUST be enabled only for the latest successfully committed
supported revision (`opengrid-wall-cover`, `opengrid-stackable-cylinder` with
`topRimEnabled=true`, `opengrid-stackable-box` / `opengrid-organizer-box` /
`opengrid-divider` / `opengrid-openconnect-organizer` with
`topRimEnabled=true`, or `opengrid-label-tag` / `opengrid-label-card`) while
the workspace is ready, not stale, and not already exporting. The request MUST
be correlated to the selected model revision and Worker epoch. The action MUST
be unavailable for `opengrid-snap` and for any supported model with
`topRimEnabled=false`. STEP and STL actions MUST remain independent and their
existing lifecycle behavior MUST remain unchanged.
#### Scenario: 3MF is available for supported models


- **WHEN** the committed revision is `opengrid-wall-cover`, a cylinder with
  `topRimEnabled=true`, or a container model with `topRimEnabled=true`
- **THEN** `下載 3MF` / `Download 3MF` MUST be enabled
- **AND** selecting it MUST start an `export.3mf` request for that revision

#### Scenario: 3MF is disabled outside supported models

- **WHEN** the committed revision is `opengrid-snap` or any supported model
  with `topRimEnabled=false`
- **THEN** the 3MF action MUST be disabled
- **AND** the Worker MUST NOT receive an `export.3mf` request

#### Scenario: 3MF is available for the supported Label Tag

- **GIVEN** the current revision is a committed, ready, non-stale
  `opengrid-label-tag` with valid body/icon parts
- **WHEN** the user views the export actions
- **THEN** `下載 3MF` / `Download 3MF` MUST be enabled
- **AND** selecting it MUST start an `export.3mf` request for that revision
  whose filename names `opengrid-label-tag`

### Requirement: 3MF exports all requested Wall Cover instances as one flat two-color assembly

For a committed `opengrid-wall-cover` revision containing one through eight
generated cover instances, the system MUST export one valid 3MF package that
contains all instances in their previewed positions. The package MUST retain
one independently addressable body role and one independently addressable text
role, with body assigned to material slot 1 and text assigned to material slot
2. Every text top surface MUST remain coplanar with its corresponding cover
top in the exported geometry.

#### Scenario: IAN exports three covers in one package

- **WHEN** the user requests 3MF for a committed Wall Cover revision generated from `IAN`
- **THEN** the Worker MUST return one non-empty `.3mf` download
- **AND** the package MUST contain all three body instances and all three text glyph instances in their left-to-right positions
- **AND** the package MUST preserve separate body and text material assignments
- **AND** the package MUST contain one parent build item rather than one build item per character

#### Scenario: Eight-cover export remains bounded

- **WHEN** the user requests 3MF for a committed revision containing eight valid characters
- **THEN** the package MUST contain all eight cover instances
- **AND** its body and text parts MUST remain independently selectable
- **AND** no additional material slot or unrelated build item MAY be emitted

#### Scenario: Flat text remains flush after export

- **WHEN** a generated multi-cover 3MF package is inspected
- **THEN** each exported text instance MUST have the same maximum Z as its corresponding body surface within the documented CAD tolerance
- **AND** no exported text instance MAY protrude above the cover

#### Scenario: Bambu A1 profile remains fixed

- **WHEN** a Wall Cover 3MF package is generated
- **THEN** it MUST continue to use the existing Bambu Lab A1, 0.4 mm nozzle, two-filament project profile
- **AND** body MUST map to filament slot 1
- **AND** text MUST map to filament slot 2
- **AND** the plate filament map MUST remain `1 2`

#### Scenario: Unsupported multi-cover export is rejected

- **WHEN** the committed revision lacks a valid body/text pair, contains invalid text, or contains more than eight generated covers
- **THEN** the Worker MUST return a structured recoverable export error
- **AND** it MUST NOT emit export-ready bytes or trigger a download

### Requirement: Exported meshes share boundary vertex indices
The exporter MUST reuse one vertex index for coordinates that are identical at the serialized precision within each part. Adjacent triangles MUST share indices across CAD face boundaries while retaining their winding, positions, and material assignments. Triangles collapsed by coordinate serialization MUST be rejected rather than emitted with repeated indices.

#### Scenario: Flat label card with Chinese text and icon
- **WHEN** a flat label card with Chinese text and a gear icon is exported
- **THEN** every undirected triangle edge in each closed part MUST have two incident triangles using the same vertex indices
- **AND** the card thickness, text holes, icon holes, and material placement MUST remain unchanged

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
