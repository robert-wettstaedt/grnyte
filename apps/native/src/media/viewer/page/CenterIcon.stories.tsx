import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { CenterIcon } from './CenterIcon'

const meta = {
  args: { name: 'image-off' },
  component: CenterIcon,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof CenterIcon>
export default meta

type Story = StoryObj<typeof meta>

export const Missing: Story = {}
export const Play: Story = { args: { name: 'play' } }
