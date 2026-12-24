import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { BarTitle } from './BarTitle'

const meta = {
  args: { detail: 'Topo 2 / 5', title: 'Roof block' },
  component: BarTitle,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof BarTitle>
export default meta

type Story = StoryObj<typeof meta>

export const TwoLines: Story = {}
export const OneLine: Story = { args: { detail: undefined, title: 'Topo not found' } }
export const LongTitle: Story = { args: { title: 'A block with a very long name that does not fit' } }
