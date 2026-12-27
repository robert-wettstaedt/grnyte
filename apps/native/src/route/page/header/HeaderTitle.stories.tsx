import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { HeaderTitle } from './HeaderTitle'

const meta = {
  args: { name: 'Arc of the roof' },
  component: HeaderTitle,
  decorators: [
    (Story) => (
      <View style={{ alignItems: 'center', padding: 16 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof HeaderTitle>
export default meta

type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const LongName: Story = { args: { name: 'A route with a very long name that does not fit' } }
