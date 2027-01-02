import type { ReactNode } from 'react'
import { StyleSheet, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import type { GradeOf } from '../../settings/useGradeOf'
import { useTheme } from '../../theme/useTheme'
import { BADGE, GROUP, PICTURE_GAP, TEXT_START } from '../../ui/group'
import { PressableRow } from '../../ui/press/PressableRow'
import type { FeedEntity } from '../rows/entity'
import { NameLine } from '../rows/NameLine'
import { useNameLine } from '../rows/useNameLine'
import { BlockMap } from './map/BlockMap'
import { placeKind, spokenPlace, type Place } from './rules'

interface Props {
  /** Where a new block stands. */
  at?: FeedEntity['geolocation']
  gradeOf: GradeOf
  /** What a screen reader says, in place of the place's own sentence. */
  label?: string
  /** Stands in place of the kind's icon, such as how an ascent went. */
  leading?: ReactNode
  onOpen: () => void
  place: Place
  /** Where it lies, or empty. */
  where: string
}

/** The link to one area, block or route: its kind, name, where it lies, grade and stars. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rules have tests, its states have stories
export function PlaceLink({ at, gradeOf, label, leading, onOpen, place, where }: Props) {
  const { muted } = useTheme()
  const line = useNameLine(place.entity, gradeOf)
  // Beside the name: without a line below it, that one stands in the middle of the grade and the stars.
  const height = where ? line.first : line.height
  return (
    <PressableRow
      accessibilityLabel={label ?? spokenPlace(place, where, gradeOf)}
      accessibilityRole="link"
      onPress={onOpen}
      testID={`place-${place.ref.type}-${place.ref.id}`}
    >
      {at != null && (
        <View style={styles.map}>
          <BlockMap at={at} />
        </View>
      )}
      <View style={styles.row}>
        <View style={[styles.icon, { height }]}>
          {leading ?? <Icon color={muted} name={placeKind(place).icon} size={20} />}
        </View>
        <View style={styles.body}>
          <NameLine detail={where} entity={place.entity} gradeOf={gradeOf} />
        </View>
        <View style={[styles.arrow, { height }]}>
          <Icon color={muted} name="chevron-right" size={16} />
        </View>
      </View>
    </PressableRow>
  )
}

const styles = StyleSheet.create({
  // As far from the grade as the arrow of an ascent.
  arrow: { justifyContent: 'center', marginLeft: 8 - PICTURE_GAP },
  body: { flex: 1 },
  icon: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  map: {
    borderRadius: 8,
    marginLeft: TEXT_START,
    marginRight: GROUP.padding,
    marginTop: 12,
    overflow: 'hidden',
  },
  row: { flexDirection: 'row', gap: PICTURE_GAP, paddingHorizontal: GROUP.padding, paddingVertical: 12 },
})
