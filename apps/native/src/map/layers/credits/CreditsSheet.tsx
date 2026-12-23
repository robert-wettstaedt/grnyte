import en from '@grnyte/shared/messages/en'
import { Linking, Pressable, Text } from 'react-native'
import { ThemedText } from '../../../theme/ThemedText'
import { SheetPage } from '../SheetPage'
import { parseCredit } from './credit'

const OSM_CREDIT = '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

interface Props {
  /** The region layers' credits as stored: HTML an admin wrote. */
  credits: string[]
  onClose: () => void
}

const linkTo = (href: string) => ({
  accessibilityRole: 'link' as const,
  onPress: () => void Linking.openURL(href).catch(() => undefined),
})

/** Who made the map's data. Every region layer is credited, switched on or not. */
export function CreditsSheet({ credits, onClose }: Props) {
  return (
    <SheetPage onClose={onClose} title={en.map_attribution}>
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
          <Pressable key={credit} {...linkTo(whole)}>
            {text}
          </Pressable>
        )
      })}
    </SheetPage>
  )
}
