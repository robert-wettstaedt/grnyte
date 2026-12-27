import { Platform, View } from 'react-native'
import { RoundButton } from '../../button/RoundButton'
import { LoadingText } from '../../loading/LoadingText'
import { m } from '../../paraglide/messages'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import type { Kind } from '../../ui/kind/kind'
import { KindLine } from '../../ui/kind/KindLine'
import { TITLE } from './sheetTitle'

interface Props {
  /** Empty: no such line. Nothing: it still loads. */
  facts?: string
  /** Stands before the facts: places of every kind look alike. */
  kind?: Kind
  onClose: () => void
  onHeight?: (height: number) => void
  title?: string
  /** The space above. */
  top?: number
}

/** Below what a sheet has at its top edge: iOS draws its grabber into this, Android's handle stands above it. */
const BELOW_GRABBER = Platform.OS === 'ios' ? 20 : 4

/** What a sheet over the map shows, one line of facts and the way out. All a place's sheet shows at its lowest. */
// fallow-ignore-next-line complexity -- CRAP only: no component runner; drawn by its stories
export function SheetHeader({ facts, kind, onClose, onHeight, title, top = BELOW_GRABBER }: Props) {
  const { muted } = useTheme()
  const line = { color: muted, fontSize: 15, lineHeight: 20 }
  return (
    <View
      onLayout={({ nativeEvent }) => onHeight?.(nativeEvent.layout.height)}
      style={{
        // A title alone stands level with the button. Beside two lines the button keeps to the first.
        alignItems: facts === '' ? 'center' : 'flex-start',
        flexDirection: 'row',
        gap: 12,
        paddingBottom: 12,
        paddingHorizontal: 16,
        paddingTop: top,
      }}
    >
      <View style={{ flex: 1, gap: 2 }}>
        {title == null ? (
          <LoadingText style={TITLE_LINE} value={null} />
        ) : (
          <ThemedText accessibilityRole="header" maxFontSizeMultiplier={LARGEST} numberOfLines={2} style={TITLE_LINE}>
            {title}
          </ThemedText>
        )}
        {facts != null && kind != null ? (
          <KindLine facts={facts} fontSize={15} grows={LARGEST} kind={kind} />
        ) : (
          facts !== '' && <LoadingText maxFontSizeMultiplier={LARGEST} style={line} value={facts} width="40%" />
        )}
      </View>
      <RoundButton flat icon="close" label={m.common_close()} onPress={onClose} testID="closeSheet" />
    </View>
  )
}

/** The header stays in view at every height, so it may not grow over the map. */
const LARGEST = 1.5
const TITLE_LINE = { ...TITLE, lineHeight: 28 }
