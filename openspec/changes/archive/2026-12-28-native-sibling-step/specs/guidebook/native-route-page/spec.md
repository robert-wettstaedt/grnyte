## ADDED Requirements

### Requirement: A step shows which way it went

A step to the previous or next route SHALL move the content the way the step goes, while the bars stay in place. The page SHALL then stand
at its top.

#### Scenario: Next

- **WHEN** the reader goes to the next route
- **THEN** the old content SHALL fade out upwards and the new one SHALL come in from below

#### Scenario: Previous

- **WHEN** the reader goes to the previous route
- **THEN** both SHALL move downwards

#### Scenario: From a scrolled page

- **WHEN** the reader has scrolled down and goes to the next route
- **THEN** the old content SHALL leave from where it was seen, without a jump

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** the two contents SHALL only fade
