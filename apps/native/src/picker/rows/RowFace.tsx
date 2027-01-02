import { StyleSheet, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { LoadingText } from '../../loading/LoadingText'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../../ui/a11y/textScale'
import { SEPARATOR } from '../../ui/group'
import { kindOf } from '../../ui/kind/kind'
import { LINK_ROW, PICTURE } from '../../ui/kind/LinkRow'
import { RowPicture } from '../../ui/kind/RowPicture'
import type { PickerItem } from '../item'
import { detailOf } from './spoken'

interface Props {
  /** It leads one level down. */
  arrow: boolean
  /** Nothing while it loads. */
  item: PickerItem | undefined
  last: boolean
  /** It cannot be picked. Its reason keeps its full strength. */
  weak: boolean
}

/** How much shows of a row that cannot be picked. */
const WEAK = 0.45

/** What a row of the picker shows, as `LinkRow` draws a place: picture, name, and what it is or why it is weak. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function RowFace({ arrow, item, last, weak }: Props) {
  const { border, muted } = useTheme()
  const { icon, word } = kindOf(item?.kind ?? 'area')
  const faded = weak && styles.weak
  return (
    <>
      <View style={[LINK_ROW.picture, faded]}>
        <RowPicture icon={icon} loading={item == null} size={PICTURE} topo={undefined} />
      </View>
      <View style={LINK_ROW.words}>
        {item == null ? (
          <>
            <LoadingText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={LINK_ROW.name} value={undefined} />
            <LoadingText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={LINK_ROW.detail} value={undefined} width="40%" />
          </>
        ) : (
          <>
            <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[LINK_ROW.name, faded]}>
              {item.title}
            </ThemedText>
            <ThemedText maxFontSizeMultiplier={MAX_TEXT_SCALE} style={[LINK_ROW.detail, { color: muted }]}>
              {detailOf(item, word)}
            </ThemedText>
          </>
        )}
      </View>
      {arrow && <Icon color={muted} name="chevron-right" size={16} />}
      {SEPARATOR && !last && <View style={[SEPARATOR, LINK_ROW.separator, { backgroundColor: border }]} />}
    </>
  )
}

const styles = StyleSheet.create({
  weak: { opacity: WEAK },
})
