# native-tabs Specification

## Purpose

The tabs of the native app. So far it holds the look of the Profile tab's icon on Android; the rest is planned in
the `add-native-app` change.

## Requirements

### Requirement: The Android Profile tab shows the letter on a disc

On Android, the Profile tab's icon SHALL be the first character of the signed-in person's username, in upper case, on
a filled disc. While another tab is open, the letter SHALL have the colour of the other closed tabs' icons, and the disc
SHALL be that colour at low opacity. While the Profile tab is open, the disc SHALL be solid in the colour of an open
tab's icon, and the letter SHALL have the indicator's colour. The icon SHALL keep its size when the system text grows.
Until the username has synced, the icon SHALL be the person icon.

#### Scenario: Not selected

- **WHEN** a signed-in person whose username is "robin" looks at the tab bar with another tab selected
- **THEN** the Profile tab shows "R" on a filled disc, in the colour of the other tabs that are not selected

#### Scenario: Selected

- **WHEN** that person selects the Profile tab
- **THEN** the disc is solid in the colour of a selected tab's icon, and the letter has the indicator's colour

#### Scenario: Name not synced

- **WHEN** a person whose username has not synced yet looks at the tab bar
- **THEN** the Profile tab shows the person icon, solid while the tab is open

### Requirement: A new account starts with the app's language

The native app SHALL send its language of the moment with every call to the app API, so that an account created in the app starts with that language as its email and notification language.

#### Scenario: Signing up in German

- **WHEN** a person whose app runs in German creates an account in the app
- **THEN** their email and notification language starts as German

#### Scenario: The language changes while the app runs

- **WHEN** a person switches the app from English to German in the system settings and then creates an account
- **THEN** their email and notification language starts as German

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

The native app's settings SHALL offer the grade scale (Font or V-scale) and the units (automatic, metric or imperial), saved to the account as the email and notification language is. Every distance and temperature in the app SHALL follow the units setting, also on a page that is already open. Only with automatic SHALL the phone's region decide.

#### Scenario: Switching to the V-scale

- **WHEN** a person picks the V-scale
- **THEN** grades in the app show in the V-scale

#### Scenario: Metric on a phone set to the US

- **WHEN** a person with metric units opens a place on a phone whose region is the US
- **THEN** the place's distance shows in metres or kilometres

#### Scenario: Changing the units with a place open

- **WHEN** a person with a place open picks imperial in the settings and goes back to the place
- **THEN** its distance shows in feet or miles without a restart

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

### Requirement: The open Android tab has a solid icon

On Android, in the bar and in the rail, the open tab's icon SHALL be solid and every other tab's icon an outline. When
another tab opens, its indicator SHALL grow from the middle and its icon and label SHALL fade to their open look. With
reduced motion the change SHALL be immediate. No tab SHALL move or change its width.

#### Scenario: Opening Feed

- **WHEN** a person on Explore taps Feed
- **THEN** Feed's icon becomes solid while its indicator grows, and Explore's icon becomes an outline again

#### Scenario: Reduced motion

- **WHEN** a person with reduced motion taps Feed
- **THEN** both tabs show their new look at once

### Requirement: A press on an Android tab shows a ripple

On Android, a press anywhere in a tab's touch area SHALL show the system's ripple inside the shape of the tab's
indicator, whether the tab is open or not.

#### Scenario: Pressing beside the icon

- **WHEN** a person holds a finger on a closed tab, beside its icon
- **THEN** a ripple shows in the shape the indicator would have, and nowhere outside of it

### Requirement: The open iPhone tab has a filled symbol

On iOS, the open tab's symbol SHALL be its filled variant and every other tab's symbol the outline. The letter that
stands for the Profile tab's symbol SHALL stay the same in both states.

#### Scenario: Opening Feed on an iPhone

- **WHEN** a person on Explore taps Feed
- **THEN** Feed's symbol is filled and Explore's is an outline

### Requirement: The Feed tab shows a dot for unread notifications

While the reader has unread notifications and another tab is open, the Feed tab SHALL show a dot, never a number. It SHALL
show none while Feed is open, where the bell has the count. No tab SHALL move or change its width for it, and a screen
reader on Android SHALL hear the count with the tab's name.

#### Scenario: Unread while on Explore

- **WHEN** a reader with unread notifications is on Explore
- **THEN** the Feed tab shows a dot

#### Scenario: Opening Feed

- **WHEN** that reader opens Feed
- **THEN** the dot is gone and the bell in the header shows the count
