# Spec Delta

## ADDED Requirements

### Requirement: A device read keeps what it showed while the device database closes

In a PowerSync build, while the device database closes (a sign-out in this or another tab, an account switch), every mounted read SHALL keep the data and state it last showed until the page leaves. It SHALL NOT enter an error state, show the database's rows being cleared, or report a client error.

#### Scenario: Another tab signs out

- **WHEN** a signed-in page with a list on screen stays open in one tab and the person signs out in another
- **THEN** the list keeps its rows until the page reloads, and no error is shown, logged or reported

#### Scenario: Before the first open

- **WHEN** a read mounts before any device database is open
- **THEN** it is loading, as before
