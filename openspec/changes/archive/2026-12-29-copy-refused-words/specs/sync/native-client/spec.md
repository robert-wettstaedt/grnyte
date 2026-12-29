# Spec Delta

## ADDED Requirements

### Requirement: The notice of a refused write gives the words back

When a refused write holds words of the person, its notice in the native app SHALL offer to copy them with one tap: always for a refused new entry, and for a refused edit when the notice does not offer Open. Copying SHALL put all words of the notice on the clipboard, SHALL be confirmed on the button and to a screen reader, and SHALL NOT dismiss the notice. The notice SHALL NOT tell the person to open something that it does not offer to open.

#### Scenario: Words of an edit whose place is gone

- **WHEN** a person edited a route's description offline, the route was deleted meanwhile, and they press "Copy" on the notice
- **THEN** the clipboard holds the description, the button says "Copied" for a moment, and the notice stays

#### Scenario: Several refused writes under one notice

- **WHEN** a new ascent with notes was refused together with a later edit of its notes, and the person presses "Copy"
- **THEN** the clipboard holds both texts, the ascent's first, with an empty line between them

#### Scenario: Edit that can be opened

- **WHEN** an edit of an ascent's notes was refused and the notice offers "Open"
- **THEN** the notice offers no "Copy", because the form holds the words

#### Scenario: No words

- **WHEN** a refused write holds no words, such as a changed grade
- **THEN** the notice offers no "Copy"

#### Scenario: Someone else was first

- **WHEN** a write is refused because someone else changed the same field first, and the notice offers no Open
- **THEN** the notice says that someone else changed it, and does not ask to open it
