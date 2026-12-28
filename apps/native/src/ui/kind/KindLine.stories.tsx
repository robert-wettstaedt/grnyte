import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { kindOf } from './kind'
import { KindLine } from './KindLine'

const meta = {
  args: { fontSize: 15, grows: 2, kind: kindOf('block') },
  component: KindLine,
  decorators: [
    (Story) => (
      <View style={{ padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof KindLine>
export default meta

type Story = StoryObj<typeof meta>

export const Word: Story = {}
export const WithFacts: Story = { args: { facts: '12 routes' } }
export const LongFacts: Story = { args: { facts: 'Region with a very long name that does not fit into one line' } }
