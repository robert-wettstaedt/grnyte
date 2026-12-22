import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Placeholder } from './Placeholder'

const meta = {
  component: Placeholder,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof Placeholder>
export default meta

type Story = StoryObj<typeof meta>

/** A section of a fixed height, such as a chart. */
export const Section: Story = { args: { style: { borderRadius: 12, height: 120 } } }
export const Avatar: Story = { args: { style: { borderRadius: 20, height: 40, width: 40 } } }
