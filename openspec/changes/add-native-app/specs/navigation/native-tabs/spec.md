## Purpose

Decides the native app's top-level navigation: its three tabs, how pages stack inside them, when the tab bar is covered, how the bar looks on Android and on wide windows, and how settings are reached.

## ADDED Requirements

### Requirement: Three tabs, each with its own stack

The native app SHALL have three tabs, Explore, Feed and Profile, each with a label. Each tab SHALL keep its own stack of pages: switching tabs and back SHALL return to the page the person left in that tab.

#### Scenario: Switching tabs keeps the place

- **WHEN** a person opens an event from the feed, switches to Explore and back to Feed
- **THEN** the event is still showing, and back returns to the feed

### Requirement: Pushed pages keep the tab bar

A page pushed inside a tab SHALL keep the tab bar visible, and so SHALL the map's side panel on wide windows, except a route page on Android while the tab bar is the bottom bar, where Material's floating toolbar takes its place; with the rail, the rail stays and the toolbar sits at the bottom of the page. On iOS, while the tab bar is at the bottom of the screen, the route page's previous and next bar SHALL sit above it as its attached accessory, and the tab bar SHALL shrink on scroll only while that accessory shows; while the tab bar is at the top, the bar SHALL float at the bottom of the page. Only the map sheet, a form, an editor, the media viewer and modal overlays (filter and comment sheets, menus, dialogs, the share sheet) SHALL cover it. When the map sheet closes, the tab bar SHALL return.

#### Scenario: A route page on an iPad

- **WHEN** a person opens a route on an iPad in landscape, where the tab bar is at the top
- **THEN** the route's pill floats at the bottom of the page

#### Scenario: A route page on an iPhone in landscape

- **WHEN** a person opens a route on a large iPhone turned to landscape, where the tab bar stays at the bottom
- **THEN** the route's bar is the tab bar's attached accessory

#### Scenario: A route page on a wide Android window

- **WHEN** a person opens a route on an Android tablet with the rail
- **THEN** the rail stays and the floating toolbar sits at the bottom of the page

#### Scenario: Scrolling the feed

- **WHEN** a person on iOS scrolls down the feed
- **THEN** the tab bar stays at full size

#### Scenario: A route page

- **WHEN** a person opens a route from a block in Explore
- **THEN** on iOS the tab bar stays visible below the route page with the route's pill attached above it; on Android the floating toolbar shows instead of the navigation bar

#### Scenario: A place on the map

- **WHEN** a person opens a block from the map on a phone
- **THEN** the block's sheet covers the tab bar, and closing the sheet shows the tab bar again

#### Scenario: A place on a tablet

- **WHEN** a person opens a block from the map on a wide window
- **THEN** the block opens in the side panel and the tab bar or rail stays visible

#### Scenario: Logging an ascent

- **WHEN** a person starts logging an ascent
- **THEN** the form covers the tab bar until it is saved or cancelled

### Requirement: Android draws a floating bar on phones and a rail on wide windows

On iOS the tab bar SHALL be the system's tab bar. On Android it SHALL be a floating pill inset from the screen edges, with an indicator behind the selected item's icon and label, when the window is narrower than 840 dp or lower than 480 dp. At 840 dp wide and 480 dp high or more it SHALL be a Material navigation rail on the leading edge. Changing between the two SHALL keep every tab's stack and the selected tab.

#### Scenario: Content under the pill

- **WHEN** a person scrolls the feed on an Android phone
- **THEN** the feed scrolls under the floating bar and its last item can be scrolled clear of it

#### Scenario: Unfolding a foldable

- **WHEN** a person on the Feed tab with an event open unfolds an Android foldable past 840 dp
- **THEN** the pill becomes a rail on the leading edge, and the Feed tab with the event is still showing

### Requirement: The Profile tab shows the person

The Profile tab's icon SHALL be the signed-in person's initials, and the person icon until their name has synced. Its label SHALL be "Profile".

#### Scenario: Name not synced

- **WHEN** a person whose name has not synced yet looks at the tab bar
- **THEN** the Profile tab shows the person icon

### Requirement: Settings open from the Profile tab's top bar

The Profile tab's top bar SHALL carry a settings button that stays in place while the profile scrolls. It SHALL push the settings screen inside the Profile tab, where the tab bar stays; a settings form that changes one value opens as a modal from there (`interface/native-forms`). It SHALL be the only entry to settings from the tabs. A screen whose state depends on a setting MAY link to that setting directly.

#### Scenario: Finding settings

- **WHEN** a person scrolls down their profile and wants to open settings
- **THEN** the settings button is still in the top bar

### Requirement: Settings leave out what the system already offers

The native app's settings SHALL NOT offer a theme choice, a UI language choice or an install prompt. The app's language SHALL be the system's language for the app, set in the system's per-app language setting, and the settings SHALL link there. Notification settings SHALL link to the system's notification settings for the app.

#### Scenario: Changing the app language

- **WHEN** a person wants the app in German while their phone is in English
- **THEN** they choose German for grnyte in the system settings, and the app's settings point them there

### Requirement: Settings choose the email and notification language

The native app's settings SHALL offer one choice of the language grnyte writes to the account in, for the push notifications and emails grnyte renders itself. It SHALL NOT change the app's own language. A new account SHALL start with the app's language at sign-up.

#### Scenario: Emails in English, app in German

- **WHEN** a person with the app in German picks English as their email and notification language
- **THEN** their next push notification and their next re-authentication code email are in English, and the app stays German

#### Scenario: Signing up in German

- **WHEN** a person whose app runs in German creates an account in the app
- **THEN** their email and notification language starts as German

### Requirement: The native app needs Android 13 or later

The native app SHALL be offered on Android 13 and later, the first version with a per-app language setting.

#### Scenario: An Android 12 phone

- **WHEN** a person looks for grnyte in the store on an Android 12 phone
- **THEN** the app is not offered, and the web app remains available
