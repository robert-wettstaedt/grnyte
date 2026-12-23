import type { Meta, StoryObj } from '@storybook/react-native'
import { View } from 'react-native'
import { aFile } from '../../stories.fixture'
import { ViewerTitle } from './ViewerTitle'

const meta = {
  args: { file: aFile(), shown: true },
  component: ViewerTitle,
  decorators: [
    (Story) => (
      <View style={{ backgroundColor: '#000', height: 240 }}>
        <Story />
      </View>
    ),
  ],
} satisfies Meta<typeof ViewerTitle>
export default meta

type Story = StoryObj<typeof meta>

export const NameAndDate: Story = {}
export const DateOnly: Story = { args: { file: aFile({ uploader: undefined }) } }
export const LongName: Story = { args: { file: aFile({ uploader: 'a very long user name that does not fit' }) } }
