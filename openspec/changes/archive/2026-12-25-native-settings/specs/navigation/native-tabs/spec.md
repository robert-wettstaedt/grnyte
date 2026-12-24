# Spec Delta

## ADDED Requirements

### Requirement: Settings open from the Profile tab's top bar

The Profile tab's top bar SHALL carry a settings button that stays in place while the profile scrolls. It SHALL push the settings screen inside the Profile tab, where the tab bar stays. It SHALL be the only entry to settings from the tabs.

#### Scenario: Finding settings

- **WHEN** a person scrolls down their profile and wants to open settings
- **THEN** the settings button is still in the top bar

### Requirement: Settings choose the email and notification language

The native app's settings SHALL offer one choice of the language grnyte writes to the account in, for the push notifications and emails grnyte renders itself. It SHALL NOT change the app's own language. The choice SHALL show at once and SHALL be kept and sent later when the device is offline.

#### Scenario: Emails in English, app in German

- **WHEN** a person with the app in German picks English as their email and notification language
- **THEN** their next push notification and their next re-authentication code email are in English, and the app stays German

#### Scenario: Choosing offline

- **WHEN** a person without a connection picks another language
- **THEN** the row shows the new language at once, and the choice reaches the server when the connection returns

### Requirement: Settings choose the grade scale and the units

The native app's settings SHALL offer the grade scale (Font or V-scale) and the units (automatic, metric or imperial), saved to the account as the email and notification language is.

#### Scenario: Switching to the V-scale

- **WHEN** a person picks the V-scale
- **THEN** grades in the app show in the V-scale
