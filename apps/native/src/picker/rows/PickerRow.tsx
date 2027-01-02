import { StyleSheet, View } from 'react-native'
import { groupRow } from '../../ui/group'
import { kindOf } from '../../ui/kind/kind'
import { LINK_ROW } from '../../ui/kind/LinkRow'
import { useRowGround } from '../../ui/kind/rowGround'
import { PressableRow } from '../../ui/press/PressableRow'
import { keyOf, type PickerItem } from '../item'
import { RowFace } from './RowFace'
import { spokenOf } from './spoken'

interface Props {
  /** The first of a group that follows another. */
  apart?: boolean
  /** Its place in its group. */
  first: boolean
  /** Nothing while it loads. */
  item: PickerItem | undefined
  last: boolean
  /** Left out for a row that cannot be used. */
  onPress?: () => void
}

/** A place to pick or to open, as `LinkRow` draws one. A row that cannot be picked is weak and says why. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function PickerRow({ apart = false, first, item, last, onPress }: Props) {
  const ground = useRowGround()
  const style = [groupRow(first, last), LINK_ROW.row, ground, apart && styles.apart]
  if (item == null)
    return (
      <View style={style}>
        <RowFace arrow={false} item={item} last={last} weak={false} />
      </View>
    )
  const weak = item.reason != null
  const spoken = spokenOf(item, kindOf(item.kind).word)
  const testID = `pick-${keyOf(item)}`
  if (weak || item.info || !onPress)
    return (
      <View
        accessibilityLabel={spoken}
        accessibilityState={{ disabled: weak }}
        accessible
        style={style}
        testID={testID}
      >
        <RowFace arrow={false} item={item} last={last} weak={weak} />
      </View>
    )
  return (
    <PressableRow
      accessibilityLabel={spoken}
      accessibilityRole="button"
      onPress={onPress}
      style={style}
      testID={testID}
    >
      <RowFace arrow={item.openable === true} item={item} last={last} weak={false} />
    </PressableRow>
  )
}

const styles = StyleSheet.create({ apart: { marginTop: 24 } })
