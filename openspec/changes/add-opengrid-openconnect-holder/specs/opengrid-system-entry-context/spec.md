## MODIFIED Requirements

### Requirement: Context-specific model-selection entries

The `/models` chooser MUST render the OpenGrid entries under `Desk System` and `Wall Related` subgroups before the HSW series. `opengrid` and `opengrid-snap` MUST appear in both subgroups with links carrying the corresponding context; `opengrid-wall-cover`, `opengrid-label-card`, `opengrid-label-slot-test`, `opengrid-openconnect-shelf`, `opengrid-openconnect-organizer`, `opengrid-openconnect-holder`, and `opengrid-openconnect-tissue-box` MUST appear in the Wall subgroup with links carrying the Wall context, and `opengrid-wall-cover`, `opengrid-label-slot-test`, `opengrid-openconnect-shelf`, `opengrid-openconnect-organizer`, `opengrid-openconnect-holder`, and `opengrid-openconnect-tissue-box` MUST NOT appear in Desk; every other visible OpenGrid model MUST appear only in Desk, except that `opengrid-label-card` MUST appear in both subgroups; HSW MUST remain a single context-free entry. The duplicated entries MUST retain the same stable model id and model-specific CAD route.

#### Scenario: OpenGrid entries carry context links

- **WHEN** a user opens `/models`
- **THEN** the Desk bottom-plate and Snap links MUST be `/cad/opengrid?system=desk` and `/cad/opengrid-snap?system=desk`
- **AND** the Wall bottom-plate and Snap links MUST be `/cad/opengrid?system=wall` and `/cad/opengrid-snap?system=wall`
- **AND** the Wall subgroup MUST NOT contain any OpenGrid component other than `opengrid`, `opengrid-snap`, `opengrid-wall-cover`, `opengrid-label-card`, `opengrid-label-slot-test`, `opengrid-openconnect-shelf`, `opengrid-openconnect-organizer`, `opengrid-openconnect-holder`, and `opengrid-openconnect-tissue-box`

#### Scenario: OpenConnect holder is Wall-only

- **WHEN** a user opens `/models`
- **THEN** the Wall subgroup MUST contain exactly one `opengrid-openconnect-holder` entry linking to its model-specific CAD route with the Wall context
- **AND** the Desk subgroup MUST NOT contain `opengrid-openconnect-holder`
- **AND** the entry MUST retain the stable model id `opengrid-openconnect-holder`

#### Scenario: Desk-only models stay out of Wall

- **WHEN** a user opens `/models`
- **THEN** the Wall subgroup MUST NOT contain `opengrid-pillar`, `opengrid-divider`, `opengrid-stackable-box`, `opengrid-stackable-cylinder`, `opengrid-organizer-box`, `opengrid-snap-remover`, `opengrid-open-shelf`, or `opengrid-label-ledge-test`

