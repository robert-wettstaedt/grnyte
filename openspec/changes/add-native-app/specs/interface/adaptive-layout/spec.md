## Purpose

Decides how the native app adapts to the window it gets: phones, tablets, foldables, landscape and resized windows.

## ADDED Requirements

### Requirement: The app runs on iOS 26 and Android 13 or later

The native app SHALL install on iOS 26 or later and Android 13 or later, and on nothing older.

#### Scenario: An iPhone on iOS 18

- **WHEN** a person with an iPhone on iOS 18 looks for the app in the App Store
- **THEN** the store shows that it needs iOS 26 or later

### Requirement: Layout follows the window, never the device

The native app SHALL choose its layout from the current window's width and height only. It SHALL NOT choose a layout from the device model, the platform's idiom or the orientation, and it SHALL re-lay out without losing state when the window changes size.

#### Scenario: Two apps side by side

- **WHEN** a tablet runs grnyte in half of the screen
- **THEN** grnyte uses the layout for that window's size, not the tablet's full size

#### Scenario: Folding during use

- **WHEN** a person folds a foldable while a block is open
- **THEN** the layout changes for the smaller window and the same block stays open

### Requirement: Orientation is never locked

The native app SHALL support every orientation on every device.

#### Scenario: A phone in landscape

- **WHEN** a person turns their phone to landscape on any screen
- **THEN** the app turns with it

### Requirement: Tablets and foldables are supported from the first release

The native app SHALL be offered on iPad and Android tablets from its first release. The iPad and the iPhone Duo's inner display SHALL use the system's tab bar placement for them. Pages SHALL keep their text to a readable width on wide windows instead of stretching.

#### Scenario: A settings page on an iPad

- **WHEN** a person opens settings on an iPad in landscape
- **THEN** the settings list is centred at a readable width, not stretched across the screen

#### Scenario: Unfolding an iPhone Duo

- **WHEN** a person unfolds an iPhone Duo with a block open
- **THEN** the block moves from the bottom sheet into the side panel and stays open, with its back history starting over
