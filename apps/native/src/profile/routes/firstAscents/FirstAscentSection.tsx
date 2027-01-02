import { StyleSheet, View } from 'react-native'
import { m } from '../../../paraglide/messages'
import { SectionNote } from '../../../route/section/SectionNote'
import { groupRow, useGroupColors } from '../../../ui/group'
import { ProfileSection } from '../../ProfileSection'
import type { CardOptions } from '../cardLink'
import { RouteCard } from '../RouteCard'
import type { RouteRow } from '../routes'

interface Props extends Pick<CardOptions, 'detailOf' | 'gradeOf' | 'onOpen' | 'types'> {
  /** How many first ascents there are. */
  count: number
  /** They could not be read: the section says so in place of its routes. */
  failed: boolean
  /** The routes are on their way. */
  loading: boolean
  onAll: () => void
  onRetry: () => void
  /** The first of them, the latest year first. */
  routes: readonly RouteRow[]
}

/** The routes a climber climbed first, on their profile: the title, and the card of the first ones or why there is none. */
export function FirstAscentSection({ failed, onRetry, ...card }: Props) {
  const { group } = useGroupColors()
  return (
    <>
      <ProfileSection title={m.profile_firstAscents()} />
      {failed ? (
        <View style={[groupRow(true, true), styles.note, { backgroundColor: group }]} testID="firstAscentsFailed">
          <SectionNote action={{ label: m.common_retry(), onPress: onRetry }} title={m.profile_firstAscentsFailed()} />
        </View>
      ) : (
        <RouteCard {...card} testID="firstAscents-all" />
      )}
    </>
  )
}

const styles = StyleSheet.create({ note: { marginTop: 12 } })
