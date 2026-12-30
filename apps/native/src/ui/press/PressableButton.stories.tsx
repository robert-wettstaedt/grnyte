import type { Meta, StoryObj } from '@storybook/react-native'
import { ScrollView, View } from 'react-native'
import { Icon } from '../../icons/Icon'
import { ThemedText } from '../../theme/ThemedText'
import { useTheme } from '../../theme/useTheme'
import { PressableButton } from './PressableButton'
import { ON_PHOTO } from './usePressEffect'

const nothing = () => undefined
const TILES = Array.from({ length: 12 }, (_, index) => index)

/** A worded button, a lone icon and photos in a strip: a finger that scrolls them dims none. */
function Buttons() {
  const { fill, text } = useTheme()
  return (
    <View style={{ alignItems: 'flex-start', gap: 24, padding: 16 }}>
      <PressableButton
        accessibilityRole="button"
        onPress={nothing}
        style={{
          backgroundColor: fill,
          borderRadius: 16,
          justifyContent: 'center',
          minHeight: 32,
          paddingHorizontal: 12,
        }}
      >
        <ThemedText>Edit</ThemedText>
      </PressableButton>
      <PressableButton
        accessibilityLabel="Close"
        accessibilityRole="button"
        atOnce
        onPress={nothing}
        round
        style={{ alignItems: 'center', height: 48, justifyContent: 'center', width: 48 }}
      >
        <Icon color={text} name="close" size={18} />
      </PressableButton>
      <ScrollView horizontal showsHorizontalScrollIndicator={false}>
        {TILES.map((tile) => (
          <PressableButton
            accessibilityLabel={`Photo ${tile + 1}`}
            accessibilityRole="button"
            dim={0.7}
            key={tile}
            onPress={nothing}
            ripple={ON_PHOTO}
            style={{ backgroundColor: '#5b6b4a', borderRadius: 12, height: 104, marginRight: 8, width: 104 }}
          >
            {null}
          </PressableButton>
        ))}
      </ScrollView>
    </View>
  )
}

const meta = { component: Buttons } satisfies Meta<typeof Buttons>
export default meta

export const Default: StoryObj<typeof meta> = {}
