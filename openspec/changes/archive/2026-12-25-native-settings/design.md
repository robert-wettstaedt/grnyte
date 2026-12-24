# Design

## Context

`add-native-app` decision 13 holds the reasoning. This change builds its first part.

## What the system and the libraries offer, checked before building

| Need                      | Checked                                                                                            | Taken                                                                                                                |
| ------------------------- | -------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| The page                  | Expo UI `FieldGroup` with sections (a SwiftUI form on iOS, Material list items on Android), `List` | `FieldGroup`, as the map filter. `List` adds nothing for rows that are all controls                                  |
| A select                  | SwiftUI `Picker` with the menu style, Material `DropdownMenu`, the shared Expo UI `Picker`         | The filter's `usePickerRow`, which is the first two. The shared `Picker` hides its value from VoiceOver              |
| The button in the top bar | Expo Router `Stack.Toolbar`                                                                        | `Stack.Toolbar` on iOS. On Android it takes no label, so an icon button in `headerRight`, as the forms' close button |
| The write                 | The shared device queue                                                                            | A queue entry, as favorites                                                                                          |

Nothing is built by hand.

## Decisions

1. **The page is `FieldGroup` sections** inside the map's `SheetForm`, which is the scrolling container for them on
   both platforms. The picker row is the filter's own, imported from its folder: a move to a shared folder would put
   an eighth module into `src/ui/` or `src/forms/`.
2. **Selects are the filter's menu rows.** Android's settings pattern suggests a dialog with radio buttons for a
   single choice; the app already uses a menu row for the same kind of choice, and one look wins. On purpose.
3. **Labels.** A section "Language" with the row "Emails and notifications". The plan's "Email and notification
   language" does not fit beside its value on a phone. The grade scale and the units stand in a section of their own.
4. **The write joins the device queue** as `users.updateSettings`, in the native app's list only
   (`nativeQueueable`). The PWA sends the same mutator directly and keeps doing so. The optimistic write updates the
   account's synced `user_settings` row; setting a value twice is harmless, so a resend is safe.
5. **The screen is its route file.** It only reads the row and queues a choice; what is drawn is `SettingsForm`,
   which has the stories.

## What a person sees change, and how it moves

| Change                           | Motion                                                                                            |
| -------------------------------- | ------------------------------------------------------------------------------------------------- |
| Settings page appears and leaves | The stack's own push and pop                                                                      |
| A select's menu opens and closes | The system menu's own                                                                             |
| A select's value changes         | iOS: the picker's own change. Android: the supporting text swaps without motion, as in the filter |
| A row is pressed                 | The system's highlight or ripple                                                                  |

No custom motion: every control is the system's.

## Guideline pages read

| Page                                                                                                    | Where the design differs                                    |
| ------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| [HIG: Settings](https://developer.apple.com/design/human-interface-guidelines/settings)                 | Nothing                                                     |
| [HIG: Lists and tables](https://developer.apple.com/design/human-interface-guidelines/lists-and-tables) | Nothing                                                     |
| [Android: Settings](https://developer.android.com/design/ui/mobile/guides/patterns/settings)            | A menu in place of a dialog with radio buttons (decision 2) |
| [Material 3: Lists](https://m3.material.io/components/lists/guidelines)                                 | Nothing                                                     |
