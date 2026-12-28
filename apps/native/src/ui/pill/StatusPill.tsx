import { ActivityIndicator, Platform, Pressable, StyleSheet, Text, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { m } from '../../paraglide/messages'
import { useTheme } from '../../theme/useTheme'
import { MAX_TEXT_SCALE } from '../a11y/textScale'
import type { PillOffer } from './pill'

/** Material's pressed state: the content's colour at 10 %. */
const RIPPLE_ALPHA = 0.1

/** Lies on a screen by itself, never among the offers of a pill that comes and goes. */
interface Hint {
  kind: 'hint'
  label: string
}

/** The pill itself: an action is one button, a dismissible state a label with a button that ends it, a status
 *  text with a spinner, a hint only text. */
export function StatusPill({ offer }: { offer: Hint | PillOffer }) {
  const { muted, onTint, surface, text, tint } = useTheme()

  if (offer.kind === 'action') {
    return (
      <Pressable
        accessibilityLabel={offer.label}
        accessibilityRole="button"
        android_ripple={{ alpha: RIPPLE_ALPHA, color: onTint }}
        onPress={offer.onPress}
        style={({ pressed }) => [
          styles.pill,
          styles.pressable,
          styles.clip,
          { backgroundColor: tint },
          pressed && styles.pressed,
        ]}
        testID="pillAction"
      >
        <Icon color={onTint} name={offer.icon} size={18} />
        <Text
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          numberOfLines={1}
          style={[styles.label, styles.strong, { color: onTint }]}
        >
          {offer.label}
        </Text>
      </Pressable>
    )
  }
  if (offer.kind === 'dismiss') {
    return (
      <View style={[styles.pill, styles.pressable, styles.dismiss, { backgroundColor: surface }]}>
        <Icon color={muted} name={offer.icon} size={18} />
        <Text
          accessibilityLabel={offer.announcement}
          maxFontSizeMultiplier={MAX_TEXT_SCALE}
          numberOfLines={1}
          style={[styles.label, { color: text }]}
        >
          {offer.label}
        </Text>
        <Pressable
          accessibilityLabel={offer.dismissLabel}
          accessibilityRole="button"
          android_ripple={{ alpha: RIPPLE_ALPHA, borderless: true, color: muted, radius: 20 }}
          onPress={offer.onDismiss}
          style={({ pressed }) => [styles.close, pressed && styles.pressed]}
          testID="pillDismiss"
        >
          <Icon color={muted} name="close" size={18} />
        </Pressable>
      </View>
    )
  }
  return (
    <View
      accessibilityLabel={statusLabel(offer)}
      accessible
      style={[styles.pill, { backgroundColor: surface }]}
      testID="pillStatus"
    >
      {offer.kind !== 'hint' && <ActivityIndicator color={muted} size="small" />}
      <Text
        maxFontSizeMultiplier={MAX_TEXT_SCALE}
        numberOfLines={2}
        style={[styles.label, offer.kind === 'hint' && styles.centred, { color: text }]}
      >
        {statusLabel(offer)}
      </Text>
    </View>
  )
}

/** What a screen reader hears when the pill appears. */
export const announcementOf = (offer: PillOffer) =>
  offer.kind === 'dismiss' ? offer.announcement : offer.kind === 'action' ? offer.label : statusLabel(offer)

const statusLabel = (offer: Extract<PillOffer, { kind: 'status' | 'syncing' }> | Hint) =>
  offer.kind === 'syncing' ? m.common_syncing() : offer.label

const styles = StyleSheet.create({
  centred: { textAlign: 'center' },
  // Keeps the ripple inside the corners. On iOS it would cut off the shadow.
  clip: Platform.select({ android: { overflow: 'hidden' }, default: {} }),
  close: { alignItems: 'center', height: 48, justifyContent: 'center', width: 48 },
  dismiss: { paddingRight: 0, paddingVertical: 0 },
  label: { flexShrink: 1, fontSize: 14, fontWeight: '500' },
  pill: {
    alignItems: 'center',
    // A capsule on iOS, the corners of Material's small extended FAB on Android.
    borderRadius: Platform.select({ android: 16, default: 24 }),
    elevation: 4,
    flexDirection: 'row',
    gap: 8,
    maxWidth: 360,
    minHeight: 40,
    paddingHorizontal: 16,
    paddingVertical: 6,
    shadowOffset: { height: 2, width: 0 },
    shadowOpacity: 0.2,
    shadowRadius: 6,
  },
  pressable: { minHeight: 48 },
  // Android shows the ripple instead.
  pressed: { opacity: Platform.select({ android: 1, default: 0.7 }) },
  strong: { fontWeight: '600' },
})
