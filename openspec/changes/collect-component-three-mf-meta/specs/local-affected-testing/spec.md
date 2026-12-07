# Spec Delta

## ADDED Requirements

### Requirement: A shared CAD module without runtime code is not shared CAD infrastructure

A shared CAD module that holds no runtime code MUST NOT be classified as shared CAD infrastructure: a change to it MUST select the related tests instead of the full CAD group, and deleting or renaming it MUST still select the full CAD group. A shared CAD module that holds runtime code MUST still select the full CAD group.

#### Scenario: A type-only shared CAD module selects related tests

- **WHEN** every changed path is a shared CAD module that holds no runtime code, or a file owned by a single CAD component
- **THEN** the affected command MUST use related-test selection
- **AND** it MUST NOT run the full CAD group

#### Scenario: A type-only shared CAD module keeps its exclusion exact

- **WHEN** the shared CAD module that holds no runtime code is deleted or renamed
- **THEN** the affected command MUST run the full CAD group with one worker

#### Scenario: A type-only shared CAD module stays type-only

- **WHEN** the shared CAD module that holds no runtime code is inspected
- **THEN** it MUST export no runtime value

#### Scenario: The shared 3MF package metadata module still selects every CAD test

- **WHEN** the shared module that resolves the 3MF package metadata changes
- **THEN** the affected command MUST run the full CAD group with one worker

#### Scenario: A component's 3MF package metadata module selects related tests

- **WHEN** every changed path is a file owned by a single CAD component, including that component's 3MF package metadata module
- **THEN** the affected command MUST use related-test selection
- **AND** it MUST NOT run the full CAD group
