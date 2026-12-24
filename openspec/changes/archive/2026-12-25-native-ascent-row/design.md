# Design

The plan is `add-native-app` (decisions 24, 27, 28, 33). This file holds what that plan left open.

## 1. The row (`ascents/row/AscentRow.tsx`)

A row of a rounded group, as the system draws its own grouped lists (`ui/group.ts`). iOS: a line from the row's text to its
padding, none below the last. Android: a small gap and small inner corners. A disc with the climber's letter, then:

1. name, type badge (the form's icon in its colour on the colour at 16 %), an icon while it waits to upload, the day at
   the right;
2. grade tag and stars where given, then the note: two lines while closed, all of it once open, in the same style;
3. photos in one strip, 48 high, cut off at the row's edge; open: 96 high, scrolling sideways;
4. open only: conditions at the left and the actions at the right.

It takes its data and callbacks as props and reads nothing itself, so every screen can draw it: the reader's grade scale and units are props too. `highlight` gives it the
selected ground, for the row a link led to.

The whole row is one button for a screen reader ("anna, Flashed, 3 December, 6A+, 2 of 3 stars") with its open
state. The name, the note, the photos and the actions follow on their own: a note
spoken inside the button would carry its raw Markdown.

A name that is missing is on its way until every member has arrived, and shows a placeholder. After that it belongs to
someone who left the region: "Someone", without a page to open. The web's `toActor` has the same rule.

## 2. What was checked before building by hand

| Option                                                    | Why not                                                                                                        |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `Row` (`loading/row`)                                     | One title over one detail line. The ascent row has marks beside the name, a strip and an open part             |
| SwiftUI `List` with `DisclosureGroup`, Compose `ListItem` | Each needs the whole list in its own host, and draws neither our images nor Markdown                           |
| `@expo/ui` menu for the actions                           | Apple asks for three items or more. A row has one or two, so they are buttons                                  |
| React Native `LayoutAnimation`                            | Not interruptible, and one for the whole screen. Reanimated's layout transition is installed and runs per view |

## 3. What moves

| Change the reader sees                      | How it moves                                                                                                                                                                         | Reduced motion |
| ------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------- |
| The row opens or closes                     | Its height follows one spring without bounce (response 0.4), the one the rows around it use; the conditions and actions fade over 150 ms; the note's first lines stay where they are | At once        |
| A tap during it                             | The spring turns round from where it is                                                                                                                                              | Not needed     |
| Small photos become large ones              | The strip grows from its top left corner on the same spring, and is back at its start once it is small                                                                               | At once        |
| The mark of a linked row goes               | Fades over 600 ms                                                                                                                                                                    | At once        |
| Press on the row, a name, a photo, a button | The ground or the opacity answers on touch down; Material's ripple on Android                                                                                                        | Same           |
| A name arrives                              | Placeholder and name take the same line, no motion                                                                                                                                   | Same           |
| The waiting icon goes after the upload      | At once: a mark that says less must not draw the eye                                                                                                                                 | Same           |

`useLayoutMotion` leaves all of it out with reduced motion. Reanimated alone reads that setting only at launch.

## Risks

- A layout transition on Android can leave a row at a wrong height after a quick double tap. Checked on a phone.
