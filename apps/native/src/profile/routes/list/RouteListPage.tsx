import { Stack, useIsFocused } from 'expo-router'
import type { ReactNode } from 'react'
import { useWindowDimensions } from 'react-native'
import { SafeAreaProvider } from 'react-native-safe-area-context'
import { LoadingScreen } from '../../../loading/screen/LoadingScreen'
import { openPage } from '../../../pages/onTab'
import { useGradeOf } from '../../../settings/useGradeOf'
import { useBarInset } from '../../../shell/barInset'
import type { RowsState } from '../../../sync/read/missing'
import type { CardOptions } from '../cardLink'
import { useRouteRows } from '../useRouteRows'
import { listLinks } from './links'
import { ListNotice } from './ListNotice'
import { listNotice, type EmptyNotice } from './notice'
import { RouteList } from './RouteList'
import { waitingLink } from './waitingLink'

interface Props extends Pick<CardOptions, 'detailOf' | 'types'> {
  /** At the end of the count's line: what the list has in its title on the profile. */
  control?: ReactNode
  /** What the list says without routes. */
  empty: EmptyNotice
  /** All routes of the list, in its order. */
  ids: readonly number[]
  /** Reads the list again. */
  retry: () => void
  /** Of the list's read. */
  state: RowsState
  /** Of the list, for the title bar. */
  title: string
}

/** About a row, for how many placeholders fill a screen. */
const ROW = 64

/** The page with all routes of one of a climber's lists. It reads them in one go: a read per stretch of the list left it
 *  blank for a second after a fling (600 routes, Android, Release). */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function RouteListPage({ control, detailOf, empty, ids, retry, state, title, types }: Props) {
  const inset = useBarInset()
  const focused = useIsFocused()
  const gradeOf = useGradeOf()
  const { height } = useWindowDimensions()
  const read = useRouteRows(ids)
  const notice = listNotice({
    empty,
    onRetry: () => {
      retry()
      read.retry()
    },
    rows: read.state,
    rowsFailed: read.failed,
    state,
  })
  const loading = state === 'loading'
  const links = loading
    ? Array.from({ length: Math.ceil(height / ROW) }, (_, index) => waitingLink(`waiting-${index}`))
    : listLinks(ids, read.rows, { detailOf, gradeOf, onOpen: (id) => openPage(`/routes/${id}`), types })
  return (
    <LoadingScreen>
      <Stack.Screen options={{ title }} />
      {/* Measured here, the insets include the bars of this page. */}
      <SafeAreaProvider>
        {notice ? (
          <ListNotice announce={focused} bottom={inset} notice={notice} />
        ) : (
          <RouteList
            bottom={inset}
            control={control}
            // A list of its own while it loads: the first rows then take the placeholders' place without a fade.
            key={String(loading)}
            links={links}
            loading={loading}
          />
        )}
      </SafeAreaProvider>
    </LoadingScreen>
  )
}
