# Tasks

Native paths are under `apps/native/src/`.

## 1. The effect

- [x] 1.1 Record a tap on a link row and on an ascent row as they are, on both systems. Verify: the cause for each is written into `design.md`.
- [x] 1.2 Create `usePressEffect`, `PressGround`, `PressableRow` and `LINK_ROOM` in `ui/press/`, with stories of rows in a group and of a link. Verify: in the story a quick tap, a hold and a scroll behave as the spec says, on both systems.

## 2. The rows

- [x] 2.1 Rows of one `Pressable`: `LinkRow`, `SeeAllRow`, `DrawRow`, `CoordinatesRow`, `ResultRow`, `RecentList` (the search, not its buttons), `TopoRouteRow`, `ChangesRow`, `PlaceItem`. Remove their own press state. Verify: `grep` finds none left.
- [x] 2.2 `ToggleRow` and `EditEntry` with the hook and the ground. Verify: a tap shows the effect while either opens and while a `ToggleRow` closes, also beside its content, and a press on a name or a photo in an ascent row leaves the row dark.
- [x] 2.3 Links and words that stand alone: `NameLine`, `FeedEntry` (its sentence), `ChangeValue`, `AscentRow` (the name), `CreditsSheet`, `DistanceLine`, `CollapsibleMarkdown`. Verify: their stories look the same as before while nothing is pressed.
- [x] 2.4 Name the shared effect in `apps/native/AGENTS.md`.

## 3. Check in the app

- [x] 3.1 A first look on iPhone and Android for the maintainer, with a recording.
- [x] 3.2 Every row of the issue's table recorded with a short tap on iPhone, and on Android one of each way a row is built, with reduced motion too, checked against the table in `design.md`; a scroll and a press on an inner link.
- [x] 3.3 Light and dark, English and German, largest text, accessibility tree and TalkBack.
- [x] 3.4 Over the touched paths: prettier, eslint, vitest, typecheck, `lint:unused`, `lint:duplication`, `lint:health`.
