# interface/native-icons Specification

## Purpose

How the native app draws the icons of the shared list: which symbol, in which look, and that it never leaves a gap.

## Requirements

### Requirement: An icon is the platform's symbol

The app SHALL draw a name of the shared icon list as the platform's own symbol where the list names one, and as the Lucide icon where it does not. A name in its active state SHALL show
the filled symbol. An icon SHALL have the color and the size it is given, in every text size, and a see-through color SHALL look the same over the whole icon.

#### Scenario: A name without a symbol on Android

- **WHEN** a name has no Material Symbol
- **THEN** its Lucide icon SHALL show

#### Scenario: An icon turns active

- **WHEN** an icon on the screen changes from its outline to its filled symbol, or to another name
- **THEN** the new symbol SHALL take the old one's place without a moment in which neither shows

### Requirement: An icon shows whatever the build contains

On Android the app SHALL draw a symbol from the build's own file where the build contains it under the same name. Where the build does not contain the symbol's drawing, the app SHALL draw it another way and SHALL NOT leave its place empty.

#### Scenario: An update brings a new icon

- **WHEN** an over-the-air update uses an icon whose drawing the installed build does not contain
- **THEN** the icon SHALL show

### Requirement: An icon leaves touch and speech to its control

A tap on an icon SHALL press the control around it. A screen reader SHALL NOT stop at an icon or read it.

#### Scenario: A tap on the arrow of a row

- **WHEN** someone taps the arrow at the end of a row
- **THEN** the row SHALL open
