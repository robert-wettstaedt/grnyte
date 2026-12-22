# Native icons

## Why

Every content screen of the app draws icons, and the PWA already names 88 of them. Two lists would drift, so
both apps name icons from one list, and the app draws each platform's own symbol where the list gives one.

## What changes

- `@grnyte/shared/theme/icons` holds the list as plain data: per name the Lucide icon, and optionally an SF
  Symbol and a Material Symbol. A name with an active state is marked `filled` and needs both symbols.
- The PWA's map is typed against the list and tested to draw the Lucide icon the list names.
- The app gets `Icon` (SF Symbol on iOS, Material Symbol as an SVG path on Android, else Lucide), `nativeIcon`
  for native controls, and a generator that writes the Lucide map, the Material paths and the drawables from the
  list. `react-native-svg` becomes a native module of the app.
- The Android tab bar draws its icons through `Icon`. Its own symbol component goes.

The plan is `add-native-app`, design decision 25, reviewed there. This change adds no requirement of its own, so
it carries no spec.

## Out of scope

Own icons (grade donut, topo markers) come with their screens. A filled drawable for native controls comes with
the first control that needs one.
