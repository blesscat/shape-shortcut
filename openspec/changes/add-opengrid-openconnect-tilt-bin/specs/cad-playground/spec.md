## ADDED Requirements

### Requirement: Wall display plans may rotate about the wall normal

A wall display plan MAY declare, besides its print-to-installed rotation about +X, a parameter-dependent rotation about the wall normal, so a component whose print frame differs from its installed frame by a quarter-turn about that normal renders installed. The rotation MUST be presentation-level only and MUST NOT change the proxy mesh or any exported file. A plan without it MUST behave exactly as before.

#### Scenario: Rotated backplate keeps its slots on wall cells

- **GIVEN** a wall-orientation scene containing an `opengrid-openconnect-tilt-bin` backplate whose `openConnectDirection` is `left`
- **WHEN** the instance renders
- **THEN** its OpenConnect interface face MUST be flush against the wall board
- **AND** every slot origin MUST register with a wall board cell centre
- **AND** its exported file MUST remain in the print frame

#### Scenario: Existing plans are unchanged

- **GIVEN** an instance of any component whose plan declares no rotation about the wall normal
- **WHEN** it renders in wall orientation
- **THEN** its transform and footprint MUST be identical to before this change
