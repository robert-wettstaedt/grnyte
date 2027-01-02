import { MenuView } from '@expo/ui/community/menu'
import { StyleSheet, Text } from 'react-native'
import { m } from '../../../../paraglide/messages'
import { getLocale } from '../../../../paraglide/runtime'
import { BAR_BUTTON_SIZE } from '../../bar/BarButton'
import { BarFade } from '../../bar/BarFade'
import { speedNames, SPEEDS } from '../playback'
import type { SpeedMenuProps } from './SpeedMenu'

/** As `SpeedMenu.tsx`: Material's menu, which tells when it opens and closes. */
export function SpeedMenu({ onHold, onSpeed, shown, speed }: SpeedMenuProps) {
  const name = speedNames(getLocale())
  return (
    <BarFade shown={shown}>
      <MenuView
        actions={SPEEDS.map((value) => ({ id: `${value}`, state: value === speed ? 'on' : 'off', title: name(value) }))}
        onCloseMenu={() => onHold(false)}
        onOpenMenu={() => onHold(true)}
        onPressAction={({ nativeEvent }) => onSpeed(Number(nativeEvent.event))}
        testID="speed"
      >
        <Text accessibilityLabel={`${m.media_speed()}: ${name(speed)}`} maxFontSizeMultiplier={1.6} style={styles.text}>
          {name(speed)}
        </Text>
      </MenuView>
    </BarFade>
  )
}

const styles = StyleSheet.create({
  text: {
    color: '#fff',
    fontSize: 15,
    fontVariant: ['tabular-nums'],
    fontWeight: '600',
    minHeight: BAR_BUTTON_SIZE,
    paddingHorizontal: 12,
    textAlignVertical: 'center',
  },
})
