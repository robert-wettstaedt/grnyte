import { useEffect, useState } from 'react'
import { View } from 'react-native'
import Animated from 'react-native-reanimated'
import { useReader } from '../../../account/useReader'
import { AscentRow } from '../../../ascents/row/AscentRow'
import { useAscentRow } from '../../../ascents/row/useAscentRow'
import { noticeOf } from '../../../ascents/screen/notice'
import { useRouteAscents } from '../../../ascents/screen/useRouteAscents'
import { openPage } from '../../../pages/onTab'
import { useGradeScale } from '../../../settings/useGradeScale'
import { useGrading } from '../../../settings/useGrading'
import { useLayoutMotion } from '../../../ui/motion/useLayoutMotion'
import { ascentsLoading } from '../../data/ascentsLoading'
import { previewOf } from '../../data/preview'
import { GradeVotes } from '../../votes/GradeVotes'
import { votesOf } from '../../votes/votesOf'
import { AscentsPreview } from './AscentsPreview'

interface Props {
  /** Told whether the placeholders stand here, once they are drawn or gone. */
  onLoading: (loading: boolean) => void
  /** The grade the route was created with. */
  originalGradeFk: number | undefined
  routeId: number
}

const NOTHING = { all: [], community: [], mine: [] }

/** A route's newest ascents and its grade votes, live from the device. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, checked on devices
export function RouteAscents({ onLoading, originalGradeFk, routeId }: Props) {
  const reader = useReader()
  const { spring } = useLayoutMotion()
  const [open, setOpen] = useState<string>()
  const read = useRouteAscents(routeId, reader.id, 'all', true)
  const rowOf = useAscentRow(reader, read.media, read.name)
  const { grades } = useGrading()
  const scale = useGradeScale()
  const loading = ascentsLoading(read.state, scale, grades)
  useEffect(() => onLoading(loading), [loading, onLoading])
  const note = noticeOf({
    filter: 'all',
    onRetry: read.retry,
    onShowAll: read.retry,
    others: false,
    state: read.state,
    what: 'route',
  })
  // In every other state the rows are none, or only a part.
  const shown = !loading && read.state === 'rows' ? read : NOTHING
  return (
    // Anew once they are here: they take the placeholders' place at once, and nothing below slides there.
    <View key={String(loading)}>
      <AscentsPreview
        {...previewOf(shown)}
        count={shown.all.length}
        note={loading ? undefined : note}
        onSeeAll={() => openPage(`/routes/${routeId}/ascents`)}
        renderRow={(ascent, { first, last }) => (
          <AscentRow
            {...rowOf(ascent)}
            expanded={ascent.uuid === open}
            first={first}
            last={last}
            onToggle={() => setOpen((was) => (was === ascent.uuid ? undefined : ascent.uuid))}
          />
        )}
      />
      <Animated.View layout={loading ? undefined : spring}>
        <GradeVotes
          countByGrade={votesOf(shown.all)}
          grades={grades}
          loading={loading}
          note={read.state === 'empty' ? undefined : note}
          original={originalGradeFk}
          scale={scale ?? 'FB'}
        />
      </Animated.View>
    </View>
  )
}
