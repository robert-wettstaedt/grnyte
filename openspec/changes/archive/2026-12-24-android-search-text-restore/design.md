# Design

## Context

The search text is React state in `ExploreProvider` (`map/explore/state.tsx`). A change of the app's language does not
restart the activity (`expo-localization` adds `locale` to the activity's `configChanges`). It draws the screens again:
`start/Screens.tsx` gives `AppStack` the language as its `key`, and `ExploreProvider` sits around it, so the text stays
and `PillField` is created anew with `start` set to it. Today the field then calls `setText` on the native field from
an effect at mount.

`@expo/ui` 58.2.0 registers the handler for `setText` once Compose has composed the field (`rememberTextFieldCore` in
`TextFieldShared.kt`). An effect at mount can run before that, and the call then finds no handler. The promise is not
awaited; a development build logs "No handler registered for AsyncFunction 'setText'" as an unhandled rejection, a
Release build stays silent. On a first start the field appears with no text to put back, which is why this shows only
when the field is created during a search.

## Decisions

1. **The start text is the field's state, not a call.** `PillField` creates `useNativeState(start)` and passes it as
   `value`. Compose reads the text in its first composition, whenever that happens. The form's `TextField.android.tsx`
   holds its text the same way. The effect's `setText` and the `first` ref go; the effect's keyboard listener stays.
   - Rejected: calling `setText` after a delay, as the form field does for the focus. It guesses a time and can still
     lose.
2. **The cursor starts after the text**, as `setText` left it: a second state, `selection`, starts at the text's end.
   Without it a focus that carries no touch position (TalkBack, a hardware keyboard) would type in front of the text.
3. **`setText` and `clear` on the ref stay.** They run on a tap, long after the first composition, and write the same
   states on the native side.

## Risks

- The cause is read from the library's source, not seen on a device. The check on the phone decides, and starts with
  the unfixed app: the fault and the logged rejection are seen first, then gone with the fix.
- No automated test: the app's tests run in Node without a renderer, and the fault is one of timing between React and
  Compose that only a device shows. A renderer for one prop would be new machinery for no evidence.
