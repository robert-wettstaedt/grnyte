## ADDED Requirements

### Requirement: The parts below an ascent move together

When an ascent opens, closes or is deleted on a route's page, every part below it that stays on the page SHALL slide to its new place
in the same motion, and none SHALL jump there.

#### Scenario: An ascent opens

- **WHEN** a reader opens or closes an ascent on a route's page
- **THEN** "Grade opinions", the photos, "Referenced by" and the line about the last change slide together

#### Scenario: An ascent is deleted

- **WHEN** a reader deletes an ascent on a route's page
- **THEN** the parts below it slide up together

#### Scenario: The page loads

- **WHEN** the ascents or the photos of a route are still on their way
- **THEN** "Referenced by" and the line about the last change wait for them, and appear in their final place without a slide

#### Scenario: Reduced motion

- **WHEN** the device asks for reduced motion
- **THEN** every part is in its new place at once
