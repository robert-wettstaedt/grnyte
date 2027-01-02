import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { Icon } from '../../../icons/Icon'
import { BarButton } from './BarButton'

const meta = {
  args: {
    children: <Icon color="#fff" name="close" />,
    label: 'Close',
    onPress: () => {},
    shown: true,
    testID: 'button',
  },
  component: BarButton,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof BarButton>
export default meta

type Story = StoryObj<typeof meta>

export const OverDark: Story = {}
