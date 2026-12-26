import { useBottomSheet } from '@expo/ui/community/bottom-sheet'
import { useRef, type ComponentRef } from 'react'
import { Platform, Pressable, StyleSheet, TextInput, View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { m } from '../../../paraglide/messages'
import { useTheme } from '../../../theme/useTheme'

interface Props {
  /** Whether it holds text. */
  filled: boolean
  onChange: (text: string) => void
}

/** A search field for a sheet, whose page has no bar of the system that could hold one. */
export function SearchField({ filled, onChange }: Props) {
  const field = useRef<ComponentRef<typeof TextInput>>(null)
  const { fill, muted, selected, text, tint } = useTheme()
  const { expand } = useBottomSheet()
  return (
    <View style={[styles.field, { backgroundColor: fill }]}>
      <Icon color={muted} name="search" size={20} />
      <TextInput
        accessibilityLabel={m.common_searchShort()}
        autoCapitalize="none"
        autoCorrect={false}
        onChangeText={onChange}
        // Android's keyboard would cover a sheet of half the height.
        onFocus={() => expand()}
        placeholder={m.common_searchShort()}
        placeholderTextColor={muted}
        ref={field}
        returnKeyType="search"
        selectionColor={tint}
        style={[styles.input, { color: text }]}
        testID="emoji-search"
      />
      {filled && (
        <Pressable
          accessibilityLabel={m.map_clearSearch()}
          accessibilityRole="button"
          android_ripple={{ borderless: true, color: selected, radius: 20 }}
          hitSlop={14}
          onPress={() => {
            field.current?.clear()
            onChange('')
          }}
          style={({ pressed }) => pressed && Platform.OS === 'ios' && styles.pressed}
        >
          <Icon color={muted} name="close" size={20} />
        </Pressable>
      )}
    </View>
  )
}

const styles = StyleSheet.create({
  // Material's search bar is higher than Apple's, and round.
  field: {
    alignItems: 'center',
    borderRadius: Platform.OS === 'ios' ? 22 : 28,
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: 16,
    minHeight: Platform.OS === 'ios' ? 44 : 56,
    paddingHorizontal: Platform.OS === 'ios' ? 12 : 16,
  },
  input: { flex: 1, fontSize: 17, paddingVertical: 8 },
  pressed: { opacity: 0.4 },
})
