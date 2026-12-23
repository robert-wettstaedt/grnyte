import type { Meta, StoryObj } from '@storybook/react-native'
import { Text, View } from 'react-native'
import { BarFade } from './BarFade'

const meta = {
  args: { children: <Text style={{ color: '#fff' }}>Toggle me in the controls</Text>, shown: true },
  component: BarFade,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof BarFade>
export default meta

type Story = StoryObj<typeof meta>

export const Shown: Story = {}
export const Hidden: Story = { args: { shown: false } }
