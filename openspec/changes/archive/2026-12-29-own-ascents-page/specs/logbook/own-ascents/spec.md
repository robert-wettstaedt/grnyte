# logbook/own-ascents Specification Delta

## ADDED Requirements

### Requirement: An ascent and its photos show and leave together

The native app SHALL show a person's own ascent only with the photos and videos that are on the device for it, and SHALL
take them away only together with the ascent when it is deleted.

#### Scenario: Deleting an ascent with photos

- **WHEN** a person deletes one of their ascents that has photos
- **THEN** the row leaves with its photos still in it
