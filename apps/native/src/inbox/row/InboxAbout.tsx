import { StyleSheet, Text, useWindowDimensions, View } from 'react-native'
import { TypeBadge } from '../../ascents/row/TypeBadge'
import { PlaceLink } from '../../feed/place/PlaceLink'
import { RowLine } from '../../feed/rows/RowLine'
import { Icon } from '../../icons/Icon'
import type { GradeOf } from '../../settings/useGradeOf'
import { useTheme } from '../../theme/useTheme'
import { BADGE, GROUP, PICTURE_GAP } from '../../ui/group'
import { ascentWords, goneWords, type InboxAbout as About } from './words'

interface Props {
  about: About
  gradeOf: GradeOf
  /** Opens the thing. One that is gone opens nothing. */
  onOpen: () => void
}

/** The thing an inbox row is about, below a line: as the feed draws it, or what is left to say once it is gone. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; its rule has a test, its states have stories
export function InboxAbout({ about, gradeOf, onOpen }: Props) {
  const { muted } = useTheme()
  // The symbol stays beside the first line when large text wraps the words.
  const line = LINE * useWindowDimensions().fontScale
  const { entity, ref } = about
  if (entity == null) {
    return (
      <>
        <RowLine />
        <View style={styles.gone}>
          <View style={[styles.icon, { height: line }]}>
            <Icon color={muted} name="trash" size={18} />
          </View>
          <Text style={[styles.words, { color: muted }]}>{goneWords(ref.type)}</Text>
        </View>
      </>
    )
  }
  const where = entity.places?.join(', ') ?? ''
  const went = ref.type === 'ascent' ? entity.ascentType : undefined
  return (
    <>
      <RowLine />
      <PlaceLink
        gradeOf={gradeOf}
        label={ref.type === 'ascent' ? ascentWords(entity, where, gradeOf) : undefined}
        leading={went && <TypeBadge type={went} />}
        onOpen={onOpen}
        place={{ entity, ref }}
        where={where}
      />
    </>
  )
}

const LINE = 22

const styles = StyleSheet.create({
  gone: { flexDirection: 'row', gap: PICTURE_GAP, paddingHorizontal: GROUP.padding, paddingVertical: 12 },
  icon: { alignItems: 'center', justifyContent: 'center', width: BADGE },
  words: { flex: 1, fontSize: 16, lineHeight: LINE },
})
