# interface/app-updates Delta

## ADDED Requirements

### Requirement: Every build can take a signed update later

A native build SHALL ask grnyte for an over-the-air update on every start and SHALL run the code it was built with
until it has a newer update signed with grnyte's key. A start SHALL NOT wait for the answer. While no update is
published, grnyte SHALL answer every build that there is none.

#### Scenario: Nothing published

- **WHEN** a build starts and grnyte answers that there is no update
- **THEN** the build runs the code it was built with and reports no error

#### Scenario: No network

- **WHEN** a build starts without a network, or grnyte does not answer
- **THEN** it opens as fast as it does with one

#### Scenario: An answer nobody signed

- **WHEN** the answer to the check carries content without a valid signature of grnyte's key
- **THEN** the build ignores it and runs the code it has
