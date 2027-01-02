import { FlashList } from '@shopify/flash-list'
import { HeaderHeightContext } from 'expo-router/react-navigation'
import { use, useEffect, useState } from 'react'
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { rowCount } from '../loading/row/rowCount'
import { SectionHeading } from '../route/section/SectionHeading'
import { useGroupColors } from '../ui/group'
import { Stepped } from '../ui/motion/step/Stepped'
import { useStep } from '../ui/motion/step/useStep'
import { ContentNotice } from '../ui/notice/ContentNotice'
import { SearchNotice } from '../ui/notice/SearchNotice'
import { NameSearch } from '../ui/search/NameSearch'
import { keyOf, type Crumb, type PickerItem } from './item'
import { backStep } from './path/back'
import { PathLine } from './path/PathLine'
import { useBackUp } from './path/useBackUp'
import { PickerIntro } from './PickerIntro'
import { cellsOf, loadingCells, type Cell } from './rows/cells'
import { PickerRow } from './rows/PickerRow'
import { usePlaced } from './rows/usePlaced'
import { useFollow } from './search/useFollow'

export interface PlacePickerProps {
  /** How much of the bottom a bar of the caller covers, the system's bar included: the list ends above it. */
  covered?: number
  /** What an empty level says. A search without a match says its own words. */
  emptyLabel: string
  /** A line above the rows of a level: what the pick is for. A search leaves it out. */
  intro?: string
  /** The rows of this `query` and level, never the former one's: the first order that shows is kept. */
  items: PickerItem[]
  /** A part of the path was pressed, or Android's back: show that level. `path` shows only with it. */
  onJump?: (crumb: Crumb) => void
  /** A row that opens was pressed: show what lies in it, and empty `query`. */
  onOpen?: (item: PickerItem) => void
  onPick?: (item: PickerItem) => void
  /** Every change of the search field's text, untrimmed. Left out, there is no field. */
  onSearch?: (text: string) => void
  /** The region first, the level that shows last. Left out, there are no levels. */
  path?: Crumb[]
  /** Listed first, under `pinnedLabel`. Given together with `items`: a group that arrives later moves what shows. */
  pinned?: PickerItem[]
  pinnedLabel?: string
  /** Says what the field searches. */
  placeholder: string
  /** The search text as the field reported it. The field follows a text the caller sets itself. */
  query: string
  /** Both lists are whole: until then an empty list is loading, not empty. The caller's `LoadingScreen` says so. */
  settled: boolean
}

/** As long as a take may stay: the step's spring has come to rest by then. */
const STEPPED_MS = 500
/** What a row is at least, for the count of loading rows. */
const ROW = 64

/** One level of the guidebook, or the matches of a search, to pick a place from or to open one. It holds no data: the
 *  caller gives the rows and hears what was pressed. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function PlacePicker({
  covered,
  emptyLabel,
  intro,
  items,
  onJump,
  onOpen,
  onPick,
  onSearch,
  path,
  pinned = [],
  pinnedLabel,
  placeholder,
  query,
  settled,
}: PlacePickerProps) {
  const { page } = useGroupColors()
  const { height } = useWindowDimensions()
  const bars = useSafeAreaInsets()
  const header = use(HeaderHeightContext) ?? 0
  const text = query.trim()
  const searching = text !== ''
  const here = path?.[path.length - 1]
  const level = here ? keyOf(here) : ''
  const trail = path && onJump && !searching ? path : undefined

  const { field, search } = useFollow(query, onSearch)

  const { drop, motion, take } = useStep(undefined, 'x')
  // A take holds until the next one: without this a level the caller sets later would step too.
  useEffect(() => {
    const timer = setTimeout(drop, STEPPED_MS)
    return () => clearTimeout(timer)
  }, [drop, level])
  const up = (crumb: Crumb) => {
    take('previous')
    onJump?.(crumb)
  }
  useBackUp(() => {
    const step = backStep(query, onJump && path)
    if (step === 'search') field.current?.end()
    else if (step) up(step)
    return step != null
  })

  const lists = usePlaced(`${level}\n${text}`, pinned, items)

  const empty = items.length === 0 && pinned.length === 0
  const loading = !settled && empty
  const none = settled && empty
  const cells = loading ? loadingCells(rowCount(undefined, ROW, height)) : cellsOf({ ...lists, pinnedLabel })
  const press = (item: PickerItem) => {
    if (!item.openable) return onPick?.(item)
    take('next')
    // The keyboard of a search would cover the level that opens.
    field.current?.blur()
    onOpen?.(item)
  }
  // Apple's search field is in the title bar, which a list goes under by itself. What stands above the list does not.
  const under = Platform.OS === 'ios' && trail != null
  // iOS adds the room of its bars by itself, but not under a path line, and never at the sides.
  const bySystem = Platform.OS === 'ios' && !under ? bars.bottom : 0
  const end = Math.max((covered ?? bars.bottom) - bySystem, 0)
  const sides = { paddingLeft: bars.left, paddingRight: bars.right }
  // The notice stands in the middle of what shows. iOS counts the bars it adds itself into `flexGrow`.
  const [tall, setTall] = useState(0)
  const room = Platform.OS === 'ios' && !under ? { minHeight: tall - header - bars.bottom } : { flexGrow: 1 }

  return (
    <View style={{ backgroundColor: page, flex: 1 }}>
      {onSearch && (
        <NameSearch label={placeholder} onSearch={search} placeholder={placeholder} ref={field} start={query} />
      )}
      {trail && (
        <View style={[sides, under && { paddingTop: header }]}>
          <PathLine onJump={up} path={trail} />
        </View>
      )}
      <Stepped id={level} motion={motion} style={{ flex: 1 }}>
        {none ? (
          <ScrollView
            contentContainerStyle={[sides, { paddingBottom: end }, !searching && room]}
            contentInsetAdjustmentBehavior={under ? 'never' : 'automatic'}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            nestedScrollEnabled
            onLayout={({ nativeEvent }) => setTall(nativeEvent.layout.height)}
          >
            {searching ? (
              <SearchNotice announce query={text} />
            ) : (
              <ContentNotice announce description={emptyLabel} icon="mountain" testID="pickerEmpty" />
            )}
          </ScrollView>
        ) : (
          <FlashList
            contentContainerStyle={{ ...sides, paddingBottom: 24 + end, paddingTop: trail ? 0 : 16 }}
            contentInsetAdjustmentBehavior={under ? 'never' : 'automatic'}
            data={cells}
            getItemType={({ type }) => type}
            // Another search text is another list: it starts at its top.
            key={text}
            keyboardDismissMode="on-drag"
            keyboardShouldPersistTaps="handled"
            keyExtractor={({ key }) => key}
            ListHeaderComponent={intro != null && !searching ? <PickerIntro text={intro} /> : undefined}
            nestedScrollEnabled
            renderItem={({ item: cell }: { item: Cell }) =>
              cell.type === 'heading' ? (
                <SectionHeading title={cell.title} />
              ) : (
                <PickerRow
                  apart={cell.apart}
                  first={cell.first}
                  item={cell.item}
                  key={cell.key}
                  last={cell.last}
                  onPress={cell.item && (() => press(cell.item!))}
                />
              )
            }
            scrollIndicatorInsets={{ bottom: end }}
            testID="picker"
          />
        )}
      </Stepped>
    </View>
  )
}
