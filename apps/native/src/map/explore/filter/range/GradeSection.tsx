import type { Grade, GradingScale } from '@grnyte/shared/entities/guidebook/grade/label'
import { boundsOf, indexesOf } from '@grnyte/shared/entities/guidebook/grade/range'
import { startTransition, useOptimistic } from 'react'
import { View } from 'react-native'
import type { Matches } from '../../match/useMatches'
import type { GradeBounds } from '../draft'
import { routesLeft } from '../edit'
import { GradeRange } from './GradeRange'
import { RouteCount } from './RouteCount'

interface Props {
  grades: Grade[]
  onRange: (range: GradeBounds) => void
  range: GradeBounds
  scale: GradingScale
  /** The routes the rest of the draft keeps. Absent while they are not known. */
  totals?: Matches['totals']
}

/** The grade range with the routes it leaves. Both follow a thumb at once, and the form when it has time. */
export function GradeSection({ grades, onRange, range, scale, totals }: Props) {
  const [shown, show] = useOptimistic(range)
  return (
    // No width of its own: its host first lays it out at that, and the handles would jump to the real one.
    <View style={{ minWidth: '100%', width: 0 }}>
      <GradeRange
        countByGrade={totals?.countByGrade}
        grades={grades}
        onChange={(value) =>
          startTransition(() => {
            const next = boundsOf(grades, value)
            show(next)
            onRange(next)
          })
        }
        scale={scale}
        value={indexesOf(grades, shown)}
      />
      <RouteCount count={totals && routesLeft(totals, shown)} />
    </View>
  )
}
