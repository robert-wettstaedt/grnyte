# Tasks

Starts once `native-profile-numbers` and the ascent row's avatar (#1334) are there.

## 1. The page

- [x] 1.1 Move `Avatar` to `src/profile/` and give it a `size`, with a story per size. The ascent row uses it unchanged.
- [x] 1.2 Create `src/settings/useGradeScale.ts`, the grade scale from the device, in place of the query in
      `SearchList.tsx` and `useFilterOptions.ts`. - Apply note: it answers `undefined` until the row is read, and the map's filter keeps its Font fallback. The
      profile counts the grade as arriving until both the scale and the grades are read, or a Font grade flashes.
- [x] 1.3 The message key `profile_notAvailable`, what a screen reader hears for a dash, in `en.json` and `de.json`.
- [x] 1.4 Create `src/profile/header/ArrivingText.tsx` with stories: arriving, arrived, changing, a long text at the largest
      text size. - Apply note: the fade is `fadeIn` of `useLayoutMotion()`, which follows the reduced motion setting while
      the app runs.
- [x] 1.5 Create `src/profile/header/ProfileHeader.tsx` with stories: loaded, loading, nothing logged, offline, a long name,
      compact height.
- [x] 1.6 Create `(tabs)/profile/debug.tsx` with the debug screen, the push card and sign-out. `(tabs)/profile/index.tsx`
      becomes the profile with the row that opens it. Remove the numbers' line from the debug screen.

## 2. Check it

- [x] 2.1 First screenshots for iPhone and Android to the user, before the review.
- [x] 2.2 `/grnyte-verify-native`: phone and tablet, each upright and in landscape, light and dark, English and German,
      the largest text, VoiceOver's tree and TalkBack, and a recording of the fades with and without reduced motion.
- [x] 2.3 Drive the spec's scenarios: offline after a sync, offline before the first full sync, the connection returns.
      A test and a story cover nothing logged yet and an ascent logged offline; #1551 drives both on a device.
- [x] 2.4 Compare with the PWA's profile header and list every difference as fixed, on purpose or open. On purpose: the
      settings button is in the title bar, the labels are not in capitals, the avatar is the app's tinted disc, each number
      stands on a tile, and in landscape the avatar stands beside the rest. Open: the first ascensionist name below the
      username.
- [x] 2.5 `apps/native/AGENTS.md`: what the page adds to `src/profile/`. Prettier, eslint, vitest, the typecheck,
      `lint:unused`, `lint:duplication`, `lint:health`.

## Discovered

- [ ] [later] #1563 The web shows the person's first ascensionist name below the username.
- [ ] [later] #1551 Drive on a device: nothing logged yet, and an ascent logged offline counts at once.
