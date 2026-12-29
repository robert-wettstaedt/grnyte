# interface/native-actions delta

## MODIFIED Requirements

### Requirement: Favorite shows its state

Favorite SHALL show whether the person saved the place or route, and beside its icon how many people did where that is known. Saving SHALL give a light vibration. Until the state is known it SHALL be dimmed and take no press. When it is switched on or off, its ground, icon and number SHALL blend together into the new look without overshoot, unless the system asks for reduced motion.

#### Scenario: Saving a route

- **WHEN** a person presses Favorite on a route that 11 others saved
- **THEN** the button changes to its saved look with a filled icon, shows 12, and the phone vibrates lightly

#### Scenario: The color on Android

- **WHEN** a person presses Favorite on an Android phone, to save or to take it back
- **THEN** the old ground, icon and number fade into the new ones within about 150 ms, inside the button's moving corners

#### Scenario: Pressed again halfway

- **WHEN** a person presses Favorite again while it still fades
- **THEN** it turns back from the look it has at that moment, without a jump

#### Scenario: Animations switched off on Android

- **WHEN** a person who switched off animations in Android's settings presses Favorite
- **THEN** the button has its new look at once
