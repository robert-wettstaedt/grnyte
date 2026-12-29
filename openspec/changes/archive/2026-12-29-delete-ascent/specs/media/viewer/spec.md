# Spec Delta

## ADDED Requirements

### Requirement: The native viewer closes with its last file

In the native app, when the photo or video on screen is deleted while the viewer is open, the viewer SHALL show the next one it pages through, or the one before when it was the last. When none is left, it SHALL
close and show the page it was opened from. While its files are still on their way to the device, it SHALL stay open.

#### Scenario: The ascent is deleted on another device

- **WHEN** a person looks at the only photo of an ascent, and the climber deletes that ascent on another device
- **THEN** the viewer closes once the deletion has reached the device
