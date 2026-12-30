# Tasks

## 1. Reproduce

- [x] 1.1 See the stuck search on an iPhone simulator without the fix, and write the steps on #1880.

## 2. Fix

- [x] 2.1 The patch reports the end of the search. No unit test reaches native code: 1.1 is the red run, 3.1 the green one.

## 3. Check it

- [x] 3.1 iPhone with a new build: the X with an empty field, with text after a drag, with sent results and with nothing
      found; after the app was in the background; from a tab left right after the focus; the field again right after the X.
- [x] 3.2 iPad, whose field has no X: hiding the keyboard ends the search, and a recent search that is picked, which keeps its text.
- [x] 3.3 Dark, German, largest text and landscape once each. The accessibility tree has the X.
- [x] 3.4 `EmojiList` and `NameSearch` keep their way out after a drag.
- [x] 3.5 Prettier over the touched files, and `openspec validate`.
- [x] 3.6 Android: the search opens and closes as before, empty and with text, also after a drag. Its arrow is labelled.
