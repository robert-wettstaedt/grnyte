# native-tabs Specification

## Purpose

The tabs of the native app. So far it holds the look of the Profile tab's icon on Android; the rest is planned in
the `add-native-app` change.

## Requirements

### Requirement: The Android Profile tab shows the letter on a disc

On Android, the Profile tab's icon SHALL be the first character of the signed-in person's username, in upper case, on
a filled disc. The letter SHALL have the colour the other tab icons have in the same state, and the disc SHALL be that
colour at low opacity. The icon SHALL keep its size when the system text grows. Until the username has synced, the
icon SHALL be the person icon.

#### Scenario: Not selected

- **WHEN** a signed-in person whose username is "robin" looks at the tab bar with another tab selected
- **THEN** the Profile tab shows "R" on a filled disc, in the colour of the other tabs that are not selected

#### Scenario: Selected

- **WHEN** that person selects the Profile tab
- **THEN** the letter and the disc take the colour of a selected tab's icon

#### Scenario: Name not synced

- **WHEN** a person whose username has not synced yet looks at the tab bar
- **THEN** the Profile tab shows the person icon
