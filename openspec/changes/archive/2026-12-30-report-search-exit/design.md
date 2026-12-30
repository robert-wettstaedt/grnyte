# Design

## Context

`SearchRow.tsx` ends the search on `onCancelButtonPress`, which `react-native-screens` sends from the search bar's delegate. On
iOS 27 the X of an `integrated` field with buttons beside it can bypass that delegate (react-native-screens issue 4563,
closed as a fault of the system). The existing patch already listens to the search controller's own dismissal, but reports
only a changed text (upstream pull request 5128). With an empty field nothing arrives.

## Decision

The same listener also sends the missing `onCancelButtonPress`, once per search, when the field is empty. A flag set at the
focus and cleared by the reported X keeps it from being sent twice.

Checked and turned down:

- `toggleCancelButton`: iOS ignores it for this placement (upstream issue 5075).
- `onBlur`: a drag on the list sends it too, and the search goes on after that.
- `placement: 'stacked'`: reports the X, but puts the field into a row of its own.

## Risks

- A dismissal that keeps its text, as below a page that opens, stays unreported on purpose: the search goes on after it.
- The patch has to be judged again with each update of the library. It can go once upstream or iOS reports the X.
