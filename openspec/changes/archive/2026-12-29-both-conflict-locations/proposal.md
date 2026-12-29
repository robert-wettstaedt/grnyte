# Show both locations on the map in a block's conflict

## Why

When someone else changed a block's location while the app's form was open, the form offers both versions through a switch, but its small map shows only the chosen one. The two can only be compared by switching back and forth. The web form draws both.

## What Changes

- During a location conflict the form's still map shows both locations, zoomed so that both fit, each with its name: "Mine" and the other person's name, as on the switch.
- The chosen one is the block's normal marker with its name on violet. The other one is a dashed circle with a plain name.
- Switching fades the marks and names over where they are. The map stays as it is.
- The map is 144 points high during a conflict instead of 120, to make room for the names and the credit.
- A screen reader hears both names, which one is chosen, and how far apart they are.
- With only one location to show (the other version has none, or is not on the device yet) the map is as before. Without a location in the chosen version there is no map, as before.

## Non-goals

- "Move on the map": its message and second Done stay.
- A conflict that is found after the form has closed: #1475.
- The feed's maps, which look as before.
- The switch, and what Save does.
- The web's form.

## Capabilities

### Modified Capabilities

- `guidebook/native-block-form`: the form's map shows both locations of a conflict.

## Impact

- `apps/native/src/blocks/form/location/section/`: a new folder `both/`; `LocationField.tsx` picks the map and its label, and `LocationPicture` becomes the frame around either.
- `apps/native/src/blocks/form/BlockScreen.tsx`: passes the reader's units on, for the distance.
- `apps/native/src/feed/place/map/`: `StillMap` and `frameOf` take the free edges and the height, with today's as the default.
- `apps/native/src/forms/conflict/conflictWords.ts`: the name of the other version becomes a function of its own.
- One new message in both languages. No change to the server, the sync, the queue or a URL.
