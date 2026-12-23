import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { CloseButton } from './CloseButton'

const meta = {
  args: { onPress: () => {}, shown: true },
  component: CloseButton,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof CloseButton>
export default meta

type Story = StoryObj<typeof meta>

export const OverDark: Story = {}
