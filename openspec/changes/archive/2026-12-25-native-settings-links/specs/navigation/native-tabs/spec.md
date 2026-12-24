## ADDED Requirements

### Requirement: Settings lead to the system's pages for the app

The settings page SHALL show the app's current language and SHALL open the system's language page for the app from
that row. It SHALL open the system's notification page for the app from a notifications row. Both rows SHALL be marked
as leaving the app. Where the system offers no such page, the row SHALL open the app's general page in the system
settings.

#### Scenario: Changing the app's language

- **WHEN** a member presses the app language row
- **THEN** the system's language page for the app opens

#### Scenario: Reaching the notification settings

- **WHEN** a member presses the notifications row
- **THEN** the system's notification page for the app opens

#### Scenario: A phone without the page

- **WHEN** the system does not offer the page a row asks for
- **THEN** the app's general page in the system settings opens
