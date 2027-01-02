import { router, usePathname } from 'expo-router'
import {
  createContext,
  use,
  useEffect,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type Ref,
  type RefObject,
  type SetStateAction,
} from 'react'
import { Platform, useWindowDimensions } from 'react-native'
import type { ScreenProps } from 'react-native-screens'
import { LinkOpeners } from '../../markdown/LinkOpeners'
import { openPage } from '../../pages/onTab'
import type { Selection } from '../../select/selection'
import type { MapHandle } from '../camera/view'
import {
  ask,
  back,
  close,
  CLOSED,
  endSearch,
  replaced,
  showAgain,
  showResults,
  tap,
  type History,
} from './history/history'
import { useFollowed } from './history/useFollowed'
import type { Kept } from './list/scroll/kept'
import { atMap, HALF, HANDLE, sheetUp, surfaceOf, type Surface } from './surface'
import { IDLE, leave, next, settle, stand, type Aside, type FormPath } from './turn'

interface Places {
  /** The height the sheet rests at or is on its way to, by index. */
  aim: number
  /** Whether the open place is on its way in, or there, until it starts to leave. What makes room for it moves with it:
   *  started before, it would freeze halfway while the phone builds the sheet. */
  arrived: boolean
  /** Leaves the open place, or the visit with this `id`. */
  back: (id?: number) => void
  /** Whether the open place takes the tab bar's room. */
  barHidden: boolean
  close: () => void
  /** Closes one of the map's own sheets. */
  closeSheet: () => void
  /** Ends the search: its results go, a place stays. */
  endSearch: () => void
  /** Opens one of the map's own sheets or a page. The place's sheet leaves first and comes back after it. */
  goTo: (aside: Aside) => void
  /** The height of the open place's header with the handle above it: all the sheet shows at its lowest. */
  header: number
  history: History
  /** Whether only the header shows. iOS does not say when its sheet leaves there, so for that one this stays false. */
  lowered: boolean
  /** Set by the map: where it looks now. */
  map: RefObject<MapHandle | null>
  /** Moves the sheet to a height, by index. */
  moveTo: (index: number) => void
  /** Told when the sheet starts on its way up. */
  onRise: () => void
  /** Opens a place from a list, a link or its parent's row: the map moves to it. `uuid`: the row's own id, of a place made
   *  on this device just now. */
  open: (key: string, uuid?: string) => void
  /** The visits whose description is open. */
  opened: RefObject<Set<number>>
  /** Opens a form about the open place. iOS draws the place's sheet over every page: there it leaves first and comes back after. */
  openForm: (form: FormPath) => void
  /** After a merge: the place `to` stands wherever `from` did. */
  replaced: (from: string, to: string) => void
  /** The height the sheet rests at, by index. */
  rest: number
  /** How far down each visit's list was left. */
  scrolls: RefObject<Map<number, Kept>>
  /** The Search key: the results become the first step, and the map may move to them. */
  search: () => void
  /** Puts a list into select mode, ticks its rows, or ends it with nothing. */
  select: Dispatch<SetStateAction<Selection | undefined>>
  /** The list in select mode. Here, not on the place's page: iOS takes that away while the move page is open. */
  selection: Selection | undefined
  setHeader: (height: number) => void
  setMoving: (moving: boolean) => void
  setRest: (index: number) => void
  /** Told by the stacks each time what they show has finished moving. */
  settled: () => void
  setUp: (up: boolean) => void
  sheet: RefObject<null | SheetCommands>
  showAgain: () => void
  /** Leaves the page in front for the map, with this place open on it. */
  showOnMap: (key: string, uuid?: string) => void
  /** The field took the focus. */
  startTyping: () => void
  /** Where a place shows in this window. */
  surface: Surface
  /** Opens a place by its marker. */
  tap: (key: string) => void
  /** Whether a search is being typed: from the field's focus until a result, the Search key or the way out. The search
   *  list covers the map then. Not the focus, which a drag on the list takes away. */
  typing: boolean
  /** Whether the sheet's route is in the stack. */
  up: boolean
  /** Whether it should be. */
  wanted: boolean
}
type SheetCommands = NonNullable<ScreenProps['sheetRef']> extends Ref<infer Commands> ? Commands : never

const PlacesContext = createContext<null | Places>(null)

/** The places open on the map, for the map and for what shows them. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules are the tests of history, surface and turn
export function PlacesProvider({ children }: { children: ReactNode }) {
  const [history, setHistory] = useState(CLOSED)
  const [aim, setAim] = useState(HALF)
  const [header, setHeader] = useState(72)
  const [moving, setMoving] = useState(false)
  const [rest, setRest] = useState(HALF)
  const [risen, setRisen] = useState(false)
  const [selection, select] = useState<Selection>()
  const [told, setTurn] = useState(IDLE)
  const [typing, setTyping] = useState(false)
  const [up, setUp] = useState(false)
  const map = useRef<MapHandle | null>(null)
  const opened = useRef(new Set<number>())
  const scrolls = useRef(new Map<number, Kept>())
  const sheet = useRef<null | SheetCommands>(null)
  const path = usePathname()
  const surface = surfaceOf(useWindowDimensions())
  const open = history.visits.length > 0
  // A place made on this device gets another number with its upload: its visit follows, also while no page shows it.
  const followed = useFollowed(history)
  if (followed !== history) setHistory(followed)
  // Another place in front, or none, ends selecting.
  if (selection && selection.visit !== followed.visits[followed.visits.length - 1]?.id) select(undefined)
  // Once the closed sheet is on its way out: the next place starts at half again.
  const gone = !open && !up
  if (gone && (rest !== HALF || aim !== HALF)) {
    setAim(HALF)
    setRest(HALF)
  }
  // A sheet that went before it could move, as on the way here from another tab: the next one starts there.
  if (!up && rest !== aim) setRest(aim)
  // Not taken back while one of the map's own sheets has its turn.
  if (gone && risen) setRisen(false)
  const arrived = surface === 'sheet' ? risen : open
  /** Where the handle is the app's own, above the header. */
  const handled = Platform.OS === 'android' || surface === 'card'
  const turn = stand(told, { os: Platform.OS, path, up })
  if (turn !== told) setTurn(turn)
  const coming = next(turn)
  useEffect(() => {
    if (coming != null) router.navigate(coming)
  }, [coming])

  /** Opened while a search is typed, a place is a result: the list stays below it, and the typing ends. */
  function openWith(add: typeof ask, key: string, uuid?: string) {
    const view = map.current?.view()
    setHistory((now) => add(typing ? showResults(now, false) : now, key, view, uuid))
    // Lowered or full before the search, it would hide what was asked for.
    if (typing) moveTo(HALF)
    setTyping(false)
  }

  function moveTo(index: number) {
    // Without its sheet, as while one of the map's own takes its place, it comes back at that height.
    if (surface !== 'sheet' || !up) return restAt(index)
    setAim(index)
    sheet.current?.selectDetent(index)
  }

  function restAt(index: number) {
    setAim(index)
    setRest(index)
  }

  function showOnMap(key: string, uuid?: string) {
    openWith(ask, key, uuid)
    // As the last place was left, lowered or full, its sheet would hide the place or the map.
    moveTo(HALF)
    // Not `navigate`: over a page in that tab it would put a second map.
    router.dismissTo('/explore')
  }

  return (
    <PlacesContext
      value={{
        aim,
        arrived,
        back: (id) => setHistory((now) => back(now, id)),
        barHidden: (arrived || typing) && surface !== 'panel' && atMap(path),
        close: () => setHistory(close),
        closeSheet: () => {
          setTurn((now) => leave(now, Platform.OS))
          router.back()
        },
        endSearch: () => {
          setTyping(false)
          setHistory(endSearch)
        },
        goTo: (aside) => setTurn((now) => ({ ...now, aside })),
        header: header + (handled ? HANDLE : 0),
        history,
        lowered: handled && rest === 0 && !moving,
        map,
        moveTo,
        onRise: () => setRisen(true),
        open: (key, uuid) => openWith(ask, key, uuid),
        opened,
        openForm: (form) =>
          Platform.OS === 'ios' && up ? setTurn((now) => ({ ...now, aside: form })) : router.navigate(form),
        replaced: (from, to) => setHistory((now) => replaced(now, from, to)),
        rest,
        scrolls,
        search: () => {
          setTyping(false)
          setHistory((now) => showResults(now, true))
          moveTo(HALF)
        },
        select,
        selection,
        setHeader,
        setMoving,
        setRest: restAt,
        settled: () => setTurn(settle),
        setUp: (now) => {
          setUp(now)
          if (!now) setTurn((turn) => leave(turn, Platform.OS))
        },
        sheet,
        showAgain: () => {
          setHistory(showAgain)
          // Full, the sheet hides what it is to show.
          if (surface === 'sheet' && rest > HALF) sheet.current?.selectDetent(HALF)
        },
        showOnMap,
        startTyping: () => setTyping(true),
        surface,
        tap: (key) => openWith(tap, key),
        typing,
        up,
        wanted:
          open && !typing && turn.aside == null && !turn.leaving && sheetUp({ os: Platform.OS, path, surface, up }),
      }}
    >
      {/* A link in somebody's text: a place shows on the map, unless what draws the text opens it itself. */}
      <LinkOpeners value={{ page: openPage, place: showOnMap }}>{children}</LinkOpeners>
    </PlacesContext>
  )
}

/** Whether an open place has the tab bar's room. */
export const useBarHidden = () => use(PlacesContext)?.barHidden ?? false

export function usePlacesOpen(): Places {
  const places = use(PlacesContext)
  if (places == null) throw new Error('not on the map')
  return places
}

export const useShowOnMap = (): ((key: string, uuid?: string) => void) => usePlacesOpen().showOnMap
