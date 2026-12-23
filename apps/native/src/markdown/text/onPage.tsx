import type { Decorator } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { useTheme } from '../../theme/useTheme'

/** Puts a story on the screen's background, with the page's padding. */
export const onPage: Decorator[] = [
  (Story) => (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: useTheme().background }}>
      <Story />
    </ScrollView>
  ),
]
