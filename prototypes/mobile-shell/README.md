# Mobile shell prototype

A throwaway Expo SDK 58 app that tested the native app's shell and guidebook building blocks before
they were planned (#1264, `openspec/changes/add-native-app`). The plan's "Proven in the prototype"
notes cite files here. It is reference code, not the app: never built in CI, not linted, formatted
or type-checked by the root tooling, and not part of any workspace.

What it probes, by route under `src/app/explore/`:

- `place/[id]`, `sheet`, Option B: the map sheet options (design decision 14).
- `place/list/[kind]`: Core `SectionList`, Legend List and FlashList with 2,000 routes (decision 29).
- `place/bar/[mode]`: the sibling pill and its motion in the sheet (decision 26).
- `place/md`: the PWA's remark pipeline under Hermes (decision 30).
- `place/routes`: search, sort and filter per platform (decision 36).
- `route/[id]`: the route pill as the iOS tab bar's bottom accessory, with `minimizeBehavior`
  switched on while it shows (decisions 12 and 26).
- `markers`: the shared map markers, outlines and fades in MapLibre, with Skia donuts (#1364,
  `probe-results/markers.md`).

`probe-results/` holds the screenshots and the Android frame-statistics script.

## Run it

```bash
cd prototypes/mobile-shell
npm install
npx @inlang/paraglide-js compile --project ./i18n/project.inlang --outdir ./src/paraglide
node scripts/gen-probe-images.mjs   # the list probe's 150 stand-in thumbnails
npx expo run:ios      # or: npx expo run:android
```

`ios/`, `android/`, `src/paraglide/`, `assets/probe/` and `src/shell/listProbe/images.ts` are
generated and not committed. The generator converts to JPEG with macOS `sips`, as the measured run
used JPEGs; elsewhere it writes PNGs. Use Release builds
(`--configuration Release`, `--variant release`) for any timing.
