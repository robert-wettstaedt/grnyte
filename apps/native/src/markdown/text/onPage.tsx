import type { Decorator } from '@storybook/react-native'
import { ScrollView } from 'react-native'
import { useMarkdownColors } from '../colors'

/** Puts a story on the screen's background, with the page's padding. */
export const onPage: Decorator[] = [
  (Story) => (
    <ScrollView contentContainerStyle={{ padding: 16 }} style={{ backgroundColor: useMarkdownColors().background }}>
      <Story />
    </ScrollView>
  ),
]
