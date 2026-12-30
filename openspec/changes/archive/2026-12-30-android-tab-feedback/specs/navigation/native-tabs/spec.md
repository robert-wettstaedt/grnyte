# native-tabs Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
