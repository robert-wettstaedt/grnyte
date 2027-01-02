import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { dirname, join, sep } from 'node:path'
import { expect, test } from 'vitest'

// They provide or offer and draw nothing themselves, or need a stack or the account's database, which Storybook does not have.
const NO_LOOK = [
  join('ascents', 'screen', 'AscentLink.tsx'),
  join('ascents', 'screen', 'AscentsScreen.tsx'),
  join('feed', 'page', 'FeedScreen.tsx'),
  join('inbox', 'data', 'AppBadge.tsx'),
  join('inbox', 'page', 'InboxScreen.tsx'),
  join('inbox', 'way', 'InboxButton.tsx'),
  join('feed', 'change', 'topo', 'WithTopos.tsx'),
  join('map', 'explore', 'results', 'SearchCover.tsx'),
  join('map', 'explore', 'results', 'SearchList.tsx'),
  join('map', 'explore', 'search', 'SearchRow.tsx'),
  join('map', 'layers', 'credits', 'CreditsPage.tsx'),
  join('map', 'layers', 'LayersPage.tsx'),
  join('map', 'location', 'read', 'LocationProvider.tsx'),
  join('map', 'place', 'body', 'coordinates', 'PlaceCoordinates.tsx'),
  join('map', 'place', 'body', 'PlaceActions.tsx'),
  join('map', 'place', 'body', 'PlaceDistance.tsx'),
  join('map', 'place', 'body', 'PlacePage.tsx'),
  join('map', 'place', 'list', 'PlaceCell.tsx'),
  join('map', 'place', 'panel', 'PlacePanel.tsx'),
  join('map', 'place', 'PlaceStack.tsx'),
  join('map', 'place', 'sheet', 'PlaceSheetStack.tsx'),
  join('map', 'sheet', 'SheetBar.tsx'),
  join('map', 'sheet', 'SheetForm.tsx'),
  join('map', 'sheet', 'SheetPage.tsx'),
  join('map', 'sheet', 'SheetStack.tsx'),
  join('map', 'ZoomActions.tsx'),
  join('markdown', 'names', 'WithReferences.tsx'),
  join('person', 'PersonGate.tsx'),
  join('person', 'PersonProjects.tsx'),
  join('person', 'PersonScreen.tsx'),
  join('person', 'ProfileBody.tsx'),
  join('profile', 'projects', 'ProjectListPage.tsx'),
  join('profile', 'routes', 'list', 'RouteListPage.tsx'),
  join('route', 'page', 'ascents', 'RouteAscents.tsx'),
  join('route', 'page', 'foot', 'PageFoot.tsx'),
  join('route', 'page', 'media', 'RouteLists.tsx'),
  join('route', 'page', 'media', 'RouteMedia.tsx'),
  join('route', 'page', 'RouteActions.tsx'),
  join('route', 'page', 'RouteBar.tsx'),
  join('route', 'page', 'RouteScreen.tsx'),
  join('siblings', 'TabAccessory.tsx'),
  join('start', 'SignedIn.tsx'),
  join('start', 'splash', 'SplashExit.tsx'),
  join('ui', 'pill', 'screen', 'AppOffers.tsx'),
  join('ui', 'pill', 'screen', 'FocusedScreen.tsx'),
  join('ui', 'pill', 'upload', 'UploadProgress.tsx'),
  join('ui', 'search', 'NameSearch.tsx'),
]

// They draw with Expo Router's stack, which needs a route file: the app shows their states instead.
const ROUTE_ONLY = [
  join('areas', 'form', 'add', 'NewAreaDescription.tsx'),
  join('areas', 'form', 'add', 'NewAreaScreen.tsx'),
  join('areas', 'form', 'add', 'NewAreaSteps.tsx'),
  join('areas', 'form', 'AreaScreen.tsx'),
  join('areas', 'form', 'AreaSteps.tsx'),
  join('areas', 'parking', 'ParkingSteps.tsx'),
  join('areas', 'parking', 'PathStep.tsx'),
  join('areas', 'parking', 'PlaceStep.tsx'),
  join('ascents', 'form', 'AscentEditSteps.tsx'),
  join('ascents', 'form', 'AscentNotes.tsx'),
  join('ascents', 'form', 'AscentScreen.tsx'),
  join('ascents', 'form', 'AscentSteps.tsx'),
  join('blocks', 'form', 'BlockMove.tsx'),
  join('blocks', 'form', 'BlockScreen.tsx'),
  join('blocks', 'form', 'BlockSteps.tsx'),
  join('blocks', 'form', 'location', 'LocationMap.tsx'),
  join('blocks', 'form', 'location', 'LocationStep.tsx'),
  join('forms', 'actions', 'FormBar.android.tsx'),
  join('forms', 'actions', 'FormBar.tsx'),
  join('forms', 'edit', 'EditDescription.tsx'),
  join('forms', 'edit', 'EditScreen.tsx'),
  join('forms', 'edit', 'EditSteps.tsx'),
  join('forms', 'fields', 'page', 'StepBar.tsx'),
  join('forms', 'fields', 'page', 'TextStep.tsx'),
  join('forms', 'FormScreen.tsx'),
  join('forms', 'row', 'EditNotice.tsx'),
  join('forms', 'row', 'FormNotice.tsx'),
  join('forms', 'row', 'FormWaiting.tsx'),
  join('map', 'picker', 'PickerPage.tsx'),
  join('map', 'picker', 'SpotPage.tsx'),
  join('move', 'MoveScreen.tsx'),
  join('merge', 'steps', 'ConfirmStep.tsx'),
  join('merge', 'steps', 'KeepStep.tsx'),
  join('merge', 'MergeSteps.tsx'),
  join('merge', 'steps', 'PickStep.tsx'),
  join('route', 'form', 'RouteScreen.tsx'),
  join('route', 'form', 'RouteSteps.tsx'),
  join('route', 'form', 'steps', 'RouteDescription.tsx'),
  join('route', 'form', 'steps', 'RouteFirstAscensionists.tsx'),
  join('route', 'form', 'steps', 'RouteTags.tsx'),
  join('route', 'page', 'header', 'RouteHeader.android.tsx'),
  join('route', 'page', 'header', 'RouteHeader.tsx'),
  join('settings', 'SettingsButton.android.tsx'),
  join('settings', 'SettingsButton.tsx'),
  join('start', 'SignedOutStack.tsx'),
]

const src = import.meta.dirname
const modules = (readdirSync(src, { recursive: true }) as string[]).filter((file) => /(?<!\.test)\.tsx?$/.test(file))
const imports = modules.flatMap((from) =>
  [...readFileSync(join(src, from), 'utf8').matchAll(/(?:from |import\()'(\.[^']+)'/g)].map(([, path]) => ({
    from,
    to: join(dirname(from), path),
  })),
)

/** It has a story, or only its own folder imports it and one of those modules is shown. */
const isShown = (file: string, seen: string[] = []): boolean => {
  const name = file.replace(/(\.\w+)?\.tsx?$/, '')
  if (existsSync(join(src, `${name}.stories.tsx`))) return true
  const importers = imports.filter(({ to }) => to === name).map(({ from }) => from)
  return (
    importers.every((from) => dirname(from) === dirname(file)) &&
    importers.some((from) => !seen.includes(from) && isShown(from, [...seen, file]))
  )
}

test('every component outside src/app and src/temp has a story beside it, or is a part of one in its folder', () => {
  const missing = modules.filter(
    (file) =>
      !['app', 'temp'].includes(file.split(sep)[0]) &&
      !NO_LOOK.includes(file) &&
      !ROUTE_ONLY.includes(file) &&
      /(^|[\\/])[A-Z][^\\/.]*\.tsx$/.test(file) &&
      !isShown(file),
  )
  expect(missing).toEqual([])
})
