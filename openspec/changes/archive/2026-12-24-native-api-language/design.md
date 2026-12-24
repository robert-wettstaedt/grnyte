# Design

## Context

`add-native-app` decision 13 and its apply note P35 hold the reasoning.

## Decisions

1. **The language is read per call**, from a function `createApi` is given (`getLocale` of the app's Paraglide
   runtime). The system's language for the app can change while it runs, and a value read once at start would go stale.
2. **Nothing is built by hand**: `fetch` sends the header, and the server's existing strategy reads it.
