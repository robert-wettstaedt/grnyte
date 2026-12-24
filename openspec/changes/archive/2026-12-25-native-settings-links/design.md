# Design

## What the system and the libraries offer, checked before building

| Need                                        | Checked                                                                                             | Taken                                                                         |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------- |
| Open the app's language page on Android     | `Linking.sendIntent` (takes no data URI, which `APP_LOCALE_SETTINGS` needs), `expo-intent-launcher` | `expo-intent-launcher`                                                        |
| Open the app's notification page on Android | `Linking.sendIntent` with the package extra, `expo-intent-launcher`                                 | `expo-intent-launcher`, the same call as the language page                    |
| Open the app's pages on iOS                 | `Linking.openSettings()`, the `app-settings:notifications` link                                     | Both. iOS has no public link to the language row; it is on the app's own page |
| A row that leads out                        | Expo UI `ListItem` with a trailing icon                                                             | `ListItem`, with the shared icon list's outward arrow                         |

Nothing is built by hand.

## Decisions

1. **The rows say where they lead.** An arrow pointing out stands at the row's end, as rows that leave the app have
   it. VoiceOver gets the hint "Opens the system settings"; on Android the icon carries that label.
2. **The "App" row shows the language now.** On iOS beside the arrow, on Android as the supporting text, as each
   platform's lists do.
3. **A phone without the page falls back** to the app's general settings page.
4. **No list of supported languages is declared** in this change. Android shows the app's language page with what the
   build declares; declaring it belongs to the build configuration.

## What a person sees change, and how it moves

| Change                                            | Motion                                                                                |
| ------------------------------------------------- | ------------------------------------------------------------------------------------- |
| A row is pressed                                  | The system's highlight or ripple                                                      |
| The system settings open                          | The system's own app switch                                                           |
| The app's language changed in the system settings | The system restarts or reconfigures the app; the row shows the new language on return |

No custom motion.

## Open check

On the iOS 27 simulator `Linking.openSettings()` and `app-settings:notifications` bring the Settings app to the front
on the page it was last on, not on the app's page. Whether a real iPhone lands on the app's page is not seen yet.
