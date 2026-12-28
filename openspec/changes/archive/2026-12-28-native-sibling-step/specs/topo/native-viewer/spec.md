## ADDED Requirements

### Requirement: A step to another topo shows which way it went

A step to the previous or next topo SHALL move the photo and the list the way the step goes: up for the next one, down for the previous.
The bars and the sheet SHALL stay in place. With reduced motion the two SHALL only fade.

#### Scenario: Next topo

- **WHEN** the reader goes to the next topo
- **THEN** the old photo and list SHALL fade out upwards and the new ones SHALL come in from below

#### Scenario: The window is turned

- **WHEN** the window is turned while a topo shows
- **THEN** the photo and the list SHALL take their new places without that motion
