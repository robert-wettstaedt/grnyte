import { Linking, ScrollView, Text } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { ThemedText } from '../../../theme/ThemedText'
import { LINK_ROOM } from '../../../ui/press/linkRoom'
import { PressableRow } from '../../../ui/press/PressableRow'
import { parseCredit } from './credit'

const OSM_CREDIT = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

interface Props {
  /** The region layers' credits as stored: HTML an admin wrote. */
  credits: string[]
}

const linkTo = (href: string) => ({
  accessibilityRole: 'link' as const,
  onPress: () => void Linking.openURL(href).catch(() => undefined),
})

/** Who made the map's data. Every region layer is credited, switched on or not. */
export function CreditsSheet({ credits }: Props) {
  const insets = useSafeAreaInsets()
  return (
    <ScrollView
      contentContainerStyle={{
        gap: 8,
        paddingBottom: insets.bottom + 16,
        paddingLeft: insets.left + 16,
        paddingRight: insets.right + 16,
      }}
      contentInsetAdjustmentBehavior="automatic"
      // Android's sheet takes every drag otherwise.
      nestedScrollEnabled
    >
      {[...new Set([OSM_CREDIT, ...credits])].map((credit) => {
        const parts = parseCredit(credit)
        const whole = parts.length === 1 ? parts[0].href : undefined
        const text = (
          <ThemedText key={credit} style={{ fontSize: 15, lineHeight: 24, paddingVertical: 4 }}>
            {parts.map(({ href, text }, index) =>
              href == null ? (
                text
              ) : (
                <Text key={index} {...(whole == null && linkTo(href))} style={{ textDecorationLine: 'underline' }}>
                  {text}
                </Text>
              ),
            )}
          </ThemedText>
        )
        // Android tells TalkBack about a link inside a text, but not when it is the whole text.
        return whole == null ? (
          text
        ) : (
          <PressableRow key={credit} {...linkTo(whole)} style={LINK_ROOM}>
            {text}
          </PressableRow>
        )
      })}
    </ScrollView>
  )
}
