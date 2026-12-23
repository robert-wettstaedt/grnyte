# Native screen gaps

## Why

The guidebook screens place entries (Edit, Log ascent, Report) whose own screens come with later changes. Until
then such an entry says so to a tester, and no production release goes out while one is left.

## What changes

- `apps/native/src/ui/gaps.ts` lists the names of the screens not built yet: the gaps table of design decision 32.
- `notYet(name)` takes only a name from that list and shows the toast "Not built yet". Once a later change deletes
  its name, every call still using it fails the type check.
- `scripts/ci/native-gaps.mjs` fails and names the gaps while the list is not empty.

The plan is `add-native-app`, design decision 32, with its `interface/screen-building-blocks` spec, reviewed there.
This change adds no requirement of its own, so it carries no spec.

## Decisions left open by the plan

- **The notice is the app's toast** (#1270), of the kind that carries no mark, since nothing failed.
- **The names are those of the more menu's entries** (#1325) where both have one, so a menu passes its entry on.
- **The list is a file of its own without imports**, so the release check reads it in plain Node.
- **The check takes no argument.** It always refuses while a gap is left, and the workflow runs it for a production
  release only. A tester build does not run it.

## Out of scope

The step in `.github/workflows/release-app.yml`: the file comes with #1304. The calls: they come with the screens
that hold the entries. Showing the German text in the app (#1301).
