# Spec Delta

## ADDED Requirements

### Requirement: A confirmation answers only for data read after it

A query SHALL count as confirmed complete only with a result read after its data was confirmed on the device. A result read before then, even one already on screen, SHALL NOT be presented as the confirmed answer. A query whose confirmed data holds no rows SHALL still be answered as empty, without waiting for a change that will not come.

#### Scenario: First sign-in on an empty device

- **WHEN** a reader signs in on a device holding no data, a surface reads a collection before its rows arrive, and the collection is then confirmed
- **THEN** the surface does not state that the collection is empty
- **AND** it presents the rows once they are read

#### Scenario: A region with nothing in it

- **WHEN** the reader's region holds no areas and its data is confirmed
- **THEN** the surface states that the region is empty, after at most one further read

#### Scenario: Rows already on the device after a reload

- **WHEN** a collection's rows are on the device from an earlier session and the collection is confirmed in this one
- **THEN** the rows stay on screen without going blank while the confirmed read completes
