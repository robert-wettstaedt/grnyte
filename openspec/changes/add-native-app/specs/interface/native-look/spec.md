## Purpose

Decides how the native app looks: what it draws with the operating system's own components, what it keeps of grnyte's own look, where iOS and Android may differ, and which few overlays are custom.

## ADDED Requirements

### Requirement: The native app's chrome is the operating system's own

The native app SHALL draw its tab bar on iOS, its headers, toolbars, sheets, menus, context menus, alerts, confirmation dialogs, share sheet, pickers, switches and segmented controls with the operating system's components, so they follow Liquid Glass and the Human Interface Guidelines on iOS and Material 3 on Android. The Android tab bar is the one exception, covered by `navigation/native-tabs`.

#### Scenario: A header on iOS 26

- **WHEN** a person opens a pushed page on an iPhone running iOS 26
- **THEN** its header is the system's Liquid Glass bar with the system back button, and content scrolls under it

#### Scenario: A menu on Android

- **WHEN** a person opens the more menu of a block on Android
- **THEN** it opens as the platform's Material menu

### Requirement: grnyte's violet seeds the native colours

The native app SHALL use grnyte's violet as the tint on iOS and as the seed of the Material 3 colour scheme on Android, in light and dark appearance. It SHALL NOT carry over the PWA's heading font, its surface colours or its corner radii: text uses the system fonts, surfaces use the system or Material colours, and corners follow each platform.

#### Scenario: Android colours come from violet

- **WHEN** a person opens the app on an Android phone with any wallpaper
- **THEN** the tab bar, selected states and containers use the Material 3 palette generated from grnyte's violet, not from the wallpaper

#### Scenario: Dark appearance

- **WHEN** a person switches their phone to dark appearance while the app is open
- **THEN** every native surface, including the Android tab bar, changes to its dark colours without restarting the app

### Requirement: grnyte keeps its domain colours and its logo

The native app SHALL keep the logo and the grade colours, with the ungraded colour lifted in dark appearance as on the web. It SHALL keep the four ascent-status colours with the same values as the web, on both platforms.

#### Scenario: An ungraded route in dark appearance

- **WHEN** a person views an ungraded route in dark appearance
- **THEN** its chip uses the same lifted grey as the web in dark mode

### Requirement: The native app follows the system appearance

The native app SHALL follow the phone's light or dark appearance and SHALL NOT offer its own theme switch.

#### Scenario: Settings have no theme switch

- **WHEN** a person opens the app's settings
- **THEN** there is no light, dark or system choice, and the app matches the phone's appearance

### Requirement: The platforms differ only where their guidelines differ

A screen SHALL behave the same on iOS and Android. Its presentation MAY differ where the platforms' guidelines differ, such as large titles on iOS only, Cancel or a close cross on a form, or a segmented control on iOS against tabs on Android.

#### Scenario: A large title

- **WHEN** a person opens the Feed tab on iOS and on Android
- **THEN** both show the same feed, with a large collapsing title on iOS and the standard app bar on Android

### Requirement: Each overlay is the nearest operating-system primitive

Each overlay the PWA builds itself SHALL be the nearest operating-system primitive in the native app: a menu at the end of a place's or route's action row, and a toolbar menu elsewhere, for the more menu, the system share sheet for sharing, opened from that menu, a context menu for who reacted, a sheet for filters and comments, and the platform's dialog for a confirm step. The only custom overlays SHALL be the status pill, the notice of a refused write, the previous and next bar on iOS (a full-width Liquid Glass bar shaped like the tab bar's accessory; Android uses Material's floating toolbar), and, on iOS, a toast that can carry an undo action. On Android that toast SHALL be a Material snackbar.

#### Scenario: Undo after deleting an ascent

- **WHEN** a person deletes an ascent
- **THEN** a snackbar on Android and grnyte's toast on iOS offers Undo for the same time

#### Scenario: Sharing a route

- **WHEN** a person shares a route
- **THEN** the operating system's share sheet opens

### Requirement: The status pill carries everything screens offer through it

The status pill SHALL appear on both platforms and SHALL carry everything a screen offers through it on the web: sync and loading state, and the feed's new-activity action. Clearing the map's search or filter is not among it: the map's own controls show what is on and take it back.

#### Scenario: New activity in the feed

- **WHEN** new events arrive while a person reads the feed
- **THEN** the status pill offers to show them, on both platforms
