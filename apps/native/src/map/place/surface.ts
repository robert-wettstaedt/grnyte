import { TABS } from '../../shell/tabs'
import { windowSize } from '../../shell/windowSize'

/** The heights a sheet rests at, by index: its header alone, half, full. */
export const HALF = 1
export const FULL = 2
export const PANEL_WIDTH = 380
/** Android's search field in the map's width, and the list below it: Material's widest search bar, with its margin inside. */
export const FIELD = { alignSelf: 'center', maxWidth: 720, paddingHorizontal: 12, width: '100%' } as const
/** Of the panel where a phone is held sideways. */
export const CARD_WIDTH = 340
/** The drag handle, above the header. On a sheet iOS lays its own over the header. */
export const HANDLE = 24
/** Between the panel and the edges of the window. */
export const PANEL_GAP = 8

/** Where an open place shows: in a sheet from the bottom, in the same at the side of a window too low for one (a phone
 *  held sideways), or in a panel beside the map. */
export type Surface = 'card' | 'panel' | 'sheet'

interface Window {
  bottom: number
  height: number
  left: number
  top: number
}

export function surfaceOf(window: { height: number; width: number }): Surface {
  const { height, width } = windowSize(window)
  return height === 'compact' ? 'card' : width === 'compact' ? 'sheet' : 'panel'
}

/** Whether it stands clear of the bottom edge. As in Apple Maps the card does; Material's sheets stand on it. */
export const floats = (surface: Surface, os: string) => surface === 'panel' || (surface === 'card' && os === 'ios')

// A topo's page is pushed over everything, the map included.
const ELSEWHERE = [...TABS.map(({ href }) => href).filter((href) => href !== '/explore'), '/blocks']

/** Whether `path` is a form's, such as `/areas/7/edit`, `/areas/7/merge` or `/blocks/7/location`, or a later page of one. */
export const isForm = (path: string) =>
  path
    .split('/')
    .slice(2)
    .some((part) => part === 'add' || part === 'edit' || part === 'location' || part === 'merge' || part === 'move')

/** Whether `path` is the map, or something over it. */
export function atMap(path: string): boolean {
  if (isForm(path)) return true
  if (path.startsWith('/explore/')) return path === '/explore/place'
  return !ELSEWHERE.some((href) => path === href || path.startsWith(`${href}/`))
}

/** Whether the map or an open place is in front at `path`, with nothing over them. */
export const mapInFront = (path: string) => path === '/explore' || path === '/explore/place'

/** Whether the map itself shows at `path`: the tab, an open place and the map's own sheets. Not a full page over it. */
export const mapInView = (path: string) => mapInFront(path) || path.startsWith('/map-')

/** Whether a map to pick a spot on shows at `path`, below its own sheets too: a block's, or the parking form's pages. */
export const spotMap = (path: string) =>
  /^\/blocks\/[^/]+\/(edit\/(location|layers|credits)|location(\/(layers|credits))?)$/.test(path) ||
  /^\/areas\/[^/]+\/parking\/edit(\/(path|layers|credits))?$/.test(path)

/** Whether the reader's position is read at `path`: a map shows it, a route's page the distance. */
export const locating = (path: string) => mapInView(path) || spotMap(path) || /^\/\w+\/routes\/[^/]+$/.test(path)

/** Whether the sheet of an open place may stand at `path`. iOS draws it over every tab and page, so there it has to go.
 *  Android hides one that is `up` by itself, but brings none up there. One sheet at a time: the map's own take its place. */
export function sheetUp({
  os,
  path,
  surface,
  up,
}: {
  os: string
  path: string
  surface: Surface
  up: boolean
}): boolean {
  // On iOS a form that a link opened over it would go with it, and one that came up later would cover the form.
  if (isForm(path) && (os === 'ios' || surface === 'sheet')) return up
  if (surface !== 'sheet') return false
  if (os !== 'ios' && up) return true
  return atMap(path) && !path.startsWith('/map-')
}

/** iOS measures a sheet's heights between the safe areas, and lets it reach below. Android measures the window. */
const room = ({ bottom, height, top }: Window, os: string) =>
  os === 'ios' ? { below: bottom, full: height - top - bottom } : { below: 0, full: height }

/** The share of the full height at which a header this tall shows alone. Heights out of order stop the app. */
export const lowest = (header: number, window: Window, os: string) =>
  Math.min((header + window.bottom - room(window, os).below) / room(window, os).full, 0.5)

/** Whether iOS draws a sheet this tall solid, not as glass: from about midway between half and full, as measured on iOS 27. */
export const turnsSolid = (sheet: number, { height, top }: Pick<Window, 'height' | 'top'>) =>
  sheet > (height - top) * 0.75

/** What an open place covers of the map. A sheet at full height counts as at half: nobody sees the map then. */
export function coveredBy(
  { header, rest, surface, window }: { header: number; rest: number; surface: Surface; window: Window },
  os: string,
): { bottom: number; left: number } {
  if (surface !== 'sheet')
    return {
      bottom: 0,
      left: surface === 'card' ? Math.max(window.left, PANEL_GAP) + CARD_WIDTH : window.left + PANEL_GAP + PANEL_WIDTH,
    }
  const { below, full } = room(window, os)
  return { bottom: rest < HALF ? header + window.bottom : full / 2 + below, left: 0 }
}
