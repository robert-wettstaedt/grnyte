import { Host, Menu, Text, Toggle } from '@expo/ui/swift-ui'
import {
  accessibilityLabel,
  animation,
  Animation,
  background,
  buttonStyle,
  dynamicTypeSize,
  font,
  foregroundStyle,
  frame,
  glassEffect,
  monospacedDigit,
  opacity,
  padding,
  shapes,
} from '@expo/ui/swift-ui/modifiers'
import { isLiquidGlassAvailable } from 'expo-glass-effect'
import { Pressable, StyleSheet, View } from 'react-native'
import { m } from '../../../../paraglide/messages'
import { getLocale } from '../../../../paraglide/runtime'
import { FADE_MS } from '../../bar/BarFade'
import { speedNames, SPEEDS } from '../playback'

export type SpeedMenuProps = {
  /** While the menu is open, where the system tells: Android. */
  onHold: (open: boolean) => void
  onSpeed: (speed: number) => void
  /** A touch on the hidden button. */
  onUse: () => void
  shown: boolean
  speed: number
}

/** The speed, and the system's menu to pick another one. Drawn by SwiftUI: a hosted label keeps the touch from its menu. */
export function SpeedMenu({ onSpeed, onUse, shown, speed }: SpeedMenuProps) {
  const name = speedNames(getLocale())
  return (
    <View>
      <Host colorScheme="dark" ignoreSafeArea="all" matchContents testID="speed">
        <Menu
          label={
            <Text
              modifiers={[
                font({ textStyle: 'subheadline', weight: 'semibold' }),
                // About the 1.6 the times stop at.
                dynamicTypeSize({ max: 'accessibility1' }),
                monospacedDigit(),
                foregroundStyle('#fff'),
                padding({ horizontal: 14 }),
                frame({ minHeight: 44 }),
                // As `Capsule`: the system's glass, which leaves by its style, or a dark ground where it has none.
                // On the label: a menu that fades itself closes.
                ...(isLiquidGlassAvailable()
                  ? [
                      opacity(shown ? 1 : 0),
                      glassEffect({
                        glass: { interactive: true, variant: shown ? 'regular' : 'identity' },
                        shape: 'capsule',
                      }),
                    ]
                  : [background('#000000a6', shapes.capsule()), opacity(shown ? 1 : 0)]),
                animation(Animation.easeInOut({ duration: FADE_MS / 1000 }), shown),
              ]}
            >
              {name(speed)}
            </Text>
          }
          modifiers={[buttonStyle('plain'), accessibilityLabel(`${m.media_speed()}: ${name(speed)}`)]}
        >
          {SPEEDS.map((value) => (
            <Toggle isOn={value === speed} key={value} label={name(value)} onIsOnChange={() => onSpeed(value)} />
          ))}
        </Menu>
      </Host>
      {/* Hidden, the button itself stays as it is, or its open menu closes: it lies under this instead. */}
      {!shown && <Pressable accessible={false} onPress={onUse} style={StyleSheet.absoluteFill} />}
    </View>
  )
}
